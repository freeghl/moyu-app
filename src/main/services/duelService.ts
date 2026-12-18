import { nativeImage } from 'electron'
import { addresses, addressIndex, decode, listenLines, makeCode, RoomDiscovery } from './lanRoom'
import { createServer, isIPv4, Socket, type Server } from 'node:net'
import { newFight, roster, setSpriteReader, step, stages, contact, technique, validHero, type DuelEvent, type Fight } from '@shared/pixelDuel'

const sprites = import.meta.glob<string>([
  '../../renderer/src/tools/game/pixel-duel/chibi-side.png',
  '../../renderer/src/tools/game/pixel-duel/hero-*.png',
  '../../renderer/src/tools/game/pixel-duel/motion-*.png'
], { eager: true, query: '?asset', import: 'default' })
setSpriteReader(sheet => {
  const image = nativeImage.createFromPath(sprites['../../renderer/src/tools/game/pixel-duel/' + sheet])
  return { width: image.getSize().width, data: image.toBitmap() }
})

// 联机使用稳定 ID，双方的本地选人顺序可以不同。
const heroIndex = (id: string) => roster.findIndex(hero => hero.id === id)
const heroList = roster.map(hero => hero.id).sort().join(',')
const port = 43990
const prefix = 'MOYU6 ROOM '

function validFrame(f: Fight) {
  return Number.isInteger(f.stage) && !!stages[f.stage] && typeof f.choosing === 'boolean'
    && Array.isArray(f.ready) && f.ready.length === 2 && f.ready.every(v => typeof v === 'boolean')
    && Array.isArray(f.wins) && f.wins.length === 2 && f.wins.every(v => [0,1,2].includes(v))
    && [f.round, f.ending, f.tick, f.cut, f.slow, f.ping].every(Number.isInteger)
    && [0,1].includes(f.caster)
    && Number.isInteger(f.time) && Number.isInteger(f.countdown)
    && Number.isInteger(f.freeze) && f.freeze >= 0 && f.freeze <= 9
    && ['', '平局', '1P 获胜', '2P 获胜'].includes(f.result)
    && Array.isArray(f.players) && f.players.length === 2
    && f.players.every(p => validHero(p.hero) && [0,1,2].includes(p.chain) && [0, 1, 2, 3].includes(p.move)
      && [0, 1, 2].includes(p.level) && [1, -1].includes(p.dir)
      && Number.isInteger(p.attack) && p.attack >= 0 && p.attack <= contact + technique(p).windup
      && Number.isInteger(p.spark) && p.spark >= 0 && p.spark <= 17
      && [0, 1, 2, 3, 4].includes(p.impact)
      && Object.entries(playerShape).every(([key, value]) => {
        const field = p[key as keyof typeof p]
        return typeof value === 'boolean' ? typeof field === 'boolean' : Number.isFinite(field)
      }) && p.hp >= 0 && p.hp <= 100 && p.energy >= 0 && p.energy <= 100)
}
const playerShape = newFight().players[0]

export class DuelRoom {
  private server?: Server
  private peer?: Socket
  private sockets = new Set<Socket>()
  private timer?: NodeJS.Timeout
  private fight = newFight()
  private inputs = [0, 0]
  private taps = [0, 0]
  private closed = false

  private discovery: RoomDiscovery

  constructor(private emit: (event: DuelEvent) => void) {
    this.discovery = new RoomDiscovery(port, prefix, emit)
  }

  discover(address?: string) {
    if (address === undefined) return this.discovery.discover()
    if (typeof address !== 'string' || !isIPv4(address) || addressIndex(address) < 0) {
      return this.emit({ type: 'discoveryError', reason: '请输入有效的局域网 IPv4 地址' })
    }
    // 广播受限时直接使用对战端口查询，不进入选人流程。
    const socket = new Socket()
    const timeout = setTimeout(() => socket.destroy(), 3000)
    let found = false
    this.listen(socket, line => {
      const code = line.slice(prefix.length)
      if (line.startsWith(prefix) && decode(code) === address) {
        found = true
        this.emit({ type: 'nearby', rooms: [{ address, code }] })
      }
      socket.destroy()
    })
    socket.once('close', () => {
      clearTimeout(timeout)
      if (!this.closed && !found) this.emit({ type: 'discoveryError', reason: `${address} 未返回空房，请确认对方已更新并建房，或用房间码加入` })
    })
    socket.connect(port, address, () => socket.write(prefix + 'FIND\n'))
  }

  close(reason = '') {
    if (this.closed) return
    this.closed = true
    this.discovery.stop()
    clearInterval(this.timer)
    this.server?.close()
    for (const socket of this.sockets) socket.destroy()
    if (reason) this.emit({ type: 'closed', reason })
  }

  private listen(socket: Socket, receive: (line: string) => void) {
    this.sockets.add(socket)
    listenLines(socket, receive)
    socket.on('close', () => {
      this.sockets.delete(socket)
      if (socket === this.peer) this.close(this.timer ? '对方已断开' : '连接失败，请检查房间码、局域网和防火墙')
    })
  }

  host(address: string, hero: number) {
    if (!validHero(hero)) return this.close('请选择角色')
    if (!addresses().some(i => i.address === address)) return this.close('请选择可用的局域网地址')
    const code = makeCode(address)
    let pingStart = 0
    const server = this.server = createServer(socket => {
      if (this.closed || this.peer || addressIndex(socket.remoteAddress ?? '') < 0) return socket.destroy()
      this.listen(socket, line => {
        if (socket.writableEnded) return
        if (socket !== this.peer) {
          if (!this.peer && line === prefix + 'FIND') return void socket.end(prefix + code + '\n')
          const [version, room, id, list] = line.split(' ')
          if (this.peer || version !== 'MOYU6' || room !== code) return void socket.destroy()
          if (list !== heroList) return void socket.end('roster-mismatch\n')
          const guest = heroIndex(id)
          if (!validHero(guest)) return void socket.destroy()
          this.fight = newFight(hero, guest)
          this.fight.choosing = true
          this.peer = socket
          this.discovery.stop()
          server.close()
          this.start(() => {
            pingStart = performance.now()
            socket.write('ping\n')
          })
        } else if (line === 'pong') {
          this.fight.ping = Math.round(performance.now() - pingStart)
        } else if (line.startsWith('pick ')) {
          const [, id, ready] = line.split(' ')
          const index = heroIndex(id)
          if (!validHero(index) || (ready !== '0' && ready !== '1')) return void socket.destroy()
          this.pick(1, index, this.fight.stage, ready === '1')
        } else if (/^\d{1,3}$/.test(line) && Number(line) <= 511) {
          this.setInput(1, Number(line))
        } else socket.destroy()
      })
    })
    server.maxConnections = 8
    server.on('error', () => this.close('建房失败，请检查网卡及 TCP 43990 端口占用'))
    server.listen(port, address, () => {
      if (this.closed) server.close()
      else {
        this.emit({ type: 'room', code })
        this.discovery.advertise(address, code)
      }
    })
  }

  join(code: string, hero: number) {
    if (!validHero(hero)) return this.close('请选择角色')
    const address = decode(code)
    if (!address) return this.close('房间码无效')
    const socket = this.peer = new Socket()
    this.listen(socket, line => {
      if (line === 'ping') {
        socket.write('pong\n')
        return
      }
      if (line === 'roster-mismatch') return this.close('双方英雄名单不同，请同步游戏版本')
      const fight: Fight = JSON.parse(line, (key, value) => key === 'hero' ? heroIndex(value) : value)
      if (!validFrame(fight)) return void socket.destroy()
      this.emit({ type: 'frame', fight })
      this.timer ??= setInterval(() => socket.write(this.inputs[0] + '\n'), 1000)
    })
    socket.connect(port, address, () => socket.write('MOYU6 ' + code + ' ' + roster[hero].id + ' ' + heroList + '\n'))
  }

  private setInput(side: number, mask: number) {
    this.taps[side] |= mask & ~this.inputs[side]
    this.inputs[side] = mask
  }

  input(mask: number) {
    if (!Number.isInteger(mask) || mask < 0 || mask > 511 || !this.timer || this.closed) return
    this.setInput(0, mask)
    if (!this.server) this.peer?.write(mask + '\n')
  }

  choose(hero: number, stage: number, ready: boolean) {
    if (!validHero(hero) || typeof ready !== 'boolean' || !Number.isInteger(stage) || !stages[stage]) return
    if (this.server) this.pick(0, hero, stage, ready)
    else this.peer?.write('pick ' + roster[hero].id + ' ' + Number(ready) + '\n')
  }

  private pick(side: number, hero: number, stage: number, ready: boolean) {
    if (this.fight.result) {
      const [a,b] = this.fight.players
      this.fight = newFight(a.hero, b.hero, this.fight.stage)
      this.fight.choosing = true
    }
    const f = this.fight
    if (!f.choosing) return
    f.players[side].hero = hero
    if (side === 0) f.stage = stage
    f.ready[side] = ready
    if (f.ready.every(Boolean)) {
      f.choosing = false
      this.inputs.fill(0)
      this.taps.fill(0)
    }
  }

  private start(ping: () => void) {
    let nextPing = 0
    let last = performance.now()
    let elapsed = 0
    let sent = 0
    let finished = false
    this.timer = setInterval(() => {
      const now = performance.now()
      if (now >= nextPing) {
        ping()
        nextPing = now + 1000
      }
      elapsed += Math.min(100, now - last)
      last = now
      while (elapsed >= 1000 / 60) {
        step(this.fight, this.inputs.map((mask, i) => mask | this.taps[i]))
        this.taps.fill(0)
        elapsed -= 1000 / 60
      }
      if (finished && this.fight.result && now - sent < 1000) return
      finished = !!this.fight.result
      sent = now
      this.emit({ type: 'frame', fight: this.fight })
      if (this.peer && !this.peer.writableNeedDrain) this.peer.write(JSON.stringify(this.fight, (key, value) => key === 'hero' ? roster[value].id : value) + '\n')
    }, 16)
  }

}

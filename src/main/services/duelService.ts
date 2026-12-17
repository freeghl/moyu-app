import { randomInt } from 'node:crypto'
import { createServer, Socket, type Server } from 'node:net'
import { networkInterfaces } from 'node:os'
import { newFight, roster, step, stages, contact, technique, validHero, type DuelEvent, type Fight } from '@shared/pixelDuel'

// 联机使用稳定 ID，双方的本地选人顺序可以不同。
const heroIndex = (id: string) => roster.findIndex(hero => hero.id === id)
const heroList = roster.map(hero => hero.id).sort().join(',')
const port = 43990
const alphabet = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'

// 25 位私网地址索引 + 15 位随机房间标识，无需广播发现。
const ranges = [
  [0x0a000000, 2 ** 24],
  [0xac100000, 2 ** 20],
  [0xc0a80000, 2 ** 16]
]

function addressIndex(address: string) {
  const ip = address.split('.').reduce((n, part) => n * 256 + Number(part), 0)
  let offset = 0
  for (const [base, size] of ranges) {
    if (ip >= base && ip < base + size) return offset + ip - base
    offset += size
  }
  return -1
}

export function addresses() {
  return Object.entries(networkInterfaces()).flatMap(([name, list]) =>
    (list ?? []).filter(i => !i.internal && i.family === 'IPv4' && addressIndex(i.address) >= 0)
      .map(i => ({ name, address: i.address }))
  )
}

function makeCode(address: string) {
  let value = addressIndex(address) * 32768 + randomInt(32768)
  let code = ''
  for (let i = 0; i < 8; i++) {
    code = alphabet[value % 32] + code
    value = Math.floor(value / 32)
  }
  return code
}

function decode(code: string) {
  if (typeof code !== 'string' || code.length !== 8 || [...code].some(c => !alphabet.includes(c))) return
  let index = Math.floor([...code].reduce((v, c) => v * 32 + alphabet.indexOf(c), 0) / 32768)
  for (const [base, size] of ranges) {
    if (index < size) return [24, 16, 8, 0].map(bits => ((base + index) >>> bits) & 255).join('.')
    index -= size
  }
}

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

  constructor(private emit: (event: DuelEvent) => void) {}

  close(reason = '') {
    if (this.closed) return
    this.closed = true
    clearInterval(this.timer)
    this.server?.close()
    for (const socket of this.sockets) socket.destroy()
    if (reason) this.emit({ type: 'closed', reason })
  }

  private listen(socket: Socket, receive: (line: string) => void) {
    this.sockets.add(socket)
    socket.setNoDelay(true)
    const timeout = setTimeout(() => socket.destroy(), 5000)
    socket.on('error', () => socket.destroy())
    socket.on('close', () => {
      clearTimeout(timeout)
      this.sockets.delete(socket)
      if (socket === this.peer) this.close(this.timer ? '对方已断开' : '连接失败，请检查房间码、局域网和防火墙')
    })
    let buffer = ''
    socket.setEncoding('utf8')
    socket.on('data', chunk => {
      buffer += chunk
      let end: number
      while ((end = buffer.indexOf('\n')) >= 0) {
        if (end > 4096) return socket.destroy()
        const line = buffer.slice(0, end)
        buffer = buffer.slice(end + 1)
        try {
          receive(line)
          timeout.refresh()
        } catch {
          return socket.destroy()
        }
        if (socket.destroyed) return
      }
      if (buffer.length > 4096) socket.destroy()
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
        if (socket !== this.peer) {
          const [version, room, id, list] = line.split(' ')
          if (this.peer || version !== 'MOYU5' || room !== code) return void socket.destroy()
          if (list !== heroList) return void socket.end('roster-mismatch\n')
          const guest = heroIndex(id)
          if (!validHero(guest)) return void socket.destroy()
          this.fight = newFight(hero, guest)
          this.fight.choosing = true
          this.peer = socket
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
      else this.emit({ type: 'room', code })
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
    socket.connect(port, address, () => socket.write('MOYU5 ' + code + ' ' + roster[hero].id + ' ' + heroList + '\n'))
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

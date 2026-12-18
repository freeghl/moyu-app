import { createServer, Socket, type Server } from 'node:net'
import { createSocket, type Socket as Datagram } from 'node:dgram'
import { networkInterfaces } from 'node:os'
import { advance, goal, height, inspectTicks, swingTicks, tapKeys, magazine, match, reloadTicks, width, type ArenaEvent, type Control, type Match } from '@shared/pulseArena'
import { addresses, addressIndex, decode, listenLines, makeCode } from './lanRoom'

const port = 43991
const prefix = 'PULSE3 ROOM '
const bounded = (n: number, max: number) => Number.isInteger(n) && n >= 0 && n <= max

function validControl(c: Control) {
  return c && bounded(c.mask, 4095) && Number.isFinite(c.yaw) && Math.abs(c.yaw) <= 7 &&
    Number.isFinite(c.tilt) && Math.abs(c.tilt) <= 1.38
}

function validMatch(g: Match) {
  return g && bounded(g.countdown, 150) && bounded(g.pause, 100) && bounded(g.remaining,4500) &&
    Array.isArray(g.scores) && g.scores.length === 2 && g.scores.every(n => bounded(n, goal)) &&
    Array.isArray(g.players) && g.players.length === 2 && g.players.every(p =>
      p && p.x > 0 && p.x < width && p.y > 0 && p.y < height &&
      [p.x,p.y,p.z,p.vx,p.vy,p.vz,p.yaw,p.tilt,p.crouch,p.kick,p.stride,p.hitX,p.hitY,p.hitZ].every(n => Number.isFinite(n) && Math.abs(n)<10000) &&
      typeof p.headshot === 'boolean' && typeof p.jumpHeld === 'boolean' &&
      typeof p.knife === 'boolean' && typeof p.inspectHeld === 'boolean' &&
      bounded(p.swing,swingTicks) && bounded(p.inspect,inspectTicks(p.knife)) &&
      bounded(p.ammo,magazine) && bounded(p.reserve,90) && bounded(p.reload,reloadTicks) && bounded(p.burst,15) &&
      bounded(p.hp, 100) && bounded(p.flash, 5) && bounded(p.hurt, 8))
}

export class ArenaRoom {
  private udp?: Datagram
  private beacon?: NodeJS.Timeout
  private server?: Server
  private peer?: Socket
  private sockets = new Set<Socket>()
  private timer?: NodeJS.Timeout
  private closed = false
  private controls = [0, Math.PI].map(yaw => ({ mask: 0, yaw, tilt: 0 }))
  private taps = [0, 0]

  constructor(private emit: (event: ArenaEvent) => void) {}

  close(reason = '') {
    if (this.closed) return
    this.closed = true
    this.stopDiscovery()
    clearInterval(this.timer)
    this.server?.close()
    for (const socket of this.sockets) socket.destroy()
    if (reason) this.emit({ type: 'closed', reason })
  }

  private stopDiscovery() {
    clearInterval(this.beacon)
    this.udp?.close()
    this.udp = undefined
  }

  private discoverySocket(reason: string) {
    const udp = this.udp = createSocket('udp4')
    udp.on('error', () => {
      if (this.udp !== udp) return
      this.stopDiscovery()
      this.emit({ type: 'discoveryError', reason })
    })
    return udp
  }

  discover() {
    const udp = this.discoverySocket('无法监听 UDP 43991，可用房间码加入')
    const seen = new Map<string, { code: string; time: number }>()
    let changed = false
    const publish = () => this.emit({
      type: 'nearby',
      rooms: Array.from(seen, ([address, room]) => ({ address, code: room.code }))
    })
    udp.on('message', (data, from) => {
      if (this.udp !== udp || data.length !== prefix.length + 8) return
      const line = data.toString()
      const code = line.slice(prefix.length)
      if (!line.startsWith(prefix) || decode(code) !== from.address) return
      const previous = seen.get(from.address)
      if (!previous && seen.size >= 64) return
      seen.set(from.address, { code, time: Date.now() })
      if (previous?.code !== code) changed = true
    })
    this.beacon = setInterval(() => {
      const count = seen.size
      for (const [ip, room] of seen) if (Date.now() - room.time > 4000) seen.delete(ip)
      if (changed || count !== seen.size) publish()
      changed = false
    }, 1000)
    udp.bind(port)
  }

  private advertise(address: string, code: string) {
    const nic = Object.values(networkInterfaces()).flat().find(i => i?.address === address)
    if (!nic) return
    const mask = nic.netmask.split('.').map(Number)
    const broadcast = address.split('.').map((n,i) => Number(n) | (255 ^ mask[i])).join('.')
    const udp = this.discoverySocket('广播失败，请把房间码发给对手')
    udp.bind(0, address, () => {
      if (this.udp !== udp) return
      try {
        udp.setBroadcast(true)
      } catch {
        this.stopDiscovery()
        this.emit({ type: 'discoveryError', reason: '广播失败，请把房间码发给对手' })
        return
      }
      const send = () => udp.send(prefix + code, port, broadcast)
      this.beacon = setInterval(send, 1200)
      send()
    })
  }

  private listen(socket: Socket, receive: (line: string) => void) {
    this.sockets.add(socket)
    listenLines(socket, receive)
    socket.on('close', () => {
      this.sockets.delete(socket)
      if (socket === this.peer) this.close(this.timer ? '对方已断开' : '连接失败，请检查房间码、网络和防火墙')
    })
  }

  host(address: string) {
    if (!addresses().some(i => i.address === address)) return this.close('请选择局域网网卡')
    const code = makeCode(address)
    const server = this.server = createServer(socket => {
      if (this.closed || this.peer || addressIndex(socket.remoteAddress ?? '') < 0) return socket.destroy()
      this.listen(socket, line => {
        if (socket !== this.peer) {
          if (this.peer || line !== 'PULSE3 ' + code) return void socket.destroy()
          this.peer = socket
          this.stopDiscovery()
          server.close()
          this.start(socket)
          return
        }
        const input: Control = JSON.parse(line)
        if (!validControl(input)) return void socket.destroy()
        this.update(1, input)
      })
    })
    server.maxConnections = 8
    server.on('error', () => this.close('建房失败，请检查网卡和 TCP 43991 端口'))
    server.listen(port, address, () => {
      if (this.closed) server.close()
      else {
        this.emit({ type: 'room', code })
        this.advertise(address, code)
      }
    })
  }

  join(code: string) {
    const address = decode(code)
    if (!address) return this.close('房间码无效')
    const socket = this.peer = new Socket()
    this.listen(socket, line => {
      const game: Match = JSON.parse(line)
      if (!validMatch(game)) return void socket.destroy()
      this.emit({ type: 'frame', game })
      if (game.scores.includes(goal)) return this.close()
      this.timer ??= setInterval(() => socket.write(JSON.stringify(this.controls[0]) + '\n'), 1000)
    })
    socket.connect(port, address, () => socket.write('PULSE3 ' + code + '\n'))
  }

  input(c: Control) {
    if (this.closed || !this.timer || !validControl(c)) return
    this.update(0, c)
    if (!this.server) this.peer?.write(JSON.stringify(c) + '\n')
  }

  private update(i: number, c: Control) {
    this.taps[i] |= c.mask & ~this.controls[i].mask & tapKeys
    this.controls[i] = c
  }

  private start(socket: Socket) {
    const game = match()
    this.timer = setInterval(() => {
      advance(game, this.controls.map((c,i) => ({ ...c, mask: c.mask | this.taps[i] })))
      this.taps.fill(0)
      this.emit({ type: 'frame', game })
      if (game.scores.includes(goal)) {
        clearInterval(this.timer)
        socket.end(JSON.stringify(game) + '\n', () => this.close())
      } else if (!socket.writableNeedDrain) socket.write(JSON.stringify(game) + '\n')
    }, 20)
  }
}

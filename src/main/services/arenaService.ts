import { createServer, Socket, type Server } from 'node:net'
import { advance, goal, height, inspectTicks, swingTicks, keys, magazine, match, reloadTicks, width, type ArenaEvent, type Control, type Match } from '@shared/pulseArena'
import { addresses, addressIndex, decode, listenLines, makeCode, RoomDiscovery } from './lanRoom'

const port = 43991
const protocol = 'PULSE4 '
const prefix = protocol+'ROOM '
const bounded = (n: number, max: number) => Number.isInteger(n) && n >= 0 && n <= max

function validControl(c: Control) {
  return c && (c.seq === undefined || bounded(c.seq,Number.MAX_SAFE_INTEGER)) &&
    bounded(c.mask, 4095) && Number.isFinite(c.yaw) && Math.abs(c.yaw) <= 7 &&
    Number.isFinite(c.tilt) && Math.abs(c.tilt) <= 1.38
}

function validMatch(g: Match) {
  return g && bounded(g.countdown, 150) && bounded(g.pause, 100) && bounded(g.remaining,4500) &&
    Array.isArray(g.scores) && g.scores.length === 2 && g.scores.every(n => bounded(n, goal)) &&
    Array.isArray(g.players) && g.players.length === 2 && g.players.every(p =>
      p && bounded(p.ack,Number.MAX_SAFE_INTEGER) &&
      p.x > 0 && p.x < width && p.y > 0 && p.y < height &&
      [p.x,p.y,p.z,p.vx,p.vy,p.vz,p.yaw,p.tilt,p.crouch,p.kick,p.stride,p.hitX,p.hitY,p.hitZ].every(n => Number.isFinite(n) && Math.abs(n)<10000) &&
      typeof p.headshot === 'boolean' && typeof p.jumpHeld === 'boolean' &&
      typeof p.knife === 'boolean' && typeof p.inspectHeld === 'boolean' &&
      bounded(p.swing,swingTicks) && bounded(p.inspect,inspectTicks(p.knife)) &&
      bounded(p.ammo,magazine) && bounded(p.reserve,90) && bounded(p.reload,reloadTicks) && bounded(p.burst,15) &&
      bounded(p.hp, 100) && bounded(p.flash, 5) && bounded(p.hurt, 8))
}

export class ArenaRoom {
  private server?: Server
  private peer?: Socket
  private sockets = new Set<Socket>()
  private timer?: NodeJS.Timeout
  private closed = false
  private controls: Control[] = [0, Math.PI].map(yaw => ({ mask: 0, yaw, tilt: 0 }))
  private pending: Control[][] = [[],[]]
  private missed = [0,0]

  private discovery: RoomDiscovery

  constructor(private emit: (event: ArenaEvent) => void) {
    this.discovery = new RoomDiscovery(port, prefix, emit)
  }

  discover() {
    this.discovery.discover()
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
          if (this.peer || line !== protocol + code) return void socket.destroy()
          this.peer = socket
          this.discovery.stop()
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
        this.discovery.advertise(address, code)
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
    socket.connect(port, address, () => socket.write(protocol + code + '\n'))
  }

  input(c: Control) {
    if (this.closed || !this.timer || !validControl(c)) return
    this.update(0, c)
    if (!this.server) this.peer?.write(JSON.stringify(c) + '\n')
  }

  private update(i: number, c: Control) {
    const queue = this.pending[i]
    if (!this.server || c.seq === undefined) {
      queue.length = 0
      this.controls[i] = c
      return
    }
    // 客机心跳可能重发最后一帧。每个编号只入队一次。
    const last = queue.at(-1) ?? this.controls[i]
    if (c.seq>(last.seq ?? 0) && queue.length<12) queue.push(c)
  }

  private nextControl(i: number): Control {
    const input = this.pending[i].shift()
    if (input) {
      this.missed[i] = 0
      this.controls[i] = input
      return input
    }
    const last = this.controls[i]
    if (last.seq === undefined) return last
    // 短暂缺帧时等待输入，持续断流则松开按键，让角色自然落地。
    if (++this.missed[i]<=3) return { ...last, mask:last.mask & keys.KeyF }
    return { yaw:last.yaw, tilt:last.tilt, mask:0 }
  }

  private start(socket: Socket) {
    const game = match()
    let due = performance.now()+20
    this.timer = setInterval(() => {
      // 与客户端使用相同的 20 ms 步长，避免定时器晚唤醒导致输入持续积压。
      const now = performance.now()
      if (now<due) return
      due = Math.max(due,now-80)
      while (due<=now && !game.scores.includes(goal)) {
        advance(game, [this.nextControl(0),this.nextControl(1)])
        due += 20
      }
      this.emit({ type: 'frame', game })
      if (game.scores.includes(goal)) {
        clearInterval(this.timer)
        socket.end(JSON.stringify(game) + '\n', () => this.close())
      } else if (!socket.writableNeedDrain) socket.write(JSON.stringify(game) + '\n')
    }, 10)
  }
}

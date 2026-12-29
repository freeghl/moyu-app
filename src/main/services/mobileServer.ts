import { randomBytes, randomInt } from 'node:crypto'
import { createServer, type Server } from 'node:http'
import { hostname, networkInterfaces } from 'node:os'
import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { app } from 'electron'
import { WebSocketServer, WebSocket } from 'ws'
import type { openWorkbench } from './agentService'
import type {
  MobileCommand,
  MobileDecideAction,
  MobileDetail,
  MobileSend,
  MobileState,
  MobileStatus
} from '../../shared/agentMobile'

type Workbench = Awaited<ReturnType<typeof openWorkbench>>
type Settings = Extract<MobileCommand, { action: 'start' }>
type Device = {
  id: string
  ip: string
  name: string
  platform: string
  socket?: WebSocket
  token?: string
  job: string
  lastSeen: number
}
type PersistedDevice = Pick<Device, 'id' | 'ip' | 'name' | 'platform' | 'token' | 'lastSeen'>

const secret = () => randomBytes(32).toString('hex')
const option = ({ id, name }: { id: string; name: string }) => ({ id, name })
const decideActions = new Set<MobileDecideAction>(['continue', 'revise', 'pause', 'cancel', 'accept'])
const sanitizeText = (value: unknown, max: number, fallback: string) => {
  if (typeof value !== 'string') return fallback
  const trimmed = value.trim().slice(0, max)
  return trimmed || fallback
}
const allowedOrigin = (origin: string | undefined, serverUrl: string) => {
  if (!origin) return true
  if (origin === serverUrl) return true
  if (/^(capacitor|ionic):\/\/localhost$/i.test(origin)) return true
  return /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)
}

const page = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Agent 工作台</title><link rel="stylesheet" href="/mobile.css"></head>
<body><div id="app"></div><script type="module" src="/mobile.js"></script></body></html>`

function hosts() {
  return Object.entries(networkInterfaces()).flatMap(([label, entries]) =>
    (entries ?? []).filter(({ family, address }) => family === 'IPv4' &&
      /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.)/.test(address))
      .map(({ address }) => ({ id: address, name: label + ' · ' + address })))
    .sort((a, b) => Number(b.id.startsWith('100.')) - Number(a.id.startsWith('100.')))
}

function send(socket: WebSocket | undefined, data: unknown) {
  if (socket?.readyState !== WebSocket.OPEN) return
  if (socket.bufferedAmount > 2_000_000) return socket.terminate()
  socket.send(JSON.stringify(data))
}

export class MobileServer {
  private readonly addresses: typeof hosts
  private readonly assetsDir?: string
  constructor(addresses = hosts, assetsDir?: string) {
    this.addresses = addresses
    this.assetsDir = assetsDir
  }
  private server?: Server
  private ws?: WebSocketServer
  private workbench!: Workbench
  private config!: Settings
  private devices = new Map<string, Device>()
  private devicesLoaded = false
  private url = ''
  private pair = ''
  private pairCode = ''
  private pairFailures = 0
  private expires = 0
  private heartbeat?: ReturnType<typeof setInterval>
  get enabled() { return !!this.server }

  private storePath() {
    try {
      return join(app.getPath('userData'), 'agent-mobile-devices.json')
    } catch {
      return ''
    }
  }

  private loadDevices() {
    if (this.devicesLoaded) return
    this.devicesLoaded = true
    const file = this.storePath()
    if (!file || !existsSync(file)) return
    try {
      const parsed = JSON.parse(readFileSync(file, 'utf8'))
      if (!Array.isArray(parsed)) return
      for (const item of parsed) {
        if (!item || typeof item.id !== 'string' || typeof item.token !== 'string' || !item.token) continue
        if (this.devices.has(item.id)) continue
        this.devices.set(item.id, {
          id: item.id,
          ip: typeof item.ip === 'string' ? item.ip : '',
          name: sanitizeText(item.name, 40, '移动设备'),
          platform: sanitizeText(item.platform, 20, 'unknown'),
          token: item.token,
          job: '',
          lastSeen: typeof item.lastSeen === 'number' ? item.lastSeen : 0
        })
      }
    } catch {
      // Ignore corrupt persisted device list
    }
  }

  private saveDevices() {
    const file = this.storePath()
    if (!file) return
    const list: PersistedDevice[] = []
    for (const d of this.devices.values()) {
      if (!d.token) continue
      list.push({
        id: d.id,
        ip: d.ip,
        name: d.name,
        platform: d.platform,
        token: d.token,
        lastSeen: d.lastSeen
      })
    }
    try {
      const tmp = file + '.tmp'
      writeFileSync(tmp, JSON.stringify(list, null, 2), { encoding: 'utf8', mode: 0o600 })
      renameSync(tmp, file)
    } catch {
      // Ignore write failures when userData is unavailable
    }
  }

  private issuePair() {
    this.pair = secret()
    this.pairCode = String(randomInt(100000, 1000000))
    this.expires = Date.now() + 120000
    this.pairFailures = 0
  }

  private clearPair() {
    this.pair = ''
    this.pairCode = ''
    this.expires = 0
    this.pairFailures = 0
  }

  async control(workbench: Workbench, command: MobileCommand): Promise<MobileStatus> {
    this.loadDevices()
    const addresses = this.addresses()
    if (command.action === 'start') {
      if (this.server) throw Error('服务已开启')
      if (!addresses.some(h => h.id === command.host)) throw Error('请选择可用网卡')
      if (!command.spaces.every(id => workbench.state.spaces.some(s => s.id === id))) {
        throw Error('工作空间已变化，请重新选择')
      }
      this.workbench = workbench
      this.config = command
      await this.start(command.host)
    }
    if (command.action === 'stop') this.stop()
    if (this.url && (command.action === 'refresh' || command.action === 'start')) {
      this.issuePair()
    }
    if (command.action === 'approve' || command.action === 'revoke') {
      const device = this.devices.get(command.id)
      if (device && command.action === 'revoke') {
        const hadToken = !!device.token
        this.devices.delete(command.id)
        device.socket?.close(4001)
        if (hadToken) this.saveDevices()
      } else if (device?.socket && !device.token) {
        device.token = secret()
        device.lastSeen = Date.now()
        this.saveDevices()
        this.sync(device, true)
      }
    }
    const pairValid = Date.now() < this.expires
    return {
      hosts: addresses,
      hostName: hostname(),
      url: this.url,
      spaces: this.url ? this.config.spaces : [],
      pair: pairValid ? this.pair : '',
      pairCode: pairValid ? this.pairCode : '',
      expires: this.expires,
      devices: Array.from(this.devices.values(), d => ({
        id: d.id,
        ip: d.ip,
        name: d.name,
        platform: d.platform,
        pending: !d.token,
        online: !!d.socket,
        lastSeen: d.lastSeen
      }))
    }
  }

  stop() {
    clearInterval(this.heartbeat)
    for (const [id, device] of this.devices) {
      device.socket?.close(1001)
      device.socket = undefined
      if (!device.token) this.devices.delete(id)
    }
    this.ws?.clients.forEach(socket => socket.close(1001))
    this.ws?.close()
    this.server?.close()
    this.server?.closeAllConnections()
    this.server = this.ws = undefined
    this.url = ''
    this.clearPair()
  }

  private async start(host: string) {
    this.loadDevices()
    const assets = new Map([
      ['/', ['text/html', page]],
      ['/mobile.js', ['text/javascript', readFileSync(join(this.assetsDir ?? __dirname, 'mobile.js'), 'utf8')]],
      ['/mobile.css', ['text/css', readFileSync(join(this.assetsDir ?? __dirname, 'mobile.css'), 'utf8')]]
    ])
    const address = host + ':9527'
    const server = this.server = createServer((req, res) => {
      if (req.headers.host !== address) {
        res.writeHead(404).end()
        return
      }
      if (req.url === '/api/ping') {
        const corsHeaders = {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type',
          'Cache-Control': 'no-store'
        }
        if (req.method === 'OPTIONS') {
          res.writeHead(204, corsHeaders).end()
          return
        }
        if (req.method === 'GET') {
          res.writeHead(200, {
            ...corsHeaders,
            'Content-Type': 'application/json; charset=utf-8'
          }).end(JSON.stringify({
            ok: true,
            app: 'moyu-agent',
            version: 2,
            hostName: hostname(),
            url: this.url,
            capabilities: ['agent-workbench', 'task-decide', 'ping']
          }))
          return
        }
      }
      const asset = assets.get(req.url ?? '')
      if (req.method !== 'GET' || !asset) {
        res.writeHead(404).end()
        return
      }
      res.writeHead(200, {
        'Content-Type': asset[0] + '; charset=utf-8', 'Cache-Control': 'no-store',
        'Referrer-Policy': 'no-referrer', 'X-Content-Type-Options': 'nosniff',
        'Content-Security-Policy': "default-src 'none'; script-src 'self'; style-src 'self'; connect-src ws://" + address + "; frame-ancestors 'none'; base-uri 'none'"
      }).end(asset[1])
    })
    server.maxConnections = 48
    const ws = this.ws = new WebSocketServer({ noServer: true, maxPayload: 64000 })
    server.on('upgrade', (req, socket, head) => {
      if (
        req.headers.host !== address ||
        !allowedOrigin(req.headers.origin, this.url) ||
        req.url !== '/ws' ||
        ws.clients.size >= 16
      ) {
        socket.destroy()
        return
      }
      ws.handleUpgrade(req, socket, head, client => this.connect(client, req.socket.remoteAddress ?? ''))
    })
    try {
      await new Promise<void>((resolve, reject) => {
        server.once('error', reject)
        server.listen(9527, host, () => resolve())
      })
    } catch (e) { this.stop(); throw e }
    this.url = 'http://' + address
    const waiting = new WeakSet<WebSocket>()
    this.heartbeat = setInterval(() => ws.clients.forEach(socket => {
      if (waiting.has(socket)) return socket.terminate()
      waiting.add(socket)
      socket.once('pong', () => waiting.delete(socket))
      socket.ping()
    }), 25000)
  }

  private connect(socket: WebSocket, ip: string) {
    let device: Device | undefined
    let busy = false
    let count = 0
    let reset = Date.now()
    const timeout = setTimeout(() => { if (!device?.token) socket.close(4001) }, 60000)
    socket.on('error', () => socket.terminate())
    socket.on('close', () => {
      clearTimeout(timeout)
      if (device?.socket !== socket) return
      device.socket = undefined
      if (!device.token) this.devices.delete(device.id)
    })
    socket.on('message', async raw => {
      if (Date.now() - reset > 10000) { count = 0; reset = Date.now() }
      if (++count > 40) return socket.close(4001)
      try {
        const msg = JSON.parse(raw.toString())
        if (!device) {
          if (msg.type === 'pair') {
            const key = typeof msg.key === 'string' ? msg.key.trim().replace(/\s+/g, '') : ''
            const valid = Date.now() < this.expires &&
              ((this.pair && key === this.pair) || (this.pairCode && key === this.pairCode))
            if (valid) {
              this.clearPair()
              clearTimeout(timeout)
              const id = randomBytes(4).toString('hex')
              device = {
                id,
                ip,
                name: sanitizeText(msg.name, 40, '移动设备'),
                platform: sanitizeText(msg.platform, 20, 'unknown'),
                token: secret(),
                socket,
                job: '',
                lastSeen: Date.now()
              }
              this.devices.set(id, device)
              this.saveDevices()
              this.sync(device, true)
              return
            }
            if (Date.now() < this.expires && (this.pair || this.pairCode)) {
              this.pairFailures++
              if (this.pairFailures >= 5) this.clearPair()
            }
            send(socket, { type: 'error', text: '配对码无效或已过期，请在电脑端刷新后重试' })
            socket.close(4001)
            return
          }
          const known = Array.from(this.devices.values()).find(d => d.token && d.token === msg.key)
          if (msg.type !== 'auth' || !known) return socket.close(4001)
          clearTimeout(timeout)
          known.socket?.close(4002)
          device = known
          device.socket = socket
          device.ip = ip
          device.lastSeen = Date.now()
          if (typeof msg.name === 'string' && msg.name.trim()) {
            device.name = sanitizeText(msg.name, 40, device.name)
          }
          if (typeof msg.platform === 'string' && msg.platform.trim()) {
            device.platform = sanitizeText(msg.platform, 20, device.platform)
          }
          this.saveDevices()
          this.sync(device, true)
          return
        }
        if (socket.readyState !== WebSocket.OPEN || !device.token || device.socket !== socket ||
          !this.devices.has(device.id)) return socket.close(4001)
        device.lastSeen = Date.now()
        if (msg.type === 'ping') {
          send(socket, { type: 'pong', ts: Date.now() })
          return
        }
        if (msg.type === 'watch' && typeof msg.job === 'string') {
          device.job = msg.job
          this.sync(device)
        } else if (msg.type === 'send' && !busy) {
          busy = true
          try {
            const id = await this.submit(msg)
            send(socket, { type: 'sent', id })
          } finally { busy = false }
        } else if (msg.type === 'decide' && !busy) {
          busy = true
          try {
            if (typeof msg.job !== 'string' || !Number.isInteger(msg.version) || !decideActions.has(msg.action)) {
              throw Error('无效的任务操作请求')
            }
            const job = this.workbench.state.jobs.find(j => j.id === msg.job && this.canAccess(j.space.id))
            if (!job) throw Error('会话不存在或无访问权限')
            const note = typeof msg.note === 'string' ? msg.note.trim().slice(0, 8000) : undefined
            await this.workbench.decide({
              id: job.id,
              version: msg.version,
              action: msg.action,
              note: note || undefined
            })
            send(socket, { type: 'decided', id: job.id, action: msg.action })
          } finally { busy = false }
        }
      } catch (e) {
        send(socket, { type: 'error', text: e instanceof Error ? e.message : '操作失败' })
      }
    })
  }

  private canAccess(id: string) {
    return !this.config.spaces.length || this.config.spaces.includes(id)
  }

  private async submit(msg: MobileSend) {
    const { space, team, role, engine, task } = msg
    const goal = typeof msg.text === 'string' ? msg.text.trim() : ''
    const { state, start, decide } = this.workbench
    const target = state.spaces.find(s => s.id === space && this.canAccess(s.id))
    if (!target || !goal || goal.length > 8000 || !Number.isInteger(role)) throw Error('请检查空间和消息内容')
    if (msg.job) {
      const job = state.jobs.find(j => j.id === msg.job && j.space.id === space)
      if (!job) throw Error('会话不存在')
      await decide({ id: job.id, version: job.version, action: 'chat', note: goal, role })
      return job.id
    }
    const roster = state.teams?.find(t => t.id === team)
    if (!roster || !roster.roles[role] || (engine && !this.config.engines.some(e => e.id === engine))) {
      throw Error('请重新选择团队和 Agent')
    }
    return start({
      space: target, goal, write: false, autoApply: false, files: target.projects.map(() => []),
      mode: 'review', dispatchMode: 'direct',
      ...(task ? { orders: [{ id: team }] } : { chatRole: role, chatTeam: team, chatEngine: engine || undefined })
    })
  }

  private sync(device: Device, authenticate = false) {
    if (!device.token || !device.socket) return
    const { spaces, teams, jobs } = this.workbench.state
    const visible = spaces.filter(s => this.canAccess(s.id))
    const ids = new Set(visible.map(s => s.id))
    const allowed = jobs.filter(j => ids.has(j.space.id))
    const state: MobileState = {
      spaces: visible.map(option),
      engines: this.config.engines.map(option),
      teams: (teams ?? []).map(t => ({ ...option(t), roles: t.roles.map(r => r.name) })),
      jobs: allowed.map(j => ({ id: j.id, goal: j.goal.slice(0, 100), created: j.created,
        phase: j.phase, space: j.space.id, chatRole: j.chatRole }))
    }
    const job = allowed.find(j => j.id === device.job)
    const detail: MobileDetail | undefined = job && {
      id: job.id,
      goal: job.goal,
      phase: job.phase,
      version: job.version,
      stage: job.stage,
      chatRole: job.chatRole,
      roles: job.space.roles.map(r => r.name),
      steps: (job.steps ?? []).map(({ task, role, result }) => ({ task, role, result })),
      pendingChats: job.pendingChats,
      output: job.output,
      error: job.error,
      plan: job.plan,
      review: job.review,
      messages: job.messages,
      turns: (job.turns ?? []).map(({ role, name, question, answer, error, request }) =>
        ({ role, name, question, answer, error, request }))
    }
    send(device.socket, {
      type: 'state',
      hostName: hostname(),
      capabilities: ['agent-workbench', 'task-decide', 'ping'],
      state,
      detail,
      token: authenticate ? device.token : undefined
    })
  }

  changed() { this.devices.forEach(device => this.sync(device)) }
  output(chunk: { id: string; output: string }) {
    this.devices.forEach(d => {
      if (d.token && d.job === chunk.id && this.workbench.state.jobs.some(j =>
        j.id === chunk.id && this.canAccess(j.space.id))) send(d.socket, { type: 'output', ...chunk })
    })
  }
}
export const mobileServer = new MobileServer()

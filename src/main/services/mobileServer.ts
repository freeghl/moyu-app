import { randomBytes, randomInt } from 'node:crypto'
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http'
import type { Duplex } from 'node:stream'
import type { Socket as NetSocket } from 'node:net'
import { hostname, networkInterfaces } from 'node:os'
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { basename, extname, join } from 'node:path'
import { app, powerSaveBlocker } from 'electron'
import { WebSocketServer, WebSocket } from 'ws'
import type { openWorkbench } from './agentService'
import { ideaStore, normalizeIdeaColor, normalizeIdeaStatus } from './ideaStore'
import { aiClientService } from './aiClientService'
import { aiConfigStore } from './aiConfigStore'
import {
  buildIdeaAiMessages,
  extractIdeaTags,
  type IdeaAiMode,
  type IdeaItem,
  type IdeaUpdateInput
} from '../../shared/idea'
import { templates } from '../../shared/agentEngines'
import { supportsModelChoice } from '../../shared/agentModels'
import type { ModelChoice, TaskNotifyPayload } from '../../shared/agent'
import type {
  MobileAttachment,
  MobileCommand,
  MobileDecideAction,
  MobileDetail,
  MobileEngineOption,
  MobileFrpConfig,
  MobileSend,
  MobileState,
  MobileStatus,
  MobileTunnelProvider
} from '../../shared/agentMobile'
import { MobileTunnelService, resolveBinary } from './mobileTunnelService'
import {
  getCachedCatalogs,
  getCachedSubscriptions,
  getCatalogLoading,
  readModelCatalog,
  refreshAllSubscriptions,
  subscribeSubscriptionChanges
} from './agentSubscription'

type Workbench = Awaited<ReturnType<typeof openWorkbench>>
type Settings = Extract<MobileCommand, { action: 'start' }>
type MobileNotifyMessage = {
  type: 'notify'
  id: string
  taskId: string
  spaceId: string
  status: TaskNotifyPayload['status']
  isChat: boolean
  title: string
  body: string
  at: number
}
type Device = {
  id: string
  ip: string
  name: string
  platform: string
  clientId?: string
  socket?: WebSocket
  token?: string
  job: string
  lastSeen: number
  pairedAt?: number
  customName?: boolean
  supportsNotifyAck?: boolean
  pendingNotifications?: MobileNotifyMessage[]
}
type PersistedDevice = Pick<
  Device,
  'id' | 'ip' | 'name' | 'platform' | 'token' | 'lastSeen' | 'clientId' | 'pairedAt' | 'customName'
>
interface PersistedMobileStore {
  version: 2
  hostId: string
  lastHost?: string
  lastSpaces?: string[]
  lastEngines?: MobileEngineOption[]
  autoStart?: boolean
  tunnel?: {
    provider: MobileTunnelProvider
    customUrl?: string
    sakuraToken?: string
    sakuraTunnelId?: string
    ngrokToken?: string
    ngrokDomain?: string
    frp?: MobileFrpConfig
    autoStart?: boolean
    devtunnelId?: string
  }
  devices: PersistedDevice[]
}

type UploadedFileRecord = {
  id: string
  deviceId: string
  name: string
  size: number
  mime: string
  path: string
  isText: boolean
  uploadedAt: number
}
const MAX_UPLOAD_BYTES = 20 * 1024 * 1024
const MAX_ATTACHMENTS_PER_MSG = 5
const MAX_TEXT_INLINE_BYTES = 64 * 1024
const MAX_TOTAL_INLINE_CHARS = 40_000
const UPLOAD_RECORD_TTL_MS = 24 * 60 * 60 * 1000
const TEXT_FILE_EXTS = new Set([
  '.txt', '.md', '.markdown', '.json', '.js', '.mjs', '.cjs', '.ts', '.tsx', '.jsx', '.vue', '.svelte',
  '.html', '.htm', '.css', '.scss', '.less', '.xml', '.svg', '.yaml', '.yml', '.toml', '.ini', '.conf',
  '.env', '.properties', '.csv', '.tsv', '.sql', '.sh', '.bash', '.zsh', '.ps1', '.bat', '.cmd',
  '.py', '.java', '.kt', '.go', '.rs', '.c', '.h', '.cpp', '.hpp', '.cs', '.php', '.rb', '.swift',
  '.log', '.diff', '.patch', '.dockerfile', '.gitignore'
])
const MOBILE_CAPABILITIES = [
  'agent-workbench', 'task-decide', 'ping', 'idea-vault', 'public-tunnel',
  'direct-workspace', 'task-notify', 'quota-sync', 'streaming-output', 'file-upload', 'abort-reply', 'model-switch'
]

function sanitizeUploadFileName(raw: string): string {
  let decoded = raw
  try {
    decoded = decodeURIComponent(raw)
  } catch {
    // 保留原始字符串
  }
  const base = basename(decoded.replace(/\\/g, '/')).replace(/[\0-\x1f<>:"/\\|?*]+/g, '_').trim()
  if (!base || base === '.' || base === '..') return 'upload.bin'
  return base.slice(0, 120)
}

function isTextUpload(fileName: string, mime: string, buf: Buffer): boolean {
  if (buf.length > MAX_TEXT_INLINE_BYTES) return false
  if (buf.includes(0)) return false
  const lowerMime = mime.toLowerCase()
  if (
    lowerMime.startsWith('text/') ||
    lowerMime.includes('json') ||
    lowerMime.includes('xml') ||
    lowerMime.includes('javascript') ||
    lowerMime.includes('typescript') ||
    lowerMime.includes('yaml') ||
    lowerMime.includes('x-sh')
  ) {
    return true
  }
  return TEXT_FILE_EXTS.has(extname(fileName).toLowerCase())
}

function formatUploadSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

const secret = () => randomBytes(32).toString('hex')
const HEARTBEAT_INTERVAL_MS = 20_000
const HEARTBEAT_SKIP_RECENT_MS = 18_000
const HEARTBEAT_MAX_MISSED = 3
const TCP_KEEPALIVE_DELAY_MS = 15_000
const MAX_PENDING_NOTIFICATIONS = 20
const PENDING_NOTIFICATION_TTL_MS = 24 * 60 * 60 * 1000
const option = ({ id, name }: { id: string; name: string }) => ({ id, name })
const decideActions = new Set<MobileDecideAction>(['continue', 'revise', 'pause', 'cancel', 'accept'])
const ideaAiModes = new Set<IdeaAiMode>(['expand', 'tasks', 'tags'])
const sanitizeText = (value: unknown, max: number, fallback: string) => {
  if (typeof value !== 'string') return fallback
  const trimmed = value.trim().slice(0, max)
  return trimmed || fallback
}
const IMAGE_EXT_MIME: Record<string, string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.bmp': 'image/bmp',
  '.heic': 'image/heic',
  '.heif': 'image/heif',
  '.avif': 'image/avif'
}

function resolveUploadMime(fileName: string, rawMime: string): string {
  const cleaned = sanitizeText(rawMime, 100, '')
  if (cleaned && cleaned !== 'application/octet-stream') return cleaned
  const inferred = IMAGE_EXT_MIME[extname(fileName).toLowerCase()]
  return inferred || cleaned || 'application/octet-stream'
}

function normalizeOrigin(url: string): string {
  if (!url) return ''
  try {
    return new URL(url).origin
  } catch {
    return url.replace(/\/+$/, '')
  }
}

const allowedOrigin = (origin: string | undefined, serverUrl: string, publicUrl: string) => {
  if (!origin) return true
  const norm = normalizeOrigin(origin)
  if (serverUrl && norm === normalizeOrigin(serverUrl)) return true
  if (publicUrl && norm === normalizeOrigin(publicUrl)) return true
  if (/^(capacitor|ionic):\/\/localhost$/i.test(norm)) return true
  return /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(norm)
}

const isLoopbackAddress = (addr: string | undefined) =>
  addr === '127.0.0.1' || addr === '::1' || addr === '::ffff:127.0.0.1'

const page = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content">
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
  private loopbackServer?: Server
  private ws?: WebSocketServer
  private workbench!: Workbench
  private config!: Settings
  private devices = new Map<string, Device>()
  private devicesLoaded = false
  private hostId = ''
  private lastHost = ''
  private lastSpaces: string[] = []
  private lastEngines: MobileEngineOption[] = []
  private autoStart = false
  private url = ''
  private pair = ''
  private pairCode = ''
  private pairFailures = 0
  private expires = 0
  private heartbeat?: ReturnType<typeof setInterval>
  private socketHealth = new WeakMap<WebSocket, { missedPongs: number; lastActivity: number }>()
  private powerBlockerId?: number
  private tunnelCheckTimer?: ReturnType<typeof setTimeout>
  private ideaUnsub?: () => void
  private subscriptionUnsub?: () => void
  private lastQuotaManualRefresh = 0
  private ideaAiRequests = new Map<string, Set<string>>()
  private uploadedFiles = new Map<string, UploadedFileRecord>()
  private readonly tunnel = new MobileTunnelService({
    onStateChange: () => {
      this.changed()
    },
    onDevTunnelId: () => {
      this.saveStore()
    }
  })
  get enabled() { return !!this.server }

  private getPublicUrl(): string {
    return this.server ? this.tunnel.activePublicUrl : ''
  }

  private getActiveUrls(): string[] {
    const out: string[] = []
    const push = (u: string) => {
      if (u && !out.includes(u)) out.push(u)
    }
    push(this.getPublicUrl())
    push(this.url)
    return out
  }

  private checkTunnelConnectivity() {
    return this.tunnel.checkConnectivity({
      serverRunning: Boolean(this.server),
      localUrl: this.url,
      loopbackRunning: Boolean(this.loopbackServer),
      expectedHostId: this.hostId
    })
  }

  private scheduleAutoTunnelCheck() {
    clearTimeout(this.tunnelCheckTimer)
    this.tunnelCheckTimer = setTimeout(() => {
      this.tunnelCheckTimer = undefined
      if (!this.server || this.tunnel.currentPhase !== 'running') return
      void this.checkTunnelConnectivity()
    }, 800)
  }

  private isAllowedHost(
    reqHost: string | undefined,
    address: string,
    isLoopback: boolean,
    reqUrl?: string
  ): boolean {
    if (!reqHost) return false
    if (reqHost === address) return true
    const publicUrl = this.getPublicUrl()
    if (publicUrl) {
      try {
        if (reqHost === new URL(publicUrl).host) return true
      } catch {
        // ignore invalid url
      }
    }
    if (
      isLoopback &&
      (publicUrl || this.tunnel.currentPhase === 'starting' || reqUrl === '/api/ping')
    ) {
      if (reqHost === '127.0.0.1:9527' || reqHost === 'localhost:9527') return true
    }
    return false
  }

  private extractClientIp(req: IncomingMessage): string {
    const remote = req.socket.remoteAddress ?? ''
    if (isLoopbackAddress(remote) && this.getPublicUrl()) {
      const cfIp = req.headers['cf-connecting-ip']
      if (typeof cfIp === 'string' && cfIp.trim()) {
        return sanitizeText(cfIp.split(',')[0], 64, remote)
      }
      const fwd = req.headers['x-forwarded-for']
      if (typeof fwd === 'string' && fwd.trim()) {
        return sanitizeText(fwd.split(',')[0], 64, remote)
      }
    }
    return remote
  }

  shouldAutoStart(): boolean {
    this.loadDevices()
    return this.autoStart
  }

  async tryAutoStart(workbench: Workbench): Promise<boolean> {
    this.loadDevices()
    if (this.server || !this.autoStart) return false
    const addresses = this.addresses()
    const host = this.lastHost && addresses.some(h => h.id === this.lastHost)
      ? this.lastHost
      : addresses[0]?.id
    if (!host) return false
    const spaces = this.lastSpaces.filter(id => workbench.state.spaces.some(s => s.id === id))
    const engines = this.lastEngines.length ? [...this.lastEngines] : []
    this.workbench = workbench
    this.config = { action: 'start', host, spaces, engines }
    try {
      await this.start(host)
      if (this.tunnel.shouldAutoStart) {
        void this.tunnel.start(9527, this.hostId).then(() => this.scheduleAutoTunnelCheck()).catch(() => {})
      }
      return true
    } catch {
      return false
    }
  }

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
    if (file && existsSync(file)) {
      try {
        const parsed = JSON.parse(readFileSync(file, 'utf8'))
        let list: unknown[] = []
        if (Array.isArray(parsed)) {
          list = parsed
        } else if (parsed && typeof parsed === 'object') {
          const store = parsed as Partial<PersistedMobileStore>
          if (typeof store.hostId === 'string' && store.hostId.trim()) {
            this.hostId = store.hostId.trim()
          }
          if (typeof store.lastHost === 'string') {
            this.lastHost = store.lastHost
          }
          if (Array.isArray(store.lastSpaces)) {
            this.lastSpaces = store.lastSpaces.filter((id): id is string => typeof id === 'string')
          }
          if (Array.isArray(store.lastEngines)) {
            this.lastEngines = store.lastEngines.filter(
              (e): e is MobileEngineOption =>
                !!e && typeof e.id === 'string' && typeof e.name === 'string'
            )
          }
          if (typeof store.autoStart === 'boolean') {
            this.autoStart = store.autoStart
          }
          if (store.tunnel && typeof store.tunnel === 'object') {
            this.tunnel.hydrate(store.tunnel)
          }
          if (Array.isArray(store.devices)) {
            list = store.devices
          }
        }
        for (const item of list) {
          const rec = item as Partial<PersistedDevice> | null
          if (!rec || typeof rec.id !== 'string' || typeof rec.token !== 'string' || !rec.token) continue
          if (this.devices.has(rec.id)) continue
          this.devices.set(rec.id, {
            id: rec.id,
            ip: typeof rec.ip === 'string' ? rec.ip : '',
            name: sanitizeText(rec.name, 40, '移动设备'),
            platform: sanitizeText(rec.platform, 20, 'unknown'),
            clientId: typeof rec.clientId === 'string' && rec.clientId.trim() ? rec.clientId.trim().slice(0, 64) : undefined,
            token: rec.token,
            job: '',
            lastSeen: typeof rec.lastSeen === 'number' ? rec.lastSeen : 0,
            pairedAt: typeof rec.pairedAt === 'number' ? rec.pairedAt : (typeof rec.lastSeen === 'number' ? rec.lastSeen : undefined),
            customName: Boolean(rec.customName)
          })
        }
      } catch {
        // Ignore corrupt persisted device list
      }
    }
    if (!this.hostId) {
      this.hostId = randomBytes(8).toString('hex')
      this.saveStore()
    }
  }

  private saveDevices() {
    this.saveStore()
  }

  private saveStore() {
    const file = this.storePath()
    if (!file) return
    const devices: PersistedDevice[] = []
    for (const d of this.devices.values()) {
      if (!d.token) continue
      devices.push({
        id: d.id,
        ip: d.ip,
        name: d.name,
        platform: d.platform,
        token: d.token,
        lastSeen: d.lastSeen,
        ...(d.clientId ? { clientId: d.clientId } : {}),
        ...(d.pairedAt ? { pairedAt: d.pairedAt } : {}),
        ...(d.customName ? { customName: true } : {})
      })
    }
    const store: PersistedMobileStore = {
      version: 2,
      hostId: this.hostId || (this.hostId = randomBytes(8).toString('hex')),
      ...(this.lastHost ? { lastHost: this.lastHost } : {}),
      lastSpaces: this.lastSpaces,
      lastEngines: this.lastEngines,
      autoStart: this.autoStart,
      tunnel: this.tunnel.exportConfig(),
      devices
    }
    try {
      const tmp = file + '.tmp'
      writeFileSync(tmp, JSON.stringify(store, null, 2), { encoding: 'utf8', mode: 0o600 })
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
      this.lastHost = command.host
      this.lastSpaces = [...command.spaces]
      this.lastEngines = [...command.engines]
      this.saveStore()
      await this.start(command.host)
      if (this.tunnel.shouldAutoStart) {
        void this.tunnel.start(9527, this.hostId).then(() => this.scheduleAutoTunnelCheck()).catch(() => {})
      }
    }
    if (command.action === 'stop') this.stop()
    if (command.action === 'tunnel-set-config') {
      this.tunnel.setConfig({
        provider: command.provider,
        customUrl: command.customUrl,
        sakuraToken: command.sakuraToken,
        sakuraTunnelId: command.sakuraTunnelId,
        ngrokToken: command.ngrokToken,
        ngrokDomain: command.ngrokDomain,
        frp: command.frp,
        autoStart: command.autoStart
      })
      this.saveStore()
    }
    if (command.action === 'tunnel-install') {
      await this.tunnel.install(command.provider)
    }
    if (command.action === 'tunnel-login-start') {
      await this.tunnel.startDevTunnelLogin()
    }
    if (command.action === 'tunnel-login-cancel') {
      this.tunnel.cancelDevTunnelLogin()
    }
    if (command.action === 'tunnel-open-login') {
      this.tunnel.openLoginPage()
    }
    if (command.action === 'tunnel-open-sakura') {
      this.tunnel.openSakuraPanel()
    }
    if (command.action === 'tunnel-open-ngrok') {
      this.tunnel.openNgrokDashboard()
    }
    if (command.action === 'tunnel-start') {
      if (!this.server) throw Error('请先开启手机访问服务')
      await this.tunnel.start(9527, this.hostId, {
        provider: command.provider,
        customUrl: command.customUrl,
        sakuraToken: command.sakuraToken,
        sakuraTunnelId: command.sakuraTunnelId,
        ngrokToken: command.ngrokToken,
        ngrokDomain: command.ngrokDomain,
        frp: command.frp
      })
      this.saveStore()
      this.scheduleAutoTunnelCheck()
    }
    if (command.action === 'tunnel-stop') {
      clearTimeout(this.tunnelCheckTimer)
      this.tunnelCheckTimer = undefined
      this.tunnel.stop()
    }
    if (command.action === 'tunnel-check') {
      await this.checkTunnelConnectivity()
    }
    if (this.url && (command.action === 'refresh' || command.action === 'start')) {
      this.issuePair()
    }
    if (command.action === 'rename') {
      const device = this.devices.get(command.id)
      const trimmed = typeof command.name === 'string' ? command.name.trim().slice(0, 40) : ''
      if (device && trimmed) {
        device.name = trimmed
        device.customName = true
        this.saveStore()
      }
    }
    if (command.action === 'set-auto-start') {
      this.autoStart = Boolean(command.enabled)
      this.saveStore()
    }
    if (command.action === 'approve' || command.action === 'revoke') {
      const device = this.devices.get(command.id)
      if (device && command.action === 'revoke') {
        const hadToken = !!device.token
        this.devices.delete(command.id)
        device.socket?.close(4003)
        if (hadToken) this.saveStore()
      } else if (device?.socket && !device.token) {
        const now = Date.now()
        device.token = secret()
        device.lastSeen = now
        device.pairedAt = device.pairedAt || now
        this.saveStore()
        this.sync(device, true)
      }
    }
    const tunnelStatus = this.tunnel.getStatus()
    if (
      tunnelStatus.provider === 'devtunnel' &&
      resolveBinary('devtunnel') &&
      !this.tunnel.hasCheckedDevTunnelAuth()
    ) {
      void this.tunnel.refreshDevTunnelAuth()
    }
    const pairValid = Date.now() < this.expires
    const sortedDevices = Array.from(this.devices.values())
      .sort((a, b) => Number(b.socket?.readyState === WebSocket.OPEN) - Number(a.socket?.readyState === WebSocket.OPEN) || b.lastSeen - a.lastSeen)
      .map(d => ({
        id: d.id,
        ip: d.ip,
        name: d.name,
        platform: d.platform,
        pending: !d.token,
        online: d.socket?.readyState === WebSocket.OPEN,
        lastSeen: d.lastSeen,
        ...(d.pairedAt ? { pairedAt: d.pairedAt } : {}),
        ...(d.customName ? { customName: true } : {})
      }))
    return {
      hosts: addresses,
      hostId: this.hostId,
      hostName: hostname(),
      url: this.url,
      publicUrl: this.getPublicUrl(),
      spaces: this.url ? this.config.spaces : [],
      lastHost: this.lastHost,
      lastSpaces: this.lastSpaces,
      autoStart: this.autoStart,
      tunnel: tunnelStatus,
      pair: pairValid ? this.pair : '',
      pairCode: pairValid ? this.pairCode : '',
      expires: this.expires,
      devices: sortedDevices
    }
  }

  stop() {
    clearInterval(this.heartbeat)
    this.heartbeat = undefined
    if (this.powerBlockerId !== undefined && powerSaveBlocker.isStarted(this.powerBlockerId)) {
      powerSaveBlocker.stop(this.powerBlockerId)
    }
    this.powerBlockerId = undefined
    clearTimeout(this.tunnelCheckTimer)
    this.tunnelCheckTimer = undefined
    this.tunnel.stop()
    this.ideaUnsub?.()
    this.ideaUnsub = undefined
    this.subscriptionUnsub?.()
    this.subscriptionUnsub = undefined
    for (const reqIds of this.ideaAiRequests.values()) {
      for (const reqId of reqIds) aiClientService.abort(reqId)
    }
    this.ideaAiRequests.clear()
    this.uploadedFiles.clear()
    for (const [id, device] of this.devices) {
      device.socket?.close(1001)
      device.socket = undefined
      if (!device.token) this.devices.delete(id)
    }
    this.ws?.clients.forEach(socket => socket.close(1001))
    this.ws?.close()
    this.loopbackServer?.close()
    this.loopbackServer?.closeAllConnections()
    this.server?.close()
    this.server?.closeAllConnections()
    this.server = this.loopbackServer = this.ws = undefined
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
    const handleHttp = (req: IncomingMessage, res: ServerResponse, isLoopback: boolean) => {
      if (!this.isAllowedHost(req.headers.host, address, isLoopback, req.url)) {
        res.writeHead(404).end()
        return
      }
      const reqPath = (req.url ?? '').split('?')[0]
      if (reqPath === '/api/ping') {
        const corsHeaders = {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type, Accept, X-Tunnel-Skip-AntiPhishing-Page, ngrok-skip-browser-warning',
          'Cache-Control': 'no-store'
        }
        if (req.method === 'OPTIONS') {
          res.writeHead(204, corsHeaders).end()
          return
        }
        if (req.method === 'GET') {
          const publicUrl = this.getPublicUrl()
          res.writeHead(200, {
            ...corsHeaders,
            'Content-Type': 'application/json; charset=utf-8'
          }).end(JSON.stringify({
            ok: true,
            app: 'moyu-agent',
            version: 2,
            hostId: this.hostId,
            hostName: hostname(),
            url: publicUrl || this.url,
            urls: this.getActiveUrls(),
            capabilities: MOBILE_CAPABILITIES
          }))
          return
        }
      }
      if (reqPath === '/api/upload') {
        void this.handleHttpUpload(req, res)
        return
      }
      const asset = assets.get(reqPath)
      if (req.method !== 'GET' || !asset) {
        res.writeHead(404).end()
        return
      }
      const publicUrl = this.getPublicUrl()
      const connectSources = ["'self'", `ws://${address}`]
      if (publicUrl) {
        connectSources.push(publicUrl.replace(/^http/i, 'ws'))
      }
      if (isLoopback) {
        connectSources.push('ws://127.0.0.1:9527', 'ws://localhost:9527')
      }
      res.writeHead(200, {
        'Content-Type': asset[0] + '; charset=utf-8', 'Cache-Control': 'no-store',
        'Referrer-Policy': 'no-referrer', 'X-Content-Type-Options': 'nosniff',
        'Content-Security-Policy': "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' blob: data:; connect-src " + connectSources.join(' ') + "; frame-ancestors 'none'; base-uri 'none'"
      }).end(asset[1])
    }
    const ws = this.ws = new WebSocketServer({ noServer: true, maxPayload: 512000 })
    const handleUpgrade = (req: IncomingMessage, socket: Duplex, head: Buffer, isLoopback: boolean) => {
      if (
        !this.isAllowedHost(req.headers.host, address, isLoopback) ||
        !allowedOrigin(req.headers.origin, this.url, this.getPublicUrl()) ||
        req.url !== '/ws' ||
        ws.clients.size >= 16
      ) {
        socket.destroy()
        return
      }
      const netSocket = socket as NetSocket
      if (typeof netSocket.setKeepAlive === 'function') {
        netSocket.setKeepAlive(true, TCP_KEEPALIVE_DELAY_MS)
      }
      if (typeof netSocket.setNoDelay === 'function') {
        netSocket.setNoDelay(true)
      }
      ws.handleUpgrade(req, socket, head, client => this.connect(client, this.extractClientIp(req)))
    }

    const server = this.server = createServer((req, res) => handleHttp(req, res, false))
    server.maxConnections = 48
    server.on('upgrade', (req, socket, head) => handleUpgrade(req, socket, head, false))
    try {
      await new Promise<void>((resolve, reject) => {
        server.once('error', reject)
        server.listen(9527, host, () => resolve())
      })
    } catch (e) { this.stop(); throw e }

    if (host !== '127.0.0.1') {
      const loopback = createServer((req, res) => handleHttp(req, res, true))
      loopback.maxConnections = 48
      loopback.on('upgrade', (req, socket, head) => handleUpgrade(req, socket, head, true))
      try {
        await new Promise<void>((resolve, reject) => {
          loopback.once('error', reject)
          loopback.listen(9527, '127.0.0.1', () => resolve())
        })
        this.loopbackServer = loopback
      } catch (err) {
        loopback.close()
        console.warn('[moyu] 127.0.0.1:9527 回环监听失败，公网穿透可能不可用：', err)
      }
    }

    this.url = 'http://' + address
    if (this.powerBlockerId === undefined || !powerSaveBlocker.isStarted(this.powerBlockerId)) {
      this.powerBlockerId = powerSaveBlocker.start('prevent-app-suspension')
    }
    this.ideaUnsub?.()
    this.ideaUnsub = ideaStore.subscribe((items) => {
      void this.broadcastIdeas(items)
    })
    this.subscriptionUnsub?.()
    this.subscriptionUnsub = subscribeSubscriptionChanges(() => {
      this.changed()
    })
    void refreshAllSubscriptions(false)
    this.heartbeat = setInterval(() => {
      const now = Date.now()
      let hasActiveDevice = false
      ws.clients.forEach(socket => {
        if (socket.readyState !== WebSocket.OPEN) return
        hasActiveDevice = true
        let health = this.socketHealth.get(socket)
        if (!health) {
          health = { missedPongs: 0, lastActivity: now }
          this.socketHealth.set(socket, health)
        }
        if (now - health.lastActivity < HEARTBEAT_SKIP_RECENT_MS) {
          health.missedPongs = 0
          return
        }
        if (
          health.missedPongs >= HEARTBEAT_MAX_MISSED &&
          now - health.lastActivity >= HEARTBEAT_INTERVAL_MS * HEARTBEAT_MAX_MISSED
        ) {
          socket.terminate()
          return
        }
        health.missedPongs++
        try {
          socket.ping()
        } catch {
          socket.terminate()
        }
      })
      if (hasActiveDevice) {
        void refreshAllSubscriptions(false)
      }
    }, HEARTBEAT_INTERVAL_MS)
  }

  private markSocketAlive(socket: WebSocket) {
    const health = this.socketHealth.get(socket)
    if (health) {
      health.missedPongs = 0
      health.lastActivity = Date.now()
    } else {
      this.socketHealth.set(socket, { missedPongs: 0, lastActivity: Date.now() })
    }
  }

  private connect(socket: WebSocket, ip: string) {
    let device: Device | undefined
    let busy = false
    let count = 0
    let reset = Date.now()
    this.markSocketAlive(socket)
    const timeout = setTimeout(() => { if (!device?.token) socket.close(4001) }, 60000)
    socket.on('pong', () => this.markSocketAlive(socket))
    socket.on('error', () => socket.terminate())
    socket.on('close', () => {
      clearTimeout(timeout)
      this.socketHealth.delete(socket)
      if (device) {
        const reqIds = this.ideaAiRequests.get(device.id)
        if (reqIds) {
          for (const reqId of reqIds) aiClientService.abort(reqId)
          this.ideaAiRequests.delete(device.id)
        }
      }
      if (device?.socket !== socket) return
      device.socket = undefined
      if (!device.token) this.devices.delete(device.id)
    })
    socket.on('message', async raw => {
      this.markSocketAlive(socket)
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
              const now = Date.now()
              const clientId = sanitizeText(msg.clientId, 64, '')
              const existing = clientId
                ? Array.from(this.devices.values()).find(d => d.clientId && d.clientId === clientId)
                : undefined
              if (existing) {
                existing.socket?.close(4002)
                device = existing
                device.socket = socket
                device.ip = ip
                device.token = secret()
                device.platform = sanitizeText(msg.platform, 20, existing.platform)
                device.lastSeen = now
                device.pairedAt = existing.pairedAt || now
                device.supportsNotifyAck = Boolean(msg.supportsNotifyAck)
                if (!existing.customName && typeof msg.name === 'string' && msg.name.trim()) {
                  device.name = sanitizeText(msg.name, 40, existing.name)
                }
              } else {
                const id = randomBytes(4).toString('hex')
                device = {
                  id,
                  ip,
                  name: sanitizeText(msg.name, 40, '移动设备'),
                  platform: sanitizeText(msg.platform, 20, 'unknown'),
                  clientId: clientId || undefined,
                  token: secret(),
                  socket,
                  job: '',
                  lastSeen: now,
                  pairedAt: now,
                  supportsNotifyAck: Boolean(msg.supportsNotifyAck)
                }
                this.devices.set(id, device)
              }
              this.saveStore()
              this.sync(device, true)
              this.flushPendingNotifications(device)
              void refreshAllSubscriptions(false)
              this.warmModelCatalogs()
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
          if (msg.type !== 'auth' || !known) {
            send(socket, { type: 'error', code: 'AUTH_INVALID', text: '授权已失效或已被电脑端撤销，请重新配对' })
            socket.close(4003)
            return
          }
          clearTimeout(timeout)
          known.socket?.close(4002)
          device = known
          device.socket = socket
          device.ip = ip
          device.lastSeen = Date.now()
          device.supportsNotifyAck = Boolean(msg.supportsNotifyAck)
          if (!known.customName && typeof msg.name === 'string' && msg.name.trim()) {
            device.name = sanitizeText(msg.name, 40, device.name)
          }
          if (typeof msg.platform === 'string' && msg.platform.trim()) {
            device.platform = sanitizeText(msg.platform, 20, device.platform)
          }
          const clientId = sanitizeText(msg.clientId, 64, '')
          if (clientId && !device.clientId) {
            device.clientId = clientId
          }
          this.saveStore()
          this.sync(device, true)
          this.flushPendingNotifications(device)
          void refreshAllSubscriptions(false)
          this.warmModelCatalogs()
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
            const id = await this.submit(msg, device)
            device.job = id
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
            const isRunningJob = ['planning', 'executing', 'reviewing', 'chatting'].includes(job.phase)
            const targetVersion = msg.action === 'pause' && isRunningJob ? job.version : msg.version
            await this.workbench.decide({
              id: job.id,
              version: targetVersion,
              action: msg.action,
              note: note || undefined
            })
            send(socket, { type: 'decided', id: job.id, action: msg.action })
          } finally { busy = false }
        } else if (msg.type === 'idea:list') {
          await this.sendIdeasToDevice(device)
        } else if (msg.type === 'idea:sync-ops') {
          await this.handleIdeaSyncOps(device, msg)
        } else if (msg.type === 'idea:ai') {
          void this.startIdeaAi(device, msg)
        } else if (msg.type === 'idea:ai:abort') {
          this.abortIdeaAi(device, msg)
        } else if (msg.type === 'notify:ack') {
          this.ackNotifications(device, msg.ids)
        } else if (msg.type === 'quota:refresh') {
          const now = Date.now()
          if (now - this.lastQuotaManualRefresh < 3000) {
            this.sync(device)
          } else {
            this.lastQuotaManualRefresh = now
            void refreshAllSubscriptions(true)
          }
        } else if (msg.type === 'model:catalog') {
          const engineId = typeof msg.engine === 'string' ? msg.engine.trim() : ''
          const force = Boolean(msg.force)
          const targets = engineId
            ? (supportsModelChoice(engineId) ? [engineId] : [])
            : this.getAvailableEngines().filter(e => e.supportsModel).map(e => e.id)
          if (targets.length) {
            void Promise.allSettled(targets.map(id => readModelCatalog(id, force)))
          } else {
            this.sync(device)
          }
        } else if (msg.type === 'model:set' && !busy) {
          busy = true
          try {
            if (typeof msg.job !== 'string' || !Number.isInteger(msg.role)) {
              throw Error('无效的模型切换请求')
            }
            const job = this.workbench.state.jobs.find(j => j.id === msg.job && this.canAccess(j.space.id))
            if (!job) throw Error('会话不存在或无访问权限')
            const nextEngine = typeof msg.engine === 'string' ? msg.engine.trim() : undefined
            if (nextEngine && !this.getAvailableEngines().some(e => e.id === nextEngine)) {
              throw Error('所选 Agent 不可用，请重新选择')
            }
            const choice = this.normalizeChoice(msg.choice)
            await this.workbench.decide({
              id: job.id,
              version: job.version,
              action: 'set-model',
              role: msg.role,
              engine: nextEngine || undefined,
              choice
            })
            send(socket, { type: 'model:updated', id: job.id, role: msg.role })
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

  private normalizeChoice(raw: unknown): ModelChoice | null | undefined {
    if (raw === undefined) return undefined
    if (raw === null) return null
    if (!raw || typeof raw !== 'object') throw Error('模型参数格式无效')
    const rec = raw as { model?: unknown; effort?: unknown }
    const model = typeof rec.model === 'string' ? rec.model.trim() : ''
    if (!model) return null
    const effort = typeof rec.effort === 'string' && rec.effort.trim() ? rec.effort.trim() : undefined
    return effort ? { model, effort } : { model }
  }

  private warmModelCatalogs() {
    const targets = this.getAvailableEngines().filter(e => e.supportsModel).map(e => e.id)
    if (!targets.length) return
    void Promise.allSettled(targets.map(id => readModelCatalog(id, false)))
  }

  private getAvailableEngines(): MobileEngineOption[] {
    const out: MobileEngineOption[] = []
    const seen = new Set<string>()
    const configuredNames = new Map(this.config.engines.map(e => [e.id, e.name]))
    const availableSet = new Set(this.workbench.state.available)
    for (const e of [...this.workbench.state.engines, ...templates]) {
      if (e.kind !== 'cli' || !availableSet.has(e.id) || seen.has(e.id)) continue
      seen.add(e.id)
      out.push({
        id: e.id,
        name: configuredNames.get(e.id) || `${e.name} · CLI`,
        cli: true,
        supportsModel: supportsModelChoice(e.id)
      })
    }
    for (const e of this.config.engines) {
      if (seen.has(e.id)) continue
      seen.add(e.id)
      out.push({
        id: e.id,
        name: e.name,
        cli: Boolean(e.cli),
        supportsModel: supportsModelChoice(e.id)
      })
    }
    return out
  }

  private pruneUploadedFiles() {
    const cutoff = Date.now() - UPLOAD_RECORD_TTL_MS
    for (const [id, rec] of this.uploadedFiles) {
      if (rec.uploadedAt < cutoff) this.uploadedFiles.delete(id)
    }
  }

  private async handleHttpUpload(req: IncomingMessage, res: ServerResponse) {
    const origin = req.headers.origin
    const corsHeaders: Record<string, string> = {
      'Cache-Control': 'no-store',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Device-Token, X-File-Name, X-Tunnel-Skip-AntiPhishing-Page, ngrok-skip-browser-warning'
    }
    if (origin && allowedOrigin(origin, this.url, this.getPublicUrl())) {
      corsHeaders['Access-Control-Allow-Origin'] = origin
      corsHeaders['Vary'] = 'Origin'
    }
    if (req.method === 'OPTIONS') {
      res.writeHead(204, corsHeaders).end()
      return
    }
    const sendJson = (status: number, body: unknown) => {
      if (res.writableEnded) return
      res.writeHead(status, { ...corsHeaders, 'Content-Type': 'application/json; charset=utf-8' })
        .end(JSON.stringify(body))
    }
    if (req.method !== 'POST') {
      sendJson(405, { ok: false, error: '不支持的请求方法' })
      return
    }
    if (!allowedOrigin(origin, this.url, this.getPublicUrl())) {
      sendJson(403, { ok: false, error: '非法来源' })
      return
    }
    const authHeader = typeof req.headers.authorization === 'string' ? req.headers.authorization : ''
    const headerToken = authHeader.startsWith('Bearer ')
      ? authHeader.slice(7).trim()
      : (typeof req.headers['x-device-token'] === 'string' ? req.headers['x-device-token'].trim() : '')
    const device = headerToken
      ? Array.from(this.devices.values()).find(d => d.token && d.token === headerToken)
      : undefined
    if (!device) {
      sendJson(401, { ok: false, error: '设备未授权或授权已失效' })
      return
    }
    const contentLength = Number(req.headers['content-length'] ?? 0)
    if (Number.isFinite(contentLength) && contentLength > MAX_UPLOAD_BYTES) {
      sendJson(413, { ok: false, error: `单个文件不能超过 ${Math.round(MAX_UPLOAD_BYTES / (1024 * 1024))} MB` })
      return
    }
    const rawName = typeof req.headers['x-file-name'] === 'string' ? req.headers['x-file-name'] : 'upload.bin'
    const fileName = sanitizeUploadFileName(rawName)
    const rawMime = typeof req.headers['content-type'] === 'string' ? req.headers['content-type'].split(';')[0].trim() : ''
    const mime = resolveUploadMime(fileName, rawMime)
    try {
      const buf = await new Promise<Buffer>((resolve, reject) => {
        const chunks: Buffer[] = []
        let total = 0
        let aborted = false
        req.on('data', (chunk: Buffer) => {
          if (aborted) return
          total += chunk.length
          if (total > MAX_UPLOAD_BYTES) {
            aborted = true
            reject(Object.assign(Error(`单个文件不能超过 ${Math.round(MAX_UPLOAD_BYTES / (1024 * 1024))} MB`), { status: 413 }))
            req.resume()
            return
          }
          chunks.push(chunk)
        })
        req.on('end', () => { if (!aborted) resolve(Buffer.concat(chunks, total)) })
        req.on('error', reject)
      })
      if (!buf.length) {
        sendJson(400, { ok: false, error: '不能上传空文件' })
        return
      }
      this.pruneUploadedFiles()
      const id = randomBytes(6).toString('hex')
      const day = new Date().toISOString().slice(0, 10).replace(/-/g, '')
      const dir = join(app.getPath('userData'), 'mobile-uploads', day)
      mkdirSync(dir, { recursive: true })
      const destPath = join(dir, `${id}-${fileName}`)
      writeFileSync(destPath, buf)
      const isText = isTextUpload(fileName, mime, buf)
      const record: UploadedFileRecord = {
        id,
        deviceId: device.id,
        name: fileName,
        size: buf.length,
        mime,
        path: destPath,
        isText,
        uploadedAt: Date.now()
      }
      this.uploadedFiles.set(id, record)
      const file: MobileAttachment = { id, name: fileName, size: buf.length, mime, isText }
      sendJson(200, { ok: true, file })
    } catch (e) {
      const status = typeof (e as { status?: unknown })?.status === 'number' ? (e as { status: number }).status : 500
      sendJson(status, { ok: false, error: e instanceof Error ? e.message : '文件上传失败' })
    }
  }

  private resolveAttachmentsText(attachments: MobileAttachment[] | undefined, device: Device): string {
    if (!Array.isArray(attachments) || !attachments.length) return ''
    if (attachments.length > MAX_ATTACHMENTS_PER_MSG) {
      throw Error(`单条消息最多附带 ${MAX_ATTACHMENTS_PER_MSG} 个文件`)
    }
    this.pruneUploadedFiles()
    const summaryLines: string[] = []
    const inlineSections: string[] = []
    let inlineBudget = MAX_TOTAL_INLINE_CHARS
    for (const item of attachments) {
      const id = typeof item?.id === 'string' ? item.id.trim() : ''
      const record = id ? this.uploadedFiles.get(id) : undefined
      if (!record || record.deviceId !== device.id || !existsSync(record.path)) {
        throw Error(`附件「${sanitizeText(item?.name, 40, '未知文件')}」已失效，请重新上传`)
      }
      summaryLines.push(`- ${record.name}（${formatUploadSize(record.size)}，${record.mime}）路径：${record.path}`)
      if (record.isText && inlineBudget > 200) {
        try {
          let text = readFileSync(record.path, 'utf8')
          let truncated = false
          if (text.length > inlineBudget) {
            text = text.slice(0, inlineBudget)
            truncated = true
          }
          inlineBudget -= text.length
          inlineSections.push(`\`\`\`text\n// 文件: ${record.name}${truncated ? '（内容已截断）' : ''}\n${text}\n\`\`\``)
        } catch {
          // 读取失败时仍保留本地路径供工具读取
        }
      }
    }
    return ['[上传文件]', ...summaryLines, ...inlineSections].join('\n')
  }

  private async submit(msg: MobileSend, device: Device) {
    const { space, team, role, engine, task } = msg
    const rawText = typeof msg.text === 'string' ? msg.text.trim() : ''
    if (rawText.length > 8000) throw Error('消息内容过长，请精简后再发送')
    const attachmentBlock = this.resolveAttachmentsText(msg.attachments, device)
    // resolveAttachmentsText has already verified ownership and existence.
    const images = msg.attachments?.map(item => this.uploadedFiles.get(item.id)!)
      .filter(file => file.mime.startsWith('image/'))
      .map(({ path, mime }) => ({ path, mime }))
    const goal = [rawText || (attachmentBlock ? '请查看上传的文件' : ''), attachmentBlock].filter(Boolean).join('\n\n')
    const { state, start, decide } = this.workbench
    const target = state.spaces.find(s => s.id === space && this.canAccess(s.id))
    if (!target || !goal || !Number.isInteger(role)) throw Error('请检查空间和消息内容')
    if (msg.job) {
      const job = state.jobs.find(j => j.id === msg.job && j.space.id === space)
      if (!job) throw Error('会话不存在')
      if (msg.parallelSession && ['planning', 'executing', 'reviewing', 'chatting'].includes(job.phase)) {
        throw Error('当前会话正在运行，可切换或新建会话')
      }
      await decide({
        id: job.id, version: job.version, action: 'chat', note: goal, role, images,
        parallelMobileSession: msg.parallelSession === true
      })
      return job.id
    }
    const roster = state.teams?.find(t => t.id === team)
    if (!roster || !roster.roles[role] || (engine && !this.getAvailableEngines().some(e => e.id === engine))) {
      throw Error('请重新选择团队和 Agent')
    }
    const hasDirect = typeof msg.directProject === 'number' && Number.isInteger(msg.directProject) && msg.directProject >= 0
    if (hasDirect && !target.projects[msg.directProject!]) {
      throw Error('所选项目目录不存在，请重新选择工作空间项目')
    }
    const directProject = hasDirect ? msg.directProject! : undefined
    const taskMode = msg.mode === 'auto' ? 'auto' : 'review'
    const chatChoice = !task ? this.normalizeChoice(msg.choice) : undefined
    return start({
      images,
      parallelMobileSession: msg.parallelSession === true,
      space: target,
      goal,
      write: directProject != null,
      autoApply: false,
      files: target.projects.map(() => []),
      directProject,
      mode: task ? taskMode : 'manual',
      dispatchMode: 'direct',
      ...(task ? { orders: [{ id: team }] } : {
        chatRole: role,
        chatTeam: team,
        chatEngine: engine || undefined,
        ...(chatChoice !== undefined ? { chatChoice } : {})
      })
    })
  }

  private sync(device: Device, authenticate = false) {
    if (!device.token || !device.socket) return
    const { spaces, teams, jobs } = this.workbench.state
    const visible = spaces.filter(s => this.canAccess(s.id))
    const ids = new Set(visible.map(s => s.id))
    const allowed = jobs.filter(j => ids.has(j.space.id))
    const state: MobileState = {
      spaces: visible.map(s => ({ id: s.id, name: s.name, projects: [...s.projects] })),
      engines: this.getAvailableEngines(),
      teams: (teams ?? []).map(t => ({
        ...option(t),
        hasLead: t.hasLead !== false,
        roles: t.roles.map(r => r.name),
        roleEngines: t.roles.map(r => r.engine),
        roleChoices: t.roles.map(r => r.choice),
        roleReadOnly: t.roles.map(r => Boolean(r.readOnly))
      })),
      jobs: allowed.map(j => {
        const steps = j.steps ?? []
        const activeSet = new Set(j.activeSteps ?? [])
        let stepsDone = 0
        let stepsRunning = 0
        let stepsFailed = 0
        steps.forEach((s, i) => {
          if (s.status === 'done' || s.result != null) stepsDone++
          else if (s.status === 'failed') stepsFailed++
          else if (s.status === 'running' || activeSet.has(i)) stepsRunning++
        })
        return {
          id: j.id,
          goal: j.goal.slice(0, 100),
          created: j.created,
          phase: j.phase,
          space: j.space.id,
          chatRole: j.chatRole,
          directProject: j.directProject,
          projectPath: j.directProject != null ? j.space.projects[j.directProject] : undefined,
          stepsTotal: steps.length,
          stepsDone,
          stepsRunning,
          stepsFailed
        }
      }),
      subscriptions: getCachedSubscriptions(),
      catalogs: getCachedCatalogs(),
      catalogLoading: getCatalogLoading()
    }
    const job = allowed.find(j => j.id === device.job)
    const activeSet = new Set(job?.activeSteps ?? [])
    const detail: MobileDetail | undefined = job && {
      id: job.id,
      goal: job.goal,
      phase: job.phase,
      version: job.version,
      stage: job.stage,
      chatRole: job.chatRole,
      directProject: job.directProject,
      projectPath: job.directProject != null ? job.space.projects[job.directProject] : undefined,
      roles: job.space.roles.map(r => r.name),
      roleEngines: job.space.roles.map(r => r.engine),
      roleChoices: job.space.roles.map(r => r.choice),
      roleReadOnly: job.space.roles.map(r => Boolean(r.readOnly)),
      activeSteps: job.activeSteps,
      stepOutputs: job.stepOutputs,
      steps: (job.steps ?? []).map(({ task, role, result, status, error, dependsOn }, i) => ({
        task,
        role,
        result,
        status: status ?? (result != null ? 'done' : activeSet.has(i) ? 'running' : 'pending'),
        error,
        dependsOn
      })),
      pendingChats: job.pendingChats,
      output: job.output,
      error: job.error,
      plan: job.plan,
      review: job.review,
      messages: job.messages,
      turns: (job.turns ?? []).map(({ role, name, engine, model, question, answer, error, request, at, stepIndex }) =>
        ({ role, name, engine, model, question, answer, error, request, at, stepIndex }))
    }
    send(device.socket, {
      type: 'state',
      hostId: this.hostId,
      hostName: hostname(),
      urls: this.getActiveUrls(),
      deviceId: device.id,
      capabilities: MOBILE_CAPABILITIES,
      state,
      detail,
      token: authenticate ? device.token : undefined
    })
  }

  private async getIdeaAiMeta(): Promise<{ aiConfigured: boolean; aiModelName?: string }> {
    try {
      const config = await aiConfigStore.getPublicConfig()
      const valid = config.profiles.filter(
        (p) => p.enabled && Boolean(p.baseUrl) && Boolean(p.model) && (p.provider === 'ollama' || p.hasApiKey)
      )
      const active = (config.defaultProfileId && valid.find((p) => p.id === config.defaultProfileId)) || valid[0]
      if (!active) return { aiConfigured: false }
      return { aiConfigured: true, aiModelName: active.name || active.model }
    } catch {
      return { aiConfigured: false }
    }
  }

  private async sendIdeasToDevice(device: Device) {
    if (!device.token || !device.socket) return
    const [items, aiMeta] = await Promise.all([ideaStore.list(), this.getIdeaAiMeta()])
    send(device.socket, { type: 'idea:sync', items, ...aiMeta })
  }

  private async broadcastIdeas(items: IdeaItem[]) {
    const aiMeta = await this.getIdeaAiMeta()
    this.devices.forEach((d) => {
      if (d.token && d.socket) {
        send(d.socket, { type: 'idea:sync', items, ...aiMeta })
      }
    })
  }

  private async handleIdeaSyncOps(device: Device, msg: Record<string, unknown>) {
    const requestId = sanitizeText(msg.requestId, 64, '')
    const ops = Array.isArray(msg.ops) ? msg.ops.slice(0, 200) : []
    const appliedOpIds: string[] = []

    for (const rawOp of ops) {
      if (!rawOp || typeof rawOp !== 'object') continue
      const op = rawOp as Record<string, unknown>
      const opId = typeof op.opId === 'string' && op.opId.trim() ? op.opId.trim() : ''
      if (!opId) continue

      try {
        if (op.kind === 'add' && op.item && typeof op.item === 'object') {
          const item = op.item as Record<string, unknown>
          const content = typeof item.content === 'string' ? item.content.trim().slice(0, 20000) : ''
          if (content) {
            const id = typeof item.id === 'string' ? item.id.trim().slice(0, 80) : undefined
            const aiNote =
              typeof item.aiNote === 'string' && item.aiNote.trim()
                ? item.aiNote.trim().slice(0, 20000)
                : undefined
            await ideaStore.add({
              ...(id ? { id } : {}),
              content,
              pinned: Boolean(item.pinned),
              ...(item.status !== undefined ? { status: normalizeIdeaStatus(item.status) } : {}),
              ...(item.color !== undefined ? { color: normalizeIdeaColor(item.color) } : {}),
              ...(aiNote ? { aiNote } : {}),
              ...(typeof item.createdAt === 'number' && Number.isFinite(item.createdAt)
                ? { createdAt: item.createdAt }
                : {}),
              ...(typeof item.updatedAt === 'number' && Number.isFinite(item.updatedAt)
                ? { updatedAt: item.updatedAt }
                : {})
            })
          }
        } else if (op.kind === 'update' && op.patch && typeof op.patch === 'object') {
          const rawPatch = op.patch as Record<string, unknown>
          const id = typeof rawPatch.id === 'string' ? rawPatch.id.trim().slice(0, 80) : ''
          if (id) {
            const patch: IdeaUpdateInput = { id }
            if (typeof rawPatch.content === 'string') {
              const trimmed = rawPatch.content.trim().slice(0, 20000)
              if (trimmed) patch.content = trimmed
            }
            if (typeof rawPatch.pinned === 'boolean') patch.pinned = rawPatch.pinned
            if (rawPatch.status !== undefined) patch.status = normalizeIdeaStatus(rawPatch.status)
            if (rawPatch.color !== undefined) patch.color = normalizeIdeaColor(rawPatch.color)
            if (typeof rawPatch.aiNote === 'string') patch.aiNote = rawPatch.aiNote.slice(0, 20000)
            await ideaStore.update(patch)
          }
        } else if (op.kind === 'delete') {
          const id = typeof op.id === 'string' ? op.id.trim().slice(0, 80) : ''
          if (id) {
            await ideaStore.delete(id)
          }
        }
      } catch {
        // 忽略单条异常操作，避免阻塞整批队列同步
      }
      appliedOpIds.push(opId)
    }

    const [items, aiMeta] = await Promise.all([ideaStore.list(), this.getIdeaAiMeta()])
    send(device.socket, {
      type: 'idea:ops-ack',
      requestId,
      appliedOpIds,
      items,
      ...aiMeta
    })
  }

  private async startIdeaAi(device: Device, msg: Record<string, unknown>) {
    const requestId = sanitizeText(msg.requestId, 64, '')
    const id = sanitizeText(msg.id, 80, '')
    const mode = msg.mode as IdeaAiMode
    if (!requestId || !id || !ideaAiModes.has(mode)) {
      send(device.socket, {
        type: 'idea:ai:done',
        requestId,
        id,
        mode: msg.mode,
        error: '无效的 AI 请求参数'
      })
      return
    }

    const aiMeta = await this.getIdeaAiMeta()
    if (!aiMeta.aiConfigured) {
      send(device.socket, {
        type: 'idea:ai:done',
        requestId,
        id,
        mode,
        error: '桌面端尚未配置 AI 模型，请在电脑端「AI 模型配置」中添加'
      })
      return
    }

    const item = (await ideaStore.list()).find((entry) => entry.id === id)
    if (!item) {
      send(device.socket, {
        type: 'idea:ai:done',
        requestId,
        id,
        mode,
        error: '未找到该灵感记录'
      })
      return
    }

    const serverReqId = `mobile-idea:${device.id}:${requestId}`
    let reqSet = this.ideaAiRequests.get(device.id)
    if (!reqSet) {
      reqSet = new Set()
      this.ideaAiRequests.set(device.id, reqSet)
    }
    reqSet.add(serverReqId)

    let output = ''
    await aiClientService.chatStream(
      {
        requestId: serverReqId,
        messages: buildIdeaAiMessages(mode, item.content)
      },
      (chunk) => {
        if (chunk.delta) {
          output += chunk.delta
          send(device.socket, {
            type: 'idea:ai:chunk',
            requestId,
            id,
            mode,
            delta: chunk.delta
          })
        }
        if (chunk.done) {
          const activeSet = this.ideaAiRequests.get(device.id)
          activeSet?.delete(serverReqId)
          if (activeSet && activeSet.size === 0) {
            this.ideaAiRequests.delete(device.id)
          }

          if (chunk.error) {
            send(device.socket, {
              type: 'idea:ai:done',
              requestId,
              id,
              mode,
              error: chunk.error
            })
            return
          }

          const trimmed = output.trim()
          void (async () => {
            try {
              if (trimmed) {
                const latest = (await ideaStore.list()).find((entry) => entry.id === id)
                if (latest) {
                  if (mode === 'tags') {
                    const extracted = extractIdeaTags(` ${trimmed}`)
                    const missing = extracted.filter((tag) => !latest.tags.includes(tag))
                    if (missing.length > 0) {
                      const nextContent = `${latest.content}\n${missing.map((t) => `#${t}`).join(' ')}`
                      await ideaStore.update({ id, content: nextContent })
                    }
                  } else {
                    await ideaStore.update({ id, aiNote: trimmed })
                  }
                }
              }
            } catch {
              // 持久化失败不影响返回流式结果
            }
            send(device.socket, {
              type: 'idea:ai:done',
              requestId,
              id,
              mode,
              content: trimmed
            })
          })()
        }
      }
    )
  }

  private abortIdeaAi(device: Device, msg: Record<string, unknown>) {
    const reqSet = this.ideaAiRequests.get(device.id)
    if (!reqSet) return
    const requestId = typeof msg.requestId === 'string' ? msg.requestId.trim() : ''
    if (requestId) {
      const serverReqId = `mobile-idea:${device.id}:${requestId}`
      aiClientService.abort(serverReqId)
      reqSet.delete(serverReqId)
      if (reqSet.size === 0) this.ideaAiRequests.delete(device.id)
    } else {
      for (const reqId of reqSet) aiClientService.abort(reqId)
      this.ideaAiRequests.delete(device.id)
    }
  }

  private prunePendingNotifications(device: Device) {
    if (!device.pendingNotifications?.length) return
    const cutoff = Date.now() - PENDING_NOTIFICATION_TTL_MS
    device.pendingNotifications = device.pendingNotifications.filter(item => item.at >= cutoff)
  }

  private enqueueNotification(device: Device, message: MobileNotifyMessage) {
    this.prunePendingNotifications(device)
    const list = device.pendingNotifications ?? []
    const next = message.status === 'chat'
      ? list
      : list.filter(item => !(item.taskId === message.taskId && item.status === message.status))
    next.push(message)
    if (next.length > MAX_PENDING_NOTIFICATIONS) {
      next.splice(0, next.length - MAX_PENDING_NOTIFICATIONS)
    }
    device.pendingNotifications = next
  }

  private flushPendingNotifications(device: Device) {
    if (!device.token || !device.socket || device.socket.readyState !== WebSocket.OPEN) return
    this.prunePendingNotifications(device)
    const list = device.pendingNotifications
    if (!list?.length) return
    const deliverable = list.filter(item => !item.spaceId || this.canAccess(item.spaceId))
    device.pendingNotifications = deliverable
    for (const item of deliverable) {
      send(device.socket, { ...item, replay: true })
    }
    if (!device.supportsNotifyAck) {
      device.pendingNotifications = []
    }
  }

  private ackNotifications(device: Device, ids: unknown) {
    if (!device.pendingNotifications?.length || !Array.isArray(ids)) return
    const acked = new Set(ids.filter((id): id is string => typeof id === 'string' && id.length > 0))
    if (!acked.size) return
    device.pendingNotifications = device.pendingNotifications.filter(item => !acked.has(item.id))
  }

  changed() { this.devices.forEach(device => this.sync(device)) }
  notify(payload: TaskNotifyPayload) {
    if (!this.server || !this.workbench) return
    const job = this.workbench.state.jobs.find(j => j.id === payload.taskId)
    const spaceId = payload.spaceId ?? job?.space.id
    if (spaceId && !this.canAccess(spaceId)) return
    void refreshAllSubscriptions(false, 15_000)
    const message: MobileNotifyMessage = {
      type: 'notify',
      id: randomBytes(6).toString('hex'),
      taskId: payload.taskId,
      spaceId: spaceId ?? '',
      status: payload.status,
      isChat: Boolean(payload.isChat ?? (job?.chatRole != null)),
      title: payload.title,
      body: payload.body,
      at: payload.at ?? Date.now()
    }
    this.devices.forEach(d => {
      if (!d.token) return
      const isOnline = d.socket?.readyState === WebSocket.OPEN
      if (isOnline) {
        if (d.supportsNotifyAck) {
          this.enqueueNotification(d, message)
        }
        send(d.socket, message)
      } else {
        this.enqueueNotification(d, message)
      }
    })
  }
  output(chunk: { id: string; output: string; stepIndex?: number; stepOutput?: string }) {
    this.devices.forEach(d => {
      if (d.token && d.job === chunk.id && this.workbench.state.jobs.some(j =>
        j.id === chunk.id && this.canAccess(j.space.id))) send(d.socket, { type: 'output', ...chunk })
    })
  }
}
export const mobileServer = new MobileServer()

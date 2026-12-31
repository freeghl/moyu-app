import { execFile, spawn, type ChildProcess } from 'node:child_process'
import { createHash } from 'node:crypto'
import { request as httpRequest } from 'node:http'
import { request as httpsRequest } from 'node:https'
import {
  chmodSync,
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  renameSync,
  rmSync,
  statSync,
  unlinkSync,
  writeFileSync
} from 'node:fs'
import { join, delimiter } from 'node:path'
import { app, net, shell } from 'electron'
import type {
  MobileFrpConfig,
  MobileTunnelCheckItem,
  MobileTunnelCheckResult,
  MobileTunnelLogin,
  MobileTunnelPhase,
  MobileTunnelProvider,
  MobileTunnelStatus
} from '../../shared/agentMobile'

type BinaryKind = 'sakurafrp' | 'ngrok' | 'frpc' | 'cloudflare' | 'devtunnel'

export interface TunnelSavedConfig {
  provider?: MobileTunnelProvider
  customUrl?: string
  sakuraToken?: string
  sakuraTunnelId?: string
  ngrokToken?: string
  ngrokDomain?: string
  frp?: Partial<MobileFrpConfig>
  autoStart?: boolean
  devtunnelId?: string
}

interface TunnelServiceHooks {
  onStateChange?: () => void
  onDevTunnelId?: (id: string) => void
}

const VALID_PROVIDERS = new Set<MobileTunnelProvider>(['none', 'sakurafrp', 'ngrok', 'custom', 'frp', 'cloudflare', 'devtunnel'])
const MIN_BINARY_BYTES = 100 * 1024

function sanitizeNgrokDomain(raw: string): string {
  const trimmed = raw.trim().replace(/^https?:\/\//i, '').replace(/\/.*$/, '').trim()
  return trimmed
}

function ngrokArchiveUrl(): { url: string; ext: '.zip' | '.tgz' } {
  const { platform, arch } = process
  const base = 'https://bin.equinox.io/c/bNyj1mQVY4c/'
  if (platform === 'win32') {
    if (arch === 'arm64') return { url: `${base}ngrok-v3-stable-windows-arm64.zip`, ext: '.zip' }
    if (arch === 'ia32') return { url: `${base}ngrok-v3-stable-windows-386.zip`, ext: '.zip' }
    return { url: `${base}ngrok-v3-stable-windows-amd64.zip`, ext: '.zip' }
  }
  if (platform === 'darwin') {
    return arch === 'arm64'
      ? { url: `${base}ngrok-v3-stable-darwin-arm64.zip`, ext: '.zip' }
      : { url: `${base}ngrok-v3-stable-darwin-amd64.zip`, ext: '.zip' }
  }
  return arch === 'arm64'
    ? { url: `${base}ngrok-v3-stable-linux-arm64.tgz`, ext: '.tgz' }
    : { url: `${base}ngrok-v3-stable-linux-amd64.tgz`, ext: '.tgz' }
}

function parseNgrokUrlFromLogs(text: string): string | undefined {
  const lines = text.split(/\r?\n/)
  for (const line of lines) {
    const trimmed = line.trim()
    if (!trimmed.startsWith('{')) continue
    try {
      const obj = JSON.parse(trimmed) as { msg?: string; url?: string }
      if (obj.msg === 'started tunnel' && typeof obj.url === 'string' && /^https:\/\//i.test(obj.url)) {
        return normalizePublicUrl(obj.url)
      }
    } catch {
      // ignore partial JSON line
    }
  }
  const match = text.match(/"url"\s*:\s*"(https:\/\/[^"]+)"/i)
  if (match?.[1]) {
    try {
      return normalizePublicUrl(match[1])
    } catch {
      return undefined
    }
  }
  return undefined
}

const DEFAULT_FRP_CONFIG: MobileFrpConfig = {
  serverAddr: '',
  serverPort: 7000,
  token: '',
  remotePort: 9527,
  publicUrl: ''
}

function clampPort(value: unknown, fallback: number): number {
  const num = Number(value)
  if (!Number.isFinite(num)) return fallback
  const int = Math.trunc(num)
  return int >= 1 && int <= 65535 ? int : fallback
}

function sanitizeFrpConfig(base: MobileFrpConfig, patch?: Partial<MobileFrpConfig>): MobileFrpConfig {
  if (!patch || typeof patch !== 'object') return { ...base }
  return {
    serverAddr: typeof patch.serverAddr === 'string' ? patch.serverAddr.trim() : base.serverAddr,
    serverPort: patch.serverPort !== undefined ? clampPort(patch.serverPort, base.serverPort || 7000) : base.serverPort,
    token: typeof patch.token === 'string' ? patch.token.replace(/[\r\n]/g, '').trim() : base.token,
    remotePort: patch.remotePort !== undefined ? clampPort(patch.remotePort, base.remotePort || 9527) : base.remotePort,
    publicUrl: typeof patch.publicUrl === 'string' ? patch.publicUrl.trim() : base.publicUrl
  }
}

function findFileRecursive(dir: string, targetName: string): string | null {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry)
    try {
      const st = statSync(full)
      if (st.isDirectory()) {
        const hit = findFileRecursive(full, targetName)
        if (hit) return hit
      } else if (entry.toLowerCase() === targetName.toLowerCase()) {
        return full
      }
    } catch {
      // skip unreadable entry
    }
  }
  return null
}

function frpReleaseSuffix(): { suffix: string; ext: '.zip' | '.tar.gz' } {
  const { platform, arch } = process
  if (platform === 'win32') {
    if (arch === 'arm64') return { suffix: 'windows_arm64.zip', ext: '.zip' }
    if (arch === 'ia32') return { suffix: 'windows_386.zip', ext: '.zip' }
    return { suffix: 'windows_amd64.zip', ext: '.zip' }
  }
  if (platform === 'darwin') {
    return arch === 'arm64'
      ? { suffix: 'darwin_arm64.tar.gz', ext: '.tar.gz' }
      : { suffix: 'darwin_amd64.tar.gz', ext: '.tar.gz' }
  }
  if (arch === 'arm64') return { suffix: 'linux_arm64.tar.gz', ext: '.tar.gz' }
  return { suffix: 'linux_amd64.tar.gz', ext: '.tar.gz' }
}

const isIpOrLocalhost = (hostname: string) =>
  hostname === 'localhost' || /^(\d{1,3}\.){3}\d{1,3}$/.test(hostname)

function parseSakuraInput(tokenRaw: string, tunnelIdRaw: string): { token: string; tunnelId: string } {
  let token = tokenRaw.trim()
  let tunnelId = tunnelIdRaw.trim()
  token = token.replace(/^-f\s+/i, '').trim()
  const colonIdx = token.indexOf(':')
  if (colonIdx > 0) {
    const partToken = token.slice(0, colonIdx).trim()
    const partId = token.slice(colonIdx + 1).trim()
    token = partToken
    if (!tunnelId && partId) {
      tunnelId = partId
    }
  }
  return { token, tunnelId }
}

function sakuraArchKey(): string {
  const { platform, arch } = process
  if (platform === 'win32') {
    if (arch === 'arm64') return 'windows_arm64'
    if (arch === 'ia32') return 'windows_386'
    return 'windows_amd64'
  }
  if (platform === 'darwin') {
    return arch === 'arm64' ? 'darwin_arm64' : 'darwin_amd64'
  }
  if (arch === 'arm64') return 'linux_arm64'
  if (arch === 'ia32') return 'linux_386'
  return 'linux_amd64'
}

const SAKURA_IGNORED_HOSTS = new Set([
  'doc.natfrp.com',
  'www.natfrp.com',
  'natfrp.com',
  'api.natfrp.com',
  'openid.13a.com',
  'nya.globalslb.net',
  'github.com'
])

function toSakuraCandidateUrl(rawCandidate: string): string | undefined {
  let raw = rawCandidate.trim().replace(/[),.;]+$/, '')
  if (!raw) return undefined
  if (/^tcp:\/\//i.test(raw)) {
    raw = 'http://' + raw.slice(6)
  } else if (!/^https?:\/\//i.test(raw)) {
    raw = 'http://' + raw
  }
  let parsed: URL
  try {
    parsed = new URL(raw)
  } catch {
    return undefined
  }
  const host = parsed.hostname.toLowerCase()
  if (!host || SAKURA_IGNORED_HOSTS.has(host)) return undefined
  // 排除带非根路径的帮助文档链接
  if (parsed.pathname && parsed.pathname !== '/') return undefined
  try {
    return normalizePublicUrl(parsed.origin)
  } catch {
    return undefined
  }
}

function parseSakuraFrpUrl(text: string): string | undefined {
  const clean = text.replace(/\x1b\[[0-9;]*m/g, '')
  let match: RegExpExecArray | null

  // 优先 1：匹配带连接/地址上下文的 >>...<<
  const contextual = /(?:使用|Use|地址|连接)[:：\s]*>>\s*([^\s<>]+)\s*<</gi
  while ((match = contextual.exec(clean)) !== null) {
    const url = toSakuraCandidateUrl(match[1])
    if (url) return url
  }

  // 优先 2：匹配任意带显式端口且非黑名单域名的 >>...<<
  const genericAll = />>\s*([^\s<>]+)\s*<</g
  while ((match = genericAll.exec(clean)) !== null) {
    const url = toSakuraCandidateUrl(match[1])
    if (!url) continue
    try {
      if (new URL(url).port) return url
    } catch {
      // skip invalid
    }
  }

  // 优先 3：仅在明确出现隧道启动成功后，从其后日志提取非黑名单 >>...<<
  const startedMatch = clean.match(/start proxy success|隧道[^\r\n]*启动成功/i)
  if (!startedMatch || startedMatch.index === undefined) return undefined
  const afterStarted = clean.slice(startedMatch.index)
  const genericAfter = />>\s*([^\s<>]+)\s*<</g
  while ((match = genericAfter.exec(afterStarted)) !== null) {
    const url = toSakuraCandidateUrl(match[1])
    if (url) return url
  }
  return undefined
}

function tailSakuraLog(text: string, token: string): string {
  let clean = text.replace(/\x1b\[[0-9;]*m/g, '')
  if (token) {
    clean = clean.split(token).join('***')
  }
  const lines = clean
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
  const tail = lines.slice(-2).join(' | ')
  return tail.length > 220 ? tail.slice(-220) : tail
}

export function normalizePublicUrl(raw: string): string {
  let value = raw.trim().replace(/\/+$/, '')
  if (!value) throw Error('请输入公网地址或服务器公网 IP')
  const hashIdx = value.indexOf('#')
  if (hashIdx >= 0) value = value.slice(0, hashIdx).replace(/\/+$/, '')
  const hasProtocol = /^https?:\/\//i.test(value)
  if (!hasProtocol) {
    const authority = value.split('/')[0]
    const colonIdx = authority.lastIndexOf(':')
    const hostPart = colonIdx >= 0 ? authority.slice(0, colonIdx) : authority
    const portPart = colonIdx >= 0 ? authority.slice(colonIdx + 1) : ''
    const hasCustomNonTlsPort = Boolean(portPart && portPart !== '443')
    const useHttp = isIpOrLocalhost(hostPart) || hasCustomNonTlsPort
    value = (useHttp ? 'http://' : 'https://') + value
  }
  let parsed: URL
  try {
    parsed = new URL(value)
  } catch {
    throw Error('请输入有效的公网 IP 或域名（如 120.24.10.5:19527 或 https://moyu.example.com）')
  }
  if ((parsed.protocol !== 'https:' && parsed.protocol !== 'http:') || !parsed.hostname) {
    throw Error('请输入有效的公网 IP 或域名（如 120.24.10.5:19527 或 https://moyu.example.com）')
  }
  if (parsed.protocol === 'http:' && !parsed.port && isIpOrLocalhost(parsed.hostname)) {
    parsed.port = '9527'
  }
  return parsed.origin
}

function binaryFileName(kind: BinaryKind): string {
  const base =
    kind === 'sakurafrp'
      ? 'sakura-frpc'
      : kind === 'ngrok'
        ? 'ngrok'
        : kind === 'frpc'
          ? 'frpc'
          : kind === 'cloudflare'
            ? 'cloudflared'
            : 'devtunnel'
  return process.platform === 'win32' ? `${base}.exe` : base
}

function binDirPath(): string {
  try {
    return join(app.getPath('userData'), 'bin')
  } catch {
    return ''
  }
}

export function resolveBinary(kind: BinaryKind): string | null {
  const fileName = binaryFileName(kind)
  const dir = binDirPath()
  if (dir) {
    const localPath = join(dir, fileName)
    if (existsSync(localPath)) return localPath
  }
  if (process.platform === 'win32' && kind === 'devtunnel') {
    const wingetPath = join(
      process.env.LOCALAPPDATA ?? '',
      'Microsoft',
      'WinGet',
      'Links',
      'devtunnel.exe'
    )
    if (process.env.LOCALAPPDATA && existsSync(wingetPath)) return wingetPath
  }
  const pathEnv = process.env.PATH ?? ''
  for (const segment of pathEnv.split(delimiter)) {
    const trimmed = segment.trim()
    if (!trimmed) continue
    const candidate = join(trimmed, fileName)
    if (existsSync(candidate)) return candidate
  }
  return null
}

function downloadUrlFor(kind: BinaryKind): string {
  const { platform, arch } = process
  if (kind === 'devtunnel') {
    if (platform === 'win32') {
      return arch === 'arm64'
        ? 'https://aka.ms/TunnelsCliDownload/win-arm64'
        : 'https://aka.ms/TunnelsCliDownload/win-x64'
    }
    if (platform === 'darwin') {
      return arch === 'arm64'
        ? 'https://aka.ms/TunnelsCliDownload/osx-arm64'
        : 'https://aka.ms/TunnelsCliDownload/osx-x64'
    }
    return arch === 'arm64'
      ? 'https://aka.ms/TunnelsCliDownload/linux-arm64'
      : 'https://aka.ms/TunnelsCliDownload/linux-x64'
  }
  if (platform === 'win32') {
    return arch === 'ia32'
      ? 'https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-windows-386.exe'
      : 'https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-windows-amd64.exe'
  }
  if (platform === 'darwin') {
    throw Error('macOS 请使用 brew install cloudflared 安装')
  }
  return arch === 'arm64'
    ? 'https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-arm64'
    : 'https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64'
}

function runExec(
  bin: string,
  args: string[],
  timeout = 12000
): Promise<{ ok: boolean; output: string; error: string }> {
  return new Promise((resolve) => {
    execFile(bin, args, { windowsHide: true, timeout }, (err, stdout, stderr) => {
      const output = `${stdout ?? ''}\n${stderr ?? ''}`.trim()
      if (err) {
        resolve({ ok: false, output, error: err.message || output })
      } else {
        resolve({ ok: true, output, error: '' })
      }
    })
  })
}

function parseDevTunnelId(text: string): string | undefined {
  const match = text.match(/Tunnel ID\s*:\s*([a-z0-9-]+(?:\.[a-z0-9-]+)?)/i)
  return match?.[1]?.trim()
}

function parseDevTunnelUrl(text: string): string | undefined {
  const direct = text.match(/Connect via browser:\s*(https:\/\/[^\s]+?\.devtunnels\.ms)\/?/i)
  if (direct?.[1] && !/-inspect\./i.test(direct[1])) {
    return direct[1].replace(/\/+$/, '')
  }
  const matches = text.match(/https:\/\/[a-z0-9-]+-\d+\.[a-z0-9-]+\.devtunnels\.ms/gi) ?? []
  const hit = matches.find((url) => !/-inspect\./i.test(url))
  return hit ? hit.replace(/\/+$/, '') : undefined
}

function killChild(proc: ChildProcess | undefined) {
  if (!proc || proc.killed) return
  try {
    proc.kill()
  } catch {
    // Ignore already exited child process
  }
}

export class MobileTunnelService {
  private readonly hooks: TunnelServiceHooks
  private provider: MobileTunnelProvider = 'sakurafrp'
  private phase: MobileTunnelPhase = 'idle'
  private publicUrl = ''
  private customUrl = ''
  private sakuraToken = ''
  private sakuraTunnelId = ''
  private ngrokToken = ''
  private ngrokDomain = ''
  private frp: MobileFrpConfig = { ...DEFAULT_FRP_CONFIG }
  private autoStart = false
  private devtunnelId = ''
  private error = ''
  private note = ''
  private devtunnelAccount = ''
  private devtunnelAuthCheckedAt = 0
  private devtunnelAuthPromise?: Promise<void>
  private lastCheck?: MobileTunnelCheckResult
  private checkInFlight?: Promise<MobileTunnelCheckResult>
  private login?: MobileTunnelLogin
  private installingProvider?: BinaryKind
  private child?: ChildProcess
  private loginChild?: ChildProcess
  private loginCancelled = false
  private stoppingProcess = false
  private startTimer?: ReturnType<typeof setTimeout>
  private readyDelayTimer?: ReturnType<typeof setTimeout>

  constructor(hooks: TunnelServiceHooks = {}) {
    this.hooks = hooks
  }

  private emit() {
    this.hooks.onStateChange?.()
  }

  hydrate(saved?: TunnelSavedConfig) {
    if (!saved || typeof saved !== 'object') return
    if (saved.provider && VALID_PROVIDERS.has(saved.provider)) {
      this.provider = saved.provider
    }
    if (typeof saved.customUrl === 'string') {
      this.customUrl = saved.customUrl.trim()
    }
    if (typeof saved.sakuraToken === 'string') {
      this.sakuraToken = saved.sakuraToken.trim()
    }
    if (typeof saved.sakuraTunnelId === 'string') {
      this.sakuraTunnelId = saved.sakuraTunnelId.trim()
    }
    if (typeof saved.ngrokToken === 'string') {
      this.ngrokToken = saved.ngrokToken.trim()
    }
    if (typeof saved.ngrokDomain === 'string') {
      this.ngrokDomain = sanitizeNgrokDomain(saved.ngrokDomain)
    }
    if (saved.frp && typeof saved.frp === 'object') {
      this.frp = sanitizeFrpConfig(this.frp, saved.frp)
    }
    if (typeof saved.autoStart === 'boolean') {
      this.autoStart = saved.autoStart
    }
    if (typeof saved.devtunnelId === 'string') {
      this.devtunnelId = saved.devtunnelId.trim()
    }
  }

  exportConfig(): {
    provider: MobileTunnelProvider
    customUrl?: string
    sakuraToken?: string
    sakuraTunnelId?: string
    ngrokToken?: string
    ngrokDomain?: string
    frp: MobileFrpConfig
    autoStart: boolean
    devtunnelId?: string
  } {
    return {
      provider: this.provider,
      ...(this.customUrl ? { customUrl: this.customUrl } : {}),
      ...(this.sakuraToken ? { sakuraToken: this.sakuraToken } : {}),
      ...(this.sakuraTunnelId ? { sakuraTunnelId: this.sakuraTunnelId } : {}),
      ...(this.ngrokToken ? { ngrokToken: this.ngrokToken } : {}),
      ...(this.ngrokDomain ? { ngrokDomain: this.ngrokDomain } : {}),
      frp: { ...this.frp },
      autoStart: this.autoStart,
      ...(this.devtunnelId ? { devtunnelId: this.devtunnelId } : {})
    }
  }

  get currentProvider(): MobileTunnelProvider {
    return this.provider
  }

  get shouldAutoStart(): boolean {
    return this.autoStart && this.provider !== 'none'
  }

  get currentPhase(): MobileTunnelPhase {
    return this.phase
  }

  get activePublicUrl(): string {
    return this.phase === 'running' ? this.publicUrl : ''
  }

  getStatus(): MobileTunnelStatus {
    return {
      provider: this.provider,
      phase: this.phase,
      publicUrl: this.publicUrl,
      customUrl: this.customUrl,
      sakuraToken: this.sakuraToken,
      sakuraTunnelId: this.sakuraTunnelId,
      ngrokToken: this.ngrokToken,
      ngrokDomain: this.ngrokDomain,
      frp: { ...this.frp },
      autoStart: this.autoStart,
      error: this.error,
      note: this.note,
      binaries: {
        sakurafrp: Boolean(resolveBinary('sakurafrp')),
        ngrok: Boolean(resolveBinary('ngrok')),
        frpc: Boolean(resolveBinary('frpc')),
        cloudflare: Boolean(resolveBinary('cloudflare')),
        devtunnel: Boolean(resolveBinary('devtunnel'))
      },
      devtunnelAccount: this.devtunnelAccount,
      ...(this.login ? { login: { ...this.login } } : {}),
      ...(this.lastCheck ? { check: this.lastCheck } : {})
    }
  }

  setConfig(input: {
    provider: MobileTunnelProvider
    customUrl?: string
    sakuraToken?: string
    sakuraTunnelId?: string
    ngrokToken?: string
    ngrokDomain?: string
    frp?: Partial<MobileFrpConfig>
    autoStart?: boolean
  }) {
    if (VALID_PROVIDERS.has(input.provider) && input.provider !== this.provider) {
      this.provider = input.provider
      this.lastCheck = undefined
    }
    if (typeof input.customUrl === 'string') {
      this.customUrl = input.customUrl.trim()
    }
    if (typeof input.sakuraToken === 'string' || typeof input.sakuraTunnelId === 'string') {
      const parsed = parseSakuraInput(
        input.sakuraToken ?? this.sakuraToken,
        input.sakuraTunnelId ?? this.sakuraTunnelId
      )
      this.sakuraToken = parsed.token
      this.sakuraTunnelId = parsed.tunnelId
    }
    if (typeof input.ngrokToken === 'string') {
      this.ngrokToken = input.ngrokToken.trim()
    }
    if (typeof input.ngrokDomain === 'string') {
      this.ngrokDomain = sanitizeNgrokDomain(input.ngrokDomain)
    }
    if (input.frp) {
      this.frp = sanitizeFrpConfig(this.frp, input.frp)
    }
    if (typeof input.autoStart === 'boolean') {
      this.autoStart = input.autoStart
    }
    this.error = ''
    this.emit()
  }

  openSakuraPanel() {
    void shell.openExternal('https://www.natfrp.com/tunnel/')
  }

  openNgrokDashboard() {
    void shell.openExternal('https://dashboard.ngrok.com/get-started/your-authtoken')
  }

  async install(kind: BinaryKind): Promise<void> {
    if (this.installingProvider) {
      throw Error('正在下载穿透工具，请稍候')
    }
    const label =
      kind === 'sakurafrp'
        ? 'SakuraFrp (frpc)'
        : kind === 'ngrok'
          ? 'ngrok'
          : kind === 'frpc'
            ? 'FRP 客户端 (frpc)'
            : kind === 'devtunnel'
              ? 'devtunnel'
              : 'cloudflared'
    if (resolveBinary(kind)) {
      this.note = `${label} 已就绪`
      this.error = ''
      if (kind === 'devtunnel') void this.refreshDevTunnelAuth(true)
      this.emit()
      return
    }
    const dir = binDirPath()
    if (!dir) throw Error('无法获取应用数据目录')
    const target = join(dir, binaryFileName(kind))
    const tmp = `${target}.tmp`

    this.installingProvider = kind
    this.phase = 'installing'
    this.error = ''
    this.note = `正在下载 ${label} 工具…`
    this.emit()

    try {
      mkdirSync(dir, { recursive: true })
      if (kind === 'frpc') {
        await this.installFrpcArchive(dir, target)
      } else if (kind === 'ngrok') {
        await this.installNgrokArchive(dir, target)
      } else {
        let url: string
        let expectedMd5 = ''
        if (kind === 'sakurafrp') {
          const metaRes = await net.fetch('https://api.natfrp.com/v4/system/clients', { redirect: 'follow' })
          if (!metaRes.ok) {
            throw Error(`获取 SakuraFrp 下载地址失败（HTTP ${metaRes.status}）`)
          }
          const meta = (await metaRes.json()) as {
            frpc?: { archs?: Record<string, { url?: string; hash?: string }> }
          }
          const entry = meta?.frpc?.archs?.[sakuraArchKey()]
          if (!entry?.url) {
            throw Error(`未找到适配当前系统的 SakuraFrp 客户端（${sakuraArchKey()}）`)
          }
          url = entry.url
          expectedMd5 = typeof entry.hash === 'string' ? entry.hash.trim().toLowerCase() : ''
        } else {
          url = downloadUrlFor(kind)
        }
        const response = await net.fetch(url, { redirect: 'follow' })
        if (!response.ok) {
          throw Error(`下载失败（HTTP ${response.status}）`)
        }
        const buffer = Buffer.from(await response.arrayBuffer())
        if (buffer.byteLength < MIN_BINARY_BYTES) {
          throw Error('下载的文件不完整，请重试')
        }
        if (expectedMd5) {
          const actualMd5 = createHash('md5').update(buffer).digest('hex').toLowerCase()
          if (actualMd5 !== expectedMd5) {
            throw Error('下载文件校验失败（MD5 不匹配），请重试')
          }
        }
        writeFileSync(tmp, buffer)
        if (process.platform !== 'win32') {
          chmodSync(tmp, 0o755)
        }
        renameSync(tmp, target)
      }
      this.phase = 'idle'
      this.note = `${label} 下载完成`
      this.error = ''
      if (kind === 'devtunnel') {
        void this.refreshDevTunnelAuth(true)
      }
    } catch (e) {
      try {
        if (existsSync(tmp)) unlinkSync(tmp)
      } catch {
        // Ignore cleanup failure
      }
      this.phase = 'error'
      this.note = ''
      this.error = e instanceof Error ? e.message : '下载失败，请检查网络'
      throw e
    } finally {
      this.installingProvider = undefined
      this.emit()
    }
  }

  private async installFrpcArchive(dir: string, target: string): Promise<void> {
    const { suffix, ext } = frpReleaseSuffix()
    const relRes = await net.fetch('https://api.github.com/repos/fatedier/frp/releases/latest', {
      headers: { 'User-Agent': 'moyu-app' },
      redirect: 'follow'
    })
    if (!relRes.ok) {
      throw Error(`获取官方 FRP 下载地址失败（HTTP ${relRes.status}）`)
    }
    const rel = (await relRes.json()) as {
      assets?: Array<{ name?: string; browser_download_url?: string }>
    }
    const asset = (rel.assets ?? []).find(
      (a) => typeof a.name === 'string' && a.name.endsWith(suffix) && typeof a.browser_download_url === 'string'
    )
    if (!asset?.browser_download_url) {
      throw Error(`未找到适配当前系统的 FRP 客户端（${suffix}）`)
    }

    const archivePath = join(dir, `frp-download-${Date.now()}${ext}`)
    const extractDir = join(dir, `frp-extract-${Date.now()}`)
    try {
      const dlRes = await net.fetch(asset.browser_download_url, { redirect: 'follow' })
      if (!dlRes.ok) {
        throw Error(`下载 FRP 压缩包失败（HTTP ${dlRes.status}）`)
      }
      const buffer = Buffer.from(await dlRes.arrayBuffer())
      if (buffer.byteLength < MIN_BINARY_BYTES) {
        throw Error('下载的 FRP 压缩包不完整，请重试')
      }
      writeFileSync(archivePath, buffer)
      mkdirSync(extractDir, { recursive: true })
      const tarRes = await runExec('tar', ['-xf', archivePath, '-C', extractDir], 30_000)
      if (!tarRes.ok) {
        throw Error(`解压 FRP 压缩包失败：${tarRes.error || tarRes.output}`)
      }
      const frpcName = binaryFileName('frpc')
      const found = findFileRecursive(extractDir, frpcName)
      if (!found || statSync(found).size < MIN_BINARY_BYTES) {
        throw Error(`解压后未找到有效的 ${frpcName}`)
      }
      copyFileSync(found, target)
      if (process.platform !== 'win32') {
        chmodSync(target, 0o755)
      }
    } finally {
      try { rmSync(archivePath, { force: true }) } catch { /* ignore */ }
      try { rmSync(extractDir, { recursive: true, force: true }) } catch { /* ignore */ }
    }
  }

  private async installNgrokArchive(dir: string, target: string): Promise<void> {
    const { url, ext } = ngrokArchiveUrl()
    const archivePath = join(dir, `ngrok-download-${Date.now()}${ext}`)
    const extractDir = join(dir, `ngrok-extract-${Date.now()}`)
    try {
      const dlRes = await net.fetch(url, { redirect: 'follow' })
      if (!dlRes.ok) {
        throw Error(`下载 ngrok 压缩包失败（HTTP ${dlRes.status}）`)
      }
      const buffer = Buffer.from(await dlRes.arrayBuffer())
      if (buffer.byteLength < MIN_BINARY_BYTES) {
        throw Error('下载的 ngrok 压缩包不完整，请重试')
      }
      writeFileSync(archivePath, buffer)
      mkdirSync(extractDir, { recursive: true })
      const tarRes = await runExec('tar', ['-xf', archivePath, '-C', extractDir], 30_000)
      if (!tarRes.ok) {
        throw Error(`解压 ngrok 压缩包失败：${tarRes.error || tarRes.output}`)
      }
      const ngrokName = binaryFileName('ngrok')
      const found = findFileRecursive(extractDir, ngrokName)
      if (!found || statSync(found).size < MIN_BINARY_BYTES) {
        throw Error(`解压后未找到有效的 ${ngrokName}`)
      }
      copyFileSync(found, target)
      if (process.platform !== 'win32') {
        chmodSync(target, 0o755)
      }
    } finally {
      try { rmSync(archivePath, { force: true }) } catch { /* ignore */ }
      try { rmSync(extractDir, { recursive: true, force: true }) } catch { /* ignore */ }
    }
  }

  hasCheckedDevTunnelAuth(): boolean {
    return this.devtunnelAuthCheckedAt > 0
  }

  refreshDevTunnelAuth(force = false): Promise<void> {
    const bin = resolveBinary('devtunnel')
    if (!bin) {
      this.devtunnelAccount = ''
      return Promise.resolve()
    }
    if (!force && Date.now() - this.devtunnelAuthCheckedAt < 10_000) {
      return Promise.resolve()
    }
    if (this.devtunnelAuthPromise) return this.devtunnelAuthPromise

    this.devtunnelAuthCheckedAt = Date.now()
    const prevAccount = this.devtunnelAccount
    this.devtunnelAuthPromise = runExec(bin, ['user', 'show'], 8000)
      .then((res) => {
        const text = res.output
        if (!res.ok || /not logged in/i.test(text)) {
          this.devtunnelAccount = ''
        } else {
          const match = text.match(/Logged in as\s+([^\r\n]+)/i)
          this.devtunnelAccount = match?.[1]?.trim() || 'GitHub 已登录'
        }
        if (this.devtunnelAccount !== prevAccount) {
          this.emit()
        }
      })
      .finally(() => {
        this.devtunnelAuthPromise = undefined
      })
    return this.devtunnelAuthPromise
  }

  async startDevTunnelLogin(): Promise<void> {
    const bin = resolveBinary('devtunnel')
    if (!bin) {
      throw Error('请先点击下载 devtunnel 工具')
    }
    this.cancelDevTunnelLogin()
    this.loginCancelled = false
    this.error = ''
    this.note = '正在获取 GitHub 设备码…'
    this.emit()

    await new Promise<void>((resolve, reject) => {
      let settled = false
      let outputBuffer = ''
      const finishResolve = () => {
        if (settled) return
        settled = true
        clearTimeout(timeout)
        resolve()
      }
      const finishReject = (err: Error) => {
        if (settled) return
        settled = true
        clearTimeout(timeout)
        reject(err)
      }

      const proc = spawn(bin, ['user', 'login', '-g', '-d'], {
        windowsHide: true,
        shell: false
      })
      this.loginChild = proc

      const timeout = setTimeout(() => {
        finishReject(Error('获取 GitHub 设备码超时，请检查网络或重试'))
      }, 15_000)

      const onData = (chunk: Buffer) => {
        outputBuffer += chunk.toString('utf8')
        const codeMatch = outputBuffer.match(/\b([A-Z0-9]{4}-[A-Z0-9]{4})\b/)
        if (codeMatch?.[1]) {
          const urlMatch =
            outputBuffer.match(/https:\/\/github\.com\/login\/device[^\s]*/i) ??
            outputBuffer.match(/https:\/\/[^\s]+/i)
          const nextLogin: MobileTunnelLogin = {
            url: urlMatch?.[0] ?? 'https://github.com/login/device',
            code: codeMatch[1]
          }
          const changed = !this.login || this.login.code !== nextLogin.code || this.login.url !== nextLogin.url
          this.login = nextLogin
          this.note = '请在浏览器打开 GitHub 并输入上方验证码完成授权'
          if (changed) this.emit()
          finishResolve()
        }
      }

      proc.stdout?.on('data', onData)
      proc.stderr?.on('data', onData)

      proc.on('error', (err) => {
        if (this.loginChild === proc) this.loginChild = undefined
        this.login = undefined
        this.error = `启动登录失败：${err.message}`
        this.note = ''
        this.emit()
        finishReject(Error(this.error))
      })

      proc.on('close', (code) => {
        if (this.loginChild === proc) this.loginChild = undefined
        const wasCancelled = this.loginCancelled
        this.login = undefined
        if (wasCancelled) {
          this.note = '已取消 GitHub 登录'
          this.emit()
          finishResolve()
          return
        }
        if (code === 0) {
          this.error = ''
          this.note = 'GitHub 登录成功'
          void this.refreshDevTunnelAuth(true).finally(() => this.emit())
          finishResolve()
        } else {
          this.error = 'GitHub 登录未完成或已过期，请重试'
          this.note = ''
          this.emit()
          finishReject(Error(this.error))
        }
      })
    })
  }

  cancelDevTunnelLogin() {
    this.loginCancelled = true
    if (this.loginChild) {
      const proc = this.loginChild
      this.loginChild = undefined
      killChild(proc)
    }
    if (this.login) {
      this.login = undefined
      this.emit()
    }
  }

  openLoginPage() {
    const url = this.login?.url
    if (url && /^https:\/\//i.test(url)) {
      void shell.openExternal(url)
    }
  }

  async start(
    port: number,
    hostId: string,
    override?: {
      provider?: MobileTunnelProvider
      customUrl?: string
      sakuraToken?: string
      sakuraTunnelId?: string
      ngrokToken?: string
      ngrokDomain?: string
      frp?: Partial<MobileFrpConfig>
    }
  ): Promise<string> {
    if (override?.provider && VALID_PROVIDERS.has(override.provider)) {
      this.provider = override.provider
    }
    if (typeof override?.customUrl === 'string') {
      this.customUrl = override.customUrl.trim()
    }
    if (typeof override?.sakuraToken === 'string' || typeof override?.sakuraTunnelId === 'string') {
      const parsed = parseSakuraInput(
        override.sakuraToken ?? this.sakuraToken,
        override.sakuraTunnelId ?? this.sakuraTunnelId
      )
      this.sakuraToken = parsed.token
      this.sakuraTunnelId = parsed.tunnelId
    }
    if (typeof override?.ngrokToken === 'string') {
      this.ngrokToken = override.ngrokToken.trim()
    }
    if (typeof override?.ngrokDomain === 'string') {
      this.ngrokDomain = sanitizeNgrokDomain(override.ngrokDomain)
    }
    if (override?.frp) {
      this.frp = sanitizeFrpConfig(this.frp, override.frp)
    }
    this.stopProcess()
    this.lastCheck = undefined

    if (this.provider === 'none') {
      this.phase = 'idle'
      this.publicUrl = ''
      this.error = ''
      this.note = ''
      this.emit()
      return ''
    }

    if (this.provider === 'sakurafrp') {
      return this.startSakuraFrp()
    }

    if (this.provider === 'ngrok') {
      return this.startNgrok(port)
    }

    if (this.provider === 'frp') {
      return this.startFrp(port)
    }

    if (this.provider === 'custom') {
      try {
        const normalized = normalizePublicUrl(this.customUrl)
        this.customUrl = normalized
        this.publicUrl = normalized
        this.phase = 'running'
        this.error = ''
        this.note = '已启用自定义公网地址'
        this.emit()
        return normalized
      } catch (e) {
        this.phase = 'error'
        this.publicUrl = ''
        this.note = ''
        this.error = e instanceof Error ? e.message : '自定义公网地址无效'
        this.emit()
        throw e
      }
    }

    if (this.provider === 'cloudflare') {
      return this.startCloudflare(port)
    }

    return this.startDevTunnel(port, hostId)
  }

  private async startNgrok(localPort: number): Promise<string> {
    const bin = resolveBinary('ngrok')
    if (!bin) {
      const msg = '未安装 ngrok，请先点击「一键下载 ngrok」'
      this.phase = 'error'
      this.error = msg
      this.note = ''
      this.emit()
      throw Error(msg)
    }

    const token = this.ngrokToken.trim()
    const domain = sanitizeNgrokDomain(this.ngrokDomain)
    this.ngrokToken = token
    this.ngrokDomain = domain

    if (domain && !/^[a-zA-Z0-9.-]+$/.test(domain)) {
      const msg = 'ngrok 固定域名格式无效（只需填写域名，如 xxx.ngrok-free.app）'
      this.phase = 'error'
      this.error = msg
      this.note = ''
      this.emit()
      throw Error(msg)
    }

    const args = ['http', `http://127.0.0.1:${localPort}`, '--log=stdout', '--log-format=json']
    if (domain) {
      args.push(`--domain=${domain}`)
    }

    this.phase = 'starting'
    this.publicUrl = ''
    this.error = ''
    this.note = '正在连接 ngrok 穿透节点…'
    this.emit()

    return new Promise<string>((resolve, reject) => {
      let settled = false
      let outputBuffer = ''

      const settleOk = (url: string) => {
        if (settled) return
        settled = true
        clearTimeout(this.startTimer)
        this.publicUrl = url
        this.phase = 'running'
        this.error = ''
        this.note = domain ? 'ngrok 固定域名穿透已就绪' : 'ngrok 临时穿透已就绪（重启后会更换域名）'
        this.emit()
        resolve(url)
      }

      const settleErr = (msg: string) => {
        if (settled) return
        settled = true
        clearTimeout(this.startTimer)
        this.publicUrl = ''
        this.phase = 'error'
        this.note = ''
        this.error = msg
        this.emit()
        reject(Error(msg))
      }

      const mapNgrokError = (text: string): string => {
        const tail = tailSakuraLog(text, token)
        const suffix = tail ? `（${tail}）` : ''
        if (/ERR_NGROK_4018|authtoken is required|missing authtoken/i.test(text)) {
          return `请先填写 ngrok Authtoken 后再开启穿透${suffix}`
        }
        if (/ERR_NGROK_105|ERR_NGROK_107|authentication failed|invalid authtoken/i.test(text)) {
          return `ngrok Authtoken 无效，请在 ngrok 控制台重新复制${suffix}`
        }
        if (/ERR_NGROK_3200|already bound|endpoint is already online/i.test(text)) {
          return `该 ngrok 域名已被占用，请关闭其他 ngrok 进程或更换域名${suffix}`
        }
        if (/ERR_NGROK_108|simultaneous ngrok agent/i.test(text)) {
          return `ngrok 免费版同时只允许 1 个客户端在线，请先关闭其他 ngrok 进程${suffix}`
        }
        return `ngrok 提前退出，请检查网络、Authtoken 与域名配置${suffix}`
      }

      const env = token ? { ...process.env, NGROK_AUTHTOKEN: token } : process.env
      const proc = spawn(bin, args, { windowsHide: true, shell: false, env })
      this.child = proc
      this.stoppingProcess = false

      this.startTimer = setTimeout(() => {
        if (!settled) {
          this.stoppingProcess = true
          killChild(proc)
          if (this.child === proc) this.child = undefined
          const tail = tailSakuraLog(outputBuffer, token)
          settleErr(`获取 ngrok 公网地址超时，请检查网络或代理设置${tail ? `（${tail}）` : ''}`)
        }
      }, 30_000)

      const onData = (chunk: Buffer) => {
        outputBuffer += chunk.toString('utf8')
        const url = parseNgrokUrlFromLogs(outputBuffer)
        if (url) settleOk(url)
      }

      proc.stdout?.on('data', onData)
      proc.stderr?.on('data', onData)

      proc.on('error', (err) => {
        if (this.child === proc) this.child = undefined
        settleErr(`启动 ngrok 失败：${err.message}`)
      })

      proc.on('close', () => {
        if (this.child === proc) this.child = undefined
        clearTimeout(this.startTimer)
        if (this.stoppingProcess) {
          this.stoppingProcess = false
          return
        }
        if (!settled) {
          settleErr(mapNgrokError(outputBuffer))
        } else if (this.phase === 'running') {
          this.phase = 'error'
          this.publicUrl = ''
          this.note = ''
          this.error = 'ngrok 穿透进程已意外退出，请重新开启'
          this.emit()
        }
      })
    })
  }

  private async startFrp(localPort: number): Promise<string> {
    const bin = resolveBinary('frpc')
    if (!bin) {
      const msg = '未安装 FRP 客户端 (frpc)，请先点击「一键下载 frpc」'
      this.phase = 'error'
      this.error = msg
      this.note = ''
      this.emit()
      throw Error(msg)
    }

    const cfg = sanitizeFrpConfig(this.frp)
    this.frp = cfg
    if (!cfg.serverAddr || !/^[a-zA-Z0-9._:-]+$/.test(cfg.serverAddr)) {
      const msg = '请填写有效的 FRP 服务器公网 IP 或域名'
      this.phase = 'error'
      this.error = msg
      this.note = ''
      this.emit()
      throw Error(msg)
    }

    let resolvedPublicUrl = ''
    try {
      const hostFmt = cfg.serverAddr.includes(':') && !cfg.serverAddr.startsWith('[')
        ? `[${cfg.serverAddr}]`
        : cfg.serverAddr
      resolvedPublicUrl = cfg.publicUrl
        ? normalizePublicUrl(cfg.publicUrl)
        : `http://${hostFmt}:${cfg.remotePort}`
    } catch (e) {
      const msg = e instanceof Error ? e.message : '自定义公网域名格式无效'
      this.phase = 'error'
      this.error = msg
      this.note = ''
      this.emit()
      throw Error(msg)
    }

    const dir = binDirPath()
    if (!dir) throw Error('无法获取应用数据目录')
    mkdirSync(dir, { recursive: true })
    const configPath = join(dir, 'moyu-frpc.toml')
    const lines = [
      `serverAddr = ${JSON.stringify(cfg.serverAddr)}`,
      `serverPort = ${cfg.serverPort}`
    ]
    if (cfg.token) {
      lines.push('auth.method = "token"')
      lines.push(`auth.token = ${JSON.stringify(cfg.token)}`)
    }
    lines.push(
      '',
      '[[proxies]]',
      'name = "moyu-mobile"',
      'type = "tcp"',
      'localIP = "127.0.0.1"',
      `localPort = ${localPort}`,
      `remotePort = ${cfg.remotePort}`,
      ''
    )
    writeFileSync(configPath, lines.join('\n'), { encoding: 'utf8', mode: 0o600 })

    this.phase = 'starting'
    this.publicUrl = ''
    this.error = ''
    this.note = `正在连接 FRP 服务器 ${cfg.serverAddr}:${cfg.serverPort}…`
    this.emit()

    return new Promise<string>((resolve, reject) => {
      let settled = false
      let outputBuffer = ''

      const settleOk = (url: string) => {
        if (settled) return
        settled = true
        clearTimeout(this.startTimer)
        this.publicUrl = url
        this.phase = 'running'
        this.error = ''
        this.note = '自建 FRP 穿透已就绪'
        this.emit()
        resolve(url)
      }

      const settleErr = (msg: string) => {
        if (settled) return
        settled = true
        clearTimeout(this.startTimer)
        this.publicUrl = ''
        this.phase = 'error'
        this.note = ''
        this.error = msg
        this.emit()
        reject(Error(msg))
      }

      const mapFrpError = (text: string): string => {
        if (/authorization failed|token.*mismatch|invalid token/i.test(text)) {
          return 'FRP 认证失败，请核对 auth.token 是否与服务器端 frps 一致'
        }
        if (/connection refused|connect: connection refused/i.test(text)) {
          return '无法连接 FRP 服务器，请确认 frps 已启动且放行了通信端口'
        }
        if (/i\/o timeout|deadline exceeded/i.test(text)) {
          return '连接 FRP 服务器超时，请检查服务器公网 IP 与安全组防火墙'
        }
        if (/port already used/i.test(text)) {
          return `服务器远程端口 ${cfg.remotePort} 已被占用，请更换远程端口`
        }
        if (/port not allowed/i.test(text)) {
          return `服务器不允许使用远程端口 ${cfg.remotePort}，请检查 frps allowPorts 配置`
        }
        return 'frpc 提前退出，请检查服务器 IP、端口和 Token 配置'
      }

      const proc = spawn(bin, ['-c', configPath], { windowsHide: true, shell: false })
      this.child = proc
      this.stoppingProcess = false

      this.startTimer = setTimeout(() => {
        if (!settled) {
          this.stoppingProcess = true
          killChild(proc)
          if (this.child === proc) this.child = undefined
          settleErr('连接自建 FRP 服务器超时，请检查网络与服务器防火墙')
        }
      }, 30_000)

      const onData = (chunk: Buffer) => {
        outputBuffer += chunk.toString('utf8')
        if (/start proxy success/i.test(outputBuffer)) {
          settleOk(resolvedPublicUrl)
        }
      }

      proc.stdout?.on('data', onData)
      proc.stderr?.on('data', onData)

      proc.on('error', (err) => {
        if (this.child === proc) this.child = undefined
        settleErr(`启动 frpc 失败：${err.message}`)
      })

      proc.on('close', () => {
        if (this.child === proc) this.child = undefined
        clearTimeout(this.startTimer)
        if (this.stoppingProcess) {
          this.stoppingProcess = false
          return
        }
        if (!settled) {
          settleErr(mapFrpError(outputBuffer))
        } else if (this.phase === 'running') {
          this.phase = 'error'
          this.publicUrl = ''
          this.note = ''
          this.error = 'frpc 穿透进程已意外退出，请重新开启'
          this.emit()
        }
      })
    })
  }

  private async startSakuraFrp(): Promise<string> {
    const bin = resolveBinary('sakurafrp')
    if (!bin) {
      const msg = '未安装 SakuraFrp (frpc)，请先点击「一键下载」'
      this.phase = 'error'
      this.error = msg
      this.note = ''
      this.emit()
      throw Error(msg)
    }

    const { token, tunnelId } = parseSakuraInput(this.sakuraToken, this.sakuraTunnelId)
    this.sakuraToken = token
    this.sakuraTunnelId = tunnelId

    if (!token || /[\s:]/.test(token)) {
      const msg = '请填写有效的 SakuraFrp 访问密钥（Token）'
      this.phase = 'error'
      this.error = msg
      this.note = ''
      this.emit()
      throw Error(msg)
    }
    if (!tunnelId || !/^\d+(,\d+)*$/.test(tunnelId)) {
      const msg = '请填写有效的 SakuraFrp 隧道 ID（数字）'
      this.phase = 'error'
      this.error = msg
      this.note = ''
      this.emit()
      throw Error(msg)
    }

    this.phase = 'starting'
    this.publicUrl = ''
    this.error = ''
    this.note = '正在连接 SakuraFrp 国内穿透节点…'
    this.emit()

    return new Promise<string>((resolve, reject) => {
      let settled = false
      let outputBuffer = ''

      const settleOk = (url: string) => {
        if (settled) return
        settled = true
        clearTimeout(this.startTimer)
        this.publicUrl = url
        this.phase = 'running'
        this.error = ''
        this.note = 'SakuraFrp 穿透已就绪（国内节点 · 固定地址）'
        this.emit()
        resolve(url)
      }

      const settleErr = (msg: string) => {
        if (settled) return
        settled = true
        clearTimeout(this.startTimer)
        this.publicUrl = ''
        this.phase = 'error'
        this.note = ''
        this.error = msg
        this.emit()
        reject(Error(msg))
      }

      const mapSakuraError = (text: string): string => {
        const tail = tailSakuraLog(text, token)
        const suffix = tail ? `（${tail}）` : ''
        if (/已被占用|已在其他|already exists|proxy.*exists|duplicate/i.test(text)) {
          return `该隧道已被其他客户端（如 SakuraFrp 官方启动器）占用，请先关闭官方启动器里的该隧道${suffix}`
        }
        if (/访问密钥|invalid token|unauthorized|401|403/i.test(text)) {
          return `SakuraFrp 访问密钥（Token）无效或已重置，请核对后重试${suffix}`
        }
        if (/找不到隧道|隧道不存在|no such tunnel|404/i.test(text)) {
          return `找不到该隧道 ID，请确认隧道已创建且属于当前账号${suffix}`
        }
        if (/实名|real[- ]?name/i.test(text)) {
          return `该节点需要完成 SakuraFrp 实名认证后才能启动${suffix}`
        }
        if (/login to server failed|connect to server failed/i.test(text)) {
          return `连接 SakuraFrp 节点失败，请检查网络或更换节点${suffix}`
        }
        if (/start error|port already used|already in use/i.test(text)) {
          return `隧道启动失败，请确认该隧道未被其他客户端占用${suffix}`
        }
        return `SakuraFrp 提前退出，请核对访问密钥与隧道 ID 后重试${suffix}`
      }

      const proc = spawn(bin, ['-f', `${token}:${tunnelId}`], {
        windowsHide: true,
        shell: false
      })
      this.child = proc
      this.stoppingProcess = false

      this.startTimer = setTimeout(() => {
        if (!settled) {
          this.stoppingProcess = true
          killChild(proc)
          if (this.child === proc) this.child = undefined
          const tail = tailSakuraLog(outputBuffer, token)
          settleErr(`获取 SakuraFrp 公网地址超时，请确认隧道状态与网络正常${tail ? `（${tail}）` : ''}`)
        }
      }, 30_000)

      const onData = (chunk: Buffer) => {
        outputBuffer += chunk.toString('utf8')
        const url = parseSakuraFrpUrl(outputBuffer)
        if (url) {
          settleOk(url)
        }
      }

      proc.stdout?.on('data', onData)
      proc.stderr?.on('data', onData)

      proc.on('error', (err) => {
        if (this.child === proc) this.child = undefined
        settleErr(`启动 SakuraFrp 失败：${err.message}`)
      })

      proc.on('close', () => {
        if (this.child === proc) this.child = undefined
        clearTimeout(this.startTimer)
        if (this.stoppingProcess) {
          this.stoppingProcess = false
          return
        }
        if (!settled) {
          settleErr(mapSakuraError(outputBuffer))
        } else if (this.phase === 'running') {
          this.phase = 'error'
          this.publicUrl = ''
          this.note = ''
          this.error = 'SakuraFrp 穿透进程已意外退出，请重新开启'
          this.emit()
        }
      })
    })
  }

  private async startCloudflare(port: number): Promise<string> {
    const bin = resolveBinary('cloudflare')
    if (!bin) {
      const msg = '未安装 cloudflared，请先点击「一键下载」'
      this.phase = 'error'
      this.error = msg
      this.note = ''
      this.emit()
      throw Error(msg)
    }

    this.phase = 'starting'
    this.publicUrl = ''
    this.error = ''
    this.note = '正在连接 Cloudflare 穿透节点…'
    this.emit()

    return new Promise<string>((resolve, reject) => {
      let settled = false
      let matchedUrl = ''
      let outputBuffer = ''

      const settleOk = (url: string) => {
        if (settled) return
        settled = true
        clearTimeout(this.startTimer)
        clearTimeout(this.readyDelayTimer)
        this.publicUrl = url
        this.phase = 'running'
        this.error = ''
        this.note = 'Cloudflare 临时穿透已就绪（重启后会更换域名）'
        this.emit()
        resolve(url)
      }

      const settleErr = (msg: string) => {
        if (settled) return
        settled = true
        clearTimeout(this.startTimer)
        clearTimeout(this.readyDelayTimer)
        this.publicUrl = ''
        this.phase = 'error'
        this.note = ''
        this.error = msg
        this.emit()
        reject(Error(msg))
      }

      const proc = spawn(
        bin,
        ['tunnel', '--url', `http://127.0.0.1:${port}`, '--no-autoupdate'],
        { windowsHide: true, shell: false }
      )
      this.child = proc
      this.stoppingProcess = false

      this.startTimer = setTimeout(() => {
        if (!settled) {
          this.stoppingProcess = true
          killChild(proc)
          if (this.child === proc) this.child = undefined
          settleErr('获取 Cloudflare 穿透地址超时，请检查网络或改用 GitHub Dev Tunnels')
        }
      }, 30_000)

      const onData = (chunk: Buffer) => {
        outputBuffer += chunk.toString('utf8')
        if (!matchedUrl) {
          const match = outputBuffer.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/i)
          if (match?.[0]) {
            matchedUrl = match[0].replace(/\/+$/, '')
            this.readyDelayTimer = setTimeout(() => settleOk(matchedUrl), 2000)
          }
        }
        if (matchedUrl && /Registered tunnel connection/i.test(outputBuffer)) {
          settleOk(matchedUrl)
        }
      }

      proc.stdout?.on('data', onData)
      proc.stderr?.on('data', onData)

      proc.on('error', (err) => {
        if (this.child === proc) this.child = undefined
        settleErr(`启动 cloudflared 失败：${err.message}`)
      })

      proc.on('close', () => {
        if (this.child === proc) this.child = undefined
        clearTimeout(this.startTimer)
        clearTimeout(this.readyDelayTimer)
        if (this.stoppingProcess) {
          this.stoppingProcess = false
          return
        }
        if (!settled) {
          settleErr('cloudflared 提前退出，请检查网络后重试')
        } else if (this.phase === 'running') {
          this.phase = 'error'
          this.publicUrl = ''
          this.note = ''
          this.error = '穿透进程已意外退出，请重新开启'
          this.emit()
        }
      })
    })
  }

  private async ensureDevTunnelId(bin: string, hostId: string): Promise<string> {
    if (this.devtunnelId) {
      const check = await runExec(bin, ['show', this.devtunnelId], 10_000)
      if (check.ok) return this.devtunnelId
      this.devtunnelId = ''
    }

    const shortHost = (hostId || 'local').replace(/[^a-z0-9]/gi, '').toLowerCase().slice(0, 8) || 'local'
    const candidate = `moyu-${shortHost}`

    const existing = await runExec(bin, ['show', candidate], 10_000)
    if (existing.ok) {
      const id = parseDevTunnelId(existing.output) || candidate
      this.devtunnelId = id
      this.hooks.onDevTunnelId?.(id)
      return id
    }

    const createdNamed = await runExec(bin, ['create', candidate, '--allow-anonymous'], 15_000)
    if (createdNamed.ok) {
      const id = parseDevTunnelId(createdNamed.output) || candidate
      this.devtunnelId = id
      this.hooks.onDevTunnelId?.(id)
      return id
    }

    const createdAuto = await runExec(bin, ['create', '--allow-anonymous'], 15_000)
    if (!createdAuto.ok) {
      throw Error(`创建 Dev Tunnel 失败：${createdAuto.error || createdAuto.output || '未知错误'}`)
    }
    const id = parseDevTunnelId(createdAuto.output)
    if (!id) {
      throw Error('未能从 devtunnel 输出中解析 Tunnel ID')
    }
    this.devtunnelId = id
    this.hooks.onDevTunnelId?.(id)
    return id
  }

  private async startDevTunnel(port: number, hostId: string): Promise<string> {
    const bin = resolveBinary('devtunnel')
    if (!bin) {
      const msg = '未安装 devtunnel，请先点击「一键下载」'
      this.phase = 'error'
      this.error = msg
      this.note = ''
      this.emit()
      throw Error(msg)
    }

    this.phase = 'starting'
    this.publicUrl = ''
    this.error = ''
    this.note = '正在初始化 GitHub Dev Tunnel…'
    this.emit()

    await this.refreshDevTunnelAuth(true)
    if (!this.devtunnelAccount) {
      const msg = '请先使用 GitHub 账号登录 devtunnel'
      this.phase = 'error'
      this.note = ''
      this.error = msg
      this.emit()
      throw Error(msg)
    }

    let tunnelId: string
    try {
      tunnelId = await this.ensureDevTunnelId(bin, hostId)
      const portRes = await runExec(
        bin,
        ['port', 'create', tunnelId, '-p', String(port), '--protocol', 'http'],
        12_000
      )
      if (!portRes.ok && !/already exists|conflict|409/i.test(portRes.output + ' ' + portRes.error)) {
        throw Error(`配置隧道端口失败：${portRes.error || portRes.output}`)
      }
    } catch (e) {
      const msg = e instanceof Error ? e.message : '初始化 Dev Tunnel 失败'
      this.phase = 'error'
      this.publicUrl = ''
      this.note = ''
      this.error = msg
      this.emit()
      throw Error(msg)
    }

    this.note = '正在启动 GitHub Dev Tunnel…'
    this.emit()

    return new Promise<string>((resolve, reject) => {
      let settled = false
      let outputBuffer = ''

      const settleOk = (url: string) => {
        if (settled) return
        settled = true
        clearTimeout(this.startTimer)
        this.publicUrl = url
        this.phase = 'running'
        this.error = ''
        this.note = 'GitHub Dev Tunnel 已就绪（固定公网域名）'
        this.emit()
        resolve(url)
      }

      const settleErr = (msg: string) => {
        if (settled) return
        settled = true
        clearTimeout(this.startTimer)
        this.publicUrl = ''
        this.phase = 'error'
        this.note = ''
        this.error = msg
        this.emit()
        reject(Error(msg))
      }

      const proc = spawn(bin, ['host', tunnelId], { windowsHide: true, shell: false })
      this.child = proc
      this.stoppingProcess = false

      this.startTimer = setTimeout(() => {
        if (!settled) {
          this.stoppingProcess = true
          killChild(proc)
          if (this.child === proc) this.child = undefined
          settleErr('获取 GitHub Dev Tunnel 地址超时，请检查网络或重新登录')
        }
      }, 30_000)

      const onData = (chunk: Buffer) => {
        outputBuffer += chunk.toString('utf8')
        const url = parseDevTunnelUrl(outputBuffer)
        if (url) settleOk(url)
      }

      proc.stdout?.on('data', onData)
      proc.stderr?.on('data', onData)

      proc.on('error', (err) => {
        if (this.child === proc) this.child = undefined
        settleErr(`启动 devtunnel 失败：${err.message}`)
      })

      proc.on('close', () => {
        if (this.child === proc) this.child = undefined
        clearTimeout(this.startTimer)
        if (this.stoppingProcess) {
          this.stoppingProcess = false
          return
        }
        if (!settled) {
          settleErr('devtunnel 提前退出，请检查登录状态或网络后重试')
        } else if (this.phase === 'running') {
          this.phase = 'error'
          this.publicUrl = ''
          this.note = ''
          this.error = '穿透进程已意外退出，请重新开启'
          this.emit()
        }
      })
    })
  }

  private stopProcess() {
    clearTimeout(this.startTimer)
    clearTimeout(this.readyDelayTimer)
    this.startTimer = undefined
    this.readyDelayTimer = undefined
    if (this.child) {
      this.stoppingProcess = true
      const proc = this.child
      this.child = undefined
      killChild(proc)
    }
  }

  private isProcessAlive(): boolean {
    if (this.provider === 'custom') {
      return this.phase === 'running' && Boolean(this.publicUrl)
    }
    return (
      this.phase === 'running' &&
      Boolean(this.child) &&
      this.child?.exitCode === null &&
      !this.child?.killed
    )
  }

  private extractErrorSnippet(rawBody: string): string {
    if (!rawBody) return ''
    const cleaned = rawBody
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
    if (!cleaned) return ''
    return cleaned.length > 120 ? cleaned.slice(0, 120) + '…' : cleaned
  }

  private directFetchPing(
    url: string,
    timeoutMs: number
  ): Promise<{ status: number; bodyText: string; latencyMs: number }> {
    return new Promise((resolve, reject) => {
      const parsed = new URL(url)
      const isHttps = parsed.protocol === 'https:'
      const reqFn = isHttps ? httpsRequest : httpRequest
      const startedAt = Date.now()
      let settled = false

      const req = reqFn(
        {
          hostname: parsed.hostname,
          port: parsed.port || (isHttps ? 443 : 80),
          path: parsed.pathname + parsed.search,
          method: 'GET',
          headers: {
            Accept: 'application/json',
            'Cache-Control': 'no-store',
            'X-Tunnel-Skip-AntiPhishing-Page': 'true',
            'ngrok-skip-browser-warning': 'true'
          },
          timeout: timeoutMs
        },
        (res) => {
          const chunks: Buffer[] = []
          let size = 0
          res.on('data', (chunk: Buffer) => {
            if (size < 65536) {
              chunks.push(chunk)
              size += chunk.byteLength
            }
          })
          res.on('end', () => {
            if (settled) return
            settled = true
            resolve({
              status: res.statusCode ?? 0,
              bodyText: Buffer.concat(chunks).toString('utf8'),
              latencyMs: Date.now() - startedAt
            })
          })
        }
      )

      req.on('timeout', () => {
        if (settled) return
        settled = true
        req.destroy()
        reject(new Error('ABORT_TIMEOUT'))
      })

      req.on('error', (err) => {
        if (settled) return
        settled = true
        reject(err)
      })

      req.end()
    })
  }

  private async probePing(
    baseUrl: string,
    expectedHostId: string,
    timeoutMs: number,
    direct = false
  ): Promise<{ ok: boolean; detail: string; status?: number; latencyMs?: number }> {
    const controller = new AbortController()
    const timer = direct ? undefined : setTimeout(() => controller.abort(), timeoutMs)
    const startedAt = Date.now()
    const pingUrl = `${baseUrl}/api/ping`
    try {
      let status: number
      let bodyText: string
      let latencyMs: number

      if (direct) {
        const directRes = await this.directFetchPing(pingUrl, timeoutMs)
        status = directRes.status
        bodyText = directRes.bodyText
        latencyMs = directRes.latencyMs
      } else {
        const res = await net.fetch(pingUrl, {
          method: 'GET',
          cache: 'no-store',
          headers: {
            Accept: 'application/json',
            'X-Tunnel-Skip-AntiPhishing-Page': 'true',
            'ngrok-skip-browser-warning': 'true'
          },
          signal: controller.signal
        })
        latencyMs = Date.now() - startedAt
        status = res.status
        bodyText = await res.text()
      }

      if (status < 200 || status >= 300) {
        const snippet = this.extractErrorSnippet(bodyText)
        if (status === 404) {
          return {
            ok: false,
            status,
            latencyMs,
            detail: `HTTP 404（地址可达，但未命中本机摸鱼服务${snippet ? `：${snippet}` : ''}）`
          }
        }
        if (status === 501) {
          return {
            ok: false,
            status,
            latencyMs,
            detail: `HTTP 501（被穿透节点或中间代理拦截${snippet ? `：${snippet}` : ''}）`
          }
        }
        if (status === 502 || status === 503 || status === 504) {
          return {
            ok: false,
            status,
            latencyMs,
            detail: `HTTP ${status}（穿透网关无法连接本机 127.0.0.1:9527）`
          }
        }
        return {
          ok: false,
          status,
          latencyMs,
          detail: `HTTP ${status}（响应异常${snippet ? `：${snippet}` : ''}）`
        }
      }
      let data: Record<string, unknown> | undefined
      try {
        data = JSON.parse(bodyText) as Record<string, unknown>
      } catch {
        return { ok: false, status, latencyMs, detail: '返回内容不是 JSON（可能映射到了其他服务或被验证页拦截）' }
      }
      if (data?.ok !== true || data?.app !== 'moyu-agent') {
        return { ok: false, status, latencyMs, detail: '目标地址不是 Moyu Agent 服务' }
      }
      if (expectedHostId && typeof data.hostId === 'string' && data.hostId !== expectedHostId) {
        return { ok: false, status, latencyMs, detail: '连接到了其他电脑的 Moyu 服务，请检查隧道/端口配置' }
      }
      return { ok: true, status, latencyMs, detail: `连通正常（${latencyMs}ms）` }
    } catch (err) {
      const latencyMs = Date.now() - startedAt
      const msg = err instanceof Error ? err.message : String(err)
      if (/abort/i.test(msg)) {
        return { ok: false, detail: `请求超时（>${Math.round(timeoutMs / 1000)}s）` }
      }
      return { ok: false, latencyMs, detail: `无法访问：${msg || '网络异常'}` }
    } finally {
      if (timer) clearTimeout(timer)
    }
  }

  private hintForProvider(status?: number): string {
    if (this.provider === 'sakurafrp') {
      if (status === 501) {
        return '检测到 HTTP 501：当前 SakuraFrp 节点可能拦截了未备案的 HTTP 流量。请在编辑隧道右上角点「迁移隧道」，切换至香港 / 日本 / 新加坡等非大陆节点后重试。'
      }
      return '请检查 SakuraFrp 隧道本地 IP/端口是否为 127.0.0.1:9527，且隧道节点在线。'
    }
    if (this.provider === 'ngrok') {
      return '请检查本机与 ngrok 节点的网络连通性（国内网络可能需要系统代理），以及 Authtoken / 固定域名是否有效。'
    }
    if (this.provider === 'frp') {
      return '请检查云服务器安全组/防火墙是否放行远程映射端口，以及 frps 是否正常运行。'
    }
    if (this.provider === 'custom') {
      return '请检查公网服务器/路由器端口映射与反向代理是否指向 127.0.0.1:9527（若在同一局域网，部分路由器不支持 NAT 回环，建议用手机 4G/5G 复测）。'
    }
    if (this.provider === 'devtunnel') {
      return '请检查本机与 Microsoft Dev Tunnels 节点的网络连通性，或重新登录 GitHub 后再试。'
    }
    if (this.provider === 'cloudflare') {
      return '请检查本机与 Cloudflare 穿透节点的网络连通性，或重启穿透更换临时域名。'
    }
    return ''
  }

  checkConnectivity(ctx: {
    serverRunning: boolean
    localUrl: string
    loopbackRunning: boolean
    expectedHostId: string
  }): Promise<MobileTunnelCheckResult> {
    if (this.checkInFlight) return this.checkInFlight

    const targetUrl = this.phase === 'running' ? this.publicUrl : ''
    this.lastCheck = {
      ok: false,
      checking: true,
      checkedAt: Date.now(),
      targetUrl,
      summary: '正在检测穿透状态与公网连通性…',
      items: []
    }
    this.emit()

    const run = async (): Promise<MobileTunnelCheckResult> => {
      const items: MobileTunnelCheckItem[] = []

      // 1. 本地服务检测
      if (!ctx.serverRunning) {
        items.push({
          key: 'local',
          label: '本地服务（9527）',
          ok: false,
          detail: '手机访问服务尚未开启'
        })
      } else {
        const probeTarget = ctx.loopbackRunning ? 'http://127.0.0.1:9527' : ctx.localUrl
        const localRes = await this.probePing(probeTarget, ctx.expectedHostId, 3000, true)
        items.push({
          key: 'local',
          label: '本地服务（9527）',
          ok: localRes.ok,
          detail: localRes.ok
            ? (ctx.loopbackRunning ? `正常，已启用 127.0.0.1:9527 回环（${localRes.latencyMs}ms）` : localRes.detail)
            : localRes.detail,
          latencyMs: localRes.latencyMs
        })
      }

      // 2. 穿透进程 / 状态检测
      const alive = this.isProcessAlive()
      let processDetail = '尚未开启公网穿透'
      if (this.phase === 'installing') {
        processDetail = '正在下载穿透工具'
      } else if (this.phase === 'starting') {
        processDetail = '正在连接穿透节点'
      } else if (this.phase === 'error') {
        processDetail = this.error || '穿透启动异常'
      } else if (this.phase === 'running') {
        if (this.provider === 'custom') {
          processDetail = '已应用自定义公网地址'
        } else if (alive && this.child?.pid) {
          processDetail = `运行中（PID ${this.child.pid}）`
        } else if (alive) {
          processDetail = '运行中'
        } else {
          processDetail = '穿透进程已退出'
        }
      }
      items.push({
        key: 'process',
        label: '穿透状态与进程',
        ok: alive,
        detail: processDetail
      })

      // 3. 公网地址端到端连通性检测
      let publicLatencyMs: number | undefined
      let hint: string | undefined
      if (!ctx.serverRunning) {
        items.push({
          key: 'public',
          label: '公网地址连通性',
          ok: false,
          detail: '请先开启「手机访问」服务'
        })
      } else if (!this.publicUrl || !alive) {
        items.push({
          key: 'public',
          label: '公网地址连通性',
          ok: false,
          detail: '未开启公网穿透，暂无可检测的公网地址'
        })
      } else {
        const useDirect =
          this.provider === 'sakurafrp' ||
          this.provider === 'frp' ||
          this.provider === 'custom'
        const pubRes = await this.probePing(this.publicUrl, ctx.expectedHostId, 8000, useDirect)
        publicLatencyMs = pubRes.latencyMs
        items.push({
          key: 'public',
          label: '公网地址连通性',
          ok: pubRes.ok,
          detail: pubRes.detail,
          latencyMs: pubRes.latencyMs
        })
        if (!pubRes.ok) {
          hint = this.hintForProvider(pubRes.status)
        }
      }

      const ok = items.every((i) => i.ok)
      let summary = '内网穿透已开启，公网可正常访问'
      if (!ok) {
        if (!ctx.serverRunning) {
          summary = '手机访问服务未开启，穿透未生效'
        } else if (!alive) {
          summary = '公网穿透未开启或已中断'
        } else {
          summary = '穿透进程已开启，但公网地址暂不可达'
        }
      }

      const result: MobileTunnelCheckResult = {
        ok,
        checking: false,
        checkedAt: Date.now(),
        targetUrl: this.publicUrl,
        ...(publicLatencyMs !== undefined ? { latencyMs: publicLatencyMs } : {}),
        summary,
        ...(hint ? { hint } : {}),
        items
      }
      this.lastCheck = result
      this.emit()
      return result
    }

    this.checkInFlight = run().finally(() => {
      this.checkInFlight = undefined
    })
    return this.checkInFlight
  }

  stop() {
    this.stopProcess()
    this.cancelDevTunnelLogin()
    this.phase = 'idle'
    this.publicUrl = ''
    this.note = ''
    this.error = ''
    this.login = undefined
    this.lastCheck = undefined
    this.emit()
  }
}

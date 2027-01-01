import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { app, shell } from 'electron'
import {
  autoUpdater,
  type ProgressInfo,
  type UpdateDownloadedEvent,
  type UpdateInfo
} from 'electron-updater'
import { createIdleUpdateState, type UpdateInstallResult, type UpdateState } from '@shared/update'
import { lifecycle } from './lifecycle'
import { windowService } from './windowService'

/** 启动后延迟自动检查，避开首屏渲染与壁纸初始化的资源争抢 */
const AUTO_CHECK_DELAY = 8_000
/** 常驻期间每 4 小时复查一次 */
const AUTO_CHECK_INTERVAL = 4 * 60 * 60 * 1000
/** 下载进度推送节流，避免高频 IPC 拖慢渲染层 */
const PROGRESS_EMIT_INTERVAL = 250
const NOTES_LIMIT = 1200
const DEFAULT_GITHUB_OWNER = 'freeghl'
const DEFAULT_GITHUB_REPO = 'moyu-app'

type ReleaseSource =
  | { kind: 'generic'; url: string }
  | { kind: 'github'; owner: string; repo: string }

function parseYamlField(content: string, key: string): string | null {
  const match = content.match(new RegExp(`^\\s*${key}:\\s*['"]?([^\\s'"]+)['"]?\\s*$`, 'm'))
  return match?.[1] ?? null
}

function resolveDownloadUrl(source: ReleaseSource, info?: UpdateInfo): string {
  const rawFile = info?.files?.[0]?.url || info?.path || null
  if (rawFile) {
    if (/^https?:\/\//i.test(rawFile)) return rawFile
    if (source.kind === 'generic') {
      return `${source.url}/${encodeURIComponent(rawFile)}`
    }
    const tag =
      (info as (UpdateInfo & { tag?: string }) | undefined)?.tag ||
      (info?.version ? `v${info.version}` : '')
    if (tag) {
      return `https://github.com/${source.owner}/${source.repo}/releases/download/${encodeURIComponent(tag)}/${encodeURIComponent(rawFile.replace(/ /g, '-'))}`
    }
  }
  if (source.kind === 'generic') return source.url
  return `https://github.com/${source.owner}/${source.repo}/releases/latest`
}

/** releaseNotes 可能是 markdown / html 或按版本分组的数组，统一收敛成纯文本 */
function normalizeNotes(value: UpdateInfo['releaseNotes']): string | null {
  if (!value) return null
  const text =
    typeof value === 'string'
      ? value
      : value.map((item) => `${item.version}${item.note ? ` ${item.note}` : ''}`).join('\n')
  const plain = text
    .replace(/<[^>]+>/g, ' ')
    .replace(/\r/g, '')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
  return plain ? plain.slice(0, NOTES_LIMIT) : null
}

/** 把底层异常翻译成用户能看懂的文案，避免把栈信息怼到界面上 */
function describeError(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error)
  if (/net::|ENOTFOUND|ECONNREFUSED|ECONNRESET|ETIMEDOUT|EAI_AGAIN/i.test(raw)) {
    return '网络不可用，或更新服务器无法访问'
  }
  if (/app-update\.yml/i.test(raw)) return '未配置更新源（缺少 app-update.yml）'
  if (/sha512|checksum|checksum mismatch/i.test(raw)) return '安装包完整性校验失败，已丢弃本次下载'
  if (/code signature|签名/i.test(raw)) return '安装包签名校验未通过'
  if (/404|Cannot find/i.test(raw)) return '更新服务器上没有找到版本清单'
  if (/ENOSPC/i.test(raw)) return '磁盘空间不足，无法完成下载'
  return raw.split('\n')[0].slice(0, 200) || '更新失败'
}

class UpdateService {
  private state: UpdateState = createIdleUpdateState()
  private listeners = new Set<(state: UpdateState) => void>()
  private started = false
  private checkTimer?: NodeJS.Timeout
  private bootTimer?: NodeJS.Timeout
  private lastProgressAt = 0
  private source: ReleaseSource = {
    kind: 'github',
    owner: DEFAULT_GITHUB_OWNER,
    repo: DEFAULT_GITHUB_REPO
  }

  subscribe(listener: (state: UpdateState) => void): () => void {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  getState(): UpdateState {
    return this.state
  }

  /** 应用就绪后调用一次；未配置更新源时停留在 disabled，不影响主流程 */
  init(): void {
    if (this.started) return
    this.started = true
    this.state = { ...this.state, currentVersion: app.getVersion() }

    const feedUrl = process.env.DEVBOX_UPDATE_URL?.trim().replace(/\/+$/, '') || null
    if (!feedUrl && !this.hasBakedConfig()) {
      this.patch({
        phase: 'disabled',
        message: app.isPackaged ? '未配置更新源，无法检查更新' : '开发模式下不检查更新，打包后生效'
      })
      return
    }

    this.source = feedUrl ? { kind: 'generic', url: feedUrl } : this.parseBakedSource()

    // 发现新版本后后台自动下载，但绝不自动安装：安装时机交给用户决定
    autoUpdater.autoDownload = true
    autoUpdater.autoInstallOnAppQuit = false
    autoUpdater.allowPrerelease = false
    // 只用 NSIS 安装包，禁用 web 安装器（electron-updater 推荐显式关闭）
    autoUpdater.disableWebInstaller = true
    // GitHub Releases 禁用 multipart range，差分下载会退化为上百次串行小分片 Range 请求；
    // 改为整包单流下载可跑满带宽，并避免差分校验失败/签名过期后返工重下。
    autoUpdater.disableDifferentialDownload = true
    autoUpdater.logger = {
      info: (message?: unknown) => console.log('[update]', message),
      warn: (message?: unknown) => console.warn('[update]', message),
      error: (message?: unknown) => console.error('[update]', message),
      debug: (message?: unknown) => console.debug('[update]', message)
    }

    // 环境变量优先，便于把同一个包指向测试源；否则回落到打包时写入的 app-update.yml
    if (feedUrl) autoUpdater.setFeedURL({ provider: 'generic', url: feedUrl })
    // 开发态需要 dev-app-update.yml 才能走真实的检查流程
    if (!app.isPackaged) autoUpdater.forceDevUpdateConfig = true

    this.bindEvents()

    this.bootTimer = setTimeout(() => void this.check({ auto: true }), AUTO_CHECK_DELAY)
    this.bootTimer.unref()
    this.checkTimer = setInterval(() => void this.check({ auto: true }), AUTO_CHECK_INTERVAL)
    this.checkTimer.unref()
  }

  async check(options: { auto?: boolean } = {}): Promise<UpdateState> {
    if (this.state.phase === 'disabled') return this.state
    // 下载中或已下载完成时不重复检查，避免把待安装的包顶掉
    if (['checking', 'downloading', 'downloaded', 'installing'].includes(this.state.phase)) {
      return this.state
    }

    try {
      this.patch({
        phase: 'checking',
        message: null,
        progress: 0,
        bytesPerSecond: 0,
        transferred: 0,
        total: 0,
        auto: Boolean(options.auto)
      })
      const result = await autoUpdater.checkForUpdates()
      if (!result) this.patch({ phase: 'idle', message: '没有获取到更新信息' })
    } catch (error) {
      this.patch({ phase: 'error', message: describeError(error) })
    }
    return this.state
  }

  /** 仅在关闭了 autoDownload 时才需要手动调用，目前保留给「重新下载」入口 */
  async download(): Promise<UpdateState> {
    if (this.state.phase !== 'available' && this.state.phase !== 'error') return this.state
    try {
      this.patch({
        phase: 'downloading',
        progress: 0,
        bytesPerSecond: 0,
        transferred: 0,
        total: 0,
        message: null
      })
      await autoUpdater.downloadUpdate()
    } catch (error) {
      this.patch({ phase: 'error', message: describeError(error) })
    }
    return this.state
  }

  /** 使用系统浏览器打开最新版安装包直链或 Release 页面作为兜底 */
  async openDownload(): Promise<boolean> {
    const target = this.state.downloadUrl || resolveDownloadUrl(this.source)
    if (!/^https?:\/\//i.test(target)) return false
    try {
      await shell.openExternal(target)
      return true
    } catch {
      return false
    }
  }

  /** 用户确认后退出并安装；返回 ok 后进程会自行结束 */
  install(): UpdateInstallResult {
    if (this.state.phase !== 'downloaded') {
      return { ok: false, error: '更新尚未下载完成，请稍后再试' }
    }

    // 先标记为主动退出，让 closeToTray 的关闭拦截放行
    lifecycle.markQuitting()
    this.patch({ phase: 'installing', message: '正在退出并安装更新' })

    try {
      // 静默安装 + 安装完成后自动拉起新版本
      autoUpdater.quitAndInstall(true, true)
      return { ok: true }
    } catch (error) {
      const message = describeError(error)
      this.patch({ phase: 'downloaded', message: `安装启动失败：${message}` })
      return { ok: false, error: message }
    }
  }

  dispose(): void {
    if (this.bootTimer) clearTimeout(this.bootTimer)
    if (this.checkTimer) clearInterval(this.checkTimer)
    this.bootTimer = undefined
    this.checkTimer = undefined
    this.listeners.clear()
  }

  private bindEvents(): void {
    autoUpdater.on('checking-for-update', () => {
      this.patch({ phase: 'checking', message: null })
    })

    autoUpdater.on('update-available', (info: UpdateInfo) => {
      this.patch({
        phase: 'available',
        latestVersion: info.version ?? null,
        releaseNotes: normalizeNotes(info.releaseNotes),
        releaseDate: info.releaseDate ?? null,
        checkedAt: Date.now(),
        downloadUrl: resolveDownloadUrl(this.source, info),
        message: null
      })
    })

    autoUpdater.on('update-not-available', () => {
      this.patch({
        phase: 'up-to-date',
        latestVersion: this.state.currentVersion,
        checkedAt: Date.now(),
        progress: 0,
        bytesPerSecond: 0,
        transferred: 0,
        total: 0,
        downloadUrl: null,
        message: null
      })
    })

    autoUpdater.on('download-progress', (progress: ProgressInfo) => {
      this.onProgress(progress)
    })

    autoUpdater.on('update-downloaded', (info: UpdateDownloadedEvent) => {
      this.patch({
        phase: 'downloaded',
        progress: 100,
        latestVersion: info.version ?? this.state.latestVersion,
        releaseNotes: normalizeNotes(info.releaseNotes) ?? this.state.releaseNotes,
        downloadUrl: this.state.downloadUrl ?? resolveDownloadUrl(this.source, info),
        message: null
      })
    })

    autoUpdater.on('error', (error: Error) => {
      this.patch({ phase: 'error', message: describeError(error) })
    })
  }

  private onProgress(progress: ProgressInfo): void {
    const now = Date.now()
    const finished = progress.percent >= 100
    if (!finished && now - this.lastProgressAt < PROGRESS_EMIT_INTERVAL) return
    this.lastProgressAt = now
    this.patch({
      phase: 'downloading',
      progress: Math.min(100, Math.max(0, Math.round(progress.percent))),
      bytesPerSecond: progress.bytesPerSecond,
      transferred: progress.transferred,
      total: progress.total
    })
  }

  private hasBakedConfig(): boolean {
    const candidates = [
      join(process.resourcesPath ?? '', 'app-update.yml'),
      join(app.getAppPath(), 'app-update.yml')
    ]
    return candidates.some((path) => Boolean(path) && existsSync(path))
  }

  private parseBakedSource(): ReleaseSource {
    const candidates = [
      join(process.resourcesPath ?? '', 'app-update.yml'),
      join(app.getAppPath(), 'app-update.yml')
    ]
    const file = candidates.find((path) => Boolean(path) && existsSync(path))
    if (file) {
      try {
        const content = readFileSync(file, 'utf8')
        const provider = parseYamlField(content, 'provider')
        const url = parseYamlField(content, 'url')
        if (provider === 'generic' && url) {
          return { kind: 'generic', url: url.replace(/\/+$/, '') }
        }
        const owner = parseYamlField(content, 'owner')
        const repo = parseYamlField(content, 'repo')
        if (owner && repo) {
          return { kind: 'github', owner, repo }
        }
      } catch {
        // 读取失败时回退到默认仓库
      }
    }
    return {
      kind: 'github',
      owner: DEFAULT_GITHUB_OWNER,
      repo: DEFAULT_GITHUB_REPO
    }
  }

  private patch(partial: Partial<UpdateState>): void {
    this.state = { ...this.state, ...partial }
    for (const listener of this.listeners) {
      try {
        listener(this.state)
      } catch {
        // 单个订阅者异常不影响其它订阅者
      }
    }
    const window = windowService.getMainWindow()
    if (window && !window.isDestroyed()) window.webContents.send('update:state', this.state)
  }
}

export const updateService = new UpdateService()

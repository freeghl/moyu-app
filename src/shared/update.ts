/** 客户端更新的当前阶段，主进程维护，渲染层只读展示 */
export type UpdatePhase =
  /** 未配置更新源或处于开发模式，不参与更新 */
  | 'disabled'
  /** 尚未检查过 */
  | 'idle'
  | 'checking'
  /** 发现新版本（后台自动下载中） */
  | 'available'
  | 'downloading'
  /** 下载与完整性校验完成，等待用户确认安装 */
  | 'downloaded'
  | 'installing'
  | 'up-to-date'
  | 'error'

export interface UpdateState {
  phase: UpdatePhase
  /** 当前运行版本 */
  currentVersion: string
  /** 更新源上的最新版本，未知时为 null */
  latestVersion: string | null
  releaseNotes: string | null
  releaseDate: string | null
  /** 下载进度 0-100 */
  progress: number
  bytesPerSecond: number
  transferred: number
  total: number
  /** 面向用户的提示或错误文案 */
  message: string | null
  /** 上次检查完成的时间戳 */
  checkedAt: number | null
  /** 浏览器直链或最新 Release 页面地址，用于兜底下载 */
  downloadUrl: string | null
  /** 是否由后台定时任务触发，用于区分手动检查的文案 */
  auto: boolean
}

export interface UpdateInstallResult {
  ok: boolean
  error?: string
}

/** 单个版本的更新日志条目 */
export interface ReleaseNoteEntry {
  /** 语义化版本号（不含 v 前缀），例如 1.0.8 */
  version: string
  /** Release / Git 标签，例如 v1.0.8 */
  tag: string
  /** 展示标题 */
  title: string
  /** 发布时间 ISO 字符串，未知时为 null */
  publishedAt: string | null
  /** Markdown 格式的更新内容 */
  body: string
  /** 对应的发布页地址（GitHub Release 等） */
  url: string | null
  /** 是否为预发布版本 */
  prerelease: boolean
}

export type ReleaseNotesSource = 'remote' | 'cache' | 'bundled'

export interface ReleaseNotesResult {
  entries: ReleaseNoteEntry[]
  source: ReleaseNotesSource
  fetchedAt: number | null
  error: string | null
}

export interface UpdateAPI {
  getState: () => Promise<UpdateState>
  check: () => Promise<UpdateState>
  download: () => Promise<UpdateState>
  install: () => Promise<UpdateInstallResult>
  openDownload: () => Promise<boolean>
  getReleases: (force?: boolean) => Promise<ReleaseNotesResult>
  openReleaseUrl: (url: string) => Promise<boolean>
  onState: (callback: (state: UpdateState) => void) => () => void
}

export function createIdleUpdateState(currentVersion = ''): UpdateState {
  return {
    phase: 'idle',
    currentVersion,
    latestVersion: null,
    releaseNotes: null,
    releaseDate: null,
    progress: 0,
    bytesPerSecond: 0,
    transferred: 0,
    total: 0,
    message: null,
    checkedAt: null,
    downloadUrl: null,
    auto: false
  }
}

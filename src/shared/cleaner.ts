export type CleanerCategory =
  | 'ai-models'
  | 'ai-coding'
  | 'ai-media'
  | 'system-temp'
  | 'browser-app'
  | 'dev-cache'
  | 'custom-scan'

export type CleanerSafety = 'safe' | 'caution'

export type CleanerCleanMode = 'trash' | 'permanent'

export interface CleanerItem {
  /** 唯一标识（规则 ID 或自定义路径哈希） */
  id: string
  /** 显示名称 */
  name: string
  /** 所属分类 */
  category: CleanerCategory
  /** 安全级别：safe 可放心清理，caution 需用户确认（如模型权重、依赖存储等） */
  safety: CleanerSafety
  /** 说明与建议 */
  description: string
  /** 匹配到的实际路径列表（可能一个规则对应多个路径，或单个自定义条目） */
  paths: string[]
  /** 占用字节数 */
  sizeBytes: number
  /** 文件数量 */
  fileCount: number
  /** 是否默认勾选 */
  defaultSelected: boolean
  /** 清理模式提示：'contents' 表示只清空目录内容保留目录，'remove' 表示删除目标本身 */
  cleanTarget: 'contents' | 'remove'
  /** 最近修改时间戳（ms） */
  lastModifiedAt?: number
  /** 自定义扫描时的标签，如 "孤立模型文件" / "Python 缓存" */
  tag?: string
}

export interface CleanerScanOptions {
  /** 包含的分类，不传则扫描全部内置分类 */
  categories?: CleanerCategory[]
  /** 自定义扫描目录（深度查找 AI 模型碎片、__pycache__、node_modules、超大临时文件等） */
  customDirs?: string[]
  /** 自定义扫描中大文件阈值（MB），默认 50MB */
  largeFileThresholdMb?: number
}

export interface CleanerScanProgress {
  phase: 'builtin' | 'custom' | 'done'
  currentLabel: string
  scannedRules: number
  totalRules: number
  foundBytes: number
  foundItems: number
}

export interface CleanerScanResult {
  items: CleanerItem[]
  totalBytes: number
  totalFiles: number
  durationMs: number
  aborted: boolean
  scannedAt: string
}

export interface CleanerCleanRequest {
  items: Array<{
    id: string
    name: string
    paths: string[]
    cleanTarget: 'contents' | 'remove'
  }>
  mode: CleanerCleanMode
}

export interface CleanerCleanItemResult {
  id: string
  name: string
  freedBytes: number
  deletedCount: number
  skippedCount: number
  errors: string[]
}

export interface CleanerCleanResult {
  freedBytes: number
  deletedCount: number
  skippedCount: number
  mode: CleanerCleanMode
  durationMs: number
  results: CleanerCleanItemResult[]
}

export interface CleanerAPI {
  scan: (options?: CleanerScanOptions) => Promise<CleanerScanResult>
  abortScan: () => Promise<void>
  clean: (request: CleanerCleanRequest) => Promise<CleanerCleanResult>
  selectDir: () => Promise<string | null>
  openPath: (targetPath: string) => Promise<void>
  onProgress: (callback: (progress: CleanerScanProgress) => void) => () => void
}

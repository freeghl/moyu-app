/** Wallpaper Engine (小红车) 壁纸类型 */
export type WallpaperType = 'video' | 'web' | 'scene' | 'application' | 'unknown'

/** 应用背景来源模式 */
export type BackgroundSourceMode = 'image' | 'workshop'

/** 壁纸画面填充模式 */
export type WallpaperFitMode = 'cover' | 'contain' | 'fill'

/** Wallpaper Engine project.json 用户自定义属性 */
export interface WallpaperUserProperty {
  key: string
  type: string
  text: string
  value: unknown
  min?: number
  max?: number
  step?: number
  options?: Array<{ label: string; value: unknown }>
}

/** 扫描后的单条创意工坊壁纸元数据 */
export interface WallpaperItem {
  id: string
  title: string
  description: string
  type: WallpaperType
  supported: boolean
  unsupportedReason?: string
  dirPath: string
  entryFile: string
  entryPath: string
  entryUrl: string
  previewPath?: string
  previewUrl?: string
  contentRating?: string
  tags: string[]
  properties: Record<string, WallpaperUserProperty>
  updatedAt?: number
}

/** Steam 与创意工坊自动发现结果 */
export interface WallpaperDiscoveryInfo {
  steamPath: string | null
  libraryPaths: string[]
  workshopPath: string | null
  wallpaperEngineExe: string | null
  source: 'auto' | 'manual' | 'none'
}

/** 统一播放配置 */
export interface WallpaperPlaybackConfig {
  muted: boolean
  volume: number
  paused: boolean
  fit: WallpaperFitMode
  pauseOnMinimize: boolean
  /** 裁剪焦点水平位置 (0-100%) */
  cropX: number
  /** 裁剪焦点垂直位置 (0-100%) */
  cropY: number
  /** 裁剪区域缩放比例 (100-250%) */
  cropZoom: number
  /** 壁纸不透明度 (0-100%) */
  opacity: number
  /** 壁纸背景虚化 (0-40px) */
  blur: number
}

/** 壁纸模块持久化与运行时状态 */
export interface WallpaperState {
  discovery: WallpaperDiscoveryInfo
  items: WallpaperItem[]
  favorites: string[]
  activeId: string | null
  userProperties: Record<string, Record<string, unknown>>
  playback: WallpaperPlaybackConfig
  lastScannedAt: number | null
}

/** Scene 原引擎启动结果 */
export interface SceneLaunchResult {
  ok: boolean
  mode: 'we' | 'preview'
  error?: string
}

/** 渲染进程壁纸控制 API */
export interface WallpaperAPI {
  getState: () => Promise<WallpaperState>
  scan: (customWorkshopPath?: string) => Promise<WallpaperState>
  selectWorkshopDir: () => Promise<WallpaperState | null>
  setActive: (id: string | null) => Promise<WallpaperState>
  toggleFavorite: (id: string) => Promise<WallpaperState>
  updatePlayback: (patch: Partial<WallpaperPlaybackConfig>) => Promise<WallpaperState>
  setUserProperty: (wallpaperId: string, key: string, value: unknown) => Promise<WallpaperState>
  launchScene: (id: string) => Promise<SceneLaunchResult>
  stopScene: () => Promise<void>
  getWebPreloadPath: () => Promise<string>
  onStateChanged: (callback: (state: WallpaperState) => void) => () => void
  onPlaybackCommand: (callback: (command: { paused: boolean }) => void) => () => void
}

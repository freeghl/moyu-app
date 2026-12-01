export const HOVER_VIDEO_WIDTH = 270
export const HOVER_VIDEO_HEIGHT = 480

export const HOVER_VIDEO_SOURCE_IDS = ['tiktok', 'douyin', 'bilibili'] as const
export type HoverVideoSourceId = typeof HOVER_VIDEO_SOURCE_IDS[number]

export const HOVER_VIDEO_SOURCE_NAMES: Record<HoverVideoSourceId, string> = {
  tiktok: 'TikTok',
  douyin: '抖音',
  bilibili: '哔哩哔哩'
}

export function isHoverVideoSourceId(value: unknown): value is HoverVideoSourceId {
  return typeof value === 'string' && HOVER_VIDEO_SOURCE_IDS.includes(value as HoverVideoSourceId)
}

export interface HoverVideoPreferences {
  enabled: boolean
  muted: boolean
  sources: HoverVideoSourceId[]
}

export type HoverVideoStatus = 'hidden' | 'loading' | 'playing' | 'error'

export interface HoverVideoState {
  status: HoverVideoStatus
  activeSource?: HoverVideoSourceId
  loginStates: Record<HoverVideoSourceId, boolean>
  notice?: string
}

export interface HoverVideoAPI {
  openLogin: (source: HoverVideoSourceId) => Promise<void>
  finishLogin: (source: HoverVideoSourceId) => Promise<void>
  onState: (callback: (state: HoverVideoState) => void) => () => void
}

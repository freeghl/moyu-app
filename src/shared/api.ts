import type { AppPreferences, PreferencesPatch } from './preferences'
import type { BackgroundAPI } from './types'
import type { SystemAPI } from './system'
import type { TimeCoachAPI } from './timeCoach'
import type {
  AiChatRequest,
  AiChatResponse,
  AiConfigState,
  AiModelListResult,
  AiProfileInput,
  AiStreamChunk,
  AiTestResult
} from './ai'
import type { HoverVideoAPI } from './hoverVideo'
import type { WallpaperAPI } from './wallpaper'
import type { CookieSyncAPI } from './cookieSync'
import type { UpdateAPI } from './update'
import type { CleanerAPI } from './cleaner'
import type { IdeaAPI } from './idea'
import type { AgentTownAPI } from './agentTown'
import type { MeetingAPI } from './meeting'

export interface WindowAPI {
  minimize: () => Promise<void>
  maximize: () => Promise<void>
  close: () => Promise<void>
  isMaximized: () => Promise<boolean>
  onMaximizedChanged: (callback: (isMaximized: boolean) => void) => () => void
}

export interface ShortcutApplyResult {
  ok: boolean
  error?: string
  /** 注册存在冲突时仍保留已成功的快捷键与设置 */
  saved?: boolean
}

export interface PreferencesAPI {
  get: () => Promise<AppPreferences>
  patch: (patch: PreferencesPatch) => Promise<AppPreferences>
}

export interface AppShellAPI {
  version: () => Promise<string>
  dataDir: () => Promise<string>
  openDataDir: () => Promise<void>
  hideToTray: () => Promise<void>
  quit: () => Promise<void>
}

export interface ShortcutsAPI {
  apply: (
    hideKey: string,
    summonKey: string,
    videoSummonKey: string,
    videoPreviousKey: string,
    videoNextKey: string,
    ideaKey: string
  ) => Promise<ShortcutApplyResult>
}

export interface AiAPI {
  getConfig: () => Promise<AiConfigState>
  saveProfile: (input: AiProfileInput) => Promise<AiConfigState>
  deleteProfile: (id: string) => Promise<AiConfigState>
  setDefault: (id: string | null) => Promise<AiConfigState>
  testConnection: (input: AiProfileInput) => Promise<AiTestResult>
  listModels: (input: AiProfileInput) => Promise<AiModelListResult>
  chat: (request: AiChatRequest) => Promise<AiChatResponse>
  chatStream: (request: AiChatRequest) => Promise<void>
  abort: (requestId: string) => Promise<void>
  onStreamChunk: (callback: (chunk: AiStreamChunk) => void) => () => void
}

export interface AppAPI {
  arena: {
    discover: () => void
    addresses: () => Promise<{ name: string; address: string }[]>
    host: (address: string) => void
    join: (code: string) => void
    input: (control: import('./pulseArena').Control) => void
    leave: () => void
    onEvent: (callback: (event: import('./pulseArena').ArenaEvent) => void) => () => void
  }
  agents: import('./agent').AgentAPI
  agentTown: AgentTownAPI
  duel: {
    discover: (address?: string) => void
    addresses: () => Promise<{ name: string; address: string }[]>
    host: (address: string, hero: number) => void
    join: (code: string, hero: number) => void
    input: (mask: number) => void
    choose: (hero: number, stage: number, ready: boolean) => void
    leave: () => void
    onEvent: (callback: (event: import('./pixelDuel').DuelEvent) => void) => () => void
  }
  window: WindowAPI
  prefs: PreferencesAPI
  app: AppShellAPI
  shortcuts: ShortcutsAPI
  background: BackgroundAPI
  system: SystemAPI
  ai: AiAPI
  timeCoach: TimeCoachAPI
  hoverVideo: HoverVideoAPI
  wallpaper: WallpaperAPI
  cookieSync: CookieSyncAPI
  update: UpdateAPI
  cleaner: CleanerAPI
  idea: IdeaAPI
  meeting: MeetingAPI
  onToggleSearch: (callback: () => void) => () => void
}

export type BrowserId = 'chrome' | 'edge' | 'brave' | 'firefox' | 'custom'

export type TargetPartition = 'moyu-sites' | 'site-preview'

export interface BrowserProfileInfo {
  browser: BrowserId
  browserName: string
  profileName: string
  profilePath: string
  userDataDir: string
}

export interface CookieItem {
  name: string
  value: string
  domain: string
  path: string
  expires?: number
  httpOnly: boolean
  secure: boolean
  sameSite?: 'unspecified' | 'no_restriction' | 'lax' | 'strict'
}

export interface CookieReadRequest {
  browser: BrowserId
  profilePath?: string
  userDataDir?: string
  urlOrDomain: string
}

export interface CookieReadResult {
  ok: boolean
  cookies: CookieItem[]
  skippedEncryptedCount: number
  profilePath?: string
  warning?: string
  error?: string
}

export interface CookieInjectRequest {
  url: string
  cookies: CookieItem[]
  partitions?: TargetPartition[]
  clearExisting?: boolean
}

export interface CookieInjectResult {
  ok: boolean
  injectedCount: number
  failedCount: number
  errors: string[]
}

export interface CookieSyncAPI {
  detectBrowsers: () => Promise<BrowserProfileInfo[]>
  selectProfileDir: () => Promise<string | null>
  readBrowserCookies: (request: CookieReadRequest) => Promise<CookieReadResult>
  parseCookieText: (text: string, urlOrDomain: string) => Promise<CookieReadResult>
  injectCookies: (request: CookieInjectRequest) => Promise<CookieInjectResult>
  listInjectedCookies: (url: string, partition?: TargetPartition) => Promise<CookieItem[]>
  clearSiteCookies: (url: string) => Promise<void>
}

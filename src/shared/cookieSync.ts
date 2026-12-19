export type BrowserId = 'chrome' | 'edge' | 'brave' | 'firefox' | 'custom'

export interface Site {
  id: string
  name: string
  url: string
}

export const defaultSites: readonly Site[] = [
  { id: 'quick-draw', name: 'Quick, Draw!', url: 'https://quickdraw.withgoogle.com/' },
  { id: 'gcores', name: '机核 GCORES', url: 'https://www.gcores.com/' },
  { id: 'radio-garden', name: 'Radio Garden', url: 'https://radio.garden/' },
  { id: 'arts-and-culture', name: 'Google Arts & Culture', url: 'https://artsandculture.google.com/' },
  { id: 'nasa', name: 'NASA 每日一图', url: 'https://www.nasa.gov/image-of-the-day/' }
]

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
  clearExisting?: boolean
}

export interface CookieInjectResult {
  ok: boolean
  injectedCount: number
  failedCount: number
  errors: string[]
}

export interface CookieSyncAPI {
  listSites: () => Promise<Site[]>
  detectBrowsers: () => Promise<BrowserProfileInfo[]>
  selectProfileDir: () => Promise<string | null>
  readBrowserCookies: (request: CookieReadRequest) => Promise<CookieReadResult>
  parseCookieText: (text: string, urlOrDomain: string) => Promise<CookieReadResult>
  injectCookies: (request: CookieInjectRequest) => Promise<CookieInjectResult>
  listInjectedCookies: (url: string) => Promise<CookieItem[]>
  clearSiteCookies: (url: string) => Promise<void>
}

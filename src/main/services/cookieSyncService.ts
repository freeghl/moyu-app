import crypto from 'node:crypto'
import fs from 'node:fs/promises'
import { createRequire } from 'node:module'
import os from 'node:os'
import path from 'node:path'
import { dialog, session, type BrowserWindow, type Cookie, type CookiesSetDetails } from 'electron'
import * as koffi from 'koffi'
import initSqlJs, { type Database, type SqlJsStatic } from 'sql.js'
import type {
  BrowserId,
  BrowserProfileInfo,
  CookieInjectRequest,
  CookieInjectResult,
  CookieItem,
  CookieReadRequest,
  CookieReadResult,
  TargetPartition
} from '@shared/cookieSync'

const DEFAULT_PARTITIONS: TargetPartition[] = ['moyu-sites', 'site-preview']

let sqlJsPromise: Promise<SqlJsStatic> | null = null

const require = createRequire(import.meta.url)

function getSqlJs(): Promise<SqlJsStatic> {
  if (!sqlJsPromise) {
    sqlJsPromise = initSqlJs({
      locateFile: (file) => path.join(path.dirname(require.resolve('sql.js')), file)
    })
  }
  return sqlJsPromise
}

// Windows DPAPI bindings via koffi (lazy initialized on Windows)
interface DpapiBindings {
  unprotect: (encrypted: Buffer) => Buffer
}

let dpapiBindings: DpapiBindings | null = null

function getDpapi(): DpapiBindings {
  if (dpapiBindings) return dpapiBindings
  if (process.platform !== 'win32') {
    throw new Error('DPAPI 解密仅支持 Windows 系统')
  }

  const crypt32 = koffi.load('crypt32.dll')
  const kernel32 = koffi.load('kernel32.dll')
  const DataBlob = koffi.struct('COOKIE_DATA_BLOB', {
    cbData: 'uint32',
    pbData: 'void *'
  })

  const CryptUnprotectData = crypt32.func(
    'bool __stdcall CryptUnprotectData(COOKIE_DATA_BLOB *pDataIn, void *ppszDataDescr, void *pOptionalEntropy, void *pvReserved, void *pPromptStruct, uint32 dwFlags, COOKIE_DATA_BLOB *pDataOut)'
  )
  const LocalFree = kernel32.func('void * __stdcall LocalFree(void *hMem)')

  dpapiBindings = {
    unprotect(encrypted: Buffer): Buffer {
      const inBlob = { cbData: encrypted.length, pbData: encrypted }
      const outBlob: { cbData: number; pbData: unknown } = { cbData: 0, pbData: null }
      const ok = CryptUnprotectData(inBlob, null, null, null, null, 0, outBlob)
      if (!ok || !outBlob.pbData) {
        throw new Error('Windows DPAPI 解密失败')
      }
      try {
        const bytes = koffi.decode(outBlob.pbData, 'uint8', outBlob.cbData) as number[]
        return Buffer.from(bytes)
      } finally {
        LocalFree(outBlob.pbData)
      }
    }
  }
  return dpapiBindings
}

async function pathExists(target: string): Promise<boolean> {
  try {
    await fs.access(target)
    return true
  } catch {
    return false
  }
}

function normalizeHost(urlOrDomain: string): string {
  const trimmed = urlOrDomain.trim()
  if (!trimmed) return ''
  try {
    const withProtocol = /^[a-zA-Z][a-zA-Z\d+\-.]*:\/\//.test(trimmed) ? trimmed : `https://${trimmed}`
    return new URL(withProtocol).hostname.toLowerCase()
  } catch {
    return trimmed.replace(/^\.+/, '').split('/')[0].split(':')[0].toLowerCase()
  }
}

function domainMatches(cookieDomain: string, targetHost: string): boolean {
  const cleanCookie = cookieDomain.trim().replace(/^\.+/, '').toLowerCase()
  const cleanTarget = targetHost.trim().replace(/^\.+/, '').toLowerCase()
  if (!cleanCookie || !cleanTarget) return false
  return (
    cleanCookie === cleanTarget ||
    cleanTarget.endsWith(`.${cleanCookie}`) ||
    cleanCookie.endsWith(`.${cleanTarget}`)
  )
}

function mapSameSite(value: unknown): CookieItem['sameSite'] {
  if (typeof value === 'number') {
    if (value === 0) return 'no_restriction'
    if (value === 1) return 'lax'
    if (value === 2) return 'strict'
    return 'unspecified'
  }
  if (typeof value === 'string') {
    const lower = value.toLowerCase()
    if (lower === 'no_restriction' || lower === 'none') return 'no_restriction'
    if (lower === 'lax') return 'lax'
    if (lower === 'strict') return 'strict'
  }
  return 'unspecified'
}

function chromeTimeToUnixSeconds(chromeTime: number): number | undefined {
  if (!Number.isFinite(chromeTime) || chromeTime <= 0) return undefined
  // Chromium stores microseconds since 1601-01-01
  const unixSeconds = Math.floor(chromeTime / 1_000_000 - 11644473600)
  return unixSeconds > 0 ? unixSeconds : undefined
}

async function openSqliteCopy(dbPath: string): Promise<{ db: Database; cleanup: () => Promise<void> }> {
  const tempPath = path.join(os.tmpdir(), `moyu-cookie-${process.pid}-${Date.now()}-${Math.random().toString(36).slice(2)}.sqlite`)
  try {
    await fs.copyFile(dbPath, tempPath)
  } catch (err) {
    const code = (err as NodeJS.ErrnoException)?.code
    if (code === 'EBUSY' || code === 'EPERM' || code === 'EACCES') {
      throw new Error('浏览器 Cookie 数据库当前被占用，请先关闭对应浏览器后重试，或使用下方的文本/JSON 导入。')
    }
    throw err
  }

  const cleanup = async (): Promise<void> => {
    await fs.rm(tempPath, { force: true }).catch(() => undefined)
  }

  try {
    const SQL = await getSqlJs()
    const fileBuf = await fs.readFile(tempPath)
    const db = new SQL.Database(fileBuf)
    return { db, cleanup }
  } catch (err) {
    await cleanup()
    throw err
  }
}

async function resolveChromiumCookieDb(profilePath: string): Promise<string | null> {
  const candidates = [
    path.join(profilePath, 'Network', 'Cookies'),
    path.join(profilePath, 'Cookies')
  ]
  for (const candidate of candidates) {
    if (await pathExists(candidate)) return candidate
  }
  return null
}

async function findLocalState(profilePath: string, userDataDir?: string): Promise<string | null> {
  const candidates = [
    userDataDir ? path.join(userDataDir, 'Local State') : '',
    path.join(profilePath, 'Local State'),
    path.join(path.dirname(profilePath), 'Local State')
  ].filter(Boolean)

  for (const candidate of candidates) {
    if (await pathExists(candidate)) return candidate
  }
  return null
}

async function getChromiumMasterKey(localStatePath: string): Promise<Buffer | null> {
  const raw = await fs.readFile(localStatePath, 'utf-8')
  const parsed = JSON.parse(raw) as { os_crypt?: { encrypted_key?: string } }
  const b64 = parsed.os_crypt?.encrypted_key
  if (!b64) return null

  const keyBuf = Buffer.from(b64, 'base64')
  if (keyBuf.subarray(0, 5).toString('utf-8') !== 'DPAPI') {
    return null
  }
  return getDpapi().unprotect(keyBuf.subarray(5))
}

function decryptChromiumCookieValue(
  rawValue: string,
  encryptedValue: Uint8Array | null,
  masterKey: Buffer | null,
  dbVersion: number
): { value: string; skippedV20: boolean } {
  if (rawValue) {
    return { value: rawValue, skippedV20: false }
  }
  if (!encryptedValue || encryptedValue.length === 0) {
    return { value: '', skippedV20: false }
  }

  const buf = Buffer.from(encryptedValue)
  const prefix = buf.subarray(0, 3).toString('utf-8')

  if (prefix === 'v20') {
    // Chrome/Edge 127+ App-Bound Encryption on Windows is bound to browser executable
    return { value: '', skippedV20: true }
  }

  if ((prefix === 'v10' || prefix === 'v11') && masterKey) {
    const nonce = buf.subarray(3, 15)
    const ciphertext = buf.subarray(15, buf.length - 16)
    const tag = buf.subarray(buf.length - 16)
    const decipher = crypto.createDecipheriv('aes-256-gcm', masterKey, nonce)
    decipher.setAuthTag(tag)
    let decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()])
    // Chromium DB version >= 24 prepends a 32-byte SHA-256 host hash
    if (dbVersion >= 24 && decrypted.length > 32) {
      decrypted = decrypted.subarray(32)
    }
    return { value: decrypted.toString('utf-8'), skippedV20: false }
  }

  // Fallback legacy DPAPI-only encryption
  try {
    const plain = getDpapi().unprotect(buf)
    return { value: plain.toString('utf-8'), skippedV20: false }
  } catch {
    return { value: '', skippedV20: false }
  }
}

async function readChromiumCookies(
  profilePath: string,
  userDataDir: string | undefined,
  targetHost: string
): Promise<CookieReadResult> {
  const dbPath = await resolveChromiumCookieDb(profilePath)
  if (!dbPath) {
    return {
      ok: false,
      cookies: [],
      skippedEncryptedCount: 0,
      profilePath,
      error: `未在目录中找到 Cookies 数据库：${profilePath}`
    }
  }

  const localStatePath = await findLocalState(profilePath, userDataDir)
  let masterKey: Buffer | null = null
  if (localStatePath) {
    try {
      masterKey = await getChromiumMasterKey(localStatePath)
    } catch {
      masterKey = null
    }
  }

  const { db, cleanup } = await openSqliteCopy(dbPath)
  try {
    let dbVersion = 0
    try {
      const metaRes = db.exec(`SELECT value FROM meta WHERE key = 'version'`)
      const verStr = metaRes[0]?.values?.[0]?.[0]
      if (verStr !== undefined && verStr !== null) {
        dbVersion = Number(verStr) || 0
      }
    } catch {
      dbVersion = 0
    }

    const res = db.exec(
      `SELECT host_key, name, value, encrypted_value, path, expires_utc, is_secure, is_httponly, samesite FROM cookies`
    )
    const rows = res[0]?.values ?? []
    const cookies: CookieItem[] = []
    let skippedEncryptedCount = 0

    for (const row of rows) {
      const hostKey = String(row[0] ?? '')
      if (!domainMatches(hostKey, targetHost)) continue

      const name = String(row[1] ?? '')
      const rawValue = String(row[2] ?? '')
      const encryptedValue = row[3] instanceof Uint8Array ? row[3] : null
      const cookiePath = String(row[4] ?? '/') || '/'
      const expiresUtc = Number(row[5] ?? 0)
      const isSecure = Boolean(row[6])
      const isHttpOnly = Boolean(row[7])
      const sameSite = mapSameSite(row[8])

      const { value, skippedV20 } = decryptChromiumCookieValue(rawValue, encryptedValue, masterKey, dbVersion)
      if (skippedV20) {
        skippedEncryptedCount++
        continue
      }
      if (!name) continue

      cookies.push({
        name,
        value,
        domain: hostKey,
        path: cookiePath,
        expires: chromeTimeToUnixSeconds(expiresUtc),
        httpOnly: isHttpOnly,
        secure: isSecure,
        sameSite
      })
    }

    let warning: string | undefined
    if (skippedEncryptedCount > 0) {
      warning = `检测到 ${skippedEncryptedCount} 条 Cookie 使用了新版浏览器的 App-Bound Encryption (v20) 加密，Windows 上第三方应用无法直接解密。建议在浏览器中通过扩展导出 JSON/Netscape 格式后在此导入。`
    }

    return {
      ok: true,
      cookies,
      skippedEncryptedCount,
      profilePath,
      warning
    }
  } finally {
    db.close()
    await cleanup()
  }
}

async function readFirefoxCookies(profilePath: string, targetHost: string): Promise<CookieReadResult> {
  const dbPath = path.join(profilePath, 'cookies.sqlite')
  if (!(await pathExists(dbPath))) {
    return {
      ok: false,
      cookies: [],
      skippedEncryptedCount: 0,
      profilePath,
      error: `未在目录中找到 Firefox cookies.sqlite：${profilePath}`
    }
  }

  const { db, cleanup } = await openSqliteCopy(dbPath)
  try {
    const res = db.exec(
      `SELECT host, name, value, path, expiry, isSecure, isHttpOnly, sameSite FROM moz_cookies`
    )
    const rows = res[0]?.values ?? []
    const cookies: CookieItem[] = []

    for (const row of rows) {
      const host = String(row[0] ?? '')
      if (!domainMatches(host, targetHost)) continue

      const name = String(row[1] ?? '')
      const value = String(row[2] ?? '')
      const cookiePath = String(row[3] ?? '/') || '/'
      const expiry = Number(row[4] ?? 0)
      const isSecure = Boolean(row[5])
      const isHttpOnly = Boolean(row[6])
      const sameSite = mapSameSite(row[7])

      if (!name) continue
      cookies.push({
        name,
        value,
        domain: host,
        path: cookiePath,
        expires: expiry > 0 ? expiry : undefined,
        httpOnly: isHttpOnly,
        secure: isSecure,
        sameSite
      })
    }

    return {
      ok: true,
      cookies,
      skippedEncryptedCount: 0,
      profilePath
    }
  } finally {
    db.close()
    await cleanup()
  }
}

async function detectChromiumProfiles(
  browser: BrowserId,
  browserName: string,
  userDataDir: string
): Promise<BrowserProfileInfo[]> {
  if (!(await pathExists(userDataDir))) return []

  const results: BrowserProfileInfo[] = []
  let entries: string[] = []
  try {
    entries = await fs.readdir(userDataDir)
  } catch {
    return []
  }

  for (const entry of entries) {
    if (entry !== 'Default' && !entry.startsWith('Profile ')) continue
    const profilePath = path.join(userDataDir, entry)
    const dbPath = await resolveChromiumCookieDb(profilePath)
    if (!dbPath) continue

    results.push({
      browser,
      browserName,
      profileName: entry,
      profilePath,
      userDataDir
    })
  }
  return results
}

async function detectFirefoxProfiles(): Promise<BrowserProfileInfo[]> {
  const appData = process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming')
  const profilesDir = path.join(appData, 'Mozilla', 'Firefox', 'Profiles')
  if (!(await pathExists(profilesDir))) return []

  const results: BrowserProfileInfo[] = []
  let entries: string[] = []
  try {
    entries = await fs.readdir(profilesDir)
  } catch {
    return []
  }

  for (const entry of entries) {
    const profilePath = path.join(profilesDir, entry)
    if (await pathExists(path.join(profilePath, 'cookies.sqlite'))) {
      results.push({
        browser: 'firefox',
        browserName: 'Firefox',
        profileName: entry,
        profilePath,
        userDataDir: profilesDir
      })
    }
  }
  return results
}

function buildCookieUrl(cookie: CookieItem, fallbackUrl: string): string {
  const parsedFallback = (() => {
    try {
      return new URL(fallbackUrl)
    } catch {
      return new URL('https://example.com')
    }
  })()

  const cleanDomain = (cookie.domain || parsedFallback.hostname).replace(/^\.+/, '')
  const protocol = cookie.secure || cookie.name.startsWith('__Host-') || cookie.name.startsWith('__Secure-')
    ? 'https:'
    : parsedFallback.protocol
  const cookiePath = cookie.path?.startsWith('/') ? cookie.path : '/'
  return `${protocol}//${cleanDomain}${cookiePath}`
}

function fromElectronCookie(c: Cookie): CookieItem {
  return {
    name: c.name,
    value: c.value,
    domain: c.domain ?? '',
    path: c.path ?? '/',
    expires: c.expirationDate,
    httpOnly: Boolean(c.httpOnly),
    secure: Boolean(c.secure),
    sameSite: c.sameSite
  }
}

export class CookieSyncService {
  async detectBrowsers(): Promise<BrowserProfileInfo[]> {
    if (process.platform !== 'win32') return []

    const localAppData = process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local')
    const [chrome, edge, brave, firefox] = await Promise.all([
      detectChromiumProfiles('chrome', 'Google Chrome', path.join(localAppData, 'Google', 'Chrome', 'User Data')),
      detectChromiumProfiles('edge', 'Microsoft Edge', path.join(localAppData, 'Microsoft', 'Edge', 'User Data')),
      detectChromiumProfiles('brave', 'Brave', path.join(localAppData, 'BraveSoftware', 'Brave-Browser', 'User Data')),
      detectFirefoxProfiles()
    ])

    return [...edge, ...chrome, ...brave, ...firefox]
  }

  async selectProfileDir(window?: BrowserWindow): Promise<string | null> {
    const options: Electron.OpenDialogOptions = {
      title: '选择浏览器配置目录 (Profile / User Data)',
      properties: ['openDirectory']
    }
    const result = window
      ? await dialog.showOpenDialog(window, options)
      : await dialog.showOpenDialog(options)
    if (result.canceled || !result.filePaths[0]) return null
    return result.filePaths[0]
  }

  async readBrowserCookies(request: CookieReadRequest): Promise<CookieReadResult> {
    const targetHost = normalizeHost(request.urlOrDomain)
    if (!targetHost) {
      return { ok: false, cookies: [], skippedEncryptedCount: 0, error: '请输入有效的网站域名或 URL' }
    }

    const profilePath = request.profilePath?.trim()
    if (!profilePath) {
      return { ok: false, cookies: [], skippedEncryptedCount: 0, error: '请先选择或指定浏览器配置目录' }
    }

    if (request.browser === 'firefox' || (await pathExists(path.join(profilePath, 'cookies.sqlite')))) {
      return readFirefoxCookies(profilePath, targetHost)
    }

    // If user selected a Chromium "User Data" folder instead of "Default", auto-fallback to Default
    let resolvedProfile = profilePath
    if (!(await resolveChromiumCookieDb(resolvedProfile)) && (await pathExists(path.join(profilePath, 'Default')))) {
      resolvedProfile = path.join(profilePath, 'Default')
    }

    return readChromiumCookies(resolvedProfile, request.userDataDir, targetHost)
  }

  parseCookieText(text: string, urlOrDomain: string): CookieReadResult {
    const trimmed = text.trim()
    const targetHost = normalizeHost(urlOrDomain)
    if (!trimmed) {
      return { ok: false, cookies: [], skippedEncryptedCount: 0, error: '请粘贴 Cookie 内容' }
    }

    // 1. Try JSON array (Cookie-Editor / EditThisCookie)
    if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
      try {
        const parsed = JSON.parse(trimmed) as unknown
        const arr = Array.isArray(parsed) ? parsed : [parsed]
        const cookies: CookieItem[] = []
        for (const item of arr) {
          if (!item || typeof item !== 'object') continue
          const record = item as Record<string, unknown>
          const name = String(record.name ?? '').trim()
          const value = String(record.value ?? '')
          const domain = String(record.domain ?? targetHost).trim()
          if (!name) continue
          if (targetHost && domain && !domainMatches(domain, targetHost)) continue

          const expRaw = Number(record.expirationDate ?? record.expires ?? 0)
          cookies.push({
            name,
            value,
            domain: domain || targetHost,
            path: String(record.path ?? '/') || '/',
            expires: Number.isFinite(expRaw) && expRaw > 0 ? Math.floor(expRaw) : undefined,
            httpOnly: Boolean(record.httpOnly),
            secure: Boolean(record.secure),
            sameSite: mapSameSite(record.sameSite)
          })
        }
        return { ok: true, cookies, skippedEncryptedCount: 0 }
      } catch {
        return { ok: false, cookies: [], skippedEncryptedCount: 0, error: 'JSON 格式解析失败，请检查内容是否完整' }
      }
    }

    // 2. Try Netscape cookies.txt
    const lines = trimmed.split(/\r?\n/).filter((line) => line.trim() && !line.trim().startsWith('#'))
    if (lines.some((line) => line.split('\t').length >= 7)) {
      const cookies: CookieItem[] = []
      for (const line of lines) {
        const cols = line.split('\t')
        if (cols.length < 7) continue
        const [domain, , cookiePath, secureStr, expStr, name, ...rest] = cols
        const value = rest.join('\t')
        if (!name) continue
        if (targetHost && domain && !domainMatches(domain, targetHost)) continue
        const exp = Number(expStr)
        cookies.push({
          name: name.trim(),
          value,
          domain: domain.trim(),
          path: cookiePath.trim() || '/',
          expires: Number.isFinite(exp) && exp > 0 ? Math.floor(exp) : undefined,
          httpOnly: false,
          secure: secureStr.trim().toUpperCase() === 'TRUE',
          sameSite: 'unspecified'
        })
      }
      return { ok: true, cookies, skippedEncryptedCount: 0 }
    }

    // 3. Fallback: HTTP Cookie header string (k1=v1; k2=v2)
    if (!targetHost) {
      return { ok: false, cookies: [], skippedEncryptedCount: 0, error: '使用请求头格式导入时，请先填写目标网站域名或 URL' }
    }
    const headerCookies: CookieItem[] = []
    for (const pair of trimmed.replace(/^cookie:\s*/i, '').split(';')) {
      const eqIdx = pair.indexOf('=')
      if (eqIdx <= 0) continue
      const name = pair.slice(0, eqIdx).trim()
      const value = pair.slice(eqIdx + 1).trim()
      if (!name) continue
      headerCookies.push({
        name,
        value,
        domain: targetHost,
        path: '/',
        httpOnly: false,
        secure: true,
        sameSite: 'unspecified'
      })
    }

    if (!headerCookies.length) {
      return { ok: false, cookies: [], skippedEncryptedCount: 0, error: '未能识别 Cookie 格式，请提供 JSON、cookies.txt 或 k=v; 格式' }
    }
    return { ok: true, cookies: headerCookies, skippedEncryptedCount: 0 }
  }

  async injectCookies(request: CookieInjectRequest): Promise<CookieInjectResult> {
    const partitions = request.partitions?.length ? request.partitions : DEFAULT_PARTITIONS
    const errors: string[] = []
    let injectedCount = 0
    let failedCount = 0

    if (request.clearExisting) {
      await this.clearSiteCookies(request.url, partitions)
    }

    for (const partition of partitions) {
      const ses = session.fromPartition(partition)
      for (const cookie of request.cookies) {
        try {
          const url = buildCookieUrl(cookie, request.url)
          const isHostPrefix = cookie.name.startsWith('__Host-')
          const isSecurePrefix = cookie.name.startsWith('__Secure-')
          const secure = isHostPrefix || isSecurePrefix || cookie.sameSite === 'no_restriction'
            ? true
            : Boolean(cookie.secure)

          const details: CookiesSetDetails = {
            url,
            name: cookie.name,
            value: cookie.value,
            path: isHostPrefix ? '/' : (cookie.path || '/'),
            secure,
            httpOnly: Boolean(cookie.httpOnly),
            sameSite: cookie.sameSite ?? 'unspecified'
          }
          if (!isHostPrefix && cookie.domain) {
            details.domain = cookie.domain
          }
          if (cookie.expires && cookie.expires > Math.floor(Date.now() / 1000)) {
            details.expirationDate = cookie.expires
          }

          await ses.cookies.set(details)
          injectedCount++
        } catch (err) {
          failedCount++
          errors.push(`[${partition}] ${cookie.name}: ${err instanceof Error ? err.message : String(err)}`)
        }
      }
      await ses.cookies.flushStore().catch(() => undefined)
    }

    return {
      ok: failedCount === 0,
      injectedCount,
      failedCount,
      errors: errors.slice(0, 10)
    }
  }

  async listInjectedCookies(url: string, partition: TargetPartition = 'moyu-sites'): Promise<CookieItem[]> {
    const host = normalizeHost(url)
    if (!host) return []
    const ses = session.fromPartition(partition)
    const all = await ses.cookies.get({})
    return all.filter((c) => domainMatches(c.domain ?? '', host)).map(fromElectronCookie)
  }

  async clearSiteCookies(url: string, partitions: TargetPartition[] = DEFAULT_PARTITIONS): Promise<void> {
    const host = normalizeHost(url)
    if (!host) return

    for (const partition of partitions) {
      const ses = session.fromPartition(partition)
      const all = await ses.cookies.get({})
      for (const c of all) {
        if (!domainMatches(c.domain ?? '', host)) continue
        const cookieUrl = buildCookieUrl(fromElectronCookie(c), url)
        await ses.cookies.remove(cookieUrl, c.name).catch(() => undefined)
      }
      await ses.cookies.flushStore().catch(() => undefined)
    }
  }
}

export const cookieSyncService = new CookieSyncService()

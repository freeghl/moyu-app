import { BrowserWindow, ipcMain } from 'electron'
import type { CookieInjectRequest, CookieReadRequest } from '@shared/cookieSync'
import { cookieSyncService } from '../services/cookieSyncService'
import { siteStore } from '../services/siteStore'
import { isTrustedSender } from './guard'

export function registerCookieSyncIpc(): void {
  ipcMain.handle('cookie-sync:list-sites', (event) => {
    if (!isTrustedSender(event)) return []
    return siteStore.list()
  })

  ipcMain.handle('cookie-sync:detect-browsers', async (event) => {
    if (!isTrustedSender(event)) return []
    return cookieSyncService.detectBrowsers()
  })

  ipcMain.handle('cookie-sync:select-profile-dir', async (event) => {
    if (!isTrustedSender(event)) return null
    const win = BrowserWindow.fromWebContents(event.sender) ?? undefined
    return cookieSyncService.selectProfileDir(win)
  })

  ipcMain.handle('cookie-sync:read-browser-cookies', async (event, request: CookieReadRequest) => {
    if (!isTrustedSender(event)) {
      return { ok: false, cookies: [], skippedEncryptedCount: 0, error: '未授权的调用来源' }
    }
    return cookieSyncService.readBrowserCookies(request)
  })

  ipcMain.handle('cookie-sync:parse-cookie-text', async (event, text: string, urlOrDomain: string) => {
    if (!isTrustedSender(event)) {
      return { ok: false, cookies: [], skippedEncryptedCount: 0, error: '未授权的调用来源' }
    }
    return cookieSyncService.parseCookieText(text, urlOrDomain)
  })

  ipcMain.handle('cookie-sync:inject-cookies', async (event, request: CookieInjectRequest) => {
    if (!isTrustedSender(event)) {
      return { ok: false, injectedCount: 0, failedCount: 0, errors: ['未授权的调用来源'] }
    }
    return cookieSyncService.injectCookies(request)
  })

  ipcMain.handle('cookie-sync:list-injected-cookies', async (event, url: string) => {
    if (!isTrustedSender(event)) return []
    return cookieSyncService.listInjectedCookies(url)
  })

  ipcMain.handle('cookie-sync:clear-site-cookies', async (event, url: string) => {
    if (!isTrustedSender(event)) return
    await cookieSyncService.clearSiteCookies(url)
  })
}

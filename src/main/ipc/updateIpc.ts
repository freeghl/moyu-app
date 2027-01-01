import { ipcMain } from 'electron'
import { updateService } from '../services/updateService'
import { isTrustedSender } from './guard'

export function registerUpdateIpc(): void {
  ipcMain.handle('update:get-state', () => updateService.getState())

  ipcMain.handle('update:check', async (event) => {
    if (!isTrustedSender(event)) return updateService.getState()
    return updateService.check()
  })

  ipcMain.handle('update:download', async (event) => {
    if (!isTrustedSender(event)) return updateService.getState()
    return updateService.download()
  })

  ipcMain.handle('update:install', (event) => {
    if (!isTrustedSender(event)) return { ok: false, error: '来源不可信' }
    return updateService.install()
  })

  ipcMain.handle('update:open-download', async (event) => {
    if (!isTrustedSender(event)) return false
    return updateService.openDownload()
  })

  ipcMain.handle('update:get-releases', async (event, force?: boolean) => {
    if (!isTrustedSender(event)) {
      return { entries: [], source: 'bundled', fetchedAt: null, error: '来源不可信' }
    }
    return updateService.getReleases(Boolean(force))
  })

  ipcMain.handle('update:open-release-url', async (event, url: string) => {
    if (!isTrustedSender(event) || typeof url !== 'string') return false
    return updateService.openReleaseUrl(url)
  })
}

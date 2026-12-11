import { ipcMain } from 'electron'
import type { CleanerCleanRequest, CleanerScanOptions } from '../../shared/cleaner'
import { cleanerService } from '../services/cleanerService'

export function registerCleanerIpc(): void {
  ipcMain.handle('cleaner:scan', (_event, options?: CleanerScanOptions) =>
    cleanerService.scan(options)
  )
  ipcMain.handle('cleaner:abort-scan', () => {
    cleanerService.abortScan()
  })
  ipcMain.handle('cleaner:clean', (_event, request: CleanerCleanRequest) =>
    cleanerService.clean(request)
  )
  ipcMain.handle('cleaner:select-dir', () => cleanerService.selectDir())
  ipcMain.handle('cleaner:open-path', (_event, targetPath: string) =>
    cleanerService.openPath(targetPath)
  )
}

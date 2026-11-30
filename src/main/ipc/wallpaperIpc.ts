import { ipcMain } from 'electron'
import { join } from 'path'
import type { WallpaperPlaybackConfig } from '@shared/wallpaper'
import { wallpaperManager } from '../services/wallpaper/wallpaperManager'

export function registerWallpaperIpc(): void {
  ipcMain.handle('wallpaper:get-state', () => wallpaperManager.getState())
  ipcMain.handle('wallpaper:scan', (_, customWorkshopPath?: string) =>
    wallpaperManager.scan(customWorkshopPath)
  )
  ipcMain.handle('wallpaper:select-workshop-dir', () => wallpaperManager.selectWorkshopDir())
  ipcMain.handle('wallpaper:set-active', (_, id: string | null) => wallpaperManager.setActive(id))
  ipcMain.handle('wallpaper:toggle-favorite', (_, id: string) =>
    wallpaperManager.toggleFavorite(id)
  )
  ipcMain.handle('wallpaper:update-playback', (_, patch: Partial<WallpaperPlaybackConfig>) =>
    wallpaperManager.updatePlayback(patch)
  )
  ipcMain.handle(
    'wallpaper:set-user-property',
    (_, wallpaperId: string, key: string, value: unknown) =>
      wallpaperManager.setUserProperty(wallpaperId, key, value)
  )
  ipcMain.handle('wallpaper:launch-scene', (_, id: string) => wallpaperManager.launchScene(id))
  ipcMain.handle('wallpaper:stop-scene', () => wallpaperManager.stopScene())
  ipcMain.handle('wallpaper:get-web-preload-path', () =>
    join(__dirname, '../preload/wallpaperWeb.js')
  )
}

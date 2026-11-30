import { execFile } from 'child_process'
import { dialog, type BrowserWindow } from 'electron'
import { join } from 'path'
import { promisify } from 'util'
import type {
  SceneLaunchResult,
  WallpaperPlaybackConfig,
  WallpaperState
} from '@shared/wallpaper'
import { discoverWallpaperEnvironment } from './steamDiscovery'
import { scanWorkshopDirectory } from './wallpaperParser'
import { wallpaperStore } from './wallpaperStore'

const execFileAsync = promisify(execFile)

class WallpaperManager {
  private mainWindow: BrowserWindow | null = null
  private sceneRunning = false

  async init(): Promise<WallpaperState> {
    const state = await wallpaperStore.load()
    if (state.lastScannedAt === null) {
      return this.scan()
    }
    return state
  }

  attachWindow(window: BrowserWindow): void {
    this.mainWindow = window

    const sendPaused = (paused: boolean): void => {
      const state = wallpaperStore.getState()
      if (!state.playback.pauseOnMinimize || state.playback.paused) return
      if (!window.isDestroyed()) {
        window.webContents.send('wallpaper:playback-command', { paused })
      }
    }

    window.on('minimize', () => sendPaused(true))
    window.on('hide', () => sendPaused(true))
    window.on('restore', () => sendPaused(false))
    window.on('show', () => sendPaused(false))
  }

  getState(): WallpaperState {
    return wallpaperStore.getState()
  }

  async scan(customWorkshopPath?: string): Promise<WallpaperState> {
    const current = await wallpaperStore.load()
    const targetManualPath =
      customWorkshopPath ??
      (current.discovery.source === 'manual' ? current.discovery.workshopPath : null)

    const discovery = await discoverWallpaperEnvironment(targetManualPath)
    const items = discovery.workshopPath
      ? await scanWorkshopDirectory(discovery.workshopPath)
      : []

    const next = await wallpaperStore.update((draft) => {
      draft.discovery = discovery
      draft.items = items
      draft.lastScannedAt = Date.now()
      if (draft.activeId && !items.some((item) => item.id === draft.activeId)) {
        draft.activeId = null
      }
    })

    this.broadcastState(next)
    return next
  }

  async selectWorkshopDir(): Promise<WallpaperState | null> {
    const parent = this.mainWindow && !this.mainWindow.isDestroyed() ? this.mainWindow : undefined
    const options = {
      title: '选择 Wallpaper Engine 创意工坊目录（431960）',
      properties: ['openDirectory'] as Array<'openDirectory'>
    }
    const result = parent
      ? await dialog.showOpenDialog(parent, options)
      : await dialog.showOpenDialog(options)

    const selected = result.filePaths[0]
    if (result.canceled || !selected) return null
    return this.scan(selected)
  }

  async setActive(id: string | null): Promise<WallpaperState> {
    await wallpaperStore.load()

    if (id !== null) {
      const target = wallpaperStore.findItem(id)
      if (!target) {
        throw new Error('未找到对应的创意工坊壁纸。')
      }
      if (!target.supported) {
        throw new Error(target.unsupportedReason ?? '当前不支持该壁纸类型。')
      }
    }

    if (this.sceneRunning) {
      await this.stopScene()
    }

    const next = await wallpaperStore.update((draft) => {
      draft.activeId = id
      draft.playback.paused = false
    })

    this.broadcastState(next)
    return next
  }

  async toggleFavorite(id: string): Promise<WallpaperState> {
    const next = await wallpaperStore.update((draft) => {
      const idx = draft.favorites.indexOf(id)
      if (idx >= 0) {
        draft.favorites.splice(idx, 1)
      } else {
        draft.favorites.push(id)
      }
    })
    this.broadcastState(next)
    return next
  }

  async updatePlayback(patch: Partial<WallpaperPlaybackConfig>): Promise<WallpaperState> {
    const next = await wallpaperStore.update((draft) => {
      if (typeof patch.muted === 'boolean') draft.playback.muted = patch.muted
      if (typeof patch.paused === 'boolean') draft.playback.paused = patch.paused
      if (typeof patch.pauseOnMinimize === 'boolean') {
        draft.playback.pauseOnMinimize = patch.pauseOnMinimize
      }
      if (typeof patch.volume === 'number' && Number.isFinite(patch.volume)) {
        draft.playback.volume = Math.max(0, Math.min(100, Math.round(patch.volume)))
      }
      if (patch.fit === 'cover' || patch.fit === 'contain' || patch.fit === 'fill') {
        draft.playback.fit = patch.fit
      }
      if (typeof patch.cropX === 'number' && Number.isFinite(patch.cropX)) {
        draft.playback.cropX = Math.max(0, Math.min(100, Math.round(patch.cropX)))
      }
      if (typeof patch.cropY === 'number' && Number.isFinite(patch.cropY)) {
        draft.playback.cropY = Math.max(0, Math.min(100, Math.round(patch.cropY)))
      }
      if (typeof patch.cropZoom === 'number' && Number.isFinite(patch.cropZoom)) {
        draft.playback.cropZoom = Math.max(100, Math.min(250, Math.round(patch.cropZoom)))
      }
      if (typeof patch.opacity === 'number' && Number.isFinite(patch.opacity)) {
        draft.playback.opacity = Math.max(0, Math.min(100, Math.round(patch.opacity)))
      }
      if (typeof patch.blur === 'number' && Number.isFinite(patch.blur)) {
        draft.playback.blur = Math.max(0, Math.min(40, Math.round(patch.blur)))
      }
    })
    this.broadcastState(next)
    return next
  }

  async setUserProperty(
    wallpaperId: string,
    key: string,
    value: unknown
  ): Promise<WallpaperState> {
    const next = await wallpaperStore.update((draft) => {
      if (!draft.userProperties[wallpaperId]) {
        draft.userProperties[wallpaperId] = {}
      }
      draft.userProperties[wallpaperId][key] = value
    })
    this.broadcastState(next)
    return next
  }

  async launchScene(id: string): Promise<SceneLaunchResult> {
    const state = await wallpaperStore.load()
    const item = wallpaperStore.findItem(id)
    if (!item || item.type !== 'scene') {
      return { ok: false, mode: 'preview', error: '不是有效的 Scene 场景壁纸' }
    }

    const exe = state.discovery.wallpaperEngineExe
    if (!exe) {
      return {
        ok: true,
        mode: 'preview',
        error: '未检测到本机 Wallpaper Engine，已降级为静态预览背景'
      }
    }

    try {
      const projectJson = join(item.dirPath, 'project.json')
      await execFileAsync(exe, ['-control', 'openWallpaper', '-file', projectJson], {
        windowsHide: true,
        timeout: 5000
      })
      this.sceneRunning = true
      return { ok: true, mode: 'we' }
    } catch {
      return {
        ok: true,
        mode: 'preview',
        error: '调用本机 Wallpaper Engine 失败，已降级为静态预览背景'
      }
    }
  }

  async stopScene(): Promise<void> {
    if (!this.sceneRunning) return
    this.sceneRunning = false
    const exe = wallpaperStore.getState().discovery.wallpaperEngineExe
    if (!exe) return

    try {
      await execFileAsync(exe, ['-control', 'stop'], {
        windowsHide: true,
        timeout: 3000
      })
    } catch {
      // 忽略停止时的非致命错误
    }
  }

  dispose(): void {
    void this.stopScene()
  }

  private broadcastState(state: WallpaperState): void {
    if (this.mainWindow && !this.mainWindow.isDestroyed()) {
      this.mainWindow.webContents.send('wallpaper:state-changed', state)
    }
  }
}

export const wallpaperManager = new WallpaperManager()

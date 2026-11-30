import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import type {
  BackgroundSourceMode,
  WallpaperItem,
  WallpaperPlaybackConfig,
  WallpaperState
} from '@shared/wallpaper'

const SOURCE_STORAGE_KEY = 'moyu.background.source.v1'

const EMPTY_STATE: WallpaperState = {
  discovery: {
    steamPath: null,
    libraryPaths: [],
    workshopPath: null,
    wallpaperEngineExe: null,
    source: 'none'
  },
  items: [],
  favorites: [],
  activeId: null,
  userProperties: {},
  playback: {
    muted: true,
    volume: 30,
    paused: false,
    fit: 'cover',
    pauseOnMinimize: true,
    cropX: 50,
    cropY: 50,
    cropZoom: 100,
    opacity: 85,
    blur: 0
  },
  lastScannedAt: null
}

function loadSavedSourceMode(): BackgroundSourceMode {
  try {
    const raw = localStorage.getItem(SOURCE_STORAGE_KEY)
    return raw === 'workshop' ? 'workshop' : 'image'
  } catch {
    return 'image'
  }
}

export const useWallpaperStore = defineStore('wallpaper', () => {
  const sourceMode = ref<BackgroundSourceMode>(loadSavedSourceMode())
  const state = ref<WallpaperState>(EMPTY_STATE)
  const isScanning = ref(false)
  const error = ref('')
  const sceneNotice = ref('')
  const minimizedPaused = ref(false)
  const webPreloadUrl = ref('')

  let initialized = false
  let unsubscribeState: (() => void) | null = null
  let unsubscribeCommand: (() => void) | null = null

  const activeItem = computed<WallpaperItem | null>(() => {
    if (!state.value.activeId) return null
    return state.value.items.find((item) => item.id === state.value.activeId) ?? null
  })

  const effectivePaused = computed(
    () => state.value.playback.paused || minimizedPaused.value
  )

  const hasWorkshopBackground = computed(
    () => sourceMode.value === 'workshop' && Boolean(activeItem.value)
  )

  const activeUserProperties = computed<Record<string, { value: unknown }>>(() => {
    const item = activeItem.value
    if (!item) return {}
    const saved = state.value.userProperties[item.id] ?? {}
    const merged: Record<string, { value: unknown }> = {}
    for (const [key, prop] of Object.entries(item.properties)) {
      merged[key] = { value: key in saved ? saved[key] : prop.value }
    }
    return merged
  })

  function setSourceMode(mode: BackgroundSourceMode): void {
    sourceMode.value = mode
    try {
      localStorage.setItem(SOURCE_STORAGE_KEY, mode)
    } catch {
      // ignore storage failure
    }
    if (mode !== 'workshop') {
      void window.api?.wallpaper?.stopScene().catch(() => undefined)
      sceneNotice.value = ''
    }
  }

  async function init(): Promise<void> {
    if (initialized) return
    initialized = true

    const api = window.api?.wallpaper
    if (!api) {
      error.value = '壁纸底层接口未就绪，请重启应用或重新运行 npm run dev 以加载最新主进程代码。'
      return
    }

    try {
      state.value = await api.getState()
      const preloadPath = await api.getWebPreloadPath()
      if (preloadPath) {
        const normalized = preloadPath.replace(/\\/g, '/')
        webPreloadUrl.value = normalized.startsWith('/') ? `file://${normalized}` : `file:///${normalized}`
      }
    } catch {
      // ignore initial load error
    }

    unsubscribeState = api.onStateChanged((next) => {
      const prevPlayback = state.value.playback
      state.value = {
        ...next,
        playback: {
          ...prevPlayback,
          ...next.playback
        }
      }
    })
    unsubscribeCommand = api.onPlaybackCommand((cmd) => {
      minimizedPaused.value = cmd.paused
    })
  }

  async function scan(): Promise<void> {
    const api = window.api?.wallpaper
    if (!api) {
      error.value = '壁纸底层接口未就绪，请重启应用或重新运行 npm run dev 以加载最新主进程代码。'
      return
    }
    if (isScanning.value) return
    error.value = ''
    isScanning.value = true
    try {
      state.value = await api.scan()
    } catch (err) {
      error.value = err instanceof Error ? err.message : '扫描创意工坊目录失败'
    } finally {
      isScanning.value = false
    }
  }

  async function selectWorkshopDir(): Promise<void> {
    const api = window.api?.wallpaper
    if (!api) {
      error.value = '壁纸底层接口未就绪，请重启应用或重新运行 npm run dev 以加载最新主进程代码。'
      return
    }
    if (isScanning.value) return
    error.value = ''
    isScanning.value = true
    try {
      const next = await api.selectWorkshopDir()
      if (next) state.value = next
    } catch (err) {
      error.value = err instanceof Error ? err.message : '选择目录失败'
    } finally {
      isScanning.value = false
    }
  }

  async function applyWallpaper(id: string): Promise<void> {
    const api = window.api?.wallpaper
    if (!api) {
      error.value = '壁纸底层接口未就绪，请重启应用或重新运行 npm run dev 以加载最新主进程代码。'
      return
    }
    error.value = ''
    sceneNotice.value = ''
    try {
      state.value = await api.setActive(id)
      setSourceMode('workshop')
      const item = state.value.items.find((entry) => entry.id === id)
      if (item?.type === 'scene') {
        const res = await api.launchScene(id)
        if (res.error) sceneNotice.value = res.error
      }
    } catch (err) {
      error.value = err instanceof Error ? err.message : '应用壁纸失败'
    }
  }

  async function clearWallpaper(): Promise<void> {
    const api = window.api?.wallpaper
    if (!api) {
      error.value = '壁纸底层接口未就绪，请重启应用或重新运行 npm run dev 以加载最新主进程代码。'
      return
    }
    error.value = ''
    sceneNotice.value = ''
    try {
      state.value = await api.setActive(null)
    } catch (err) {
      error.value = err instanceof Error ? err.message : '取消壁纸失败'
    }
  }

  async function toggleFavorite(id: string): Promise<void> {
    const api = window.api?.wallpaper
    if (!api) {
      error.value = '壁纸底层接口未就绪，请重启应用或重新运行 npm run dev 以加载最新主进程代码。'
      return
    }
    try {
      state.value = await api.toggleFavorite(id)
    } catch {
      // ignore
    }
  }

  async function updatePlayback(patch: Partial<WallpaperPlaybackConfig>): Promise<void> {
    state.value = {
      ...state.value,
      playback: { ...state.value.playback, ...patch }
    }
    const api = window.api?.wallpaper
    if (!api) {
      error.value = '壁纸底层接口未就绪，请重启应用或重新运行 npm run dev 以加载最新主进程代码。'
      return
    }
    try {
      const next = await api.updatePlayback(patch)
      state.value = {
        ...next,
        playback: {
          ...state.value.playback,
          ...next.playback,
          ...patch
        }
      }
    } catch {
      // ignore
    }
  }

  async function setUserProperty(wallpaperId: string, key: string, value: unknown): Promise<void> {
    const api = window.api?.wallpaper
    if (!api) {
      error.value = '壁纸底层接口未就绪，请重启应用或重新运行 npm run dev 以加载最新主进程代码。'
      return
    }
    try {
      state.value = await api.setUserProperty(wallpaperId, key, value)
    } catch {
      // ignore
    }
  }

  function dispose(): void {
    unsubscribeState?.()
    unsubscribeCommand?.()
    unsubscribeState = null
    unsubscribeCommand = null
  }

  return {
    sourceMode,
    state,
    isScanning,
    error,
    sceneNotice,
    webPreloadUrl,
    activeItem,
    effectivePaused,
    hasWorkshopBackground,
    activeUserProperties,
    setSourceMode,
    init,
    scan,
    selectWorkshopDir,
    applyWallpaper,
    clearWallpaper,
    toggleFavorite,
    updatePlayback,
    setUserProperty,
    dispose
  }
})

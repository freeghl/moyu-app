import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import {
  createIdleUpdateState,
  type ReleaseNoteEntry,
  type ReleaseNotesSource,
  type UpdateInstallResult,
  type UpdateState
} from '@shared/update'
import { usePrefsStore } from './prefsStore'

export const useUpdateStore = defineStore('update', () => {
  const state = ref<UpdateState>(createIdleUpdateState())
  const ready = ref(false)
  const releases = ref<ReleaseNoteEntry[]>([])
  const releasesLoading = ref(false)
  const releasesLoaded = ref(false)
  const releasesSource = ref<ReleaseNotesSource>('bundled')
  const releasesFetchedAt = ref<number | null>(null)
  const releasesError = ref<string | null>(null)
  const changelogVisible = ref(false)
  const changelogFocusVersion = ref<string | null>(null)

  let unsubscribe: (() => void) | null = null

  const busy = computed(() =>
    ['checking', 'downloading', 'installing'].includes(state.value.phase)
  )

  const hasUpdate = computed(() =>
    ['available', 'downloading', 'downloaded'].includes(state.value.phase)
  )

  const disabled = computed(() => state.value.phase === 'disabled')

  const downloadPercent = computed(() => Math.min(100, Math.max(0, Math.round(state.value.progress))))

  async function init(): Promise<void> {
    if (ready.value) return
    const api = window.api?.update
    if (!api) {
      ready.value = true
      return
    }
    unsubscribe = api.onState((next) => {
      state.value = next
    })
    try {
      state.value = await api.getState()
    } catch {
      // 读取失败时保持默认状态，不阻塞界面
    }
    ready.value = true
  }

  async function check(): Promise<void> {
    const api = window.api?.update
    if (!api) return
    try {
      state.value = await api.check()
    } catch {
      // 状态由主进程推送兜底
    }
  }

  async function download(): Promise<void> {
    const api = window.api?.update
    if (!api) return
    try {
      state.value = await api.download()
    } catch {
      // 同上
    }
  }

  /** 安装前先把未落盘的偏好写完，避免升级后丢掉当前会话 */
  async function install(): Promise<UpdateInstallResult> {
    const api = window.api?.update
    if (!api) return { ok: false, error: '更新服务未就绪' }

    const prefs = usePrefsStore()
    try {
      await prefs.flush()
    } catch {
      // 收尾失败不阻塞安装
    }

    try {
      const result = await api.install()
      if (!result.ok) state.value = await api.getState()
      return result
    } catch {
      // 进程在安装过程中退出会导致 IPC 提前断开，按成功处理
      return { ok: true }
    }
  }

  async function openDownload(): Promise<boolean> {
    const api = window.api?.update
    if (!api) return false
    try {
      return await api.openDownload()
    } catch {
      return false
    }
  }

  async function loadReleases(force = false): Promise<void> {
    const api = window.api?.update
    if (!api) return
    if (releasesLoading.value) return
    if (!force && releasesLoaded.value && releases.value.length > 0) return

    releasesLoading.value = true
    try {
      const result = await api.getReleases(force)
      releases.value = result.entries
      releasesSource.value = result.source
      releasesFetchedAt.value = result.fetchedAt
      releasesError.value = result.error
      releasesLoaded.value = true
    } catch {
      releasesError.value = '加载更新日志失败，请稍后重试'
    } finally {
      releasesLoading.value = false
    }
  }

  function openChangelog(focusVersion?: string): void {
    changelogFocusVersion.value = focusVersion ?? null
    changelogVisible.value = true
    void loadReleases(false)
  }

  function closeChangelog(): void {
    changelogVisible.value = false
  }

  async function openReleaseUrl(url: string): Promise<boolean> {
    const api = window.api?.update
    if (!api || !url) return false
    try {
      return await api.openReleaseUrl(url)
    } catch {
      return false
    }
  }

  function dispose(): void {
    unsubscribe?.()
    unsubscribe = null
  }

  return {
    state,
    ready,
    busy,
    hasUpdate,
    disabled,
    downloadPercent,
    releases,
    releasesLoading,
    releasesLoaded,
    releasesSource,
    releasesFetchedAt,
    releasesError,
    changelogVisible,
    changelogFocusVersion,
    init,
    check,
    download,
    install,
    openDownload,
    loadReleases,
    openChangelog,
    closeChangelog,
    openReleaseUrl,
    dispose
  }
})

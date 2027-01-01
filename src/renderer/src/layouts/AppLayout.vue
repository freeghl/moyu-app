<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, watch } from 'vue'
import TitleBar from '../components/TitleBar.vue'
import Sidebar from '../components/Sidebar.vue'
import TabBar from '../components/TabBar.vue'
import WorkArea from '../components/WorkArea.vue'
import StatusBar from '../components/StatusBar.vue'
import SearchPalette from '../components/SearchPalette.vue'
import ReleaseNotesModal from '../components/ReleaseNotesModal.vue'
import WallpaperBackdrop from '../components/WallpaperBackdrop.vue'
import { useSettingsStore, useTabStore, useWallpaperStore } from '../stores'

const tabStore = useTabStore()
const settingsStore = useSettingsStore()
const wallpaperStore = useWallpaperStore()

const hasActiveBackground = computed(
  () =>
    wallpaperStore.hasWorkshopBackground ||
    (wallpaperStore.sourceMode === 'image' && settingsStore.hasBackground)
)

watch(
  hasActiveBackground,
  (hasBg) => {
    if (hasBg) {
      document.documentElement.setAttribute('data-has-background', 'true')
    } else {
      document.documentElement.removeAttribute('data-has-background')
    }
  },
  { immediate: true }
)

function isPaletteOpen(): boolean {
  return Boolean(document.querySelector('[data-search-palette]'))
}

function handleKeydown(event: KeyboardEvent): void {
  if (!(event.ctrlKey || event.metaKey) || event.altKey) return
  const key = event.key.toLowerCase()

  if (key === 'w' && !event.shiftKey) {
    if (!tabStore.activeTabId) return
    event.preventDefault()
    tabStore.closeTab(tabStore.activeTabId)
    return
  }

  if (key === 't' && event.shiftKey) {
    event.preventDefault()
    tabStore.reopenClosed()
    return
  }

  if (key === 'tab' && !isPaletteOpen()) {
    const tabs = tabStore.tabs
    if (tabs.length < 2) return
    event.preventDefault()
    const index = tabs.findIndex((tab) => tab.id === tabStore.activeTabId)
    const step = event.shiftKey ? -1 : 1
    const next = tabs[(index + step + tabs.length) % tabs.length]
    tabStore.switchTab(next.id)
  }
}

onMounted(() => {
  window.addEventListener('keydown', handleKeydown)
  void settingsStore.init()
  void wallpaperStore.init()
})
onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleKeydown)
  wallpaperStore.dispose()
  document.documentElement.removeAttribute('data-has-background')
})
</script>

<template>
  <div
    class="relative h-screen w-screen overflow-hidden select-none"
    style="background: var(--app-backdrop)"
  >
    <WallpaperBackdrop />

    <div class="relative z-10 flex h-full flex-col">
      <TitleBar />

      <div class="flex flex-1 min-h-0">
        <Sidebar />

        <div class="flex flex-col flex-1 min-w-0">
          <TabBar />
          <WorkArea />
        </div>
      </div>

      <StatusBar />
      <SearchPalette />
      <ReleaseNotesModal />
    </div>
  </div>
</template>

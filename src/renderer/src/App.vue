<script setup lang="ts">
import { onMounted, ref } from 'vue'
import AppLayout from './layouts/AppLayout.vue'
import IdeaQuickView from './views/IdeaQuickView.vue'
import { useAiStore, useMoyuStore, useNavStore, usePrefsStore, useTabStore, useUpdateStore } from './stores'

const isIdeaQuick = window.location.hash === '#idea-quick'

const prefsStore = usePrefsStore()
const aiStore = useAiStore()
const updateStore = useUpdateStore()
const tabStore = useTabStore()
const navStore = useNavStore()
const moyuStore = useMoyuStore()
const ready = ref(false)

function openMoyuBrowser(): void {
  navStore.exitSettings()
  tabStore.openTool('moyu-resources')
}

onMounted(async () => {
  if (isIdeaQuick) return
  await Promise.all([prefsStore.init(), aiStore.init(), updateStore.init()])
  tabStore.restore()
  ready.value = true

  window.api?.onToggleBoss(() => {
    openMoyuBrowser()
    moyuStore.toggleBossMode()
  })
  window.api?.onToggleSearch(() => {
    window.dispatchEvent(new CustomEvent('toggle-search'))
  })
  window.api?.idea.onOpenFullVault(() => {
    navStore.exitSettings()
    tabStore.openTool('idea-vault')
  })
})
</script>

<template>
  <IdeaQuickView v-if="isIdeaQuick" />
  <AppLayout v-else-if="ready" />
  <div v-else class="h-screen w-screen" style="background: var(--app-backdrop)"></div>
</template>

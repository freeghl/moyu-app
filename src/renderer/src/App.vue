<script setup lang="ts">
import { onMounted, ref } from 'vue'
import AppLayout from './layouts/AppLayout.vue'
import IdeaQuickView from './views/IdeaQuickView.vue'
import { useAiStore, useNavStore, usePrefsStore, useTabStore, useUpdateStore } from './stores'

const isIdeaQuick = window.location.hash === '#idea-quick'

const prefsStore = usePrefsStore()
const aiStore = useAiStore()
const updateStore = useUpdateStore()
const tabStore = useTabStore()
const navStore = useNavStore()
const ready = ref(false)

onMounted(async () => {
  if (isIdeaQuick) return
  await Promise.all([prefsStore.init(), aiStore.init(), updateStore.init()])
  tabStore.restore()
  ready.value = true

  const currentVersion = updateStore.state.currentVersion || (await window.api?.app.version()) || ''
  if (currentVersion) {
    const lastSeen = prefsStore.state.lastSeenVersion
    if (lastSeen && lastSeen !== currentVersion) {
      updateStore.openChangelog(currentVersion)
    }
    if (lastSeen !== currentVersion) {
      prefsStore.patch({ lastSeenVersion: currentVersion })
    }
  }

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

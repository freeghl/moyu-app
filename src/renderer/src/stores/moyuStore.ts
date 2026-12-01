import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useMoyuStore = defineStore('moyu', () => {
  const bossMode = ref(false)
  const pendingOpenSiteId = ref<string | null>(null)
  const cookieTargetUrl = ref('')

  function toggleBossMode(): void {
    bossMode.value = !bossMode.value
  }

  function requestOpenSite(siteId: string): void {
    pendingOpenSiteId.value = siteId
  }

  return {
    bossMode,
    pendingOpenSiteId,
    cookieTargetUrl,
    toggleBossMode,
    requestOpenSite
  }
})

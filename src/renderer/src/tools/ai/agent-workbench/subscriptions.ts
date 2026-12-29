import { computed, onMounted, onUnmounted, ref } from 'vue'
import type { Difficulty, SubscriptionItem } from '@shared/agent'

export function useSubscriptions() {
  const subscriptions = ref<SubscriptionItem[]>([
    { id: 'codex', name: 'Codex', loading: false },
    { id: 'agy', name: 'Antigravity', loading: false }
  ])
  const alerts = computed(() => subscriptions.value.flatMap(item =>
    (item.data?.windows ?? []).filter(w => w.remaining < 20 && (!w.resetsAt || w.resetsAt > now.value))
      .map(w => ({ ...w, name: item.name, id: item.id }))))
  const now = ref(Date.now())
  let last = 0
  let refreshing = false
  let initialTimer: number | undefined

  async function refresh() {
    const api = window.api?.agents
    if (!api || refreshing) return
    refreshing = true
    last = now.value = Date.now()
    try {
      for (const item of subscriptions.value) {
        if (item.loading) continue
        item.loading = true
        try {
          const data = item.id === 'codex'
            ? await api.catalog('codex').then(result => {
              item.catalog = result.models
              return result.subscription!
            })
            : await api.subscription(item.id)
          item.data = data
          item.updated = new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
        } catch {
          item.catalog = []
          item.data = { windows: [], error: '查询失败，请重试' }
        } finally {
          item.loading = false
        }
      }
    } finally {
      refreshing = false
    }
  }
  function tick() {
    if (document.hidden) return
    now.value = Date.now()
    if (now.value - last >= 300000 || subscriptions.value.some(s =>
      s.data?.windows.some(w => w.resetsAt && w.resetsAt > last && w.resetsAt <= now.value))) void refresh()
  }
  const timer = window.setInterval(tick, 15000)
  onMounted(() => {
    initialTimer = window.setTimeout(() => { void refresh() }, 800)
    document.addEventListener('visibilitychange', tick)
  })
  onUnmounted(() => {
    if (initialTimer !== undefined) window.clearTimeout(initialTimer)
    window.clearInterval(timer)
    document.removeEventListener('visibilitychange', tick)
  })
  return { subscriptions, alerts, refresh }
}

export function estimateDifficulty(goal: string, files: number): Difficulty {
  if (files > 5 || goal.length > 400 || /架构|重构|迁移|并发|跨模块|安全审计|性能优化|refactor|migration/i.test(goal)) return 'complex'
  if (files <= 1 && goal.length < 120 && /文案|注释|拼写|改名|翻译|格式化|typo|rename/i.test(goal)) return 'simple'
  return 'normal'
}

export function selectModel(models: string[], level: Difficulty) {
  const preferences = {
    simple: [/[-_]low$/i, /mini|nano|flash|spark/i],
    normal: [/[-_]medium$/i, /^gpt-[\d.]+(?:-codex)?$/i],
    complex: [/[-_]xhigh$/i, /[-_]high$/i, /(?:^|-)pro(?:-|$)|max/i, /^gpt-[\d.]+(?:-codex)?$/i]
  }
  for (const pattern of preferences[level]) {
    const model = models.find(id => pattern.test(id))
    if (model) return model
  }
  return undefined
}

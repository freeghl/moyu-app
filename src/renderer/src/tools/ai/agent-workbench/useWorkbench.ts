import { computed, inject, onMounted, onUnmounted, provide, ref, type InjectionKey } from 'vue'
import type { AgentCliStatus, AgentModel, AgentState, EngineOption } from '@shared/agent'
import { templates } from '@shared/agentEngines'
import { useAiStore } from '@/stores/aiStore'
import { useAi } from '@/utils/useAi'
import { since } from './usage'
import { useSubscriptions } from './subscriptions'

export function clone<T>(input: T): T {
  return JSON.parse(JSON.stringify(input))
}

export function useWorkbench(onInitialLoad?: () => void) {
  const api = window.api?.agents
  const ai = useAiStore()
  const { openConfig } = useAi()
  const { subscriptions, alerts, refresh: refreshSubscriptions } = useSubscriptions()
  const exhausted = computed(() => alerts.value.filter(w => !w.remaining).map(w => String(w.id)))

  const state = ref<AgentState>({ spaces: [], jobs: [], available: [], engines: [] })
  const error = ref('')
  const busy = ref(false)
  const ready = ref(false)
  const today = ref(since(1))

  const cliChecks = ref<Record<string, AgentCliStatus | undefined>>({})
  const catalogMap = ref<Record<string, AgentModel[]>>({})
  const catalogLoading = ref<Record<string, boolean>>({})
  const inFlight = new Map<string, Promise<AgentModel[]>>()

  const engines = computed<EngineOption[]>(() => [
    ...[...state.value.engines, ...templates].map(e => {
      const cli = e.kind === 'cli'
      const available = cli ? state.value.available.includes(e.id) : ai.enabledProfiles.some(p => p.id === e.profile)
      return { id: e.id, cli, available, name: e.name + ' · ' + e.kind.toUpperCase() + (available ? '' : '（不可用）') }
    }),
    ...ai.enabledProfiles.map(p => ({ id: 'api:' + p.id, name: p.name + ' · ' + p.model, available: true, cli: false }))
  ])
  const teams = computed(() => state.value.teams ?? [])
  const available = (id: string) => engines.value.some(e => e.id === id && e.available)
  const engineName = (id: string) => engines.value.find(e => e.id === id)?.name ?? '不可用'

  async function perform(fn: () => Promise<void>) {
    if (busy.value) return
    busy.value = true
    error.value = ''
    try { await fn() } catch (e) {
      error.value = String(e).replace(/^Error: Error invoking remote method .*?Error: /, '').replace(/^Error:\s*/, '')
    }
    finally { busy.value = false }
  }

  function ensureCatalog(id: string, force = false): Promise<AgentModel[]> {
    if (!api || !['codex', 'agy', 'opencode', 'workbuddy'].includes(id)) return Promise.resolve([])
    if (!force && catalogMap.value[id]?.length) return Promise.resolve(catalogMap.value[id])
    const existing = inFlight.get(id)
    if (existing) return existing

    catalogLoading.value[id] = true
    const req = api.catalog(id).then(result => {
      catalogMap.value[id] = result.models
      if (result.status) cliChecks.value[id] = result.status
      if (id === 'codex') {
        const sub = subscriptions.value.find(s => s.id === 'codex')
        if (sub) {
          sub.catalog = result.models
          if (result.subscription) sub.data = result.subscription
        }
      }
      return result.models
    }).catch(() => {
      if (force) catalogMap.value[id] = []
      if (!cliChecks.value[id]) cliChecks.value[id] = {}
      return catalogMap.value[id] ?? []
    }).finally(() => {
      catalogLoading.value[id] = false
      inFlight.delete(id)
    })
    inFlight.set(id, req)
    return req
  }

  let cliDetected = false
  let detectToken = 0

  async function detectAllCli(force = false) {
    if (!api) return
    cliDetected = true
    const token = ++detectToken
    if (force) cliChecks.value = {}
    const targets = templates.filter(item => state.value.available.includes(item.id) && (force || !cliChecks.value[item.id]))
    let cursor = 0
    const worker = async () => {
      while (cursor < targets.length && token === detectToken) {
        const item = targets[cursor++]
        if (item.id === 'agy' || item.id === 'opencode' || item.id === 'workbuddy') {
          await ensureCatalog(item.id, force)
          continue
        }
        const result = await api.cliStatus(item.id).catch(() => ({}))
        if (token === detectToken) cliChecks.value[item.id] = result
      }
    }
    await Promise.all(Array.from({ length: Math.min(2, targets.length) }, () => worker()))
  }

  function ensureCliDetected() {
    if (!cliDetected) void detectAllCli(false)
  }

  function refreshAll() {
    refreshSubscriptions()
    void detectAllCli(true)
  }

  const clock = window.setInterval(() => { today.value = since(1) }, 30000)
  let offOutput: (() => void) | undefined
  let unsubscribe: (() => void) | undefined

  onMounted(() => perform(async () => {
    if (!api) throw Error('工作台需要桌面端支持，请重新启动应用')
    unsubscribe = api.onChange(next => {
      const ended = state.value.jobs.some(j => {
        const turn = j.turns?.at(-1)
        if (!turn || turn.error || turn.answer || !['codex', 'agy'].includes(turn.engine)) return false
        const current = next.jobs.find(item => item.id === j.id)?.turns?.at(-1)
        return current && (current.at !== turn.at || current.answer || current.error)
      })
      state.value = next
      if (ended) refreshSubscriptions()
    })
    offOutput = api.onOutput(chunk => {
      const target = state.value.jobs.find(j => j.id === chunk.id)
      if (target) target.output = chunk.output
    })
    state.value = await api.load()
    onInitialLoad?.()
    await ai.init()
    ready.value = true
  }))

  onUnmounted(() => {
    window.clearInterval(clock)
    unsubscribe?.()
    offOutput?.()
  })

  return {
    api,
    ai,
    openConfig,
    state,
    error,
    busy,
    ready,
    today,
    subscriptions,
    alerts,
    exhausted,
    refreshSubscriptions,
    cliChecks,
    catalogMap,
    catalogLoading,
    ensureCatalog,
    detectAllCli,
    ensureCliDetected,
    refreshAll,
    engines,
    teams,
    available,
    engineName,
    perform,
    clone
  }
}

export type WorkbenchContext = ReturnType<typeof useWorkbench>
const WORKBENCH_KEY: InjectionKey<WorkbenchContext> = Symbol('agent-workbench')

export function provideWorkbench(ctx: WorkbenchContext) {
  provide(WORKBENCH_KEY, ctx)
}

export function useWorkbenchContext() {
  return inject(WORKBENCH_KEY)
}

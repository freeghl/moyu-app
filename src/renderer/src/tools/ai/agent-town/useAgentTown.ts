import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import type {
  TownBuilding,
  TownEvent,
  TownLogFilter,
  TownLogListResult,
  TownManualUpgradeRequest,
  TownReplyChatRequest,
  TownSendChatRequest,
  TownSnapshot,
  TownTeam,
  TownTriggerTickRequest,
  TownUpdateEconomyRequest,
  TownUpdateSimulationRequest
} from '@shared/agentTown'
import { useAiStore } from '../../../stores/aiStore'
import { useAi } from '../../../utils/useAi'
import type { TownBuildingHighlightKind, TownNotice, TownSelection } from './types'

const HIGHLIGHT_DURATION_MS = 9000
const NOTICE_DURATION_MS = 4200
const MAX_CACHED_LOGS = 200
const MAX_CACHED_CHATS = 120

function recalcSummary(snapshot: TownSnapshot): void {
  const teams = snapshot.teams
  const buildings = snapshot.buildings
  const vanishedTeamCount = teams.filter((t) => t.vanished).length
  const underConstructionCount = buildings.filter(
    (b) => b.status === 'under_construction'
  ).length
  const totalDebt = Math.round(
    teams
      .filter((t) => !t.vanished)
      .reduce((sum, t) => sum + (t.debts ?? []).reduce((s, d) => s + d.amount, 0), 0) * 100
  ) / 100
  snapshot.summary = {
    teamCount: teams.length,
    activeTeamCount: teams.length - vanishedTeamCount,
    vanishedTeamCount,
    buildingCount: buildings.length,
    underConstructionCount,
    totalDebt,
    totalGoldBalance: Math.round(teams.reduce((sum, t) => sum + t.wallet.balance, 0) * 100) / 100,
    totalGoldEarned: Math.round(teams.reduce((sum, t) => sum + t.wallet.totalGoldEarned, 0) * 100) / 100,
    totalGoldSpent: Math.round(teams.reduce((sum, t) => sum + t.wallet.totalGoldSpent, 0) * 100) / 100,
    totalTokensExchanged: teams.reduce((sum, t) => sum + t.wallet.totalTokensExchanged, 0),
    logCount: snapshot.logs.length,
    chatCount: snapshot.chats.length
  }
}

/**
 * Agent 小镇渲染层状态管理与 IPC 实时同步组合式函数
 */
export function useAgentTown() {
  const aiStore = useAiStore()
  const ai = useAi()

  const snapshot = ref<TownSnapshot | null>(null)
  const loading = ref(false)
  const syncing = ref(false)
  const ticking = ref(false)
  const upgrading = ref(false)
  const updatingConfig = ref(false)
  const sendingChat = ref(false)
  const error = ref('')
  const notice = ref<TownNotice | null>(null)
  const selection = ref<TownSelection | null>(null)
  const recentBuildings = ref<Record<string, TownBuildingHighlightKind>>({})

  let unsubscribe: (() => void) | null = null
  let noticeTimer: ReturnType<typeof setTimeout> | null = null
  let noticeSeq = 0
  const highlightTimers = new Map<string, ReturnType<typeof setTimeout>>()

  function pushNotice(kind: TownNotice['kind'], text: string): void {
    if (noticeTimer) clearTimeout(noticeTimer)
    notice.value = { id: ++noticeSeq, kind, text }
    noticeTimer = setTimeout(() => {
      notice.value = null
      noticeTimer = null
    }, NOTICE_DURATION_MS)
  }

  function clearNotice(): void {
    if (noticeTimer) clearTimeout(noticeTimer)
    noticeTimer = null
    notice.value = null
  }

  function markBuildingHighlight(buildingId: string, kind: TownBuildingHighlightKind): void {
    const existing = highlightTimers.get(buildingId)
    if (existing) clearTimeout(existing)
    recentBuildings.value = {
      ...recentBuildings.value,
      [buildingId]: kind
    }
    const timer = setTimeout(() => {
      const next = { ...recentBuildings.value }
      delete next[buildingId]
      recentBuildings.value = next
      highlightTimers.delete(buildingId)
    }, HIGHLIGHT_DURATION_MS)
    highlightTimers.set(buildingId, timer)
  }

  function applySnapshot(next: TownSnapshot): void {
    snapshot.value = next
    ticking.value = next.isTicking
    if (selection.value) {
      const exists =
        selection.value.kind === 'building'
          ? next.buildings.some((b) => b.id === selection.value!.id)
          : next.teams.some((t) => t.id === selection.value!.id)
      if (!exists) selection.value = null
    }
  }

  function handleEvent(event: TownEvent): void {
    if (event.type === 'snapshot') {
      applySnapshot(event.snapshot)
      return
    }

    if (event.type === 'error') {
      error.value = event.message
      pushNotice('error', event.message)
      return
    }

    const current = snapshot.value
    if (!current) {
      void refresh()
      return
    }

    switch (event.type) {
      case 'team_updated': {
        const idx = current.teams.findIndex((t) => t.id === event.team.id)
        if (idx >= 0) current.teams.splice(idx, 1, event.team)
        else current.teams.push(event.team)
        recalcSummary(current)
        current.updatedAt = event.timestamp
        break
      }
      case 'building_added': {
        const idx = current.buildings.findIndex((b) => b.id === event.building.id)
        if (idx >= 0) current.buildings.splice(idx, 1, event.building)
        else current.buildings.push(event.building)
        markBuildingHighlight(event.building.id, 'new')
        recalcSummary(current)
        current.updatedAt = event.timestamp
        pushNotice('success', `${event.building.ownerTeamName} 落成新建筑「${event.building.name}」`)
        break
      }
      case 'building_upgraded': {
        const idx = current.buildings.findIndex((b) => b.id === event.building.id)
        if (idx >= 0) current.buildings.splice(idx, 1, event.building)
        else current.buildings.push(event.building)
        markBuildingHighlight(event.building.id, 'upgraded')
        recalcSummary(current)
        current.updatedAt = event.timestamp
        pushNotice('info', `「${event.building.name}」已升级至 Lv.${event.building.level}`)
        break
      }
      case 'log_added': {
        if (!current.logs.some((l) => l.id === event.log.id)) {
          current.logs.unshift(event.log)
          if (current.logs.length > MAX_CACHED_LOGS) {
            current.logs.length = MAX_CACHED_LOGS
          }
          if (event.log.type === 'vanish') {
            pushNotice('error', event.log.title)
          }
        }
        recalcSummary(current)
        current.updatedAt = event.timestamp
        break
      }
      case 'chat_added': {
        const idx = current.chats.findIndex((c) => c.id === event.chat.id)
        if (idx >= 0) current.chats.splice(idx, 1, event.chat)
        else {
          current.chats.unshift(event.chat)
          if (current.chats.length > MAX_CACHED_CHATS) {
            current.chats.length = MAX_CACHED_CHATS
          }
        }
        recalcSummary(current)
        current.updatedAt = event.timestamp
        break
      }
      case 'exchange_completed': {
        if (event.records.length > 0) {
          const totalGold = event.records.reduce((sum, r) => sum + r.gold, 0)
          const totalTokens = event.records.reduce((sum, r) => sum + r.tokens, 0)
          const existingIds = new Set(current.exchanges.map((r) => r.id))
          for (const rec of event.records) {
            if (!existingIds.has(rec.id)) current.exchanges.unshift(rec)
          }
          if (current.exchanges.length > 100) current.exchanges.length = 100
          pushNotice('success', `已兑换 ${totalTokens} Token → +${totalGold} 构建金`)
        }
        current.updatedAt = event.timestamp
        break
      }
      case 'tick_state': {
        current.isTicking = event.isTicking
        current.tickCount = event.tickCount
        ticking.value = event.isTicking
        if (!event.isTicking) current.lastTickAt = event.timestamp
        break
      }
      case 'config_updated': {
        current.economy = event.economy
        current.simulation = event.simulation
        current.updatedAt = event.timestamp
        break
      }
    }
  }

  async function refresh(): Promise<void> {
    if (!window.api?.agentTown) {
      error.value = 'Agent 小镇 IPC 接口未就绪，请检查主进程预加载配置'
      return
    }
    loading.value = true
    error.value = ''
    try {
      const data = await window.api.agentTown.load()
      applySnapshot(data)
    } catch (err) {
      error.value = err instanceof Error ? err.message : String(err)
    } finally {
      loading.value = false
    }
  }

  async function syncExchange(force = false): Promise<void> {
    if (!window.api?.agentTown || syncing.value) return
    syncing.value = true
    error.value = ''
    try {
      const res = await window.api.agentTown.syncAndExchange({ force })
      if (!res.ok) {
        error.value = res.error ?? '同步兑换失败'
        pushNotice('error', error.value)
        return
      }
      if (res.data) {
        applySnapshot(res.data.snapshot)
        if (res.data.mintedGold > 0) {
          pushNotice(
            'success',
            `同步 ${res.data.syncedCalls} 条调用，兑换 ${res.data.exchangedTokens} Token → +${res.data.mintedGold} 构建金`
          )
        } else {
          pushNotice('info', `已检查工作台数据，暂无可兑换的新 Token`)
        }
      }
    } catch (err) {
      error.value = err instanceof Error ? err.message : String(err)
      pushNotice('error', error.value)
    } finally {
      syncing.value = false
    }
  }

  async function triggerTick(input?: TownTriggerTickRequest): Promise<void> {
    if (!window.api?.agentTown || ticking.value) return
    ticking.value = true
    error.value = ''
    try {
      const res = await window.api.agentTown.triggerTick(input)
      if (!res.ok) {
        error.value = res.error ?? '触发小镇演进失败'
        pushNotice('error', error.value)
        return
      }
      if (res.data) {
        applySnapshot(res.data.snapshot)
        const mode = res.data.usedAi ? 'AI 自主决策' : '基础巡视规则'
        if (res.data.actions.length > 0) {
          pushNotice('success', `第 ${res.data.tickCount} 轮演进完成（${mode}）：${res.data.actions[0].title}`)
        } else {
          pushNotice('info', `第 ${res.data.tickCount} 轮演进完成（${mode}）`)
        }
      }
    } catch (err) {
      error.value = err instanceof Error ? err.message : String(err)
      pushNotice('error', error.value)
    } finally {
      ticking.value = false
    }
  }

  async function upgradeBuilding(input: TownManualUpgradeRequest): Promise<void> {
    if (!window.api?.agentTown || upgrading.value) return
    upgrading.value = true
    error.value = ''
    try {
      const res = await window.api.agentTown.upgrade(input)
      if (!res.ok) {
        error.value = res.error ?? '建筑升级失败'
        pushNotice('error', error.value)
        return
      }
      if (res.data) {
        markBuildingHighlight(res.data.id, 'upgraded')
      }
    } catch (err) {
      error.value = err instanceof Error ? err.message : String(err)
      pushNotice('error', error.value)
    } finally {
      upgrading.value = false
    }
  }

  async function updateEconomy(patch: TownUpdateEconomyRequest): Promise<boolean> {
    if (!window.api?.agentTown || updatingConfig.value) return false
    updatingConfig.value = true
    error.value = ''
    try {
      const res = await window.api.agentTown.updateEconomy(patch)
      if (!res.ok) {
        error.value = res.error ?? '更新汇率配置失败'
        pushNotice('error', error.value)
        return false
      }
      if (res.data && snapshot.value) {
        snapshot.value.economy = res.data
      }
      pushNotice('success', '经济与汇率配置已保存')
      return true
    } catch (err) {
      error.value = err instanceof Error ? err.message : String(err)
      pushNotice('error', error.value)
      return false
    } finally {
      updatingConfig.value = false
    }
  }

  async function updateSimulation(patch: TownUpdateSimulationRequest): Promise<boolean> {
    if (!window.api?.agentTown || updatingConfig.value) return false
    updatingConfig.value = true
    error.value = ''
    try {
      const res = await window.api.agentTown.updateSimulation(patch)
      if (!res.ok) {
        error.value = res.error ?? '更新演进配置失败'
        pushNotice('error', error.value)
        return false
      }
      if (res.data && snapshot.value) {
        snapshot.value.simulation = res.data
      }
      if (typeof patch.autoEvolve === 'boolean' && Object.keys(patch).length === 1) {
        pushNotice('info', patch.autoEvolve ? '已开启自动演进' : '已暂停自动演进')
      } else {
        pushNotice('success', '演进设置已保存')
      }
      return true
    } catch (err) {
      error.value = err instanceof Error ? err.message : String(err)
      pushNotice('error', error.value)
      return false
    } finally {
      updatingConfig.value = false
    }
  }

  async function sendChat(input: TownSendChatRequest): Promise<boolean> {
    if (!window.api?.agentTown || sendingChat.value) return false
    sendingChat.value = true
    error.value = ''
    try {
      const res = await window.api.agentTown.sendChat(input)
      if (!res.ok) {
        error.value = res.error ?? '发起交流失败'
        pushNotice('error', error.value)
        return false
      }
      if (res.data && snapshot.value) {
        const idx = snapshot.value.chats.findIndex((c) => c.id === res.data!.id)
        if (idx >= 0) snapshot.value.chats.splice(idx, 1, res.data)
        else snapshot.value.chats.unshift(res.data)
        recalcSummary(snapshot.value)
      }
      pushNotice('success', `已发布交流话题「${input.topic}」`)
      return true
    } catch (err) {
      error.value = err instanceof Error ? err.message : String(err)
      pushNotice('error', error.value)
      return false
    } finally {
      sendingChat.value = false
    }
  }

  async function replyChat(input: TownReplyChatRequest): Promise<boolean> {
    if (!window.api?.agentTown || sendingChat.value) return false
    sendingChat.value = true
    error.value = ''
    try {
      const res = await window.api.agentTown.replyChat(input)
      if (!res.ok) {
        error.value = res.error ?? '回复交流失败'
        pushNotice('error', error.value)
        return false
      }
      if (res.data && snapshot.value) {
        const idx = snapshot.value.chats.findIndex((c) => c.id === res.data!.id)
        if (idx >= 0) snapshot.value.chats.splice(idx, 1, res.data)
        else snapshot.value.chats.unshift(res.data)
      }
      pushNotice('success', '已发送回应')
      return true
    } catch (err) {
      error.value = err instanceof Error ? err.message : String(err)
      pushNotice('error', error.value)
      return false
    } finally {
      sendingChat.value = false
    }
  }

  async function queryLogs(filter?: TownLogFilter): Promise<TownLogListResult> {
    if (!window.api?.agentTown) return { items: [], total: 0 }
    return window.api.agentTown.queryLogs(filter)
  }

  function selectBuilding(id: string): void {
    selection.value = { kind: 'building', id }
  }

  function selectTeam(id: string): void {
    selection.value = { kind: 'team', id }
  }

  function clearSelection(): void {
    selection.value = null
  }

  const teams = computed<TownTeam[]>(() => snapshot.value?.teams ?? [])
  const buildings = computed<TownBuilding[]>(() => snapshot.value?.buildings ?? [])
  const teamMap = computed(() => {
    const map = new Map<string, TownTeam>()
    for (const team of teams.value) map.set(team.id, team)
    return map
  })

  const selectedBuilding = computed<TownBuilding | null>(() => {
    if (selection.value?.kind !== 'building') return null
    return buildings.value.find((b) => b.id === selection.value!.id) ?? null
  })

  const selectedTeam = computed<TownTeam | null>(() => {
    if (selection.value?.kind !== 'team') return null
    return teams.value.find((t) => t.id === selection.value!.id) ?? null
  })

  const selectedBuildingOwner = computed<TownTeam | null>(() => {
    const b = selectedBuilding.value
    if (!b) return null
    return teamMap.value.get(b.ownerTeamId) ?? null
  })

  const selectedTeamBuildings = computed<TownBuilding[]>(() => {
    const t = selectedTeam.value
    if (!t) return []
    return buildings.value.filter((b) => b.ownerTeamId === t.id)
  })

  const totalTokensConsumed = computed<number>(() => {
    return teams.value.reduce((sum, t) => sum + t.wallet.totalTokensConsumed, 0)
  })

  const buildingCountByTeam = computed<Record<string, number>>(() => {
    const counts: Record<string, number> = {}
    for (const b of buildings.value) {
      counts[b.ownerTeamId] = (counts[b.ownerTeamId] ?? 0) + 1
    }
    return counts
  })

  onMounted(() => {
    void aiStore.init()
    void refresh()
    if (window.api?.agentTown) {
      unsubscribe = window.api.agentTown.onEvent(handleEvent)
    }
  })

  onBeforeUnmount(() => {
    unsubscribe?.()
    unsubscribe = null
    if (noticeTimer) clearTimeout(noticeTimer)
    for (const timer of highlightTimers.values()) clearTimeout(timer)
    highlightTimers.clear()
  })

  return {
    snapshot,
    teams,
    buildings,
    teamMap,
    loading,
    syncing,
    ticking,
    upgrading,
    updatingConfig,
    sendingChat,
    error,
    notice,
    selection,
    recentBuildings,
    selectedBuilding,
    selectedTeam,
    selectedBuildingOwner,
    selectedTeamBuildings,
    totalTokensConsumed,
    buildingCountByTeam,
    isAiConfigured: ai.isConfigured,
    defaultAiProfile: ai.defaultProfile,
    openAiConfig: ai.openConfig,
    refresh,
    syncExchange,
    triggerTick,
    upgradeBuilding,
    updateEconomy,
    updateSimulation,
    sendChat,
    replyChat,
    queryLogs,
    selectBuilding,
    selectTeam,
    clearSelection,
    clearNotice
  }
}

import { randomUUID } from 'node:crypto'
import { app } from 'electron'
import type { AgentCall, AgentState, AgentTeam, Job } from '../../shared/agent'
import {
  TOWN_BUILDING_BLUEPRINTS,
  TOWN_ECONOMY_LIMITS,
  UNASSIGNED_TEAM_ID,
  calculateBuildRequiredSteps,
  calculateFacilityDailyIncome,
  calculateFacilityFee,
  calculateGoldFromTokens,
  calculateOwnRestaurantMealCost,
  calculateUpgradeCost,
  type TownActionResult,
  type TownBuilding,
  type TownBuildingStyle,
  type TownBuildingType,
  type TownChatRecord,
  type TownChatReply,
  type TownEconomyConfig,
  type TownEvent,
  type TownExchangeRecord,
  type TownFootprint,
  type TownLogEntry,
  type TownLogFilter,
  type TownLogListResult,
  type TownManualBuildRequest,
  type TownManualUpgradeRequest,
  type TownPosition,
  type TownReplyChatRequest,
  type TownSendChatRequest,
  type TownSimulationConfig,
  type TownSnapshot,
  type TownSummary,
  type TownSyncExchangeRequest,
  type TownSyncExchangeResult,
  type TownTeam,
  type TownTickResult,
  type TownTriggerTickRequest,
  type TownUpdateEconomyRequest,
  type TownUpdateSimulationRequest
} from '../../shared/agentTown'
import {
  AgentTownDb,
  readWorkbenchStateFromDisk,
  type TownPersistedMeta
} from '../database/agentTownDb'
import {
  TOWN_AI_NOT_CONFIGURED,
  decideTeamAction,
  evaluateLoanRequest,
  generateChatReply
} from './agentTownAi'

const TEAM_COLORS = ['#38bdf8', '#a78bfa', '#34d399', '#fbbf24', '#fb7185', '#f97316', '#2dd4bf']
const TEAM_AVATARS = ['🛠️', '🔬', '🎨', '🧠', '🚀', '🌿', '⚡']
const MAX_PROCESSED_KEYS = 5000
const MAX_MEMORY_LOGS = 200
const MAX_MEMORY_CHATS = 120
const MAX_MEMORY_EXCHANGES = 200
const BASIC_TOWN_MEAL_COST = 90
const DAILY_BASIC_WORK_INCOME = 160
const TOWN_RELIEF_STIPEND = 120
const MAX_MISSED_UPKEEP_DAYS = 3

type WorkbenchReader = () => AgentState | null | Promise<AgentState | null>
type TownEventListener = (event: TownEvent) => void

function clampNumber(value: unknown, fallback: number, min: number, max: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback
  return Math.min(max, Math.max(min, value))
}

function rectsOverlap(
  a: { x: number; y: number; width: number; height: number },
  b: { x: number; y: number; width: number; height: number }
): boolean {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y
}

function getCallTokens(call: AgentCall): number {
  if (typeof call.total === 'number' && Number.isFinite(call.total) && call.total > 0) {
    return Math.floor(call.total)
  }
  const input = typeof call.input === 'number' && Number.isFinite(call.input) ? Math.max(0, call.input) : 0
  const output = typeof call.output === 'number' && Number.isFinite(call.output) ? Math.max(0, call.output) : 0
  return Math.floor(input + output)
}

function buildCallIdempotencyKey(call: AgentCall): string {
  return `call:${call.jobId}:${call.role}:${call.at}:${call.engine}`
}

export class AgentTownService {
  private db?: AgentTownDb
  private initPromise?: Promise<void>
  private meta!: TownPersistedMeta
  private teams = new Map<string, TownTeam>()
  private buildings = new Map<string, TownBuilding>()
  private logs: TownLogEntry[] = []
  private chats: TownChatRecord[] = []
  private exchanges: TownExchangeRecord[] = []
  private isTicking = false
  private tickTimer?: ReturnType<typeof setInterval>
  private initialTickTimer?: ReturnType<typeof setTimeout>
  private listeners = new Set<TownEventListener>()
  private workbenchReader?: WorkbenchReader
  private quitBound = false

  setWorkbenchStateReader(reader: WorkbenchReader): void {
    this.workbenchReader = reader
  }

  subscribe(listener: TownEventListener): () => void {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  private emit(event: TownEvent): void {
    for (const listener of this.listeners) {
      try {
        listener(event)
      } catch {
        // 避免单个监听器异常阻断主流程
      }
    }
  }

  private async ensureReady(): Promise<void> {
    if (this.db) return
    this.initPromise ??= this.initialize().catch((error) => {
      this.initPromise = undefined
      throw error
    })
    await this.initPromise
  }

  private async initialize(): Promise<void> {
    this.db = await AgentTownDb.open()
    const loaded = this.db.loadAll()
    this.meta = loaded.meta
    this.teams = new Map(loaded.teams.map((t) => [t.id, t]))
    this.buildings = new Map(loaded.buildings.map((b) => [b.id, b]))
    this.logs = loaded.logs
    this.chats = loaded.chats
    this.exchanges = loaded.exchanges

    if (this.teams.size === 0) {
      await this.seedInitialTown()
    }

    if (this.meta.version < 2) {
      this.meta.version = 2
      this.meta.simulation.autoEvolve = true
      if (this.meta.simulation.intervalSeconds >= 60) {
        this.meta.simulation.intervalSeconds = 25
      }
      this.meta.updatedAt = Date.now()
      this.db?.saveMeta(this.meta, true)
    }

    if (this.meta.version < 3) {
      this.meta.version = 3
      if (this.meta.economy.goldPerUnit < 50) {
        this.meta.economy.goldPerUnit = 100
      }
      if (this.meta.economy.dailyUpkeepCost < 100) {
        this.meta.economy.dailyUpkeepCost = 180
      }
      for (const team of this.teams.values()) {
        if (!team.vanished && team.wallet.balance < 1000) {
          const nextBal = Math.max(1200, Math.round(team.wallet.balance * 10))
          const diff = nextBal - team.wallet.balance
          team.wallet.balance = nextBal
          team.wallet.totalGoldEarned = Math.round((team.wallet.totalGoldEarned + Math.max(0, diff)) * 100) / 100
          this.refreshTeamSurvivalStatus(team)
          this.db?.upsertTeam(team, true)
        }
      }
      for (const b of this.buildings.values()) {
        if (b.cost < 1000) {
          b.cost = TOWN_BUILDING_BLUEPRINTS[b.type]?.baseCost ?? 1000
          if (b.totalInvested < b.cost) b.totalInvested = b.cost
          this.db?.upsertBuilding(b, true)
        }
      }
      this.meta.updatedAt = Date.now()
      this.db?.saveMeta(this.meta, true)
    }

    this.meta.economy = this.clampEconomyConfig(this.meta.economy)
    if (!this.quitBound) {
      this.quitBound = true
      app.once('before-quit', () => {
        this.stopScheduler()
        this.db?.close()
      })
    }

    this.restartScheduler()
  }

  private async readWorkbenchState(): Promise<AgentState | null> {
    if (this.workbenchReader) {
      try {
        const mem = await this.workbenchReader()
        if (mem) return mem
      } catch {
        // 降级读取磁盘文件
      }
    }
    return readWorkbenchStateFromDisk()
  }

  /**
   * 首次进入无数据时，优先从工作台同步团队；若工作台暂无团队，则创建可读的默认示例团队与广场。
   */
  private async seedInitialTown(): Promise<void> {
    const now = Date.now()
    const workbench = await this.readWorkbenchState()
    const wbTeams = workbench?.teams ?? []

    if (wbTeams.length > 0) {
      this.syncTeamsFromWorkbench(wbTeams, now)
    } else {
      const defaults: Array<{ id: string; name: string; description: string; color: string; avatar: string }> = [
        {
          id: 'demo-builders',
          name: '筑梦工匠团',
          description: '热衷于把 Token 变成实用工坊与地标建筑的建造小队。',
          color: TEAM_COLORS[0],
          avatar: '🛠️'
        },
        {
          id: 'demo-research',
          name: '星火研习社',
          description: '擅长沉淀知识、建设图书馆并向全镇分享灵感。',
          color: TEAM_COLORS[1],
          avatar: '📚'
        },
        {
          id: 'demo-garden',
          name: '青岚园艺队',
          description: '负责营造舒适的居所、花园与社区交流氛围。',
          color: TEAM_COLORS[2],
          avatar: '🌿'
        }
      ]
      defaults.forEach((item, index) => {
        const team = this.createTownTeam(item.id, item.name, {
          description: item.description,
          color: item.color,
          avatar: item.avatar,
          position: { x: 6 + index * 4, y: 7 },
          initialBalance: 1600,
          now
        })
        this.teams.set(team.id, team)
      })
      this.db?.upsertTeams(Array.from(this.teams.values()), true)
    }

    // 建造一座中央广场作为小镇原点
    const firstTeam = Array.from(this.teams.values())[0]
    if (firstTeam && this.buildings.size === 0) {
      const bp = TOWN_BUILDING_BLUEPRINTS.plaza
      const plaza: TownBuilding = {
        id: `bld-${randomUUID().slice(0, 8)}`,
        name: '启明中央广场',
        type: 'plaza',
        style: bp.defaultStyle,
        icon: bp.icon,
        x: Math.floor((this.meta.grid.cols - bp.defaultSize.width) / 2),
        y: Math.floor((this.meta.grid.rows - bp.defaultSize.height) / 2),
        size: { ...bp.defaultSize },
        level: 1,
        maxLevel: 5,
        cost: bp.baseCost,
        totalInvested: bp.baseCost,
        ownerTeamId: firstTeam.id,
        ownerTeamName: firstTeam.name,
        description: 'Agent 小镇落成时的初始公共广场，所有团队在此汇聚交流。',
        aiGenerated: false,
        status: 'completed',
        buildProgress: calculateBuildRequiredSteps(bp.baseCost, 1),
        buildRequired: calculateBuildRequiredSteps(bp.baseCost, 1),
        createdAt: now,
        updatedAt: now
      }
      this.buildings.set(plaza.id, plaza)
      this.db?.upsertBuilding(plaza, true)
    }

    this.meta.updatedAt = now
    this.db?.saveMeta(this.meta, true)

    this.recordLog({
      type: 'activity',
      actorTeamId: firstTeam?.id ?? UNASSIGNED_TEAM_ID,
      actorTeamName: firstTeam?.name ?? '小镇管理处',
      title: 'Agent 小镇正式落成',
      detail:
        wbTeams.length > 0
          ? `已从 Agent 工作台同步 ${wbTeams.length} 个团队，消耗的 Token 可兑换为构建金建设小镇。`
          : '已初始化示例团队与中央广场；在 Agent 工作台创建团队并运行任务后可自动同步。'
    })
  }

  private createTownTeam(
    id: string,
    name: string,
    options: {
      description?: string
      color?: string
      avatar?: string
      isBuiltin?: boolean
      roles?: AgentTeam['roles']
      position?: TownPosition
      initialBalance?: number
      now?: number
    } = {}
  ): TownTeam {
    const now = options.now ?? Date.now()
    const index = this.teams.size
    const roles = options.roles ?? []
    const balance = options.initialBalance ?? 0
    return {
      id,
      name,
      description: options.description ?? (roles.length ? `由 ${roles.map((r) => r.name).join('、')} 组成的协作团队。` : '活跃在小镇中的 AI 团队。'),
      color: options.color ?? TEAM_COLORS[index % TEAM_COLORS.length],
      avatar: options.avatar ?? TEAM_AVATARS[index % TEAM_AVATARS.length],
      isBuiltin: options.isBuiltin,
      roleCount: roles.length,
      roles: roles.map((r) => ({ name: r.name, engine: r.engine, readOnly: r.readOnly })),
      position: options.position ?? this.pickRandomPosition(),
      status: 'wandering',
      currentActivity: '刚来到小镇，正在熟悉环境',
      wallet: {
        teamId: id,
        balance,
        totalTokensConsumed: 0,
        totalTokensExchanged: 0,
        pendingTokens: 0,
        totalGoldEarned: balance,
        totalGoldSpent: 0
      },
      stats: {
        buildingsBuilt: 0,
        upgradesDone: 0,
        chatsSent: 0
      },
      lastActiveAt: now,
      syncedFromWorkbenchAt: now
    }
  }

  private syncTeamsFromWorkbench(wbTeams: AgentTeam[], now: number): TownTeam[] {
    const updated: TownTeam[] = []
    for (const wb of wbTeams) {
      const existing = this.teams.get(wb.id)
      if (existing) {
        existing.name = wb.name
        existing.roleCount = wb.roles.length
        existing.roles = wb.roles.map((r) => ({ name: r.name, engine: r.engine, readOnly: r.readOnly }))
        existing.syncedFromWorkbenchAt = now
        updated.push(existing)
      } else {
        const created = this.createTownTeam(wb.id, wb.name, {
          roles: wb.roles,
          initialBalance: 1200,
          now
        })
        this.teams.set(created.id, created)
        updated.push(created)
      }
    }
    if (updated.length > 0) {
      this.db?.upsertTeams(updated, false)
    }
    return updated
  }

  private resolveTeamIdForCall(
    call: AgentCall,
    wbTeams: AgentTeam[],
    jobMap: Map<string, Job>
  ): string {
    const job = jobMap.get(call.jobId)
    if (job) {
      if (job.chatTeam && this.teams.has(job.chatTeam)) {
        return job.chatTeam
      }
      if (job.groups?.length) {
        // 根据 role index 匹配所在 TeamGroup 的名称或 ID
        let roleOffset = 0
        for (const group of job.groups) {
          const teamById = wbTeams.find((t) => t.id === group.id)
          if (teamById) {
            const memberCount = (group.lead != null ? 1 : 0) + group.workers.length
            if (call.role >= roleOffset && call.role < roleOffset + memberCount) {
              return teamById.id
            }
            roleOffset += memberCount
          }
          const teamByName = wbTeams.find((t) => t.name === group.name)
          if (teamByName && group.workers.includes(call.role)) {
            return teamByName.id
          }
        }
        // 单团队任务直接归属首个匹配团队
        const firstGroup = job.groups[0]
        const fallbackTeam =
          wbTeams.find((t) => t.id === firstGroup.id) ??
          wbTeams.find((t) => t.name === firstGroup.name)
        if (fallbackTeam) return fallbackTeam.id
      }
    }

    // 兜底：若只有一个工作台团队，直接归属它
    if (wbTeams.length === 1) return wbTeams[0].id

    // 仍无法匹配时归入系统内置兜底团队
    if (!this.teams.has(UNASSIGNED_TEAM_ID)) {
      const unassigned = this.createTownTeam(UNASSIGNED_TEAM_ID, '公共协作组', {
        description: '承接尚未绑定具体团队的工作台任务 Token 兑换。',
        color: '#94a3b8',
        avatar: '🧩',
        isBuiltin: true
      })
      this.teams.set(unassigned.id, unassigned)
      this.db?.upsertTeam(unassigned, false)
    }
    return UNASSIGNED_TEAM_ID
  }

  private pickRandomPosition(): TownPosition {
    return {
      x: Math.floor(Math.random() * Math.max(1, this.meta.grid.cols - 2)) + 1,
      y: Math.floor(Math.random() * Math.max(1, this.meta.grid.rows - 2)) + 1
    }
  }

  private isPlacementValid(x: number, y: number, size: TownFootprint): { ok: boolean; reason?: string } {
    if (!Number.isInteger(x) || !Number.isInteger(y)) {
      return { ok: false, reason: '建筑坐标必须为整数' }
    }
    if (x < 0 || y < 0 || x + size.width > this.meta.grid.cols || y + size.height > this.meta.grid.rows) {
      return { ok: false, reason: '建筑超出小镇地图边界' }
    }
    // 保护右上角池塘与左下角小溪水域，避免房屋建在水中
    if (x + size.width > 19 && y < 5) {
      return { ok: false, reason: '目标地块位于小镇池塘水域，无法建造' }
    }
    if (x < 10 && y + size.height > 12) {
      return { ok: false, reason: '目标地块位于小镇小溪水域，无法建造' }
    }
    const rect = { x, y, width: size.width, height: size.height }
    for (const b of this.buildings.values()) {
      if (rectsOverlap(rect, { x: b.x, y: b.y, width: b.size.width, height: b.size.height })) {
        return { ok: false, reason: `目标地块与「${b.name}」重叠` }
      }
    }
    return { ok: true }
  }

  private findFreePlot(size: TownFootprint, preferred?: TownPosition): TownPosition | null {
    if (preferred && this.isPlacementValid(preferred.x, preferred.y, size).ok) {
      return { x: preferred.x, y: preferred.y }
    }

    const candidates: TownPosition[] = []
    for (let y = 0; y <= this.meta.grid.rows - size.height; y++) {
      for (let x = 0; x <= this.meta.grid.cols - size.width; x++) {
        if (this.isPlacementValid(x, y, size).ok) {
          candidates.push({ x, y })
        }
      }
    }
    if (candidates.length === 0) return null
    if (!preferred) {
      return candidates[Math.floor(Math.random() * candidates.length)]
    }
    candidates.sort(
      (a, b) =>
        Math.hypot(a.x - preferred.x, a.y - preferred.y) -
        Math.hypot(b.x - preferred.x, b.y - preferred.y)
    )
    return candidates[0]
  }

  private recordLog(
    input: Omit<TownLogEntry, 'id' | 'timestamp'> & { timestamp?: number }
  ): TownLogEntry {
    const entry: TownLogEntry = {
      id: `log-${randomUUID().slice(0, 10)}`,
      timestamp: input.timestamp ?? Date.now(),
      ...input
    }
    this.logs.unshift(entry)
    if (this.logs.length > MAX_MEMORY_LOGS) {
      this.logs.length = MAX_MEMORY_LOGS
    }
    this.db?.insertLog(entry, false)
    this.emit({ type: 'log_added', timestamp: entry.timestamp, log: entry })
    return entry
  }

  private refreshTeamSurvivalStatus(team: TownTeam): void {
    if (team.vanished) {
      team.survivalStatus = 'vanished'
      return
    }
    team.survivalStatus =
      team.wallet.balance < this.meta.economy.dailyUpkeepCost ? 'warning' : 'healthy'
  }

  private computeSummary(): TownSummary {
    let totalGoldBalance = 0
    let totalGoldEarned = 0
    let totalGoldSpent = 0
    let totalTokensExchanged = 0
    let activeTeamCount = 0
    let vanishedTeamCount = 0
    let totalDebt = 0
    for (const team of this.teams.values()) {
      this.refreshTeamSurvivalStatus(team)
      if (team.vanished) vanishedTeamCount += 1
      else {
        activeTeamCount += 1
        totalDebt += (team.debts ?? []).reduce((sum, d) => sum + d.amount, 0)
      }
      totalGoldBalance += team.wallet.balance
      totalGoldEarned += team.wallet.totalGoldEarned
      totalGoldSpent += team.wallet.totalGoldSpent
      totalTokensExchanged += team.wallet.totalTokensExchanged
    }
    const underConstructionCount = Array.from(this.buildings.values()).filter(
      (b) => b.status === 'under_construction'
    ).length
    return {
      teamCount: this.teams.size,
      activeTeamCount,
      vanishedTeamCount,
      buildingCount: this.buildings.size,
      underConstructionCount,
      totalDebt: Math.round(totalDebt * 100) / 100,
      totalGoldBalance: Math.round(totalGoldBalance * 100) / 100,
      totalGoldEarned: Math.round(totalGoldEarned * 100) / 100,
      totalGoldSpent: Math.round(totalGoldSpent * 100) / 100,
      totalTokensExchanged,
      logCount: this.db?.countRows('town_logs') ?? this.logs.length,
      chatCount: this.db?.countRows('town_chats') ?? this.chats.length
    }
  }

  private buildSnapshot(): TownSnapshot {
    return {
      version: this.meta.version,
      grid: { ...this.meta.grid },
      economy: { ...this.meta.economy },
      simulation: { ...this.meta.simulation },
      teams: Array.from(this.teams.values()).map((t) => {
        this.refreshTeamSurvivalStatus(t)
        return structuredClone(t)
      }),
      buildings: Array.from(this.buildings.values()).map((b) => structuredClone(b)),
      logs: this.logs.slice(0, 100).map((l) => structuredClone(l)),
      chats: this.chats.slice(0, 60).map((c) => structuredClone(c)),
      exchanges: this.exchanges.slice(0, 60).map((e) => structuredClone(e)),
      summary: this.computeSummary(),
      townDay: this.meta.townDay,
      ticksInCurrentDay: this.meta.ticksInCurrentDay,
      lastSyncAt: this.meta.lastSyncAt,
      lastTickAt: this.meta.lastTickAt,
      tickCount: this.meta.tickCount,
      isTicking: this.isTicking,
      updatedAt: this.meta.updatedAt
    }
  }

  // -------------------------------------------------------------------------
  // 对外业务 API（与 AgentTownAPI 契约对齐）
  // -------------------------------------------------------------------------

  async load(): Promise<TownSnapshot> {
    await this.ensureReady()
    return this.buildSnapshot()
  }

  async syncAndExchange(
    input: TownSyncExchangeRequest = {}
  ): Promise<TownActionResult<TownSyncExchangeResult>> {
    await this.ensureReady()
    const now = Date.now()
    const workbench = await this.readWorkbenchState()
    if (!workbench) {
      this.meta.lastSyncAt = now
      this.meta.updatedAt = now
      this.db?.saveMeta(this.meta, false)
      return {
        ok: true,
        data: {
          syncedCalls: 0,
          exchangedTokens: 0,
          mintedGold: 0,
          records: [],
          snapshot: this.buildSnapshot()
        },
        message: '未检测到 Agent 工作台数据，暂无可同步 Token'
      }
    }

    const wbTeams = workbench.teams ?? []
    if (wbTeams.length > 0) {
      this.syncTeamsFromWorkbench(wbTeams, now)
    }

    const jobMap = new Map<string, Job>((workbench.jobs ?? []).map((j) => [j.id, j]))
    const processedSet = new Set(this.meta.cursor.processedKeys)
    const calls = [...(workbench.calls ?? [])].sort((a, b) => a.at - b.at)

    interface TeamBatch {
      tokens: number
      count: number
      cursorAt: number
      spaceId?: string
      jobId?: string
      keys: string[]
    }

    const batches = new Map<string, TeamBatch>()
    let syncedCalls = 0
    let maxProcessedAt = this.meta.cursor.lastProcessedAt

    for (const call of calls) {
      const key = buildCallIdempotencyKey(call)
      if (processedSet.has(key) || this.db?.hasExchangeKey(key)) continue
      const tokens = getCallTokens(call)
      if (tokens <= 0) continue

      const teamId = this.resolveTeamIdForCall(call, wbTeams, jobMap)
      if (input.teamId && teamId !== input.teamId) continue

      const batch = batches.get(teamId) ?? {
        tokens: 0,
        count: 0,
        cursorAt: 0,
        spaceId: call.spaceId,
        jobId: call.jobId,
        keys: []
      }
      batch.tokens += tokens
      batch.count += 1
      batch.cursorAt = Math.max(batch.cursorAt, call.at)
      batch.spaceId = call.spaceId
      batch.jobId = call.jobId
      batch.keys.push(key)
      batches.set(teamId, batch)

      processedSet.add(key)
      this.meta.cursor.processedKeys.push(key)
      if (call.at > maxProcessedAt) maxProcessedAt = call.at
      syncedCalls += 1
    }

    if (this.meta.cursor.processedKeys.length > MAX_PROCESSED_KEYS) {
      this.meta.cursor.processedKeys = this.meta.cursor.processedKeys.slice(-MAX_PROCESSED_KEYS)
    }
    this.meta.cursor.lastProcessedAt = maxProcessedAt

    const records: TownExchangeRecord[] = []
    let exchangedTokens = 0
    let mintedGold = 0

    for (const [teamId, batch] of batches.entries()) {
      const team = this.teams.get(teamId)
      if (!team) continue

      const prevCarryover = Math.max(0, Math.floor(this.meta.cursor.teamCarryoverTokens[teamId] ?? 0))
      const totalAvailable = prevCarryover + batch.tokens
      team.wallet.totalTokensConsumed += batch.tokens
      team.lastActiveAt = Math.max(team.lastActiveAt, batch.cursorAt)

      const shouldExchange = input.force || totalAvailable >= this.meta.economy.minExchangeTokens
      if (!shouldExchange) {
        this.meta.cursor.teamCarryoverTokens[teamId] = totalAvailable
        team.wallet.pendingTokens = totalAvailable
        this.db?.upsertTeam(team, false)
        this.emit({ type: 'team_updated', timestamp: now, team: structuredClone(team) })
        continue
      }

      const calc = calculateGoldFromTokens(totalAvailable, this.meta.economy)
      this.meta.cursor.teamCarryoverTokens[teamId] = calc.remainderTokens
      team.wallet.pendingTokens = calc.remainderTokens

      if (calc.gold > 0 && calc.consumedTokens > 0) {
        const idempotencyKey = `batch:${teamId}:${batch.cursorAt}:${batch.keys.join('|').slice(0, 180)}`
        const record: TownExchangeRecord = {
          id: `exc-${randomUUID().slice(0, 10)}`,
          idempotencyKey,
          teamId: team.id,
          teamName: team.name,
          spaceId: batch.spaceId,
          jobId: batch.jobId,
          tokens: calc.consumedTokens,
          gold: calc.gold,
          rateSnapshot: {
            tokensPerUnit: this.meta.economy.tokensPerUnit,
            goldPerUnit: this.meta.economy.goldPerUnit
          },
          sourceCallCount: batch.count,
          cursorAt: batch.cursorAt,
          createdAt: now
        }

        const inserted = this.db?.insertExchangeIfAbsent(record, false) ?? true
        if (inserted) {
          team.wallet.balance = Math.round((team.wallet.balance + calc.gold) * 100) / 100
          team.wallet.totalTokensExchanged += calc.consumedTokens
          team.wallet.totalGoldEarned = Math.round((team.wallet.totalGoldEarned + calc.gold) * 100) / 100
          team.wallet.lastExchangedAt = now
          team.status = 'working'
          team.currentActivity = `刚兑换 ${calc.gold} 构建金`

          this.exchanges.unshift(record)
          if (this.exchanges.length > MAX_MEMORY_EXCHANGES) {
            this.exchanges.length = MAX_MEMORY_EXCHANGES
          }
          records.push(record)
          exchangedTokens += calc.consumedTokens
          mintedGold = Math.round((mintedGold + calc.gold) * 100) / 100

          this.recordLog({
            type: 'token_exchange',
            actorTeamId: team.id,
            actorTeamName: team.name,
            title: `兑换获得 ${calc.gold} 构建金`,
            detail: `来自 ${batch.count} 次工作台调用，消耗 ${calc.consumedTokens} Token（结转 ${calc.remainderTokens} Token）`,
            amountGold: calc.gold,
            amountTokens: calc.consumedTokens,
            exchangeId: record.id
          })
        }
      }

      this.db?.upsertTeam(team, false)
      this.emit({ type: 'team_updated', timestamp: now, team: structuredClone(team) })
    }

    this.meta.lastSyncAt = now
    this.meta.updatedAt = now
    this.db?.saveMeta(this.meta, true)

    if (records.length > 0) {
      this.emit({ type: 'exchange_completed', timestamp: now, records: structuredClone(records) })
    }

    return {
      ok: true,
      data: {
        syncedCalls,
        exchangedTokens,
        mintedGold,
        records,
        snapshot: this.buildSnapshot()
      }
    }
  }

  private clampEconomyConfig(input: TownEconomyConfig): TownEconomyConfig {
    return {
      tokensPerUnit: Math.floor(
        clampNumber(
          input.tokensPerUnit,
          1000,
          TOWN_ECONOMY_LIMITS.tokensPerUnit.min,
          TOWN_ECONOMY_LIMITS.tokensPerUnit.max
        )
      ),
      goldPerUnit: clampNumber(
        input.goldPerUnit,
        100,
        TOWN_ECONOMY_LIMITS.goldPerUnit.min,
        TOWN_ECONOMY_LIMITS.goldPerUnit.max
      ),
      minExchangeTokens: Math.floor(
        clampNumber(
          input.minExchangeTokens,
          100,
          TOWN_ECONOMY_LIMITS.minExchangeTokens.min,
          TOWN_ECONOMY_LIMITS.minExchangeTokens.max
        )
      ),
      upgradeCostMultiplier: clampNumber(
        input.upgradeCostMultiplier,
        1.5,
        TOWN_ECONOMY_LIMITS.upgradeCostMultiplier.min,
        TOWN_ECONOMY_LIMITS.upgradeCostMultiplier.max
      ),
      dailyUpkeepCost: Math.floor(
        clampNumber(
          input.dailyUpkeepCost,
          180,
          TOWN_ECONOMY_LIMITS.dailyUpkeepCost.min,
          TOWN_ECONOMY_LIMITS.dailyUpkeepCost.max
        )
      ),
      ticksPerDay: Math.floor(
        clampNumber(
          input.ticksPerDay,
          6,
          TOWN_ECONOMY_LIMITS.ticksPerDay.min,
          TOWN_ECONOMY_LIMITS.ticksPerDay.max
        )
      ),
      updatedAt: input.updatedAt
    }
  }

  async updateEconomy(
    patch: TownUpdateEconomyRequest
  ): Promise<TownActionResult<TownEconomyConfig>> {
    await this.ensureReady()
    const next = this.clampEconomyConfig({
      tokensPerUnit: patch.tokensPerUnit ?? this.meta.economy.tokensPerUnit,
      goldPerUnit: patch.goldPerUnit ?? this.meta.economy.goldPerUnit,
      minExchangeTokens: patch.minExchangeTokens ?? this.meta.economy.minExchangeTokens,
      upgradeCostMultiplier:
        patch.upgradeCostMultiplier ?? this.meta.economy.upgradeCostMultiplier,
      dailyUpkeepCost: patch.dailyUpkeepCost ?? this.meta.economy.dailyUpkeepCost,
      ticksPerDay: patch.ticksPerDay ?? this.meta.economy.ticksPerDay,
      updatedAt: Date.now()
    })
    this.meta.economy = next
    this.meta.updatedAt = next.updatedAt
    this.db?.saveMeta(this.meta, true)
    this.emit({
      type: 'config_updated',
      timestamp: next.updatedAt,
      economy: { ...this.meta.economy },
      simulation: { ...this.meta.simulation }
    })
    return { ok: true, data: { ...next } }
  }

  async updateSimulation(
    patch: TownUpdateSimulationRequest
  ): Promise<TownActionResult<TownSimulationConfig>> {
    await this.ensureReady()
    const next: TownSimulationConfig = {
      autoEvolve: typeof patch.autoEvolve === 'boolean' ? patch.autoEvolve : this.meta.simulation.autoEvolve,
      intervalSeconds: Math.floor(
        clampNumber(patch.intervalSeconds, this.meta.simulation.intervalSeconds, 10, 3600)
      ),
      autoExchangeTokens:
        typeof patch.autoExchangeTokens === 'boolean'
          ? patch.autoExchangeTokens
          : this.meta.simulation.autoExchangeTokens,
      allowAiDecisions:
        typeof patch.allowAiDecisions === 'boolean'
          ? patch.allowAiDecisions
          : this.meta.simulation.allowAiDecisions,
      aiProfileId:
        patch.aiProfileId !== undefined ? patch.aiProfileId : this.meta.simulation.aiProfileId,
      maxBuildingsPerTick: Math.floor(
        clampNumber(patch.maxBuildingsPerTick, this.meta.simulation.maxBuildingsPerTick, 1, 5)
      ),
      updatedAt: Date.now()
    }
    this.meta.simulation = next
    this.meta.updatedAt = next.updatedAt
    this.db?.saveMeta(this.meta, true)
    this.restartScheduler()
    this.emit({
      type: 'config_updated',
      timestamp: next.updatedAt,
      economy: { ...this.meta.economy },
      simulation: { ...this.meta.simulation }
    })
    return { ok: true, data: { ...next } }
  }

  async build(
    input: TownManualBuildRequest,
    options: { aiGenerated?: boolean } = {}
  ): Promise<TownActionResult<TownBuilding>> {
    await this.ensureReady()
    const team = this.teams.get(input.teamId)
    if (!team) {
      return { ok: false, error: '未找到指定团队' }
    }
    const hasActiveSite = Array.from(this.buildings.values()).some(
      (b) => b.status === 'under_construction' && b.ownerTeamId === team.id
    )
    if (hasActiveSite) {
      return {
        ok: false,
        error: `「${team.name}」已有正在施工的项目，请先完工后再发起新工程`
      }
    }

    const bp = TOWN_BUILDING_BLUEPRINTS[input.type]
    if (!bp) {
      return { ok: false, error: `未知建筑类型: ${String(input.type)}` }
    }

    const size: TownFootprint = input.size ?? { ...bp.defaultSize }
    const placement = this.isPlacementValid(input.x, input.y, size)
    if (!placement.ok) {
      return { ok: false, error: placement.reason }
    }

    const minAllowedCost = Math.max(
      TOWN_ECONOMY_LIMITS.buildingCost.min,
      Math.floor(bp.baseCost * 0.9)
    )
    const maxAllowedCost = Math.min(
      TOWN_ECONOMY_LIMITS.buildingCost.max,
      Math.ceil(bp.baseCost * 1.25)
    )
    const totalCost = Math.round(
      clampNumber(input.cost ?? bp.baseCost, bp.baseCost, minAllowedCost, maxAllowedCost) * 100
    ) / 100
    const buildRequired = calculateBuildRequiredSteps(totalCost, 1)
    const materialCost = Math.round(totalCost * 0.75)
    const wagePerStep = Math.max(25, Math.round((totalCost * 0.25) / buildRequired))
    if (team.wallet.balance < materialCost) {
      return {
        ok: false,
        error: `「${team.name}」启动材料费不足（需 ${materialCost}，当前 ${team.wallet.balance}）`
      }
    }

    const name = input.name.trim().slice(0, 32)
    if (!name) {
      return { ok: false, error: '请填写建筑名称' }
    }

    const now = Date.now()
    const style: TownBuildingStyle = input.style ?? bp.defaultStyle
    const building: TownBuilding = {
      id: `bld-${randomUUID().slice(0, 8)}`,
      name,
      type: input.type,
      style,
      icon: input.icon || bp.icon,
      x: input.x,
      y: input.y,
      size: { ...size },
      level: 1,
      maxLevel: 5,
      cost: totalCost,
      totalInvested: materialCost,
      ownerTeamId: team.id,
      ownerTeamName: team.name,
      description: input.description.trim().slice(0, 200) || `由「${team.name}」建造的${bp.label}。`,
      aiGenerated: Boolean(options.aiGenerated),
      status: 'under_construction',
      buildProgress: 0,
      buildRequired,
      wagePerStep,
      builders: [],
      createdAt: now,
      updatedAt: now
    }

    team.wallet.balance = Math.round((team.wallet.balance - materialCost) * 100) / 100
    team.wallet.totalGoldSpent = Math.round((team.wallet.totalGoldSpent + materialCost) * 100) / 100
    team.stats.buildingsBuilt += 1
    team.status = 'building'
    team.targetPosition = { x: building.x, y: building.y }
    team.position = { x: building.x, y: building.y }
    team.currentBuildingId = building.id
    team.currentActivity = `发起建造「${building.name}」（待施工 0/${buildRequired}）`
    team.lastActiveAt = now
    this.refreshTeamSurvivalStatus(team)

    this.buildings.set(building.id, building)
    this.meta.updatedAt = now
    this.db?.upsertBuilding(building, true)
    this.db?.upsertTeam(team, true)
    this.db?.saveMeta(this.meta, true)

    this.recordLog({
      type: 'build',
      actorTeamId: team.id,
      actorTeamName: team.name,
      title: `发起建造「${building.name}」（施工中 0/${buildRequired}）`,
      detail: `${bp.label} · 位置(${building.x}, ${building.y}) · 首付材料费 ${materialCost} 金，施工工资 ${wagePerStep} 金/阶段（待各团队参与完工）`,
      amountGold: -materialCost,
      buildingId: building.id,
      buildingName: building.name,
      meta: { aiGenerated: Boolean(options.aiGenerated), buildingType: building.type, underConstruction: true }
    })

    this.emit({ type: 'building_added', timestamp: now, building: structuredClone(building) })
    this.emit({ type: 'team_updated', timestamp: now, team: structuredClone(team) })

    return { ok: true, data: structuredClone(building) }
  }

  private workOnConstruction(params: {
    worker: TownTeam
    building: TownBuilding
    note: string
    aiGenerated: boolean
    now: number
    tickLogs: TownLogEntry[]
  }): boolean {
    const { worker, building, note, aiGenerated, now, tickLogs } = params
    if (building.status !== 'under_construction') return false

    let isOwner = worker.id === building.ownerTeamId
    let owner = this.teams.get(building.ownerTeamId)
    const wage = Math.max(0, building.wagePerStep ?? 100)
    let earnedWage = 0

    // 若原雇主已消失，允许当前施工团队接管该烂尾工地继续建设
    if (!isOwner && (!owner || owner.vanished)) {
      const prevOwnerName = building.ownerTeamName
      building.ownerTeamId = worker.id
      building.ownerTeamName = worker.name
      owner = worker
      isOwner = true
      this.recordLog({
        type: 'activity',
        actorTeamId: worker.id,
        actorTeamName: worker.name,
        title: `接管闲置工地「${building.name}」`,
        detail: `原归属团队「${prevOwnerName}」已离开小镇，由「${worker.name}」接管继续施工。`,
        buildingId: building.id,
        buildingName: building.name
      })
    }

    if (!isOwner) {
      if (!owner || owner.vanished || owner.wallet.balance < wage) return false
      owner.wallet.balance = Math.round((owner.wallet.balance - wage) * 100) / 100
      owner.wallet.totalGoldSpent = Math.round((owner.wallet.totalGoldSpent + wage) * 100) / 100
      worker.wallet.balance = Math.round((worker.wallet.balance + wage) * 100) / 100
      worker.wallet.totalGoldEarned = Math.round((worker.wallet.totalGoldEarned + wage) * 100) / 100
      building.totalInvested = Math.round((building.totalInvested + wage) * 100) / 100
      earnedWage = wage
      this.refreshTeamSurvivalStatus(owner)
      this.db?.upsertTeam(owner, true)
      this.emit({ type: 'team_updated', timestamp: now, team: structuredClone(owner) })
    }

    const required = Math.max(1, building.buildRequired ?? 10)
    const nextProgress = (building.buildProgress ?? 0) + 1
    building.buildProgress = nextProgress
    building.builders ??= []
    const existing = building.builders.find((item) => item.teamId === worker.id)
    if (existing) {
      existing.steps += 1
      existing.earned = Math.round((existing.earned + earnedWage) * 100) / 100
    } else {
      building.builders.push({
        teamId: worker.id,
        teamName: worker.name,
        steps: 1,
        earned: earnedWage
      })
    }

    const completed = nextProgress >= required
    const targetUpgradeLevel = building.pendingLevel
    if (completed) {
      building.status = 'completed'
      if (targetUpgradeLevel) {
        building.level = targetUpgradeLevel
        building.pendingLevel = undefined
      }
    }
    building.updatedAt = now

    worker.targetPosition = { x: building.x, y: building.y }
    worker.position = { x: building.x, y: building.y }
    worker.status = 'building'
    worker.currentBuildingId = building.id
    worker.lastActiveAt = now
    this.refreshTeamSurvivalStatus(worker)

    if (completed) {
      if (targetUpgradeLevel) {
        worker.currentActivity = `「${building.name}」扩建升至 Lv.${targetUpgradeLevel}！`
        const log = this.recordLog({
          type: 'upgrade',
          actorTeamId: worker.id,
          actorTeamName: worker.name,
          participantTeamIds: !isOwner && owner ? [owner.id] : [],
          title: `「${building.name}」扩建竣工，正式升至 Lv.${targetUpgradeLevel}！`,
          detail: `${
            earnedWage > 0
              ? `由雇主「${owner?.name ?? building.ownerTeamName}」支付收尾工资 +${earnedWage} 金，`
              : '团队自行完成收尾扩建，'
          }进度 ${nextProgress}/${required}，收费/收益已同步提升。`,
          amountGold: earnedWage > 0 ? earnedWage : undefined,
          buildingId: building.id,
          buildingName: building.name,
          meta: { aiGenerated, completed: true, level: targetUpgradeLevel }
        })
        tickLogs.push(log)
      } else {
        worker.currentActivity = `「${building.name}」正式竣工落成！`
        const log = this.recordLog({
          type: 'build',
          actorTeamId: worker.id,
          actorTeamName: worker.name,
          participantTeamIds: !isOwner && owner ? [owner.id] : [],
          title: `「${building.name}」正式竣工落成！`,
          detail: `${
            earnedWage > 0
              ? `由雇主「${owner?.name ?? building.ownerTeamName}」支付收尾工资 +${earnedWage} 金，`
              : '团队自行完成收尾施工，'
          }进度 ${nextProgress}/${required}，现已正式投入运营。`,
          amountGold: earnedWage > 0 ? earnedWage : undefined,
          buildingId: building.id,
          buildingName: building.name,
          meta: { aiGenerated, completed: true }
        })
        tickLogs.push(log)
      }
    } else {
      worker.currentActivity =
        earnedWage > 0
          ? `协助建造「${building.name}」（工资 +${earnedWage} 金）`
          : `正在施工「${building.name}」（${nextProgress}/${required}）`
      const log = this.recordLog({
        type: 'construct',
        actorTeamId: worker.id,
        actorTeamName: worker.name,
        participantTeamIds: !isOwner && owner ? [owner.id] : [],
        title:
          earnedWage > 0
            ? `协助建造「${building.name}」获得工资 +${earnedWage} 金`
            : `推进「${building.name}」施工（${nextProgress}/${required}）`,
        detail: `${note} · 当前进度 ${nextProgress}/${required}${
          earnedWage > 0 ? ` · 雇主「${owner?.name ?? building.ownerTeamName}」支付工资 ${earnedWage} 金` : ''
        }`,
        amountGold: earnedWage > 0 ? earnedWage : undefined,
        buildingId: building.id,
        buildingName: building.name,
        meta: { aiGenerated, progress: nextProgress, required }
      })
      tickLogs.push(log)
    }

    this.db?.upsertBuilding(building, true)
    this.db?.upsertTeam(worker, true)
    this.emit({ type: 'building_upgraded', timestamp: now, building: structuredClone(building) })
    this.emit({ type: 'team_updated', timestamp: now, team: structuredClone(worker) })
    return true
  }

  async upgrade(
    input: TownManualUpgradeRequest,
    options: { aiGenerated?: boolean } = {}
  ): Promise<TownActionResult<TownBuilding>> {
    await this.ensureReady()
    const building = this.buildings.get(input.buildingId)
    if (!building) {
      return { ok: false, error: '未找到指定建筑' }
    }
    if (building.status === 'under_construction') {
      return { ok: false, error: `「${building.name}」尚未竣工，暂无法升级` }
    }
    if (building.level >= building.maxLevel) {
      return { ok: false, error: `「${building.name}」已达到最高等级 Lv.${building.maxLevel}` }
    }

    const actorTeamId = input.teamId || building.ownerTeamId
    const team = this.teams.get(actorTeamId)
    if (!team) {
      return { ok: false, error: '未找到出资团队' }
    }
    const hasActiveSite = Array.from(this.buildings.values()).some(
      (b) => b.status === 'under_construction' && b.ownerTeamId === team.id
    )
    if (hasActiveSite) {
      return {
        ok: false,
        error: `「${team.name}」已有正在施工的项目，请先完工后再发起扩建`
      }
    }

    const upgradeCost = calculateUpgradeCost(building, this.meta.economy.upgradeCostMultiplier)
    const targetLevel = building.level + 1
    const buildRequired = calculateBuildRequiredSteps(building.cost, targetLevel)
    const materialCost = Math.round(upgradeCost * 0.75)
    const wagePerStep = Math.max(25, Math.round((upgradeCost * 0.25) / buildRequired))
    if (team.wallet.balance < materialCost) {
      return {
        ok: false,
        error: `「${team.name}」扩建材料费不足（需 ${materialCost}，当前 ${team.wallet.balance}）`
      }
    }

    const now = Date.now()
    building.status = 'under_construction'
    building.pendingLevel = targetLevel
    building.buildProgress = 0
    building.buildRequired = buildRequired
    building.wagePerStep = wagePerStep
    building.builders = []
    building.totalInvested = Math.round((building.totalInvested + materialCost) * 100) / 100
    building.updatedAt = now

    team.wallet.balance = Math.round((team.wallet.balance - materialCost) * 100) / 100
    team.wallet.totalGoldSpent = Math.round((team.wallet.totalGoldSpent + materialCost) * 100) / 100
    team.stats.upgradesDone += 1
    team.status = 'building'
    team.targetPosition = { x: building.x, y: building.y }
    team.position = { x: building.x, y: building.y }
    team.currentBuildingId = building.id
    team.currentActivity = `发起扩建「${building.name}」至 Lv.${targetLevel}（0/${buildRequired}）`
    team.lastActiveAt = now
    this.refreshTeamSurvivalStatus(team)

    this.meta.updatedAt = now
    this.db?.upsertBuilding(building, true)
    this.db?.upsertTeam(team, true)
    this.db?.saveMeta(this.meta, true)

    this.recordLog({
      type: 'upgrade',
      actorTeamId: team.id,
      actorTeamName: team.name,
      title: `发起扩建「${building.name}」至 Lv.${targetLevel}（施工中 0/${buildRequired}）`,
      detail: `首付材料费 ${materialCost} 金，施工工资 ${wagePerStep} 金/阶段${input.note ? ` · ${input.note}` : ''}`,
      amountGold: -materialCost,
      buildingId: building.id,
      buildingName: building.name,
      meta: { aiGenerated: Boolean(options.aiGenerated), targetLevel, underConstruction: true }
    })

    this.emit({ type: 'building_upgraded', timestamp: now, building: structuredClone(building) })
    this.emit({ type: 'team_updated', timestamp: now, team: structuredClone(team) })

    return { ok: true, data: structuredClone(building) }
  }

  async sendChat(
    input: TownSendChatRequest,
    options: { aiGenerated?: boolean } = {}
  ): Promise<TownActionResult<TownChatRecord>> {
    await this.ensureReady()
    const fromTeam = this.teams.get(input.fromTeamId)
    if (!fromTeam) {
      return { ok: false, error: '未找到发起团队' }
    }
    const content = input.content.trim().slice(0, 500)
    const topic = input.topic.trim().slice(0, 60) || '小镇交流'
    if (!content) {
      return { ok: false, error: '交流内容不能为空' }
    }

    const toTeamIds = Array.from(
      new Set((input.toTeamIds ?? []).filter((id) => id !== fromTeam.id && this.teams.has(id)))
    )
    const toTeamNames = toTeamIds.map((id) => this.teams.get(id)!.name)
    const now = Date.now()

    const chat: TownChatRecord = {
      id: `chat-${randomUUID().slice(0, 10)}`,
      fromTeamId: fromTeam.id,
      fromTeamName: fromTeam.name,
      toTeamIds,
      toTeamNames,
      topic,
      content,
      replies: [],
      buildingId: input.buildingId && this.buildings.has(input.buildingId) ? input.buildingId : undefined,
      aiGenerated: Boolean(options.aiGenerated),
      timestamp: now
    }

    this.chats.unshift(chat)
    if (this.chats.length > MAX_MEMORY_CHATS) {
      this.chats.length = MAX_MEMORY_CHATS
    }

    fromTeam.stats.chatsSent += 1
    fromTeam.status = 'chatting'
    fromTeam.currentActivity = `分享话题「${topic}」`
    fromTeam.lastActiveAt = now

    this.meta.updatedAt = now
    this.db?.upsertChat(chat, true)
    this.db?.upsertTeam(fromTeam, false)
    this.db?.saveMeta(this.meta, true)

    const targetLabel = toTeamNames.length ? toTeamNames.join('、') : '全镇'
    this.recordLog({
      type: 'chat',
      actorTeamId: fromTeam.id,
      actorTeamName: fromTeam.name,
      participantTeamIds: toTeamIds,
      title: `向${targetLabel}分享了「${topic}」`,
      detail: content,
      buildingId: chat.buildingId,
      chatId: chat.id,
      meta: { aiGenerated: Boolean(options.aiGenerated) }
    })

    this.emit({ type: 'chat_added', timestamp: now, chat: structuredClone(chat) })
    this.emit({ type: 'team_updated', timestamp: now, team: structuredClone(fromTeam) })

    return { ok: true, data: structuredClone(chat) }
  }

  async replyChat(input: TownReplyChatRequest): Promise<TownActionResult<TownChatRecord>> {
    await this.ensureReady()
    const chat = this.chats.find((c) => c.id === input.chatId)
    if (!chat) {
      return { ok: false, error: '未找到指定交流记录' }
    }
    const team = this.teams.get(input.teamId)
    if (!team) {
      return { ok: false, error: '未找到回应团队' }
    }
    const content = input.content.trim().slice(0, 400)
    if (!content) {
      return { ok: false, error: '回应内容不能为空' }
    }

    const now = Date.now()
    const reply: TownChatReply = {
      id: `rep-${randomUUID().slice(0, 8)}`,
      teamId: team.id,
      teamName: team.name,
      content,
      timestamp: now
    }
    chat.replies.push(reply)
    team.status = 'chatting'
    team.currentActivity = `回应了「${chat.topic}」`
    team.lastActiveAt = now

    this.meta.updatedAt = now
    this.db?.upsertChat(chat, true)
    this.db?.upsertTeam(team, false)
    this.db?.saveMeta(this.meta, true)

    this.recordLog({
      type: 'chat',
      actorTeamId: team.id,
      actorTeamName: team.name,
      participantTeamIds: [chat.fromTeamId],
      title: `回应了「${chat.topic}」`,
      detail: content,
      chatId: chat.id
    })

    this.emit({ type: 'chat_added', timestamp: now, chat: structuredClone(chat) })
    this.emit({ type: 'team_updated', timestamp: now, team: structuredClone(team) })

    return { ok: true, data: structuredClone(chat) }
  }

  async triggerTick(input: TownTriggerTickRequest = {}): Promise<TownActionResult<TownTickResult>> {
    await this.ensureReady()
    if (this.isTicking) {
      return { ok: false, error: '当前正在执行演进回合，请稍候再试' }
    }

    this.isTicking = true
    const tickLogs: TownLogEntry[] = []
    const newChats: TownChatRecord[] = []
    let usedAi = false
    this.emit({
      type: 'tick_state',
      timestamp: Date.now(),
      isTicking: true,
      tickCount: this.meta.tickCount
    })

    try {
      // 1. 先按配置同步工作台 Token 并兑换构建金
      if (this.meta.simulation.autoExchangeTokens) {
        await this.syncAndExchange().catch(() => undefined)
      }

      const activeTeams = Array.from(this.teams.values()).filter((t) => !t.vanished)
      if (activeTeams.length === 0) {
        return { ok: false, error: '小镇当前已无存活团队，可重置小镇重新开始' }
      }

      // 2. 选择本回合行动团队（仅从存活团队中选择）
      const requested = input.teamId ? this.teams.get(input.teamId) : undefined
      const actor =
        (requested && !requested.vanished ? requested : undefined) ??
        [...activeTeams].sort((a, b) => a.lastActiveAt - b.lastActiveAt)[0]

      const otherTeams = activeTeams.filter((t) => t.id !== actor.id)
      const ticksUntilUpkeep = Math.max(
        1,
        this.meta.economy.ticksPerDay - this.meta.ticksInCurrentDay
      )
      const now = Date.now()
      this.meta.tickCount += 1
      this.meta.lastTickAt = now
      this.meta.updatedAt = now

      // 3. 决策：优先尝试全局 AI（若启用）
      let aiFallbackReason: string | undefined
      let aiFallbackErrorCode: string | undefined
      if (this.meta.simulation.allowAiDecisions && input.action !== 'wander') {
        const aiResult = await decideTeamAction({
          team: actor,
          otherTeams,
          buildings: Array.from(this.buildings.values()),
          recentLogs: this.logs.slice(0, 12),
          recentChats: this.chats.slice(0, 8),
          grid: this.meta.grid,
          upgradeCostMultiplier: this.meta.economy.upgradeCostMultiplier,
          townDay: this.meta.townDay,
          ticksUntilUpkeep,
          dailyUpkeepCost: this.meta.economy.dailyUpkeepCost,
          preferredAction: input.action,
          profileId: this.meta.simulation.aiProfileId
        })

        if (aiResult.ok && aiResult.decision) {
          usedAi = true
          const d = aiResult.decision
          if (d.action === 'build') {
            const bp = TOWN_BUILDING_BLUEPRINTS[d.type]
            const plot = this.findFreePlot(bp.defaultSize, { x: d.x, y: d.y })
            if (plot) {
              const res = await this.build(
                {
                  teamId: actor.id,
                  name: d.name,
                  type: d.type,
                  style: d.style,
                  x: plot.x,
                  y: plot.y,
                  cost: d.cost,
                  description: d.description
                },
                { aiGenerated: true }
              )
              if (res.ok && this.logs[0]) tickLogs.push(this.logs[0])
              else if (!res.ok) {
                aiFallbackReason = res.error ?? '建造条件不足，已改为巡视规划'
              }
            } else {
              aiFallbackReason = '小镇可用地块已满，暂无法新建建筑，已改为巡视规划'
            }
          } else if (d.action === 'construct') {
            const target = this.buildings.get(d.buildingId)
            if (target && target.status === 'under_construction') {
              const ok = this.workOnConstruction({
                worker: actor,
                building: target,
                note: d.note,
                aiGenerated: true,
                now,
                tickLogs
              })
              if (!ok) aiFallbackReason = '雇主当前余额不足以支付施工工资，已改为自主规划'
            } else {
              aiFallbackReason = '未找到可施工的工地，已改为自主规划'
            }
          } else if (d.action === 'upgrade') {
            const res = await this.upgrade(
              { buildingId: d.buildingId, teamId: actor.id, note: d.description },
              { aiGenerated: true }
            )
            if (res.ok && this.logs[0]) tickLogs.push(this.logs[0])
            else if (!res.ok) {
              aiFallbackReason = res.error ?? '升级条件不足，已改为自主规划'
            }
          } else if (d.action === 'visit') {
            const target = this.buildings.get(d.buildingId)
            if (target && target.ownerTeamId !== actor.id) {
              const visitLog = this.useFacility({
                visitor: actor,
                building: target,
                reason: d.reason,
                aiGenerated: true,
                now
              })
              if (visitLog) tickLogs.push(visitLog)
              else aiFallbackReason = '余额不足以支付设施使用费，已改为自主规划'
            } else {
              aiFallbackReason = '未找到可用的他队设施，已改为自主规划'
            }
          } else if (d.action === 'borrow') {
            const lender = this.teams.get(d.lenderTeamId)
            if (lender && !lender.vanished && lender.id !== actor.id) {
              await this.executeLoanNegotiation({
                purpose: d.purpose ?? 'build',
                borrower: actor,
                lender,
                amount: d.amount,
                buildingName: d.buildingName,
                buildingType: d.buildingType,
                buildingStyle: d.buildingStyle,
                buildingDescription: d.buildingDescription,
                requestMessage: d.message,
                useAi: true,
                now,
                tickLogs,
                newChats
              })
            } else {
              aiFallbackReason = '未找到有效的借款对象，已改为自主规划'
            }
          } else if (d.action === 'chat') {
            const res = await this.sendChat(
              {
                fromTeamId: actor.id,
                toTeamIds: d.toTeamIds,
                topic: d.topic,
                content: d.content,
                buildingId: d.buildingId
              },
              { aiGenerated: true }
            )
            if (res.ok && res.data) {
              newChats.push(res.data)
              if (this.logs[0]) tickLogs.push(this.logs[0])
              // 若指定了单个目标团队，尝试让对方 AI 简短回应一次
              const targetId = d.toTeamIds[0]
              const targetTeam = targetId ? this.teams.get(targetId) : undefined
              if (targetTeam) {
                const replyText = await generateChatReply(
                  targetTeam,
                  res.data,
                  this.meta.simulation.aiProfileId
                )
                if (replyText) {
                  await this.replyChat({
                    chatId: res.data.id,
                    teamId: targetTeam.id,
                    content: replyText
                  })
                  if (this.logs[0]) tickLogs.push(this.logs[0])
                }
              }
            }
          } else if (d.action === 'wander') {
            const nextPos = this.pickRandomPosition()
            actor.targetPosition = nextPos
            actor.position = nextPos
            actor.status = 'wandering'
            actor.currentActivity = d.activity
            actor.lastActiveAt = now
            this.db?.upsertTeam(actor, false)
            tickLogs.push(
              this.recordLog({
                type: 'activity',
                actorTeamId: actor.id,
                actorTeamName: actor.name,
                title: d.activity,
                detail: `移动至 (${nextPos.x}, ${nextPos.y})`,
                meta: { aiGenerated: true }
              })
            )
            this.emit({ type: 'team_updated', timestamp: now, team: structuredClone(actor) })
          }
        } else {
          aiFallbackErrorCode = aiResult.errorCode
          aiFallbackReason =
            aiResult.errorCode === TOWN_AI_NOT_CONFIGURED
              ? '未配置全局 AI 模型，已使用小镇基础规则演进（可前往 AI 配置中心启用模型）'
              : `AI 决策暂不可用（${aiResult.error ?? '未知原因'}），已降级为基础规则演进`
        }
      }

      // 4. 若未走通 AI 决策，执行自主规则演进（生活费求助 / 设施消费 / 自主建造 / 升级 / 借贷协商 / 交流 / 巡视）
      if (tickLogs.length === 0) {
        await this.executeAutonomousFallback({
          actor,
          otherTeams,
          ticksUntilUpkeep,
          now,
          tickLogs,
          newChats,
          fallbackReason: aiFallbackReason,
          fallbackErrorCode: aiFallbackErrorCode
        })
      }

      // 5. 推进小镇日期并在达到每日回合数时执行生活开销结算
      this.meta.ticksInCurrentDay += 1
      if (this.meta.ticksInCurrentDay >= this.meta.economy.ticksPerDay) {
        await this.settleDailyUpkeep(now, tickLogs, newChats)
      }

      this.db?.saveMeta(this.meta, true)

      return {
        ok: true,
        data: {
          tickCount: this.meta.tickCount,
          actions: tickLogs,
          newChats,
          snapshot: this.buildSnapshot(),
          usedAi
        }
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      this.emit({ type: 'error', timestamp: Date.now(), message })
      return { ok: false, error: message }
    } finally {
      this.isTicking = false
      this.emit({
        type: 'tick_state',
        timestamp: Date.now(),
        isTicking: false,
        tickCount: this.meta.tickCount
      })
    }
  }

  async queryLogs(filter: TownLogFilter = {}): Promise<TownLogListResult> {
    await this.ensureReady()
    return this.db!.queryLogs(filter)
  }

  async reset(options: { keepConfig?: boolean } = {}): Promise<TownActionResult<TownSnapshot>> {
    await this.ensureReady()
    this.stopScheduler()
    this.db!.clearAll(Boolean(options.keepConfig))
    const loaded = this.db!.loadAll()
    this.meta = loaded.meta
    this.teams = new Map()
    this.buildings = new Map()
    this.logs = []
    this.chats = []
    this.exchanges = []
    await this.seedInitialTown()
    this.restartScheduler()
    const snapshot = this.buildSnapshot()
    this.emit({ type: 'snapshot', timestamp: Date.now(), snapshot })
    return { ok: true, data: snapshot }
  }

  private useFacility(params: {
    visitor: TownTeam
    building: TownBuilding
    reason: string
    aiGenerated: boolean
    now: number
  }): TownLogEntry | null {
    const { visitor, building, reason, aiGenerated, now } = params
    if (building.status === 'under_construction') return null
    const bp = TOWN_BUILDING_BLUEPRINTS[building.type]
    if (!bp || bp.category !== 'living') return null
    const fee = calculateFacilityFee(building)
    if (fee <= 0 || visitor.wallet.balance < fee) return null

    const owner = this.teams.get(building.ownerTeamId)

    visitor.wallet.balance = Math.round((visitor.wallet.balance - fee) * 100) / 100
    visitor.wallet.totalGoldSpent = Math.round((visitor.wallet.totalGoldSpent + fee) * 100) / 100
    visitor.targetPosition = { x: building.x, y: building.y }
    visitor.position = { x: building.x, y: building.y }
    visitor.currentBuildingId = building.id
    visitor.status = 'working'
    if (building.type === 'restaurant') {
      visitor.ateToday = true
      visitor.currentActivity = `在「${building.name}」就餐（-${fee} 金）`
    } else {
      visitor.currentActivity = `在「${building.name}」消费 ${fee} 金`
    }
    visitor.lastActiveAt = now
    this.refreshTeamSurvivalStatus(visitor)

    building.usageCount = (building.usageCount ?? 0) + 1
    building.totalRevenue = Math.round(((building.totalRevenue ?? 0) + fee) * 100) / 100
    building.updatedAt = now
    this.db?.upsertBuilding(building, true)
    this.db?.upsertTeam(visitor, true)

    let revenueText = ''
    if (owner && !owner.vanished && owner.id !== visitor.id) {
      owner.wallet.balance = Math.round((owner.wallet.balance + fee) * 100) / 100
      owner.wallet.totalGoldEarned = Math.round((owner.wallet.totalGoldEarned + fee) * 100) / 100
      owner.lastActiveAt = Math.max(owner.lastActiveAt, now)
      this.refreshTeamSurvivalStatus(owner)
      this.db?.upsertTeam(owner, true)
      this.emit({ type: 'team_updated', timestamp: now, team: structuredClone(owner) })
      revenueText = `，「${owner.name}」获益 +${fee} 构建金`
    }

    const log = this.recordLog({
      type: 'facility_use',
      actorTeamId: visitor.id,
      actorTeamName: visitor.name,
      participantTeamIds: owner && owner.id !== visitor.id ? [owner.id] : [],
      title: `付费使用了「${building.name}」`,
      detail: `${bp?.serviceName ?? bp?.label ?? building.type} · 支付 ${fee} 构建金${revenueText} · ${reason}`,
      amountGold: -fee,
      buildingId: building.id,
      buildingName: building.name,
      meta: { aiGenerated, fee }
    })

    this.emit({ type: 'building_upgraded', timestamp: now, building: structuredClone(building) })
    this.emit({ type: 'team_updated', timestamp: now, team: structuredClone(visitor) })
    return log
  }

  private performMandatoryMeal(
    team: TownTeam,
    now: number,
    tickLogs: TownLogEntry[]
  ): boolean {
    if (team.ateToday) return true

    const restaurants = Array.from(this.buildings.values()).filter(
      (b) => b.type === 'restaurant' && b.status !== 'under_construction'
    )

    // 情况 A：团队自己拥有餐馆，不能免费，按内部食材成本价（约 40%）付费就餐
    const ownRest = restaurants.find((b) => b.ownerTeamId === team.id)
    if (ownRest) {
      const ownCost = calculateOwnRestaurantMealCost(ownRest)
      if (team.wallet.balance < ownCost) return false
      team.wallet.balance = Math.round((team.wallet.balance - ownCost) * 100) / 100
      team.wallet.totalGoldSpent = Math.round((team.wallet.totalGoldSpent + ownCost) * 100) / 100
      team.ateToday = true
      team.targetPosition = { x: ownRest.x, y: ownRest.y }
      team.position = { x: ownRest.x, y: ownRest.y }
      team.currentBuildingId = ownRest.id
      team.status = 'working'
      team.currentActivity = `在自家「${ownRest.name}」就餐（-${ownCost} 金）`
      team.lastActiveAt = now
      this.refreshTeamSurvivalStatus(team)
      ownRest.usageCount = (ownRest.usageCount ?? 0) + 1
      ownRest.updatedAt = now
      this.db?.upsertBuilding(ownRest, true)
      this.db?.upsertTeam(team, true)

      const log = this.recordLog({
        type: 'facility_use',
        actorTeamId: team.id,
        actorTeamName: team.name,
        title: `在自家「${ownRest.name}」完成今日就餐`,
        detail: `每日必吃餐饮补给：自家经营餐馆享内部成本价，支出 ${ownCost} 构建金。`,
        amountGold: -ownCost,
        buildingId: ownRest.id,
        buildingName: ownRest.name,
        meta: { meal: true, ownDiscount: true, cost: ownCost }
      })
      tickLogs.push(log)
      this.emit({ type: 'building_upgraded', timestamp: now, building: structuredClone(ownRest) })
      this.emit({ type: 'team_updated', timestamp: now, team: structuredClone(team) })
      return true
    }

    // 情况 B：其他团队拥有餐馆，选择最实惠且付得起的就餐
    if (restaurants.length > 0) {
      const sorted = [...restaurants].sort(
        (a, b) => calculateFacilityFee(a) - calculateFacilityFee(b)
      )
      const affordable = sorted.find((r) => team.wallet.balance >= calculateFacilityFee(r))
      if (!affordable) return false
      const log = this.useFacility({
        visitor: team,
        building: affordable,
        reason: '完成每日必吃餐饮消费',
        aiGenerated: false,
        now
      })
      if (log) {
        tickLogs.push(log)
        return true
      }
      return false
    }

    // 情况 C：小镇尚无餐馆，购买基础口粮就餐
    if (team.wallet.balance < BASIC_TOWN_MEAL_COST) return false
    team.wallet.balance = Math.round((team.wallet.balance - BASIC_TOWN_MEAL_COST) * 100) / 100
    team.wallet.totalGoldSpent =
      Math.round((team.wallet.totalGoldSpent + BASIC_TOWN_MEAL_COST) * 100) / 100
    team.ateToday = true
    team.status = 'working'
    team.currentActivity = `购买基础口粮就餐（-${BASIC_TOWN_MEAL_COST} 金）`
    team.lastActiveAt = now
    this.refreshTeamSurvivalStatus(team)
    this.db?.upsertTeam(team, true)

    const log = this.recordLog({
      type: 'facility_use',
      actorTeamId: team.id,
      actorTeamName: team.name,
      title: '购买小镇基础口粮完成今日就餐',
      detail: `小镇暂无餐馆，花费 ${BASIC_TOWN_MEAL_COST} 构建金购买基础口粮维持生存。`,
      amountGold: -BASIC_TOWN_MEAL_COST,
      meta: { meal: true, basicRation: true }
    })
    tickLogs.push(log)
    this.emit({ type: 'team_updated', timestamp: now, team: structuredClone(team) })
    return true
  }

  private async settleDailyUpkeep(
    now: number,
    tickLogs: TownLogEntry[],
    newChats: TownChatRecord[]
  ): Promise<void> {
    const settledDay = this.meta.townDay
    const upkeep = Math.max(1, this.meta.economy.dailyUpkeepCost)
    this.meta.ticksInCurrentDay = 0
    this.meta.townDay += 1

    const activeTeams = Array.from(this.teams.values()).filter((t) => !t.vanished)

    // 先结算公共设施每日收益，再发放基础劳动收入，确保小镇建设持续运转
    for (const team of activeTeams) {
      const publicBuildings = Array.from(this.buildings.values()).filter(
        (b) =>
          b.status !== 'under_construction' &&
          b.ownerTeamId === team.id &&
          TOWN_BUILDING_BLUEPRINTS[b.type]?.category === 'public'
      )

      let totalPublicIncome = 0
      const details: string[] = []
      for (const b of publicBuildings) {
        const income = calculateFacilityDailyIncome(b)
        if (income <= 0) continue
        totalPublicIncome = Math.round((totalPublicIncome + income) * 100) / 100
        b.totalRevenue = Math.round(((b.totalRevenue ?? 0) + income) * 100) / 100
        b.updatedAt = now
        this.db?.upsertBuilding(b, true)
        this.emit({ type: 'building_upgraded', timestamp: now, building: structuredClone(b) })
        details.push(`${b.name}(+${income})`)
      }

      if (totalPublicIncome > 0) {
        team.wallet.balance = Math.round((team.wallet.balance + totalPublicIncome) * 100) / 100
        team.wallet.totalGoldEarned =
          Math.round((team.wallet.totalGoldEarned + totalPublicIncome) * 100) / 100
        this.refreshTeamSurvivalStatus(team)
        this.db?.upsertTeam(team, true)

        const incomeLog = this.recordLog({
          type: 'facility_income',
          actorTeamId: team.id,
          actorTeamName: team.name,
          title: `第 ${settledDay} 天公共设施收益 +${totalPublicIncome} 金`,
          detail: `来自公共设施：${details.join('、')}`,
          amountGold: totalPublicIncome,
          meta: { day: settledDay, publicCount: publicBuildings.length }
        })
        tickLogs.push(incomeLog)
        this.emit({ type: 'team_updated', timestamp: now, team: structuredClone(team) })
      }

      // 每日基础劳动收入（保障团队日常运转，不轻易消失）
      team.wallet.balance =
        Math.round((team.wallet.balance + DAILY_BASIC_WORK_INCOME) * 100) / 100
      team.wallet.totalGoldEarned =
        Math.round((team.wallet.totalGoldEarned + DAILY_BASIC_WORK_INCOME) * 100) / 100
      this.refreshTeamSurvivalStatus(team)
      this.db?.upsertTeam(team, false)
    }

    for (const team of activeTeams) {
      // 若尚未就餐或资金不足以支付开销，先尝试自动向富裕团队应急借款
      const mealNeeded = !team.ateToday ? BASIC_TOWN_MEAL_COST : 0
      const totalNeeded = mealNeeded + upkeep
      if (team.wallet.balance < totalNeeded) {
        const shortfall = Math.max(50, Math.ceil(totalNeeded - team.wallet.balance))
        const rescuers = activeTeams
          .filter(
            (peer) =>
              !peer.vanished &&
              peer.id !== team.id &&
              peer.wallet.balance >= shortfall + upkeep + BASIC_TOWN_MEAL_COST
          )
          .sort((a, b) => b.wallet.balance - a.wallet.balance)
        if (rescuers.length > 0) {
          await this.executeLoanNegotiation({
            purpose: 'upkeep',
            borrower: team,
            lender: rescuers[0],
            amount: shortfall,
            buildingName: '每日生活开销应急',
            buildingType: 'residence',
            buildingDescription: '日结资金紧张，申请应急周转以留在小镇继续建设。',
            requestMessage: `第 ${settledDay} 天日结资金紧张，还差 ${shortfall} 构建金，方便先借我们应急周转吗？`,
            useAi: false,
            now,
            tickLogs,
            newChats
          })
        }
      }

      // 必须先完成今日就餐（每天都必须吃，不能不吃）
      let ateOk = true
      if (!team.ateToday) {
        ateOk = this.performMandatoryMeal(team, now, tickLogs)
      }

      if (ateOk && team.wallet.balance >= upkeep) {
        team.wallet.balance = Math.round((team.wallet.balance - upkeep) * 100) / 100
        team.wallet.totalGoldSpent = Math.round((team.wallet.totalGoldSpent + upkeep) * 100) / 100
        team.missedUpkeepDays = 0
        team.ateToday = false

        // 日结后若有富余资金，自动按顺序偿还历史借款（向已消失债主的欠款自动核销）
        if (team.debts?.length) {
          const reserveAfterUpkeep = upkeep + BASIC_TOWN_MEAL_COST
          let surplus = Math.max(0, Math.floor(team.wallet.balance - reserveAfterUpkeep))
          const remainingDebts = []
          for (const debt of team.debts) {
            const lender = this.teams.get(debt.lenderId)
            if (!lender || lender.vanished) continue
            if (surplus <= 0) {
              remainingDebts.push(debt)
              continue
            }
            const repay = Math.min(debt.amount, surplus)
            if (repay > 0) {
              team.wallet.balance = Math.round((team.wallet.balance - repay) * 100) / 100
              team.wallet.totalGoldSpent = Math.round((team.wallet.totalGoldSpent + repay) * 100) / 100
              lender.wallet.balance = Math.round((lender.wallet.balance + repay) * 100) / 100
              lender.wallet.totalGoldEarned = Math.round((lender.wallet.totalGoldEarned + repay) * 100) / 100
              surplus -= repay
              debt.amount = Math.round((debt.amount - repay) * 100) / 100
              this.refreshTeamSurvivalStatus(lender)
              this.db?.upsertTeam(lender, true)
              this.emit({ type: 'team_updated', timestamp: now, team: structuredClone(lender) })
              const repayLog = this.recordLog({
                type: 'loan',
                actorTeamId: team.id,
                actorTeamName: team.name,
                participantTeamIds: [lender.id],
                title: `向「${lender.name}」偿还借款 ${repay} 构建金`,
                detail:
                  debt.amount > 0
                    ? `自动还款结算，剩余待还欠款 ${debt.amount} 构建金。`
                    : '该笔历史借款已全部结清！',
                amountGold: -repay,
                meta: { repayment: true, remainingDebt: debt.amount }
              })
              tickLogs.push(repayLog)
            }
            if (debt.amount > 0) {
              remainingDebts.push(debt)
            }
          }
          team.debts = remainingDebts
        }

        this.refreshTeamSurvivalStatus(team)
        team.currentActivity = `已缴纳第 ${settledDay} 天生活开销（-${upkeep} 金）`
        this.db?.upsertTeam(team, true)

        const log = this.recordLog({
          type: 'upkeep',
          actorTeamId: team.id,
          actorTeamName: team.name,
          title: `完成第 ${settledDay} 天生活开销结算`,
          detail: `含基础劳动收入 +${DAILY_BASIC_WORK_INCOME} 金，扣除基本生活开销 ${upkeep} 金，剩余 ${team.wallet.balance} 构建金。`,
          amountGold: -upkeep,
          meta: { day: settledDay, upkeep, workIncome: DAILY_BASIC_WORK_INCOME }
        })
        tickLogs.push(log)
        this.emit({ type: 'team_updated', timestamp: now, team: structuredClone(team) })
        continue
      }

      // 无法全额支付：进入连续欠费缓冲期（连续 3 天且至少保留 1 个团队才消失）
      team.wallet.balance = 0
      team.ateToday = false
      team.missedUpkeepDays = (team.missedUpkeepDays ?? 0) + 1
      const remainingActive = Array.from(this.teams.values()).filter((t) => !t.vanished).length

      if (team.missedUpkeepDays >= MAX_MISSED_UPKEEP_DAYS && remainingActive > 1) {
        team.vanished = true
        team.vanishedAt = now
        team.vanishedDay = settledDay
        team.survivalStatus = 'vanished'
        team.currentActivity = `连续 ${team.missedUpkeepDays} 天无力维持生活开销，已离开小镇`
        this.db?.upsertTeam(team, true)

        const log = this.recordLog({
          type: 'vanish',
          actorTeamId: team.id,
          actorTeamName: team.name,
          title: `「${team.name}」连续 ${team.missedUpkeepDays} 天无法维持开销已消失`,
          detail: `第 ${settledDay} 天基本开销需 ${upkeep} 构建金，经多次帮扶仍未能恢复收支平衡，被迫离开小镇。`,
          meta: { day: settledDay, upkeep, missedDays: team.missedUpkeepDays }
        })
        tickLogs.push(log)
        this.emit({ type: 'team_updated', timestamp: now, team: structuredClone(team) })
      } else {
        // 小镇低保帮扶缓冲，保住团队继续建设小镇
        team.wallet.balance = TOWN_RELIEF_STIPEND
        team.wallet.totalGoldEarned =
          Math.round((team.wallet.totalGoldEarned + TOWN_RELIEF_STIPEND) * 100) / 100
        team.survivalStatus = 'warning'
        team.currentActivity = `资金紧张，获小镇低保帮扶（欠费 ${team.missedUpkeepDays}/${MAX_MISSED_UPKEEP_DAYS} 天）`
        this.db?.upsertTeam(team, true)

        const log = this.recordLog({
          type: 'upkeep',
          actorTeamId: team.id,
          actorTeamName: team.name,
          title: `「${team.name}」资金紧张，获小镇低保帮扶 +${TOWN_RELIEF_STIPEND} 金`,
          detail: `第 ${settledDay} 天${!ateOk ? '餐费' : '生活开销'}缺口暂由小镇帮扶兜底（已连续欠费 ${team.missedUpkeepDays}/${MAX_MISSED_UPKEEP_DAYS} 天，继续改善收支即可留在小镇）。`,
          amountGold: TOWN_RELIEF_STIPEND,
          meta: {
            day: settledDay,
            relief: true,
            missedDays: team.missedUpkeepDays,
            maxMissedDays: MAX_MISSED_UPKEEP_DAYS
          }
        })
        tickLogs.push(log)
        this.emit({ type: 'team_updated', timestamp: now, team: structuredClone(team) })
      }
    }
  }

  private async executeLoanNegotiation(params: {
    purpose?: 'build' | 'upkeep'
    borrower: TownTeam
    lender: TownTeam
    amount: number
    buildingName: string
    buildingType: TownBuildingType
    buildingStyle?: TownBuildingStyle
    buildingDescription: string
    requestMessage: string
    useAi: boolean
    now: number
    tickLogs: TownLogEntry[]
    newChats: TownChatRecord[]
  }): Promise<void> {
    const {
      purpose = 'build',
      borrower,
      lender,
      buildingName,
      buildingType,
      buildingStyle,
      buildingDescription,
      requestMessage,
      useAi,
      now,
      tickLogs,
      newChats
    } = params
    const amount = Math.round(
      clampNumber(params.amount, 50, 50, TOWN_ECONOMY_LIMITS.maxLoanAmount) * 100
    ) / 100
    const blueprint = TOWN_BUILDING_BLUEPRINTS[buildingType]

    let accepted = false
    let replyText = ''

    if (lender.wallet.balance < amount) {
      accepted = false
      replyText = `抱歉啦，我们这边目前只有 ${lender.wallet.balance} 构建金，暂时凑不够 ${amount} 借给你们。`
    } else {
      if (useAi && this.meta.simulation.allowAiDecisions) {
        const evalRes = await evaluateLoanRequest({
          purpose,
          lenderTeam: lender,
          borrowerTeam: borrower,
          amount,
          buildingName,
          buildingType,
          buildingDescription,
          requestMessage,
          buildings: Array.from(this.buildings.values()),
          profileId: this.meta.simulation.aiProfileId
        })
        if (evalRes.ok && typeof evalRes.accept === 'boolean' && evalRes.reply) {
          accepted = evalRes.accept
          replyText = evalRes.reply
        }
      }

      if (!replyText) {
        const remaining = lender.wallet.balance - amount
        const hasPriorDebt = (borrower.debts ?? []).some(
          (d) => d.lenderId === lender.id && d.amount > 0
        )
        const baseProb = remaining >= 400 ? 0.65 : remaining >= 120 ? 0.4 : 0.15
        const acceptProb = Math.max(0.05, baseProb - (hasPriorDebt ? 0.25 : 0))
        accepted = Math.random() < acceptProb
        if (accepted) {
          const acceptReplies = [
            `没问题！${amount} 构建金先借给你们周转，期待「${buildingName}」早日落成！`,
            `小镇建设大家一起出力，这 ${amount} 构建金拿去用吧，回头完工记得叫我们参观。`,
            `好想法！支持你们建「${buildingName}」，先转你们 ${amount} 构建金。`
          ]
          replyText = acceptReplies[Math.floor(Math.random() * acceptReplies.length)]
        } else {
          const rejectReplies = [
            `不好意思，我们近期也在攒钱扩建自己的项目，暂时不太方便出借 ${amount} 构建金。`,
            `这次先婉拒啦，我们手里得留点应急储备金，等下次 Token 到账再支援你们！`,
            `项目挺有意思，不过我们账上紧巴巴的，这笔 ${amount} 构建金暂时借不了。`
          ]
          replyText = rejectReplies[Math.floor(Math.random() * rejectReplies.length)]
        }
      }
    }

    const chatId = `chat-${randomUUID().slice(0, 10)}`
    const reply: TownChatReply = {
      id: `rep-${randomUUID().slice(0, 8)}`,
      teamId: lender.id,
      teamName: lender.name,
      content: replyText,
      timestamp: now + 1
    }

    const chat: TownChatRecord = {
      id: chatId,
      kind: 'loan_request',
      loan: {
        amount,
        purpose,
        targetBuildingName: buildingName,
        targetBuildingType: buildingType,
        lenderTeamId: lender.id,
        lenderTeamName: lender.name,
        status: accepted ? 'accepted' : 'rejected',
        reason: replyText
      },
      fromTeamId: borrower.id,
      fromTeamName: borrower.name,
      toTeamIds: [lender.id],
      toTeamNames: [lender.name],
      topic:
        purpose === 'upkeep'
          ? `求助借用 ${amount} 构建金维持每日生活开销`
          : `借用 ${amount} 构建金筹建「${buildingName}」`,
      content: requestMessage,
      replies: [reply],
      aiGenerated: useAi,
      timestamp: now
    }

    this.chats.unshift(chat)
    if (this.chats.length > MAX_MEMORY_CHATS) {
      this.chats.length = MAX_MEMORY_CHATS
    }
    this.db?.upsertChat(chat, true)
    newChats.push(chat)
    this.emit({ type: 'chat_added', timestamp: now, chat: structuredClone(chat) })

    borrower.stats.chatsSent += 1
    borrower.lastActiveAt = now
    lender.lastActiveAt = Math.max(lender.lastActiveAt, now)

    if (accepted) {
      lender.wallet.balance = Math.round((lender.wallet.balance - amount) * 100) / 100
      borrower.wallet.balance = Math.round((borrower.wallet.balance + amount) * 100) / 100
      borrower.debts ??= []
      const existingDebt = borrower.debts.find((d) => d.lenderId === lender.id)
      if (existingDebt) {
        existingDebt.amount = Math.round((existingDebt.amount + amount) * 100) / 100
      } else {
        borrower.debts.push({
          lenderId: lender.id,
          lenderName: lender.name,
          amount,
          createdAt: now
        })
      }
      lender.status = 'chatting'
      lender.currentActivity = `出借 ${amount} 金支持「${borrower.name}」`
      borrower.status = 'building'
      borrower.currentActivity =
        purpose === 'upkeep'
          ? `向「${lender.name}」借到 ${amount} 金应急生活`
          : `向「${lender.name}」借到 ${amount} 金，准备开工`

      this.db?.upsertTeam(lender, true)
      this.db?.upsertTeam(borrower, true)

      const loanLog = this.recordLog({
        type: 'loan',
        actorTeamId: borrower.id,
        actorTeamName: borrower.name,
        participantTeamIds: [lender.id],
        title: `向「${lender.name}」成功借到 ${amount} 构建金`,
        detail: `${
          purpose === 'upkeep'
            ? '用途：维持每日生活开销'
            : `计划建造「${buildingName}」（${blueprint.label}）`
        } · 对方回应：${replyText}`,
        amountGold: amount,
        chatId: chat.id,
        meta: { accepted: true, purpose, targetBuildingName: buildingName, aiGenerated: useAi }
      })
      tickLogs.push(loanLog)

      this.emit({ type: 'team_updated', timestamp: now, team: structuredClone(lender) })
      this.emit({ type: 'team_updated', timestamp: now, team: structuredClone(borrower) })

      // 借到资金后，如果是为了建造设施且余额足够首付材料费且有空地，立即开工
      if (purpose === 'build') {
        const cost = blueprint.baseCost
        const materialCost = Math.round(cost * 0.75)
        if (borrower.wallet.balance >= materialCost) {
          const plot = this.findFreePlot(blueprint.defaultSize, borrower.position)
          if (plot) {
            const buildRes = await this.build(
              {
                teamId: borrower.id,
                name: buildingName,
                type: buildingType,
                style: buildingStyle ?? blueprint.defaultStyle,
                x: plot.x,
                y: plot.y,
                cost,
                description: buildingDescription
              },
              { aiGenerated: useAi }
            )
            if (buildRes.ok && this.logs[0]) {
              tickLogs.push(this.logs[0])
            }
          }
        }
      }
    } else {
      lender.status = 'chatting'
      lender.currentActivity = `婉拒了「${borrower.name}」的借款请求`
      borrower.status = 'chatting'
      borrower.currentActivity = `向「${lender.name}」借款被婉拒，继续攒钱`

      this.db?.upsertTeam(lender, false)
      this.db?.upsertTeam(borrower, false)

      const loanLog = this.recordLog({
        type: 'loan',
        actorTeamId: borrower.id,
        actorTeamName: borrower.name,
        participantTeamIds: [lender.id],
        title: `向「${lender.name}」借用 ${amount} 构建金被婉拒`,
        detail: `${
          purpose === 'upkeep'
            ? '用途：维持每日生活开销'
            : `计划建造「${buildingName}」（${blueprint.label}）`
        } · 对方回应：${replyText}`,
        chatId: chat.id,
        meta: { accepted: false, purpose, targetBuildingName: buildingName, aiGenerated: useAi }
      })
      tickLogs.push(loanLog)

      this.emit({ type: 'team_updated', timestamp: now, team: structuredClone(lender) })
      this.emit({ type: 'team_updated', timestamp: now, team: structuredClone(borrower) })
    }
  }

  private async executeAutonomousFallback(params: {
    actor: TownTeam
    otherTeams: TownTeam[]
    ticksUntilUpkeep: number
    now: number
    tickLogs: TownLogEntry[]
    newChats: TownChatRecord[]
    fallbackReason?: string
    fallbackErrorCode?: string
  }): Promise<void> {
    const {
      actor,
      otherTeams,
      ticksUntilUpkeep,
      now,
      tickLogs,
      newChats,
      fallbackReason,
      fallbackErrorCode
    } = params
    const dailyUpkeep = this.meta.economy.dailyUpkeepCost
    const safetyReserve = dailyUpkeep + BASIC_TOWN_MEAL_COST
    const allTypes = Object.keys(TOWN_BUILDING_BLUEPRINTS) as TownBuildingType[]
    const ownedBuildings = Array.from(this.buildings.values()).filter(
      (b) => b.ownerTeamId === actor.id
    )
    const completedOwnedBuildings = ownedBuildings.filter(
      (b) => b.status !== 'under_construction'
    )
    const otherBuildings = Array.from(this.buildings.values()).filter(
      (b) => b.status !== 'under_construction' && b.ownerTeamId !== actor.id
    )
    const constructionSites = Array.from(this.buildings.values()).filter(
      (b) => b.status === 'under_construction'
    )
    const affordableTypes = allTypes.filter(
      (t) => TOWN_BUILDING_BLUEPRINTS[t].baseCost <= actor.wallet.balance - safetyReserve
    )
    const upgradableBuildings = completedOwnedBuildings.filter(
      (b) =>
        b.level < b.maxLevel &&
        calculateUpgradeCost(b, this.meta.economy.upgradeCostMultiplier) <=
          actor.wallet.balance - safetyReserve
    )

    const buildingPrefixes = ['晨曦', '星澜', '青岚', '云栖', '微光', '启程', '流风', '筑梦', '知行', '澄明']
    const makeBuildingIdea = (type: TownBuildingType) => {
      const bp = TOWN_BUILDING_BLUEPRINTS[type]
      const prefix = buildingPrefixes[Math.floor(Math.random() * buildingPrefixes.length)]
      return {
        name: `${prefix}${bp.label}`,
        description:
          bp.category === 'public'
            ? `由「${actor.name}」建造的公共设施，每天日结产出稳定构建金收益。`
            : `由「${actor.name}」建造的生活设施，其他团队使用「${bp.serviceName}」需支付构建金。`
      }
    }

    // -0.3 若小镇有施工中的工地，资金紧张的团队优先打工赚工资，其余团队高概率参与施工
    const isStruggling =
      actor.survivalStatus === 'warning' || (actor.missedUpkeepDays ?? 0) > 0
    if (constructionSites.length > 0 && (isStruggling || Math.random() < 0.72)) {
      const eligible = constructionSites.filter((b) => {
        if (b.ownerTeamId === actor.id) return true
        const owner = this.teams.get(b.ownerTeamId)
        return Boolean(
          !owner || owner.vanished || owner.wallet.balance >= (b.wagePerStep ?? 100)
        )
      })
      if (eligible.length > 0) {
        const paidSites = eligible.filter((b) => b.ownerTeamId !== actor.id)
        const pool = isStruggling && paidSites.length > 0 ? paidSites : eligible
        const picked = pool[Math.floor(Math.random() * pool.length)]
        const isPeer = picked.ownerTeamId !== actor.id
        const worked = this.workOnConstruction({
          worker: actor,
          building: picked,
          note: isPeer ? '应雇主邀请前来协助施工' : '推进自家新建筑施工进度',
          aiGenerated: false,
          now,
          tickLogs
        })
        if (worked) return
      }
    }

    // -0.2 每日必吃餐饮：尚未就餐时，优先在白天主动去已竣工餐馆吃饭
    const hasRestaurant = Array.from(this.buildings.values()).some(
      (b) => b.type === 'restaurant' && b.status !== 'under_construction'
    )
    const hasRestaurantSite = Array.from(this.buildings.values()).some(
      (b) => b.type === 'restaurant'
    )
    if (!actor.ateToday && hasRestaurant && (ticksUntilUpkeep <= 2 || Math.random() < 0.55)) {
      if (this.performMandatoryMeal(actor, now, tickLogs)) {
        return
      }
    }

    // -0.1 若小镇尚无餐馆（含施工中）且余额充足，优先筹建第一座餐馆赚取全镇饭钱
    if (
      !hasRestaurantSite &&
      actor.wallet.balance >= TOWN_BUILDING_BLUEPRINTS.restaurant.baseCost + safetyReserve &&
      Math.random() < 0.75
    ) {
      const bp = TOWN_BUILDING_BLUEPRINTS.restaurant
      const plot = this.findFreePlot(bp.defaultSize, actor.position)
      if (plot) {
        const idea = makeBuildingIdea('restaurant')
        const res = await this.build(
          {
            teamId: actor.id,
            name: idea.name,
            type: 'restaurant',
            style: bp.defaultStyle,
            x: plot.x,
            y: plot.y,
            cost: bp.baseCost,
            description: idea.description
          },
          { aiGenerated: false }
        )
        if (res.ok && this.logs[0]) {
          tickLogs.push(this.logs[0])
          return
        }
      }
    }

    // 0. 生存危急：若余额不足以支付每日生活开销，优先向余额充足的团队发起应急借款
    if (actor.wallet.balance < dailyUpkeep && otherTeams.length > 0) {
      const shortfall = Math.max(50, Math.ceil(dailyUpkeep - actor.wallet.balance))
      const rescuers = otherTeams
        .filter((peer) => peer.wallet.balance >= shortfall + dailyUpkeep)
        .sort((a, b) => b.wallet.balance - a.wallet.balance)
      if (rescuers.length > 0) {
        await this.executeLoanNegotiation({
          purpose: 'upkeep',
          borrower: actor,
          lender: rescuers[0],
          amount: shortfall,
          buildingName: '每日生活开销应急',
          buildingType: 'residence',
          buildingDescription: '用于支付每日基本生活开销，避免团队从小镇消失。',
          requestMessage: `我们账上只剩 ${actor.wallet.balance} 构建金，距第 ${this.meta.townDay} 天结算还差 ${shortfall} 金，能不能先救急借我们一下？`,
          useAi: false,
          now,
          tickLogs,
          newChats
        })
        if (tickLogs.length > 0) return
      }
    }

    // 0.5 付费使用其他团队建造的生活类设施（为设施所有者带来按次营收）
    const usablePeerBuildings = otherBuildings.filter(
      (b) =>
        TOWN_BUILDING_BLUEPRINTS[b.type]?.category === 'living' &&
        actor.wallet.balance >= calculateFacilityFee(b) + safetyReserve
    )
    if (usablePeerBuildings.length > 0 && Math.random() < 0.38) {
      const chosen =
        usablePeerBuildings[Math.floor(Math.random() * usablePeerBuildings.length)]
      const bp = TOWN_BUILDING_BLUEPRINTS[chosen.type]
      const visitLog = this.useFacility({
        visitor: actor,
        building: chosen,
        reason: `体验「${bp?.serviceName ?? chosen.name}」并支持小镇设施运转`,
        aiGenerated: false,
        now
      })
      if (visitLog) {
        tickLogs.push(visitLog)
        return
      }
    }

    // 1. 余额足够且有空地时，高概率自主建造新设施
    const buildChance = ownedBuildings.length < 3 ? 0.65 : 0.4
    if (affordableTypes.length > 0 && Math.random() < buildChance) {
      const chosenType = affordableTypes[Math.floor(Math.random() * affordableTypes.length)]
      const bp = TOWN_BUILDING_BLUEPRINTS[chosenType]
      const plot = this.findFreePlot(bp.defaultSize, actor.position)
      if (plot) {
        const idea = makeBuildingIdea(chosenType)
        const res = await this.build(
          {
            teamId: actor.id,
            name: idea.name,
            type: chosenType,
            style: bp.defaultStyle,
            x: plot.x,
            y: plot.y,
            cost: bp.baseCost,
            description: idea.description
          },
          { aiGenerated: false }
        )
        if (res.ok && this.logs[0]) {
          tickLogs.push(this.logs[0])
          return
        }
      }
    }

    // 2. 有可升级建筑且余额足够时，尝试自主升级
    if (upgradableBuildings.length > 0 && Math.random() < 0.35) {
      const target = upgradableBuildings[Math.floor(Math.random() * upgradableBuildings.length)]
      const res = await this.upgrade(
        {
          buildingId: target.id,
          teamId: actor.id,
          note: `由「${actor.name}」自主筹资扩建升级`
        },
        { aiGenerated: false }
      )
      if (res.ok && this.logs[0]) {
        tickLogs.push(this.logs[0])
        return
      }
    }

    // 3. 想建建筑但余额不足时，尝试向余额充足的其他团队借用构建金（对方可能同意或婉拒）
    const unaffordableTypes = allTypes.filter(
      (t) => TOWN_BUILDING_BLUEPRINTS[t].baseCost > actor.wallet.balance
    )
    if (unaffordableTypes.length > 0 && otherTeams.length > 0 && Math.random() < 0.6) {
      const desiredType = unaffordableTypes[Math.floor(Math.random() * unaffordableTypes.length)]
      const bp = TOWN_BUILDING_BLUEPRINTS[desiredType]
      const shortfall = Math.max(50, Math.ceil(bp.baseCost - actor.wallet.balance))
      const candidates = otherTeams
        .filter((peer) => peer.wallet.balance >= shortfall + 150)
        .sort((a, b) => b.wallet.balance - a.wallet.balance)

      if (candidates.length > 0) {
        const lender = candidates[0]
        const idea = makeBuildingIdea(desiredType)
        await this.executeLoanNegotiation({
          borrower: actor,
          lender,
          amount: shortfall,
          buildingName: idea.name,
          buildingType: desiredType,
          buildingStyle: bp.defaultStyle,
          buildingDescription: idea.description,
          requestMessage: `我们正计划新建「${idea.name}」（${bp.label}，总造价 ${bp.baseCost}），还差 ${shortfall} 构建金，方便先借我们周转一下吗？`,
          useAi: false,
          now,
          tickLogs,
          newChats
        })
        if (tickLogs.length > 0) return
      }
    }

    // 4. 自主发起团队交流（并附带对方简短回应）
    if (otherTeams.length > 0 && Math.random() < 0.45) {
      const peer = otherTeams[Math.floor(Math.random() * otherTeams.length)]
      const topics = [
        {
          topic: '小镇规划交流',
          content: `我们刚刚盘点了手头 ${actor.wallet.balance} 构建金，打算近期继续添置新建筑，你们最近有什么建设计划？`,
          reply: `我们也一直在留意空地块，准备攒够构建金就开工，到时候互相照应！`
        },
        {
          topic: '建造经验分享',
          content: `感觉把建筑集中在主干道附近整个小镇会更热闹，后续升级也能提升不少氛围。`,
          reply: `赞同！广场周边确实适合布置公共设施，我们下次选址也参考这个思路。`
        },
        {
          topic: '资金互助约定',
          content: `大家要是哪天差一点构建金开工，随时可以在广场打个招呼，我们有余量的话会酌情支援。`,
          reply: `太靠谱了，互相周转才能让小镇建设越来越快！`
        }
      ]
      const picked = topics[Math.floor(Math.random() * topics.length)]
      const chatRes = await this.sendChat(
        {
          fromTeamId: actor.id,
          toTeamIds: [peer.id],
          topic: picked.topic,
          content: picked.content
        },
        { aiGenerated: false }
      )
      if (chatRes.ok && chatRes.data) {
        await this.replyChat({
          chatId: chatRes.data.id,
          teamId: peer.id,
          content: picked.reply
        })
        newChats.push(chatRes.data)
        if (this.logs[0]) tickLogs.push(this.logs[0])
        return
      }
    }

    // 5. 兜底巡视
    const nextPos = this.pickRandomPosition()
    actor.targetPosition = nextPos
    actor.position = nextPos
    actor.status = 'wandering'
    actor.lastActiveAt = now
    actor.currentActivity = '正在考察新地块规划'
    this.db?.upsertTeam(actor, false)

    const entry = this.recordLog({
      type: 'activity',
      actorTeamId: actor.id,
      actorTeamName: actor.name,
      title: '考察地块与规划',
      detail:
        fallbackReason ??
        `团队巡视至 (${nextPos.x}, ${nextPos.y})，当前可用构建金 ${actor.wallet.balance}。`,
      meta: {
        fallback: true,
        ...(fallbackErrorCode ? { errorCode: fallbackErrorCode } : {})
      }
    })
    tickLogs.push(entry)
    this.emit({ type: 'team_updated', timestamp: now, team: structuredClone(actor) })
  }

  private restartScheduler(): void {
    this.stopScheduler()
    if (!this.meta.simulation.autoEvolve) return
    const intervalMs = Math.max(10, this.meta.simulation.intervalSeconds) * 1000
    this.initialTickTimer = setTimeout(() => {
      this.initialTickTimer = undefined
      if (!this.isTicking && this.meta.simulation.autoEvolve) {
        void this.triggerTick()
      }
    }, 4000)
    this.tickTimer = setInterval(() => {
      if (!this.isTicking) {
        void this.triggerTick()
      }
    }, intervalMs)
  }

  private stopScheduler(): void {
    if (this.initialTickTimer) {
      clearTimeout(this.initialTickTimer)
      this.initialTickTimer = undefined
    }
    if (this.tickTimer) {
      clearInterval(this.tickTimer)
      this.tickTimer = undefined
    }
  }
}

export const agentTownService = new AgentTownService()

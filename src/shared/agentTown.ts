/**
 * Agent 小镇跨进程共享类型与领域模型
 *
 * 与 `src/shared/agent.ts` 的团队/工作台标识保持兼容：
 * - `teamId` 对应 `AgentTeam.id`（未归属团队的任务可归入 `UNASSIGNED_TEAM_ID`）
 * - `spaceId` / `jobId` / `cursorAt` 分别对应 `AgentCall.spaceId` / `AgentCall.jobId` / `AgentCall.at`
 *
 * 本文件保持零外部导入，避免跨进程或模块间循环依赖。
 */

// ---------------------------------------------------------------------------
// 1. 基础几何与地图网格
// ---------------------------------------------------------------------------

export interface TownGridSize {
  cols: number
  rows: number
}

export interface TownPosition {
  x: number
  y: number
}

export interface TownFootprint {
  width: number
  height: number
}

export const DEFAULT_TOWN_GRID: TownGridSize = {
  cols: 24,
  rows: 16
}

/** 工作台调用无法匹配到具体团队时的默认兜底团队 ID */
export const UNASSIGNED_TEAM_ID = '__town_unassigned__'

// ---------------------------------------------------------------------------
// 2. 经济与 Token 兑换模型
// ---------------------------------------------------------------------------

/** Token 兑换构建金汇率与经济参数配置 */
export interface TownEconomyConfig {
  /** 每消耗 N 个 Token */
  tokensPerUnit: number
  /** 可兑换 M 枚构建金 */
  goldPerUnit: number
  /** 单次触发结算的最小起兑 Token 数 */
  minExchangeTokens: number
  /** 建筑每次升级的造价倍率（基于当前等级基准成本） */
  upgradeCostMultiplier: number
  /** 每个团队每日基本生活开销（构建金） */
  dailyUpkeepCost: number
  /** 小镇每天包含的演进回合数 */
  ticksPerDay: number
  updatedAt: number
}

export const DEFAULT_TOWN_ECONOMY: TownEconomyConfig = {
  tokensPerUnit: 1000,
  goldPerUnit: 100,
  minExchangeTokens: 100,
  upgradeCostMultiplier: 1.5,
  dailyUpkeepCost: 180,
  ticksPerDay: 6,
  updatedAt: 0
}

/** 经济参数、建筑造价与单笔借款的合理边界限制 */
export const TOWN_ECONOMY_LIMITS = {
  tokensPerUnit: { min: 100, max: 100_000 },
  goldPerUnit: { min: 1, max: 500 },
  minExchangeTokens: { min: 100, max: 50_000 },
  upgradeCostMultiplier: { min: 1.1, max: 2.5 },
  dailyUpkeepCost: { min: 20, max: 600 },
  ticksPerDay: { min: 3, max: 30 },
  buildingCost: { min: 1000, max: 6000 },
  maxLoanAmount: 2000
} as const

/** 单个团队在小镇中的构建金钱包与累计统计 */
export interface TownTeamWallet {
  /** 兼容 AgentTeam.id */
  teamId: string
  /** 当前可用构建金余额 */
  balance: number
  /** 累计从工作台同步到的 Token 消耗总数 */
  totalTokensConsumed: number
  /** 累计已完成兑换的 Token 总数 */
  totalTokensExchanged: number
  /** 尚未达到起兑阈值、待累计兑换的 Token 余数 */
  pendingTokens: number
  /** 累计获得的构建金总量 */
  totalGoldEarned: number
  /** 累计用于建造/升级支出的构建金总量 */
  totalGoldSpent: number
  lastExchangedAt?: number
}

/** 幂等 Token -> 构建金兑换流水记录 */
export interface TownExchangeRecord {
  id: string
  /** 幂等键，防止同一批 AgentCall 重复结算 */
  idempotencyKey: string
  teamId: string
  teamName: string
  /** 关联工作台空间 ID（兼容 AgentCall.spaceId） */
  spaceId?: string
  /** 关联工作台任务 ID（兼容 AgentCall.jobId） */
  jobId?: string
  /** 本次兑换消耗的 Token 数 */
  tokens: number
  /** 本次兑换发放的构建金数 */
  gold: number
  /** 结算当时的汇率快照 */
  rateSnapshot: Pick<TownEconomyConfig, 'tokensPerUnit' | 'goldPerUnit'>
  /** 本次流水聚合的 AgentCall 条数 */
  sourceCallCount: number
  /** 本次流水覆盖的最新 AgentCall.at 时间戳 */
  cursorAt?: number
  createdAt: number
}

/** 经济同步游标状态（供持久化与幂等结算使用） */
export interface TownExchangeCursor {
  lastProcessedAt: number
  processedKeys: string[]
  /** 各团队尚未达到最小起兑阈值的 Token 结转 */
  teamCarryoverTokens: Record<string, number>
}

// ---------------------------------------------------------------------------
// 3. 团队与小镇居民模型
// ---------------------------------------------------------------------------

/** 小镇居民/团队当前行为状态 */
export type TownResidentStatus = 'working' | 'building' | 'chatting' | 'wandering'

/** 小镇团队生存状态 */
export type TownSurvivalStatus = 'healthy' | 'warning' | 'vanished'

/** 从 AgentRole 提炼的轻量角色简介 */
export interface TownRoleSummary {
  name: string
  engine: string
  readOnly?: boolean
}

/** 团队借贷债务记录 */
export interface TownDebtRecord {
  lenderId: string
  lenderName: string
  amount: number
  createdAt: number
}

export interface TownTeamStats {
  buildingsBuilt: number
  upgradesDone: number
  chatsSent: number
}

/** 小镇中的 AI 团队（居民）模型 */
export interface TownTeam {
  /** 兼容 AgentTeam.id */
  id: string
  name: string
  /** 团队/角色简介 */
  description: string
  /** 视觉标识主色（十六进制，如 #38bdf8） */
  color: string
  /** 视觉头像标识（Emoji 或短符号） */
  avatar: string
  /** 是否为系统内置兜底团队 */
  isBuiltin?: boolean
  roleCount: number
  roles: TownRoleSummary[]
  /** 当前在小镇网格上的坐标 */
  position: TownPosition
  /** 移动目标坐标（用于前端平滑过渡） */
  targetPosition?: TownPosition
  status: TownResidentStatus
  /** 当前正在进行的活动简述 */
  currentActivity?: string
  /** 当前关联/驻留的建筑 ID */
  currentBuildingId?: string
  wallet: TownTeamWallet
  stats: TownTeamStats
  /** 生存状态：稳定 / 资金预警 / 已消失 */
  survivalStatus?: TownSurvivalStatus
  /** 今日是否已完成必吃餐饮 */
  ateToday?: boolean
  /** 连续未能支付每日生活开销的天数 */
  missedUpkeepDays?: number
  /** 当前尚未偿还的团队借款清单 */
  debts?: TownDebtRecord[]
  /** 是否因无法维持基本生活开销而从城镇消失 */
  vanished?: boolean
  vanishedAt?: number
  vanishedDay?: number
  lastActiveAt: number
  syncedFromWorkbenchAt?: number
}

// ---------------------------------------------------------------------------
// 4. 建筑模型
// ---------------------------------------------------------------------------

/** 小镇建筑类型 */
export type TownBuildingType =
  | 'workshop'
  | 'library'
  | 'plaza'
  | 'lab'
  | 'residence'
  | 'landmark'
  | 'garden'
  | 'market'
  | 'restaurant'

/** 建筑视觉风格 */
export type TownBuildingStyle = 'minimal' | 'cyber' | 'classic' | 'eco' | 'industrial' | 'arcane'

/** 建筑施工状态 */
export type TownBuildingStatus = 'under_construction' | 'completed'

/** 参与建筑施工的 Agent 团队贡献记录 */
export interface TownBuilderContribution {
  teamId: string
  teamName: string
  steps: number
  earned: number
}

/** 小镇建筑实体 */
export interface TownBuilding {
  id: string
  name: string
  type: TownBuildingType
  style: TownBuildingStyle
  icon: string
  /** 左上角网格 X 坐标 */
  x: number
  /** 左上角网格 Y 坐标 */
  y: number
  /** 占地尺寸（网格单位） */
  size: TownFootprint
  /** 当前等级（从 1 开始） */
  level: number
  maxLevel: number
  /** 初始建造造价（构建金） */
  cost: number
  /** 含历史升级在内的累计投入（构建金） */
  totalInvested: number
  /** 归属团队 ID（兼容 AgentTeam.id） */
  ownerTeamId: string
  ownerTeamName: string
  /** 建造创意与用途描述 */
  description: string
  /** 是否由 AI 团队自主决策生成 */
  aiGenerated?: boolean
  /** 设施被其他团队使用的累计次数 */
  usageCount?: number
  /** 设施累计收取的构建金营收 */
  totalRevenue?: number
  /** 施工状态（缺省视为已竣工） */
  status?: TownBuildingStatus
  /** 若处于扩建升级施工中，记录目标等级 */
  pendingLevel?: number
  /** 当前施工进度（步数） */
  buildProgress?: number
  /** 竣工所需总施工步数 */
  buildRequired?: number
  /** 每次协助施工由发起方支付给施工团队的工资 */
  wagePerStep?: number
  /** 参与施工的团队贡献记录 */
  builders?: TownBuilderContribution[]
  createdAt: number
  updatedAt: number
}

/** 设施经济分类：公共设施每日产出收益 / 生活设施按次向使用方收费 */
export type TownFacilityCategory = 'public' | 'living'

/** 建筑类型蓝图（默认值与 UI/AI 参考元数据） */
export interface TownBuildingBlueprint {
  type: TownBuildingType
  label: string
  icon: string
  defaultSize: TownFootprint
  baseCost: number
  defaultStyle: TownBuildingStyle
  /** 设施分类：public(公共设施-每日收益) / living(生活设施-按次收费) */
  category: TownFacilityCategory
  /** 设施提供的服务名称 */
  serviceName: string
  /** 公共设施 1 级时的每日固定收益（构建金） */
  baseDailyIncome: number
  /** 生活设施 1 级时的单次使用收费（构建金） */
  baseFee: number
}

export const TOWN_BUILDING_BLUEPRINTS: Record<TownBuildingType, TownBuildingBlueprint> = {
  workshop: {
    type: 'workshop',
    label: '工坊',
    icon: '🛠️',
    defaultSize: { width: 2, height: 2 },
    baseCost: 1600,
    defaultStyle: 'industrial',
    category: 'living',
    serviceName: '工具锻造与维修',
    baseDailyIncome: 0,
    baseFee: 130
  },
  library: {
    type: 'library',
    label: '图书馆',
    icon: '📚',
    defaultSize: { width: 2, height: 2 },
    baseCost: 2400,
    defaultStyle: 'classic',
    category: 'public',
    serviceName: '知识检索与研习',
    baseDailyIncome: 280,
    baseFee: 0
  },
  plaza: {
    type: 'plaza',
    label: '广场',
    icon: '🏛️',
    defaultSize: { width: 3, height: 2 },
    baseCost: 2000,
    defaultStyle: 'minimal',
    category: 'public',
    serviceName: '公共集会与交流',
    baseDailyIncome: 220,
    baseFee: 0
  },
  lab: {
    type: 'lab',
    label: '实验室',
    icon: '🧪',
    defaultSize: { width: 2, height: 2 },
    baseCost: 2800,
    defaultStyle: 'cyber',
    category: 'living',
    serviceName: '前沿技术服务',
    baseDailyIncome: 0,
    baseFee: 220
  },
  residence: {
    type: 'residence',
    label: '居所',
    icon: '🏡',
    defaultSize: { width: 2, height: 1 },
    baseCost: 1200,
    defaultStyle: 'eco',
    category: 'living',
    serviceName: '旅舍休憩与补给',
    baseDailyIncome: 0,
    baseFee: 90
  },
  landmark: {
    type: 'landmark',
    label: '地标',
    icon: '🗼',
    defaultSize: { width: 2, height: 2 },
    baseCost: 3800,
    defaultStyle: 'arcane',
    category: 'public',
    serviceName: '城市地标与观光',
    baseDailyIncome: 460,
    baseFee: 0
  },
  garden: {
    type: 'garden',
    label: '花园',
    icon: '🌿',
    defaultSize: { width: 2, height: 1 },
    baseCost: 1000,
    defaultStyle: 'eco',
    category: 'public',
    serviceName: '生态绿化与减压',
    baseDailyIncome: 120,
    baseFee: 0
  },
  market: {
    type: 'market',
    label: '市集',
    icon: '🏪',
    defaultSize: { width: 2, height: 2 },
    baseCost: 1800,
    defaultStyle: 'classic',
    category: 'living',
    serviceName: '日常物资采买',
    baseDailyIncome: 0,
    baseFee: 150
  },
  restaurant: {
    type: 'restaurant',
    label: '餐馆',
    icon: '🍜',
    defaultSize: { width: 2, height: 2 },
    baseCost: 1400,
    defaultStyle: 'classic',
    category: 'living',
    serviceName: '每日餐饮补给',
    baseDailyIncome: 0,
    baseFee: 110
  }
}

// ---------------------------------------------------------------------------
// 5. 日志与团队交流模型
// ---------------------------------------------------------------------------

/** 小镇全量行为日志类型 */
export type TownLogType =
  | 'token_exchange'
  | 'build'
  | 'construct'
  | 'upgrade'
  | 'facility_income'
  | 'facility_use'
  | 'chat'
  | 'loan'
  | 'upkeep'
  | 'vanish'
  | 'activity'

/** 小镇行为日志条目 */
export interface TownLogEntry {
  id: string
  type: TownLogType
  timestamp: number
  /** 发起/主体团队 ID */
  actorTeamId: string
  actorTeamName: string
  /** 参与互动的其他团队 ID 列表 */
  participantTeamIds?: string[]
  title: string
  detail: string
  /** 关联构建金变动（正数为获得，负数为支出） */
  amountGold?: number
  /** 关联 Token 数量 */
  amountTokens?: number
  /** 关联建筑 ID */
  buildingId?: string
  buildingName?: string
  /** 关联交流记录 ID */
  chatId?: string
  /** 关联兑换流水 ID */
  exchangeId?: string
  meta?: Record<string, string | number | boolean>
}

/** 团队交流中的单条回应 */
export interface TownChatReply {
  id: string
  teamId: string
  teamName: string
  content: string
  timestamp: number
}

/** 交流话题类型 */
export type TownChatKind = 'share' | 'loan_request'

/** 借贷协商结果状态 */
export type TownLoanStatus = 'accepted' | 'rejected'

/** 团队借贷协商元数据 */
export interface TownChatLoanMeta {
  amount: number
  purpose?: 'build' | 'upkeep'
  targetBuildingName: string
  targetBuildingType: TownBuildingType
  lenderTeamId: string
  lenderTeamName: string
  status: TownLoanStatus
  reason?: string
}

/** 团队间交流分享记录 */
export interface TownChatRecord {
  id: string
  /** 话题类型 */
  kind?: TownChatKind
  /** 借贷协商详情（kind === 'loan_request' 时存在） */
  loan?: TownChatLoanMeta
  /** 发起团队 ID */
  fromTeamId: string
  fromTeamName: string
  /** 目标/参与团队 ID 列表（空数组表示向全镇公开分享） */
  toTeamIds: string[]
  toTeamNames: string[]
  topic: string
  content: string
  replies: TownChatReply[]
  /** 围绕某座建筑展开讨论时的关联建筑 ID */
  buildingId?: string
  /** 是否由 AI 团队自主生成 */
  aiGenerated?: boolean
  timestamp: number
}

// ---------------------------------------------------------------------------
// 6. 演进配置与全量快照
// ---------------------------------------------------------------------------

/** 小镇自动演进配置 */
export interface TownSimulationConfig {
  /** 是否开启自动演进 */
  autoEvolve: boolean
  /** 自动演进间隔（秒） */
  intervalSeconds: number
  /** 是否在演进/监听时自动同步工作台 Token 并兑换构建金 */
  autoExchangeTokens: boolean
  /** 是否使用全局 AI 配置中心驱动自主建造与交流决策 */
  allowAiDecisions: boolean
  /** 可选指定全局 AI 配置 ID，未指定则使用默认配置 */
  aiProfileId?: string | null
  /** 单次演进最多允许的建造/升级动作数 */
  maxBuildingsPerTick: number
  updatedAt: number
}

export const DEFAULT_TOWN_SIMULATION: TownSimulationConfig = {
  autoEvolve: true,
  intervalSeconds: 25,
  autoExchangeTokens: true,
  allowAiDecisions: true,
  aiProfileId: null,
  maxBuildingsPerTick: 1,
  updatedAt: 0
}

/** 小镇汇总指标 */
export interface TownSummary {
  teamCount: number
  activeTeamCount: number
  vanishedTeamCount: number
  buildingCount: number
  underConstructionCount?: number
  totalDebt?: number
  totalGoldBalance: number
  totalGoldEarned: number
  totalGoldSpent: number
  totalTokensExchanged: number
  logCount: number
  chatCount: number
}

/** 小镇全量状态快照 */
export interface TownSnapshot {
  version: number
  grid: TownGridSize
  economy: TownEconomyConfig
  simulation: TownSimulationConfig
  teams: TownTeam[]
  buildings: TownBuilding[]
  logs: TownLogEntry[]
  chats: TownChatRecord[]
  exchanges: TownExchangeRecord[]
  summary: TownSummary
  /** 当前小镇天数（从 1 开始） */
  townDay: number
  /** 当天已进行的演进回合数 */
  ticksInCurrentDay: number
  lastSyncAt: number
  lastTickAt?: number
  tickCount: number
  isTicking: boolean
  updatedAt: number
}

// ---------------------------------------------------------------------------
// 7. IPC 请求、响应、实时事件与 API 契约
// ---------------------------------------------------------------------------

export type TownUpdateEconomyRequest = Partial<
  Pick<
    TownEconomyConfig,
    | 'tokensPerUnit'
    | 'goldPerUnit'
    | 'minExchangeTokens'
    | 'upgradeCostMultiplier'
    | 'dailyUpkeepCost'
    | 'ticksPerDay'
  >
>

export type TownUpdateSimulationRequest = Partial<Omit<TownSimulationConfig, 'updatedAt'>>

export interface TownSyncExchangeRequest {
  /** 是否忽略最小起兑阈值强制结算 */
  force?: boolean
  /** 仅结算指定团队 */
  teamId?: string
}

export interface TownTriggerTickRequest {
  /** 可选指定本轮优先行动的团队 */
  teamId?: string
  /** 可选指定本轮演进意图 */
  action?: 'auto' | 'build' | 'upgrade' | 'chat' | 'wander'
}

export interface TownManualBuildRequest {
  teamId: string
  name: string
  type: TownBuildingType
  style?: TownBuildingStyle
  icon?: string
  x: number
  y: number
  size?: TownFootprint
  description: string
  cost?: number
}

export interface TownManualUpgradeRequest {
  buildingId: string
  teamId?: string
  note?: string
}

export interface TownSendChatRequest {
  fromTeamId: string
  /** 省略或空数组表示全镇广播分享 */
  toTeamIds?: string[]
  topic: string
  content: string
  buildingId?: string
}

export interface TownReplyChatRequest {
  chatId: string
  teamId: string
  content: string
}

export interface TownLogFilter {
  type?: TownLogType
  teamId?: string
  buildingId?: string
  limit?: number
  offset?: number
}

export interface TownActionResult<T = TownSnapshot> {
  ok: boolean
  data?: T
  error?: string
  message?: string
}

export interface TownSyncExchangeResult {
  syncedCalls: number
  exchangedTokens: number
  mintedGold: number
  records: TownExchangeRecord[]
  snapshot: TownSnapshot
}

export interface TownTickResult {
  tickCount: number
  actions: TownLogEntry[]
  newChats: TownChatRecord[]
  snapshot: TownSnapshot
  usedAi: boolean
}

export interface TownLogListResult {
  items: TownLogEntry[]
  total: number
}

export type TownEventType =
  | 'snapshot'
  | 'team_updated'
  | 'building_added'
  | 'building_upgraded'
  | 'log_added'
  | 'chat_added'
  | 'exchange_completed'
  | 'tick_state'
  | 'config_updated'
  | 'error'

/** 主进程 -> 渲染进程实时事件负载 */
export type TownEvent =
  | { type: 'snapshot'; timestamp: number; snapshot: TownSnapshot }
  | { type: 'team_updated'; timestamp: number; team: TownTeam }
  | { type: 'building_added'; timestamp: number; building: TownBuilding }
  | { type: 'building_upgraded'; timestamp: number; building: TownBuilding }
  | { type: 'log_added'; timestamp: number; log: TownLogEntry }
  | { type: 'chat_added'; timestamp: number; chat: TownChatRecord }
  | { type: 'exchange_completed'; timestamp: number; records: TownExchangeRecord[] }
  | { type: 'tick_state'; timestamp: number; isTicking: boolean; tickCount: number }
  | {
      type: 'config_updated'
      timestamp: number
      economy: TownEconomyConfig
      simulation: TownSimulationConfig
    }
  | { type: 'error'; timestamp: number; message: string }

/** Preload / 渲染进程调用的 Agent 小镇 IPC API 契约 */
export interface AgentTownAPI {
  load(): Promise<TownSnapshot>
  syncAndExchange(input?: TownSyncExchangeRequest): Promise<TownActionResult<TownSyncExchangeResult>>
  triggerTick(input?: TownTriggerTickRequest): Promise<TownActionResult<TownTickResult>>
  updateEconomy(patch: TownUpdateEconomyRequest): Promise<TownActionResult<TownEconomyConfig>>
  updateSimulation(patch: TownUpdateSimulationRequest): Promise<TownActionResult<TownSimulationConfig>>
  build(input: TownManualBuildRequest): Promise<TownActionResult<TownBuilding>>
  upgrade(input: TownManualUpgradeRequest): Promise<TownActionResult<TownBuilding>>
  sendChat(input: TownSendChatRequest): Promise<TownActionResult<TownChatRecord>>
  replyChat(input: TownReplyChatRequest): Promise<TownActionResult<TownChatRecord>>
  queryLogs(filter?: TownLogFilter): Promise<TownLogListResult>
  reset(options?: { keepConfig?: boolean }): Promise<TownActionResult<TownSnapshot>>
  onEvent(fn: (event: TownEvent) => void): () => void
}

// ---------------------------------------------------------------------------
// 8. 跨进程共享纯计算辅助函数
// ---------------------------------------------------------------------------

/** 根据汇率计算可兑换的构建金与结转余数 */
export function calculateGoldFromTokens(
  tokens: number,
  economy: Pick<TownEconomyConfig, 'tokensPerUnit' | 'goldPerUnit'>
): { gold: number; consumedTokens: number; remainderTokens: number } {
  const safeTokens = Math.max(0, Math.floor(tokens))
  const unitTokens = Math.max(1, Math.floor(economy.tokensPerUnit))
  const unitGold = Math.max(0, economy.goldPerUnit)
  const units = Math.floor(safeTokens / unitTokens)
  const consumedTokens = units * unitTokens
  return {
    gold: Math.floor(units * unitGold * 100) / 100,
    consumedTokens,
    remainderTokens: safeTokens - consumedTokens
  }
}

/** 计算建筑升到下一级所需的构建金 */
export function calculateUpgradeCost(
  building: Pick<TownBuilding, 'cost' | 'level'> & { type?: TownBuildingType },
  multiplier: number
): number {
  const safeMultiplier = Math.max(1, multiplier)
  const baseCost =
    building.cost > 0
      ? building.cost
      : (building.type ? TOWN_BUILDING_BLUEPRINTS[building.type]?.baseCost : 1000) ?? 1000
  return Math.max(100, Math.ceil(baseCost * Math.pow(safeMultiplier, building.level - 1) * 0.6))
}

/** 计算其他 AI 团队使用某座生活类设施时需支付的构建金（公共设施返回 0；每升 1 级 +50%） */
export function calculateFacilityFee(building: Pick<TownBuilding, 'type' | 'level'>): number {
  const bp = TOWN_BUILDING_BLUEPRINTS[building.type]
  if (!bp || bp.category !== 'living' || bp.baseFee <= 0) return 0
  return Math.max(1, Math.ceil(bp.baseFee * (1 + (Math.max(1, building.level) - 1) * 0.5)))
}

/** 计算公共设施每天为所属团队产出的构建金收益（生活类设施返回 0；每升 1 级 +50%） */
export function calculateFacilityDailyIncome(
  building: Pick<TownBuilding, 'type' | 'level'>
): number {
  const bp = TOWN_BUILDING_BLUEPRINTS[building.type]
  if (!bp || bp.category !== 'public' || bp.baseDailyIncome <= 0) return 0
  return Math.max(
    1,
    Math.ceil(bp.baseDailyIncome * (1 + (Math.max(1, building.level) - 1) * 0.5))
  )
}

/** 计算团队在自家餐馆就餐时的内部成本价（约 40% 餐费，最低 30 构建金，不能免费） */
export function calculateOwnRestaurantMealCost(
  building: Pick<TownBuilding, 'type' | 'level'>
): number {
  return Math.max(30, Math.ceil(calculateFacilityFee(building) * 0.4))
}

/** 根据建筑造价档次与目标等级计算完工所需施工次数（最基础 1 级建筑需 10 次） */
export function calculateBuildRequiredSteps(cost: number, targetLevel = 1): number {
  const safeCost = Math.max(0, Number.isFinite(cost) ? cost : 1000)
  const baseSteps = safeCost > 2400 ? 15 : safeCost > 1400 ? 12 : 10
  return baseSteps + Math.max(0, Math.floor(targetLevel) - 1) * 4
}

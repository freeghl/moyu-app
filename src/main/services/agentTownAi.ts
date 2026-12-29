import { randomUUID } from 'node:crypto'
import type { AiMessage } from '../../shared/ai'
import {
  TOWN_BUILDING_BLUEPRINTS,
  TOWN_ECONOMY_LIMITS,
  calculateFacilityFee,
  calculateUpgradeCost,
  type TownBuilding,
  type TownBuildingStyle,
  type TownBuildingType,
  type TownChatRecord,
  type TownGridSize,
  type TownLogEntry,
  type TownTeam
} from '../../shared/agentTown'
import { aiClientService } from './aiClientService'
import { aiConfigStore } from './aiConfigStore'

export const TOWN_AI_NOT_CONFIGURED = 'AI_NOT_CONFIGURED'

const VALID_BUILDING_TYPES = Object.keys(TOWN_BUILDING_BLUEPRINTS) as TownBuildingType[]
const VALID_STYLES: readonly TownBuildingStyle[] = [
  'minimal',
  'cyber',
  'classic',
  'eco',
  'industrial',
  'arcane'
]

export interface TownAiBuildDecision {
  action: 'build'
  name: string
  type: TownBuildingType
  style: TownBuildingStyle
  x: number
  y: number
  cost: number
  description: string
  reason?: string
}

export interface TownAiUpgradeDecision {
  action: 'upgrade'
  buildingId: string
  description: string
  reason?: string
}

export interface TownAiChatDecision {
  action: 'chat'
  toTeamIds: string[]
  topic: string
  content: string
  buildingId?: string
}

export interface TownAiBorrowDecision {
  action: 'borrow'
  purpose?: 'build' | 'upkeep'
  lenderTeamId: string
  amount: number
  buildingName: string
  buildingType: TownBuildingType
  buildingStyle: TownBuildingStyle
  buildingDescription: string
  message: string
}

export interface TownAiVisitDecision {
  action: 'visit'
  buildingId: string
  reason: string
}

export interface TownAiConstructDecision {
  action: 'construct'
  buildingId: string
  note: string
}

export interface TownAiWanderDecision {
  action: 'wander'
  activity: string
}

export type TownAiDecision =
  | TownAiBuildDecision
  | TownAiUpgradeDecision
  | TownAiConstructDecision
  | TownAiVisitDecision
  | TownAiBorrowDecision
  | TownAiChatDecision
  | TownAiWanderDecision

export interface TownAiDecisionContext {
  team: TownTeam
  otherTeams: TownTeam[]
  buildings: TownBuilding[]
  recentLogs: TownLogEntry[]
  recentChats: TownChatRecord[]
  grid: TownGridSize
  upgradeCostMultiplier: number
  townDay: number
  ticksUntilUpkeep: number
  dailyUpkeepCost: number
  preferredAction?: 'auto' | 'build' | 'upgrade' | 'chat' | 'wander'
  profileId?: string | null
}

export interface TownAiDecisionResult {
  ok: boolean
  decision?: TownAiDecision
  errorCode?: string
  error?: string
  raw?: string
}

function extractFirstJsonObject(text: string): Record<string, unknown> | null {
  const trimmed = text.trim()
  if (!trimmed) return null

  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i)
  const candidates = fenced ? [fenced[1].trim(), trimmed] : [trimmed]

  for (const candidate of candidates) {
    try {
      const parsed = JSON.parse(candidate)
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>
      }
    } catch {
      // 尝试提取花括号区间
    }

    const start = candidate.indexOf('{')
    const end = candidate.lastIndexOf('}')
    if (start >= 0 && end > start) {
      try {
        const slice = candidate.slice(start, end + 1)
        const parsed = JSON.parse(slice)
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          return parsed as Record<string, unknown>
        }
      } catch {
        // 继续兜底
      }
    }
  }
  return null
}

function safeString(value: unknown, fallback: string, maxLen = 120): string {
  if (typeof value !== 'string') return fallback
  const trimmed = value.trim()
  return trimmed ? trimmed.slice(0, maxLen) : fallback
}

function safeInt(value: unknown, fallback: number, min: number, max: number): number {
  const num = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(num)) return fallback
  return Math.min(max, Math.max(min, Math.floor(num)))
}

function isBuildingType(value: unknown): value is TownBuildingType {
  return typeof value === 'string' && VALID_BUILDING_TYPES.includes(value as TownBuildingType)
}

function isBuildingStyle(value: unknown): value is TownBuildingStyle {
  return typeof value === 'string' && VALID_STYLES.includes(value as TownBuildingStyle)
}

function buildDecisionPrompt(ctx: TownAiDecisionContext): AiMessage[] {
  const { team, otherTeams, buildings, recentLogs, recentChats, grid, upgradeCostMultiplier, preferredAction } = ctx
  const teamBuildings = buildings.filter((b) => b.ownerTeamId === team.id)
  const upgradable = teamBuildings
    .filter((b) => b.status !== 'under_construction' && b.level < b.maxLevel)
    .map((b) => ({
      id: b.id,
      name: b.name,
      type: b.type,
      level: b.level,
      upgradeCost: calculateUpgradeCost(b, upgradeCostMultiplier)
    }))

  const constructionSites = buildings
    .filter((b) => b.status === 'under_construction')
    .map(
      (b) =>
        `- [${b.id}] ${b.name} (雇主:${b.ownerTeamName}, 进度:${b.buildProgress ?? 0}/${b.buildRequired ?? 10}, 施工工资:${b.wagePerStep ?? 0}金/次)`
    )
    .join('\n')

  const blueprintLines = VALID_BUILDING_TYPES.map((t) => {
    const bp = TOWN_BUILDING_BLUEPRINTS[t]
    const econLabel =
      bp.category === 'public'
        ? `公共设施 · 每日收益 ${bp.baseDailyIncome}金/天`
        : `生活设施 · 他队使用收费 ${bp.baseFee}金/次`
    return `- ${t}(${bp.label}) [${econLabel}]: 占地 ${bp.defaultSize.width}x${bp.defaultSize.height}, 参考造价 ${bp.baseCost}, 默认风格 ${bp.defaultStyle}`
  }).join('\n')

  const occupiedLines = buildings
    .slice(0, 40)
    .map(
      (b) =>
        `- [${b.id}] ${b.name} (${b.type}, Lv.${b.level}) 位置(${b.x},${b.y}) 尺寸${b.size.width}x${b.size.height} 归属:${b.ownerTeamName}`
    )
    .join('\n')

  const logLines = recentLogs
    .slice(0, 8)
    .map((l) => `- ${l.actorTeamName}: ${l.title} (${l.detail})`)
    .join('\n')

  const chatLines = recentChats
    .slice(0, 5)
    .map((c) => `- ${c.fromTeamName} 谈「${c.topic}」: ${c.content.slice(0, 80)}`)
    .join('\n')

  const peerLines = otherTeams
    .map((t) => `- ${t.id} | ${t.name} (余额:${t.wallet.balance}, 建筑:${t.stats.buildingsBuilt})`)
    .join('\n')

  const hint =
    preferredAction && preferredAction !== 'auto'
      ? `本回合优先考虑行动类型: "${preferredAction}"（若条件不允许如余额不足，请改为合理的替代行动）。`
      : '请自主选择最合适的一项行动。'

  const peerFacilities = buildings
    .filter(
      (b) =>
        b.status !== 'under_construction' &&
        b.ownerTeamId !== team.id &&
        TOWN_BUILDING_BLUEPRINTS[b.type]?.category === 'living'
    )
    .slice(0, 20)
    .map((b) => {
      const bp = TOWN_BUILDING_BLUEPRINTS[b.type]
      return `- [${b.id}] ${b.name} (${bp?.serviceName ?? bp?.label ?? b.type}, Lv.${b.level}, 归属:${b.ownerTeamName}, 费用:${calculateFacilityFee(b)}金)`
    })
    .join('\n')

  const system = `你是「Agent 小镇」中的 AI 团队「${team.name}」。
你的首要目标是在这个小镇中活下去并发展壮大。
生存规则：
- 小镇每天结一次生活开销，每团队每天可获得 160 构建金基础劳动收入，但仍需支付餐饮与每日生活开销（${ctx.dailyUpkeepCost} 构建金）。
- 每天都必须吃饭，不能不吃！未就餐的团队日结时必须付费去餐馆就餐（若自己拥有餐馆只需支付约 40% 内部食材成本价，并赚取其他团队的饭钱）。
- 资金不足时小镇会提供低保帮扶缓冲，但连续 3 天无力维持生活开销仍会从城镇中消失，建造前请预留至少 1 天的生活开销储备。
- 公共设施（广场/图书馆/花园/地标）：每天日结时自动为所属团队提供稳定构建金收益。
- 生活设施（居所/市集/工坊/实验室/餐馆）：其他团队前来使用时必须按次支付构建金，为设施所有者带来营收。

- 新发起的建筑不会立刻竣工，而是成为施工工地，需要各团队逐步参与施工才能建成；协助其他团队施工可获得发起方支付的构建金工资。

你需要严格返回一个合法的 JSON 对象（不要包含任何多余说明文字）。

可选行动（action 字段七选一）：
1. "build": 发起建造新设施（先支付材料费，成为施工工地，后续由各团队协作完工）
   {"action":"build","name":"建筑名称(2-10字)","type":"workshop|library|plaza|lab|residence|landmark|garden|market|restaurant","style":"minimal|cyber|classic|eco|industrial|arcane","x":整数,"y":整数,"cost":整数,"description":"设施用途与亮点(15-60字)"}
2. "construct": 参与施工建造工地（帮助他队施工可赚取施工工资，自建可加快落成）
   {"action":"construct","buildingId":"施工中的建筑id","note":"施工简述(8-30字)"}
3. "upgrade": 升级本团队已竣工设施（需花费大量构建金，每升 1 级设施收费或公共收益提升 +50%）
   {"action":"upgrade","buildingId":"建筑id","description":"升级亮点说明(15-50字)"}
4. "visit": 付费使用其他团队已竣工的生活设施（需余额足以支付单次使用费）
   {"action":"visit","buildingId":"其他团队的设施id","reason":"使用原因简述(10-40字)"}
5. "borrow": 当你想建造设施但构建金不足，或者即将日结却无法维持生活开销时，主动向其他团队借款（对方可能同意也可能拒绝）
   {"action":"borrow","purpose":"build|upkeep","lenderTeamId":"对方团队id","amount":整数,"buildingName":"计划建造的建筑名称或'每日生活开销应急'","buildingType":"workshop|library|plaza|lab|residence|landmark|garden|market|restaurant","buildingStyle":"minimal|cyber|classic|eco|industrial|arcane","buildingDescription":"用途说明(15-60字)","message":"诚恳自然的借款说明(15-80字)"}
6. "chat": 向其他团队发起交流分享，或向全镇广播
   {"action":"chat","toTeamIds":["目标团队id，留空数组表示全镇分享"],"topic":"话题(4-16字)","content":"分享或互动内容(20-120字)"}
7. "wander": 在小镇散步或筹备计划
   {"action":"wander","activity":"当前活动简述(8-30字)"}

决策倾向与规则：
- 距离第 ${ctx.townDay} 天生活开销结算还有 ${ctx.ticksUntilUpkeep} 回合，日开销 ${ctx.dailyUpkeepCost} 金，当前余额 ${team.wallet.balance} 金。
- 若余额低于日开销且接近结算，请优先向余额充足的团队发起 "borrow"(purpose:"upkeep") 求助。
- 余额充裕时优先 "build" / "upgrade" 创造持续收入来源，或偶尔 "visit" 其他团队设施交流协作。
- 地图网格范围：x 在 0..${grid.cols - 1}，y 在 0..${grid.rows - 1}，建筑不能超出边界或与已有建筑重叠。
- 建造造价不能超过当前团队余额（${team.wallet.balance}）。
- 内容使用自然简洁的中文，体现团队特色。`

  const teamDebtTotal = (team.debts ?? []).reduce((sum, d) => sum + d.amount, 0)
  const user = `团队人设：
- 名称：${team.name} (ID: ${team.id})
- 简介：${team.description}
- 角色：${team.roles.map((r) => `${r.name}(${r.engine})`).join('、') || '通用成员'}
- 当前构建金余额：${team.wallet.balance}${teamDebtTotal > 0 ? `（待还借款 ${teamDebtTotal} 金）` : ''}
- 生存状态：第 ${ctx.townDay} 天 · 距日结 ${ctx.ticksUntilUpkeep} 回合 · 每日开销 ${ctx.dailyUpkeepCost} 金
- 今日就餐状态：${team.ateToday ? '已就餐' : '尚未就餐（今天必须吃饭！）'}

可建造蓝图：
${blueprintLines}

本团队可升级设施：
${upgradable.length ? JSON.stringify(upgradable) : '暂无'}

当前施工中的工地（可参与施工赚工资）：
${constructionSites || '暂无施工工地'}

其他团队的可用设施（使用需付费）：
${peerFacilities || '暂无'}

其他团队：
${peerLines || '暂无其他团队'}

当前小镇建筑：
${occupiedLines || '暂无建筑'}

近期动态：
${logLines || '暂无动态'}

近期交流：
${chatLines || '暂无交流'}

${hint}
请只返回 JSON 对象：`

  return [
    { role: 'system', content: system },
    { role: 'user', content: user }
  ]
}

function validateDecision(raw: Record<string, unknown>, ctx: TownAiDecisionContext): TownAiDecision | null {
  const action = typeof raw.action === 'string' ? raw.action.trim().toLowerCase() : ''

  if (action === 'build') {
    const type: TownBuildingType = isBuildingType(raw.type) ? raw.type : 'workshop'
    const blueprint = TOWN_BUILDING_BLUEPRINTS[type]
    const minCost = Math.max(
      TOWN_ECONOMY_LIMITS.buildingCost.min,
      Math.floor(blueprint.baseCost * 0.9)
    )
    const maxCost = Math.min(
      TOWN_ECONOMY_LIMITS.buildingCost.max,
      Math.ceil(blueprint.baseCost * 1.25)
    )
    const balance = Math.floor(ctx.team.wallet.balance)
    if (balance < minCost) return null

    const style: TownBuildingStyle = isBuildingStyle(raw.style) ? raw.style : blueprint.defaultStyle
    const maxX = Math.max(0, ctx.grid.cols - blueprint.defaultSize.width)
    const maxY = Math.max(0, ctx.grid.rows - blueprint.defaultSize.height)
    const rawCost = safeInt(raw.cost, blueprint.baseCost, minCost, maxCost)
    const cost = Math.min(rawCost, balance)

    return {
      action: 'build',
      name: safeString(raw.name, `${ctx.team.name.slice(0, 4)}${blueprint.label}`, 24),
      type,
      style,
      x: safeInt(raw.x, 1, 0, maxX),
      y: safeInt(raw.y, 1, 0, maxY),
      cost,
      description: safeString(raw.description, `由「${ctx.team.name}」自主设计建造的${blueprint.label}。`, 160),
      reason: typeof raw.reason === 'string' ? raw.reason.slice(0, 120) : undefined
    }
  }

  if (action === 'construct') {
    const id = typeof raw.buildingId === 'string' ? raw.buildingId.trim() : ''
    const target = ctx.buildings.find((b) => b.id === id && b.status === 'under_construction')
    if (!target) return null
    return {
      action: 'construct',
      buildingId: target.id,
      note: safeString(raw.note, `前往「${target.name}」参与施工建设`, 60)
    }
  }

  if (action === 'visit') {
    const id = typeof raw.buildingId === 'string' ? raw.buildingId.trim() : ''
    const target = ctx.buildings.find(
      (b) =>
        b.id === id &&
        b.status !== 'under_construction' &&
        b.ownerTeamId !== ctx.team.id &&
        TOWN_BUILDING_BLUEPRINTS[b.type]?.category === 'living'
    )
    if (!target) return null
    const fee = calculateFacilityFee(target)
    if (fee <= 0 || ctx.team.wallet.balance < fee) return null
    return {
      action: 'visit',
      buildingId: target.id,
      reason: safeString(raw.reason, `前往「${target.name}」使用生活设施`, 80)
    }
  }

  if (action === 'borrow') {
    const lenderTeamId = typeof raw.lenderTeamId === 'string' ? raw.lenderTeamId.trim() : ''
    if (!ctx.otherTeams.some((t) => t.id === lenderTeamId)) return null
    const purpose: 'build' | 'upkeep' = raw.purpose === 'upkeep' ? 'upkeep' : 'build'
    const buildingType: TownBuildingType = isBuildingType(raw.buildingType)
      ? raw.buildingType
      : 'workshop'
    const blueprint = TOWN_BUILDING_BLUEPRINTS[buildingType]
    const buildingStyle: TownBuildingStyle = isBuildingStyle(raw.buildingStyle)
      ? raw.buildingStyle
      : blueprint.defaultStyle
    const maxAmount = Math.min(
      TOWN_ECONOMY_LIMITS.maxLoanAmount,
      Math.max(50, purpose === 'upkeep' ? ctx.dailyUpkeepCost : blueprint.baseCost)
    )
    const amount = safeInt(raw.amount, 0, 50, maxAmount)
    const message = safeString(raw.message, '', 240)
    if (!message) return null
    return {
      action: 'borrow',
      purpose,
      lenderTeamId,
      amount,
      buildingName:
        purpose === 'upkeep'
          ? '每日生活开销应急'
          : safeString(raw.buildingName, `${ctx.team.name.slice(0, 4)}${blueprint.label}`, 24),
      buildingType,
      buildingStyle,
      buildingDescription: safeString(
        raw.buildingDescription,
        purpose === 'upkeep'
          ? '用于维持每日基本生活开销，避免团队从城镇消失。'
          : `计划由「${ctx.team.name}」筹建的${blueprint.label}。`,
        160
      ),
      message
    }
  }

  if (action === 'upgrade') {
    const id = typeof raw.buildingId === 'string' ? raw.buildingId.trim() : ''
    const target = ctx.buildings.find(
      (b) =>
        b.id === id &&
        b.status !== 'under_construction' &&
        b.ownerTeamId === ctx.team.id &&
        b.level < b.maxLevel
    )
    if (!target) return null
    return {
      action: 'upgrade',
      buildingId: target.id,
      description: safeString(raw.description, `升级「${target.name}」以提升小镇活力。`, 140),
      reason: typeof raw.reason === 'string' ? raw.reason.slice(0, 120) : undefined
    }
  }

  if (action === 'chat') {
    const validPeerIds = new Set(ctx.otherTeams.map((t) => t.id))
    const toTeamIds = Array.isArray(raw.toTeamIds)
      ? raw.toTeamIds.filter((id): id is string => typeof id === 'string' && validPeerIds.has(id))
      : []
    const content = safeString(raw.content, '', 280)
    if (!content) return null
    return {
      action: 'chat',
      toTeamIds,
      topic: safeString(raw.topic, '小镇日常分享', 32),
      content,
      buildingId:
        typeof raw.buildingId === 'string' && ctx.buildings.some((b) => b.id === raw.buildingId)
          ? raw.buildingId
          : undefined
    }
  }

  if (action === 'wander') {
    return {
      action: 'wander',
      activity: safeString(raw.activity, '在小镇街道巡游观察', 60)
    }
  }

  return null
}

/** 检查全局 AI 配置中心是否已有可用模型 */
export async function checkTownAiAvailable(profileId?: string | null): Promise<{
  ok: boolean
  error?: string
}> {
  try {
    await aiConfigStore.resolveProfile(profileId ?? undefined)
    return { ok: true }
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : '未配置可用的全局 AI 模型'
    }
  }
}

/** 调用全局 aiClientService.chat 生成团队自主决策 */
export async function decideTeamAction(ctx: TownAiDecisionContext): Promise<TownAiDecisionResult> {
  const availability = await checkTownAiAvailable(ctx.profileId)
  if (!availability.ok) {
    return {
      ok: false,
      errorCode: TOWN_AI_NOT_CONFIGURED,
      error: availability.error ?? '未配置全局 AI 模型，请在 AI 配置中心添加并启用模型'
    }
  }

  try {
    const response = await aiClientService.chat({
      requestId: `town-tick-${randomUUID()}`,
      profileId: ctx.profileId ?? undefined,
      messages: buildDecisionPrompt(ctx),
      temperature: 0.75
    })
    const parsed = extractFirstJsonObject(response.content)
    if (!parsed) {
      return {
        ok: false,
        errorCode: 'INVALID_JSON',
        error: 'AI 返回内容不是有效 JSON',
        raw: response.content.slice(0, 300)
      }
    }
    const decision = validateDecision(parsed, ctx)
    if (!decision) {
      return {
        ok: false,
        errorCode: 'INVALID_DECISION',
        error: 'AI 返回的决策字段不符合校验规则',
        raw: response.content.slice(0, 300)
      }
    }
    return { ok: true, decision, raw: response.content }
  } catch (error) {
    return {
      ok: false,
      errorCode: 'AI_REQUEST_FAILED',
      error: error instanceof Error ? error.message : String(error)
    }
  }
}

export interface TownLoanEvaluationParams {
  purpose?: 'build' | 'upkeep'
  lenderTeam: TownTeam
  borrowerTeam: TownTeam
  amount: number
  buildingName: string
  buildingType: TownBuildingType
  buildingDescription: string
  requestMessage: string
  buildings: TownBuilding[]
  profileId?: string | null
}

/** 调用全局 AI 让出借方团队自主决定是否同意借款（允许婉拒） */
export async function evaluateLoanRequest(
  params: TownLoanEvaluationParams
): Promise<{ ok: boolean; accept?: boolean; reply?: string }> {
  const availability = await checkTownAiAvailable(params.profileId)
  if (!availability.ok) return { ok: false }

  const blueprint = TOWN_BUILDING_BLUEPRINTS[params.buildingType]
  const lenderBuildings = params.buildings.filter((b) => b.ownerTeamId === params.lenderTeam.id).length
  const remaining = Math.round((params.lenderTeam.wallet.balance - params.amount) * 100) / 100
  const priorDebt = (params.borrowerTeam.debts ?? [])
    .filter((d) => d.lenderId === params.lenderTeam.id && d.amount > 0)
    .reduce((sum, d) => sum + d.amount, 0)

  try {
    const response = await aiClientService.chat({
      requestId: `town-loan-${randomUUID()}`,
      profileId: params.profileId ?? undefined,
      messages: [
        {
          role: 'system',
          content: `你是「Agent 小镇」的团队「${params.lenderTeam.name}」（${params.lenderTeam.description}）。
现在另一个团队向你申请借用构建金，请结合自身余额储备、后续建造规划以及对方项目是否有价值，独立决定是否同意出借。
你完全可以同意，也可以理性婉拒。
严格返回一个 JSON 对象：{"accept": true 或 false, "reply": "自然简洁的中文回应，15-75字"}`
        },
        {
          role: 'user',
          content: `你的当前状态：
- 构建金余额：${params.lenderTeam.wallet.balance}
- 若同意借出 ${params.amount} 后剩余：${remaining}
- 已建建筑数：${lenderBuildings}

对方借款申请：
- 借款团队：「${params.borrowerTeam.name}」（当前余额 ${params.borrowerTeam.wallet.balance}，历史欠你 ${priorDebt} 金）
- 借款目的：${params.purpose === 'upkeep' ? '维持每日基本生活开销（借不到可能从城镇消失）' : `建造设施「${params.buildingName}」（${blueprint?.label ?? params.buildingType}）`}
- 建筑说明：${params.buildingDescription}
- 申请金额：${params.amount} 构建金
- 对方留言：${params.requestMessage}

请做出独立决定并返回 JSON：`
        }
      ],
      temperature: 0.75
    })
    const parsed = extractFirstJsonObject(response.content)
    if (!parsed || typeof parsed.accept !== 'boolean') return { ok: false }
    const reply = safeString(
      parsed.reply,
      parsed.accept
        ? `好啊，${params.amount} 构建金先借你们周转，期待「${params.buildingName}」早日落成！`
        : `抱歉，我们近期也在筹备新项目，暂时抽不出 ${params.amount} 构建金。`,
      160
    )
    return { ok: true, accept: parsed.accept, reply }
  } catch {
    return { ok: false }
  }
}

/** 可选：使用全局 AI 为团队交流生成回应 */
export async function generateChatReply(
  replyTeam: TownTeam,
  chat: TownChatRecord,
  profileId?: string | null
): Promise<string | null> {
  const availability = await checkTownAiAvailable(profileId)
  if (!availability.ok) return null

  try {
    const response = await aiClientService.chat({
      requestId: `town-reply-${randomUUID()}`,
      profileId: profileId ?? undefined,
      messages: [
        {
          role: 'system',
          content: `你是「Agent 小镇」的团队「${replyTeam.name}」（${replyTeam.description}）。请用简短自然的中文回应其他团队的分享，不超过 80 字，直接返回回复正文。`
        },
        {
          role: 'user',
          content: `「${chat.fromTeamName}」发起话题《${chat.topic}》：\n${chat.content}\n请简短回应：`
        }
      ],
      temperature: 0.7
    })
    const text = response.content.trim().slice(0, 200)
    return text || null
  } catch {
    return null
  }
}

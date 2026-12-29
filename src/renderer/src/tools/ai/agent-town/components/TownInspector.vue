<script setup lang="ts">
import { computed } from 'vue'
import {
  calculateFacilityDailyIncome,
  calculateFacilityFee,
  calculateUpgradeCost,
  TOWN_BUILDING_BLUEPRINTS,
  type TownBuilding,
  type TownEconomyConfig,
  type TownLogEntry,
  type TownSnapshot,
  type TownTeam
} from '@shared/agentTown'
import {
  formatCompactNumber,
  formatGold,
  formatRelativeTime,
  TOWN_LOG_META,
  TOWN_STATUS_META,
  TOWN_STYLE_META
} from '../constants'
import TownBuildingGraphic from './TownBuildingGraphic.vue'

const props = defineProps<{
  snapshot: TownSnapshot | null
  economy: TownEconomyConfig
  selectedBuilding: TownBuilding | null
  selectedTeam: TownTeam | null
  selectedBuildingOwner: TownTeam | null
  selectedTeamBuildings: TownBuilding[]
}>()

const emit = defineEmits<{
  (e: 'select-building', id: string): void
  (e: 'select-team', id: string): void
  (e: 'clear-selection'): void
}>()

const upgradeCost = computed(() => {
  if (!props.selectedBuilding) return 0
  return calculateUpgradeCost(props.selectedBuilding, props.economy.upgradeCostMultiplier)
})

const selectedBlueprint = computed(() => {
  if (!props.selectedBuilding) return null
  return TOWN_BUILDING_BLUEPRINTS[props.selectedBuilding.type] ?? null
})

const isPublicFacility = computed(() => selectedBlueprint.value?.category === 'public')

const facilityFee = computed(() => {
  if (!props.selectedBuilding) return 0
  return calculateFacilityFee(props.selectedBuilding)
})

const facilityDailyIncome = computed(() => {
  if (!props.selectedBuilding) return 0
  return calculateFacilityDailyIncome(props.selectedBuilding)
})

const nextLevelRevenue = computed(() => {
  const b = props.selectedBuilding
  if (!b || b.level >= b.maxLevel) return 0
  const next = { type: b.type, level: b.level + 1 }
  return isPublicFacility.value
    ? calculateFacilityDailyIncome(next)
    : calculateFacilityFee(next)
})

const relatedBuildingLogs = computed<TownLogEntry[]>(() => {
  if (!props.selectedBuilding || !props.snapshot) return []
  return props.snapshot.logs
    .filter((l) => l.buildingId === props.selectedBuilding!.id)
    .slice(0, 6)
})

const relatedTeamLogs = computed<TownLogEntry[]>(() => {
  if (!props.selectedTeam || !props.snapshot) return []
  const tid = props.selectedTeam.id
  return props.snapshot.logs
    .filter((l) => l.actorTeamId === tid || l.participantTeamIds?.includes(tid))
    .slice(0, 6)
})

const recentTownLogs = computed<TownLogEntry[]>(() => {
  return props.snapshot?.logs.slice(0, 8) ?? []
})
</script>

<template>
  <aside
    class="flex h-full w-[320px] shrink-0 flex-col border-l border-[var(--color-border-default)] bg-[var(--color-bg-elevated)]"
  >
    <!-- 顶部栏 -->
    <div
      class="flex h-11 shrink-0 items-center justify-between border-b border-[var(--color-border-default)] px-3.5"
    >
      <span class="text-xs font-semibold tracking-wide text-[var(--color-text-primary)]">
        <template v-if="selectedBuilding">建筑详情</template>
        <template v-else-if="selectedTeam">团队详情</template>
        <template v-else>小镇概览</template>
      </span>
      <button
        v-if="selectedBuilding || selectedTeam"
        type="button"
        class="rounded px-2 py-0.5 text-[11px] text-[var(--color-text-tertiary)] transition-colors hover:bg-[var(--color-bg-muted)] hover:text-[var(--color-text-primary)]"
        @click="emit('clear-selection')"
      >
        返回概览
      </button>
    </div>

    <!-- 主体滚动内容 -->
    <div class="flex-1 overflow-y-auto p-3.5 space-y-4">
      <!-- 1. 建筑详情 -->
      <template v-if="selectedBuilding">
        <div class="flex items-start gap-3">
          <div
            class="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-1"
          >
            <TownBuildingGraphic
              :type="selectedBuilding.type"
              :style="selectedBuilding.style"
              :level="selectedBuilding.level"
              :owner-color="selectedBuildingOwner?.color"
              :under-construction="selectedBuilding.status === 'under_construction'"
              :progress-ratio="(selectedBuilding.buildProgress ?? 0) / Math.max(1, selectedBuilding.buildRequired ?? 10)"
            />
          </div>
          <div class="min-w-0 flex-1">
            <div class="flex items-center gap-1.5">
              <h3 class="truncate text-sm font-semibold text-[var(--color-text-primary)]">
                {{ selectedBuilding.name }}
              </h3>
              <span
                v-if="selectedBuilding.aiGenerated"
                class="shrink-0 rounded bg-indigo-500/20 px-1.5 py-px text-[10px] font-medium text-indigo-300"
              >
                AI 建造
              </span>
            </div>
            <div class="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--color-text-tertiary)]">
              <span class="rounded bg-[var(--color-bg-surface)] px-1.5 py-0.5">
                {{ TOWN_BUILDING_BLUEPRINTS[selectedBuilding.type]?.label ?? selectedBuilding.type }}
              </span>
              <span class="rounded bg-[var(--color-bg-surface)] px-1.5 py-0.5">
                {{ TOWN_STYLE_META[selectedBuilding.style]?.label ?? selectedBuilding.style }}风
              </span>
              <span class="font-mono text-amber-300">
                Lv.{{ selectedBuilding.level }} / {{ selectedBuilding.maxLevel }}
              </span>
            </div>
          </div>
        </div>

        <!-- 施工进度（未竣工建筑） -->
        <div
          v-if="selectedBuilding.status === 'under_construction'"
          class="space-y-2 rounded-lg border border-amber-400/35 bg-amber-500/10 p-2.5 text-[11px]"
        >
          <div class="flex items-center justify-between text-amber-200">
            <span class="font-medium">
              {{ selectedBuilding.pendingLevel ? `🔨 扩建至 Lv.${selectedBuilding.pendingLevel} 施工进度` : '🔨 施工进度' }}
            </span>
            <span class="font-mono">
              {{ selectedBuilding.buildProgress ?? 0 }} / {{ selectedBuilding.buildRequired ?? 10 }}
            </span>
          </div>
          <div class="h-1.5 overflow-hidden rounded-full bg-black/40">
            <div
              class="h-full rounded-full bg-amber-400 transition-all duration-300"
              :style="{
                width: `${Math.min(100, Math.round(((selectedBuilding.buildProgress ?? 0) / Math.max(1, selectedBuilding.buildRequired ?? 10)) * 100))}%`
              }"
            />
          </div>
          <div class="text-[10px] text-amber-100/85">
            施工工资：<strong class="font-mono text-amber-300">{{ formatGold(selectedBuilding.wagePerStep ?? 0) }} 金/次</strong>（由发起方支付给施工团队）
          </div>
          <div v-if="selectedBuilding.builders?.length" class="space-y-1 border-t border-amber-400/20 pt-1.5">
            <div class="text-[10px] text-amber-200/80">已参与施工团队：</div>
            <div
              v-for="b in selectedBuilding.builders"
              :key="b.teamId"
              class="flex items-center justify-between font-mono text-[10px] text-[var(--color-text-secondary)]"
            >
              <span class="truncate">{{ b.teamName }}</span>
              <span>{{ b.steps }} 阶段 · +{{ formatGold(b.earned) }} 金</span>
            </div>
          </div>
        </div>

        <!-- 等级进度 -->
        <div v-else class="space-y-1.5">
          <div class="flex items-center justify-between text-[11px] text-[var(--color-text-tertiary)]">
            <span>升级进度</span>
            <span class="font-mono">{{ selectedBuilding.level }} / {{ selectedBuilding.maxLevel }}</span>
          </div>
          <div class="h-1.5 overflow-hidden rounded-full bg-[var(--color-bg-muted)]">
            <div
              class="h-full rounded-full bg-gradient-to-r from-indigo-500 to-sky-400 transition-all duration-300"
              :style="{ width: `${Math.min(100, (selectedBuilding.level / selectedBuilding.maxLevel) * 100)}%` }"
            />
          </div>
        </div>

        <p class="rounded-lg border border-[var(--color-border-muted)] bg-[var(--color-bg-surface)] p-2.5 text-xs leading-relaxed text-[var(--color-text-secondary)]">
          {{ selectedBuilding.description || '暂无建造说明。' }}
        </p>

        <!-- 属性网格 -->
        <div class="grid grid-cols-2 gap-2 text-xs">
          <div class="rounded-lg border border-[var(--color-border-muted)] bg-[var(--color-bg-surface)] p-2">
            <div class="text-[10px] text-[var(--color-text-tertiary)]">网格位置</div>
            <div class="mt-0.5 font-mono text-[var(--color-text-primary)]">
              ({{ selectedBuilding.x }}, {{ selectedBuilding.y }})
            </div>
          </div>
          <div class="rounded-lg border border-[var(--color-border-muted)] bg-[var(--color-bg-surface)] p-2">
            <div class="text-[10px] text-[var(--color-text-tertiary)]">占地尺寸</div>
            <div class="mt-0.5 font-mono text-[var(--color-text-primary)]">
              {{ selectedBuilding.size.width }} × {{ selectedBuilding.size.height }}
            </div>
          </div>
          <div class="rounded-lg border border-[var(--color-border-muted)] bg-[var(--color-bg-surface)] p-2">
            <div class="text-[10px] text-[var(--color-text-tertiary)]">初始造价</div>
            <div class="mt-0.5 font-mono text-amber-300">{{ formatGold(selectedBuilding.cost) }} 金</div>
          </div>
          <div class="rounded-lg border border-[var(--color-border-muted)] bg-[var(--color-bg-surface)] p-2">
            <div class="text-[10px] text-[var(--color-text-tertiary)]">累计投入</div>
            <div class="mt-0.5 font-mono text-emerald-300">{{ formatGold(selectedBuilding.totalInvested) }} 金</div>
          </div>
          <div
            v-if="isPublicFacility"
            class="col-span-2 rounded-lg border border-emerald-400/25 bg-emerald-500/8 p-2"
          >
            <div class="flex items-center justify-between text-[10px] text-emerald-200/85">
              <span>🏛️ 公共设施 · {{ selectedBlueprint?.serviceName }}</span>
              <span class="font-mono font-semibold text-emerald-300">
                +{{ formatGold(facilityDailyIncome) }} 金 / 天
              </span>
            </div>
            <div class="mt-1 flex items-center justify-between font-mono text-[11px] text-[var(--color-text-primary)]">
              <span class="text-[var(--color-text-tertiary)]">每日结算自动发放</span>
              <span class="text-emerald-300">累计收益 +{{ formatGold(selectedBuilding.totalRevenue ?? 0) }} 金</span>
            </div>
          </div>
          <div
            v-else
            class="col-span-2 rounded-lg border border-teal-400/25 bg-teal-500/8 p-2"
          >
            <div class="flex items-center justify-between text-[10px] text-teal-200/85">
              <span>🏪 生活设施 · {{ selectedBlueprint?.serviceName }}</span>
              <span class="font-mono font-semibold text-amber-300">
                {{ formatGold(facilityFee) }} 金 / 次
              </span>
            </div>
            <div class="mt-1 flex items-center justify-between font-mono text-[11px] text-[var(--color-text-primary)]">
              <span>累计接待 {{ selectedBuilding.usageCount ?? 0 }} 次</span>
              <span class="text-emerald-300">累计营收 +{{ formatGold(selectedBuilding.totalRevenue ?? 0) }} 金</span>
            </div>
          </div>
        </div>

        <!-- 归属团队 -->
        <div v-if="selectedBuildingOwner" class="space-y-1.5">
          <div class="text-[11px] font-medium text-[var(--color-text-tertiary)]">归属团队</div>
          <button
            type="button"
            class="flex w-full items-center gap-2.5 rounded-lg border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-2 text-left transition-colors hover:border-indigo-400/50 hover:bg-[var(--color-bg-overlay)]"
            @click="emit('select-team', selectedBuildingOwner.id)"
          >
            <span
              class="flex h-7 w-7 items-center justify-center rounded-full border text-sm"
              :style="{ borderColor: selectedBuildingOwner.color }"
            >
              {{ selectedBuildingOwner.avatar }}
            </span>
            <div class="min-w-0 flex-1">
              <div class="truncate text-xs font-medium text-[var(--color-text-primary)]">
                {{ selectedBuildingOwner.name }}
              </div>
              <div class="text-[10px] text-[var(--color-text-tertiary)]">
                余额 {{ formatGold(selectedBuildingOwner.wallet.balance) }} 构建金
              </div>
            </div>
            <span class="text-xs text-[var(--color-text-tertiary)]">→</span>
          </button>
        </div>

        <!-- 升级提示（只读观测） -->
        <div
          class="rounded-lg border border-[var(--color-border-muted)] bg-[var(--color-bg-surface)] px-3 py-2 text-[11px] text-[var(--color-text-secondary)]"
        >
          <template v-if="selectedBuilding.status === 'under_construction'">
            该建筑正在施工中，竣工后即可投入使用与升级
          </template>
          <template v-else-if="selectedBuilding.level >= selectedBuilding.maxLevel">
            该建筑已达最高等级 Lv.{{ selectedBuilding.maxLevel }}
          </template>
          <template v-else-if="isPublicFacility">
            升至 Lv.{{ selectedBuilding.level + 1 }} 需
            <span class="font-mono text-amber-300">{{ formatGold(upgradeCost) }}</span>
            构建金 · 每日收益提升至
            <span class="font-mono text-emerald-300">+{{ formatGold(nextLevelRevenue) }} 金/天</span>
          </template>
          <template v-else>
            升至 Lv.{{ selectedBuilding.level + 1 }} 需
            <span class="font-mono text-amber-300">{{ formatGold(upgradeCost) }}</span>
            构建金 · 单次收费提升至
            <span class="font-mono text-amber-300">{{ formatGold(nextLevelRevenue) }} 金/次</span>
          </template>
        </div>

        <!-- 相关日志 -->
        <div class="space-y-1.5">
          <div class="text-[11px] font-medium text-[var(--color-text-tertiary)]">关联动态</div>
          <div v-if="relatedBuildingLogs.length === 0" class="text-xs text-[var(--color-text-disabled)]">
            暂无关联日志
          </div>
          <div v-else class="space-y-1.5">
            <div
              v-for="log in relatedBuildingLogs"
              :key="log.id"
              class="rounded-lg border border-[var(--color-border-muted)] bg-[var(--color-bg-surface)] px-2.5 py-1.5 text-[11px]"
            >
              <div class="flex items-center justify-between gap-2">
                <span class="truncate font-medium text-[var(--color-text-primary)]">
                  {{ TOWN_LOG_META[log.type]?.icon }} {{ log.title }}
                </span>
                <span class="shrink-0 text-[10px] text-[var(--color-text-disabled)]">
                  {{ formatRelativeTime(log.timestamp) }}
                </span>
              </div>
              <p class="mt-0.5 line-clamp-2 text-[10px] text-[var(--color-text-tertiary)]">
                {{ log.detail }}
              </p>
            </div>
          </div>
        </div>
      </template>

      <!-- 2. 团队详情 -->
      <template v-else-if="selectedTeam">
        <div class="flex items-start gap-3">
          <div
            class="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 bg-[var(--color-bg-surface)] text-2xl"
            :style="{ borderColor: selectedTeam.color, boxShadow: `0 0 14px ${selectedTeam.color}38` }"
          >
            {{ selectedTeam.avatar }}
          </div>
          <div class="min-w-0 flex-1">
            <h3 class="truncate text-sm font-semibold text-[var(--color-text-primary)]">
              {{ selectedTeam.name }}
            </h3>
            <div class="mt-1 flex items-center gap-1.5">
              <span
                class="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium"
                :style="{
                  color: TOWN_STATUS_META[selectedTeam.status]?.color,
                  backgroundColor: TOWN_STATUS_META[selectedTeam.status]?.bg,
                  borderColor: TOWN_STATUS_META[selectedTeam.status]?.border
                }"
              >
                <span
                  class="h-1.5 w-1.5 rounded-full"
                  :style="{ backgroundColor: TOWN_STATUS_META[selectedTeam.status]?.color }"
                />
                {{ TOWN_STATUS_META[selectedTeam.status]?.label ?? selectedTeam.status }}
              </span>
              <span class="font-mono text-[10px] text-[var(--color-text-tertiary)]">
                ({{ selectedTeam.position.x }}, {{ selectedTeam.position.y }})
              </span>
            </div>
          </div>
        </div>

        <p class="text-xs leading-relaxed text-[var(--color-text-secondary)]">
          {{ selectedTeam.description || '活跃于 Agent 小镇的 AI 协作团队。' }}
        </p>

        <div
          v-if="selectedTeam.vanished"
          class="rounded-lg border border-red-400/40 bg-red-500/12 px-2.5 py-2 text-xs text-red-200"
        >
          💨 该团队在第 {{ selectedTeam.vanishedDay ?? '?' }} 天因无力支付每日生活开销（{{ formatGold(economy.dailyUpkeepCost) }} 金）已从小镇消失。
        </div>
        <div
          v-else-if="selectedTeam.survivalStatus === 'warning' || (selectedTeam.missedUpkeepDays ?? 0) > 0"
          class="rounded-lg border border-amber-400/40 bg-amber-500/12 px-2.5 py-2 text-xs text-amber-200"
        >
          <template v-if="(selectedTeam.missedUpkeepDays ?? 0) > 0">
            ⚠️ 低保帮扶中（已欠费 {{ selectedTeam.missedUpkeepDays }} / 3 天，连续 3 天未维持将离开小镇）
          </template>
          <template v-else>
            ⚠️ 资金预警：当前余额低于每日基本生活开销（{{ formatGold(economy.dailyUpkeepCost) }} 金），日结前需补充资金或向外借款。
          </template>
        </div>
        <div
          v-else
          class="rounded-lg border border-emerald-400/25 bg-emerald-500/10 px-2.5 py-1.5 text-[11px] text-emerald-200"
        >
          🟢 生存状态稳定 · 每日生活开销 {{ formatGold(economy.dailyUpkeepCost) }} 构建金
        </div>

        <div
          v-if="!selectedTeam.vanished"
          class="rounded-lg border px-2.5 py-1.5 text-[11px]"
          :class="
            selectedTeam.ateToday
              ? 'border-emerald-400/25 bg-emerald-500/10 text-emerald-200'
              : 'border-amber-400/35 bg-amber-500/12 text-amber-200'
          "
        >
          {{ selectedTeam.ateToday ? '🍜 今日已完成必吃就餐' : '🍽️ 今日尚未就餐（每天必须吃饭，否则将消失）' }}
        </div>

        <div
          v-if="selectedTeam.currentActivity"
          class="rounded-lg border border-indigo-500/25 bg-indigo-500/10 px-2.5 py-2 text-xs text-indigo-200"
        >
          当前动态：{{ selectedTeam.currentActivity }}
        </div>

        <!-- 钱包账本 -->
        <div class="grid grid-cols-2 gap-2 text-xs">
          <div class="rounded-lg border border-[var(--color-border-muted)] bg-[var(--color-bg-surface)] p-2">
            <div class="text-[10px] text-[var(--color-text-tertiary)]">构建金余额</div>
            <div class="mt-0.5 font-mono text-sm font-semibold text-amber-300">
              {{ formatGold(selectedTeam.wallet.balance) }}
            </div>
          </div>
          <div class="rounded-lg border border-[var(--color-border-muted)] bg-[var(--color-bg-surface)] p-2">
            <div class="text-[10px] text-[var(--color-text-tertiary)]">累计已兑 Token</div>
            <div class="mt-0.5 font-mono text-sm font-semibold text-sky-300">
              {{ formatCompactNumber(selectedTeam.wallet.totalTokensExchanged) }}
            </div>
          </div>
          <div class="rounded-lg border border-[var(--color-border-muted)] bg-[var(--color-bg-surface)] p-2">
            <div class="text-[10px] text-[var(--color-text-tertiary)]">累计获得 / 支出</div>
            <div class="mt-0.5 font-mono text-[11px] text-[var(--color-text-primary)]">
              +{{ formatGold(selectedTeam.wallet.totalGoldEarned) }} / -{{ formatGold(selectedTeam.wallet.totalGoldSpent) }}
            </div>
          </div>
          <div class="rounded-lg border border-[var(--color-border-muted)] bg-[var(--color-bg-surface)] p-2">
            <div class="text-[10px] text-[var(--color-text-tertiary)]">待结转 Token</div>
            <div class="mt-0.5 font-mono text-[11px] text-[var(--color-text-primary)]">
              {{ formatCompactNumber(selectedTeam.wallet.pendingTokens) }}
            </div>
          </div>
        </div>

        <!-- 待还借款 -->
        <div
          v-if="selectedTeam.debts?.length"
          class="space-y-1.5 rounded-lg border border-pink-400/30 bg-pink-500/8 p-2.5 text-[11px]"
        >
          <div class="font-medium text-pink-200">💳 待还借款</div>
          <div
            v-for="debt in selectedTeam.debts"
            :key="debt.lenderId"
            class="flex items-center justify-between font-mono text-[10px] text-[var(--color-text-secondary)]"
          >
            <span class="truncate">欠「{{ debt.lenderName }}」</span>
            <span class="text-pink-300">{{ formatGold(debt.amount) }} 金</span>
          </div>
        </div>

        <!-- 团队自主运行状态 -->
        <div
          class="rounded-lg border border-[var(--color-border-muted)] bg-[var(--color-bg-surface)] px-3 py-2 text-[11px] text-[var(--color-text-tertiary)]"
        >
          团队会根据自身构建金余额与规划，自主决定建造、升级、借贷协商与交流。
        </div>

        <!-- 团队角色 -->
        <div v-if="selectedTeam.roles.length > 0" class="space-y-1.5">
          <div class="text-[11px] font-medium text-[var(--color-text-tertiary)]">
            成员角色 ({{ selectedTeam.roles.length }})
          </div>
          <div class="flex flex-wrap gap-1.5">
            <span
              v-for="(role, idx) in selectedTeam.roles"
              :key="idx"
              class="rounded border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-2 py-0.5 text-[10px] text-[var(--color-text-secondary)]"
            >
              {{ role.name }} · {{ role.engine }}
            </span>
          </div>
        </div>

        <!-- 名下建筑 -->
        <div class="space-y-1.5">
          <div class="text-[11px] font-medium text-[var(--color-text-tertiary)]">
            名下建筑 ({{ selectedTeamBuildings.length }})
          </div>
          <div v-if="selectedTeamBuildings.length === 0" class="text-xs text-[var(--color-text-disabled)]">
            暂未建造建筑
          </div>
          <div v-else class="space-y-1.5">
            <button
              v-for="b in selectedTeamBuildings"
              :key="b.id"
              type="button"
              class="flex w-full items-center gap-2 rounded-lg border border-[var(--color-border-muted)] bg-[var(--color-bg-surface)] px-2.5 py-1.5 text-left transition-colors hover:border-indigo-400/40 hover:bg-[var(--color-bg-overlay)]"
              @click="emit('select-building', b.id)"
            >
              <span class="text-base">{{ b.icon }}</span>
              <span class="min-w-0 flex-1 truncate text-xs text-[var(--color-text-primary)]">
                {{ b.name }}
              </span>
              <span class="font-mono text-[10px] text-amber-300">Lv.{{ b.level }}</span>
            </button>
          </div>
        </div>

        <!-- 近期动态 -->
        <div class="space-y-1.5">
          <div class="text-[11px] font-medium text-[var(--color-text-tertiary)]">近期活动</div>
          <div v-if="relatedTeamLogs.length === 0" class="text-xs text-[var(--color-text-disabled)]">
            暂无活动记录
          </div>
          <div v-else class="space-y-1.5">
            <div
              v-for="log in relatedTeamLogs"
              :key="log.id"
              class="rounded-lg border border-[var(--color-border-muted)] bg-[var(--color-bg-surface)] px-2.5 py-1.5 text-[11px]"
            >
              <div class="flex items-center justify-between gap-2">
                <span class="truncate font-medium text-[var(--color-text-primary)]">
                  {{ TOWN_LOG_META[log.type]?.icon }} {{ log.title }}
                </span>
                <span class="shrink-0 text-[10px] text-[var(--color-text-disabled)]">
                  {{ formatRelativeTime(log.timestamp) }}
                </span>
              </div>
              <p class="mt-0.5 line-clamp-2 text-[10px] text-[var(--color-text-tertiary)]">
                {{ log.detail }}
              </p>
            </div>
          </div>
        </div>
      </template>

      <!-- 3. 默认小镇概览 -->
      <template v-else-if="snapshot">
        <div class="grid grid-cols-2 gap-2 text-xs">
          <div class="rounded-lg border border-[var(--color-border-muted)] bg-[var(--color-bg-surface)] p-2.5">
            <div class="text-[10px] text-[var(--color-text-tertiary)]">活跃团队</div>
            <div class="mt-0.5 font-mono text-base font-semibold text-[var(--color-text-primary)]">
              {{ snapshot.summary.teamCount }}
            </div>
          </div>
          <div class="rounded-lg border border-[var(--color-border-muted)] bg-[var(--color-bg-surface)] p-2.5">
            <div class="text-[10px] text-[var(--color-text-tertiary)]">已建建筑</div>
            <div class="mt-0.5 font-mono text-base font-semibold text-emerald-300">
              {{ snapshot.summary.buildingCount }}
            </div>
          </div>
          <div class="rounded-lg border border-[var(--color-border-muted)] bg-[var(--color-bg-surface)] p-2.5">
            <div class="text-[10px] text-[var(--color-text-tertiary)]">流通构建金</div>
            <div class="mt-0.5 font-mono text-base font-semibold text-amber-300">
              {{ formatGold(snapshot.summary.totalGoldBalance) }}
            </div>
          </div>
          <div class="rounded-lg border border-[var(--color-border-muted)] bg-[var(--color-bg-surface)] p-2.5">
            <div class="text-[10px] text-[var(--color-text-tertiary)]">已兑 Token</div>
            <div class="mt-0.5 font-mono text-base font-semibold text-sky-300">
              {{ formatCompactNumber(snapshot.summary.totalTokensExchanged) }}
            </div>
          </div>
        </div>

        <!-- 兑换汇率 -->
        <div
          class="rounded-lg border border-[var(--color-border-muted)] bg-[var(--color-bg-surface)] px-3 py-2 text-[11px] text-[var(--color-text-secondary)]"
        >
          当前汇率：每
          <span class="font-mono text-[var(--color-text-primary)]">{{ economy.tokensPerUnit }}</span>
          Token 兑换
          <span class="font-mono text-amber-300">{{ economy.goldPerUnit }}</span>
          构建金
        </div>

        <!-- 团队列表 -->
        <div class="space-y-1.5">
          <div class="text-[11px] font-medium text-[var(--color-text-tertiary)]">
            小镇团队（点击查看）
          </div>
          <div class="space-y-1.5">
            <button
              v-for="team in snapshot.teams"
              :key="team.id"
              type="button"
              class="flex w-full items-center gap-2 rounded-lg border border-[var(--color-border-muted)] bg-[var(--color-bg-surface)] px-2.5 py-2 text-left transition-colors hover:border-indigo-400/40 hover:bg-[var(--color-bg-overlay)]"
              @click="emit('select-team', team.id)"
            >
              <span
                class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-sm"
                :style="{ borderColor: team.color }"
              >
                {{ team.avatar }}
              </span>
              <div class="min-w-0 flex-1">
                <div class="truncate text-xs font-medium text-[var(--color-text-primary)]">
                  {{ team.name }}
                </div>
                <div class="truncate text-[10px] text-[var(--color-text-tertiary)]">
                  <template v-if="team.vanished">
                    <span class="text-red-300">已消失</span> · 第 {{ team.vanishedDay ?? '?' }} 天离开
                  </template>
                  <template v-else>
                    {{ TOWN_STATUS_META[team.status]?.label }} · {{ formatGold(team.wallet.balance) }} 金
                  </template>
                </div>
              </div>
              <span
                class="h-2 w-2 shrink-0 rounded-full"
                :class="TOWN_STATUS_META[team.status]?.dotClass"
              />
            </button>
          </div>
        </div>

        <!-- 最新动态 -->
        <div class="space-y-1.5">
          <div class="text-[11px] font-medium text-[var(--color-text-tertiary)]">最新动态</div>
          <div v-if="recentTownLogs.length === 0" class="text-xs text-[var(--color-text-disabled)]">
            暂无小镇日志
          </div>
          <div v-else class="space-y-1.5">
            <div
              v-for="log in recentTownLogs"
              :key="log.id"
              class="rounded-lg border border-[var(--color-border-muted)] bg-[var(--color-bg-surface)] px-2.5 py-1.5 text-[11px]"
            >
              <div class="flex items-center justify-between gap-2">
                <span class="truncate font-medium text-[var(--color-text-primary)]">
                  {{ TOWN_LOG_META[log.type]?.icon }} {{ log.title }}
                </span>
                <span class="shrink-0 text-[10px] text-[var(--color-text-disabled)]">
                  {{ formatRelativeTime(log.timestamp) }}
                </span>
              </div>
              <p class="mt-0.5 line-clamp-2 text-[10px] text-[var(--color-text-tertiary)]">
                {{ log.detail }}
              </p>
            </div>
          </div>
        </div>
      </template>

      <div v-else class="py-10 text-center text-xs text-[var(--color-text-tertiary)]">
        正在加载小镇状态…
      </div>
    </div>
  </aside>
</template>

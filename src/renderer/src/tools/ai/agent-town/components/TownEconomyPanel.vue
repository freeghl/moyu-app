<script setup lang="ts">
import { computed } from 'vue'
import type {
  TownEconomyConfig,
  TownExchangeRecord,
  TownTeam
} from '@shared/agentTown'
import {
  formatCompactNumber,
  formatGold,
  formatRelativeTime,
  TOWN_STATUS_META
} from '../constants'

const props = defineProps<{
  teams: TownTeam[]
  buildingCountByTeam: Record<string, number>
  exchanges: TownExchangeRecord[]
  economy: TownEconomyConfig
  selectedTeamId: string | null
}>()

const emit = defineEmits<{
  (e: 'select-team', teamId: string): void
}>()

const sortedTeams = computed(() => {
  return [...props.teams].sort((a, b) => {
    if (Boolean(a.vanished) !== Boolean(b.vanished)) return a.vanished ? 1 : -1
    return b.wallet.balance - a.wallet.balance
  })
})

const recentExchanges = computed(() => props.exchanges.slice(0, 12))
</script>

<template>
  <div class="grid h-full min-h-0 grid-cols-1 gap-3 overflow-y-auto p-3 lg:grid-cols-[minmax(0,1fr)_320px]">
    <!-- 左侧：团队与构建金卡片列表 -->
    <div class="min-w-0 space-y-2">
      <div class="flex items-center justify-between text-[11px] text-[var(--color-text-tertiary)]">
        <span>团队构建金账户（{{ teams.length }} 个团队）</span>
        <span>
          每日开销：<strong class="font-mono text-orange-300">{{ formatGold(economy.dailyUpkeepCost) }}</strong> 金
          · 汇率：<strong class="font-mono text-[var(--color-text-secondary)]">{{ economy.tokensPerUnit }}</strong>
          Token → <strong class="font-mono text-amber-300">{{ economy.goldPerUnit }}</strong> 金
        </span>
      </div>

      <div v-if="sortedTeams.length === 0" class="rounded-lg border border-dashed border-[var(--color-border-default)] py-8 text-center text-xs text-[var(--color-text-disabled)]">
        暂无团队数据，请先同步工作台或等待初始化
      </div>

      <div v-else class="grid grid-cols-1 gap-2 xl:grid-cols-2">
        <div
          v-for="team in sortedTeams"
          :key="team.id"
          class="group rounded-xl border bg-[var(--color-bg-surface)] p-3 transition-colors"
          :class="[
            team.vanished ? 'opacity-60 border-red-400/30' : '',
            selectedTeamId === team.id
              ? 'border-indigo-400/60 bg-indigo-500/8'
              : 'border-[var(--color-border-default)] hover:border-indigo-400/35'
          ]"
        >
          <!-- 头部 -->
          <div class="flex items-center justify-between gap-2">
            <button
              type="button"
              class="flex min-w-0 flex-1 items-center gap-2.5 text-left"
              @click="emit('select-team', team.id)"
            >
              <span
                class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 bg-[var(--color-bg-elevated)] text-base"
                :style="{ borderColor: team.color }"
              >
                {{ team.avatar }}
              </span>
              <div class="min-w-0 flex-1">
                <div class="flex items-center gap-1.5">
                  <span class="truncate text-xs font-semibold text-[var(--color-text-primary)] group-hover:text-indigo-200">
                    {{ team.name }}
                  </span>
                  <span
                    v-if="team.vanished"
                    class="inline-flex shrink-0 items-center rounded-full border border-red-400/40 bg-red-500/15 px-1.5 py-px text-[10px] text-red-200"
                  >
                    💨 已消失
                  </span>
                  <span
                    v-else-if="(team.missedUpkeepDays ?? 0) > 0"
                    class="inline-flex shrink-0 items-center rounded-full border border-orange-400/40 bg-orange-500/15 px-1.5 py-px text-[10px] text-orange-200"
                  >
                    🆘 低保 {{ team.missedUpkeepDays }}/3
                  </span>
                  <span
                    v-else-if="team.survivalStatus === 'warning'"
                    class="inline-flex shrink-0 items-center rounded-full border border-amber-400/40 bg-amber-500/15 px-1.5 py-px text-[10px] text-amber-200"
                  >
                    🟡 资金预警
                  </span>
                  <span
                    v-else
                    class="inline-flex shrink-0 items-center gap-1 rounded-full border px-1.5 py-px text-[10px]"
                    :style="{
                      color: TOWN_STATUS_META[team.status]?.color,
                      backgroundColor: TOWN_STATUS_META[team.status]?.bg,
                      borderColor: TOWN_STATUS_META[team.status]?.border
                    }"
                  >
                    <span
                      class="h-1.5 w-1.5 rounded-full"
                      :style="{ backgroundColor: TOWN_STATUS_META[team.status]?.color }"
                    />
                    {{ TOWN_STATUS_META[team.status]?.label ?? team.status }}
                  </span>
                  <span
                    v-if="!team.vanished"
                    class="inline-flex shrink-0 items-center rounded-full border px-1.5 py-px text-[10px]"
                    :class="
                      team.ateToday
                        ? 'border-emerald-400/35 bg-emerald-500/12 text-emerald-200'
                        : 'border-amber-400/35 bg-amber-500/12 text-amber-200'
                    "
                  >
                    {{ team.ateToday ? '🍜 已就餐' : '🍽️ 未就餐' }}
                  </span>
                </div>
                <div class="mt-0.5 truncate text-[10px] text-[var(--color-text-tertiary)]">
                  {{ team.currentActivity || TOWN_STATUS_META[team.status]?.fallbackActivity }}
                </div>
              </div>
            </button>

            <div class="shrink-0 text-right">
              <div class="font-mono text-sm font-semibold text-amber-300">
                {{ formatGold(team.wallet.balance) }}
              </div>
              <div class="text-[10px] text-[var(--color-text-tertiary)]">构建金余额</div>
            </div>
          </div>

          <!-- 指标行 -->
          <div class="mt-2.5 grid grid-cols-4 gap-1.5 rounded-lg bg-[var(--color-bg-base)]/60 p-2 text-center">
            <div>
              <div class="font-mono text-[11px] font-medium text-sky-300">
                {{ formatCompactNumber(team.wallet.totalTokensConsumed) }}
              </div>
              <div class="text-[9px] text-[var(--color-text-tertiary)]">消耗 Token</div>
            </div>
            <div>
              <div class="font-mono text-[11px] font-medium text-emerald-300">
                +{{ formatGold(team.wallet.totalGoldEarned) }}
              </div>
              <div class="text-[9px] text-[var(--color-text-tertiary)]">累计获得</div>
            </div>
            <div>
              <div class="font-mono text-[11px] font-medium text-orange-300">
                -{{ formatGold(team.wallet.totalGoldSpent) }}
              </div>
              <div class="text-[9px] text-[var(--color-text-tertiary)]">累计支出</div>
            </div>
            <div>
              <div class="font-mono text-[11px] font-medium text-[var(--color-text-primary)]">
                {{ buildingCountByTeam[team.id] ?? 0 }}
              </div>
              <div class="text-[9px] text-[var(--color-text-tertiary)]">名下建筑</div>
            </div>
          </div>

          <!-- 底部观测统计 -->
          <div class="mt-2.5 flex items-center justify-between gap-2 text-[10px] text-[var(--color-text-disabled)]">
            <span class="truncate">
              待结转 {{ formatCompactNumber(team.wallet.pendingTokens) }} Token
              <template v-if="(team.debts ?? []).reduce((s, d) => s + d.amount, 0) > 0">
                · <span class="font-mono text-pink-300">欠款 {{ formatGold((team.debts ?? []).reduce((s, d) => s + d.amount, 0)) }} 金</span>
              </template>
            </span>
            <span class="shrink-0 font-mono">
              已建 {{ team.stats.buildingsBuilt }} 座 · 交流 {{ team.stats.chatsSent }} 次
            </span>
          </div>
        </div>
      </div>
    </div>

    <!-- 右侧：近期 Token 兑换流水 -->
    <div class="flex min-h-0 flex-col rounded-xl border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-2.5">
      <div class="mb-2 flex shrink-0 items-center justify-between">
        <span class="text-[11px] font-semibold text-[var(--color-text-secondary)]">
          🪙 近期兑换流水
        </span>
        <span class="font-mono text-[10px] text-[var(--color-text-disabled)]">
          共 {{ exchanges.length }} 笔
        </span>
      </div>

      <div v-if="recentExchanges.length === 0" class="flex flex-1 items-center justify-center py-6 text-xs text-[var(--color-text-disabled)]">
        暂无兑换记录
      </div>
      <div v-else class="flex-1 space-y-1.5 overflow-y-auto pr-0.5">
        <div
          v-for="rec in recentExchanges"
          :key="rec.id"
          class="rounded-lg border border-[var(--color-border-muted)] bg-[var(--color-bg-base)]/60 px-2.5 py-2 text-[11px]"
        >
          <div class="flex items-center justify-between gap-2">
            <button
              type="button"
              class="truncate font-medium text-[var(--color-text-primary)] hover:text-indigo-300 hover:underline"
              @click="emit('select-team', rec.teamId)"
            >
              {{ rec.teamName }}
            </button>
            <span class="shrink-0 font-mono text-[11px] font-semibold text-amber-300">
              +{{ formatGold(rec.gold) }} 金
            </span>
          </div>
          <div class="mt-0.5 flex items-center justify-between gap-2 text-[10px] text-[var(--color-text-tertiary)]">
            <span class="font-mono">
              {{ formatCompactNumber(rec.tokens) }} Token · {{ rec.sourceCallCount }} 次调用
            </span>
            <span class="shrink-0 text-[var(--color-text-disabled)]">
              {{ formatRelativeTime(rec.createdAt) }}
            </span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import type { TownLogEntry, TownLogType, TownTeam } from '@shared/agentTown'
import {
  formatCompactNumber,
  formatGold,
  formatRelativeTime,
  TOWN_LOG_META
} from '../constants'

const props = defineProps<{
  logs: TownLogEntry[]
  teams: TownTeam[]
  teamMap: Map<string, TownTeam>
}>()

const emit = defineEmits<{
  (e: 'select-team', teamId: string): void
  (e: 'select-building', buildingId: string): void
}>()

const filterType = ref<TownLogType | 'all'>('all')
const filterTeamId = ref<string>('all')

const typeOptions: Array<{ value: TownLogType | 'all'; label: string; icon?: string }> = [
  { value: 'all', label: '全部类型' },
  { value: 'token_exchange', label: TOWN_LOG_META.token_exchange.label, icon: TOWN_LOG_META.token_exchange.icon },
  { value: 'build', label: TOWN_LOG_META.build.label, icon: TOWN_LOG_META.build.icon },
  { value: 'construct', label: TOWN_LOG_META.construct.label, icon: TOWN_LOG_META.construct.icon },
  { value: 'upgrade', label: TOWN_LOG_META.upgrade.label, icon: TOWN_LOG_META.upgrade.icon },
  { value: 'facility_income', label: TOWN_LOG_META.facility_income.label, icon: TOWN_LOG_META.facility_income.icon },
  { value: 'facility_use', label: TOWN_LOG_META.facility_use.label, icon: TOWN_LOG_META.facility_use.icon },
  { value: 'chat', label: TOWN_LOG_META.chat.label, icon: TOWN_LOG_META.chat.icon },
  { value: 'loan', label: TOWN_LOG_META.loan.label, icon: TOWN_LOG_META.loan.icon },
  { value: 'upkeep', label: TOWN_LOG_META.upkeep.label, icon: TOWN_LOG_META.upkeep.icon },
  { value: 'vanish', label: TOWN_LOG_META.vanish.label, icon: TOWN_LOG_META.vanish.icon },
  { value: 'activity', label: TOWN_LOG_META.activity.label, icon: TOWN_LOG_META.activity.icon }
]

const filteredLogs = computed(() => {
  return props.logs.filter((log) => {
    if (filterType.value !== 'all' && log.type !== filterType.value) return false
    if (filterTeamId.value !== 'all') {
      const hitActor = log.actorTeamId === filterTeamId.value
      const hitParticipant = log.participantTeamIds?.includes(filterTeamId.value) ?? false
      if (!hitActor && !hitParticipant) return false
    }
    return true
  })
})

const hasFilter = computed(() => filterType.value !== 'all' || filterTeamId.value !== 'all')

function resetFilters(): void {
  filterType.value = 'all'
  filterTeamId.value = 'all'
}

function formatClock(timestamp: number): string {
  const date = new Date(timestamp)
  const hh = String(date.getHours()).padStart(2, '0')
  const mi = String(date.getMinutes()).padStart(2, '0')
  const ss = String(date.getSeconds()).padStart(2, '0')
  return `${hh}:${mi}:${ss}`
}
</script>

<template>
  <div class="flex h-full min-h-0 flex-col overflow-hidden">
    <!-- 筛选栏 -->
    <div class="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[var(--color-border-muted)] px-3 py-2">
      <div class="flex flex-wrap items-center gap-1.5">
        <button
          v-for="opt in typeOptions"
          :key="opt.value"
          type="button"
          class="rounded-full border px-2 py-0.5 text-[10px] transition-colors"
          :class="
            filterType === opt.value
              ? 'border-indigo-400/50 bg-indigo-500/20 text-indigo-100'
              : 'border-[var(--color-border-default)] bg-[var(--color-bg-surface)] text-[var(--color-text-tertiary)] hover:text-[var(--color-text-primary)]'
          "
          @click="filterType = opt.value"
        >
          <span v-if="opt.icon" class="mr-0.5">{{ opt.icon }}</span>
          {{ opt.label }}
        </button>
      </div>

      <div class="flex items-center gap-2">
        <select
          v-model="filterTeamId"
          class="rounded-md border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-2 py-1 text-[11px] text-[var(--color-text-secondary)] outline-none focus:border-indigo-400/60"
        >
          <option value="all">全部团队</option>
          <option v-for="team in teams" :key="team.id" :value="team.id">
            {{ team.avatar }} {{ team.name }}
          </option>
        </select>

        <button
          v-if="hasFilter"
          type="button"
          class="rounded-md border border-[var(--color-border-default)] px-2 py-1 text-[10px] text-[var(--color-text-tertiary)] hover:bg-[var(--color-bg-overlay)] hover:text-[var(--color-text-primary)]"
          @click="resetFilters"
        >
          重置
        </button>

        <span class="font-mono text-[10px] text-[var(--color-text-disabled)]">
          {{ filteredLogs.length }} / {{ logs.length }}
        </span>
      </div>
    </div>

    <!-- 时间线列表 -->
    <div class="flex-1 overflow-y-auto px-3 py-2">
      <div
        v-if="filteredLogs.length === 0"
        class="flex h-full min-h-[120px] items-center justify-center text-xs text-[var(--color-text-disabled)]"
      >
        {{ hasFilter ? '当前筛选条件下暂无日志' : '暂无小镇行为日志' }}
      </div>

      <div v-else class="relative space-y-2 border-l border-[var(--color-border-default)] pl-3.5">
        <div
          v-for="log in filteredLogs"
          :key="log.id"
          class="relative rounded-lg border border-[var(--color-border-muted)] bg-[var(--color-bg-surface)] px-3 py-2 text-xs transition-colors hover:border-indigo-400/35"
        >
          <!-- 时间线圆点 -->
          <span
            class="absolute -left-[20px] top-3 h-2.5 w-2.5 rounded-full border-2 border-[var(--color-bg-elevated)]"
            :style="{ backgroundColor: TOWN_LOG_META[log.type]?.color ?? '#94a3b8' }"
          />

          <div class="flex flex-wrap items-start justify-between gap-2">
            <div class="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
              <span
                class="inline-flex shrink-0 items-center gap-1 rounded px-1.5 py-px text-[10px] font-medium"
                :style="{
                  color: TOWN_LOG_META[log.type]?.color,
                  backgroundColor: `${TOWN_LOG_META[log.type]?.color ?? '#94a3b8'}22`
                }"
              >
                {{ TOWN_LOG_META[log.type]?.icon }} {{ TOWN_LOG_META[log.type]?.label }}
              </span>
              <span class="truncate font-medium text-[var(--color-text-primary)]">
                {{ log.title }}
              </span>
            </div>

            <div class="flex shrink-0 items-center gap-2 text-[10px] text-[var(--color-text-disabled)]">
              <span class="font-mono">{{ formatClock(log.timestamp) }}</span>
              <span>{{ formatRelativeTime(log.timestamp) }}</span>
            </div>
          </div>

          <p class="mt-1 whitespace-pre-wrap break-words text-[11px] leading-relaxed text-[var(--color-text-secondary)]">
            {{ log.detail }}
          </p>

          <!-- 关联实体与数值标签 -->
          <div class="mt-1.5 flex flex-wrap items-center gap-1.5 text-[10px]">
            <button
              v-if="log.actorTeamId"
              type="button"
              class="inline-flex items-center gap-1 rounded border border-[var(--color-border-default)] bg-[var(--color-bg-base)]/60 px-1.5 py-px text-[var(--color-text-secondary)] transition-colors hover:border-indigo-400/50 hover:text-indigo-200"
              @click="emit('select-team', log.actorTeamId)"
            >
              <span>{{ teamMap.get(log.actorTeamId)?.avatar ?? '👥' }}</span>
              <span>{{ log.actorTeamName }}</span>
            </button>

            <button
              v-if="log.buildingId"
              type="button"
              class="inline-flex items-center gap-1 rounded border border-emerald-400/30 bg-emerald-500/10 px-1.5 py-px text-emerald-200 transition-colors hover:bg-emerald-500/20"
              @click="emit('select-building', log.buildingId)"
            >
              <span>📍</span>
              <span>{{ log.buildingName || '查看建筑' }}</span>
            </button>

            <span
              v-if="typeof log.amountGold === 'number' && log.amountGold !== 0"
              class="rounded px-1.5 py-px font-mono font-medium"
              :class="
                log.amountGold > 0
                  ? 'bg-amber-500/15 text-amber-300'
                  : 'bg-orange-500/15 text-orange-300'
              "
            >
              {{ log.amountGold > 0 ? '+' : '' }}{{ formatGold(log.amountGold) }} 构建金
            </span>

            <span
              v-if="typeof log.amountTokens === 'number' && log.amountTokens > 0"
              class="rounded bg-sky-500/15 px-1.5 py-px font-mono text-sky-300"
            >
              {{ formatCompactNumber(log.amountTokens) }} Token
            </span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

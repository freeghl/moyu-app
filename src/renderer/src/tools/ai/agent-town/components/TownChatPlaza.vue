<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  TOWN_BUILDING_BLUEPRINTS,
  type TownBuilding,
  type TownChatRecord,
  type TownTeam
} from '@shared/agentTown'
import { formatGold, formatRelativeTime } from '../constants'

type ChatFilter = 'all' | 'loan_request' | 'share'

const props = defineProps<{
  chats: TownChatRecord[]
  buildings: TownBuilding[]
  teamMap: Map<string, TownTeam>
}>()

const emit = defineEmits<{
  (e: 'select-team', teamId: string): void
  (e: 'select-building', buildingId: string): void
}>()

const activeFilter = ref<ChatFilter>('all')

const filterOptions: Array<{ value: ChatFilter; label: string }> = [
  { value: 'all', label: '全部对话' },
  { value: 'loan_request', label: '🤝 借贷协商' },
  { value: 'share', label: '💬 日常分享' }
]

const buildingMap = computed(() => {
  const map = new Map<string, TownBuilding>()
  for (const b of props.buildings) map.set(b.id, b)
  return map
})

const filteredChats = computed(() => {
  if (activeFilter.value === 'all') return props.chats
  if (activeFilter.value === 'loan_request') {
    return props.chats.filter((c) => c.kind === 'loan_request')
  }
  return props.chats.filter((c) => c.kind !== 'loan_request')
})

const loanCount = computed(() => props.chats.filter((c) => c.kind === 'loan_request').length)
</script>

<template>
  <div class="flex h-full min-h-0 flex-col overflow-hidden">
    <!-- 顶部观测筛选栏 -->
    <div
      class="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[var(--color-border-muted)] px-3 py-2"
    >
      <div class="flex flex-wrap items-center gap-1.5">
        <button
          v-for="opt in filterOptions"
          :key="opt.value"
          type="button"
          class="rounded-full border px-2.5 py-0.5 text-[10px] transition-colors"
          :class="
            activeFilter === opt.value
              ? 'border-violet-400/50 bg-violet-500/20 text-violet-100'
              : 'border-[var(--color-border-default)] bg-[var(--color-bg-surface)] text-[var(--color-text-tertiary)] hover:text-[var(--color-text-primary)]'
          "
          @click="activeFilter = opt.value"
        >
          {{ opt.label }}
        </button>
      </div>
      <div class="text-[11px] text-[var(--color-text-tertiary)]">
        团队自主交流与资金借贷记录（共 {{ chats.length }} 条，借贷 {{ loanCount }} 次）
      </div>
    </div>

    <!-- 对话动态流 -->
    <div class="flex-1 space-y-2.5 overflow-y-auto p-3">
      <div
        v-if="filteredChats.length === 0"
        class="flex h-full min-h-[120px] items-center justify-center text-xs text-[var(--color-text-disabled)]"
      >
        {{
          activeFilter === 'all'
            ? '团队们正在自主规划中，很快会在这里发起交流或借贷协商'
            : '当前筛选下暂无对话记录'
        }}
      </div>

      <article
        v-for="chat in filteredChats"
        :key="chat.id"
        class="rounded-xl border p-3"
        :class="
          chat.kind === 'loan_request'
            ? chat.loan?.status === 'accepted'
              ? 'border-emerald-400/30 bg-emerald-500/[0.04]'
              : 'border-rose-400/30 bg-rose-500/[0.04]'
            : 'border-[var(--color-border-default)] bg-[var(--color-bg-surface)]'
        "
      >
        <!-- 发起者与对象 -->
        <div class="flex flex-wrap items-start justify-between gap-2">
          <div class="flex min-w-0 items-center gap-2">
            <button
              type="button"
              class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border bg-[var(--color-bg-elevated)] text-sm transition-transform hover:scale-105"
              :style="{ borderColor: teamMap.get(chat.fromTeamId)?.color ?? '#64748b' }"
              @click="emit('select-team', chat.fromTeamId)"
            >
              {{ teamMap.get(chat.fromTeamId)?.avatar ?? '👥' }}
            </button>
            <div class="min-w-0">
              <div class="flex flex-wrap items-center gap-1.5 text-xs">
                <button
                  type="button"
                  class="font-semibold text-[var(--color-text-primary)] hover:text-indigo-300 hover:underline"
                  @click="emit('select-team', chat.fromTeamId)"
                >
                  {{ chat.fromTeamName }}
                </button>
                <span class="text-[10px] text-[var(--color-text-disabled)]">→</span>
                <span
                  v-if="chat.toTeamNames.length === 0"
                  class="rounded bg-[var(--color-bg-base)] px-1.5 py-px text-[10px] text-[var(--color-text-tertiary)]"
                >
                  全镇广播
                </span>
                <button
                  v-for="(targetId, idx) in chat.toTeamIds"
                  :key="targetId"
                  type="button"
                  class="rounded bg-violet-500/12 px-1.5 py-px text-[10px] text-violet-200 hover:bg-violet-500/22"
                  @click="emit('select-team', targetId)"
                >
                  @{{ chat.toTeamNames[idx] || targetId }}
                </button>
                <span
                  v-if="chat.kind === 'loan_request'"
                  class="rounded bg-pink-500/20 px-1.5 py-px text-[10px] font-medium text-pink-200"
                >
                  🤝 借贷协商
                </span>
                <span
                  v-if="chat.aiGenerated"
                  class="rounded bg-indigo-500/20 px-1.5 py-px text-[10px] text-indigo-300"
                >
                  AI
                </span>
              </div>
              <div class="mt-0.5 text-[11px] font-medium text-indigo-200">
                # {{ chat.topic }}
              </div>
            </div>
          </div>

          <span class="shrink-0 text-[10px] text-[var(--color-text-disabled)]">
            {{ formatRelativeTime(chat.timestamp) }}
          </span>
        </div>

        <!-- 借贷协商结构化横幅 -->
        <div
          v-if="chat.kind === 'loan_request' && chat.loan"
          class="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-[11px]"
          :class="
            chat.loan.status === 'accepted'
              ? 'border-emerald-400/30 bg-emerald-500/10 text-emerald-100'
              : 'border-rose-400/30 bg-rose-500/10 text-rose-100'
          "
        >
          <div class="flex flex-wrap items-center gap-2">
            <span>
              申请金额：
              <strong class="font-mono text-amber-300">{{ formatGold(chat.loan.amount) }} 构建金</strong>
            </span>
            <span class="opacity-40">|</span>
            <span>
              借款用途：
              <strong v-if="chat.loan.purpose === 'upkeep'" class="text-orange-200">
                🆘 每日生活开销应急
              </strong>
              <strong v-else>
                {{ TOWN_BUILDING_BLUEPRINTS[chat.loan.targetBuildingType]?.icon }}
                「{{ chat.loan.targetBuildingName }}」
              </strong>
            </span>
          </div>
          <span
            class="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold"
            :class="
              chat.loan.status === 'accepted'
                ? 'bg-emerald-500/25 text-emerald-200'
                : 'bg-rose-500/25 text-rose-200'
            "
          >
            {{ chat.loan.status === 'accepted' ? '✅ 已同意出借' : '❌ 已婉拒' }}
          </span>
        </div>

        <!-- 正文 -->
        <p class="mt-2 whitespace-pre-wrap break-words text-xs leading-relaxed text-[var(--color-text-secondary)]">
          {{ chat.content }}
        </p>

        <!-- 关联建筑 -->
        <div v-if="chat.buildingId && buildingMap.get(chat.buildingId)" class="mt-2 flex items-center gap-1.5">
          <button
            type="button"
            class="inline-flex items-center gap-1 rounded border border-emerald-400/35 bg-emerald-500/10 px-2 py-0.5 text-[10px] text-emerald-200 transition-colors hover:bg-emerald-500/20"
            @click="emit('select-building', chat.buildingId)"
          >
            <span>{{ buildingMap.get(chat.buildingId)!.icon }}</span>
            <span>{{ buildingMap.get(chat.buildingId)!.name }}</span>
            <span class="opacity-70">Lv.{{ buildingMap.get(chat.buildingId)!.level }}</span>
          </button>
        </div>

        <!-- 回应列表 -->
        <div
          v-if="chat.replies.length > 0"
          class="mt-2 space-y-1.5 rounded-lg border border-[var(--color-border-muted)] bg-[var(--color-bg-base)]/60 p-2"
        >
          <div
            v-for="reply in chat.replies"
            :key="reply.id"
            class="flex items-start gap-2 text-[11px]"
          >
            <button
              type="button"
              class="shrink-0 font-medium text-indigo-300 hover:underline"
              @click="emit('select-team', reply.teamId)"
            >
              {{ teamMap.get(reply.teamId)?.avatar ?? '💬' }} {{ reply.teamName }}:
            </button>
            <span class="min-w-0 flex-1 break-words text-[var(--color-text-secondary)]">
              {{ reply.content }}
            </span>
            <span class="shrink-0 text-[10px] text-[var(--color-text-disabled)]">
              {{ formatRelativeTime(reply.timestamp) }}
            </span>
          </div>
        </div>
      </article>
    </div>
  </div>
</template>

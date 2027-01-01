<script setup lang="ts">
import { useNavStore, useTabStore, useUpdateStore } from '../stores'
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import type { TimeCoachStatus } from '@shared/timeCoach'
import { formatDuration } from '../tools/system/time-coach/constants'

const tabStore = useTabStore()
const navStore = useNavStore()
const updateStore = useUpdateStore()
const timeCoachStatus = ref<TimeCoachStatus | null>(null)
let unsubscribeTimeCoach: (() => void) | null = null

const currentToolName = computed(() => {
  return tabStore.activeTab?.name ?? null
})

const updateHint = computed(() => {
  const phase = updateStore.state.phase
  if (phase === 'downloaded') return '更新待安装'
  if (phase === 'available' || phase === 'downloading') return '发现新版本'
  return ''
})

function openTimeCoach(): void {
  tabStore.openTool('time-coach')
}

function openSettings(): void {
  navStore.setWorkspace('settings')
}

function openChangelog(): void {
  updateStore.openChangelog()
}

onMounted(() => {
  if (window.api?.timeCoach) {
    void window.api.timeCoach.getStatus().then((st) => {
      timeCoachStatus.value = st
    })
    unsubscribeTimeCoach = window.api.timeCoach.onStatusChanged((st) => {
      timeCoachStatus.value = st
    })
  }
})

onBeforeUnmount(() => {
  unsubscribeTimeCoach?.()
})
</script>

<template>
  <footer
    class="flex items-center justify-between gap-4 px-3 shrink-0 border-t select-none text-[11px] whitespace-nowrap overflow-hidden"
    :style="{
      height: 'var(--statusbar-height)',
      background: 'var(--shell-bg)',
      borderColor: 'var(--color-border-muted)',
      color: 'var(--color-text-tertiary)',
      backdropFilter: 'blur(14px)',
      WebkitBackdropFilter: 'blur(14px)'
    }"
  >
    <div class="flex items-center gap-2.5 min-w-0">
      <div class="flex items-center gap-2 shrink-0">
        <span class="relative flex h-2 w-2">
          <span class="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75" style="background: var(--color-success)"></span>
          <span class="relative inline-flex rounded-full h-2 w-2" style="background: var(--color-success)"></span>
        </span>
        <span class="font-medium" style="color: var(--color-text-secondary)">就绪</span>
      </div>

      <span v-if="currentToolName" class="text-zinc-600 shrink-0">/</span>

      <span v-if="currentToolName" class="font-medium truncate min-w-0 max-w-[200px]" style="color: var(--color-accent-hover)">
        {{ currentToolName }}
      </span>
    </div>

    <div class="hidden lg:flex items-center gap-1.5 shrink-0 opacity-60 hover:opacity-100 transition-opacity">
      <span>按下</span>
      <span class="kbd-badge">Ctrl</span>
      <span class="kbd-badge">K</span>
      <span>呼出全局命令面板</span>
    </div>

    <div class="flex items-center gap-2.5 font-mono shrink-0">
      <button
        v-if="timeCoachStatus && timeCoachStatus.state !== 'stopped'"
        type="button"
        class="flex items-center gap-1.5 rounded px-1.5 py-0.5 transition hover:bg-white/10"
        :title="timeCoachStatus.breakReminderDue ? '连续专注较久，建议休息一下' : '点击打开工作统计'"
        @click="openTimeCoach"
      >
        <span
          class="h-1.5 w-1.5 rounded-full"
          :style="{
            background:
              timeCoachStatus.state === 'active'
                ? 'var(--color-success)'
                : 'var(--color-warning)'
          }"
        />
        <span>
          工作 {{ formatDuration(timeCoachStatus.todayWorkSec) }} · 摸鱼 {{ formatDuration(timeCoachStatus.todayLeisureSec ?? 0) }}
        </span>
      </button>
      <span v-if="timeCoachStatus && timeCoachStatus.state !== 'stopped'" class="text-zinc-700">|</span>
      <span>已打开标签: {{ tabStore.tabs.length }}</span>
      <span class="text-zinc-700">|</span>
      <button
        v-if="updateHint"
        type="button"
        class="flex items-center gap-1.5 cursor-pointer rounded px-1.5 py-0.5 transition hover:bg-white/10"
        title="点击打开设置查看更新"
        @click="openSettings"
      >
        <span class="h-1.5 w-1.5 rounded-full" style="background: var(--color-accent)"></span>
        <span>{{ updateHint }}</span>
      </button>
      <span v-if="updateHint" class="text-zinc-700">|</span>
      <button
        type="button"
        class="cursor-pointer rounded px-1.5 py-0.5 transition hover:bg-white/10 hover:text-(--color-text-primary)"
        title="点击查看历次更新日志"
        @click="openChangelog"
      >
        v{{ updateStore.state.currentVersion || '1.0.0' }}
      </button>
    </div>
  </footer>
</template>

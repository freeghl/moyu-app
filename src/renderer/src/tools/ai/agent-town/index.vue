<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  DEFAULT_TOWN_ECONOMY,
  DEFAULT_TOWN_GRID,
  DEFAULT_TOWN_SIMULATION,
  type TownUpdateEconomyRequest,
  type TownUpdateSimulationRequest
} from '@shared/agentTown'
import TownChatPlaza from './components/TownChatPlaza.vue'
import TownEconomyPanel from './components/TownEconomyPanel.vue'
import TownInspector from './components/TownInspector.vue'
import TownLogTimeline from './components/TownLogTimeline.vue'
import TownMapCanvas from './components/TownMapCanvas.vue'
import TownSettingsModal from './components/TownSettingsModal.vue'
import { formatGold } from './constants'
import { useAgentTown } from './useAgentTown'

type ConsoleTab = 'economy' | 'logs' | 'chats'

const town = useAgentTown()

const activeTab = ref<ConsoleTab>('economy')
const consoleOpen = ref(true)
const settingsOpen = ref(false)

const grid = computed(() => town.snapshot.value?.grid ?? DEFAULT_TOWN_GRID)
const economy = computed(() => town.snapshot.value?.economy ?? DEFAULT_TOWN_ECONOMY)
const simulation = computed(() => town.snapshot.value?.simulation ?? DEFAULT_TOWN_SIMULATION)
const summary = computed(() => town.snapshot.value?.summary ?? null)
const tickCount = computed(() => town.snapshot.value?.tickCount ?? 0)
const townDay = computed(() => town.snapshot.value?.townDay ?? 1)
const ticksUntilUpkeep = computed(() => {
  const perDay = economy.value.ticksPerDay || 6
  const used = town.snapshot.value?.ticksInCurrentDay ?? 0
  return Math.max(1, perDay - used)
})
const logs = computed(() => town.snapshot.value?.logs ?? [])
const chats = computed(() => town.snapshot.value?.chats ?? [])
const exchanges = computed(() => town.snapshot.value?.exchanges ?? [])
const selectedTeamId = computed(() =>
  town.selection.value?.kind === 'team' ? town.selection.value.id : null
)

function toggleAutoEvolve(): void {
  void town.updateSimulation({ autoEvolve: !simulation.value.autoEvolve })
}

async function handleSaveSettings(payload: {
  economy: TownUpdateEconomyRequest
  simulation: TownUpdateSimulationRequest
}): Promise<void> {
  const ecoOk = await town.updateEconomy(payload.economy)
  if (!ecoOk) return
  const simOk = await town.updateSimulation(payload.simulation)
  if (simOk) settingsOpen.value = false
}

function switchTab(tab: ConsoleTab): void {
  if (activeTab.value === tab && consoleOpen.value) {
    consoleOpen.value = false
    return
  }
  activeTab.value = tab
  consoleOpen.value = true
}
</script>

<template>
  <div class="flex h-full w-full flex-col overflow-hidden bg-[var(--color-bg-base)] text-[var(--color-text-primary)]">
    <!-- 顶部观测与控制栏 -->
    <header
      class="flex min-h-14 shrink-0 flex-wrap items-center justify-between gap-3 border-b border-[var(--color-border-default)] bg-[var(--color-bg-elevated)] px-4 py-2"
    >
      <div class="flex min-w-0 items-center gap-3">
        <div
          class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-indigo-400/30 bg-indigo-500/15 text-lg"
        >
          🏘️
        </div>
        <div class="min-w-0">
          <div class="flex items-center gap-2">
            <h1 class="truncate text-sm font-semibold text-[var(--color-text-primary)]">
              Agent 小镇
            </h1>
            <span
              class="shrink-0 rounded-full border border-amber-400/35 bg-amber-500/12 px-2 py-0.5 font-mono text-[10px] text-amber-200"
            >
              第 {{ townDay }} 天
            </span>
            <span
              class="shrink-0 rounded-full border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-2 py-0.5 font-mono text-[10px] text-[var(--color-text-tertiary)]"
            >
              第 {{ tickCount }} 轮 · 距日结 {{ ticksUntilUpkeep }} 轮
            </span>
            <span
              v-if="simulation.autoEvolve"
              class="inline-flex shrink-0 items-center gap-1 rounded-full border border-emerald-400/35 bg-emerald-500/12 px-2 py-0.5 text-[10px] text-emerald-300"
            >
              <span class="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
              自主演进中 · 每 {{ simulation.intervalSeconds }}s
            </span>
            <span
              v-else
              class="inline-flex shrink-0 items-center gap-1 rounded-full border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-2 py-0.5 text-[10px] text-[var(--color-text-tertiary)]"
            >
              自主演进已暂停
            </span>
          </div>
          <div
            v-if="summary"
            class="mt-0.5 flex flex-wrap items-center gap-3 text-[11px] text-[var(--color-text-tertiary)]"
          >
            <span>存活团队 <strong class="font-mono text-[var(--color-text-secondary)]">{{ summary.activeTeamCount }} / {{ summary.teamCount }}</strong></span>
            <span>日开销 <strong class="font-mono text-orange-300">{{ formatGold(economy.dailyUpkeepCost) }} 金</strong></span>
            <span>建筑数 <strong class="font-mono text-emerald-300">{{ summary.buildingCount }}</strong><template v-if="summary.underConstructionCount">（施工中 <strong class="font-mono text-amber-300">{{ summary.underConstructionCount }}</strong>）</template></span>
            <span>总构建金 <strong class="font-mono text-amber-300">{{ formatGold(summary.totalGoldBalance) }}</strong></span>
          </div>
        </div>
      </div>

      <!-- 操作按钮组 -->
      <div class="flex shrink-0 flex-wrap items-center gap-2">
        <span
          v-if="town.isAiConfigured.value && town.defaultAiProfile.value"
          class="hidden items-center gap-1.5 rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-1.5 text-[11px] text-emerald-300 xl:inline-flex"
          :title="`当前使用全局 AI 配置：${town.defaultAiProfile.value.name}`"
        >
          <span class="h-1.5 w-1.5 rounded-full bg-emerald-400" />
          <span class="max-w-[120px] truncate">{{ town.defaultAiProfile.value.name }}</span>
        </span>

        <!-- 自动演进开关 -->
        <button
          type="button"
          class="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs transition-colors disabled:opacity-50"
          :class="
            simulation.autoEvolve
              ? 'border-emerald-400/45 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25'
              : 'border-[var(--color-border-default)] bg-[var(--color-bg-surface)] text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-overlay)]'
          "
          :disabled="town.updatingConfig.value"
          @click="toggleAutoEvolve"
        >
          <span
            class="h-2 w-2 rounded-full"
            :class="simulation.autoEvolve ? 'bg-emerald-400' : 'bg-[var(--color-text-disabled)]'"
          />
          <span>{{ simulation.autoEvolve ? '暂停自主演进' : '恢复自主演进' }}</span>
        </button>

        <!-- 汇率配置入口 -->
        <button
          type="button"
          class="rounded-lg border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-2.5 py-1.5 text-xs text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-bg-overlay)] hover:text-[var(--color-text-primary)]"
          @click="settingsOpen = true"
        >
          汇率与演进配置
        </button>

        <button
          type="button"
          class="rounded-lg border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-2.5 py-1.5 text-xs text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-bg-overlay)] hover:text-[var(--color-text-primary)] disabled:opacity-50"
          :disabled="town.loading.value"
          @click="town.refresh()"
        >
          {{ town.loading.value ? '刷新中…' : '刷新' }}
        </button>

        <button
          type="button"
          class="rounded-lg border border-amber-400/35 bg-amber-500/12 px-3 py-1.5 text-xs font-medium text-amber-200 transition-colors hover:bg-amber-500/22 disabled:opacity-50"
          :disabled="town.syncing.value"
          @click="town.syncExchange(false)"
        >
          {{ town.syncing.value ? '同步中…' : '同步工作台 Token' }}
        </button>
      </div>
    </header>

    <!-- 未配置全局 AI 醒目提醒条 -->
    <div
      v-if="!town.isAiConfigured.value"
      class="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-amber-400/35 bg-amber-500/12 px-4 py-1.5 text-xs text-amber-100"
    >
      <div class="flex items-center gap-2">
        <span>⚠️</span>
        <span>尚未配置全局 AI 模型，团队当前通过内置规则自主建造、借贷协商与交流；配置后可获得更智能的决策与更自然的对话。</span>
      </div>
      <button
        type="button"
        class="shrink-0 rounded-md border border-amber-300/50 bg-amber-500/25 px-2.5 py-1 text-[11px] font-medium text-amber-100 transition-colors hover:bg-amber-500/35"
        @click="town.openAiConfig()"
      >
        前往配置 AI 模型
      </button>
    </div>

    <!-- 错误提示条 -->
    <div
      v-if="town.error.value"
      class="flex shrink-0 items-center justify-between gap-2 border-b border-red-500/25 bg-red-500/10 px-4 py-1.5 text-xs text-red-300"
    >
      <span class="truncate">{{ town.error.value }}</span>
      <button
        type="button"
        class="shrink-0 text-[11px] text-red-200 hover:underline"
        @click="town.error.value = ''"
      >
        关闭
      </button>
    </div>

    <!-- 主工作区：上方地图+详情，下方观测控制台 -->
    <div class="relative flex min-h-0 flex-1 flex-col overflow-hidden">
      <!-- 地图 + 右侧详情栏 -->
      <div class="flex min-h-0 flex-1 overflow-hidden">
        <TownMapCanvas
          :grid="grid"
          :teams="town.teams.value"
          :buildings="town.buildings.value"
          :team-map="town.teamMap.value"
          :selection="town.selection.value"
          :recent-buildings="town.recentBuildings.value"
          @select-building="town.selectBuilding"
          @select-team="town.selectTeam"
          @clear-selection="town.clearSelection"
        />

        <TownInspector
          :snapshot="town.snapshot.value"
          :economy="economy"
          :selected-building="town.selectedBuilding.value"
          :selected-team="town.selectedTeam.value"
          :selected-building-owner="town.selectedBuildingOwner.value"
          :selected-team-buildings="town.selectedTeamBuildings.value"
          @select-building="town.selectBuilding"
          @select-team="town.selectTeam"
          @clear-selection="town.clearSelection"
        />
      </div>

      <!-- 底部观测控制台（可折叠） -->
      <section
        class="flex shrink-0 flex-col border-t border-[var(--color-border-default)] bg-[var(--color-bg-elevated)] transition-[height] duration-200"
        :class="consoleOpen ? 'h-[300px]' : 'h-9'"
      >
        <!-- 控制台 Tab 栏 -->
        <div
          class="flex h-9 shrink-0 items-center justify-between border-b border-[var(--color-border-muted)] px-3"
        >
          <div class="flex items-center gap-1">
            <button
              type="button"
              class="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors"
              :class="
                consoleOpen && activeTab === 'economy'
                  ? 'bg-amber-500/15 text-amber-200'
                  : 'text-[var(--color-text-tertiary)] hover:bg-[var(--color-bg-surface)] hover:text-[var(--color-text-primary)]'
              "
              @click="switchTab('economy')"
            >
              <span>🪙</span>
              <span>构建金看板</span>
              <span class="font-mono text-[10px] opacity-75">{{ town.teams.value.length }}</span>
            </button>

            <button
              type="button"
              class="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors"
              :class="
                consoleOpen && activeTab === 'logs'
                  ? 'bg-sky-500/15 text-sky-200'
                  : 'text-[var(--color-text-tertiary)] hover:bg-[var(--color-bg-surface)] hover:text-[var(--color-text-primary)]'
              "
              @click="switchTab('logs')"
            >
              <span>📜</span>
              <span>行为日志流</span>
              <span class="font-mono text-[10px] opacity-75">{{ logs.length }}</span>
            </button>

            <button
              type="button"
              class="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors"
              :class="
                consoleOpen && activeTab === 'chats'
                  ? 'bg-violet-500/15 text-violet-200'
                  : 'text-[var(--color-text-tertiary)] hover:bg-[var(--color-bg-surface)] hover:text-[var(--color-text-primary)]'
              "
              @click="switchTab('chats')"
            >
              <span>💬</span>
              <span>交流广场</span>
              <span class="font-mono text-[10px] opacity-75">{{ chats.length }}</span>
            </button>
          </div>

          <button
            type="button"
            class="rounded px-2 py-0.5 text-[11px] text-[var(--color-text-tertiary)] hover:bg-[var(--color-bg-surface)] hover:text-[var(--color-text-primary)]"
            @click="consoleOpen = !consoleOpen"
          >
            {{ consoleOpen ? '收起面板' : '展开面板' }}
          </button>
        </div>

        <!-- 控制台内容 -->
        <div v-show="consoleOpen" class="min-h-0 flex-1 overflow-hidden">
          <TownEconomyPanel
            v-if="activeTab === 'economy'"
            :teams="town.teams.value"
            :building-count-by-team="town.buildingCountByTeam.value"
            :exchanges="exchanges"
            :economy="economy"
            :selected-team-id="selectedTeamId"
            @select-team="town.selectTeam"
          />

          <TownLogTimeline
            v-else-if="activeTab === 'logs'"
            :logs="logs"
            :teams="town.teams.value"
            :team-map="town.teamMap.value"
            @select-team="town.selectTeam"
            @select-building="town.selectBuilding"
          />

          <TownChatPlaza
            v-else-if="activeTab === 'chats'"
            :chats="chats"
            :buildings="town.buildings.value"
            :team-map="town.teamMap.value"
            @select-team="town.selectTeam"
            @select-building="town.selectBuilding"
          />
        </div>
      </section>

      <!-- 实时事件通知浮条 -->
      <Transition name="fade-up">
        <div
          v-if="town.notice.value"
          class="pointer-events-auto absolute bottom-4 left-1/2 z-40 flex -translate-x-1/2 items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs shadow-xl backdrop-blur-md"
          :class="{
            'border-emerald-400/40 bg-emerald-950/85 text-emerald-200': town.notice.value.kind === 'success',
            'border-sky-400/40 bg-sky-950/85 text-sky-200': town.notice.value.kind === 'info',
            'border-amber-400/40 bg-amber-950/85 text-amber-200': town.notice.value.kind === 'warning',
            'border-red-400/40 bg-red-950/85 text-red-200': town.notice.value.kind === 'error'
          }"
          @click="town.clearNotice()"
        >
          <span>{{ town.notice.value.text }}</span>
        </div>
      </Transition>
    </div>

    <!-- 汇率与演进配置弹窗 -->
    <TownSettingsModal
      :open="settingsOpen"
      :economy="economy"
      :simulation="simulation"
      :is-ai-configured="town.isAiConfigured.value"
      :saving="town.updatingConfig.value"
      @close="settingsOpen = false"
      @save="handleSaveSettings"
      @open-ai-config="town.openAiConfig()"
    />
  </div>
</template>

<style scoped>
.fade-up-enter-active,
.fade-up-leave-active {
  transition:
    opacity 0.22s ease,
    transform 0.22s ease;
}

.fade-up-enter-from,
.fade-up-leave-to {
  opacity: 0;
  transform: translate(-50%, 8px);
}
</style>

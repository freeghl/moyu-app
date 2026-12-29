<script setup lang="ts">
import { ref, watch } from 'vue'
import {
  TOWN_ECONOMY_LIMITS,
  type TownEconomyConfig,
  type TownSimulationConfig,
  type TownUpdateEconomyRequest,
  type TownUpdateSimulationRequest
} from '@shared/agentTown'

const props = defineProps<{
  open: boolean
  economy: TownEconomyConfig
  simulation: TownSimulationConfig
  isAiConfigured: boolean
  saving: boolean
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (
    e: 'save',
    payload: {
      economy: TownUpdateEconomyRequest
      simulation: TownUpdateSimulationRequest
    }
  ): void
  (e: 'open-ai-config'): void
}>()

const tokensPerUnit = ref(1000)
const goldPerUnit = ref(100)
const minExchangeTokens = ref(100)
const upgradeCostMultiplier = ref(1.5)
const dailyUpkeepCost = ref(180)
const ticksPerDay = ref(6)

const autoEvolve = ref(true)
const intervalSeconds = ref(25)
const autoExchangeTokens = ref(true)
const allowAiDecisions = ref(true)
const maxBuildingsPerTick = ref(1)

watch(
  () => props.open,
  (opened) => {
    if (!opened) return
    tokensPerUnit.value = props.economy.tokensPerUnit
    goldPerUnit.value = props.economy.goldPerUnit
    minExchangeTokens.value = props.economy.minExchangeTokens
    upgradeCostMultiplier.value = props.economy.upgradeCostMultiplier
    dailyUpkeepCost.value = props.economy.dailyUpkeepCost
    ticksPerDay.value = props.economy.ticksPerDay
    autoEvolve.value = props.simulation.autoEvolve
    intervalSeconds.value = props.simulation.intervalSeconds
    autoExchangeTokens.value = props.simulation.autoExchangeTokens
    allowAiDecisions.value = props.simulation.allowAiDecisions
    maxBuildingsPerTick.value = props.simulation.maxBuildingsPerTick
  },
  { immediate: true }
)

function clamp(value: number, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(value)) return fallback
  return Math.min(max, Math.max(min, value))
}

function saveAll(): void {
  emit('save', {
    economy: {
      tokensPerUnit: Math.floor(
        clamp(
          Number(tokensPerUnit.value),
          TOWN_ECONOMY_LIMITS.tokensPerUnit.min,
          TOWN_ECONOMY_LIMITS.tokensPerUnit.max,
          1000
        )
      ),
      goldPerUnit: clamp(
        Number(goldPerUnit.value),
        TOWN_ECONOMY_LIMITS.goldPerUnit.min,
        TOWN_ECONOMY_LIMITS.goldPerUnit.max,
        100
      ),
      minExchangeTokens: Math.floor(
        clamp(
          Number(minExchangeTokens.value),
          TOWN_ECONOMY_LIMITS.minExchangeTokens.min,
          TOWN_ECONOMY_LIMITS.minExchangeTokens.max,
          100
        )
      ),
      upgradeCostMultiplier: clamp(
        Number(upgradeCostMultiplier.value),
        TOWN_ECONOMY_LIMITS.upgradeCostMultiplier.min,
        TOWN_ECONOMY_LIMITS.upgradeCostMultiplier.max,
        1.5
      ),
      dailyUpkeepCost: Math.floor(
        clamp(
          Number(dailyUpkeepCost.value),
          TOWN_ECONOMY_LIMITS.dailyUpkeepCost.min,
          TOWN_ECONOMY_LIMITS.dailyUpkeepCost.max,
          180
        )
      ),
      ticksPerDay: Math.floor(
        clamp(
          Number(ticksPerDay.value),
          TOWN_ECONOMY_LIMITS.ticksPerDay.min,
          TOWN_ECONOMY_LIMITS.ticksPerDay.max,
          6
        )
      )
    },
    simulation: {
      autoEvolve: autoEvolve.value,
      intervalSeconds: Math.max(10, Math.floor(Number(intervalSeconds.value) || 60)),
      autoExchangeTokens: autoExchangeTokens.value,
      allowAiDecisions: allowAiDecisions.value,
      maxBuildingsPerTick: Math.max(1, Math.min(5, Math.floor(Number(maxBuildingsPerTick.value) || 1)))
    }
  })
}
</script>

<template>
  <Teleport to="body">
    <div
      v-if="open"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      @click.self="emit('close')"
    >
      <div
        class="w-full max-w-lg rounded-2xl border border-[var(--color-border-default)] bg-[var(--color-bg-elevated)] text-[var(--color-text-primary)] shadow-2xl"
      >
        <div class="flex items-center justify-between border-b border-[var(--color-border-default)] px-5 py-3.5">
          <div>
            <h2 class="text-sm font-semibold">汇率与演进配置</h2>
            <p class="mt-0.5 text-[11px] text-[var(--color-text-tertiary)]">
              调整工作台 Token 兑换构建金规则及小镇自动演进参数
            </p>
          </div>
          <button
            type="button"
            class="rounded-md px-2 py-1 text-xs text-[var(--color-text-tertiary)] hover:bg-[var(--color-bg-muted)] hover:text-[var(--color-text-primary)]"
            @click="emit('close')"
          >
            关闭
          </button>
        </div>

        <div class="space-y-5 p-5">
          <!-- 未配置全局 AI 提醒 -->
          <div
            v-if="!isAiConfigured"
            class="flex items-center justify-between gap-3 rounded-xl border border-amber-400/40 bg-amber-500/12 px-3.5 py-2.5 text-xs text-amber-200"
          >
            <span>尚未配置全局 AI 模型，演进将降级为基础巡视规则。</span>
            <button
              type="button"
              class="shrink-0 rounded-md border border-amber-300/45 bg-amber-500/20 px-2.5 py-1 text-[11px] font-medium hover:bg-amber-500/30"
              @click="emit('open-ai-config')"
            >
              前往配置
            </button>
          </div>

          <!-- 经济与汇率 -->
          <section class="space-y-3">
            <h3 class="text-xs font-semibold text-[var(--color-text-secondary)]">🪙 Token 兑换汇率</h3>
            <div class="grid grid-cols-2 gap-3 text-xs">
              <label class="space-y-1">
                <span class="text-[11px] text-[var(--color-text-tertiary)]">
                  每消耗 Token 数 ({{ TOWN_ECONOMY_LIMITS.tokensPerUnit.min }}~{{ TOWN_ECONOMY_LIMITS.tokensPerUnit.max }})
                </span>
                <input
                  v-model.number="tokensPerUnit"
                  type="number"
                  :min="TOWN_ECONOMY_LIMITS.tokensPerUnit.min"
                  :max="TOWN_ECONOMY_LIMITS.tokensPerUnit.max"
                  step="100"
                  class="w-full rounded-lg border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-2.5 py-1.5 font-mono text-[var(--color-text-primary)] outline-none focus:border-indigo-400/60"
                />
              </label>
              <label class="space-y-1">
                <span class="text-[11px] text-[var(--color-text-tertiary)]">
                  兑换构建金数量 ({{ TOWN_ECONOMY_LIMITS.goldPerUnit.min }}~{{ TOWN_ECONOMY_LIMITS.goldPerUnit.max }})
                </span>
                <input
                  v-model.number="goldPerUnit"
                  type="number"
                  :min="TOWN_ECONOMY_LIMITS.goldPerUnit.min"
                  :max="TOWN_ECONOMY_LIMITS.goldPerUnit.max"
                  step="10"
                  class="w-full rounded-lg border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-2.5 py-1.5 font-mono text-[var(--color-text-primary)] outline-none focus:border-indigo-400/60"
                />
              </label>
              <label class="space-y-1">
                <span class="text-[11px] text-[var(--color-text-tertiary)]">
                  最小起兑 Token ({{ TOWN_ECONOMY_LIMITS.minExchangeTokens.min }}~{{ TOWN_ECONOMY_LIMITS.minExchangeTokens.max }})
                </span>
                <input
                  v-model.number="minExchangeTokens"
                  type="number"
                  :min="TOWN_ECONOMY_LIMITS.minExchangeTokens.min"
                  :max="TOWN_ECONOMY_LIMITS.minExchangeTokens.max"
                  step="50"
                  class="w-full rounded-lg border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-2.5 py-1.5 font-mono text-[var(--color-text-primary)] outline-none focus:border-indigo-400/60"
                />
              </label>
              <label class="space-y-1">
                <span class="text-[11px] text-[var(--color-text-tertiary)]">
                  升级造价倍率 ({{ TOWN_ECONOMY_LIMITS.upgradeCostMultiplier.min }}~{{ TOWN_ECONOMY_LIMITS.upgradeCostMultiplier.max }})
                </span>
                <input
                  v-model.number="upgradeCostMultiplier"
                  type="number"
                  :min="TOWN_ECONOMY_LIMITS.upgradeCostMultiplier.min"
                  :max="TOWN_ECONOMY_LIMITS.upgradeCostMultiplier.max"
                  step="0.1"
                  class="w-full rounded-lg border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-2.5 py-1.5 font-mono text-[var(--color-text-primary)] outline-none focus:border-indigo-400/60"
                />
              </label>
              <label class="space-y-1">
                <span class="text-[11px] text-[var(--color-text-tertiary)]">
                  每日生活开销 ({{ TOWN_ECONOMY_LIMITS.dailyUpkeepCost.min }}~{{ TOWN_ECONOMY_LIMITS.dailyUpkeepCost.max }} 金)
                </span>
                <input
                  v-model.number="dailyUpkeepCost"
                  type="number"
                  :min="TOWN_ECONOMY_LIMITS.dailyUpkeepCost.min"
                  :max="TOWN_ECONOMY_LIMITS.dailyUpkeepCost.max"
                  step="10"
                  class="w-full rounded-lg border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-2.5 py-1.5 font-mono text-[var(--color-text-primary)] outline-none focus:border-indigo-400/60"
                />
              </label>
              <label class="space-y-1">
                <span class="text-[11px] text-[var(--color-text-tertiary)]">
                  每天包含回合数 ({{ TOWN_ECONOMY_LIMITS.ticksPerDay.min }}~{{ TOWN_ECONOMY_LIMITS.ticksPerDay.max }})
                </span>
                <input
                  v-model.number="ticksPerDay"
                  type="number"
                  :min="TOWN_ECONOMY_LIMITS.ticksPerDay.min"
                  :max="TOWN_ECONOMY_LIMITS.ticksPerDay.max"
                  step="1"
                  class="w-full rounded-lg border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-2.5 py-1.5 font-mono text-[var(--color-text-primary)] outline-none focus:border-indigo-400/60"
                />
              </label>
            </div>
          </section>

          <!-- 自动演进设置 -->
          <section class="space-y-3">
            <h3 class="text-xs font-semibold text-[var(--color-text-secondary)]">⏱️ 自动演进控制</h3>
            <div class="space-y-2.5 text-xs">
              <label class="flex cursor-pointer items-center justify-between rounded-lg border border-[var(--color-border-muted)] bg-[var(--color-bg-surface)] px-3 py-2">
                <span>启用 Agent 自主演进</span>
                <input v-model="autoEvolve" type="checkbox" class="h-4 w-4 accent-indigo-500" />
              </label>
              <label class="flex cursor-pointer items-center justify-between rounded-lg border border-[var(--color-border-muted)] bg-[var(--color-bg-surface)] px-3 py-2">
                <span>演进时自动同步并兑换工作台 Token</span>
                <input v-model="autoExchangeTokens" type="checkbox" class="h-4 w-4 accent-indigo-500" />
              </label>
              <label class="flex cursor-pointer items-center justify-between rounded-lg border border-[var(--color-border-muted)] bg-[var(--color-bg-surface)] px-3 py-2">
                <span>允许使用全局 AI 驱动自主建造与交流</span>
                <input v-model="allowAiDecisions" type="checkbox" class="h-4 w-4 accent-indigo-500" />
              </label>
            </div>

            <div class="grid grid-cols-2 gap-3 text-xs">
              <label class="space-y-1">
                <span class="text-[11px] text-[var(--color-text-tertiary)]">演进间隔（秒，≥10）</span>
                <input
                  v-model.number="intervalSeconds"
                  type="number"
                  min="10"
                  step="10"
                  class="w-full rounded-lg border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-2.5 py-1.5 font-mono text-[var(--color-text-primary)] outline-none focus:border-indigo-400/60"
                />
              </label>
              <label class="space-y-1">
                <span class="text-[11px] text-[var(--color-text-tertiary)]">每回合最多建造/升级</span>
                <input
                  v-model.number="maxBuildingsPerTick"
                  type="number"
                  min="1"
                  max="5"
                  class="w-full rounded-lg border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-2.5 py-1.5 font-mono text-[var(--color-text-primary)] outline-none focus:border-indigo-400/60"
                />
              </label>
            </div>
          </section>
        </div>

        <div class="flex items-center justify-end gap-2 border-t border-[var(--color-border-default)] px-5 py-3">
          <button
            type="button"
            class="rounded-lg border border-[var(--color-border-default)] px-3 py-1.5 text-xs text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-overlay)]"
            @click="emit('close')"
          >
            取消
          </button>
          <button
            type="button"
            class="rounded-lg border border-indigo-400/50 bg-indigo-500/25 px-3.5 py-1.5 text-xs font-medium text-indigo-100 hover:bg-indigo-500/35 disabled:opacity-50"
            :disabled="saving"
            @click="saveAll"
          >
            {{ saving ? '保存中…' : '保存配置' }}
          </button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

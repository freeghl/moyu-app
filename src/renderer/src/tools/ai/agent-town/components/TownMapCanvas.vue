<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  calculateFacilityDailyIncome,
  calculateFacilityFee,
  TOWN_BUILDING_BLUEPRINTS,
  type TownBuilding,
  type TownGridSize,
  type TownTeam
} from '@shared/agentTown'
import { TOWN_STATUS_META } from '../constants'
import type { TownBuildingHighlightKind, TownSelection } from '../types'
import TownBuildingGraphic from './TownBuildingGraphic.vue'

const props = defineProps<{
  grid: TownGridSize
  teams: TownTeam[]
  buildings: TownBuilding[]
  teamMap: Map<string, TownTeam>
  selection: TownSelection | null
  recentBuildings: Record<string, TownBuildingHighlightKind>
}>()

const emit = defineEmits<{
  (e: 'select-building', id: string): void
  (e: 'select-team', id: string): void
  (e: 'clear-selection'): void
}>()

const zoom = ref(1)
const showBubbles = ref(true)
const showGrid = ref(false)

const MIN_ZOOM = 0.75
const MAX_ZOOM = 1.6

function adjustZoom(delta: number): void {
  const next = Math.round((zoom.value + delta) * 100) / 100
  zoom.value = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, next))
}

function resetZoom(): void {
  zoom.value = 1
}

const canvasStyle = computed(() => {
  const baseWidth = Math.max(760, props.grid.cols * 44)
  return {
    width: `${Math.round(baseWidth * zoom.value)}px`,
    aspectRatio: `${props.grid.cols} / ${props.grid.rows}`
  }
})

const gridOverlayStyle = computed(() => ({
  backgroundSize: `${100 / props.grid.cols}% ${100 / props.grid.rows}%`
}))

function buildingStyle(b: TownBuilding) {
  return {
    left: `${(b.x / props.grid.cols) * 100}%`,
    top: `${(b.y / props.grid.rows) * 100}%`,
    width: `${(b.size.width / props.grid.cols) * 100}%`,
    height: `${(b.size.height / props.grid.rows) * 100}%`
  }
}

function ownerColor(b: TownBuilding): string {
  return props.teamMap.get(b.ownerTeamId)?.color ?? '#94a3b8'
}

function teamStyle(team: TownTeam) {
  const x = Math.min(props.grid.cols - 0.5, Math.max(0.5, team.position.x + 0.5))
  const y = Math.min(props.grid.rows - 0.5, Math.max(0.5, team.position.y + 0.5))
  return {
    left: `${(x / props.grid.cols) * 100}%`,
    top: `${(y / props.grid.rows) * 100}%`
  }
}

function teamActivityText(team: TownTeam): string {
  const raw = team.currentActivity?.trim()
  if (raw) return raw.length > 18 ? `${raw.slice(0, 18)}…` : raw
  return TOWN_STATUS_META[team.status]?.fallbackActivity ?? '巡视小镇'
}

function isTeamSelected(id: string): boolean {
  return props.selection?.kind === 'team' && props.selection.id === id
}

function isBuildingSelected(id: string): boolean {
  return props.selection?.kind === 'building' && props.selection.id === id
}

const activeTeams = computed(() => props.teams.filter((t) => !t.vanished))

function buildingTooltip(b: TownBuilding): string {
  if (b.status === 'under_construction') {
    const label = b.pendingLevel ? `扩建升至 Lv.${b.pendingLevel} 施工中` : '施工中'
    return `${b.name}（${label} ${b.buildProgress ?? 0}/${b.buildRequired ?? 10} · ${b.ownerTeamName}）\n施工工资：${b.wagePerStep ?? 0} 金/次（由雇主支付）`
  }
  const bp = TOWN_BUILDING_BLUEPRINTS[b.type]
  if (bp?.category === 'public') {
    const daily = calculateFacilityDailyIncome(b)
    return `${b.name}（Lv.${b.level} · ${b.ownerTeamName}）\n公共设施：${bp.serviceName} · 每日收益 +${daily} 金/天`
  }
  const fee = calculateFacilityFee(b)
  return `${b.name}（Lv.${b.level} · ${b.ownerTeamName}）\n生活设施：${bp?.serviceName ?? '综合服务'} · 使用收费 ${fee} 金/次`
}

const legendItems = computed(() =>
  Object.entries(TOWN_STATUS_META).map(([key, meta]) => ({
    key,
    label: meta.label,
    dotClass: meta.dotClass
  }))
)
</script>

<template>
  <div class="relative flex-1 min-w-0 min-h-0 overflow-hidden bg-[var(--color-bg-base)]">
    <!-- 顶部浮层：图例与气泡开关 -->
    <div
      class="absolute top-3 left-3 z-30 flex flex-wrap items-center gap-2 rounded-lg border border-[var(--panel-border)] bg-[var(--panel-strong-bg)] px-2.5 py-1.5 text-[11px] text-[var(--color-text-secondary)] shadow-lg backdrop-blur-md"
    >
      <span
        v-for="item in legendItems"
        :key="item.key"
        class="inline-flex items-center gap-1.5"
      >
        <span class="h-2 w-2 rounded-full" :class="item.dotClass" />
        {{ item.label }}
      </span>
      <span class="mx-0.5 h-3 w-px bg-[var(--color-border-default)]" />
      <button
        type="button"
        class="rounded px-1.5 py-0.5 transition-colors hover:bg-[var(--color-bg-muted)] hover:text-[var(--color-text-primary)]"
        :class="showBubbles ? 'text-[var(--color-accent-hover)]' : 'text-[var(--color-text-tertiary)]'"
        @click="showBubbles = !showBubbles"
      >
        {{ showBubbles ? '动态气泡: 开' : '动态气泡: 关' }}
      </button>
      <button
        type="button"
        class="rounded px-1.5 py-0.5 transition-colors hover:bg-[var(--color-bg-muted)] hover:text-[var(--color-text-primary)]"
        :class="showGrid ? 'text-[var(--color-accent-hover)]' : 'text-[var(--color-text-tertiary)]'"
        @click="showGrid = !showGrid"
      >
        {{ showGrid ? '网格: 开' : '网格: 关' }}
      </button>
    </div>

    <!-- 右下角浮层：缩放控制 -->
    <div
      class="absolute bottom-3 right-3 z-30 flex items-center gap-1 rounded-lg border border-[var(--panel-border)] bg-[var(--panel-strong-bg)] p-1 text-xs shadow-lg backdrop-blur-md"
    >
      <button
        type="button"
        class="flex h-6 w-6 items-center justify-center rounded text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-bg-muted)] hover:text-[var(--color-text-primary)]"
        title="缩小地图"
        @click="adjustZoom(-0.15)"
      >
        −
      </button>
      <button
        type="button"
        class="min-w-[44px] rounded px-1.5 py-0.5 text-[11px] font-mono text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-bg-muted)] hover:text-[var(--color-text-primary)]"
        title="重置缩放"
        @click="resetZoom"
      >
        {{ Math.round(zoom * 100) }}%
      </button>
      <button
        type="button"
        class="flex h-6 w-6 items-center justify-center rounded text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-bg-muted)] hover:text-[var(--color-text-primary)]"
        title="放大地图"
        @click="adjustZoom(0.15)"
      >
        +
      </button>
    </div>

    <!-- 左下角浮层：网格规格提示 -->
    <div
      class="pointer-events-none absolute bottom-3 left-3 z-30 rounded-md border border-[var(--panel-border)] bg-[var(--panel-bg)] px-2 py-1 text-[10px] font-mono text-[var(--color-text-tertiary)] backdrop-blur-md"
    >
      {{ grid.cols }}×{{ grid.rows }} 地块 · {{ buildings.length }} 设施 · {{ activeTeams.length }} 存活团队
    </div>

    <!-- 可滚动画布容器 -->
    <div
      class="flex h-full w-full items-center justify-center overflow-auto p-6"
      @click.self="emit('clear-selection')"
    >
      <div
        class="town-world relative shrink-0 overflow-hidden rounded-2xl border-4 border-[#3a3128] shadow-2xl transition-[width] duration-200"
        :style="canvasStyle"
        @click.self="emit('clear-selection')"
      >
        <!-- 2D 小镇自然地貌 SVG 场景层（不拦截点击） -->
        <svg
          viewBox="0 0 1200 800"
          preserveAspectRatio="none"
          class="pointer-events-none absolute inset-0 h-full w-full"
        >
          <!-- 草地阳光色斑 -->
          <ellipse cx="320" cy="220" rx="220" ry="130" fill="#82be68" opacity="0.55" />
          <ellipse cx="900" cy="600" rx="240" ry="140" fill="#82be68" opacity="0.45" />
          <ellipse cx="960" cy="180" rx="180" ry="110" fill="#639e51" opacity="0.42" />
          <ellipse cx="180" cy="620" rx="200" ry="120" fill="#639e51" opacity="0.45" />

          <!-- 弯弯小溪（左下到右中下） -->
          <path
            d="M -20,620 C 120,600 180,710 340,700 C 460,692 500,760 560,820"
            fill="none"
            stroke="#c2b28f"
            stroke-width="64"
            stroke-linecap="round"
          />
          <path
            d="M -20,620 C 120,600 180,710 340,700 C 460,692 500,760 560,820"
            fill="none"
            stroke="#59a8d4"
            stroke-width="46"
            stroke-linecap="round"
          />
          <path
            d="M -20,620 C 120,600 180,710 340,700 C 460,692 500,760 560,820"
            fill="none"
            stroke="#8ed0f0"
            stroke-width="10"
            stroke-dasharray="28 36"
            stroke-linecap="round"
            opacity="0.7"
          />
          <!-- 池塘（右上角） -->
          <ellipse cx="1070" cy="150" rx="88" ry="52" fill="#c2b28f" />
          <ellipse cx="1070" cy="150" rx="76" ry="43" fill="#59a8d4" />
          <ellipse cx="1062" cy="144" rx="50" ry="24" fill="#7fc3e6" opacity="0.55" />
          <circle cx="1096" cy="160" r="8" fill="#529e4c" />
          <circle cx="1042" cy="166" r="6" fill="#529e4c" />
          <circle cx="1096" cy="158" r="2.6" fill="#f9a8d4" />

          <!-- 分支泥土小径 -->
          <path
            d="M 600,400 Q 380,260 190,170"
            fill="none"
            stroke="#cfb994"
            stroke-width="26"
            stroke-linecap="round"
            opacity="0.85"
          />
          <path
            d="M 600,400 Q 840,260 990,210"
            fill="none"
            stroke="#cfb994"
            stroke-width="26"
            stroke-linecap="round"
            opacity="0.85"
          />
          <path
            d="M 600,400 Q 820,560 1010,640"
            fill="none"
            stroke="#cfb994"
            stroke-width="26"
            stroke-linecap="round"
            opacity="0.85"
          />

          <!-- 主干道：横向石砖大道 -->
          <rect x="0" y="370" width="1200" height="60" fill="#bba782" />
          <rect x="0" y="376" width="1200" height="48" fill="#dfd0b2" />
          <!-- 主干道：纵向石砖大道 -->
          <rect x="570" y="0" width="60" height="800" fill="#bba782" />
          <rect x="576" y="0" width="48" height="800" fill="#dfd0b2" />
          <!-- 石砖接缝纹理 -->
          <path
            d="M 0,400 H 1200 M 600,0 V 800"
            stroke="#c9b692"
            stroke-width="2"
            stroke-dasharray="14 22"
            opacity="0.8"
          />

          <!-- 小木桥（跨过小溪） -->
          <g transform="translate(210, 622) rotate(-18)">
            <rect x="-26" y="-22" width="52" height="44" rx="4" fill="#9c6b43" stroke="#3a291b" stroke-width="2.5" />
            <line x1="-16" y1="-22" x2="-16" y2="22" stroke="#6b4526" stroke-width="2" />
            <line x1="-5" y1="-22" x2="-5" y2="22" stroke="#6b4526" stroke-width="2" />
            <line x1="6" y1="-22" x2="6" y2="22" stroke="#6b4526" stroke-width="2" />
            <line x1="17" y1="-22" x2="17" y2="22" stroke="#6b4526" stroke-width="2" />
            <rect x="-28" y="-26" width="56" height="6" rx="2" fill="#70492b" stroke="#3a291b" stroke-width="1.8" />
            <rect x="-28" y="20" width="56" height="6" rx="2" fill="#70492b" stroke="#3a291b" stroke-width="1.8" />
          </g>

          <!-- 中央圆石砖广场 -->
          <circle cx="600" cy="400" r="108" fill="#bba782" />
          <circle cx="600" cy="400" r="98" fill="#e5d7bb" />
          <circle cx="600" cy="400" r="78" fill="none" stroke="#c8b38c" stroke-width="3" stroke-dasharray="12 10" />

          <!-- 木栅栏 -->
          <g stroke="#5c3e26" stroke-width="2" fill="#8f6340">
            <rect x="64" y="346" width="94" height="5" rx="2" />
            <rect x="70" y="340" width="6" height="18" rx="1" />
            <rect x="108" y="340" width="6" height="18" rx="1" />
            <rect x="146" y="340" width="6" height="18" rx="1" />

            <rect x="1040" y="446" width="94" height="5" rx="2" />
            <rect x="1046" y="440" width="6" height="18" rx="1" />
            <rect x="1084" y="440" width="6" height="18" rx="1" />
            <rect x="1122" y="440" width="6" height="18" rx="1" />
          </g>

          <!-- 四周绿树点缀 -->
          <g>
            <g transform="translate(65, 92)">
              <ellipse cx="0" cy="24" rx="24" ry="8" fill="rgba(26,38,18,0.28)" />
              <rect x="-5" y="4" width="10" height="20" rx="2" fill="#7a5132" stroke="#2c241e" stroke-width="1.5" />
              <circle cx="0" cy="-8" r="24" fill="#3f873c" stroke="#2c241e" stroke-width="1.8" />
              <circle cx="-8" cy="-16" r="12" fill="#63b559" opacity="0.85" />
            </g>
            <g transform="translate(128, 62)">
              <ellipse cx="0" cy="20" rx="18" ry="6.5" fill="rgba(26,38,18,0.25)" />
              <rect x="-4" y="2" width="8" height="18" rx="2" fill="#7a5132" stroke="#2c241e" stroke-width="1.4" />
              <circle cx="0" cy="-7" r="18" fill="#4e9c46" stroke="#2c241e" stroke-width="1.6" />
              <circle cx="5" cy="-13" r="9" fill="#79cc6a" opacity="0.8" />
            </g>
            <g transform="translate(46, 220)">
              <ellipse cx="0" cy="22" rx="20" ry="7" fill="rgba(26,38,18,0.26)" />
              <rect x="-4.5" y="3" width="9" height="19" rx="2" fill="#7a5132" stroke="#2c241e" stroke-width="1.4" />
              <circle cx="0" cy="-8" r="20" fill="#458f40" stroke="#2c241e" stroke-width="1.6" />
              <circle cx="-6" cy="-14" r="10" fill="#6abf5c" opacity="0.85" />
            </g>
            <g transform="translate(1135, 310)">
              <ellipse cx="0" cy="22" rx="22" ry="7.5" fill="rgba(26,38,18,0.26)" />
              <rect x="-5" y="3" width="10" height="19" rx="2" fill="#7a5132" stroke="#2c241e" stroke-width="1.5" />
              <circle cx="0" cy="-8" r="22" fill="#3f873c" stroke="#2c241e" stroke-width="1.7" />
              <circle cx="-7" cy="-15" r="11" fill="#66b85a" opacity="0.8" />
            </g>
            <g transform="translate(1122, 540)">
              <ellipse cx="0" cy="24" rx="24" ry="8" fill="rgba(26,38,18,0.28)" />
              <rect x="-5" y="4" width="10" height="20" rx="2" fill="#7a5132" stroke="#2c241e" stroke-width="1.5" />
              <circle cx="0" cy="-8" r="23" fill="#479441" stroke="#2c241e" stroke-width="1.7" />
              <circle cx="6" cy="-16" r="11" fill="#73c464" opacity="0.82" />
            </g>
            <g transform="translate(1062, 718)">
              <ellipse cx="0" cy="22" rx="22" ry="7.5" fill="rgba(26,38,18,0.26)" />
              <rect x="-5" y="3" width="10" height="19" rx="2" fill="#7a5132" stroke="#2c241e" stroke-width="1.5" />
              <circle cx="0" cy="-8" r="22" fill="#3f873c" stroke="#2c241e" stroke-width="1.7" />
              <circle cx="-6" cy="-15" r="10" fill="#63b559" opacity="0.82" />
            </g>
            <g transform="translate(88, 725)">
              <ellipse cx="0" cy="22" rx="22" ry="7.5" fill="rgba(26,38,18,0.26)" />
              <rect x="-5" y="3" width="10" height="19" rx="2" fill="#7a5132" stroke="#2c241e" stroke-width="1.5" />
              <circle cx="0" cy="-8" r="21" fill="#4a9643" stroke="#2c241e" stroke-width="1.7" />
              <circle cx="-5" cy="-15" r="10" fill="#76c968" opacity="0.82" />
            </g>
            <g transform="translate(940, 72)">
              <ellipse cx="0" cy="20" rx="19" ry="7" fill="rgba(26,38,18,0.25)" />
              <rect x="-4.5" y="2" width="9" height="18" rx="2" fill="#7a5132" stroke="#2c241e" stroke-width="1.4" />
              <circle cx="0" cy="-7" r="19" fill="#458f40" stroke="#2c241e" stroke-width="1.6" />
              <circle cx="-5" cy="-13" r="9" fill="#6cbf5e" opacity="0.8" />
            </g>
          </g>

          <!-- 草地野花点缀 -->
          <g>
            <circle cx="240" cy="285" r="4" fill="#fde047" />
            <circle cx="252" cy="296" r="3.5" fill="#f9a8d4" />
            <circle cx="385" cy="145" r="4" fill="#ffffff" opacity="0.88" />
            <circle cx="402" cy="158" r="3" fill="#fde047" />
            <circle cx="790" cy="180" r="4" fill="#f9a8d4" />
            <circle cx="808" cy="172" r="3" fill="#ffffff" opacity="0.88" />
            <circle cx="860" cy="520" r="4" fill="#fde047" />
            <circle cx="848" cy="534" r="3.5" fill="#fb7185" />
            <circle cx="420" cy="590" r="4" fill="#f9a8d4" />
            <circle cx="436" cy="580" r="3" fill="#ffffff" opacity="0.85" />
          </g>
        </svg>

        <!-- 可选网格辅助线层（默认关闭） -->
        <div
          v-if="showGrid"
          class="town-grid-overlay pointer-events-none absolute inset-0"
          :style="gridOverlayStyle"
        />

        <!-- 建筑层（无方块外框，直接落在草地与街道上） -->
        <button
          v-for="building in buildings"
          :key="building.id"
          type="button"
          class="town-building group absolute flex flex-col items-center justify-end overflow-visible rounded-full transition-all duration-200 hover:-translate-y-1 hover:z-20 focus:outline-none"
          :class="[
            isBuildingSelected(building.id) ? 'z-20 ring-4 ring-amber-300/75 bg-amber-200/15' : 'z-10',
            recentBuildings[building.id] === 'new' ? 'town-highlight-new' : '',
            recentBuildings[building.id] === 'upgraded' ? 'town-highlight-upgrade' : ''
          ]"
          :style="buildingStyle(building)"
          :title="buildingTooltip(building)"
          @click.stop="emit('select-building', building.id)"
        >
          <!-- 新增 / 升级高亮徽标 -->
          <span
            v-if="recentBuildings[building.id]"
            class="absolute -top-3 left-0 z-20 rounded-full px-1.5 py-px text-[8px] font-bold tracking-wide text-slate-950 shadow"
            :class="recentBuildings[building.id] === 'new' ? 'bg-emerald-300' : 'bg-sky-300'"
          >
            {{ recentBuildings[building.id] === 'new' ? 'NEW' : 'UP' }}
          </span>

          <!-- 右上角等级/施工进度徽章 -->
          <span
            v-if="building.status === 'under_construction'"
            class="absolute -top-2.5 -right-1 z-20 rounded-full border border-amber-300/70 bg-amber-950/92 px-1.5 py-px font-mono text-[8px] font-semibold text-amber-200 shadow"
          >
            🔨 {{ building.buildProgress ?? 0 }}/{{ building.buildRequired ?? 10 }}
          </span>
          <span
            v-else
            class="absolute -top-2.5 -right-1 z-20 rounded-full border border-[#d9b98b]/60 bg-[#2a211b]/90 px-1.5 py-px font-mono text-[8px] font-semibold text-amber-200 shadow"
          >
            Lv.{{ building.level }}
          </span>

          <!-- 2D 房屋主体 SVG 图形（略大于占地，自然浮现屋顶） -->
          <div
            class="pointer-events-none flex items-end justify-center transition-transform duration-200 group-hover:scale-105"
            :class="building.size.height >= 2 ? 'h-[112%] w-[112%]' : 'h-[145%] w-[108%]'"
          >
            <TownBuildingGraphic
              :type="building.type"
              :style="building.style"
              :level="building.level"
              :owner-color="ownerColor(building)"
              :under-construction="building.status === 'under_construction'"
              :progress-ratio="(building.buildProgress ?? 0) / Math.max(1, building.buildRequired ?? 10)"
            />
          </div>

          <!-- 施工进度条 -->
          <div
            v-if="building.status === 'under_construction'"
            class="relative z-20 mb-0.5 h-1 w-[84%] overflow-hidden rounded-full bg-black/65"
          >
            <div
              class="h-full rounded-full bg-amber-400 transition-all duration-300"
              :style="{
                width: `${Math.min(100, Math.round(((building.buildProgress ?? 0) / Math.max(1, building.buildRequired ?? 10)) * 100))}%`
              }"
            />
          </div>

          <!-- 木质风格建筑名称牌 -->
          <div
            class="relative z-20 -mb-2 flex max-w-[110%] items-center gap-1 rounded-full border border-[#d9b98b]/45 bg-[#2a211b]/90 px-2 py-px shadow-md backdrop-blur-sm"
          >
            <span
              class="h-1.5 w-1.5 shrink-0 rounded-full"
              :style="{ backgroundColor: ownerColor(building) }"
            />
            <span class="truncate text-[9px] font-medium leading-tight text-[#fef3c7]">
              {{ building.name }}
            </span>
            <span
              v-if="building.aiGenerated"
              class="shrink-0 rounded bg-indigo-400/35 px-1 text-[7px] font-semibold text-indigo-100"
            >
              AI
            </span>
          </div>
        </button>

        <!-- Agent 团队（居民）层（已消失团队不再显示在地图上） -->
        <button
          v-for="team in activeTeams"
          :key="team.id"
          type="button"
          class="town-team absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer focus:outline-none"
          :class="isTeamSelected(team.id) ? 'z-30' : 'z-20'"
          :style="teamStyle(team)"
          :title="`${team.name} · ${TOWN_STATUS_META[team.status]?.label ?? team.status}`"
          @click.stop="emit('select-team', team.id)"
        >
          <!-- 动态气泡 -->
          <div
            v-if="showBubbles"
            class="pointer-events-none absolute left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border px-2 py-0.5 text-[10px] leading-tight shadow-lg backdrop-blur-md transition-opacity"
            :class="team.position.y < 3 ? 'top-full mt-1.5' : 'bottom-full mb-1.5'"
            :style="{
              backgroundColor: 'rgba(31, 27, 24, 0.92)',
              borderColor: TOWN_STATUS_META[team.status]?.border ?? 'rgba(255,255,255,0.2)',
              color: '#fef9ef'
            }"
          >
            <span
              class="mr-1 inline-block h-1.5 w-1.5 rounded-full align-middle"
              :style="{ backgroundColor: TOWN_STATUS_META[team.status]?.color ?? '#10b981' }"
            />
            <span class="align-middle">{{ teamActivityText(team) }}</span>
          </div>

          <!-- 居民头像徽标 + 地面小影子 -->
          <div class="relative flex flex-col items-center">
            <div
              class="flex h-8 w-8 items-center justify-center rounded-full border-2 bg-[#fff9ed] text-base shadow-lg transition-transform duration-150 hover:scale-110"
              :class="isTeamSelected(team.id) ? 'scale-115 ring-4 ring-amber-300/60' : ''"
              :style="{
                borderColor: team.color,
                boxShadow: '0 4px 10px rgba(26, 38, 18, 0.4)'
              }"
            >
              <span>{{ team.avatar }}</span>
            </div>
            <!-- 状态呼吸点 -->
            <span
              class="absolute -right-0.5 top-5 h-2.5 w-2.5 rounded-full border-2 border-[#fff9ed]"
              :class="[
                TOWN_STATUS_META[team.status]?.dotClass ?? 'bg-emerald-400',
                TOWN_STATUS_META[team.status]?.pulse ? 'animate-pulse' : ''
              ]"
            />
            <!-- 低资金生存预警标记 -->
            <span
              v-if="team.survivalStatus === 'warning'"
              class="absolute -left-1.5 -top-1.5 rounded-full bg-amber-400 px-1 text-[8px] font-bold text-slate-950 shadow"
              title="资金预警：余额低于每日基本生活开销"
            >
              !
            </span>
            <!-- 团队短名 -->
            <span
              class="mt-0.5 max-w-[78px] truncate rounded-full bg-[#2a211b]/88 px-1.5 py-px text-[9px] font-medium text-[#fef3c7] shadow"
            >
              {{ team.name }}
            </span>
          </div>
        </button>

        <!-- 空态提示 -->
        <div
          v-if="buildings.length === 0 && teams.length === 0"
          class="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2 text-sm text-[#2c241e]"
        >
          <span class="text-3xl opacity-80">🏘️</span>
          <span>小镇正在等待首批 AI 团队入驻</span>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.town-world {
  background: linear-gradient(155deg, #7cb865 0%, #6ea858 55%, #5f994c 100%);
}

.town-grid-overlay {
  background-image:
    linear-gradient(to right, rgba(255, 255, 255, 0.14) 1px, transparent 1px),
    linear-gradient(to bottom, rgba(255, 255, 255, 0.14) 1px, transparent 1px);
}

.town-team {
  transition:
    left 850ms cubic-bezier(0.22, 1, 0.36, 1),
    top 850ms cubic-bezier(0.22, 1, 0.36, 1);
}

@keyframes town-pulse-new {
  0%,
  100% {
    box-shadow:
      0 0 0 2px rgba(52, 211, 153, 0.55),
      0 0 22px rgba(52, 211, 153, 0.35);
  }
  50% {
    box-shadow:
      0 0 0 5px rgba(52, 211, 153, 0.2),
      0 0 34px rgba(52, 211, 153, 0.58);
  }
}

@keyframes town-pulse-upgrade {
  0%,
  100% {
    box-shadow:
      0 0 0 2px rgba(56, 189, 248, 0.55),
      0 0 22px rgba(56, 189, 248, 0.35);
  }
  50% {
    box-shadow:
      0 0 0 5px rgba(56, 189, 248, 0.22),
      0 0 34px rgba(56, 189, 248, 0.58);
  }
}

.town-highlight-new {
  animation: town-pulse-new 1.8s ease-in-out infinite;
}

.town-highlight-upgrade {
  animation: town-pulse-upgrade 1.8s ease-in-out infinite;
}
</style>

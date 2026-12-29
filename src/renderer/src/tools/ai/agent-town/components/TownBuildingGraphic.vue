<script setup lang="ts">
import { computed } from 'vue'
import type { TownBuildingStyle, TownBuildingType } from '@shared/agentTown'

const props = withDefaults(
  defineProps<{
    type: TownBuildingType
    style?: TownBuildingStyle
    level?: number
    ownerColor?: string
    underConstruction?: boolean
    progressRatio?: number
  }>(),
  {
    style: 'minimal',
    level: 1,
    ownerColor: '#e07a5f',
    underConstruction: false,
    progressRatio: 0.35
  }
)

interface Palette {
  roof: string
  roofLight: string
  roofDark: string
  wall: string
  wallShade: string
  stone: string
  wood: string
  woodDark: string
  trim: string
  windowLit: string
  glow: string
}

const INK = '#2c241e'

const PALETTES: Record<TownBuildingStyle, Palette> = {
  minimal: {
    roof: '#5c6b7a',
    roofLight: '#75879a',
    roofDark: '#414e5c',
    wall: '#f7f1e3',
    wallShade: '#e5dac4',
    stone: '#b8b0a4',
    wood: '#8c6244',
    woodDark: '#5e3f2a',
    trim: '#7d8fa1',
    windowLit: '#ffe8a3',
    glow: '#fde68a'
  },
  cyber: {
    roof: '#3b6a9c',
    roofLight: '#5287bf',
    roofDark: '#26486e',
    wall: '#f0efe9',
    wallShade: '#d9d8cf',
    stone: '#9aa5b1',
    wood: '#6b5344',
    woodDark: '#47362b',
    trim: '#38bdf8',
    windowLit: '#c4f1ff',
    glow: '#7dd3fc'
  },
  classic: {
    roof: '#c85a3a',
    roofLight: '#dc7354',
    roofDark: '#963c24',
    wall: '#faf0d7',
    wallShade: '#e6d6b0',
    stone: '#c2b39c',
    wood: '#946238',
    woodDark: '#613c1f',
    trim: '#d97706',
    windowLit: '#ffe28a',
    glow: '#fbbf24'
  },
  eco: {
    roof: '#498c58',
    roofLight: '#63a871',
    roofDark: '#30633c',
    wall: '#f6f2e2',
    wallShade: '#dfd9c0',
    stone: '#ada897',
    wood: '#8d5f3c',
    woodDark: '#5a3a22',
    trim: '#34d399',
    windowLit: '#fff0ad',
    glow: '#fde68a'
  },
  industrial: {
    roof: '#a65035',
    roofLight: '#c2694d',
    roofDark: '#753320',
    wall: '#ede1cc',
    wallShade: '#d6c4a9',
    stone: '#9e9185',
    wood: '#7d5235',
    woodDark: '#4f311e',
    trim: '#ea8536',
    windowLit: '#ffd891',
    glow: '#fb923c'
  },
  arcane: {
    roof: '#6b4c8c',
    roofLight: '#8564a8',
    roofDark: '#493066',
    wall: '#f3ecf5',
    wallShade: '#dfd1e3',
    stone: '#a89fb0',
    wood: '#6f4b3e',
    woodDark: '#4a3027',
    trim: '#a78bfa',
    windowLit: '#ebd8ff',
    glow: '#c084fc'
  }
}

const p = computed(() => PALETTES[props.style] ?? PALETTES.classic)
const bannerColor = computed(() => props.ownerColor || p.value.trim)
</script>

<template>
  <svg
    viewBox="0 0 110 96"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    class="h-full w-full select-none overflow-visible"
  >
    <!-- 柔和的地面投影 -->
    <ellipse cx="55" cy="84" rx="44" ry="8.5" fill="rgba(26, 38, 18, 0.3)" />

    <!-- Lv.3+ 金色光晕 -->
    <ellipse
      v-if="level >= 3"
      cx="55"
      cy="84"
      rx="46"
      ry="10"
      fill="none"
      stroke="#fde68a"
      stroke-width="1.6"
      stroke-dasharray="5 3"
      opacity="0.82"
    />

    <!-- 施工中工地（2D 脚手架与在建墙体） -->
    <g v-if="underConstruction">
      <!-- 夯土地基 -->
      <ellipse cx="55" cy="79" rx="44" ry="10.5" fill="#c2a97e" :stroke="INK" stroke-width="1.4" />
      <rect x="20" y="69" width="70" height="10" rx="2" fill="#a89882" :stroke="INK" stroke-width="1.4" />
      <!-- 在建墙体（随进度升高） -->
      <rect
        x="24"
        :y="Math.round(70 - Math.max(0.15, Math.min(1, progressRatio)) * 30)"
        width="62"
        :height="Math.round(Math.max(0.15, Math.min(1, progressRatio)) * 30)"
        rx="1.5"
        :fill="p.wall"
        :stroke="INK"
        stroke-width="1.4"
      />
      <!-- 木质脚手架 -->
      <line x1="21" y1="30" x2="21" y2="79" stroke="#7a5132" stroke-width="3" stroke-linecap="round" />
      <line x1="89" y1="30" x2="89" y2="79" stroke="#7a5132" stroke-width="3" stroke-linecap="round" />
      <line x1="55" y1="34" x2="55" y2="79" stroke="#7a5132" stroke-width="2.4" stroke-linecap="round" opacity="0.7" />
      <rect x="17" y="42" width="76" height="4" rx="1" fill="#b07d4f" :stroke="INK" stroke-width="1.2" />
      <rect x="17" y="58" width="76" height="4" rx="1" fill="#b07d4f" :stroke="INK" stroke-width="1.2" />
      <!-- 简易吊机 -->
      <line x1="82" y1="12" x2="82" y2="72" stroke="#5e3f2a" stroke-width="3.2" stroke-linecap="round" />
      <line x1="52" y1="16" x2="88" y2="12" stroke="#9c6b43" stroke-width="3.2" stroke-linecap="round" />
      <line x1="56" y1="16" x2="56" y2="30" stroke="#2c241e" stroke-width="1.2" />
      <rect x="51" y="30" width="10" height="7" rx="1" fill="#d97706" :stroke="INK" stroke-width="1.1" />
      <!-- 砖堆 -->
      <rect x="9" y="71" width="10" height="6" rx="1" fill="#c85a3a" :stroke="INK" stroke-width="1" />
      <rect x="12" y="66" width="9" height="5.5" rx="1" fill="#dc7354" :stroke="INK" stroke-width="1" />
      <!-- 警示围栏 -->
      <rect x="34" y="79" width="42" height="5" rx="1" fill="#f59e0b" :stroke="INK" stroke-width="1" />
      <line x1="42" y1="79" x2="46" y2="84" :stroke="INK" stroke-width="2" />
      <line x1="54" y1="79" x2="58" y2="84" :stroke="INK" stroke-width="2" />
      <line x1="66" y1="79" x2="70" y2="84" :stroke="INK" stroke-width="2" />
    </g>

    <!-- 1. 居所 residence（温馨尖顶木屋） -->
    <g v-else-if="type === 'residence'">
      <!-- 烟囱与白烟 -->
      <rect x="70" y="18" width="11" height="22" rx="1" :fill="p.stone" :stroke="INK" stroke-width="1.5" />
      <rect x="68" y="15" width="15" height="5" rx="1" :fill="p.roofDark" :stroke="INK" stroke-width="1.4" />
      <circle cx="77" cy="10" r="3.2" fill="rgba(255,255,255,0.75)" />
      <circle cx="82" cy="5.5" r="2.4" fill="rgba(255,255,255,0.55)" />

      <!-- 墙体 -->
      <rect x="24" y="46" width="62" height="36" rx="2" :fill="p.wall" :stroke="INK" stroke-width="1.6" />
      <rect x="70" y="46" width="16" height="36" :fill="p.wallShade" :stroke="INK" stroke-width="1.2" />
      <!-- 石基座 -->
      <rect x="23" y="75" width="64" height="7" rx="1" :fill="p.stone" :stroke="INK" stroke-width="1.4" />
      <!-- 木梁骨架 -->
      <line x1="24" y1="60" x2="86" y2="60" :stroke="p.wood" stroke-width="2" />
      <line x1="42" y1="46" x2="42" y2="75" :stroke="p.wood" stroke-width="1.8" />
      <line x1="68" y1="46" x2="68" y2="75" :stroke="p.wood" stroke-width="1.8" />

      <!-- 斜顶瓦片屋顶 -->
      <polygon points="14,50 55,18 96,50" :fill="p.roof" :stroke="INK" stroke-width="1.8" stroke-linejoin="round" />
      <polygon points="14,50 55,18 55,24 20,51" :fill="p.roofDark" opacity="0.45" />
      <polygon points="55,18 96,50 90,51 55,24" :fill="p.roofLight" opacity="0.4" />
      <!-- 瓦片纹理线 -->
      <path d="M29 40 H81 M37 33 H73 M45 26 H65" :stroke="p.roofDark" stroke-width="1.2" opacity="0.55" />
      <!-- 屋脊 -->
      <line x1="14" y1="50" x2="55" y2="18" :stroke="p.woodDark" stroke-width="2.4" stroke-linecap="round" />
      <line x1="55" y1="18" x2="96" y2="50" :stroke="p.woodDark" stroke-width="2.4" stroke-linecap="round" />

      <!-- 团队小旗 -->
      <rect x="47" y="47" width="16" height="5" rx="1" :fill="bannerColor" :stroke="INK" stroke-width="1" />

      <!-- 拱形木门 + 石台阶 -->
      <path d="M47 82 V64 A8 8 0 0 1 63 64 V82 Z" :fill="p.wood" :stroke="INK" stroke-width="1.5" />
      <line x1="55" y1="57" x2="55" y2="82" :stroke="p.woodDark" stroke-width="1.1" />
      <circle cx="59.5" cy="72" r="1.4" fill="#fde68a" />
      <rect x="45" y="81" width="20" height="3.5" rx="1" :fill="p.stone" :stroke="INK" stroke-width="1" />

      <!-- 左侧窗 + 花槽 -->
      <rect x="28" y="62" width="11" height="10" rx="1.2" :fill="p.windowLit" :stroke="INK" stroke-width="1.3" />
      <line x1="33.5" y1="62" x2="33.5" y2="72" :stroke="p.woodDark" stroke-width="1" />
      <line x1="28" y1="67" x2="39" y2="67" :stroke="p.woodDark" stroke-width="1" />
      <rect x="27" y="72" width="13" height="3.2" rx="1" :fill="p.wood" :stroke="INK" stroke-width="1" />
      <circle cx="30" cy="72" r="1.6" fill="#f472b6" />
      <circle cx="34" cy="71.6" r="1.6" fill="#fbbf24" />
      <circle cx="37.5" cy="72" r="1.5" fill="#fb7185" />

      <!-- 右侧窗 -->
      <rect x="72" y="62" width="11" height="10" rx="1.2" :fill="p.windowLit" :stroke="INK" stroke-width="1.3" />
      <line x1="77.5" y1="62" x2="77.5" y2="72" :stroke="p.woodDark" stroke-width="1" />
      <line x1="72" y1="67" x2="83" y2="67" :stroke="p.woodDark" stroke-width="1" />

      <!-- 阁楼圆窗（Lv.2+） -->
      <circle v-if="level >= 2" cx="55" cy="36" r="5" :fill="p.windowLit" :stroke="INK" stroke-width="1.4" />
      <line v-if="level >= 2" x1="55" y1="31" x2="55" y2="41" :stroke="p.woodDark" stroke-width="1" />
      <line v-if="level >= 2" x1="50" y1="36" x2="60" y2="36" :stroke="p.woodDark" stroke-width="1" />
    </g>

    <!-- 2. 工坊 workshop（砖木铁匠工坊屋） -->
    <g v-else-if="type === 'workshop'">
      <!-- 侧边石烟囱 -->
      <rect x="76" y="16" width="13" height="58" rx="1.5" :fill="p.stone" :stroke="INK" stroke-width="1.5" />
      <rect x="74" y="13" width="17" height="5" rx="1" :fill="p.roofDark" :stroke="INK" stroke-width="1.4" />
      <circle cx="83" cy="8" r="3.8" fill="rgba(255,255,255,0.72)" />
      <circle cx="89" cy="4" r="2.6" fill="rgba(255,255,255,0.5)" />

      <!-- 墙体 -->
      <rect x="18" y="42" width="60" height="40" rx="2" :fill="p.wall" :stroke="INK" stroke-width="1.6" />
      <rect x="17" y="75" width="62" height="7" rx="1" :fill="p.stone" :stroke="INK" stroke-width="1.4" />
      <!-- 木柱 -->
      <rect x="18" y="42" width="4" height="33" :fill="p.wood" />
      <rect x="50" y="42" width="3.5" height="33" :fill="p.wood" />
      <rect x="74" y="42" width="4" height="33" :fill="p.wood" />

      <!-- 人字屋顶 -->
      <polygon points="10,45 48,18 82,45" :fill="p.roof" :stroke="INK" stroke-width="1.8" stroke-linejoin="round" />
      <path d="M22 38 H72 M30 31 H64 M39 24 H56" :stroke="p.roofDark" stroke-width="1.2" opacity="0.55" />
      <rect x="12" y="43" width="68" height="4" rx="1" :fill="p.woodDark" :stroke="INK" stroke-width="1.2" />

      <!-- 团队招牌旗 -->
      <rect x="56" y="48" width="16" height="10" rx="1.5" :fill="bannerColor" :stroke="INK" stroke-width="1.2" />
      <circle cx="64" cy="53" r="2.6" fill="#fef3c7" />

      <!-- 宽拱双开门（工坊暖炉微光） -->
      <path d="M26 82 V57 A9 9 0 0 1 44 57 V82 Z" :fill="p.woodDark" :stroke="INK" stroke-width="1.5" />
      <path d="M29 82 V59 A6 6 0 0 1 41 59 V82 Z" :fill="p.glow" opacity="0.55" />
      <rect x="25" y="81" width="20" height="3" rx="1" :fill="p.stone" />

      <!-- 右窗 -->
      <rect x="57" y="62" width="13" height="10" rx="1.2" :fill="p.windowLit" :stroke="INK" stroke-width="1.3" />
      <line x1="63.5" y1="62" x2="63.5" y2="72" :stroke="p.woodDark" stroke-width="1" />

      <!-- 门口木箱与原木 -->
      <rect x="9" y="71" width="11" height="11" rx="1" :fill="p.wood" :stroke="INK" stroke-width="1.3" />
      <line x1="9" y1="76.5" x2="20" y2="76.5" :stroke="p.woodDark" stroke-width="1" />
      <line x1="14.5" y1="71" x2="14.5" y2="82" :stroke="p.woodDark" stroke-width="1" />

      <!-- Lv.2+ 老虎窗 -->
      <g v-if="level >= 2">
        <polygon points="40,34 48,26 56,34" :fill="p.roofDark" :stroke="INK" stroke-width="1.2" />
        <rect x="43" y="32" width="10" height="7" :fill="p.windowLit" :stroke="INK" stroke-width="1.1" />
      </g>
    </g>

    <!-- 3. 图书馆 library（双层古典市政书屋） -->
    <g v-else-if="type === 'library'">
      <!-- 阶梯底座 -->
      <rect x="14" y="78" width="82" height="5" rx="1" :fill="p.stone" :stroke="INK" stroke-width="1.3" />
      <rect x="18" y="74" width="74" height="5" rx="1" :fill="p.wallShade" :stroke="INK" stroke-width="1.2" />

      <!-- 主墙体 -->
      <rect x="20" y="36" width="70" height="39" rx="1.5" :fill="p.wall" :stroke="INK" stroke-width="1.6" />
      <!-- 大坡屋顶 -->
      <polygon points="14,38 26,18 84,18 96,38" :fill="p.roof" :stroke="INK" stroke-width="1.8" stroke-linejoin="round" />
      <path d="M20 31 H90 M24 24 H86" :stroke="p.roofDark" stroke-width="1.2" opacity="0.5" />

      <!-- 前廊三角山墙与石柱 -->
      <polygon points="35,40 55,25 75,40" :fill="p.wall" :stroke="INK" stroke-width="1.6" />
      <polygon points="37,39 55,28 73,39" :fill="p.wallShade" />
      <circle cx="55" cy="35" r="3.2" :fill="bannerColor" :stroke="INK" stroke-width="1" />

      <!-- 四根石柱 -->
      <rect x="38" y="40" width="5" height="35" :fill="p.stone" :stroke="INK" stroke-width="1.2" />
      <rect x="47" y="40" width="4" height="35" :fill="p.stone" :stroke="INK" stroke-width="1.1" />
      <rect x="59" y="40" width="4" height="35" :fill="p.stone" :stroke="INK" stroke-width="1.1" />
      <rect x="67" y="40" width="5" height="35" :fill="p.stone" :stroke="INK" stroke-width="1.2" />

      <!-- 双开拱门 -->
      <path d="M51 75 V58 A4 4 0 0 1 59 58 V75 Z" :fill="p.wood" :stroke="INK" stroke-width="1.3" />
      <!-- 高拱暖窗 -->
      <path d="M25 68 V50 A4 4 0 0 1 33 50 V68 Z" :fill="p.windowLit" :stroke="INK" stroke-width="1.2" />
      <path d="M77 68 V50 A4 4 0 0 1 85 50 V68 Z" :fill="p.windowLit" :stroke="INK" stroke-width="1.2" />
      <!-- 屋顶小钟楼（Lv.2+） -->
      <g v-if="level >= 2">
        <rect x="49" y="10" width="12" height="9" :fill="p.wall" :stroke="INK" stroke-width="1.2" />
        <polygon points="46,11 55,3 64,11" :fill="p.roofDark" :stroke="INK" stroke-width="1.2" />
        <circle cx="55" cy="14.5" r="2.2" :fill="p.windowLit" />
      </g>
    </g>

    <!-- 4. 市集 market（条纹遮阳棚小铺） -->
    <g v-else-if="type === 'market'">
      <!-- 墙体 -->
      <rect x="19" y="42" width="72" height="40" rx="2" :fill="p.wall" :stroke="INK" stroke-width="1.6" />
      <rect x="18" y="75" width="74" height="7" rx="1" :fill="p.stone" :stroke="INK" stroke-width="1.3" />

      <!-- 上层坡顶 -->
      <polygon points="12,44 26,20 84,20 98,44" :fill="p.roof" :stroke="INK" stroke-width="1.8" stroke-linejoin="round" />
      <path d="M20 35 H90 M24 27 H86" :stroke="p.roofDark" stroke-width="1.2" opacity="0.5" />

      <!-- 条纹遮阳棚 -->
      <polygon points="13,54 19,40 91,40 97,54" :fill="bannerColor" :stroke="INK" stroke-width="1.5" />
      <polygon points="26,54 29,40 38,40 37,54" fill="#fffaf0" />
      <polygon points="49,54 50,40 60,40 61,54" fill="#fffaf0" />
      <polygon points="73,54 72,40 81,40 84,54" fill="#fffaf0" />
      <rect x="13" y="53" width="84" height="4" rx="1.5" :fill="p.roofDark" opacity="0.35" />

      <!-- 橱窗与柜台 -->
      <rect x="24" y="59" width="22" height="12" rx="1.2" :fill="p.windowLit" :stroke="INK" stroke-width="1.3" />
      <rect x="23" y="71" width="24" height="4" rx="1" :fill="p.wood" :stroke="INK" stroke-width="1" />
      <!-- 小铺门 -->
      <rect x="52" y="58" width="14" height="24" rx="1.5" :fill="p.wood" :stroke="INK" stroke-width="1.4" />
      <circle cx="62" cy="71" r="1.3" fill="#fde68a" />
      <!-- 右侧小窗 -->
      <rect x="72" y="59" width="13" height="12" rx="1.2" :fill="p.windowLit" :stroke="INK" stroke-width="1.3" />

      <!-- 门口果蔬篮 -->
      <circle cx="14" cy="78" r="5" fill="#d97706" :stroke="INK" stroke-width="1.2" />
      <circle cx="13" cy="75" r="2.2" fill="#ef4444" />
      <circle cx="16.5" cy="75.5" r="2" fill="#fbbf24" />
      <!-- 暖色灯笼 -->
      <circle cx="20" cy="59" r="3" :fill="p.glow" :stroke="INK" stroke-width="1" />
      <circle cx="90" cy="59" r="3" :fill="p.glow" :stroke="INK" stroke-width="1" />
      <!-- 阁楼窗（Lv.2+） -->
      <rect v-if="level >= 2" x="49" y="26" width="12" height="10" rx="1.5" :fill="p.windowLit" :stroke="INK" stroke-width="1.3" />
    </g>

    <!-- 5. 实验室 lab（观星工坊圆顶小屋） -->
    <g v-else-if="type === 'lab'">
      <!-- 石木主屋 -->
      <rect x="22" y="46" width="66" height="36" rx="3" :fill="p.wall" :stroke="INK" stroke-width="1.6" />
      <rect x="20" y="75" width="70" height="7" rx="1.5" :fill="p.stone" :stroke="INK" stroke-width="1.4" />
      <!-- 屋檐 -->
      <rect x="18" y="44" width="74" height="6" rx="2" :fill="p.roofDark" :stroke="INK" stroke-width="1.4" />

      <!-- 观星玻璃铜穹顶 -->
      <path d="M30 44 C30 14, 80 14, 80 44 Z" fill="#93c5fd" fill-opacity="0.72" :stroke="INK" stroke-width="1.7" />
      <path d="M41 44 C41 20, 69 20, 69 44" fill="none" stroke="rgba(255,255,255,0.65)" stroke-width="1.8" />
      <path d="M33 34 H77" :stroke="p.roofDark" stroke-width="1.4" opacity="0.55" />
      <!-- 望远镜与风向标 -->
      <line x1="65" y1="22" x2="80" y2="10" :stroke="p.woodDark" stroke-width="3.6" stroke-linecap="round" />
      <line x1="65" y1="22" x2="80" y2="10" stroke="#fbbf24" stroke-width="1.8" stroke-linecap="round" />
      <circle cx="55" cy="14" r="3" :fill="bannerColor" :stroke="INK" stroke-width="1.1" />

      <!-- 拱形大门 -->
      <path d="M48 82 V62 A7 7 0 0 1 62 62 V82 Z" :fill="p.wood" :stroke="INK" stroke-width="1.5" />
      <!-- 圆形舷窗 -->
      <circle cx="34" cy="62" r="6" :fill="p.windowLit" :stroke="INK" stroke-width="1.4" />
      <circle cx="76" cy="62" r="6" :fill="p.windowLit" :stroke="INK" stroke-width="1.4" />
      <circle v-if="level >= 2" cx="55" cy="31" r="4.5" :fill="p.glow" :stroke="INK" stroke-width="1.2" />
    </g>

    <!-- 6. 广场 plaza（石砖喷泉小广场） -->
    <g v-else-if="type === 'plaza'">
      <!-- 温暖石砖地面 -->
      <ellipse cx="55" cy="62" rx="44" ry="20" fill="#e5d7be" :stroke="INK" stroke-width="1.5" />
      <ellipse cx="55" cy="62" rx="38" ry="16.5" fill="#d8c5a2" stroke="#bfa983" stroke-width="1.2" />
      <!-- 喷泉外池 -->
      <ellipse cx="55" cy="60" rx="22" ry="10.5" :fill="p.stone" :stroke="INK" stroke-width="1.5" />
      <ellipse cx="55" cy="59" rx="18" ry="8" fill="#60a5fa" />
      <ellipse cx="55" cy="58.5" rx="13" ry="5.5" fill="#93c5fd" opacity="0.85" />
      <!-- 中央喷泉柱与水花 -->
      <rect x="52" y="42" width="6" height="17" rx="2" :fill="p.stone" :stroke="INK" stroke-width="1.2" />
      <ellipse cx="55" cy="43" rx="8" ry="3.2" :fill="p.wall" :stroke="INK" stroke-width="1.2" />
      <path d="M55 41 Q47 30 43 52 M55 41 Q63 30 67 52" fill="none" stroke="#e0f2fe" stroke-width="2" stroke-linecap="round" />
      <circle cx="55" cy="34" r="2.5" fill="#e0f2fe" />
      <!-- 两侧街灯 -->
      <rect x="19" y="38" width="2.8" height="22" :fill="INK" />
      <circle cx="20.4" cy="36" r="4" :fill="p.windowLit" :stroke="INK" stroke-width="1.2" />
      <rect x="88.2" y="38" width="2.8" height="22" :fill="INK" />
      <circle cx="89.6" cy="36" r="4" :fill="p.windowLit" :stroke="INK" stroke-width="1.2" />
      <!-- 角落花圃 -->
      <circle cx="27" cy="73" r="3" fill="#f472b6" />
      <circle cx="32" cy="75" r="2.5" fill="#fbbf24" />
      <circle cx="80" cy="74" r="3" fill="#fb7185" />
      <circle cx="75" cy="76" r="2.4" fill="#c084fc" />
    </g>

    <!-- 7. 地标 landmark（欧式小镇钟楼） -->
    <g v-else-if="type === 'landmark'">
      <!-- 石砖底座 -->
      <rect x="33" y="60" width="44" height="23" rx="2" :fill="p.stone" :stroke="INK" stroke-width="1.6" />
      <!-- 中层塔身 -->
      <rect x="37" y="34" width="36" height="28" :fill="p.wall" :stroke="INK" stroke-width="1.6" />
      <rect x="34" y="58" width="42" height="5" rx="1" :fill="p.wood" :stroke="INK" stroke-width="1.2" />
      <!-- 尖顶屋顶 -->
      <polygon points="30,36 55,6 80,36" :fill="p.roof" :stroke="INK" stroke-width="1.8" stroke-linejoin="round" />
      <polygon points="30,36 55,6 55,36" :fill="p.roofDark" opacity="0.3" />
      <!-- 旗杆与团队小旗 -->
      <line x1="55" y1="6" x2="55" y2="-2" :stroke="INK" stroke-width="1.8" />
      <polygon points="55,-1 69,2.5 55,6" :fill="bannerColor" :stroke="INK" stroke-width="1" />
      <!-- 金色大时钟 -->
      <circle cx="55" cy="46" r="9.5" :fill="p.windowLit" :stroke="p.woodDark" stroke-width="2" />
      <line x1="55" y1="46" x2="55" y2="40" :stroke="INK" stroke-width="1.8" stroke-linecap="round" />
      <line x1="55" y1="46" x2="60" y2="48" :stroke="INK" stroke-width="1.5" stroke-linecap="round" />
      <!-- 拱形门 -->
      <path d="M47 83 V66 A8 8 0 0 1 63 66 V83 Z" :fill="p.wood" :stroke="INK" stroke-width="1.5" />
      <rect v-if="level >= 2" x="49" y="21" width="12" height="9" rx="1.5" :fill="p.windowLit" :stroke="INK" stroke-width="1.2" />
    </g>

    <!-- 8. 花园 garden（木亭与花树小园） -->
    <g v-else-if="type === 'garden'">
      <!-- 嫩绿草坪 -->
      <ellipse cx="55" cy="68" rx="42" ry="15" fill="#63ab50" :stroke="INK" stroke-width="1.2" stroke-opacity="0.45" />
      <ellipse cx="55" cy="67" rx="35" ry="11.5" fill="#7ac466" />
      <!-- 弯弯石板小径 -->
      <path d="M42 80 Q55 68 68 58" stroke="#e5d7be" stroke-width="6" stroke-linecap="round" />
      <!-- 左侧大树 -->
      <rect x="24" y="52" width="6" height="19" rx="1.5" :fill="p.wood" :stroke="INK" stroke-width="1.2" />
      <circle cx="27" cy="44" r="14" fill="#468f40" :stroke="INK" stroke-width="1.4" />
      <circle cx="22" cy="39" r="8" fill="#6bbf5e" opacity="0.85" />
      <!-- 右侧小树 -->
      <rect x="81" y="55" width="5.5" height="16" rx="1.5" :fill="p.wood" :stroke="INK" stroke-width="1.2" />
      <circle cx="83.5" cy="48" r="11.5" fill="#4d9c46" :stroke="INK" stroke-width="1.4" />
      <circle cx="86" cy="43" r="6.5" fill="#78c96a" opacity="0.85" />
      <!-- 中央木亭子 -->
      <rect x="44" y="45" width="3" height="22" :fill="p.wood" :stroke="INK" stroke-width="1" />
      <rect x="63" y="45" width="3" height="22" :fill="p.wood" :stroke="INK" stroke-width="1" />
      <polygon points="36,46 55,28 74,46" :fill="p.roof" :stroke="INK" stroke-width="1.6" stroke-linejoin="round" />
      <circle cx="55" cy="26" r="2.8" :fill="bannerColor" :stroke="INK" stroke-width="1" />
      <!-- 鲜花点缀 -->
      <circle cx="38" cy="69" r="2.6" fill="#f472b6" />
      <circle cx="43" cy="72" r="2.2" fill="#fbbf24" />
      <circle cx="71" cy="70" r="2.6" fill="#fb7185" />
      <circle cx="76" cy="67" r="2.2" fill="#fde047" />
    </g>

    <!-- 9. 餐馆 restaurant（温暖小酒馆/面馆小屋） -->
    <g v-else-if="type === 'restaurant'">
      <!-- 厨房烟囱与飘香白烟 -->
      <rect x="74" y="16" width="11" height="24" rx="1" :fill="p.stone" :stroke="INK" stroke-width="1.5" />
      <rect x="72" y="13" width="15" height="5" rx="1" :fill="p.roofDark" :stroke="INK" stroke-width="1.3" />
      <circle cx="80" cy="8.5" r="3.4" fill="rgba(255,255,255,0.82)" />
      <circle cx="85" cy="4.2" r="2.4" fill="rgba(255,255,255,0.58)" />

      <!-- 墙体与石基座 -->
      <rect x="18" y="42" width="74" height="40" rx="2" :fill="p.wall" :stroke="INK" stroke-width="1.6" />
      <rect x="17" y="75" width="76" height="7" rx="1" :fill="p.stone" :stroke="INK" stroke-width="1.3" />

      <!-- 温暖坡屋顶 -->
      <polygon points="10,44 26,18 84,18 100,44" :fill="p.roof" :stroke="INK" stroke-width="1.8" stroke-linejoin="round" />
      <path d="M20 35 H90 M24 27 H86" :stroke="p.roofDark" stroke-width="1.2" opacity="0.5" />

      <!-- 餐馆红白条纹遮阳棚 -->
      <polygon points="14,54 20,41 90,41 96,54" fill="#d9534f" :stroke="INK" stroke-width="1.4" />
      <polygon points="27,54 31,41 39,41 37,54" fill="#fffaf0" />
      <polygon points="49,54 51,41 59,41 59,54" fill="#fffaf0" />
      <polygon points="71,54 71,41 79,41 83,54" fill="#fffaf0" />
      <rect x="14" y="53" width="82" height="3.5" rx="1.2" :fill="bannerColor" opacity="0.55" />

      <!-- 招牌圆面碗木牌 -->
      <circle cx="55" cy="30" r="8.5" fill="#fef3c7" :stroke="p.woodDark" stroke-width="1.8" />
      <path d="M49 30 H61 A6 5 0 0 1 49 30 Z" fill="#c85a3a" />
      <path d="M52.5 27 Q51.5 25 53 23.5 M55 27 Q54 25 55.5 23.5 M57.5 27 Q56.5 25 58 23.5" stroke="#92400e" stroke-width="1" stroke-linecap="round" fill="none" />

      <!-- 木门与左右暖窗 -->
      <rect x="47" y="58" width="16" height="24" rx="2" :fill="p.wood" :stroke="INK" stroke-width="1.4" />
      <circle cx="59.5" cy="70" r="1.3" fill="#fde68a" />
      <rect x="24" y="59" width="17" height="12" rx="1.5" :fill="p.windowLit" :stroke="INK" stroke-width="1.3" />
      <rect x="69" y="59" width="17" height="12" rx="1.5" :fill="p.windowLit" :stroke="INK" stroke-width="1.3" />

      <!-- 门口暖灯笼 -->
      <circle cx="20" cy="58" r="3.2" fill="#fb923c" :stroke="INK" stroke-width="1" />
      <circle cx="90" cy="58" r="3.2" fill="#fb923c" :stroke="INK" stroke-width="1" />
    </g>

    <!-- Lv.3+ 屋顶金星 -->
    <g v-if="level >= 3">
      <circle cx="55" cy="8" r="3.4" fill="#fde047" :stroke="INK" stroke-width="1" />
    </g>
  </svg>
</template>

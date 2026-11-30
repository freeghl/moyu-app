<script setup lang="ts">
import { computed, ref } from 'vue'
import type { WallpaperFitMode, WallpaperItem, WallpaperType } from '@shared/wallpaper'
import { useWallpaperStore } from '../stores'

const wallpaperStore = useWallpaperStore()

const searchQuery = ref('')
const filterType = ref<'all' | 'favorites' | WallpaperType>('all')
const cropBoxRef = ref<HTMLElement | null>(null)
const dragMode = ref<'none' | 'move' | 'resize'>('none')
const dragStart = ref({ clientX: 0, clientY: 0, left: 0, top: 0, size: 100 })

const discovery = computed(() => wallpaperStore.state.discovery)
const playback = computed(() => wallpaperStore.state.playback)
const activeItem = computed(() => wallpaperStore.activeItem)

const cropX = computed(() => playback.value.cropX ?? 50)
const cropY = computed(() => playback.value.cropY ?? 50)
const cropZoom = computed(() => playback.value.cropZoom ?? 100)

/** 裁剪框在完整画面中的百分比几何信息 (0-100%) */
const cropBoxRect = computed(() => {
  const size = 10000 / Math.max(100, cropZoom.value)
  const maxOffset = Math.max(0, 100 - size)
  const left = (cropX.value / 100) * maxOffset
  const top = (cropY.value / 100) * maxOffset
  return { left, top, size }
})

function applyBoxGeometry(left: number, top: number, size: number): void {
  const clampedSize = Math.max(40, Math.min(100, size))
  const maxOffset = Math.max(0, 100 - clampedSize)
  const clampedLeft = Math.max(0, Math.min(maxOffset, left))
  const clampedTop = Math.max(0, Math.min(maxOffset, top))

  const nextZoom = Math.max(100, Math.min(250, Math.round(10000 / clampedSize)))
  const nextX = maxOffset > 0.01 ? Math.round((clampedLeft / maxOffset) * 100) : 50
  const nextY = maxOffset > 0.01 ? Math.round((clampedTop / maxOffset) * 100) : 50

  wallpaperStore.state.playback.cropZoom = nextZoom
  wallpaperStore.state.playback.cropX = nextX
  wallpaperStore.state.playback.cropY = nextY
}

function startMoveCrop(event: PointerEvent): void {
  event.stopPropagation()
  dragMode.value = 'move'
  dragStart.value = {
    clientX: event.clientX,
    clientY: event.clientY,
    left: cropBoxRect.value.left,
    top: cropBoxRect.value.top,
    size: cropBoxRect.value.size
  }
  ;(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
}

function startResizeCrop(event: PointerEvent): void {
  event.stopPropagation()
  dragMode.value = 'resize'
  dragStart.value = {
    clientX: event.clientX,
    clientY: event.clientY,
    left: cropBoxRect.value.left,
    top: cropBoxRect.value.top,
    size: cropBoxRect.value.size
  }
  ;(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
}

function handleCropBoxPointerDown(event: PointerEvent): void {
  // 点击遮罩空白处：将裁剪框中心移动到点击位置（若当前为100%全图，自动缩放到135%方便立即取景）
  const container = cropBoxRef.value
  if (!container) return
  const rect = container.getBoundingClientRect()
  if (rect.width <= 0 || rect.height <= 0) return

  const clickX = ((event.clientX - rect.left) / rect.width) * 100
  const clickY = ((event.clientY - rect.top) / rect.height) * 100
  const size = cropZoom.value <= 102 ? Math.round(10000 / 135) : cropBoxRect.value.size
  applyBoxGeometry(clickX - size / 2, clickY - size / 2, size)
  commitCropPlayback()
}

function handleCropPointerMove(event: PointerEvent): void {
  if (dragMode.value === 'none') return
  const container = cropBoxRef.value
  if (!container) return
  const rect = container.getBoundingClientRect()
  if (rect.width <= 0 || rect.height <= 0) return

  const dxPct = ((event.clientX - dragStart.value.clientX) / rect.width) * 100
  const dyPct = ((event.clientY - dragStart.value.clientY) / rect.height) * 100

  if (dragMode.value === 'move') {
    applyBoxGeometry(dragStart.value.left + dxPct, dragStart.value.top + dyPct, dragStart.value.size)
  } else if (dragMode.value === 'resize') {
    const delta = Math.abs(dxPct) >= Math.abs(dyPct) ? dxPct : dyPct
    applyBoxGeometry(dragStart.value.left, dragStart.value.top, dragStart.value.size + delta)
  }
}

function commitCropPlayback(): void {
  void wallpaperStore.updatePlayback({
    cropX: cropX.value,
    cropY: cropY.value,
    cropZoom: cropZoom.value
  })
}

function handleCropPointerUp(): void {
  if (dragMode.value === 'none') return
  dragMode.value = 'none'
  commitCropPlayback()
}

function handleCropWheel(event: WheelEvent): void {
  event.preventDefault()
  const delta = event.deltaY < 0 ? 15 : -15
  const nextZoom = Math.max(100, Math.min(250, cropZoom.value + delta))
  void wallpaperStore.updatePlayback({ cropZoom: nextZoom })
}

function setCropZoomPreset(zoom: number): void {
  void wallpaperStore.updatePlayback({ cropZoom: zoom })
}

function resetCrop(): void {
  void wallpaperStore.updatePlayback({ cropX: 50, cropY: 50, cropZoom: 100 })
}

const filteredItems = computed(() => {
  const query = searchQuery.value.trim().toLowerCase()
  const favSet = new Set(wallpaperStore.state.favorites)

  return wallpaperStore.state.items.filter((item) => {
    if (filterType.value === 'favorites' && !favSet.has(item.id)) return false
    if (filterType.value !== 'all' && filterType.value !== 'favorites' && item.type !== filterType.value) {
      return false
    }
    if (!query) return true
    return (
      item.title.toLowerCase().includes(query) ||
      item.id.includes(query) ||
      item.tags.some((t) => t.toLowerCase().includes(query))
    )
  })
})

const activePropertyList = computed(() => {
  const item = activeItem.value
  if (!item) return []
  return Object.values(item.properties)
})

function isFavorite(id: string): boolean {
  return wallpaperStore.state.favorites.includes(id)
}

function typeLabel(type: WallpaperType): string {
  const map: Record<WallpaperType, string> = {
    video: 'Video',
    web: 'Web',
    scene: 'Scene',
    application: 'App',
    unknown: '未知'
  }
  return map[type]
}

function typeBadgeStyle(item: WallpaperItem): Record<string, string> {
  if (!item.supported) {
    return {
      background: 'rgba(239, 68, 68, 0.16)',
      color: '#fca5a5',
      borderColor: 'rgba(239, 68, 68, 0.35)'
    }
  }
  if (item.type === 'video') {
    return {
      background: 'rgba(99, 102, 241, 0.18)',
      color: '#a5b4fc',
      borderColor: 'rgba(99, 102, 241, 0.35)'
    }
  }
  if (item.type === 'web') {
    return {
      background: 'rgba(16, 185, 129, 0.18)',
      color: '#6ee7b7',
      borderColor: 'rgba(16, 185, 129, 0.35)'
    }
  }
  return {
    background: 'rgba(245, 158, 11, 0.18)',
    color: '#fcd34d',
    borderColor: 'rgba(245, 158, 11, 0.35)'
  }
}

function getPropertyValue(key: string, fallback: unknown): unknown {
  const id = activeItem.value?.id
  if (!id) return fallback
  const saved = wallpaperStore.state.userProperties[id]
  return saved && key in saved ? saved[key] : fallback
}

function handleOpacityInput(event: Event): void {
  const val = Number((event.target as HTMLInputElement).value)
  void wallpaperStore.updatePlayback({ opacity: val })
}

function handleBlurInput(event: Event): void {
  const val = Number((event.target as HTMLInputElement).value)
  void wallpaperStore.updatePlayback({ blur: val })
}
</script>

<template>
  <div class="space-y-4 p-4">
    <!-- Steam / 431960 发现状态栏 -->
    <div class="flex flex-wrap items-center justify-between gap-3 rounded-lg border px-3 py-2.5" style="background: var(--color-bg-base); border-color: var(--panel-border)">
      <div class="min-w-0 flex-1">
        <div class="flex items-center gap-2">
          <span
            class="h-2 w-2 rounded-full"
            :style="{ background: discovery.workshopPath ? 'var(--color-success)' : 'var(--color-text-disabled)' }"
          ></span>
          <p class="text-[11px] font-medium" style="color: var(--color-text-primary)">
            {{
              discovery.workshopPath
                ? `已定位创意工坊目录（共 ${wallpaperStore.state.items.length} 个壁纸）`
                : '未自动检测到 Steam Wallpaper Engine 创意工坊目录（431960）'
            }}
          </p>
        </div>
        <p v-if="discovery.workshopPath" class="mt-0.5 truncate text-[10px] font-mono" style="color: var(--color-text-tertiary)">
          {{ discovery.workshopPath }}
        </p>
        <p class="mt-0.5 text-[10px]" style="color: var(--color-text-tertiary)">
          {{
            discovery.wallpaperEngineExe
              ? '已检测到本机 Wallpaper Engine，支持 Scene 场景壁纸联动启动；Steam 原始目录保持只读。'
              : '未检测到本机 Wallpaper Engine，Video / Web 壁纸由应用直接渲染，Scene 壁纸将降级为预览图。'
          }}
        </p>
      </div>

      <div class="flex shrink-0 flex-wrap gap-2">
        <button
          type="button"
          class="cursor-pointer rounded-md px-2.5 py-1.5 text-[11px] font-medium text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-45"
          style="background: var(--color-accent)"
          :disabled="wallpaperStore.isScanning"
          @click="wallpaperStore.scan()"
        >
          {{ wallpaperStore.isScanning ? '扫描中...' : '重新扫描' }}
        </button>
        <button
          type="button"
          class="cursor-pointer rounded-md border px-2.5 py-1.5 text-[11px] transition hover:bg-white/[0.04] disabled:opacity-45"
          style="background: var(--control-bg); border-color: var(--panel-border); color: var(--color-text-secondary)"
          :disabled="wallpaperStore.isScanning"
          @click="wallpaperStore.selectWorkshopDir()"
        >
          手动选择目录
        </button>
      </div>
    </div>

    <p v-if="wallpaperStore.error" class="rounded-lg border px-3 py-2 text-[11px]" style="background: rgba(239, 68, 68, 0.08); border-color: rgba(239, 68, 68, 0.28); color: #fca5a5" role="alert">
      {{ wallpaperStore.error }}
    </p>
    <p v-if="wallpaperStore.sceneNotice" class="rounded-lg border px-3 py-2 text-[11px]" style="background: rgba(245, 158, 11, 0.08); border-color: rgba(245, 158, 11, 0.28); color: #fcd34d" role="status">
      {{ wallpaperStore.sceneNotice }}
    </p>

    <!-- 当前播放与显示控制 -->
    <div v-if="activeItem" class="space-y-3 rounded-lg border p-3" style="background: var(--color-bg-base); border-color: var(--panel-border)">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="min-w-0">
          <p class="text-[11px] font-semibold truncate" style="color: var(--color-text-primary)">
            当前壁纸：{{ activeItem.title }}
          </p>
          <p class="text-[10px]" style="color: var(--color-text-tertiary)">
            ID: {{ activeItem.id }} · 类型: {{ typeLabel(activeItem.type) }}
          </p>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <button
            type="button"
            class="cursor-pointer rounded-md border px-2.5 py-1 text-[11px] transition hover:bg-white/[0.04]"
            style="background: var(--control-bg); border-color: var(--panel-border); color: var(--color-text-primary)"
            @click="wallpaperStore.updatePlayback({ paused: !playback.paused })"
          >
            {{ playback.paused ? '恢复播放' : '暂停' }}
          </button>
          <button
            type="button"
            class="cursor-pointer rounded-md border px-2.5 py-1 text-[11px] transition hover:bg-white/[0.04]"
            style="background: var(--control-bg); border-color: var(--panel-border); color: var(--color-text-primary)"
            @click="wallpaperStore.updatePlayback({ muted: !playback.muted })"
          >
            {{ playback.muted ? '已静音' : '声音开启' }}
          </button>
          <button
            type="button"
            class="cursor-pointer rounded-md border px-2.5 py-1 text-[11px] transition hover:bg-white/[0.04]"
            style="background: transparent; border-color: var(--panel-border); color: #fca5a5"
            @click="wallpaperStore.clearWallpaper()"
          >
            停用壁纸
          </button>
        </div>
      </div>

      <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <div class="mb-1 flex items-center justify-between text-[10px]">
            <span style="color: var(--color-text-secondary)">音量</span>
            <span class="font-mono" style="color: var(--color-text-primary)">{{ playback.volume }}%</span>
          </div>
          <input
            type="range"
            min="0"
            max="100"
            step="1"
            class="h-1.5 w-full cursor-pointer accent-indigo-500"
            :value="playback.volume"
            :disabled="playback.muted"
            @input="wallpaperStore.updatePlayback({ volume: Number(($event.target as HTMLInputElement).value) })"
          >
        </div>

        <div>
          <div class="mb-1 flex items-center justify-between text-[10px]">
            <span style="color: var(--color-text-secondary)">透明度</span>
            <span class="font-mono" style="color: var(--color-text-primary)">{{ playback.opacity ?? 85 }}%</span>
          </div>
          <input
            type="range"
            min="0"
            max="100"
            step="1"
            class="h-1.5 w-full cursor-pointer accent-indigo-500"
            :value="playback.opacity ?? 85"
            @input="handleOpacityInput"
          >
        </div>

        <div>
          <div class="mb-1 flex items-center justify-between text-[10px]">
            <span style="color: var(--color-text-secondary)">背景虚化</span>
            <span class="font-mono" style="color: var(--color-text-primary)">{{ playback.blur ?? 0 }}px</span>
          </div>
          <input
            type="range"
            min="0"
            max="40"
            step="1"
            class="h-1.5 w-full cursor-pointer accent-indigo-500"
            :value="playback.blur ?? 0"
            @input="handleBlurInput"
          >
        </div>

        <div>
          <div class="mb-1 flex items-center justify-between text-[10px]">
            <span style="color: var(--color-text-secondary)">画面比例</span>
          </div>
          <select
            class="w-full rounded-md border px-2 py-1 text-[11px] outline-none"
            style="background: var(--control-bg); border-color: var(--panel-border); color: var(--color-text-primary)"
            :value="playback.fit"
            @change="wallpaperStore.updatePlayback({ fit: ($event.target as HTMLSelectElement).value as WallpaperFitMode })"
          >
            <option value="cover">铺满裁剪 (Cover)</option>
            <option value="contain">完整显示 (Contain，不裁剪)</option>
            <option value="fill">拉伸铺满 (Fill)</option>
          </select>
        </div>
      </div>

      <p v-if="activeItem.type === 'scene'" class="rounded-md border px-2.5 py-1.5 text-[10px]" style="background: rgba(245, 158, 11, 0.08); border-color: rgba(245, 158, 11, 0.28); color: #fcd34d">
        提示：Scene 场景壁纸在应用内仅显示创意工坊的缩略预览图（分辨率通常较低），如需应用内 4K 清晰原画动态效果，请选择 Video 或 Web 类型壁纸。
      </p>

      <label class="inline-flex cursor-pointer items-center gap-2 text-[11px]" style="color: var(--color-text-secondary)">
        <input
          type="checkbox"
          class="accent-indigo-500"
          :checked="playback.pauseOnMinimize"
          @change="wallpaperStore.updatePlayback({ pauseOnMinimize: ($event.target as HTMLInputElement).checked })"
        >
        应用最小化或隐藏时自动暂停壁纸渲染以节省性能
      </label>

      <!-- 自定义裁剪与取景区域 -->
      <div class="border-t pt-3" style="border-color: var(--panel-border)">
        <div class="mb-2 flex flex-wrap items-center justify-between gap-2">
          <div>
            <p class="text-[11px] font-medium" style="color: var(--color-text-secondary)">自定义裁剪区域</p>
            <p class="text-[10px]" style="color: var(--color-text-tertiary)">直接拖拽高亮框移动取景位置，拖动右下角手柄或滚轮调整裁剪范围</p>
          </div>
          <div class="flex flex-wrap items-center gap-1">
            <button
              v-for="preset in [100, 125, 150, 200]"
              :key="preset"
              type="button"
              class="cursor-pointer rounded border px-1.5 py-0.5 text-[10px] transition"
              :style="
                Math.abs(cropZoom - preset) <= 2
                  ? { background: 'var(--color-accent)', borderColor: 'var(--color-accent)', color: '#fff' }
                  : { background: 'var(--control-bg)', borderColor: 'var(--panel-border)', color: 'var(--color-text-secondary)' }
              "
              @click="setCropZoomPreset(preset)"
            >
              {{ preset === 100 ? '全图' : `${preset}%` }}
            </button>
            <button
              type="button"
              class="cursor-pointer rounded border px-2 py-0.5 text-[10px] transition hover:bg-white/[0.04]"
              style="background: var(--control-bg); border-color: var(--panel-border); color: var(--color-text-secondary)"
              @click="resetCrop"
            >
              重置
            </button>
          </div>
        </div>

        <div class="grid gap-3 sm:grid-cols-[260px_minmax(0,1fr)] items-center">
          <div
            ref="cropBoxRef"
            class="relative aspect-[16/9] cursor-pointer overflow-hidden rounded-lg border select-none bg-black/60"
            style="border-color: var(--panel-border)"
            @pointerdown="handleCropBoxPointerDown"
            @pointermove="handleCropPointerMove"
            @pointerup="handleCropPointerUp"
            @pointercancel="handleCropPointerUp"
            @wheel="handleCropWheel"
          >
            <video
              v-if="activeItem.type === 'video' && activeItem.entryUrl"
              :src="activeItem.entryUrl"
              class="h-full w-full object-contain pointer-events-none"
              autoplay
              loop
              muted
              playsinline
            ></video>
            <img
              v-else-if="activeItem.previewUrl"
              :src="activeItem.previewUrl"
              :alt="activeItem.title"
              class="h-full w-full object-contain pointer-events-none"
            >

            <!-- 可拖拽、可缩放的高亮矩形裁剪框 -->
            <div
              class="absolute cursor-move border-2 border-indigo-400"
              style="box-shadow: 0 0 0 9999px rgba(0, 0, 0, 0.56)"
              :style="{
                left: `${cropBoxRect.left}%`,
                top: `${cropBoxRect.top}%`,
                width: `${cropBoxRect.size}%`,
                height: `${cropBoxRect.size}%`
              }"
              @pointerdown="startMoveCrop"
            >
              <!-- 九宫格参考线 -->
              <div class="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3 opacity-35">
                <div class="border-r border-b border-white/60"></div>
                <div class="border-r border-b border-white/60"></div>
                <div class="border-b border-white/60"></div>
                <div class="border-r border-b border-white/60"></div>
                <div class="border-r border-b border-white/60"></div>
                <div class="border-b border-white/60"></div>
                <div class="border-r border-white/60"></div>
                <div class="border-r border-white/60"></div>
                <div></div>
              </div>

              <!-- 右下角缩放手柄 -->
              <div
                class="absolute -bottom-1.5 -right-1.5 h-3.5 w-3.5 cursor-nwse-resize rounded-sm border border-white bg-indigo-500 shadow"
                title="拖拽调整裁剪范围"
                @pointerdown="startResizeCrop"
              ></div>
            </div>
          </div>

          <div class="space-y-2">
            <div>
              <div class="mb-0.5 flex items-center justify-between text-[10px]">
                <span style="color: var(--color-text-secondary)">区域放大 (框越小放大越多)</span>
                <span class="font-mono" style="color: var(--color-text-primary)">{{ cropZoom }}%</span>
              </div>
              <input
                type="range"
                min="100"
                max="250"
                step="5"
                class="h-1.5 w-full cursor-pointer accent-indigo-500"
                :value="cropZoom"
                @input="wallpaperStore.updatePlayback({ cropZoom: Number(($event.target as HTMLInputElement).value) })"
              >
            </div>
            <div>
              <div class="mb-0.5 flex items-center justify-between text-[10px]">
                <span style="color: var(--color-text-secondary)">水平位置 (X)</span>
                <span class="font-mono" style="color: var(--color-text-primary)">{{ cropX }}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                step="1"
                class="h-1.5 w-full cursor-pointer accent-indigo-500"
                :value="cropX"
                :disabled="cropZoom <= 100"
                @input="wallpaperStore.updatePlayback({ cropX: Number(($event.target as HTMLInputElement).value) })"
              >
            </div>
            <div>
              <div class="mb-0.5 flex items-center justify-between text-[10px]">
                <span style="color: var(--color-text-secondary)">垂直位置 (Y)</span>
                <span class="font-mono" style="color: var(--color-text-primary)">{{ cropY }}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                step="1"
                class="h-1.5 w-full cursor-pointer accent-indigo-500"
                :value="cropY"
                :disabled="cropZoom <= 100"
                @input="wallpaperStore.updatePlayback({ cropY: Number(($event.target as HTMLInputElement).value) })"
              >
            </div>
          </div>
        </div>
      </div>

      <!-- Web 壁纸自定义属性 -->
      <div v-if="activeItem.type === 'web' && activePropertyList.length" class="border-t pt-3" style="border-color: var(--panel-border)">
        <p class="mb-2 text-[11px] font-medium" style="color: var(--color-text-secondary)">壁纸自定义属性</p>
        <div class="grid gap-2.5 sm:grid-cols-2">
          <div
            v-for="prop in activePropertyList"
            :key="prop.key"
            class="flex items-center justify-between gap-2 rounded-md border px-2.5 py-1.5"
            style="background: var(--control-bg); border-color: var(--panel-border)"
          >
            <span class="truncate text-[10px]" style="color: var(--color-text-secondary)">{{ prop.text }}</span>

            <input
              v-if="prop.type === 'bool'"
              type="checkbox"
              class="accent-indigo-500"
              :checked="Boolean(getPropertyValue(prop.key, prop.value))"
              @change="wallpaperStore.setUserProperty(activeItem.id, prop.key, ($event.target as HTMLInputElement).checked)"
            >
            <input
              v-else-if="prop.type === 'slider'"
              type="range"
              :min="prop.min ?? 0"
              :max="prop.max ?? 100"
              :step="prop.step ?? 1"
              class="w-24 accent-indigo-500"
              :value="Number(getPropertyValue(prop.key, prop.value) ?? 0)"
              @input="wallpaperStore.setUserProperty(activeItem.id, prop.key, Number(($event.target as HTMLInputElement).value))"
            >
            <select
              v-else-if="prop.type === 'combo' && prop.options?.length"
              class="max-w-[120px] rounded border px-1.5 py-0.5 text-[10px]"
              style="background: var(--color-bg-base); border-color: var(--panel-border); color: var(--color-text-primary)"
              :value="String(getPropertyValue(prop.key, prop.value) ?? '')"
              @change="wallpaperStore.setUserProperty(activeItem.id, prop.key, ($event.target as HTMLSelectElement).value)"
            >
              <option v-for="opt in prop.options" :key="String(opt.value)" :value="String(opt.value)">
                {{ opt.label }}
              </option>
            </select>
            <input
              v-else
              type="text"
              class="w-24 rounded border px-1.5 py-0.5 text-[10px]"
              style="background: var(--color-bg-base); border-color: var(--panel-border); color: var(--color-text-primary)"
              :value="String(getPropertyValue(prop.key, prop.value) ?? '')"
              @change="wallpaperStore.setUserProperty(activeItem.id, prop.key, ($event.target as HTMLInputElement).value)"
            >
          </div>
        </div>
      </div>
    </div>

    <!-- 搜索与分类筛选 -->
    <div class="flex flex-wrap items-center gap-2">
      <input
        v-model="searchQuery"
        type="search"
        placeholder="搜索壁纸名称、ID 或标签..."
        class="min-w-[180px] flex-1 rounded-md border px-2.5 py-1.5 text-[11px] outline-none"
        style="background: var(--color-bg-base); border-color: var(--panel-border); color: var(--color-text-primary)"
      >
      <div class="flex flex-wrap gap-1">
        <button
          v-for="tab in [
            { id: 'all', label: '全部' },
            { id: 'favorites', label: '收藏' },
            { id: 'video', label: 'Video' },
            { id: 'web', label: 'Web' },
            { id: 'scene', label: 'Scene' }
          ]"
          :key="tab.id"
          type="button"
          class="cursor-pointer rounded-md border px-2.5 py-1 text-[10px] transition"
          :style="
            filterType === tab.id
              ? { background: 'var(--color-accent)', borderColor: 'var(--color-accent)', color: '#fff' }
              : { background: 'var(--control-bg)', borderColor: 'var(--panel-border)', color: 'var(--color-text-secondary)' }
          "
          @click="filterType = tab.id as typeof filterType"
        >
          {{ tab.label }}
        </button>
      </div>
    </div>

    <!-- 壁纸网格 -->
    <div v-if="filteredItems.length" class="grid max-h-[440px] gap-3 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-3">
      <div
        v-for="item in filteredItems"
        :key="item.id"
        class="group flex flex-col overflow-hidden rounded-lg border transition"
        :style="{
          background: 'var(--color-bg-base)',
          borderColor: activeItem?.id === item.id ? 'var(--color-accent)' : 'var(--panel-border)'
        }"
      >
        <div class="relative aspect-[16/9] overflow-hidden bg-black/40">
          <img
            v-if="item.previewUrl"
            :src="item.previewUrl"
            :alt="item.title"
            loading="lazy"
            class="h-full w-full object-cover"
          >
          <div v-else class="flex h-full w-full items-center justify-center text-[10px]" style="color: var(--color-text-tertiary)">
            无预览图
          </div>

          <span
            class="absolute left-2 top-2 rounded border px-1.5 py-0.5 text-[9px] font-medium backdrop-blur-sm"
            :style="typeBadgeStyle(item)"
          >
            {{ typeLabel(item.type) }}
          </span>

          <button
            type="button"
            class="absolute right-2 top-2 cursor-pointer rounded-full px-1.5 py-0.5 text-[11px] backdrop-blur-sm transition"
            style="background: rgba(9, 10, 13, 0.68)"
            :style="{ color: isFavorite(item.id) ? '#fbbf24' : '#9ca3af' }"
            :title="isFavorite(item.id) ? '取消收藏' : '收藏壁纸'"
            @click="wallpaperStore.toggleFavorite(item.id)"
          >
            {{ isFavorite(item.id) ? '★' : '☆' }}
          </button>
        </div>

        <div class="flex flex-1 flex-col justify-between gap-2 p-2.5">
          <div>
            <p class="truncate text-[11px] font-medium" style="color: var(--color-text-primary)">
              {{ item.title }}
            </p>
            <p v-if="!item.supported && item.unsupportedReason" class="mt-0.5 text-[10px]" style="color: #fca5a5">
              {{ item.unsupportedReason }}
            </p>
            <p v-else class="mt-0.5 truncate text-[10px]" style="color: var(--color-text-tertiary)">
              {{ item.description || `ID: ${item.id}` }}
            </p>
          </div>

          <button
            type="button"
            class="w-full cursor-pointer rounded-md px-2.5 py-1 text-[10px] font-medium transition disabled:cursor-not-allowed disabled:opacity-45"
            :style="
              activeItem?.id === item.id
                ? { background: 'var(--control-bg)', color: 'var(--color-text-primary)' }
                : { background: 'var(--color-accent)', color: '#fff' }
            "
            :disabled="!item.supported"
            @click="activeItem?.id === item.id ? wallpaperStore.clearWallpaper() : wallpaperStore.applyWallpaper(item.id)"
          >
            {{
              !item.supported
                ? '暂不支持'
                : activeItem?.id === item.id
                  ? '取消应用'
                  : '应用壁纸'
            }}
          </button>
        </div>
      </div>
    </div>

    <div
      v-else
      class="rounded-lg border border-dashed py-8 text-center text-[11px]"
      style="border-color: var(--panel-border); color: var(--color-text-tertiary)"
    >
      {{
        wallpaperStore.state.items.length
          ? '没有符合筛选条件的壁纸。'
          : '暂未扫描到创意工坊壁纸，请确认已下载 Wallpaper Engine 创意工坊内容或手动选择 431960 目录。'
      }}
    </div>
  </div>
</template>

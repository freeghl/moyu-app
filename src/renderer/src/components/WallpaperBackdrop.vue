<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useSettingsStore, useWallpaperStore } from '../stores'

interface WebviewElement extends HTMLElement {
  send: (channel: string, ...args: unknown[]) => void
}

const settingsStore = useSettingsStore()
const wallpaperStore = useWallpaperStore()

const videoRef = ref<HTMLVideoElement | null>(null)
const webviewRef = ref<WebviewElement | null>(null)
const webviewReady = ref(false)

const isWorkshop = computed(() => wallpaperStore.sourceMode === 'workshop')
const activeItem = computed(() => wallpaperStore.activeItem)
const playback = computed(() => wallpaperStore.state.playback)

const effectiveOpacity = computed(() =>
  isWorkshop.value ? (playback.value.opacity ?? 85) : settingsStore.appliedOpacity
)
const effectiveBlur = computed(() =>
  isWorkshop.value ? (playback.value.blur ?? 0) : settingsStore.appliedBlur
)

const needsBlurBleed = computed(
  () => effectiveBlur.value > 0 && (!isWorkshop.value || playback.value.fit === 'cover')
)

const layerStyle = computed(() => ({
  opacity: effectiveOpacity.value / 100,
  filter: effectiveBlur.value > 0 ? `blur(${effectiveBlur.value}px)` : 'none',
  transform: needsBlurBleed.value ? `scale(${1 + effectiveBlur.value / 500})` : 'none'
}))

const imageStyle = computed(() => ({
  ...layerStyle.value,
  backgroundImage: `url("${settingsStore.appliedImageUrl}")`,
  backgroundPosition: 'center',
  backgroundSize: 'cover'
}))

const objectFitClass = computed(() => {
  if (playback.value.fit === 'contain') return 'object-contain'
  if (playback.value.fit === 'fill') return 'object-fill'
  return 'object-cover'
})

const mediaCropStyle = computed(() => {
  const x = playback.value.cropX ?? 50
  const y = playback.value.cropY ?? 50
  const zoom = Math.max(100, playback.value.cropZoom ?? 100) / 100
  return {
    objectPosition: `${x}% ${y}%`,
    transformOrigin: `${x}% ${y}%`,
    transform: zoom > 1 ? `scale(${zoom})` : 'none'
  }
})

function syncVideoState(): void {
  const video = videoRef.value
  if (!video) return
  video.loop = true
  video.muted = playback.value.muted
  video.volume = Math.max(0, Math.min(1, playback.value.volume / 100))
  if (wallpaperStore.effectivePaused) {
    video.pause()
  } else {
    void video.play().catch(() => undefined)
  }
}

function handleVideoEnded(): void {
  const video = videoRef.value
  if (!video || wallpaperStore.effectivePaused) return
  video.currentTime = 0
  void video.play().catch(() => undefined)
}

function syncWebviewState(): void {
  const view = webviewRef.value
  if (!view || !webviewReady.value) return
  try {
    view.send('wallpaper:apply-properties', wallpaperStore.activeUserProperties)
    view.send('wallpaper:set-paused', wallpaperStore.effectivePaused)
  } catch {
    // ignore webview send errors while unloading
  }
}

function onWebviewDomReady(): void {
  webviewReady.value = true
  syncWebviewState()
}

watch(
  () => activeItem.value?.id,
  () => {
    webviewReady.value = false
  }
)

watch(
  [() => playback.value.muted, () => playback.value.volume, () => wallpaperStore.effectivePaused],
  () => {
    syncVideoState()
    syncWebviewState()
  },
  { immediate: true }
)

watch(
  () => wallpaperStore.activeUserProperties,
  () => syncWebviewState(),
  { deep: true }
)
</script>

<template>
  <div
    v-if="!isWorkshop && settingsStore.hasBackground"
    class="absolute inset-0 overflow-hidden pointer-events-none"
    aria-hidden="true"
  >
    <div
      class="absolute bg-cover bg-center"
      :class="needsBlurBleed ? '-inset-8' : 'inset-0'"
      :style="imageStyle"
    ></div>
  </div>

  <div
    v-else-if="isWorkshop && activeItem"
    class="absolute inset-0 overflow-hidden pointer-events-none"
    aria-hidden="true"
  >
    <div
      class="absolute"
      :class="needsBlurBleed ? '-inset-8' : 'inset-0'"
      :style="layerStyle"
    >
      <video
        v-if="activeItem.type === 'video' && activeItem.entryUrl"
        ref="videoRef"
        :key="activeItem.id"
        :src="activeItem.entryUrl"
        class="h-full w-full"
        :class="objectFitClass"
        :style="mediaCropStyle"
        autoplay
        loop
        playsinline
        :muted="playback.muted"
        @loadeddata="syncVideoState"
        @ended="handleVideoEnded"
      ></video>

      <webview
        v-else-if="activeItem.type === 'web' && activeItem.entryUrl"
        ref="webviewRef"
        :key="activeItem.id"
        :src="activeItem.entryUrl"
        :preload="wallpaperStore.webPreloadUrl || undefined"
        webpreferences="contextIsolation=yes,nodeIntegration=no,sandbox=yes"
        class="h-full w-full border-0"
        :style="mediaCropStyle"
        @dom-ready="onWebviewDomReady"
      ></webview>

      <img
        v-else-if="activeItem.previewUrl"
        :src="activeItem.previewUrl"
        :alt="activeItem.title"
        class="h-full w-full"
        :class="objectFitClass"
        :style="mediaCropStyle"
      >
    </div>
  </div>
</template>

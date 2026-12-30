<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import {
  formatBytes,
  type MeetingModelId,
  type MeetingModelMirror,
  type MeetingModelProgressEvent,
  type MeetingModelsState
} from '@shared/meeting'

const props = defineProps<{
  state: MeetingModelsState | null
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'updated', next: MeetingModelsState): void
}>()

const activeProgress = ref<MeetingModelProgressEvent | null>(null)
const actionError = ref('')
const actionHint = ref('')
let unsubscribe: (() => void) | null = null

const missingTotalBytes = computed(() => {
  if (!props.state) return 0
  return props.state.items
    .filter((item) => !item.downloaded)
    .reduce((sum, item) => sum + item.totalBytes, 0)
})

const hasMissing = computed(() => missingTotalBytes.value > 0)

onMounted(() => {
  if (window.api?.meeting) {
    unsubscribe = window.api.meeting.onModelProgress((event) => {
      activeProgress.value = event
      if (event.status === 'done') {
        actionHint.value = '模型下载完成，已就绪！'
        void refreshState()
      } else if (event.status === 'error') {
        actionError.value = event.error || '下载失败'
      } else if (event.status === 'cancelled') {
        actionHint.value = '已取消下载'
      }
    })
  }
})

onBeforeUnmount(() => {
  unsubscribe?.()
})

async function refreshState(): Promise<void> {
  if (!window.api?.meeting) return
  const next = await window.api.meeting.getModelsState()
  emit('updated', next)
}

async function switchMirror(mirror: MeetingModelMirror): Promise<void> {
  if (!window.api?.meeting) return
  actionError.value = ''
  const next = await window.api.meeting.setModelMirror(mirror)
  emit('updated', next)
}

async function downloadAll(): Promise<void> {
  if (!window.api?.meeting) return
  actionError.value = ''
  actionHint.value = ''
  try {
    const next = await window.api.meeting.downloadModels()
    emit('updated', next)
  } catch (err) {
    actionError.value = err instanceof Error ? err.message : String(err)
    await refreshState()
  }
}

async function downloadOne(id: MeetingModelId): Promise<void> {
  if (!window.api?.meeting) return
  actionError.value = ''
  actionHint.value = ''
  try {
    const next = await window.api.meeting.downloadModels([id])
    emit('updated', next)
  } catch (err) {
    actionError.value = err instanceof Error ? err.message : String(err)
    await refreshState()
  }
}

async function cancelDownload(): Promise<void> {
  await window.api?.meeting.cancelModelDownload()
}

async function importLocal(id: MeetingModelId): Promise<void> {
  if (!window.api?.meeting) return
  actionError.value = ''
  actionHint.value = ''
  const res = await window.api.meeting.importModelFile(id)
  if (res.canceled) return
  if (!res.ok) {
    actionError.value = res.message || '导入失败'
  } else {
    actionHint.value = res.message || '导入成功'
    await refreshState()
  }
}

function openDir(): void {
  void window.api?.meeting.openModelsDir()
}
</script>

<template>
  <div
    class="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm"
    @click.self="emit('close')"
  >
    <div
      class="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border shadow-2xl"
      style="background: var(--panel-strong-bg); border-color: var(--color-border-default)"
    >
      <!-- Header -->
      <div
        class="flex items-center justify-between border-b px-5 py-3.5"
        style="border-color: var(--color-border-muted)"
      >
        <div>
          <h2 class="text-sm font-semibold" style="color: var(--color-text-primary)">
            离线语音模型管理（sherpa-onnx）
          </h2>
          <p class="mt-0.5 text-[11px]" style="color: var(--color-text-tertiary)">
            模型按需下载至本地用户目录，完全离线推理，不占用安装包体积
          </p>
        </div>
        <button
          type="button"
          class="rounded-lg px-2 py-1 text-xs transition-colors hover:bg-white/[0.08]"
          style="color: var(--color-text-secondary)"
          @click="emit('close')"
        >
          关闭
        </button>
      </div>

      <!-- Mirror & Top Actions -->
      <div
        class="flex flex-wrap items-center justify-between gap-2 border-b px-5 py-3"
        style="border-color: var(--color-border-muted); background: var(--control-bg)"
      >
        <div class="flex items-center gap-1.5 text-xs">
          <span style="color: var(--color-text-secondary)">下载源：</span>
          <button
            type="button"
            class="h-6 rounded-md border px-2 text-[11px] transition-colors"
            :style="{
              borderColor:
                state?.mirror === 'hf-mirror' ? 'var(--color-accent)' : 'var(--color-border-default)',
              background:
                state?.mirror === 'hf-mirror' ? 'var(--color-accent-muted)' : 'transparent',
              color:
                state?.mirror === 'hf-mirror' ? 'var(--color-text-primary)' : 'var(--color-text-secondary)'
            }"
            @click="switchMirror('hf-mirror')"
          >
            hf-mirror 国内镜像
          </button>
          <button
            type="button"
            class="h-6 rounded-md border px-2 text-[11px] transition-colors"
            :style="{
              borderColor:
                state?.mirror === 'huggingface' ? 'var(--color-accent)' : 'var(--color-border-default)',
              background:
                state?.mirror === 'huggingface' ? 'var(--color-accent-muted)' : 'transparent',
              color:
                state?.mirror === 'huggingface' ? 'var(--color-text-primary)' : 'var(--color-text-secondary)'
            }"
            @click="switchMirror('huggingface')"
          >
            Hugging Face 官方
          </button>
        </div>

        <div class="flex items-center gap-2">
          <button
            type="button"
            class="h-7 rounded-lg border px-2.5 text-[11px] transition-colors hover:bg-white/[0.06]"
            style="border-color: var(--color-border-default); color: var(--color-text-secondary)"
            @click="openDir"
          >
            打开目录
          </button>
          <button
            v-if="state?.downloading"
            type="button"
            class="h-7 rounded-lg border px-3 text-[11px] font-medium"
            style="border-color: var(--color-error); color: var(--color-error)"
            @click="cancelDownload"
          >
            取消下载
          </button>
          <button
            v-else-if="hasMissing"
            type="button"
            class="h-7 rounded-lg px-3 text-[11px] font-medium text-white transition-opacity hover:opacity-90"
            style="background: var(--color-accent)"
            @click="downloadAll"
          >
            下载全部 ({{ formatBytes(missingTotalBytes) }})
          </button>
        </div>
      </div>

      <!-- Progress bar -->
      <div
        v-if="activeProgress && activeProgress.status === 'downloading'"
        class="border-b px-5 py-2.5"
        style="border-color: var(--color-border-muted); background: rgba(99, 102, 241, 0.08)"
      >
        <div class="mb-1 flex items-center justify-between text-[11px]">
          <span class="truncate" style="color: var(--color-text-primary)">
            正在下载 {{ activeProgress.fileName }}
          </span>
          <span class="shrink-0 font-mono" style="color: var(--color-accent-hover)">
            {{ formatBytes(activeProgress.receivedBytes) }} / {{ formatBytes(activeProgress.totalBytes) }}
            ({{ activeProgress.overallPercent }}%)
          </span>
        </div>
        <div class="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
          <div
            class="h-full rounded-full transition-all duration-150"
            style="background: var(--color-accent)"
            :style="{ width: `${activeProgress.overallPercent}%` }"
          />
        </div>
      </div>

      <!-- Alerts -->
      <div v-if="actionError" class="px-5 pt-3 text-xs" style="color: var(--color-error)">
        {{ actionError }}
      </div>
      <div v-else-if="actionHint" class="px-5 pt-3 text-xs" style="color: var(--color-success)">
        {{ actionHint }}
      </div>

      <!-- Model List -->
      <div class="flex-1 space-y-2.5 overflow-y-auto px-5 py-4">
        <div
          v-for="item in state?.items ?? []"
          :key="item.id"
          class="flex items-start justify-between gap-4 rounded-xl border p-3.5"
          style="border-color: var(--color-border-default); background: var(--color-bg-elevated)"
        >
          <div class="min-w-0 flex-1">
            <div class="flex flex-wrap items-center gap-2">
              <span class="text-xs font-semibold" style="color: var(--color-text-primary)">
                {{ item.name }}
              </span>
              <span
                class="rounded px-1.5 py-0.5 text-[10px]"
                :style="{
                  background:
                    item.requiredFor === 'asr'
                      ? 'rgba(99, 102, 241, 0.16)'
                      : 'rgba(16, 185, 129, 0.14)',
                  color: item.requiredFor === 'asr' ? '#a5b4fc' : '#6ee7b7'
                }"
              >
                {{ item.requiredFor === 'asr' ? '转写必需' : '多人分离' }}
              </span>
              <span
                class="rounded px-1.5 py-0.5 text-[10px]"
                :style="{
                  background: item.downloaded ? 'rgba(16, 185, 129, 0.16)' : 'rgba(255, 255, 255, 0.06)',
                  color: item.downloaded ? '#34d399' : 'var(--color-text-tertiary)'
                }"
              >
                {{ item.downloaded ? '已就绪' : formatBytes(item.totalBytes) }}
              </span>
            </div>
            <p class="mt-1 text-[11px] leading-relaxed" style="color: var(--color-text-secondary)">
              {{ item.description }}
            </p>
            <p class="mt-1 font-mono text-[10px]" style="color: var(--color-text-tertiary)">
              {{ item.files.join(' · ') }}
            </p>
          </div>

          <div class="flex shrink-0 flex-col items-end gap-1.5">
            <button
              v-if="!item.downloaded && !state?.downloading"
              type="button"
              class="h-6 rounded-md px-2.5 text-[11px] font-medium text-white"
              style="background: var(--color-accent)"
              @click="downloadOne(item.id)"
            >
              下载
            </button>
            <button
              type="button"
              class="h-6 rounded-md border px-2 text-[10px] transition-colors hover:bg-white/[0.06]"
              style="border-color: var(--color-border-default); color: var(--color-text-secondary)"
              @click="importLocal(item.id)"
            >
              手动导入
            </button>
          </div>
        </div>
      </div>

      <!-- Footer -->
      <div
        class="flex items-center justify-between border-t px-5 py-2.5 text-[11px]"
        style="border-color: var(--color-border-muted); color: var(--color-text-tertiary)"
      >
        <span class="truncate pr-4 font-mono">{{ state?.dir }}</span>
        <span class="shrink-0">协议：Apache-2.0</span>
      </div>
    </div>
  </div>
</template>

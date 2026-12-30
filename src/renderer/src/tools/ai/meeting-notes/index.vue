<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import {
  buildMeetingAiMessages,
  buildMeetingMarkdown,
  defaultSpeakerName,
  formatMeetingSourceLabel,
  formatMeetingTime,
  type MeetingAudioSource,
  type MeetingJobProgressEvent,
  type MeetingLiveCaptionEvent,
  type MeetingModelsState,
  type MeetingRecord
} from '@shared/meeting'
import { useAi } from '../../../utils/useAi'
import { decodeAudioFileToPcm16, LiveMeetingCapture } from './audioCapture'
import ModelSetupModal from './ModelSetupModal.vue'

const ai = useAi()

const modelsState = ref<MeetingModelsState | null>(null)
const showModelModal = ref(false)

const meetings = ref<MeetingRecord[]>([])
const selectedId = ref<string | null>(null)
const searchQuery = ref('')
const activeTab = ref<'transcript' | 'summary'>('transcript')

// Recording state
const recordSource = ref<MeetingAudioSource>('both')
const isRecording = ref(false)
const recordingMeetingId = ref<string | null>(null)
const recordingElapsed = ref(0)
const audioLevel = ref(0)
const recordingWarning = ref('')
const liveCaptions = ref<MeetingLiveCaptionEvent[]>([])
const liveScrollRef = ref<HTMLElement | null>(null)
let recordTimer: ReturnType<typeof setInterval> | null = null
let capture: LiveMeetingCapture | null = null

// Import state
const fileInputRef = ref<HTMLInputElement | null>(null)
const isDragging = ref(false)
const importingText = ref('')
const globalError = ref('')
const feedbackMsg = ref('')
let feedbackTimer: ReturnType<typeof setTimeout> | null = null

// Processing progress
const jobProgressMap = ref<Record<string, MeetingJobProgressEvent>>({})

// Reprocess modal/inline options
const enableDiarization = ref(true)
const numSpeakersInput = ref(0) // 0 = auto

// Speaker editing
const editingSpeakerId = ref<string | null>(null)
const editingSpeakerName = ref('')

// Title editing
const editingTitle = ref(false)
const titleDraft = ref('')

// Segment editing
const editingSegmentId = ref<string | null>(null)
const segmentTextDraft = ref('')

// Audio playback
const audioRef = ref<HTMLAudioElement | null>(null)
const isPlaying = ref(false)
const currentTime = ref(0)
const audioDuration = ref(0)
const playbackRate = ref(1)

// AI summary
const summaryDraft = ref('')
const summaryError = ref('')

const unsubscribers: Array<() => void> = []

const selectedMeeting = computed<MeetingRecord | null>(() => {
  if (!selectedId.value) return null
  return meetings.value.find((m) => m.id === selectedId.value) ?? null
})

const selectedJobProgress = computed<MeetingJobProgressEvent | null>(() => {
  if (!selectedId.value) return null
  return jobProgressMap.value[selectedId.value] ?? null
})

const filteredMeetings = computed<MeetingRecord[]>(() => {
  const q = searchQuery.value.trim().toLowerCase()
  if (!q) return meetings.value
  return meetings.value.filter((m) => {
    if (m.title.toLowerCase().includes(q)) return true
    if (m.summary?.toLowerCase().includes(q)) return true
    if (Object.values(m.speakers).some((s) => s.name.toLowerCase().includes(q))) return true
    if (m.segments.some((seg) => seg.text.toLowerCase().includes(q))) return true
    return false
  })
})

const speakerList = computed(() => {
  const m = selectedMeeting.value
  if (!m) return []
  const counts = new Map<string, number>()
  for (const seg of m.segments) {
    counts.set(seg.speakerId, (counts.get(seg.speakerId) ?? 0) + 1)
  }
  return Object.values(m.speakers)
    .map((speaker) => ({
      ...speaker,
      count: counts.get(speaker.id) ?? 0
    }))
    .sort((a, b) => Number(a.id) - Number(b.id))
})

const activeSegmentId = computed<string | null>(() => {
  const m = selectedMeeting.value
  if (!m || currentTime.value <= 0) return null
  const found = m.segments.find((s) => currentTime.value >= s.start && currentTime.value <= s.end + 0.25)
  return found?.id ?? null
})

const audioSrc = computed(() => {
  const m = selectedMeeting.value
  if (!m || !m.hasAudio || m.status === 'recording') return ''
  return `moyu-meeting://audio/${encodeURIComponent(m.id)}`
})

watch(
  () => selectedMeeting.value?.id,
  () => {
    isPlaying.value = false
    currentTime.value = 0
    audioDuration.value = selectedMeeting.value?.durationSec ?? 0
    editingTitle.value = false
    editingSpeakerId.value = null
    editingSegmentId.value = null
    summaryError.value = ''
    summaryDraft.value = selectedMeeting.value?.summary ?? ''
  }
)

watch(
  () => selectedMeeting.value?.summary,
  (val) => {
    if (!ai.loading.value) {
      summaryDraft.value = val ?? ''
    }
  }
)

function showToast(msg: string): void {
  feedbackMsg.value = msg
  if (feedbackTimer) clearTimeout(feedbackTimer)
  feedbackTimer = setTimeout(() => {
    feedbackMsg.value = ''
  }, 2400)
}

async function init(): Promise<void> {
  if (!window.api?.meeting) return
  const [mState, list] = await Promise.all([
    window.api.meeting.getModelsState(),
    window.api.meeting.list()
  ])
  modelsState.value = mState
  meetings.value = list
  if (!selectedId.value && list.length > 0) {
    selectedId.value = list[0].id
  }

  unsubscribers.push(
    window.api.meeting.onMeetingsChanged((records) => {
      meetings.value = records
      if (selectedId.value && !records.some((r) => r.id === selectedId.value)) {
        selectedId.value = records[0]?.id ?? null
      }
    }),
    window.api.meeting.onLiveCaption((event) => {
      if (event.meetingId !== recordingMeetingId.value) return
      const idx = liveCaptions.value.findIndex((c) => c.id === event.id)
      if (idx >= 0) {
        liveCaptions.value[idx] = event
      } else {
        liveCaptions.value.push(event)
      }
      void nextTick(() => {
        if (liveScrollRef.value) {
          liveScrollRef.value.scrollTop = liveScrollRef.value.scrollHeight
        }
      })
    }),
    window.api.meeting.onJobProgress((event) => {
      if (event.stage === 'done') {
        const next = { ...jobProgressMap.value }
        delete next[event.meetingId]
        jobProgressMap.value = next
      } else {
        jobProgressMap.value = {
          ...jobProgressMap.value,
          [event.meetingId]: event
        }
      }
    })
  )
}

onMounted(() => {
  void init()
})

onBeforeUnmount(() => {
  unsubscribers.forEach((fn) => fn())
  if (recordTimer) clearInterval(recordTimer)
  if (feedbackTimer) clearTimeout(feedbackTimer)
  if (capture) {
    void capture.stop()
    capture = null
  }
})

// ---- Live Recording ----
async function startRecording(): Promise<void> {
  if (!window.api?.meeting || isRecording.value) return
  globalError.value = ''
  recordingWarning.value = ''

  if (!modelsState.value?.readyForAsr) {
    showModelModal.value = true
    return
  }

  try {
    const record = await window.api.meeting.startRecording({
      source: recordSource.value
    })
    recordingMeetingId.value = record.id
    selectedId.value = record.id
    liveCaptions.value = []
    recordingElapsed.value = 0
    isRecording.value = true

    const liveCapture = new LiveMeetingCapture()
    capture = liveCapture
    await liveCapture.start(recordSource.value, {
      onChunk: (pcm16) => {
        if (recordingMeetingId.value) {
          void window.api!.meeting.pushRecordingChunk(recordingMeetingId.value, pcm16)
        }
      },
      onLevel: (level) => {
        audioLevel.value = level
      },
      onWarning: (msg) => {
        recordingWarning.value = msg
      }
    })

    recordTimer = setInterval(() => {
      recordingElapsed.value += 1
    }, 1000)
  } catch (err) {
    globalError.value = err instanceof Error ? err.message : String(err)
    const id = recordingMeetingId.value
    await cleanupCapture()
    if (id) {
      await window.api.meeting.cancelRecording(id).catch(() => undefined)
    }
    recordingMeetingId.value = null
    isRecording.value = false
  }
}

async function cleanupCapture(): Promise<void> {
  if (recordTimer) {
    clearInterval(recordTimer)
    recordTimer = null
  }
  audioLevel.value = 0
  if (capture) {
    await capture.stop()
    capture = null
  }
}

async function stopRecording(): Promise<void> {
  const id = recordingMeetingId.value
  if (!id || !window.api?.meeting) return
  await cleanupCapture()
  isRecording.value = false
  recordingMeetingId.value = null
  try {
    await window.api.meeting.stopRecording(id, {
      enableDiarization: enableDiarization.value,
      numSpeakers: numSpeakersInput.value
    })
    showToast('录音已结束，正在后台进行声纹分离与高精度转写')
  } catch (err) {
    globalError.value = err instanceof Error ? err.message : String(err)
  }
}

async function cancelRecording(): Promise<void> {
  const id = recordingMeetingId.value
  await cleanupCapture()
  isRecording.value = false
  recordingMeetingId.value = null
  liveCaptions.value = []
  if (id && window.api?.meeting) {
    await window.api.meeting.cancelRecording(id)
  }
}

// ---- Local Audio Import ----
function triggerImport(): void {
  if (!modelsState.value?.readyForAsr) {
    showModelModal.value = true
    return
  }
  fileInputRef.value?.click()
}

async function handleFileSelect(event: Event): Promise<void> {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (file) await importAudioFile(file)
}

async function handleDrop(event: DragEvent): Promise<void> {
  isDragging.value = false
  const file = event.dataTransfer?.files?.[0]
  if (!file) return
  if (!modelsState.value?.readyForAsr) {
    showModelModal.value = true
    return
  }
  await importAudioFile(file)
}

async function importAudioFile(file: File): Promise<void> {
  if (!window.api?.meeting) return
  globalError.value = ''
  importingText.value = `正在解码「${file.name}」...`
  try {
    const { pcm16, durationSec } = await decodeAudioFileToPcm16(file)
    const title = file.name.replace(/\.[^.]+$/, '') || '导入会议'
    const record = await window.api.meeting.beginImportAudio({ title, durationSec })
    selectedId.value = record.id

    // Stream in 1MB chunks to avoid IPC payload limits
    const rawBytes = new Uint8Array(pcm16.buffer, pcm16.byteOffset, pcm16.byteLength)
    const chunkSize = 1024 * 1024
    for (let offset = 0; offset < rawBytes.length; offset += chunkSize) {
      const slice = rawBytes.slice(offset, Math.min(rawBytes.length, offset + chunkSize))
      const pct = Math.round(((offset + slice.length) / Math.max(1, rawBytes.length)) * 100)
      importingText.value = `正在导入音频 ${pct}%...`
      await window.api.meeting.appendImportChunk(record.id, slice.buffer)
    }

    await window.api.meeting.finishImportAudio(record.id, {
      enableDiarization: enableDiarization.value,
      numSpeakers: numSpeakersInput.value
    })
    showToast('音频导入完成，正在后台进行声纹分离与转写')
  } catch (err) {
    globalError.value = `导入失败：${err instanceof Error ? err.message : String(err)}`
  } finally {
    importingText.value = ''
  }
}

// ---- Reprocess ----
async function reprocessSelected(): Promise<void> {
  const m = selectedMeeting.value
  if (!m || !window.api?.meeting) return
  globalError.value = ''
  try {
    await window.api.meeting.reprocessMeeting(m.id, {
      enableDiarization: enableDiarization.value,
      numSpeakers: numSpeakersInput.value
    })
    showToast('已开始重新识别与说话人分离')
  } catch (err) {
    globalError.value = err instanceof Error ? err.message : String(err)
  }
}

// ---- Title, Speaker & Segment Editing ----
function beginEditTitle(): void {
  if (!selectedMeeting.value) return
  titleDraft.value = selectedMeeting.value.title
  editingTitle.value = true
}

async function commitTitle(): Promise<void> {
  if (!editingTitle.value || !selectedMeeting.value || !window.api?.meeting) return
  editingTitle.value = false
  const next = titleDraft.value.trim()
  if (next && next !== selectedMeeting.value.title) {
    await window.api.meeting.update({ id: selectedMeeting.value.id, title: next })
  }
}

function beginRenameSpeaker(speakerId: string, currentName: string): void {
  editingSpeakerId.value = speakerId
  editingSpeakerName.value = currentName
}

async function commitRenameSpeaker(): Promise<void> {
  const spId = editingSpeakerId.value
  if (!spId || !selectedMeeting.value || !window.api?.meeting) return
  editingSpeakerId.value = null
  const name = editingSpeakerName.value.trim()
  if (!name) return
  await window.api.meeting.renameSpeaker(selectedMeeting.value.id, spId, name)
}

function beginEditSegment(segId: string, text: string): void {
  editingSegmentId.value = segId
  segmentTextDraft.value = text
}

async function commitSegmentText(segId: string): Promise<void> {
  if (editingSegmentId.value !== segId || !selectedMeeting.value || !window.api?.meeting) return
  editingSegmentId.value = null
  const text = segmentTextDraft.value.trim()
  if (!text) return
  await window.api.meeting.updateSegment(selectedMeeting.value.id, segId, { text })
}

async function changeSegmentSpeaker(segId: string, speakerId: string): Promise<void> {
  if (!selectedMeeting.value || !window.api?.meeting) return
  await window.api.meeting.updateSegment(selectedMeeting.value.id, segId, { speakerId })
}

async function deleteMeeting(id: string): Promise<void> {
  if (!window.api?.meeting) return
  await window.api.meeting.delete(id)
  if (selectedId.value === id) {
    selectedId.value = meetings.value.find((m) => m.id !== id)?.id ?? null
  }
}

// ---- Playback ----
function togglePlay(): void {
  const el = audioRef.value
  if (!el) return
  if (el.paused) {
    void el.play()
  } else {
    el.pause()
  }
}

function seekTo(seconds: number): void {
  const el = audioRef.value
  if (!el) return
  el.currentTime = Math.max(0, Math.min(seconds, audioDuration.value || seconds))
  currentTime.value = el.currentTime
  if (el.paused) {
    void el.play()
  }
}

function onSeekInput(event: Event): void {
  const value = Number((event.target as HTMLInputElement).value)
  if (audioRef.value) {
    audioRef.value.currentTime = value
  }
  currentTime.value = value
}

function cycleSpeed(): void {
  const speeds = [1, 1.25, 1.5, 2]
  const next = speeds[(speeds.indexOf(playbackRate.value) + 1) % speeds.length]
  playbackRate.value = next
  if (audioRef.value) {
    audioRef.value.playbackRate = next
  }
}

// ---- Export & Copy ----
async function copyMarkdown(): Promise<void> {
  const m = selectedMeeting.value
  if (!m) return
  const md = buildMeetingMarkdown(m)
  await navigator.clipboard.writeText(md)
  showToast('已复制 Markdown 到剪贴板')
}

async function exportMarkdown(): Promise<void> {
  const m = selectedMeeting.value
  if (!m || !window.api?.meeting) return
  const md = buildMeetingMarkdown(m)
  const res = await window.api.meeting.exportMarkdown(md, `${m.title}.md`)
  if (res.ok) {
    showToast('已导出 Markdown 文件')
  }
}

// ---- Optional AI Summary ----
async function generateSummary(): Promise<void> {
  const m = selectedMeeting.value
  if (!m || m.segments.length === 0) return
  summaryError.value = ''
  summaryDraft.value = ''
  activeTab.value = 'summary'
  try {
    await ai.askStream(buildMeetingAiMessages(m), (delta) => {
      summaryDraft.value += delta
    })
    await window.api?.meeting.update({ id: m.id, summary: summaryDraft.value.trim() })
    showToast('AI 会议纪要已生成并保存')
  } catch (err) {
    summaryError.value = err instanceof Error ? err.message : String(err)
  }
}

async function saveSummary(): Promise<void> {
  const m = selectedMeeting.value
  if (!m || !window.api?.meeting) return
  await window.api.meeting.update({ id: m.id, summary: summaryDraft.value })
  showToast('纪要已保存')
}

function formatDateShort(ts: number): string {
  const d = new Date(ts)
  return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

function speakerMeta(meeting: MeetingRecord, speakerId: string) {
  return (
    meeting.speakers[speakerId] ?? {
      id: speakerId,
      name: defaultSpeakerName(speakerId),
      color: '#818cf8'
    }
  )
}
</script>

<template>
  <div
    class="meeting-page flex h-full w-full overflow-hidden"
    style="color: var(--color-text-primary)"
    @dragover.prevent="isDragging = true"
    @dragleave.self="isDragging = false"
    @drop.prevent="handleDrop"
  >
    <input
      ref="fileInputRef"
      type="file"
      accept="audio/*,.wav,.mp3,.m4a,.ogg,.webm,.flac"
      class="hidden"
      @change="handleFileSelect"
    />

    <!-- Drop Overlay -->
    <div
      v-if="isDragging"
      class="pointer-events-none fixed inset-0 z-40 flex items-center justify-center border-2 border-dashed bg-indigo-950/60 backdrop-blur-sm"
      style="border-color: var(--color-accent)"
    >
      <div class="rounded-2xl border px-8 py-5 text-center" style="background: var(--panel-strong-bg); border-color: var(--color-accent)">
        <p class="text-base font-semibold">松开即可导入音频并生成会议纪要</p>
        <p class="mt-1 text-xs" style="color: var(--color-text-secondary)">
          支持 WAV / MP3 / M4A / OGG / WebM / FLAC
        </p>
      </div>
    </div>

    <!-- Left Sidebar -->
    <aside
      class="flex w-72 shrink-0 flex-col border-r"
      style="background: var(--panel-bg); border-color: var(--color-border-muted)"
    >
      <!-- Model status button -->
      <div class="border-b p-3" style="border-color: var(--color-border-muted)">
        <button
          type="button"
          class="flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left text-xs transition-colors hover:border-indigo-500/50"
          :style="{
            borderColor: modelsState?.readyForAsr
              ? 'var(--color-border-default)'
              : 'rgba(245, 158, 11, 0.5)',
            background: modelsState?.readyForAsr
              ? 'var(--control-bg)'
              : 'rgba(245, 158, 11, 0.08)'
          }"
          @click="showModelModal = true"
        >
          <div class="min-w-0">
            <div class="font-medium" style="color: var(--color-text-primary)">
              {{
                modelsState?.readyForDiarization
                  ? '离线模型已就绪'
                  : modelsState?.readyForAsr
                    ? '基础转写已就绪'
                    : '需先下载语音模型'
              }}
            </div>
            <div class="truncate text-[10px]" style="color: var(--color-text-tertiary)">
              {{
                modelsState?.readyForDiarization
                  ? 'SenseVoice + 多人声纹分离'
                  : modelsState?.readyForAsr
                    ? '点击补充多人声纹分离模型'
                    : 'SenseVoice + Pyannote (~263 MB)'
              }}
            </div>
          </div>
          <span
            class="h-2 w-2 shrink-0 rounded-full"
            :style="{
              background: modelsState?.readyForDiarization
                ? '#10b981'
                : modelsState?.readyForAsr
                  ? '#f59e0b'
                  : '#ef4444'
            }"
          />
        </button>
      </div>

      <!-- Actions: Start Recording / Import -->
      <div class="space-y-2 border-b p-3" style="border-color: var(--color-border-muted)">
        <select
          v-model="recordSource"
          :disabled="isRecording"
          class="h-7 w-full rounded-lg border px-2 text-xs outline-none"
          style="background: var(--control-bg); border-color: var(--color-border-default); color: var(--color-text-primary)"
        >
          <option value="both">麦克风 + 系统声音（线上会议）</option>
          <option value="mic">仅麦克风（线下会议）</option>
          <option value="system">仅系统声音（录播/视频）</option>
        </select>

        <div class="grid grid-cols-2 gap-2">
          <button
            v-if="!isRecording"
            type="button"
            class="flex h-8 items-center justify-center gap-1 rounded-lg text-xs font-medium text-white transition-opacity hover:opacity-90"
            style="background: var(--color-accent)"
            @click="startRecording"
          >
            <span>●</span>
            <span>开始录会</span>
          </button>
          <button
            v-else
            type="button"
            class="flex h-8 items-center justify-center gap-1 rounded-lg text-xs font-medium text-white"
            style="background: var(--color-error)"
            @click="stopRecording"
          >
            <span>■</span>
            <span>结束录会</span>
          </button>

          <button
            type="button"
            :disabled="isRecording || Boolean(importingText)"
            class="flex h-8 items-center justify-center rounded-lg border text-xs font-medium transition-colors hover:bg-white/[0.06] disabled:opacity-50"
            style="border-color: var(--color-border-default); color: var(--color-text-primary)"
            @click="triggerImport"
          >
            导入音频
          </button>
        </div>

        <p v-if="importingText" class="text-[11px]" style="color: var(--color-accent-hover)">
          {{ importingText }}
        </p>
      </div>

      <!-- Search -->
      <div class="p-3 pb-2">
        <input
          v-model="searchQuery"
          type="text"
          placeholder="搜索标题、说话人、逐字稿..."
          class="h-8 w-full rounded-lg border px-2.5 text-xs outline-none transition-colors focus:border-indigo-500"
          style="background: var(--control-bg); border-color: var(--color-border-default); color: var(--color-text-primary)"
        />
      </div>

      <!-- History List -->
      <div class="flex-1 space-y-1 overflow-y-auto px-2 pb-3">
        <div
          v-if="filteredMeetings.length === 0"
          class="px-3 py-8 text-center text-xs"
          style="color: var(--color-text-tertiary)"
        >
          {{ searchQuery ? '未找到匹配的会议记录' : '暂无会议记录，点击上方开始录会或导入音频' }}
        </div>

        <div
          v-for="item in filteredMeetings"
          :key="item.id"
          class="group relative cursor-pointer rounded-xl border p-2.5 transition-colors"
          :style="{
            background:
              selectedId === item.id ? 'var(--color-accent-muted)' : 'transparent',
            borderColor:
              selectedId === item.id ? 'rgba(99, 102, 241, 0.45)' : 'transparent'
          }"
          @click="selectedId = item.id"
        >
          <div class="flex items-start justify-between gap-2">
            <span class="truncate text-xs font-medium" style="color: var(--color-text-primary)">
              {{ item.title }}
            </span>
            <button
              v-if="item.id !== recordingMeetingId"
              type="button"
              class="hidden rounded px-1 text-[10px] transition-colors hover:bg-rose-500/20 hover:text-rose-400 group-hover:block"
              style="color: var(--color-text-tertiary)"
              title="删除记录"
              @click.stop="deleteMeeting(item.id)"
            >
              删
            </button>
          </div>
          <div class="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px]" style="color: var(--color-text-tertiary)">
            <span>{{ formatDateShort(item.createdAt) }}</span>
            <span v-if="item.durationSec > 0">{{ formatMeetingTime(item.durationSec) }}</span>
            <span v-if="Object.keys(item.speakers).length > 0">
              {{ Object.keys(item.speakers).length }} 位说话人
            </span>
            <span
              v-if="item.status === 'recording'"
              class="font-medium"
              style="color: var(--color-error)"
            >
              录音中
            </span>
            <span
              v-else-if="item.status === 'processing'"
              class="font-medium"
              style="color: var(--color-warning)"
            >
              识别中
            </span>
            <span
              v-else-if="item.status === 'error'"
              class="font-medium"
              style="color: var(--color-error)"
            >
              失败
            </span>
          </div>
        </div>
      </div>
    </aside>

    <!-- Main Panel -->
    <main class="relative flex min-w-0 flex-1 flex-col overflow-hidden" style="background: var(--workarea-bg)">
      <!-- Global Feedback / Error Bar -->
      <div
        v-if="globalError || feedbackMsg"
        class="flex items-center justify-between border-b px-5 py-2 text-xs"
        :style="{
          borderColor: 'var(--color-border-muted)',
          background: globalError ? 'rgba(239, 68, 68, 0.12)' : 'rgba(16, 185, 129, 0.12)',
          color: globalError ? '#fca5a5' : '#6ee7b7'
        }"
      >
        <span>{{ globalError || feedbackMsg }}</span>
        <button
          type="button"
          class="text-[11px] opacity-75 hover:opacity-100"
          @click="globalError = ''; feedbackMsg = ''"
        >
          关闭
        </button>
      </div>

      <!-- Empty State -->
      <div
        v-if="!selectedMeeting"
        class="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center"
      >
        <div class="text-4xl">🎙️</div>
        <h1 class="text-base font-semibold">离线会议纪要</h1>
        <p class="max-w-md text-xs leading-relaxed" style="color: var(--color-text-secondary)">
          全程本地离线运行（SenseVoice + Pyannote + 3D-Speaker CAM++），支持麦克风与系统声音同时录制、实时字幕预览、多人声纹自动区分、自定义说话人姓名、点击时间戳回放与 Markdown 导出。
        </p>
        <div class="mt-2 flex items-center gap-2.5">
          <button
            type="button"
            class="h-8 rounded-lg px-4 text-xs font-medium text-white"
            style="background: var(--color-accent)"
            @click="startRecording"
          >
            开始录会
          </button>
          <button
            type="button"
            class="h-8 rounded-lg border px-4 text-xs font-medium hover:bg-white/[0.06]"
            style="border-color: var(--color-border-default)"
            @click="triggerImport"
          >
            导入音频文件
          </button>
        </div>
      </div>

      <!-- Live Recording View -->
      <template v-else-if="selectedMeeting.status === 'recording' && isRecording">
        <div
          class="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-3.5"
          style="border-color: var(--color-border-muted); background: var(--panel-bg)"
        >
          <div class="flex items-center gap-3">
            <span class="h-2.5 w-2.5 animate-pulse rounded-full bg-red-500" />
            <div>
              <div class="text-sm font-semibold">
                正在录音 · {{ formatMeetingTime(recordingElapsed) }}
              </div>
              <div class="text-[11px]" style="color: var(--color-text-tertiary)">
                {{ formatMeetingSourceLabel(recordSource) }} · 实时字幕仅供参考，停止后将自动执行多人声纹分离与高精度转写
              </div>
            </div>
          </div>

          <div class="flex items-center gap-3">
            <!-- Audio level meter -->
            <div class="h-2 w-24 overflow-hidden rounded-full bg-white/10" title="实时音量">
              <div
                class="h-full rounded-full transition-all duration-75"
                style="background: #10b981"
                :style="{ width: `${Math.round(audioLevel * 100)}%` }"
              />
            </div>
            <button
              type="button"
              class="h-8 rounded-lg border px-3 text-xs hover:bg-white/[0.06]"
              style="border-color: var(--color-border-default); color: var(--color-text-secondary)"
              @click="cancelRecording"
            >
              取消
            </button>
            <button
              type="button"
              class="h-8 rounded-lg px-4 text-xs font-medium text-white"
              style="background: var(--color-error)"
              @click="stopRecording"
            >
              结束录音并生成纪要
            </button>
          </div>
        </div>

        <div
          v-if="recordingWarning"
          class="border-b px-5 py-2 text-xs"
          style="border-color: var(--color-border-muted); background: rgba(245, 158, 11, 0.1); color: #fcd34d"
        >
          {{ recordingWarning }}
        </div>

        <div ref="liveScrollRef" class="flex-1 space-y-2.5 overflow-y-auto p-6">
          <div
            v-if="liveCaptions.length === 0"
            class="py-16 text-center text-xs"
            style="color: var(--color-text-tertiary)"
          >
            正在聆听语音，开始说话后将在此实时预览字幕...
          </div>
          <div
            v-for="cap in liveCaptions"
            :key="cap.id"
            class="rounded-xl border px-4 py-3"
            :style="{
              borderColor: cap.isFinal ? 'var(--color-border-default)' : 'rgba(99, 102, 241, 0.4)',
              background: cap.isFinal ? 'var(--panel-bg)' : 'rgba(99, 102, 241, 0.08)'
            }"
          >
            <div class="mb-1 flex items-center gap-2 text-[10px] font-mono" style="color: var(--color-text-tertiary)">
              <span>{{ formatMeetingTime(cap.start) }}</span>
              <span v-if="!cap.isFinal" style="color: var(--color-accent-hover)">实时识别中...</span>
            </div>
            <p
              class="select-text text-sm leading-relaxed"
              :class="{ italic: !cap.isFinal }"
              style="color: var(--color-text-primary)"
            >
              {{ cap.text }}
            </p>
          </div>
        </div>
      </template>

      <!-- Processing View -->
      <template v-else-if="selectedMeeting.status === 'processing'">
        <div class="flex flex-1 flex-col items-center justify-center gap-4 p-8">
          <div class="h-10 w-10 animate-spin rounded-full border-2 border-indigo-500/30 border-t-indigo-400" />
          <div class="text-center">
            <h2 class="text-sm font-semibold">{{ selectedMeeting.title }}</h2>
            <p class="mt-1 text-xs" style="color: var(--color-text-secondary)">
              {{ selectedJobProgress?.message || '正在后台排队处理音频，请稍候...' }}
            </p>
          </div>
          <div class="w-full max-w-sm">
            <div class="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
              <div
                class="h-full rounded-full transition-all duration-300"
                style="background: var(--color-accent)"
                :style="{ width: `${selectedJobProgress?.percent ?? 10}%` }"
              />
            </div>
            <div class="mt-1.5 text-right font-mono text-[10px]" style="color: var(--color-text-tertiary)">
              {{ selectedJobProgress?.percent ?? 0 }}%
            </div>
          </div>
        </div>
      </template>

      <!-- Ready / Error Meeting Detail View -->
      <template v-else>
        <!-- Header -->
        <div
          class="space-y-3 border-b px-5 py-3.5"
          style="border-color: var(--color-border-muted); background: var(--panel-bg)"
        >
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="min-w-0 flex-1">
              <input
                v-if="editingTitle"
                v-model="titleDraft"
                class="w-full max-w-md rounded-md border px-2 py-0.5 text-sm font-semibold outline-none"
                style="background: var(--control-bg); border-color: var(--color-accent); color: var(--color-text-primary)"
                autofocus
                @blur="commitTitle"
                @keydown.enter="commitTitle"
              />
              <h2
                v-else
                class="cursor-pointer truncate text-sm font-semibold hover:text-indigo-300"
                title="点击重命名会议"
                @click="beginEditTitle"
              >
                {{ selectedMeeting.title }}
              </h2>
              <div class="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px]" style="color: var(--color-text-tertiary)">
                <span>{{ new Date(selectedMeeting.createdAt).toLocaleString('zh-CN', { hour12: false }) }}</span>
                <span>时长 {{ formatMeetingTime(selectedMeeting.durationSec) }}</span>
                <span>{{ formatMeetingSourceLabel(selectedMeeting.source) }}</span>
                <span>共 {{ selectedMeeting.segments.length }} 段</span>
              </div>
            </div>

            <div class="flex flex-wrap items-center gap-1.5">
              <label class="flex items-center gap-1 text-[11px]" style="color: var(--color-text-secondary)" title="已知人数可提升声纹聚类准确率，0 为自动检测">
                <span>人数</span>
                <input
                  v-model.number="numSpeakersInput"
                  type="number"
                  min="0"
                  max="12"
                  class="h-7 w-12 rounded-md border px-1.5 text-center text-[11px] outline-none"
                  style="background: var(--control-bg); border-color: var(--color-border-default); color: var(--color-text-primary)"
                />
              </label>
              <button
                v-if="selectedMeeting.hasAudio"
                type="button"
                class="h-7 rounded-lg border px-2.5 text-[11px] transition-colors hover:bg-white/[0.06]"
                style="border-color: var(--color-border-default); color: var(--color-text-primary)"
                @click="reprocessSelected"
              >
                重新识别
              </button>
              <button
                type="button"
                class="h-7 rounded-lg border px-2.5 text-[11px] transition-colors hover:bg-white/[0.06]"
                style="border-color: var(--color-border-default); color: var(--color-text-primary)"
                @click="copyMarkdown"
              >
                复制 MD
              </button>
              <button
                type="button"
                class="h-7 rounded-lg px-2.5 text-[11px] font-medium text-white"
                style="background: var(--color-accent)"
                @click="exportMarkdown"
              >
                导出 MD
              </button>
            </div>
          </div>

          <div
            v-if="selectedMeeting.status === 'error' && selectedMeeting.error"
            class="rounded-lg border px-3 py-2 text-xs"
            style="border-color: rgba(239, 68, 68, 0.4); background: rgba(239, 68, 68, 0.1); color: #fca5a5"
          >
            {{ selectedMeeting.error }}
          </div>

          <!-- Speaker Bar -->
          <div v-if="speakerList.length > 0" class="flex flex-wrap items-center gap-1.5">
            <span class="text-[11px]" style="color: var(--color-text-tertiary)">说话人（点击改名）：</span>
            <template v-for="sp in speakerList" :key="sp.id">
              <input
                v-if="editingSpeakerId === sp.id"
                v-model="editingSpeakerName"
                class="h-6 w-28 rounded-full border px-2.5 text-[11px] outline-none"
                style="background: var(--control-bg); border-color: var(--color-accent); color: var(--color-text-primary)"
                autofocus
                @blur="commitRenameSpeaker"
                @keydown.enter="commitRenameSpeaker"
              />
              <button
                v-else
                type="button"
                class="flex h-6 items-center gap-1.5 rounded-full border px-2.5 text-[11px] transition-colors hover:brightness-110"
                :style="{
                  borderColor: `${sp.color}55`,
                  background: `${sp.color}1a`,
                  color: sp.color
                }"
                title="点击重命名该说话人"
                @click="beginRenameSpeaker(sp.id, sp.name)"
              >
                <span class="h-1.5 w-1.5 rounded-full" :style="{ background: sp.color }" />
                <span>{{ sp.name }}</span>
                <span class="opacity-65">({{ sp.count }})</span>
              </button>
            </template>
          </div>

          <!-- Audio Playback Bar -->
          <div
            v-if="audioSrc"
            class="flex items-center gap-3 rounded-xl border px-3 py-2"
            style="border-color: var(--color-border-muted); background: var(--control-bg)"
          >
            <audio
              ref="audioRef"
              :src="audioSrc"
              preload="metadata"
              @play="isPlaying = true"
              @pause="isPlaying = false"
              @ended="isPlaying = false"
              @timeupdate="currentTime = audioRef?.currentTime ?? 0"
              @loadedmetadata="audioDuration = audioRef?.duration || selectedMeeting.durationSec"
            />
            <button
              type="button"
              class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs text-white"
              style="background: var(--color-accent)"
              @click="togglePlay"
            >
              {{ isPlaying ? '❚❚' : '▶' }}
            </button>
            <span class="w-10 shrink-0 font-mono text-[11px]" style="color: var(--color-text-secondary)">
              {{ formatMeetingTime(currentTime) }}
            </span>
            <input
              type="range"
              min="0"
              :max="Math.max(0.1, audioDuration || selectedMeeting.durationSec)"
              step="0.1"
              :value="currentTime"
              class="h-1 flex-1 cursor-pointer accent-indigo-500"
              @input="onSeekInput"
            />
            <span class="w-10 shrink-0 text-right font-mono text-[11px]" style="color: var(--color-text-tertiary)">
              {{ formatMeetingTime(audioDuration || selectedMeeting.durationSec) }}
            </span>
            <button
              type="button"
              class="h-6 rounded border px-1.5 font-mono text-[10px]"
              style="border-color: var(--color-border-default); color: var(--color-text-secondary)"
              @click="cycleSpeed"
            >
              {{ playbackRate }}x
            </button>
          </div>

          <!-- Tabs -->
          <div class="flex items-center gap-2 pt-0.5">
            <button
              type="button"
              class="rounded-lg px-3 py-1 text-xs font-medium transition-colors"
              :style="{
                background: activeTab === 'transcript' ? 'var(--color-accent-muted)' : 'transparent',
                color: activeTab === 'transcript' ? 'var(--color-accent-hover)' : 'var(--color-text-secondary)'
              }"
              @click="activeTab = 'transcript'"
            >
              逐字稿
            </button>
            <button
              type="button"
              class="rounded-lg px-3 py-1 text-xs font-medium transition-colors"
              :style="{
                background: activeTab === 'summary' ? 'var(--color-accent-muted)' : 'transparent',
                color: activeTab === 'summary' ? 'var(--color-accent-hover)' : 'var(--color-text-secondary)'
              }"
              @click="activeTab = 'summary'"
            >
              AI 纪要
            </button>
          </div>
        </div>

        <!-- Tab Content: Transcript -->
        <div v-if="activeTab === 'transcript'" class="flex-1 space-y-2 overflow-y-auto p-5">
          <div
            v-if="selectedMeeting.segments.length === 0"
            class="py-16 text-center text-xs"
            style="color: var(--color-text-tertiary)"
          >
            未检测到有效语音内容
          </div>

          <div
            v-for="seg in selectedMeeting.segments"
            :key="seg.id"
            class="rounded-xl border px-4 py-3 transition-colors"
            :style="{
              background:
                activeSegmentId === seg.id ? 'rgba(99, 102, 241, 0.1)' : 'var(--panel-bg)',
              borderColor:
                activeSegmentId === seg.id ? 'rgba(99, 102, 241, 0.5)' : 'var(--color-border-muted)'
            }"
          >
            <div class="mb-1.5 flex flex-wrap items-center gap-2">
              <select
                :value="seg.speakerId"
                class="h-5 cursor-pointer rounded-full border px-2 text-[11px] font-medium outline-none"
                :style="{
                  borderColor: `${speakerMeta(selectedMeeting, seg.speakerId).color}55`,
                  background: `${speakerMeta(selectedMeeting, seg.speakerId).color}1a`,
                  color: speakerMeta(selectedMeeting, seg.speakerId).color
                }"
                title="切换此句说话人"
                @change="changeSegmentSpeaker(seg.id, ($event.target as HTMLSelectElement).value)"
              >
                <option
                  v-for="sp in speakerList"
                  :key="sp.id"
                  :value="sp.id"
                  style="background: #16171d; color: #f4f4f5"
                >
                  {{ sp.name }}
                </option>
              </select>

              <button
                type="button"
                class="rounded px-1.5 py-0.5 font-mono text-[10px] transition-colors hover:bg-white/[0.08]"
                style="color: var(--color-text-tertiary)"
                title="跳转到此处播放"
                @click="seekTo(seg.start)"
              >
                {{ formatMeetingTime(seg.start) }} - {{ formatMeetingTime(seg.end) }}
              </button>
            </div>

            <textarea
              v-if="editingSegmentId === seg.id"
              v-model="segmentTextDraft"
              rows="2"
              class="w-full rounded-lg border p-2 text-sm leading-relaxed outline-none"
              style="background: var(--control-bg); border-color: var(--color-accent); color: var(--color-text-primary)"
              autofocus
              @blur="commitSegmentText(seg.id)"
              @keydown.ctrl.enter="commitSegmentText(seg.id)"
            />
            <p
              v-else
              class="cursor-text select-text whitespace-pre-wrap text-sm leading-relaxed"
              style="color: var(--color-text-primary)"
              title="点击可编辑文本"
              @click="beginEditSegment(seg.id, seg.text)"
            >
              {{ seg.text }}
            </p>
          </div>
        </div>

        <!-- Tab Content: AI Summary -->
        <div v-else class="flex flex-1 flex-col gap-3 overflow-y-auto p-5">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <p class="text-xs" style="color: var(--color-text-secondary)">
              可选复用全局 AI 配置中心，根据逐字稿自动提炼摘要、决议与待办事项（也可直接手写保存）。
            </p>
            <div class="flex items-center gap-2">
              <button
                v-if="!ai.isConfigured.value"
                type="button"
                class="h-7 rounded-lg px-3 text-xs font-medium text-white"
                style="background: var(--color-accent)"
                @click="ai.openConfig()"
              >
                前往 AI 配置中心
              </button>
              <template v-else>
                <button
                  v-if="ai.loading.value"
                  type="button"
                  class="h-7 rounded-lg border px-3 text-xs"
                  style="border-color: var(--color-error); color: var(--color-error)"
                  @click="ai.stop()"
                >
                  停止生成
                </button>
                <button
                  v-else
                  type="button"
                  :disabled="selectedMeeting.segments.length === 0"
                  class="h-7 rounded-lg px-3 text-xs font-medium text-white disabled:opacity-50"
                  style="background: var(--color-accent)"
                  @click="generateSummary"
                >
                  AI 一键生成纪要
                </button>
              </template>
              <button
                type="button"
                class="h-7 rounded-lg border px-3 text-xs hover:bg-white/[0.06]"
                style="border-color: var(--color-border-default)"
                @click="saveSummary"
              >
                保存
              </button>
            </div>
          </div>

          <p v-if="summaryError" class="text-xs" style="color: var(--color-error)">
            {{ summaryError }}
          </p>

          <textarea
            v-model="summaryDraft"
            placeholder="在此编写或由 AI 生成结构化会议纪要（Markdown 格式）..."
            class="min-h-[320px] flex-1 resize-none rounded-xl border p-4 font-sans text-sm leading-relaxed outline-none focus:border-indigo-500"
            style="background: var(--panel-bg); border-color: var(--color-border-default); color: var(--color-text-primary)"
          />
        </div>
      </template>
    </main>

    <!-- Model Setup Modal -->
    <ModelSetupModal
      v-if="showModelModal"
      :state="modelsState"
      @close="showModelModal = false"
      @updated="modelsState = $event"
    />
  </div>
</template>

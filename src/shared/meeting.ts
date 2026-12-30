import type { AiMessage } from './ai'

export type MeetingModelMirror = 'hf-mirror' | 'huggingface'

export type MeetingModelId =
  | 'sense-voice'
  | 'silero-vad'
  | 'pyannote-seg'
  | 'speaker-embedding'

export interface MeetingModelItemStatus {
  id: MeetingModelId
  name: string
  description: string
  requiredFor: 'asr' | 'diarization'
  totalBytes: number
  downloaded: boolean
  files: string[]
}

export interface MeetingModelsState {
  dir: string
  mirror: MeetingModelMirror
  readyForAsr: boolean
  readyForDiarization: boolean
  downloading: boolean
  items: MeetingModelItemStatus[]
}

export interface MeetingModelProgressEvent {
  modelId: MeetingModelId
  fileName: string
  receivedBytes: number
  totalBytes: number
  overallPercent: number
  status: 'downloading' | 'done' | 'error' | 'cancelled'
  error?: string
}

export type MeetingAudioSource = 'both' | 'mic' | 'system' | 'import'

export type MeetingStatus = 'recording' | 'processing' | 'ready' | 'error'

export interface MeetingSpeaker {
  id: string
  name: string
  color: string
}

export interface MeetingSegment {
  id: string
  start: number
  end: number
  speakerId: string
  text: string
}

export interface MeetingRecord {
  id: string
  title: string
  createdAt: number
  updatedAt: number
  durationSec: number
  source: MeetingAudioSource
  status: MeetingStatus
  error?: string
  hasAudio: boolean
  speakers: Record<string, MeetingSpeaker>
  segments: MeetingSegment[]
  summary?: string
}

export interface MeetingProcessOptions {
  enableDiarization?: boolean
  numSpeakers?: number
}

export interface MeetingUpdatePatch {
  id: string
  title?: string
  summary?: string
}

export interface MeetingSegmentPatch {
  text?: string
  speakerId?: string
}

export interface MeetingLiveCaptionEvent {
  meetingId: string
  id: string
  start: number
  end: number
  text: string
  isFinal: boolean
}

export interface MeetingJobProgressEvent {
  meetingId: string
  stage: 'loading' | 'diarizing' | 'transcribing' | 'done' | 'error'
  percent: number
  message: string
  error?: string
}

export interface MeetingExportResult {
  ok: boolean
  canceled?: boolean
  filePath?: string
}

export interface MeetingModelImportResult {
  ok: boolean
  canceled?: boolean
  message?: string
}

export interface MeetingAPI {
  // Models
  getModelsState: () => Promise<MeetingModelsState>
  setModelMirror: (mirror: MeetingModelMirror) => Promise<MeetingModelsState>
  downloadModels: (modelIds?: MeetingModelId[]) => Promise<MeetingModelsState>
  cancelModelDownload: () => Promise<void>
  importModelFile: (modelId: MeetingModelId) => Promise<MeetingModelImportResult>
  openModelsDir: () => Promise<void>
  onModelProgress: (callback: (event: MeetingModelProgressEvent) => void) => () => void

  // Live recording
  startRecording: (input: { title?: string; source: MeetingAudioSource }) => Promise<MeetingRecord>
  pushRecordingChunk: (meetingId: string, pcm16: ArrayBuffer) => Promise<void>
  stopRecording: (meetingId: string, options?: MeetingProcessOptions) => Promise<MeetingRecord | null>
  cancelRecording: (meetingId: string) => Promise<boolean>
  onLiveCaption: (callback: (event: MeetingLiveCaptionEvent) => void) => () => void

  // Audio import (chunked for large files)
  beginImportAudio: (input: { title: string; durationSec: number }) => Promise<MeetingRecord>
  appendImportChunk: (meetingId: string, pcm16: ArrayBuffer) => Promise<void>
  finishImportAudio: (meetingId: string, options?: MeetingProcessOptions) => Promise<MeetingRecord | null>

  // Reprocess & job progress
  reprocessMeeting: (meetingId: string, options?: MeetingProcessOptions) => Promise<MeetingRecord | null>
  onJobProgress: (callback: (event: MeetingJobProgressEvent) => void) => () => void

  // CRUD & export
  list: () => Promise<MeetingRecord[]>
  get: (id: string) => Promise<MeetingRecord | null>
  update: (patch: MeetingUpdatePatch) => Promise<MeetingRecord | null>
  renameSpeaker: (meetingId: string, speakerId: string, name: string) => Promise<MeetingRecord | null>
  updateSegment: (
    meetingId: string,
    segmentId: string,
    patch: MeetingSegmentPatch
  ) => Promise<MeetingRecord | null>
  delete: (id: string) => Promise<boolean>
  exportMarkdown: (markdown: string, defaultFileName?: string) => Promise<MeetingExportResult>
  onMeetingsChanged: (callback: (records: MeetingRecord[]) => void) => () => void
}

export const SPEAKER_COLORS: readonly string[] = [
  '#818cf8', // indigo
  '#34d399', // emerald
  '#fbbf24', // amber
  '#f472b6', // pink
  '#38bdf8', // sky
  '#a78bfa', // violet
  '#fb923c', // orange
  '#2dd4bf'  // teal
]

export function speakerColorForId(speakerId: string): string {
  const num = Number.parseInt(speakerId, 10)
  const idx = Number.isFinite(num) && num >= 0 ? num : Math.abs(hashString(speakerId))
  return SPEAKER_COLORS[idx % SPEAKER_COLORS.length]
}

function hashString(value: string): number {
  let h = 0
  for (let i = 0; i < value.length; i++) {
    h = (h * 31 + value.charCodeAt(i)) | 0
  }
  return h
}

export function defaultSpeakerName(speakerId: string): string {
  const num = Number.parseInt(speakerId, 10)
  if (Number.isFinite(num) && num >= 0) {
    return `说话人 ${num + 1}`
  }
  return `说话人 ${speakerId}`
}

export function stripSenseVoiceTags(text: string): string {
  return text.replace(/<\|[^|]+\|>/g, '').replace(/\s+/g, ' ').trim()
}

export function formatMeetingTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '00:00'
  const total = Math.floor(seconds)
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  if (h > 0) {
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
  }
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

export function formatMeetingSourceLabel(source: MeetingAudioSource): string {
  switch (source) {
    case 'both':
      return '麦克风 + 系统音'
    case 'mic':
      return '仅麦克风'
    case 'system':
      return '仅系统音'
    case 'import':
      return '导入音频'
  }
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B'
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export function buildMeetingMarkdown(record: MeetingRecord): string {
  const lines: string[] = []
  const dateStr = new Date(record.createdAt).toLocaleString('zh-CN', { hour12: false })
  lines.push(`# ${record.title}`)
  lines.push('')
  lines.push(`- **时间**：${dateStr}`)
  lines.push(`- **时长**：${formatMeetingTime(record.durationSec)}`)
  lines.push(`- **来源**：${formatMeetingSourceLabel(record.source)}`)
  const speakerNames = Object.values(record.speakers).map((s) => s.name)
  if (speakerNames.length > 0) {
    lines.push(`- **参会说话人**：${speakerNames.join('、')}`)
  }
  lines.push('')

  if (record.summary?.trim()) {
    lines.push('## 会议纪要')
    lines.push('')
    lines.push(record.summary.trim())
    lines.push('')
  }

  lines.push('## 完整逐字稿')
  lines.push('')
  if (record.segments.length === 0) {
    lines.push('_暂无转写内容_')
  } else {
    for (const seg of record.segments) {
      const speaker = record.speakers[seg.speakerId]?.name ?? defaultSpeakerName(seg.speakerId)
      const timeRange = `${formatMeetingTime(seg.start)} - ${formatMeetingTime(seg.end)}`
      lines.push(`**${speaker}** \`${timeRange}\``)
      lines.push(seg.text)
      lines.push('')
    }
  }
  return lines.join('\n').trim() + '\n'
}

export function buildMeetingAiMessages(record: MeetingRecord): AiMessage[] {
  const transcriptLines = record.segments.map((seg) => {
    const speaker = record.speakers[seg.speakerId]?.name ?? defaultSpeakerName(seg.speakerId)
    return `[${formatMeetingTime(seg.start)}] ${speaker}：${seg.text}`
  })
  const transcript = transcriptLines.join('\n')

  return [
    {
      role: 'system',
      content:
        '你是一名专业的会议纪要助手。请根据用户提供的带时间戳和说话人标记的会议逐字稿，输出清晰、准确、简洁的 Markdown 格式会议纪要。严格基于原文内容，不要编造未提及的事实或承诺。'
    },
    {
      role: 'user',
      content: [
        `会议标题：${record.title}`,
        `会议时长：${formatMeetingTime(record.durationSec)}`,
        '',
        '请按以下结构整理会议纪要：',
        '1. **核心摘要**（2-4 句话概括本次会议主题与结论）',
        '2. **关键议题与讨论要点**（分点整理，保留关键观点与数据）',
        '3. **达成共识与决议**（若无明确决议则写“暂无明确决议”）',
        '4. **待办事项（Action Items）**（使用 `- [ ]` 列表，注明负责人/说话人和时间节点，若有）',
        '',
        '以下是逐字稿：',
        transcript
      ].join('\n')
    }
  ]
}

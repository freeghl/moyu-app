import { randomUUID } from 'node:crypto'
import { mkdir, open, rm, type FileHandle } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { utilityProcess, type UtilityProcess } from 'electron'
import {
  defaultSpeakerName,
  speakerColorForId,
  type MeetingAudioSource,
  type MeetingJobProgressEvent,
  type MeetingLiveCaptionEvent,
  type MeetingProcessOptions,
  type MeetingRecord,
  type MeetingSpeaker
} from '@shared/meeting'
import { meetingModelService } from './meetingModelService'
import { meetingStore } from './meetingStore'

const SAMPLE_RATE = 16000
const BYTES_PER_SECOND = SAMPLE_RATE * 2 // 16-bit mono

interface WavWriter {
  meetingId: string
  path: string
  handle: FileHandle
  pcmBytes: number
  writes: Promise<void>
}

function createWavHeader(pcmBytes: number): Buffer {
  const header = Buffer.alloc(44)
  header.write('RIFF', 0, 'ascii')
  header.writeUInt32LE(36 + pcmBytes, 4)
  header.write('WAVE', 8, 'ascii')
  header.write('fmt ', 12, 'ascii')
  header.writeUInt32LE(16, 16) // PCM fmt chunk size
  header.writeUInt16LE(1, 20)  // Audio format: PCM
  header.writeUInt16LE(1, 22)  // Channels: mono
  header.writeUInt32LE(SAMPLE_RATE, 24)
  header.writeUInt32LE(BYTES_PER_SECOND, 28)
  header.writeUInt16LE(2, 32)  // Block align
  header.writeUInt16LE(16, 34) // Bits per sample
  header.write('data', 36, 'ascii')
  header.writeUInt32LE(pcmBytes, 40)
  return header
}

function formatDefaultTitle(prefix: string): string {
  const now = new Date()
  const mm = String(now.getMonth() + 1).padStart(2, '0')
  const dd = String(now.getDate()).padStart(2, '0')
  const hh = String(now.getHours()).padStart(2, '0')
  const min = String(now.getMinutes()).padStart(2, '0')
  return `${prefix} ${mm}-${dd} ${hh}:${min}`
}

class MeetingService {
  private worker: UtilityProcess | null = null
  private activeWriters = new Map<string, WavWriter>()
  private captionListeners = new Set<(event: MeetingLiveCaptionEvent) => void>()
  private jobListeners = new Set<(event: MeetingJobProgressEvent) => void>()
  private processingMeetingId: string | null = null
  private jobQueue: Array<{ meetingId: string; options: MeetingProcessOptions }> = []

  subscribeCaption(listener: (event: MeetingLiveCaptionEvent) => void): () => void {
    this.captionListeners.add(listener)
    return () => this.captionListeners.delete(listener)
  }

  subscribeJobProgress(listener: (event: MeetingJobProgressEvent) => void): () => void {
    this.jobListeners.add(listener)
    return () => this.jobListeners.delete(listener)
  }

  private emitCaption(event: MeetingLiveCaptionEvent): void {
    for (const listener of this.captionListeners) {
      try {
        listener(event)
      } catch {
        // ignore listener failure
      }
    }
  }

  private emitJobProgress(event: MeetingJobProgressEvent): void {
    for (const listener of this.jobListeners) {
      try {
        listener(event)
      } catch {
        // ignore listener failure
      }
    }
  }

  private ensureWorker(): UtilityProcess {
    if (this.worker) return this.worker
    const workerPath = join(__dirname, 'meetingWorker.js')
    const proc = utilityProcess.fork(workerPath, [], {
      serviceName: 'moyu-meeting-asr'
    })

    proc.on('message', (data: unknown) => {
      void this.handleWorkerMessage(data)
    })

    proc.on('exit', (code) => {
      if (this.worker === proc) {
        this.worker = null
      }
      if (this.processingMeetingId && code !== 0) {
        const failedId = this.processingMeetingId
        this.processingMeetingId = null
        void this.markJobError(failedId, `语音识别子进程意外退出 (code ${code})`)
        this.pumpQueue()
      }
    })

    this.worker = proc
    return proc
  }

  private async handleWorkerMessage(data: unknown): Promise<void> {
    if (!data || typeof data !== 'object') return
    const msg = data as Record<string, unknown>

    if (msg.type === 'live-caption') {
      this.emitCaption({
        meetingId: String(msg.meetingId ?? ''),
        id: String(msg.id ?? randomUUID()),
        start: Number(msg.start ?? 0),
        end: Number(msg.end ?? 0),
        text: String(msg.text ?? ''),
        isFinal: Boolean(msg.isFinal)
      })
      return
    }

    if (msg.type === 'job-progress') {
      this.emitJobProgress({
        meetingId: String(msg.meetingId ?? ''),
        stage: (msg.stage as MeetingJobProgressEvent['stage']) ?? 'transcribing',
        percent: Number(msg.percent ?? 0),
        message: String(msg.message ?? '')
      })
      return
    }

    if (msg.type === 'process-done') {
      const meetingId = String(msg.meetingId ?? '')
      const rawSegments = Array.isArray(msg.segments) ? msg.segments : []
      const speakerIds = Array.isArray(msg.speakerIds) ? msg.speakerIds.map(String) : []
      const durationSec = typeof msg.durationSec === 'number' ? msg.durationSec : 0

      const existing = await meetingStore.get(meetingId)
      if (existing) {
        const speakers: Record<string, MeetingSpeaker> = {}
        for (const id of speakerIds) {
          speakers[id] = existing.speakers[id] ?? {
            id,
            name: defaultSpeakerName(id),
            color: speakerColorForId(id)
          }
        }
        const segments = rawSegments.map((item) => {
          const s = item as { start: number; end: number; speakerId: string; text: string }
          return {
            id: randomUUID(),
            start: s.start,
            end: s.end,
            speakerId: String(s.speakerId),
            text: s.text
          }
        })
        await meetingStore.save({
          ...existing,
          durationSec: durationSec > 0 ? durationSec : existing.durationSec,
          status: 'ready',
          error: undefined,
          hasAudio: Boolean(meetingStore.getAudioPath(meetingId)),
          speakers,
          segments
        })
      }

      this.emitJobProgress({
        meetingId,
        stage: 'done',
        percent: 100,
        message: '转写完成'
      })

      if (this.processingMeetingId === meetingId) {
        this.processingMeetingId = null
      }
      this.pumpQueue()
      return
    }

    if (msg.type === 'process-error') {
      const meetingId = String(msg.meetingId ?? '')
      const error = String(msg.error ?? '识别失败')
      await this.markJobError(meetingId, error)
      if (this.processingMeetingId === meetingId) {
        this.processingMeetingId = null
      }
      this.pumpQueue()
    }
  }

  private async markJobError(meetingId: string, error: string): Promise<void> {
    const existing = await meetingStore.get(meetingId)
    if (existing) {
      await meetingStore.save({
        ...existing,
        status: 'error',
        error
      })
    }
    this.emitJobProgress({
      meetingId,
      stage: 'error',
      percent: 0,
      message: error,
      error
    })
  }

  private async openWavWriter(meetingId: string): Promise<WavWriter> {
    const path = meetingStore.prepareAudioPath(meetingId)
    await mkdir(dirname(path), { recursive: true })
    const handle = await open(path, 'w+')
    await handle.write(createWavHeader(0), 0, 44, 0)
    const writer: WavWriter = {
      meetingId,
      path,
      handle,
      pcmBytes: 0,
      writes: Promise.resolve()
    }
    this.activeWriters.set(meetingId, writer)
    return writer
  }

  private appendWavChunk(meetingId: string, pcm16: ArrayBuffer): Promise<void> {
    const writer = this.activeWriters.get(meetingId)
    if (!writer) return Promise.resolve()
    const buf = Buffer.from(pcm16)
    if (buf.length === 0) return Promise.resolve()

    const next = writer.writes.then(async () => {
      await writer.handle.write(buf, 0, buf.length, 44 + writer.pcmBytes)
      writer.pcmBytes += buf.length
    })
    writer.writes = next.catch(() => undefined)
    return next
  }

  private async closeWavWriter(meetingId: string, deleteFile = false): Promise<number> {
    const writer = this.activeWriters.get(meetingId)
    if (!writer) return 0
    this.activeWriters.delete(meetingId)
    await writer.writes
    const durationSec = writer.pcmBytes / BYTES_PER_SECOND
    try {
      if (!deleteFile) {
        await writer.handle.write(createWavHeader(writer.pcmBytes), 0, 44, 0)
      }
    } finally {
      await writer.handle.close().catch(() => undefined)
    }
    if (deleteFile) {
      await rm(writer.path, { force: true }).catch(() => undefined)
    }
    return durationSec
  }

  async startRecording(input: { title?: string; source: MeetingAudioSource }): Promise<MeetingRecord> {
    const modelState = await meetingModelService.getState()
    if (!modelState.readyForAsr) {
      throw new Error('尚未下载基础语音识别模型（SenseVoice + Silero VAD），请先下载模型')
    }

    const id = randomUUID()
    const now = Date.now()
    const record: MeetingRecord = {
      id,
      title: input.title?.trim() || formatDefaultTitle('会议记录'),
      createdAt: now,
      updatedAt: now,
      durationSec: 0,
      source: input.source,
      status: 'recording',
      hasAudio: true,
      speakers: {},
      segments: []
    }

    await meetingStore.create(record)
    await this.openWavWriter(id)

    const worker = this.ensureWorker()
    worker.postMessage({
      type: 'live-start',
      meetingId: id,
      paths: meetingModelService.getResolvedPaths()
    })

    return record
  }

  async pushRecordingChunk(meetingId: string, pcm16: ArrayBuffer): Promise<void> {
    if (!this.activeWriters.has(meetingId)) return
    const copy = new Uint8Array(pcm16.slice(0))
    await this.appendWavChunk(meetingId, copy.buffer)
    this.worker?.postMessage({
      type: 'live-chunk',
      meetingId,
      pcm16: copy
    })
  }

  async stopRecording(
    meetingId: string,
    options: MeetingProcessOptions = {}
  ): Promise<MeetingRecord | null> {
    const durationSec = await this.closeWavWriter(meetingId, false)
    this.worker?.postMessage({ type: 'live-stop', meetingId })

    const existing = await meetingStore.get(meetingId)
    if (!existing) return null

    const updated = await meetingStore.save({
      ...existing,
      durationSec,
      status: 'processing',
      hasAudio: true,
      error: undefined
    })

    this.enqueueJob(meetingId, options)
    return updated
  }

  async cancelRecording(meetingId: string): Promise<boolean> {
    await this.closeWavWriter(meetingId, true)
    this.worker?.postMessage({ type: 'live-stop', meetingId })
    return meetingStore.delete(meetingId)
  }

  async beginImportAudio(input: { title: string; durationSec: number }): Promise<MeetingRecord> {
    const modelState = await meetingModelService.getState()
    if (!modelState.readyForAsr) {
      throw new Error('尚未下载基础语音识别模型（SenseVoice + Silero VAD），请先下载模型')
    }

    const id = randomUUID()
    const now = Date.now()
    const record: MeetingRecord = {
      id,
      title: input.title.trim() || formatDefaultTitle('导入会议'),
      createdAt: now,
      updatedAt: now,
      durationSec: Math.max(0, input.durationSec),
      source: 'import',
      status: 'processing',
      hasAudio: true,
      speakers: {},
      segments: []
    }
    await meetingStore.create(record)
    await this.openWavWriter(id)
    return record
  }

  async appendImportChunk(meetingId: string, pcm16: ArrayBuffer): Promise<void> {
    await this.appendWavChunk(meetingId, pcm16)
  }

  async finishImportAudio(
    meetingId: string,
    options: MeetingProcessOptions = {}
  ): Promise<MeetingRecord | null> {
    const durationSec = await this.closeWavWriter(meetingId, false)
    const existing = await meetingStore.get(meetingId)
    if (!existing) return null

    const updated = await meetingStore.save({
      ...existing,
      durationSec: durationSec > 0 ? durationSec : existing.durationSec,
      status: 'processing',
      hasAudio: true,
      error: undefined
    })

    this.enqueueJob(meetingId, options)
    return updated
  }

  async reprocessMeeting(
    meetingId: string,
    options: MeetingProcessOptions = {}
  ): Promise<MeetingRecord | null> {
    const modelState = await meetingModelService.getState()
    if (!modelState.readyForAsr) {
      throw new Error('尚未下载基础语音识别模型，请先下载模型')
    }
    const audioPath = meetingStore.getAudioPath(meetingId)
    if (!audioPath) {
      throw new Error('未找到对应的会议音频文件')
    }
    const existing = await meetingStore.get(meetingId)
    if (!existing) return null

    const updated = await meetingStore.save({
      ...existing,
      status: 'processing',
      error: undefined
    })

    this.enqueueJob(meetingId, options)
    return updated
  }

  private enqueueJob(meetingId: string, options: MeetingProcessOptions): void {
    this.jobQueue.push({ meetingId, options })
    this.pumpQueue()
  }

  private pumpQueue(): void {
    if (this.processingMeetingId || this.jobQueue.length === 0) return
    const next = this.jobQueue.shift()!
    this.processingMeetingId = next.meetingId
    void this.dispatchJob(next.meetingId, next.options)
  }

  private async dispatchJob(meetingId: string, options: MeetingProcessOptions): Promise<void> {
    try {
      const wavPath = meetingStore.getAudioPath(meetingId)
      if (!wavPath) {
        throw new Error('音频文件不存在')
      }
      const modelState = await meetingModelService.getState()
      if (!modelState.readyForAsr) {
        throw new Error('缺少基础识别模型（SenseVoice + Silero VAD）')
      }
      const wantDiarization = options.enableDiarization !== false && modelState.readyForDiarization
      const worker = this.ensureWorker()
      worker.postMessage({
        type: 'process-file',
        meetingId,
        wavPath,
        paths: meetingModelService.getResolvedPaths(),
        enableDiarization: wantDiarization,
        numSpeakers: options.numSpeakers
      })
    } catch (error) {
      const errText = error instanceof Error ? error.message : String(error)
      await this.markJobError(meetingId, errText)
      this.processingMeetingId = null
      this.pumpQueue()
    }
  }

  dispose(): void {
    meetingModelService.cancelDownload()
    for (const id of Array.from(this.activeWriters.keys())) {
      void this.closeWavWriter(id, false)
    }
    if (this.worker) {
      try {
        this.worker.kill()
      } catch {
        // ignore kill failure
      }
      this.worker = null
    }
  }
}

export const meetingService = new MeetingService()

import { app, dialog, shell } from 'electron'
import { createWriteStream, existsSync, statSync } from 'node:fs'
import { copyFile, mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { basename, join } from 'node:path'
import { Readable } from 'node:stream'
import type { ReadableStream as NodeReadableStream } from 'node:stream/web'
import type {
  MeetingModelId,
  MeetingModelImportResult,
  MeetingModelItemStatus,
  MeetingModelMirror,
  MeetingModelProgressEvent,
  MeetingModelsState
} from '@shared/meeting'

interface ModelFileSpec {
  relativePath: string
  repoPath: string
  expectedBytes: number
  label: string
  acceptExts: string[]
}

interface ModelSpec {
  id: MeetingModelId
  name: string
  description: string
  requiredFor: 'asr' | 'diarization'
  files: ModelFileSpec[]
}

const MODEL_SPECS: readonly ModelSpec[] = [
  {
    id: 'sense-voice',
    name: 'SenseVoice 中文/多语识别 (int8)',
    description: '主力语音转文字模型，中英混杂会议准确率高，自带标点',
    requiredFor: 'asr',
    files: [
      {
        relativePath: 'sense-voice/model.int8.onnx',
        repoPath: 'csukuangfj/sherpa-onnx-sense-voice-zh-en-ja-ko-yue-2024-07-17/resolve/main/model.int8.onnx',
        expectedBytes: 239233841,
        label: 'model.int8.onnx',
        acceptExts: ['onnx']
      },
      {
        relativePath: 'sense-voice/tokens.txt',
        repoPath: 'csukuangfj/sherpa-onnx-sense-voice-zh-en-ja-ko-yue-2024-07-17/resolve/main/tokens.txt',
        expectedBytes: 315000,
        label: 'tokens.txt',
        acceptExts: ['txt']
      }
    ]
  },
  {
    id: 'silero-vad',
    name: 'Silero VAD 语音活动检测',
    description: '实时静音切分与句子边界检测，支撑边录边出字',
    requiredFor: 'asr',
    files: [
      {
        relativePath: 'silero-vad/silero_vad.onnx',
        repoPath: 'csukuangfj/vad/resolve/main/silero_vad.onnx',
        expectedBytes: 1807522,
        label: 'silero_vad.onnx',
        acceptExts: ['onnx']
      }
    ]
  },
  {
    id: 'pyannote-seg',
    name: 'Pyannote 3.0 说话人分段',
    description: '检测多人会议中说话人切换边界（多人区分必需）',
    requiredFor: 'diarization',
    files: [
      {
        relativePath: 'pyannote-seg/model.onnx',
        repoPath: 'csukuangfj/sherpa-onnx-pyannote-segmentation-3-0/resolve/main/model.onnx',
        expectedBytes: 5992913,
        label: 'model.onnx',
        acceptExts: ['onnx']
      }
    ]
  },
  {
    id: 'speaker-embedding',
    name: '3D-Speaker CAM++ 中文声纹',
    description: '提取说话人声纹特征向量并聚类区分不同发言人',
    requiredFor: 'diarization',
    files: [
      {
        relativePath: 'speaker-embedding/3dspeaker_speech_campplus_sv_zh_en_16k-common_advanced.onnx',
        repoPath: 'csukuangfj/speaker-embedding-models/resolve/main/3dspeaker_speech_campplus_sv_zh_en_16k-common_advanced.onnx',
        expectedBytes: 28281165,
        label: '3dspeaker_speech_campplus_sv_zh_en_16k-common_advanced.onnx',
        acceptExts: ['onnx']
      }
    ]
  }
]

const MIRROR_BASES: Record<MeetingModelMirror, string> = {
  'hf-mirror': 'https://hf-mirror.com',
  huggingface: 'https://huggingface.co'
}

export interface ResolvedMeetingModelPaths {
  senseVoiceModel: string
  senseVoiceTokens: string
  sileroVad: string
  pyannoteSeg: string
  speakerEmbedding: string
}

class MeetingModelService {
  private mirror: MeetingModelMirror = 'hf-mirror'
  private mirrorLoaded = false
  private downloading = false
  private abortController: AbortController | null = null
  private progressListeners = new Set<(event: MeetingModelProgressEvent) => void>()

  get modelsDir(): string {
    return join(app.getPath('userData'), 'models', 'meeting')
  }

  private get configPath(): string {
    return join(this.modelsDir, 'config.json')
  }

  subscribeProgress(listener: (event: MeetingModelProgressEvent) => void): () => void {
    this.progressListeners.add(listener)
    return () => this.progressListeners.delete(listener)
  }

  private emitProgress(event: MeetingModelProgressEvent): void {
    for (const listener of this.progressListeners) {
      try {
        listener(event)
      } catch {
        // ignore listener failure
      }
    }
  }

  private async ensureMirrorLoaded(): Promise<void> {
    if (this.mirrorLoaded) return
    this.mirrorLoaded = true
    try {
      const raw = JSON.parse(await readFile(this.configPath, 'utf8')) as { mirror?: unknown }
      if (raw.mirror === 'huggingface' || raw.mirror === 'hf-mirror') {
        this.mirror = raw.mirror
      }
    } catch {
      // default hf-mirror
    }
  }

  async setMirror(mirror: MeetingModelMirror): Promise<MeetingModelsState> {
    await this.ensureMirrorLoaded()
    this.mirror = mirror === 'huggingface' ? 'huggingface' : 'hf-mirror'
    await mkdir(this.modelsDir, { recursive: true })
    await writeFile(this.configPath, JSON.stringify({ mirror: this.mirror }, null, 2), 'utf8')
    return this.getState()
  }

  private isFileDownloaded(spec: ModelFileSpec): boolean {
    const fullPath = join(this.modelsDir, spec.relativePath)
    if (!existsSync(fullPath)) return false
    try {
      return statSync(fullPath).size > 1024
    } catch {
      return false
    }
  }

  getResolvedPaths(): ResolvedMeetingModelPaths {
    return {
      senseVoiceModel: join(this.modelsDir, 'sense-voice/model.int8.onnx'),
      senseVoiceTokens: join(this.modelsDir, 'sense-voice/tokens.txt'),
      sileroVad: join(this.modelsDir, 'silero-vad/silero_vad.onnx'),
      pyannoteSeg: join(this.modelsDir, 'pyannote-seg/model.onnx'),
      speakerEmbedding: join(
        this.modelsDir,
        'speaker-embedding/3dspeaker_speech_campplus_sv_zh_en_16k-common_advanced.onnx'
      )
    }
  }

  async getState(): Promise<MeetingModelsState> {
    await this.ensureMirrorLoaded()
    const items: MeetingModelItemStatus[] = MODEL_SPECS.map((spec) => {
      const downloaded = spec.files.every((f) => this.isFileDownloaded(f))
      const totalBytes = spec.files.reduce((sum, f) => sum + f.expectedBytes, 0)
      return {
        id: spec.id,
        name: spec.name,
        description: spec.description,
        requiredFor: spec.requiredFor,
        totalBytes,
        downloaded,
        files: spec.files.map((f) => f.label)
      }
    })

    const readyForAsr = items
      .filter((item) => item.requiredFor === 'asr')
      .every((item) => item.downloaded)
    const readyForDiarization =
      readyForAsr &&
      items
        .filter((item) => item.requiredFor === 'diarization')
        .every((item) => item.downloaded)

    return {
      dir: this.modelsDir,
      mirror: this.mirror,
      readyForAsr,
      readyForDiarization,
      downloading: this.downloading,
      items
    }
  }

  cancelDownload(): void {
    this.abortController?.abort()
    this.abortController = null
  }

  async downloadModels(modelIds?: MeetingModelId[]): Promise<MeetingModelsState> {
    if (this.downloading) {
      throw new Error('模型正在下载中，请稍候')
    }
    await this.ensureMirrorLoaded()

    const targetSpecs = MODEL_SPECS.filter((spec) => {
      if (modelIds && modelIds.length > 0 && !modelIds.includes(spec.id)) return false
      return !spec.files.every((f) => this.isFileDownloaded(f))
    })

    if (targetSpecs.length === 0) {
      return this.getState()
    }

    const filesToDownload = targetSpecs.flatMap((spec) =>
      spec.files
        .filter((file) => !this.isFileDownloaded(file))
        .map((file) => ({ modelId: spec.id, file }))
    )

    const totalAllBytes = filesToDownload.reduce((sum, item) => sum + item.file.expectedBytes, 0)
    let completedBytes = 0

    this.downloading = true
    const controller = new AbortController()
    this.abortController = controller
    const base = MIRROR_BASES[this.mirror]

    try {
      for (const { modelId, file } of filesToDownload) {
        const destPath = join(this.modelsDir, file.relativePath)
        const partPath = `${destPath}.part`
        await mkdir(join(destPath, '..'), { recursive: true })
        const url = `${base}/${file.repoPath}`

        try {
          const response = await fetch(url, {
            signal: controller.signal,
            redirect: 'follow',
            headers: {
              'User-Agent': 'moyu-app/1.0'
            }
          })

          if (!response.ok || !response.body) {
            throw new Error(`下载失败 (HTTP ${response.status})：${file.label}`)
          }

          const contentLenHeader = response.headers.get('content-length')
          const totalBytes = contentLenHeader ? Number(contentLenHeader) || file.expectedBytes : file.expectedBytes
          let receivedBytes = 0
          let lastEmit = 0

          const fileStream = createWriteStream(partPath)
          const nodeStream = Readable.fromWeb(response.body as unknown as NodeReadableStream)

          await new Promise<void>((resolve, reject) => {
            const onAbort = (): void => {
              nodeStream.destroy(new Error('ABORTED'))
            }
            controller.signal.addEventListener('abort', onAbort, { once: true })

            nodeStream.on('data', (chunk: Buffer) => {
              receivedBytes += chunk.length
              const now = Date.now()
              if (now - lastEmit >= 120 || receivedBytes >= totalBytes) {
                lastEmit = now
                const overallPercent = Math.min(
                  99,
                  Math.round(((completedBytes + receivedBytes) / Math.max(1, totalAllBytes)) * 100)
                )
                this.emitProgress({
                  modelId,
                  fileName: file.label,
                  receivedBytes,
                  totalBytes,
                  overallPercent,
                  status: 'downloading'
                })
              }
            })

            nodeStream.on('error', (err) => {
              controller.signal.removeEventListener('abort', onAbort)
              fileStream.destroy()
              reject(err)
            })

            fileStream.on('error', (err) => {
              controller.signal.removeEventListener('abort', onAbort)
              nodeStream.destroy()
              reject(err)
            })

            fileStream.on('finish', () => {
              controller.signal.removeEventListener('abort', onAbort)
              resolve()
            })

            nodeStream.pipe(fileStream)
          })

          await rename(partPath, destPath)
          completedBytes += file.expectedBytes
        } catch (error) {
          await rm(partPath, { force: true }).catch(() => undefined)
          const isAbort = controller.signal.aborted || (error instanceof Error && error.message === 'ABORTED')
          this.emitProgress({
            modelId,
            fileName: file.label,
            receivedBytes: 0,
            totalBytes: file.expectedBytes,
            overallPercent: 0,
            status: isAbort ? 'cancelled' : 'error',
            error: isAbort ? '已取消下载' : error instanceof Error ? error.message : String(error)
          })
          throw isAbort ? new Error('已取消模型下载') : error
        }
      }

      this.emitProgress({
        modelId: filesToDownload[filesToDownload.length - 1].modelId,
        fileName: '',
        receivedBytes: totalAllBytes,
        totalBytes: totalAllBytes,
        overallPercent: 100,
        status: 'done'
      })
    } finally {
      this.downloading = false
      this.abortController = null
    }

    return this.getState()
  }

  async importModelFile(modelId: MeetingModelId): Promise<MeetingModelImportResult> {
    const spec = MODEL_SPECS.find((s) => s.id === modelId)
    if (!spec) return { ok: false, message: '未知模型类型' }

    const extensions = Array.from(new Set(spec.files.flatMap((f) => f.acceptExts)))
    const result = await dialog.showOpenDialog({
      title: `导入 ${spec.name} 文件`,
      properties: ['openFile', 'multiSelections'],
      filters: [{ name: '模型文件', extensions }]
    })

    if (result.canceled || result.filePaths.length === 0) {
      return { ok: false, canceled: true }
    }

    let importedCount = 0
    for (const filePath of result.filePaths) {
      const name = basename(filePath).toLowerCase()
      let target: ModelFileSpec | undefined
      if (spec.files.length === 1) {
        target = spec.files[0]
      } else {
        target = spec.files.find((f) => {
          const expected = f.label.toLowerCase()
          if (name === expected) return true
          if (expected.endsWith('.txt') && name.endsWith('.txt')) return true
          if (expected.endsWith('.onnx') && name.endsWith('.onnx')) return true
          return false
        })
      }

      if (!target) continue
      const destPath = join(this.modelsDir, target.relativePath)
      await mkdir(join(destPath, '..'), { recursive: true })
      await copyFile(filePath, destPath)
      importedCount++
    }

    if (importedCount === 0) {
      return { ok: false, message: `未匹配到有效文件，需要：${spec.files.map((f) => f.label).join('、')}` }
    }
    return { ok: true, message: `已导入 ${importedCount} 个文件` }
  }

  async openModelsDir(): Promise<void> {
    await mkdir(this.modelsDir, { recursive: true })
    await shell.openPath(this.modelsDir)
  }
}

export const meetingModelService = new MeetingModelService()

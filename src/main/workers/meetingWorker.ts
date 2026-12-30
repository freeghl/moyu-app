import { readFile } from 'node:fs/promises'
import os from 'node:os'
import { stripSenseVoiceTags } from '@shared/meeting'

interface ModelPaths {
  senseVoiceModel: string
  senseVoiceTokens: string
  sileroVad: string
  pyannoteSeg: string
  speakerEmbedding: string
}

interface OfflineStreamLike {
  acceptWaveform(obj: { samples: Float32Array; sampleRate: number }): void
}

interface OfflineRecognizerLike {
  createStream(): OfflineStreamLike
  decode(stream: OfflineStreamLike): void
  getResult(stream: OfflineStreamLike): { text?: string }
}

interface VadLike {
  acceptWaveform(samples: Float32Array): void
  isEmpty(): boolean
  isDetected(): boolean
  front(enableExternalBuffer?: boolean): { samples: Float32Array; start: number }
  pop(): void
  flush(): void
  reset(): void
}

interface DiarizationSegmentLike {
  start: number
  end: number
  speaker: number
}

interface OfflineSpeakerDiarizationLike {
  sampleRate: number
  process(samples: Float32Array): DiarizationSegmentLike[]
}

interface SherpaOnnxModule {
  OfflineRecognizer: new (config: Record<string, unknown>) => OfflineRecognizerLike
  Vad: new (config: Record<string, unknown>, bufferSizeInSeconds: number) => VadLike
  OfflineSpeakerDiarization: new (config: Record<string, unknown>) => OfflineSpeakerDiarizationLike
}

type WorkerInbound =
  | { type: 'live-start'; meetingId: string; paths: ModelPaths }
  | { type: 'live-chunk'; meetingId: string; pcm16: Uint8Array }
  | { type: 'live-stop'; meetingId: string }
  | {
      type: 'process-file'
      meetingId: string
      wavPath: string
      paths: ModelPaths
      enableDiarization: boolean
      numSpeakers?: number
    }

const SAMPLE_RATE = 16000
const VAD_WINDOW_SIZE = 512
const CPU_THREADS = Math.max(1, Math.min(4, os.cpus().length))

let sherpaModule: SherpaOnnxModule | null = null
let recognizer: OfflineRecognizerLike | null = null
let recognizerKey = ''
let liveVad: VadLike | null = null
let liveVadModelPath = ''
let liveMeetingId = ''
let liveSeq = 0
let liveTotalSamples = 0
let livePendingSamples: number[] = []
let liveSpeakingBuffer: Float32Array = new Float32Array(0)
let liveSpeakingStartSample = 0
let liveWasSpeaking = false
let liveLastPreviewAt = 0
let livePartialId = ''

function post(payload: Record<string, unknown>): void {
  process.parentPort.postMessage(payload)
}

function getSherpa(): SherpaOnnxModule {
  if (!sherpaModule) {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    sherpaModule = require('sherpa-onnx-node') as SherpaOnnxModule
  }
  return sherpaModule
}

function ensureRecognizer(paths: ModelPaths): OfflineRecognizerLike {
  const key = `${paths.senseVoiceModel}|${paths.senseVoiceTokens}`
  if (recognizer && recognizerKey === key) return recognizer
  const sherpa = getSherpa()
  recognizer = new sherpa.OfflineRecognizer({
    featConfig: {
      sampleRate: SAMPLE_RATE,
      featureDim: 80
    },
    modelConfig: {
      senseVoice: {
        model: paths.senseVoiceModel,
        language: 'auto',
        useInverseTextNormalization: 1
      },
      tokens: paths.senseVoiceTokens,
      numThreads: CPU_THREADS,
      provider: 'cpu',
      debug: 0
    }
  })
  recognizerKey = key
  return recognizer
}

function ensureLiveVad(sileroVadPath: string): VadLike {
  if (!liveVad || liveVadModelPath !== sileroVadPath) {
    const sherpa = getSherpa()
    liveVad = new sherpa.Vad(
      {
        sileroVad: {
          model: sileroVadPath,
          threshold: 0.5,
          minSilenceDuration: 0.5,
          minSpeechDuration: 0.25,
          windowSize: VAD_WINDOW_SIZE,
          maxSpeechDuration: 20
        },
        sampleRate: SAMPLE_RATE,
        numThreads: 1,
        provider: 'cpu',
        debug: 0
      },
      60
    )
    liveVadModelPath = sileroVadPath
  }
  liveVad.reset()
  return liveVad
}

function decodeSamples(rec: OfflineRecognizerLike, samples: Float32Array): string {
  if (samples.length < SAMPLE_RATE * 0.15) return ''
  const stream = rec.createStream()
  stream.acceptWaveform({ samples, sampleRate: SAMPLE_RATE })
  rec.decode(stream)
  const result = rec.getResult(stream)
  return stripSenseVoiceTags(result.text ?? '')
}

function pcm16ToFloat32(bytes: Uint8Array): Float32Array {
  const byteOffset = bytes.byteOffset
  const len = Math.floor(bytes.byteLength / 2)
  const view = new DataView(bytes.buffer, byteOffset, len * 2)
  const out = new Float32Array(len)
  for (let i = 0; i < len; i++) {
    out[i] = view.getInt16(i * 2, true) / 32768
  }
  return out
}

function appendFloat32(a: Float32Array, b: Float32Array): Float32Array {
  if (a.length === 0) return b.slice()
  const maxLen = SAMPLE_RATE * 16
  const combined = new Float32Array(a.length + b.length)
  combined.set(a, 0)
  combined.set(b, a.length)
  return combined.length > maxLen ? combined.subarray(combined.length - maxLen).slice() : combined
}

/** Pure JS 16-bit mono PCM WAV parser (avoids native path encoding issues on Windows) */
async function readWavPcm16Mono(wavPath: string): Promise<Float32Array> {
  const buf = await readFile(wavPath)
  if (buf.length < 44) {
    throw new Error('音频文件过短或为空')
  }
  if (buf.toString('ascii', 0, 4) !== 'RIFF' || buf.toString('ascii', 8, 12) !== 'WAVE') {
    throw new Error('不支持的音频格式（仅支持 PCM WAV）')
  }

  let offset = 12
  let channels = 1
  let bitsPerSample = 16
  let dataOffset = -1
  let dataSize = 0

  while (offset + 8 <= buf.length) {
    const chunkId = buf.toString('ascii', offset, offset + 4)
    const chunkSize = buf.readUInt32LE(offset + 4)
    const payloadOffset = offset + 8

    if (chunkId === 'fmt ' && chunkSize >= 16) {
      channels = buf.readUInt16LE(payloadOffset + 2)
      bitsPerSample = buf.readUInt16LE(payloadOffset + 14)
    } else if (chunkId === 'data') {
      dataOffset = payloadOffset
      dataSize = Math.min(chunkSize, buf.length - payloadOffset)
      break
    }

    offset = payloadOffset + chunkSize + (chunkSize % 2)
  }

  if (dataOffset === -1 || dataSize <= 0) {
    throw new Error('音频文件中未找到有效的音频数据')
  }
  if (bitsPerSample !== 16) {
    throw new Error(`仅支持 16-bit PCM WAV，当前为 ${bitsPerSample}-bit`)
  }

  const frameSize = 2 * channels
  const frameCount = Math.floor(dataSize / frameSize)
  const samples = new Float32Array(frameCount)
  for (let i = 0; i < frameCount; i++) {
    let sum = 0
    for (let ch = 0; ch < channels; ch++) {
      sum += buf.readInt16LE(dataOffset + i * frameSize + ch * 2) / 32768
    }
    samples[i] = sum / channels
  }
  return samples
}

function drainLiveVad(rec: OfflineRecognizerLike, vad: VadLike, meetingId: string): void {
  while (!vad.isEmpty()) {
    const seg = vad.front(false)
    vad.pop()
    const text = decodeSamples(rec, seg.samples)
    if (!text) continue
    const start = seg.start / SAMPLE_RATE
    const end = (seg.start + seg.samples.length) / SAMPLE_RATE
    const id = livePartialId || `live-${++liveSeq}`
    livePartialId = ''
    liveSpeakingBuffer = new Float32Array(0)
    liveWasSpeaking = false
    post({
      type: 'live-caption',
      meetingId,
      id,
      start,
      end,
      text,
      isFinal: true
    })
  }
}

function handleLiveStart(msg: Extract<WorkerInbound, { type: 'live-start' }>): void {
  liveMeetingId = msg.meetingId
  liveSeq = 0
  liveTotalSamples = 0
  livePendingSamples = []
  liveSpeakingBuffer = new Float32Array(0)
  liveSpeakingStartSample = 0
  liveWasSpeaking = false
  liveLastPreviewAt = 0
  livePartialId = ''
  ensureRecognizer(msg.paths)
  ensureLiveVad(msg.paths.sileroVad)
}

function handleLiveChunk(msg: Extract<WorkerInbound, { type: 'live-chunk' }>): void {
  if (msg.meetingId !== liveMeetingId || !recognizer || !liveVad) return
  const chunk = pcm16ToFloat32(msg.pcm16)
  for (let i = 0; i < chunk.length; i++) livePendingSamples.push(chunk[i])

  while (livePendingSamples.length >= VAD_WINDOW_SIZE) {
    const windowArr = new Float32Array(livePendingSamples.splice(0, VAD_WINDOW_SIZE))
    const windowStart = liveTotalSamples
    liveTotalSamples += VAD_WINDOW_SIZE
    liveVad.acceptWaveform(windowArr)

    const detected = liveVad.isDetected()
    if (detected) {
      if (!liveWasSpeaking) {
        liveWasSpeaking = true
        liveSpeakingStartSample = windowStart
        liveSpeakingBuffer = new Float32Array(0)
        livePartialId = `live-${++liveSeq}`
      }
      liveSpeakingBuffer = appendFloat32(liveSpeakingBuffer, windowArr)
    }

    drainLiveVad(recognizer, liveVad, msg.meetingId)
  }

  // Emit throttled streaming preview while speaker hasn't paused yet
  const now = Date.now()
  if (
    liveWasSpeaking &&
    liveSpeakingBuffer.length >= SAMPLE_RATE * 1.4 &&
    now - liveLastPreviewAt >= 1500
  ) {
    liveLastPreviewAt = now
    const text = decodeSamples(recognizer, liveSpeakingBuffer)
    if (text) {
      post({
        type: 'live-caption',
        meetingId: msg.meetingId,
        id: livePartialId || `live-${++liveSeq}`,
        start: liveSpeakingStartSample / SAMPLE_RATE,
        end: (liveSpeakingStartSample + liveSpeakingBuffer.length) / SAMPLE_RATE,
        text,
        isFinal: false
      })
    }
  }
}

function handleLiveStop(msg: Extract<WorkerInbound, { type: 'live-stop' }>): void {
  if (msg.meetingId === liveMeetingId && recognizer && liveVad) {
    if (livePendingSamples.length > 0) {
      const padded = new Float32Array(VAD_WINDOW_SIZE)
      for (let i = 0; i < Math.min(livePendingSamples.length, VAD_WINDOW_SIZE); i++) {
        padded[i] = livePendingSamples[i]
      }
      livePendingSamples = []
      liveVad.acceptWaveform(padded)
    }
    liveVad.flush()
    drainLiveVad(recognizer, liveVad, msg.meetingId)
    liveVad.reset()
  }
  liveMeetingId = ''
  liveSpeakingBuffer = new Float32Array(0)
  liveWasSpeaking = false
  livePartialId = ''
  post({ type: 'live-stopped', meetingId: msg.meetingId })
}

interface NormalizedTurn {
  start: number
  end: number
  speakerId: string
}

function mergeAndSplitTurns(raw: DiarizationSegmentLike[]): NormalizedTurn[] {
  const sorted = [...raw]
    .filter((s) => Number.isFinite(s.start) && Number.isFinite(s.end) && s.end - s.start >= 0.2)
    .sort((a, b) => a.start - b.start)

  const merged: NormalizedTurn[] = []
  for (const seg of sorted) {
    const speakerId = String(seg.speaker)
    const prev = merged[merged.length - 1]
    if (
      prev &&
      prev.speakerId === speakerId &&
      seg.start - prev.end < 0.8 &&
      seg.end - prev.start <= 25
    ) {
      prev.end = Math.max(prev.end, seg.end)
    } else {
      merged.push({ start: seg.start, end: seg.end, speakerId })
    }
  }

  // Split overly long single-speaker segments so SenseVoice stays fast & accurate
  const finalTurns: NormalizedTurn[] = []
  for (const turn of merged) {
    const duration = turn.end - turn.start
    if (duration <= 28) {
      finalTurns.push(turn)
      continue
    }
    const maxChunk = 24
    let cursor = turn.start
    while (cursor < turn.end) {
      const nextEnd = Math.min(turn.end, cursor + maxChunk)
      if (nextEnd - cursor >= 0.25) {
        finalTurns.push({ start: cursor, end: nextEnd, speakerId: turn.speakerId })
      }
      cursor = nextEnd
    }
  }
  return finalTurns
}

async function handleProcessFile(msg: Extract<WorkerInbound, { type: 'process-file' }>): Promise<void> {
  const { meetingId, wavPath, paths, enableDiarization, numSpeakers } = msg

  try {
    post({
      type: 'job-progress',
      meetingId,
      stage: 'loading',
      percent: 5,
      message: '正在读取音频与加载识别模型...'
    })

    const samples = await readWavPcm16Mono(wavPath)
    const durationSec = samples.length / SAMPLE_RATE
    if (durationSec < 0.2) {
      post({
        type: 'process-done',
        meetingId,
        durationSec,
        segments: [],
        speakerIds: []
      })
      return
    }

    const rec = ensureRecognizer(paths)
    const sherpa = getSherpa()
    let turns: NormalizedTurn[] = []

    if (enableDiarization) {
      post({
        type: 'job-progress',
        meetingId,
        stage: 'diarizing',
        percent: 15,
        message: '正在分析说话人声纹（较长音频可能需要数十秒）...'
      })

      let diarizer: OfflineSpeakerDiarizationLike | null = new sherpa.OfflineSpeakerDiarization({
        segmentation: {
          pyannote: {
            model: paths.pyannoteSeg
          },
          numThreads: CPU_THREADS,
          provider: 'cpu',
          debug: 0
        },
        embedding: {
          model: paths.speakerEmbedding,
          numThreads: CPU_THREADS,
          provider: 'cpu',
          debug: 0
        },
        clustering: {
          numClusters: numSpeakers && numSpeakers > 0 ? Math.floor(numSpeakers) : -1,
          threshold: 0.55
        },
        minDurationOn: 0.3,
        minDurationOff: 0.4
      })

      const rawSegments = diarizer.process(samples)
      // Release diarizer immediately to keep idle memory footprint low
      diarizer = null
      turns = mergeAndSplitTurns(rawSegments)

      post({
        type: 'job-progress',
        meetingId,
        stage: 'transcribing',
        percent: 52,
        message: `声纹分离完成（共 ${turns.length} 个发言片段），正在高精度转写...`
      })
    } else {
      post({
        type: 'job-progress',
        meetingId,
        stage: 'transcribing',
        percent: 25,
        message: '正在通过 VAD 切分语音片段...'
      })

      const fileVad = new sherpa.Vad(
        {
          sileroVad: {
            model: paths.sileroVad,
            threshold: 0.5,
            minSilenceDuration: 0.5,
            minSpeechDuration: 0.25,
            windowSize: VAD_WINDOW_SIZE,
            maxSpeechDuration: 22
          },
          sampleRate: SAMPLE_RATE,
          numThreads: 1,
          provider: 'cpu',
          debug: 0
        },
        Math.max(60, Math.ceil(durationSec) + 5)
      )

      for (let offset = 0; offset < samples.length; offset += VAD_WINDOW_SIZE) {
        const slice =
          offset + VAD_WINDOW_SIZE <= samples.length
            ? samples.subarray(offset, offset + VAD_WINDOW_SIZE)
            : (() => {
                const padded = new Float32Array(VAD_WINDOW_SIZE)
                padded.set(samples.subarray(offset))
                return padded
              })()
        fileVad.acceptWaveform(slice)
        while (!fileVad.isEmpty()) {
          const seg = fileVad.front(false)
          fileVad.pop()
          turns.push({
            start: seg.start / SAMPLE_RATE,
            end: (seg.start + seg.samples.length) / SAMPLE_RATE,
            speakerId: '0'
          })
        }
      }
      fileVad.flush()
      while (!fileVad.isEmpty()) {
        const seg = fileVad.front(false)
        fileVad.pop()
        turns.push({
          start: seg.start / SAMPLE_RATE,
          end: (seg.start + seg.samples.length) / SAMPLE_RATE,
          speakerId: '0'
        })
      }
    }

    const segments: Array<{ start: number; end: number; speakerId: string; text: string }> = []
    const speakerSet = new Set<string>()
    const basePct = enableDiarization ? 52 : 30
    const spanPct = 98 - basePct

    for (let i = 0; i < turns.length; i++) {
      const turn = turns[i]
      const startSample = Math.max(0, Math.floor((turn.start - 0.1) * SAMPLE_RATE))
      const endSample = Math.min(samples.length, Math.ceil((turn.end + 0.1) * SAMPLE_RATE))
      const clip = samples.subarray(startSample, endSample)
      const text = decodeSamples(rec, clip)

      if (text) {
        segments.push({
          start: Number(turn.start.toFixed(2)),
          end: Number(turn.end.toFixed(2)),
          speakerId: turn.speakerId,
          text
        })
        speakerSet.add(turn.speakerId)
      }

      if (i % 2 === 0 || i === turns.length - 1) {
        const percent = Math.min(98, Math.round(basePct + ((i + 1) / Math.max(1, turns.length)) * spanPct))
        post({
          type: 'job-progress',
          meetingId,
          stage: 'transcribing',
          percent,
          message: `正在转写第 ${i + 1}/${turns.length} 段...`
        })
      }
    }

    const speakerIds = Array.from(speakerSet).sort((a, b) => Number(a) - Number(b))
    post({
      type: 'process-done',
      meetingId,
      durationSec,
      segments,
      speakerIds
    })
  } catch (error) {
    post({
      type: 'process-error',
      meetingId,
      error: error instanceof Error ? error.message : String(error)
    })
  }
}

process.parentPort.on('message', (event) => {
  const msg = event.data as WorkerInbound | undefined
  if (!msg || typeof msg !== 'object') return

  try {
    switch (msg.type) {
      case 'live-start':
        handleLiveStart(msg)
        break
      case 'live-chunk':
        handleLiveChunk(msg)
        break
      case 'live-stop':
        handleLiveStop(msg)
        break
      case 'process-file':
        void handleProcessFile(msg)
        break
    }
  } catch (error) {
    const errText = error instanceof Error ? error.message : String(error)
    if ('meetingId' in msg && msg.meetingId) {
      post({
        type: 'process-error',
        meetingId: msg.meetingId,
        error: errText
      })
    }
  }
})

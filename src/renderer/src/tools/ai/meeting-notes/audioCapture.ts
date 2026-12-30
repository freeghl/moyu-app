import type { MeetingAudioSource } from '@shared/meeting'

const TARGET_SAMPLE_RATE = 16000
const CHUNK_SAMPLES = 6400 // ~400ms at 16kHz

const WORKLET_CODE = `
class PcmCaptureProcessor extends AudioWorkletProcessor {
  constructor() {
    super()
    this._buffer = new Float32Array(${CHUNK_SAMPLES})
    this._offset = 0
  }
  process(inputs) {
    const input = inputs[0]
    if (!input || !input[0]) return true
    const channel = input[0]
    for (let i = 0; i < channel.length; i++) {
      this._buffer[this._offset++] = channel[i]
      if (this._offset >= this._buffer.length) {
        const out = new Float32Array(this._buffer)
        this.port.postMessage(out, [out.buffer])
        this._offset = 0
      }
    }
    return true
  }
}
registerProcessor('moyu-pcm-capture', PcmCaptureProcessor)
`

function float32ToInt16Buffer(samples: Float32Array): { buffer: ArrayBuffer; rms: number } {
  const int16 = new Int16Array(samples.length)
  let sumSq = 0
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]))
    sumSq += s * s
    int16[i] = s < 0 ? Math.round(s * 32768) : Math.round(s * 32767)
  }
  const rms = Math.min(1, Math.sqrt(sumSq / Math.max(1, samples.length)) * 3.5)
  return { buffer: int16.buffer, rms }
}

export interface LiveCaptureCallbacks {
  onChunk: (pcm16: ArrayBuffer) => void
  onLevel: (level: number) => void
  onWarning?: (message: string) => void
}

export class LiveMeetingCapture {
  private audioCtx: AudioContext | null = null
  private streams: MediaStream[] = []
  private workletNode: AudioWorkletNode | null = null
  private scriptNode: ScriptProcessorNode | null = null
  private muteGain: GainNode | null = null
  private workletUrl: string | null = null
  private stopped = false

  async start(source: MeetingAudioSource, callbacks: LiveCaptureCallbacks): Promise<void> {
    this.stopped = false
    const wantMic = source === 'mic' || source === 'both'
    const wantSystem = source === 'system' || source === 'both'

    const micPromise = wantMic
      ? navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true
          }
        })
      : Promise.resolve<MediaStream | null>(null)

    const sysPromise = wantSystem
      ? navigator.mediaDevices.getDisplayMedia({
          video: true,
          audio: true
        })
      : Promise.resolve<MediaStream | null>(null)

    let micStream: MediaStream | null = null
    let sysStream: MediaStream | null = null

    try {
      micStream = await micPromise
    } catch (err) {
      if (!wantSystem) {
        throw new Error(`无法访问麦克风：${err instanceof Error ? err.message : String(err)}`)
      }
      callbacks.onWarning?.('未获取到麦克风权限，已切换为仅录制系统声音')
    }

    try {
      sysStream = await sysPromise
      if (sysStream) {
        // Stop video tracks immediately; we only need Windows system audio loopback
        for (const track of sysStream.getVideoTracks()) {
          track.stop()
          sysStream.removeTrack(track)
        }
        if (sysStream.getAudioTracks().length === 0) {
          sysStream = null
          if (!micStream) {
            throw new Error('系统声音采集失败：未获取到音频轨道')
          }
          callbacks.onWarning?.('未获取到系统声音，已切换为仅录制麦克风')
        }
      }
    } catch (err) {
      if (!micStream) {
        throw new Error(`无法采集系统声音：${err instanceof Error ? err.message : String(err)}`)
      }
      callbacks.onWarning?.('系统声音采集不可用，已切换为仅录制麦克风')
    }

    if (!micStream && !sysStream) {
      throw new Error('未能获取到任何音频输入源')
    }

    if (this.stopped) {
      for (const s of [micStream, sysStream]) {
        s?.getTracks().forEach((t) => t.stop())
      }
      return
    }

    this.streams = [micStream, sysStream].filter((s): s is MediaStream => Boolean(s))
    const ctx = new AudioContext({ sampleRate: TARGET_SAMPLE_RATE })
    if (ctx.state === 'suspended') {
      await ctx.resume()
    }
    this.audioCtx = ctx

    const mixer = ctx.createGain()
    mixer.gain.value = 1.0

    for (const stream of this.streams) {
      const node = ctx.createMediaStreamSource(stream)
      node.connect(mixer)
    }

    // Keep graph alive silently (never play back mic/loopback to speakers!)
    const mute = ctx.createGain()
    mute.gain.value = 0
    this.muteGain = mute
    mute.connect(ctx.destination)

    const emitFloat32 = (samples: Float32Array): void => {
      if (this.stopped) return
      const { buffer, rms } = float32ToInt16Buffer(samples)
      callbacks.onLevel(rms)
      callbacks.onChunk(buffer)
    }

    try {
      const blob = new Blob([WORKLET_CODE], { type: 'application/javascript' })
      this.workletUrl = URL.createObjectURL(blob)
      await ctx.audioWorklet.addModule(this.workletUrl)
      const worklet = new AudioWorkletNode(ctx, 'moyu-pcm-capture')
      worklet.port.onmessage = (event: MessageEvent<Float32Array>) => {
        if (event.data instanceof Float32Array) {
          emitFloat32(event.data)
        }
      }
      mixer.connect(worklet)
      worklet.connect(mute)
      this.workletNode = worklet
    } catch {
      // Fallback to ScriptProcessorNode
      const processor = ctx.createScriptProcessor(4096, 1, 1)
      let stash: number[] = []
      processor.onaudioprocess = (e) => {
        if (this.stopped) return
        const input = e.inputBuffer.getChannelData(0)
        for (let i = 0; i < input.length; i++) stash.push(input[i])
        while (stash.length >= CHUNK_SAMPLES) {
          const slice = new Float32Array(stash.splice(0, CHUNK_SAMPLES))
          emitFloat32(slice)
        }
      }
      mixer.connect(processor)
      processor.connect(mute)
      this.scriptNode = processor
    }
  }

  async stop(): Promise<void> {
    this.stopped = true
    this.workletNode?.disconnect()
    this.workletNode = null
    this.scriptNode?.disconnect()
    this.scriptNode = null
    this.muteGain?.disconnect()
    this.muteGain = null

    for (const stream of this.streams) {
      stream.getTracks().forEach((track) => track.stop())
    }
    this.streams = []

    if (this.workletUrl) {
      URL.revokeObjectURL(this.workletUrl)
      this.workletUrl = null
    }

    if (this.audioCtx) {
      await this.audioCtx.close().catch(() => undefined)
      this.audioCtx = null
    }
  }
}

/**
 * Decode any browser-supported audio file (wav/mp3/m4a/ogg/webm/flac) into
 * 16kHz mono 16-bit PCM using Chromium's built-in AudioContext (zero ffmpeg).
 */
export async function decodeAudioFileToPcm16(
  file: File
): Promise<{ pcm16: Int16Array; durationSec: number }> {
  const arrayBuffer = await file.arrayBuffer()
  const decodeCtx = new AudioContext()
  let decoded: AudioBuffer
  try {
    decoded = await decodeCtx.decodeAudioData(arrayBuffer)
  } finally {
    await decodeCtx.close().catch(() => undefined)
  }

  const durationSec = decoded.duration
  const targetLength = Math.max(1, Math.ceil(durationSec * TARGET_SAMPLE_RATE))
  const offline = new OfflineAudioContext(1, targetLength, TARGET_SAMPLE_RATE)
  const source = offline.createBufferSource()
  source.buffer = decoded
  source.connect(offline.destination)
  source.start(0)

  const rendered = await offline.startRendering()
  const mono = rendered.getChannelData(0)
  const pcm16 = new Int16Array(mono.length)
  for (let i = 0; i < mono.length; i++) {
    const s = Math.max(-1, Math.min(1, mono[i]))
    pcm16[i] = s < 0 ? Math.round(s * 32768) : Math.round(s * 32767)
  }
  return { pcm16, durationSec }
}

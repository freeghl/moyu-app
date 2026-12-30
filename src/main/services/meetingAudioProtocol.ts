import { protocol } from 'electron'
import { createReadStream } from 'node:fs'
import { stat } from 'node:fs/promises'
import { Readable } from 'node:stream'

export const MEETING_AUDIO_PROTOCOL = 'moyu-meeting'

export function registerMeetingProtocolScheme(): void {
  protocol.registerSchemesAsPrivileged([
    {
      scheme: MEETING_AUDIO_PROTOCOL,
      privileges: {
        standard: true,
        secure: true,
        supportFetchAPI: true,
        stream: true,
        corsEnabled: true
      }
    }
  ])
}

/** 注册只读会议音频协议：moyu-meeting://audio/<meetingId>，支持 HTTP Range 拖动进度 */
export function registerMeetingProtocolHandler(
  resolveAudioPath: (meetingId: string) => string | null
): void {
  protocol.handle(MEETING_AUDIO_PROTOCOL, async (request) => {
    try {
      const url = new URL(request.url)
      if (url.hostname !== 'audio') {
        return new Response('Forbidden', { status: 403 })
      }
      const meetingId = decodeURIComponent(url.pathname.replace(/^\/+/, ''))
      if (!meetingId) {
        return new Response('Bad Request', { status: 400 })
      }

      const audioPath = resolveAudioPath(meetingId)
      if (!audioPath) {
        return new Response('Not Found', { status: 404 })
      }

      const fileStat = await stat(audioPath)
      if (!fileStat.isFile()) {
        return new Response('Not Found', { status: 404 })
      }

      const totalSize = fileStat.size
      const contentType = 'audio/wav'
      const rangeHeader = request.headers.get('range')

      if (rangeHeader) {
        const match = rangeHeader.match(/bytes=(\d*)-(\d*)/)
        if (match) {
          let start: number
          let end: number
          if (!match[1] && match[2]) {
            const suffixLength = Number(match[2])
            start = Math.max(0, totalSize - suffixLength)
            end = totalSize - 1
          } else {
            start = match[1] ? Number(match[1]) : 0
            end = match[2] ? Math.min(Number(match[2]), totalSize - 1) : totalSize - 1
          }

          if (start >= 0 && start <= end && end < totalSize) {
            const chunkSize = end - start + 1
            const nodeStream = createReadStream(audioPath, { start, end })
            const webStream = Readable.toWeb(nodeStream) as ReadableStream
            return new Response(webStream, {
              status: 206,
              headers: {
                'Content-Type': contentType,
                'Content-Length': String(chunkSize),
                'Content-Range': `bytes ${start}-${end}/${totalSize}`,
                'Accept-Ranges': 'bytes'
              }
            })
          }

          return new Response('Range Not Satisfiable', {
            status: 416,
            headers: { 'Content-Range': `bytes */${totalSize}` }
          })
        }
      }

      const nodeStream = createReadStream(audioPath)
      const webStream = Readable.toWeb(nodeStream) as ReadableStream
      return new Response(webStream, {
        status: 200,
        headers: {
          'Content-Type': contentType,
          'Content-Length': String(totalSize),
          'Accept-Ranges': 'bytes'
        }
      })
    } catch {
      return new Response('Not Found', { status: 404 })
    }
  })
}

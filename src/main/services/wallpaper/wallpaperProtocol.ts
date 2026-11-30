import { protocol } from 'electron'
import { createReadStream } from 'fs'
import { stat } from 'fs/promises'
import { extname } from 'path'
import { Readable } from 'stream'
import { resolveInsideDir, WALLPAPER_PROTOCOL } from './wallpaperParser'

const MIME_MAP: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.htm': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.bmp': 'image/bmp',
  '.ico': 'image/x-icon',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.mkv': 'video/x-matroska',
  '.mov': 'video/quicktime',
  '.avi': 'video/x-msvideo',
  '.m4v': 'video/mp4',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
  '.wav': 'audio/wav',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.wasm': 'application/wasm'
}

export function registerWallpaperProtocolScheme(): void {
  protocol.registerSchemesAsPrivileged([
    {
      scheme: WALLPAPER_PROTOCOL,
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

/** 注册只读安全协议：仅允许访问已索引创意工坊目录内的文件 */
export function registerWallpaperProtocolHandler(
  resolveWorkshopItemDir: (workshopId: string) => string | null
): void {
  protocol.handle(WALLPAPER_PROTOCOL, async (request) => {
    try {
      const url = new URL(request.url)
      if (url.hostname !== 'workshop') {
        return new Response('Forbidden', { status: 403 })
      }

      const rawPath = url.pathname.replace(/^\/+/, '')
      const slashIdx = rawPath.indexOf('/')
      if (slashIdx <= 0) {
        return new Response('Bad Request', { status: 400 })
      }

      const workshopId = decodeURIComponent(rawPath.slice(0, slashIdx))
      const relPath = decodeURIComponent(rawPath.slice(slashIdx + 1))
      const itemDir = resolveWorkshopItemDir(workshopId)
      if (!itemDir) {
        return new Response('Not Found', { status: 404 })
      }

      const safeFilePath = resolveInsideDir(itemDir, relPath)
      if (!safeFilePath) {
        return new Response('Forbidden', { status: 403 })
      }

      const fileStat = await stat(safeFilePath)
      if (!fileStat.isFile()) {
        return new Response('Not Found', { status: 404 })
      }

      const contentType = MIME_MAP[extname(safeFilePath).toLowerCase()] ?? 'application/octet-stream'
      const totalSize = fileStat.size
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
            const nodeStream = createReadStream(safeFilePath, { start, end })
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

      const nodeStream = createReadStream(safeFilePath)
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

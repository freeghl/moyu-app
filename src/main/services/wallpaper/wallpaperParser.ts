import { access, readdir, readFile, stat } from 'fs/promises'
import { extname, isAbsolute, join, relative, resolve } from 'path'
import type { WallpaperItem, WallpaperType, WallpaperUserProperty } from '@shared/wallpaper'

const VIDEO_EXTENSIONS = new Set(['.mp4', '.webm', '.mkv', '.mov', '.avi', '.m4v'])
const WEB_EXTENSIONS = new Set(['.html', '.htm'])
const SCENE_EXTENSIONS = new Set(['.json', '.pkg'])
const APP_EXTENSIONS = new Set(['.exe', '.bat', '.cmd', '.msi'])

export const WALLPAPER_PROTOCOL = 'moyu-wallpaper'

interface RawProjectJson {
  title?: unknown
  description?: unknown
  type?: unknown
  file?: unknown
  preview?: unknown
  contentrating?: unknown
  tags?: unknown
  general?: {
    properties?: Record<string, Record<string, unknown>>
  }
}

/** 将相对路径解析为目录内安全绝对路径，防止越权访问 */
export function resolveInsideDir(baseDir: string, relativePath: string): string | null {
  if (!relativePath || typeof relativePath !== 'string') return null
  const normalized = relativePath.replace(/\\/g, '/').replace(/^\/+/, '')
  const resolvedBase = resolve(baseDir)
  const resolvedTarget = resolve(resolvedBase, normalized)
  const rel = relative(resolvedBase, resolvedTarget)
  if (!rel || rel.startsWith('..') || isAbsolute(rel)) return null
  return resolvedTarget
}

export function toWallpaperResourceUrl(workshopId: string, relativeFile: string): string {
  const cleanRel = relativeFile
    .replace(/\\/g, '/')
    .replace(/^\/+/, '')
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/')
  return `${WALLPAPER_PROTOCOL}://workshop/${encodeURIComponent(workshopId)}/${cleanRel}`
}

function classifyWallpaperType(rawType: unknown, entryFile: string): WallpaperType {
  const typeText = typeof rawType === 'string' ? rawType.trim().toLowerCase() : ''
  const ext = extname(entryFile).toLowerCase()

  if (typeText === 'video' || VIDEO_EXTENSIONS.has(ext)) return 'video'
  if (typeText === 'web' || WEB_EXTENSIONS.has(ext)) return 'web'
  if (typeText === 'scene' || SCENE_EXTENSIONS.has(ext)) return 'scene'
  if (typeText === 'application' || APP_EXTENSIONS.has(ext)) return 'application'
  return 'unknown'
}

function parseProperties(raw: RawProjectJson): Record<string, WallpaperUserProperty> {
  const result: Record<string, WallpaperUserProperty> = {}
  const props = raw.general?.properties
  if (!props || typeof props !== 'object') return result

  for (const [key, def] of Object.entries(props)) {
    if (!def || typeof def !== 'object') continue
    const type = typeof def.type === 'string' ? def.type : 'text'
    const text = typeof def.text === 'string' && def.text ? def.text : key
    const options = Array.isArray(def.options)
      ? def.options
          .filter((o): o is { label?: unknown; value?: unknown } => Boolean(o) && typeof o === 'object')
          .map((o) => ({
            label: typeof o.label === 'string' ? o.label : String(o.value ?? ''),
            value: o.value
          }))
      : undefined

    result[key] = {
      key,
      type,
      text,
      value: def.value,
      min: typeof def.min === 'number' ? def.min : undefined,
      max: typeof def.max === 'number' ? def.max : undefined,
      step: typeof def.step === 'number' ? def.step : undefined,
      options
    }
  }
  return result
}

async function fileExists(target: string): Promise<boolean> {
  try {
    await access(target)
    return true
  } catch {
    return false
  }
}

async function parseWallpaperDir(dirPath: string, workshopId: string): Promise<WallpaperItem | null> {
  const projectPath = join(dirPath, 'project.json')
  if (!(await fileExists(projectPath))) return null

  let raw: RawProjectJson
  try {
    const text = await readFile(projectPath, 'utf-8')
    raw = JSON.parse(text) as RawProjectJson
  } catch {
    return null
  }

  const entryFile = typeof raw.file === 'string' ? raw.file : ''
  const entryPath = entryFile ? resolveInsideDir(dirPath, entryFile) : null
  const type = classifyWallpaperType(raw.type, entryFile)

  let supported = false
  let unsupportedReason: string | undefined

  if (type === 'video' || type === 'web') {
    if (entryPath && (await fileExists(entryPath))) {
      supported = true
    } else {
      unsupportedReason = '壁纸入口文件不存在或路径无效'
    }
  } else if (type === 'scene') {
    supported = true
  } else if (type === 'application') {
    unsupportedReason = '出于安全限制，不支持直接运行 Application 类型壁纸'
  } else {
    unsupportedReason = '无法识别的壁纸类型'
  }

  const previewFile = typeof raw.preview === 'string' ? raw.preview : ''
  const previewPath = previewFile ? resolveInsideDir(dirPath, previewFile) : null
  const hasPreview = previewPath ? await fileExists(previewPath) : false

  let updatedAt: number | undefined
  try {
    const info = await stat(projectPath)
    updatedAt = info.mtimeMs
  } catch {
    updatedAt = undefined
  }

  return {
    id: workshopId,
    title: typeof raw.title === 'string' && raw.title.trim() ? raw.title.trim() : `壁纸 ${workshopId}`,
    description: typeof raw.description === 'string' ? raw.description.trim() : '',
    type,
    supported,
    unsupportedReason,
    dirPath,
    entryFile,
    entryPath: entryPath ?? '',
    entryUrl: entryFile && supported ? toWallpaperResourceUrl(workshopId, entryFile) : '',
    previewPath: hasPreview && previewPath ? previewPath : undefined,
    previewUrl: hasPreview && previewFile ? toWallpaperResourceUrl(workshopId, previewFile) : undefined,
    contentRating: typeof raw.contentrating === 'string' ? raw.contentrating : undefined,
    tags: Array.isArray(raw.tags)
      ? raw.tags.filter((t): t is string => typeof t === 'string')
      : [],
    properties: parseProperties(raw),
    updatedAt
  }
}

/** 扫描本地创意工坊 431960 目录（只读，不修改原始资源） */
export async function scanWorkshopDirectory(workshopPath: string): Promise<WallpaperItem[]> {
  const entries = await readdir(workshopPath, { withFileTypes: true })
  const items: WallpaperItem[] = []

  for (const entry of entries) {
    if (!entry.isDirectory()) continue
    const dirPath = join(workshopPath, entry.name)
    const parsed = await parseWallpaperDir(dirPath, entry.name)
    if (parsed) items.push(parsed)
  }

  items.sort((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0))
  return items
}

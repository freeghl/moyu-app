import { execFile } from 'child_process'
import { access, readFile } from 'fs/promises'
import { join, normalize } from 'path'
import { promisify } from 'util'
import type { WallpaperDiscoveryInfo } from '@shared/wallpaper'

const execFileAsync = promisify(execFile)

export const WALLPAPER_ENGINE_APP_ID = '431960'

const REGISTRY_CANDIDATES: Array<{ key: string; valueName: string }> = [
  { key: 'HKCU\\Software\\Valve\\Steam', valueName: 'SteamPath' },
  { key: 'HKCU\\Software\\Valve\\Steam', valueName: 'SteamExe' },
  { key: 'HKLM\\SOFTWARE\\WOW6432Node\\Valve\\Steam', valueName: 'InstallPath' },
  { key: 'HKLM\\SOFTWARE\\Valve\\Steam', valueName: 'InstallPath' }
]

async function exists(targetPath: string): Promise<boolean> {
  try {
    await access(targetPath)
    return true
  } catch {
    return false
  }
}

async function queryRegistryValue(key: string, valueName: string): Promise<string | null> {
  if (process.platform !== 'win32') return null
  try {
    const { stdout } = await execFileAsync('reg', ['query', key, '/v', valueName], {
      windowsHide: true,
      timeout: 3000
    })
    const lines = stdout.split(/\r?\n/)
    for (const line of lines) {
      const match = line.match(/^\s*\S+\s+REG_\w+\s+(.+?)\s*$/)
      if (match?.[1]) {
        return match[1].trim()
      }
    }
  } catch {
    return null
  }
  return null
}

/** 从 Windows 注册表自动识别 Steam 安装目录 */
export async function findSteamPath(): Promise<string | null> {
  for (const candidate of REGISTRY_CANDIDATES) {
    const raw = await queryRegistryValue(candidate.key, candidate.valueName)
    if (!raw) continue

    let dir = normalize(raw.replace(/\//g, '\\'))
    if (dir.toLowerCase().endsWith('.exe')) {
      dir = normalize(join(dir, '..'))
    }
    if (await exists(dir)) return dir
  }

  const fallbackDirs = [
    'C:\\Program Files (x86)\\Steam',
    'C:\\Program Files\\Steam',
    'D:\\Steam',
    'E:\\Steam'
  ]
  for (const dir of fallbackDirs) {
    if (await exists(join(dir, 'steamapps'))) return dir
  }
  return null
}

/** 解析 libraryfolders.vdf 获取全部 Steam 库路径 */
export async function parseSteamLibraryPaths(steamPath: string): Promise<string[]> {
  const libs = new Set<string>([normalize(steamPath)])
  const vdfPath = join(steamPath, 'steamapps', 'libraryfolders.vdf')

  try {
    const content = await readFile(vdfPath, 'utf-8')
    const pathMatches = content.matchAll(/"path"\s+"([^"]+)"/gi)
    for (const match of pathMatches) {
      const parsed = normalize(match[1].replace(/\\\\/g, '\\'))
      if (parsed && (await exists(parsed))) {
        libs.add(parsed)
      }
    }

    // 兼容旧版数字键格式的 libraryfolders.vdf
    const legacyMatches = content.matchAll(/"\d+"\s+"([A-Za-z]:[^"]+)"/g)
    for (const match of legacyMatches) {
      const parsed = normalize(match[1].replace(/\\\\/g, '\\'))
      if (parsed && (await exists(parsed))) {
        libs.add(parsed)
      }
    }
  } catch {
    // 忽略 VDF 读取失败，保留主 Steam 目录
  }

  return Array.from(libs)
}

async function resolveManualWorkshopPath(selectedPath: string): Promise<string> {
  const candidates = [
    selectedPath,
    join(selectedPath, WALLPAPER_ENGINE_APP_ID),
    join(selectedPath, 'content', WALLPAPER_ENGINE_APP_ID),
    join(selectedPath, 'workshop', 'content', WALLPAPER_ENGINE_APP_ID),
    join(selectedPath, 'steamapps', 'workshop', 'content', WALLPAPER_ENGINE_APP_ID)
  ]
  for (const candidate of candidates) {
    if (await exists(candidate)) return normalize(candidate)
  }
  return normalize(selectedPath)
}

/** 自动发现 Steam、431960 创意工坊目录与本机 Wallpaper Engine 可执行文件 */
export async function discoverWallpaperEnvironment(
  manualWorkshopPath?: string | null
): Promise<WallpaperDiscoveryInfo> {
  if (manualWorkshopPath && (await exists(manualWorkshopPath))) {
    const resolvedWorkshop = await resolveManualWorkshopPath(manualWorkshopPath)
    const steamPath = await findSteamPath()
    const libraryPaths = steamPath ? await parseSteamLibraryPaths(steamPath) : []
    const wallpaperEngineExe = await findWallpaperEngineExe(libraryPaths)
    return {
      steamPath,
      libraryPaths,
      workshopPath: resolvedWorkshop,
      wallpaperEngineExe,
      source: 'manual'
    }
  }

  const steamPath = await findSteamPath()
  if (!steamPath) {
    return {
      steamPath: null,
      libraryPaths: [],
      workshopPath: null,
      wallpaperEngineExe: null,
      source: 'none'
    }
  }

  const libraryPaths = await parseSteamLibraryPaths(steamPath)
  let workshopPath: string | null = null

  for (const lib of libraryPaths) {
    const candidate = join(lib, 'steamapps', 'workshop', 'content', WALLPAPER_ENGINE_APP_ID)
    if (await exists(candidate)) {
      workshopPath = candidate
      break
    }
  }

  const wallpaperEngineExe = await findWallpaperEngineExe(libraryPaths)

  return {
    steamPath,
    libraryPaths,
    workshopPath,
    wallpaperEngineExe,
    source: workshopPath ? 'auto' : 'none'
  }
}

async function findWallpaperEngineExe(libraryPaths: string[]): Promise<string | null> {
  for (const lib of libraryPaths) {
    const base = join(lib, 'steamapps', 'common', 'wallpaper_engine')
    for (const exeName of ['wallpaper64.exe', 'wallpaper32.exe']) {
      const candidate = join(base, exeName)
      if (await exists(candidate)) return candidate
    }
  }
  return null
}

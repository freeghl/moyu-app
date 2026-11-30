import { app } from 'electron'
import { mkdir, readFile, writeFile } from 'fs/promises'
import { dirname, join } from 'path'
import type { WallpaperItem, WallpaperState } from '@shared/wallpaper'

function createDefaultState(): WallpaperState {
  return {
    discovery: {
      steamPath: null,
      libraryPaths: [],
      workshopPath: null,
      wallpaperEngineExe: null,
      source: 'none'
    },
    items: [],
    favorites: [],
    activeId: null,
    userProperties: {},
    playback: {
      muted: true,
      volume: 30,
      paused: false,
      fit: 'cover',
      pauseOnMinimize: true,
      cropX: 50,
      cropY: 50,
      cropZoom: 100,
      opacity: 85,
      blur: 0
    },
    lastScannedAt: null
  }
}

export class WallpaperStore {
  private state: WallpaperState = createDefaultState()
  private loaded = false

  private getConfigPath(): string {
    return join(app.getPath('userData'), 'wallpaper-config.json')
  }

  async load(): Promise<WallpaperState> {
    if (this.loaded) return this.state
    this.loaded = true

    try {
      const raw = await readFile(this.getConfigPath(), 'utf-8')
      const parsed = JSON.parse(raw) as Partial<WallpaperState>
      const defaults = createDefaultState()

      this.state = {
        discovery: parsed.discovery ?? defaults.discovery,
        items: Array.isArray(parsed.items) ? parsed.items : [],
        favorites: Array.isArray(parsed.favorites) ? parsed.favorites : [],
        activeId: typeof parsed.activeId === 'string' ? parsed.activeId : null,
        userProperties:
          parsed.userProperties && typeof parsed.userProperties === 'object'
            ? parsed.userProperties
            : {},
        playback: {
          ...defaults.playback,
          ...(parsed.playback ?? {})
        },
        lastScannedAt: typeof parsed.lastScannedAt === 'number' ? parsed.lastScannedAt : null
      }
    } catch {
      this.state = createDefaultState()
    }

    return this.state
  }

  getState(): WallpaperState {
    return this.state
  }

  findItem(id: string | null): WallpaperItem | undefined {
    if (!id) return undefined
    return this.state.items.find((item) => item.id === id)
  }

  resolveItemDir(id: string): string | null {
    const item = this.findItem(id)
    return item?.dirPath ?? null
  }

  async update(mutator: (draft: WallpaperState) => void): Promise<WallpaperState> {
    await this.load()
    mutator(this.state)
    await this.persist()
    return this.state
  }

  private async persist(): Promise<void> {
    const configPath = this.getConfigPath()
    await mkdir(dirname(configPath), { recursive: true })
    await writeFile(configPath, JSON.stringify(this.state, null, 2), 'utf-8')
  }
}

export const wallpaperStore = new WallpaperStore()

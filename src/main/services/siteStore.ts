import { randomUUID } from 'node:crypto'
import { readFile, rename, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { app } from 'electron'
import { defaultSites, type Site } from '@shared/cookieSync'

function normalizeUrl(value: unknown): string | undefined {
  if (typeof value !== 'string') return
  const address = value.trim()
  if (!/^https:\/\//i.test(address) || !URL.canParse(address)) return
  const url = new URL(address)
  if (!url.username && !url.password) return url.href
}

function isSavedSite(value: unknown): value is Site {
  if (!value || typeof value !== 'object') return false
  const site = value as Partial<Site>
  return typeof site.id === 'string' && typeof site.name === 'string' && Boolean(normalizeUrl(site.url))
}

class SiteStore {
  private sites?: Promise<Site[]>

  private get filePath(): string {
    return join(app.getPath('userData'), 'sites.json')
  }

  /** 旧版本使用的文件名，用于平滑迁移 */
  private get legacyPath(): string {
    return join(app.getPath('userData'), 'moyu-sites.json')
  }

  list(): Promise<Site[]> {
    this.sites ??= this.load().catch((error) => {
      this.sites = undefined
      throw error
    })
    return this.sites
  }

  private async load(): Promise<Site[]> {
    const saved = await this.readFrom(this.filePath)
    if (saved) return saved

    // 首次运行新文件名时，把旧文件里的站点接过来
    const legacy = await this.readFrom(this.legacyPath)
    if (!legacy) return [...defaultSites]

    await this.persist(legacy).catch(() => undefined)
    return legacy
  }

  private async readFrom(path: string): Promise<Site[] | undefined> {
    try {
      const saved: unknown = JSON.parse(await readFile(path, 'utf8'))
      return Array.isArray(saved) && saved.every(isSavedSite) ? saved : undefined
    } catch {
      // 文件不存在或内容损坏都回退默认值，不把错误抛给界面
      return undefined
    }
  }

  private async persist(sites: Site[]): Promise<void> {
    const destination = this.filePath
    const temporary = `${destination}.${randomUUID()}.tmp`
    try {
      await writeFile(temporary, JSON.stringify(sites, null, 2), { flag: 'wx' })
      await rename(temporary, destination)
      this.sites = Promise.resolve(sites)
    } finally {
      await rm(temporary, { force: true }).catch(() => undefined)
    }
  }
}

export const siteStore = new SiteStore()

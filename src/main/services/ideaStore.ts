import { randomUUID } from 'node:crypto'
import { copyFile, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { app } from 'electron'
import {
  extractIdeaTags,
  type IdeaColor,
  type IdeaCreateInput,
  type IdeaItem,
  type IdeaStatus,
  type IdeaUpdateInput
} from '@shared/idea'

const VALID_STATUSES: readonly IdeaStatus[] = ['spark', 'active', 'done', 'archived']
const VALID_COLORS: readonly IdeaColor[] = ['default', 'indigo', 'emerald', 'amber', 'rose']

export function normalizeIdeaStatus(value: unknown, fallback: IdeaStatus = 'spark'): IdeaStatus {
  return typeof value === 'string' && VALID_STATUSES.includes(value as IdeaStatus)
    ? (value as IdeaStatus)
    : fallback
}

export function normalizeIdeaColor(value: unknown, fallback: IdeaColor = 'default'): IdeaColor {
  return typeof value === 'string' && VALID_COLORS.includes(value as IdeaColor)
    ? (value as IdeaColor)
    : fallback
}

function sortIdeas(items: IdeaItem[]): IdeaItem[] {
  return [...items].sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1
    return b.createdAt - a.createdAt
  })
}

function normalizeIdeaItem(raw: unknown): IdeaItem | null {
  if (!raw || typeof raw !== 'object') return null
  const record = raw as Record<string, unknown>
  if (typeof record.id !== 'string' || !record.id.trim()) return null
  if (typeof record.content !== 'string') return null
  const content = record.content.trim()
  if (!content) return null

  const createdAt =
    typeof record.createdAt === 'number' && Number.isFinite(record.createdAt)
      ? record.createdAt
      : Date.now()
  const updatedAt =
    typeof record.updatedAt === 'number' && Number.isFinite(record.updatedAt)
      ? record.updatedAt
      : createdAt
  const tags = Array.isArray(record.tags)
    ? record.tags
        .filter((tag): tag is string => typeof tag === 'string' && tag.trim().length > 0)
        .slice(0, 8)
    : extractIdeaTags(content)

  const aiNote =
    typeof record.aiNote === 'string' && record.aiNote.trim().length > 0
      ? record.aiNote.trim()
      : undefined

  return {
    id: record.id,
    content,
    tags,
    pinned: Boolean(record.pinned),
    status: normalizeIdeaStatus(record.status),
    color: normalizeIdeaColor(record.color),
    ...(aiNote ? { aiNote } : {}),
    createdAt,
    updatedAt
  }
}

function normalizeIdeas(raw: unknown): IdeaItem[] {
  if (!Array.isArray(raw)) return []
  const normalized: IdeaItem[] = []
  for (const entry of raw) {
    const item = normalizeIdeaItem(entry)
    if (item) normalized.push(item)
  }
  return sortIdeas(normalized)
}

class IdeaStore {
  private state?: Promise<IdeaItem[]>
  private writes: Promise<unknown> = Promise.resolve()
  private listeners = new Set<(items: IdeaItem[]) => void>()

  subscribe(listener: (items: IdeaItem[]) => void): () => void {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  private notify(items: IdeaItem[]): void {
    for (const listener of this.listeners) {
      try {
        listener(items)
      } catch {
        // 单个订阅者异常不影响其他监听者
      }
    }
  }

  private get filePath(): string {
    return join(app.getPath('userData'), 'ideas.json')
  }

  list(): Promise<IdeaItem[]> {
    return this.writes.then(() => this.read())
  }

  add(input: IdeaCreateInput): Promise<IdeaItem> {
    const content = input.content.trim()
    if (!content) {
      return Promise.reject(new Error('灵感内容不能为空'))
    }

    const requestedId =
      typeof input.id === 'string' && input.id.trim().length > 0 && input.id.trim().length <= 80
        ? input.id.trim()
        : ''

    const run = this.writes.then(async () => {
      const current = await this.read()
      if (requestedId) {
        const existing = current.find((item) => item.id === requestedId)
        if (existing) return existing
      }

      const now = Date.now()
      const createdAt =
        typeof input.createdAt === 'number' && Number.isFinite(input.createdAt)
          ? input.createdAt
          : now
      const updatedAt =
        typeof input.updatedAt === 'number' && Number.isFinite(input.updatedAt)
          ? Math.max(createdAt, input.updatedAt)
          : createdAt
      const aiNote =
        typeof input.aiNote === 'string' && input.aiNote.trim().length > 0
          ? input.aiNote.trim()
          : undefined

      const item: IdeaItem = {
        id: requestedId || randomUUID(),
        content,
        tags: extractIdeaTags(content),
        pinned: Boolean(input.pinned),
        status: normalizeIdeaStatus(input.status),
        color: normalizeIdeaColor(input.color),
        ...(aiNote ? { aiNote } : {}),
        createdAt,
        updatedAt
      }
      const next = sortIdeas([item, ...current])
      await this.persist(next)
      this.state = Promise.resolve(next)
      this.notify(next)
      return item
    })

    this.writes = run.then(
      () => undefined,
      () => undefined
    )
    return run
  }

  update(input: IdeaUpdateInput): Promise<IdeaItem | null> {
    const run = this.writes.then(async () => {
      const current = await this.read()
      const index = current.findIndex((item) => item.id === input.id)
      if (index === -1) return null

      const existing = current[index]
      let nextContent = existing.content
      let nextTags = existing.tags

      if (typeof input.content === 'string') {
        const trimmed = input.content.trim()
        if (!trimmed) {
          throw new Error('灵感内容不能为空')
        }
        nextContent = trimmed
        nextTags = extractIdeaTags(trimmed)
      }

      let nextAiNote = existing.aiNote
      if (typeof input.aiNote === 'string') {
        const trimmedNote = input.aiNote.trim()
        nextAiNote = trimmedNote || undefined
      }

      const updated: IdeaItem = {
        id: existing.id,
        content: nextContent,
        tags: nextTags,
        pinned: typeof input.pinned === 'boolean' ? input.pinned : existing.pinned,
        status: input.status !== undefined ? normalizeIdeaStatus(input.status, existing.status) : existing.status,
        color: input.color !== undefined ? normalizeIdeaColor(input.color, existing.color) : existing.color,
        ...(nextAiNote ? { aiNote: nextAiNote } : {}),
        createdAt: existing.createdAt,
        updatedAt: Date.now()
      }

      const nextList = sortIdeas(current.map((item, idx) => (idx === index ? updated : item)))
      await this.persist(nextList)
      this.state = Promise.resolve(nextList)
      this.notify(nextList)
      return updated
    })

    this.writes = run.then(
      () => undefined,
      () => undefined
    )
    return run
  }

  delete(id: string): Promise<boolean> {
    const run = this.writes.then(async () => {
      const current = await this.read()
      const next = current.filter((item) => item.id !== id)
      if (next.length === current.length) return false
      await this.persist(next)
      this.state = Promise.resolve(next)
      this.notify(next)
      return true
    })

    this.writes = run.then(
      () => undefined,
      () => undefined
    )
    return run
  }

  private read(): Promise<IdeaItem[]> {
    this.state ??= this.load().catch((error) => {
      this.state = undefined
      throw error
    })
    return this.state
  }

  private async load(): Promise<IdeaItem[]> {
    try {
      const raw: unknown = JSON.parse(await readFile(this.filePath, 'utf8'))
      return normalizeIdeas(raw)
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return []
      await copyFile(this.filePath, `${this.filePath}.broken-${Date.now()}.json`).catch(
        () => undefined
      )
      return []
    }
  }

  private async persist(items: IdeaItem[]): Promise<void> {
    const destination = this.filePath
    const temporary = `${destination}.${randomUUID()}.tmp`
    try {
      await writeFile(temporary, JSON.stringify(items, null, 2), { flag: 'wx' })
      await rename(temporary, destination)
    } finally {
      await rm(temporary, { force: true }).catch(() => undefined)
    }
  }
}

export const ideaStore = new IdeaStore()

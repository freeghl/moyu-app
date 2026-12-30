import { randomUUID } from 'node:crypto'
import { existsSync } from 'node:fs'
import { mkdir, readdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { app } from 'electron'
import {
  defaultSpeakerName,
  speakerColorForId,
  type MeetingRecord,
  type MeetingSegmentPatch,
  type MeetingUpdatePatch
} from '@shared/meeting'

function sortMeetings(items: MeetingRecord[]): MeetingRecord[] {
  return [...items].sort((a, b) => b.createdAt - a.createdAt)
}

function normalizeRecord(raw: unknown): MeetingRecord | null {
  if (!raw || typeof raw !== 'object') return null
  const r = raw as Record<string, unknown>
  if (typeof r.id !== 'string' || !r.id.trim()) return null
  if (typeof r.title !== 'string') return null
  const createdAt = typeof r.createdAt === 'number' && Number.isFinite(r.createdAt) ? r.createdAt : Date.now()
  const updatedAt = typeof r.updatedAt === 'number' && Number.isFinite(r.updatedAt) ? r.updatedAt : createdAt
  const durationSec = typeof r.durationSec === 'number' && Number.isFinite(r.durationSec) ? Math.max(0, r.durationSec) : 0
  const source = r.source === 'both' || r.source === 'mic' || r.source === 'system' || r.source === 'import'
    ? r.source
    : 'both'
  const status = r.status === 'recording' || r.status === 'processing' || r.status === 'ready' || r.status === 'error'
    ? r.status
    : 'ready'

  const speakers: MeetingRecord['speakers'] = {}
  if (r.speakers && typeof r.speakers === 'object') {
    for (const [key, value] of Object.entries(r.speakers as Record<string, unknown>)) {
      if (!value || typeof value !== 'object') continue
      const sv = value as Record<string, unknown>
      speakers[key] = {
        id: typeof sv.id === 'string' ? sv.id : key,
        name: typeof sv.name === 'string' && sv.name.trim() ? sv.name.trim() : defaultSpeakerName(key),
        color: typeof sv.color === 'string' && sv.color ? sv.color : speakerColorForId(key)
      }
    }
  }

  const segments: MeetingRecord['segments'] = []
  if (Array.isArray(r.segments)) {
    for (const entry of r.segments) {
      if (!entry || typeof entry !== 'object') continue
      const seg = entry as Record<string, unknown>
      if (typeof seg.text !== 'string') continue
      segments.push({
        id: typeof seg.id === 'string' && seg.id ? seg.id : randomUUID(),
        start: typeof seg.start === 'number' && Number.isFinite(seg.start) ? Math.max(0, seg.start) : 0,
        end: typeof seg.end === 'number' && Number.isFinite(seg.end) ? Math.max(0, seg.end) : 0,
        speakerId: typeof seg.speakerId === 'string' ? seg.speakerId : '0',
        text: seg.text
      })
    }
  }

  return {
    id: r.id,
    title: r.title,
    createdAt,
    updatedAt,
    durationSec,
    source,
    status: status === 'recording' || status === 'processing' ? 'error' : status,
    ...(typeof r.error === 'string' && r.error
      ? { error: r.error }
      : status === 'recording' || status === 'processing'
        ? { error: '上次任务未完成，可尝试重新识别' }
        : {}),
    hasAudio: Boolean(r.hasAudio),
    speakers,
    segments,
    ...(typeof r.summary === 'string' && r.summary.trim() ? { summary: r.summary } : {})
  }
}

class MeetingStore {
  private loaded = false
  private items: MeetingRecord[] = []
  private writes: Promise<unknown> = Promise.resolve()
  private listeners = new Set<(records: MeetingRecord[]) => void>()

  get baseDir(): string {
    return join(app.getPath('userData'), 'meetings')
  }

  getMeetingDir(id: string): string {
    // Only allow safe id characters to prevent path traversal
    const safeId = id.replace(/[^a-zA-Z0-9_-]/g, '')
    return join(this.baseDir, safeId)
  }

  getAudioPath(id: string): string | null {
    const safeId = id.replace(/[^a-zA-Z0-9_-]/g, '')
    if (!safeId || safeId !== id) return null
    const path = join(this.baseDir, safeId, 'audio.wav')
    return existsSync(path) ? path : null
  }

  prepareAudioPath(id: string): string {
    return join(this.getMeetingDir(id), 'audio.wav')
  }

  subscribe(listener: (records: MeetingRecord[]) => void): () => void {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  private notify(): void {
    const snapshot = [...this.items]
    for (const listener of this.listeners) {
      try {
        listener(snapshot)
      } catch {
        // ignore subscriber errors
      }
    }
  }

  private async ensureLoaded(): Promise<void> {
    if (this.loaded) return
    this.loaded = true
    try {
      await mkdir(this.baseDir, { recursive: true })
      const entries = await readdir(this.baseDir, { withFileTypes: true })
      const records: MeetingRecord[] = []
      for (const entry of entries) {
        if (!entry.isDirectory()) continue
        const metaPath = join(this.baseDir, entry.name, 'meeting.json')
        try {
          const raw: unknown = JSON.parse(await readFile(metaPath, 'utf8'))
          const normalized = normalizeRecord(raw)
          if (normalized) {
            normalized.hasAudio = existsSync(join(this.baseDir, entry.name, 'audio.wav'))
            records.push(normalized)
          }
        } catch {
          // skip unreadable folder
        }
      }
      this.items = sortMeetings(records)
    } catch {
      this.items = []
    }
  }

  private enqueue<T>(fn: () => Promise<T>): Promise<T> {
    const run = this.writes.then(async () => {
      await this.ensureLoaded()
      return fn()
    })
    this.writes = run.then(
      () => undefined,
      () => undefined
    )
    return run
  }

  private async persistRecord(record: MeetingRecord): Promise<void> {
    const dir = this.getMeetingDir(record.id)
    await mkdir(dir, { recursive: true })
    const destination = join(dir, 'meeting.json')
    const temporary = `${destination}.${randomUUID()}.tmp`
    try {
      await writeFile(temporary, JSON.stringify(record, null, 2), { flag: 'wx', encoding: 'utf8' })
      await rename(temporary, destination)
    } finally {
      await rm(temporary, { force: true }).catch(() => undefined)
    }
  }

  list(): Promise<MeetingRecord[]> {
    return this.enqueue(async () => [...this.items])
  }

  get(id: string): Promise<MeetingRecord | null> {
    return this.enqueue(async () => this.items.find((item) => item.id === id) ?? null)
  }

  create(record: MeetingRecord): Promise<MeetingRecord> {
    return this.enqueue(async () => {
      await this.persistRecord(record)
      this.items = sortMeetings([record, ...this.items.filter((item) => item.id !== record.id)])
      this.notify()
      return record
    })
  }

  save(record: MeetingRecord): Promise<MeetingRecord> {
    return this.enqueue(async () => {
      const nextRecord: MeetingRecord = { ...record, updatedAt: Date.now() }
      await this.persistRecord(nextRecord)
      const exists = this.items.some((item) => item.id === nextRecord.id)
      this.items = sortMeetings(
        exists
          ? this.items.map((item) => (item.id === nextRecord.id ? nextRecord : item))
          : [nextRecord, ...this.items]
      )
      this.notify()
      return nextRecord
    })
  }

  update(patch: MeetingUpdatePatch): Promise<MeetingRecord | null> {
    return this.enqueue(async () => {
      const existing = this.items.find((item) => item.id === patch.id)
      if (!existing) return null
      const updated: MeetingRecord = {
        ...existing,
        ...(typeof patch.title === 'string' && patch.title.trim() ? { title: patch.title.trim() } : {}),
        ...(typeof patch.summary === 'string' ? { summary: patch.summary } : {}),
        updatedAt: Date.now()
      }
      await this.persistRecord(updated)
      this.items = sortMeetings(this.items.map((item) => (item.id === updated.id ? updated : item)))
      this.notify()
      return updated
    })
  }

  renameSpeaker(meetingId: string, speakerId: string, name: string): Promise<MeetingRecord | null> {
    const trimmed = name.trim()
    if (!trimmed) return Promise.resolve(null)
    return this.enqueue(async () => {
      const existing = this.items.find((item) => item.id === meetingId)
      if (!existing) return null
      const prev = existing.speakers[speakerId] ?? {
        id: speakerId,
        name: defaultSpeakerName(speakerId),
        color: speakerColorForId(speakerId)
      }
      const updated: MeetingRecord = {
        ...existing,
        speakers: {
          ...existing.speakers,
          [speakerId]: { ...prev, name: trimmed }
        },
        updatedAt: Date.now()
      }
      await this.persistRecord(updated)
      this.items = sortMeetings(this.items.map((item) => (item.id === updated.id ? updated : item)))
      this.notify()
      return updated
    })
  }

  updateSegment(
    meetingId: string,
    segmentId: string,
    patch: MeetingSegmentPatch
  ): Promise<MeetingRecord | null> {
    return this.enqueue(async () => {
      const existing = this.items.find((item) => item.id === meetingId)
      if (!existing) return null
      let changed = false
      const nextSpeakers = { ...existing.speakers }
      const nextSegments = existing.segments.map((seg) => {
        if (seg.id !== segmentId) return seg
        changed = true
        const speakerId = typeof patch.speakerId === 'string' && patch.speakerId ? patch.speakerId : seg.speakerId
        if (!nextSpeakers[speakerId]) {
          nextSpeakers[speakerId] = {
            id: speakerId,
            name: defaultSpeakerName(speakerId),
            color: speakerColorForId(speakerId)
          }
        }
        return {
          ...seg,
          speakerId,
          text: typeof patch.text === 'string' ? patch.text : seg.text
        }
      })
      if (!changed) return existing
      const updated: MeetingRecord = {
        ...existing,
        speakers: nextSpeakers,
        segments: nextSegments,
        updatedAt: Date.now()
      }
      await this.persistRecord(updated)
      this.items = sortMeetings(this.items.map((item) => (item.id === updated.id ? updated : item)))
      this.notify()
      return updated
    })
  }

  delete(id: string): Promise<boolean> {
    return this.enqueue(async () => {
      const index = this.items.findIndex((item) => item.id === id)
      if (index === -1) return false
      this.items = this.items.filter((item) => item.id !== id)
      await rm(this.getMeetingDir(id), { recursive: true, force: true }).catch(() => undefined)
      this.notify()
      return true
    })
  }
}

export const meetingStore = new MeetingStore()

import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import {
  extractIdeaTags,
  type IdeaColor,
  type IdeaItem,
  type IdeaStatus,
  type IdeaUpdateInput
} from '@shared/idea'

const FALLBACK_STORAGE_KEY = 'moyu:ideas'

function sortIdeas(list: IdeaItem[]): IdeaItem[] {
  return [...list].sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1
    return b.createdAt - a.createdAt
  })
}

function normalizeFallbackItem(item: unknown): IdeaItem | null {
  if (!item || typeof item !== 'object') return null
  const record = item as Partial<IdeaItem>
  if (typeof record.id !== 'string' || typeof record.content !== 'string') return null
  const content = record.content.trim()
  if (!content) return null
  return {
    id: record.id,
    content,
    tags: Array.isArray(record.tags) ? record.tags : extractIdeaTags(content),
    pinned: Boolean(record.pinned),
    status: record.status ?? 'spark',
    color: record.color ?? 'default',
    ...(typeof record.aiNote === 'string' && record.aiNote.trim()
      ? { aiNote: record.aiNote.trim() }
      : {}),
    createdAt: typeof record.createdAt === 'number' ? record.createdAt : Date.now(),
    updatedAt: typeof record.updatedAt === 'number' ? record.updatedAt : Date.now()
  }
}

function readFallbackIdeas(): IdeaItem[] {
  try {
    const raw = localStorage.getItem(FALLBACK_STORAGE_KEY)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    const normalized: IdeaItem[] = []
    for (const entry of parsed) {
      const item = normalizeFallbackItem(entry)
      if (item) normalized.push(item)
    }
    return sortIdeas(normalized)
  } catch {
    return []
  }
}

function writeFallbackIdeas(items: IdeaItem[]): void {
  try {
    localStorage.setItem(FALLBACK_STORAGE_KEY, JSON.stringify(items))
  } catch {
    // 忽略本地存储空间或权限异常
  }
}

export const useIdeaStore = defineStore('idea', () => {
  const items = ref<IdeaItem[]>([])
  // 跨工具传递一次性正文快照，不写入灵感记录。
  const pendingAgentGoal = ref('')
  const loaded = ref(false)
  const loading = ref(false)
  const searchQuery = ref('')
  const activeTag = ref<string | null>(null)
  const activeStatus = ref<IdeaStatus | 'all'>('all')
  const activeColor = ref<IdeaColor | 'all'>('all')
  let subscribed = false

  const count = computed(() => items.value.length)

  const statusCounts = computed(() => {
    const counts: Record<IdeaStatus | 'all', number> = {
      all: 0,
      spark: 0,
      active: 0,
      done: 0,
      archived: 0
    }
    for (const item of items.value) {
      counts[item.status] += 1
      if (item.status !== 'archived') {
        counts.all += 1
      }
    }
    return counts
  })

  const allTags = computed(() => {
    const freq = new Map<string, number>()
    for (const item of items.value) {
      for (const tag of item.tags) {
        freq.set(tag, (freq.get(tag) ?? 0) + 1)
      }
    }
    return [...freq.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([tag]) => tag)
  })

  const filteredItems = computed(() => {
    const query = searchQuery.value.trim().toLowerCase()
    const tag = activeTag.value
    const status = activeStatus.value
    const color = activeColor.value

    return items.value.filter((item) => {
      if (status === 'all') {
        if (item.status === 'archived') return false
      } else if (item.status !== status) {
        return false
      }
      if (color !== 'all' && item.color !== color) return false
      if (tag && !item.tags.includes(tag)) return false
      if (!query) return true
      return (
        item.content.toLowerCase().includes(query) ||
        item.tags.some((t) => t.toLowerCase().includes(query)) ||
        Boolean(item.aiNote?.toLowerCase().includes(query))
      )
    })
  })

  async function init(): Promise<void> {
    if (!subscribed && window.api?.idea) {
      subscribed = true
      window.api.idea.onChanged((nextItems) => {
        items.value = sortIdeas(nextItems)
        loaded.value = true
      })
    }
    if (loaded.value || loading.value) return
    loading.value = true
    try {
      if (window.api?.idea) {
        items.value = sortIdeas(await window.api.idea.list())
      } else {
        items.value = readFallbackIdeas()
      }
      loaded.value = true
    } finally {
      loading.value = false
    }
  }

  async function addIdea(
    rawContent: string,
    options?: { status?: IdeaStatus; color?: IdeaColor }
  ): Promise<IdeaItem | null> {
    const content = rawContent.trim()
    if (!content) return null

    if (window.api?.idea) {
      const created = await window.api.idea.add({
        content,
        status: options?.status,
        color: options?.color
      })
      if (!items.value.some((item) => item.id === created.id)) {
        items.value = sortIdeas([created, ...items.value])
      }
      loaded.value = true
      return created
    }

    const now = Date.now()
    const created: IdeaItem = {
      id: crypto.randomUUID?.() ?? `${now}-${Math.random().toString(36).slice(2)}`,
      content,
      tags: extractIdeaTags(content),
      pinned: false,
      status: options?.status ?? 'spark',
      color: options?.color ?? 'default',
      createdAt: now,
      updatedAt: now
    }
    items.value = sortIdeas([created, ...items.value])
    writeFallbackIdeas(items.value)
    loaded.value = true
    return created
  }

  async function updateIdea(patch: IdeaUpdateInput): Promise<IdeaItem | null> {
    if (window.api?.idea) {
      const updated = await window.api.idea.update(patch)
      if (!updated) return null
      items.value = sortIdeas(items.value.map((item) => (item.id === patch.id ? updated : item)))
      return updated
    }

    let result: IdeaItem | null = null
    items.value = sortIdeas(
      items.value.map((item) => {
        if (item.id !== patch.id) return item
        const nextContent =
          typeof patch.content === 'string' && patch.content.trim()
            ? patch.content.trim()
            : item.content
        const nextAiNote =
          typeof patch.aiNote === 'string' ? patch.aiNote.trim() || undefined : item.aiNote
        result = {
          ...item,
          content: nextContent,
          tags: extractIdeaTags(nextContent),
          pinned: typeof patch.pinned === 'boolean' ? patch.pinned : item.pinned,
          status: patch.status ?? item.status,
          color: patch.color ?? item.color,
          ...(nextAiNote ? { aiNote: nextAiNote } : {}),
          updatedAt: Date.now()
        }
        return result
      })
    )
    writeFallbackIdeas(items.value)
    return result
  }

  async function togglePin(id: string): Promise<void> {
    const target = items.value.find((item) => item.id === id)
    if (!target) return
    await updateIdea({ id, pinned: !target.pinned })
  }

  async function removeIdea(id: string): Promise<void> {
    if (window.api?.idea) {
      const removed = await window.api.idea.delete(id)
      if (!removed) return
    }

    items.value = items.value.filter((item) => item.id !== id)
    if (activeTag.value && !items.value.some((item) => item.tags.includes(activeTag.value!))) {
      activeTag.value = null
    }
    if (!window.api?.idea) {
      writeFallbackIdeas(items.value)
    }
  }

  async function captureFromClipboard(options?: {
    color?: IdeaColor
    status?: IdeaStatus
  }): Promise<{ ok: boolean; empty?: boolean; item?: IdeaItem }> {
    let text = ''
    try {
      if (window.api?.idea) {
        text = await window.api.idea.readClipboardText()
      } else if (navigator.clipboard?.readText) {
        text = await navigator.clipboard.readText()
      }
    } catch {
      return { ok: false }
    }

    const trimmed = text.trim()
    if (!trimmed) return { ok: false, empty: true }

    const item = await addIdea(trimmed, options)
    return item ? { ok: true, item } : { ok: false }
  }

  function setActiveTag(tag: string | null): void {
    activeTag.value = activeTag.value === tag ? null : tag
  }

  function setActiveStatus(status: IdeaStatus | 'all'): void {
    activeStatus.value = status
  }

  function setActiveColor(color: IdeaColor | 'all'): void {
    activeColor.value = activeColor.value === color ? 'all' : color
  }

  return {
    items,
    pendingAgentGoal,
    loaded,
    loading,
    searchQuery,
    activeTag,
    activeStatus,
    activeColor,
    count,
    statusCounts,
    allTags,
    filteredItems,
    init,
    addIdea,
    updateIdea,
    togglePin,
    removeIdea,
    captureFromClipboard,
    setActiveTag,
    setActiveStatus,
    setActiveColor
  }
})

import { reactive } from 'vue'

const STORAGE_KEY = 'moyu_agent_dismissed_tips_v1'

function loadDismissed(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter((item): item is string => typeof item === 'string' && Boolean(item))
  } catch {
    return []
  }
}

const dismissed = reactive(new Set<string>(loadDismissed()))

function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(dismissed)))
  } catch {
    // Ignore storage quota errors
  }
}

export function isTipDismissed(key: string): boolean {
  return dismissed.has(key)
}

export function dismissTip(key: string): void {
  if (!key || dismissed.has(key)) return
  dismissed.add(key)
  persist()
}

export function restoreTips(prefix?: string): void {
  let changed = false
  if (!prefix) {
    if (dismissed.size > 0) {
      dismissed.clear()
      changed = true
    }
  } else {
    for (const key of Array.from(dismissed)) {
      if (key.startsWith(prefix)) {
        dismissed.delete(key)
        changed = true
      }
    }
  }
  if (changed) persist()
}

export function dismissedTipCount(prefix?: string): number {
  if (!prefix) return dismissed.size
  let count = 0
  for (const key of dismissed) {
    if (key.startsWith(prefix)) count++
  }
  return count
}

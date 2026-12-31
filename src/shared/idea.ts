import type { AiMessage } from './ai'

export type IdeaDockSide = 'left' | 'right'

export type IdeaStatus = 'spark' | 'active' | 'done' | 'archived'

export type IdeaColor = 'default' | 'indigo' | 'emerald' | 'amber' | 'rose'

export type IdeaAiMode = 'expand' | 'tasks' | 'tags'

export interface IdeaStatusMeta {
  id: IdeaStatus
  label: string
  badgeBg: string
  badgeText: string
}

export interface IdeaColorMeta {
  id: IdeaColor
  label: string
  dot: string
  border: string
}

export const IDEA_STATUS_LIST: readonly IdeaStatusMeta[] = [
  { id: 'spark', label: '闪念', badgeBg: 'rgba(161, 161, 170, 0.14)', badgeText: '#d4d4d8' },
  { id: 'active', label: '跟进中', badgeBg: 'rgba(99, 102, 241, 0.18)', badgeText: '#a5b4fc' },
  { id: 'done', label: '已落地', badgeBg: 'rgba(16, 185, 129, 0.18)', badgeText: '#6ee7b7' },
  { id: 'archived', label: '已归档', badgeBg: 'rgba(113, 113, 122, 0.16)', badgeText: '#a1a1aa' }
] as const

export const IDEA_COLOR_LIST: readonly IdeaColorMeta[] = [
  { id: 'default', label: '综合', dot: '#a1a1aa', border: 'rgba(255, 255, 255, 0.14)' },
  { id: 'indigo', label: '技术', dot: '#818cf8', border: '#6366f1' },
  { id: 'emerald', label: '产品', dot: '#34d399', border: '#10b981' },
  { id: 'amber', label: '工作', dot: '#fbbf24', border: '#f59e0b' },
  { id: 'rose', label: '生活', dot: '#fb7185', border: '#f43f5e' }
] as const

export function getIdeaStatusMeta(status: IdeaStatus): IdeaStatusMeta {
  return IDEA_STATUS_LIST.find((item) => item.id === status) ?? IDEA_STATUS_LIST[0]
}

export function getIdeaColorMeta(color: IdeaColor): IdeaColorMeta {
  return IDEA_COLOR_LIST.find((item) => item.id === color) ?? IDEA_COLOR_LIST[0]
}

export function nextIdeaStatus(status: IdeaStatus): IdeaStatus {
  if (status === 'spark') return 'active'
  if (status === 'active') return 'done'
  return 'spark'
}

export interface IdeaDockState {
  expanded: boolean
  side: IdeaDockSide
  pinned: boolean
}

export interface IdeaItem {
  id: string
  content: string
  tags: string[]
  pinned: boolean
  status: IdeaStatus
  color: IdeaColor
  aiNote?: string
  createdAt: number
  updatedAt: number
}

export interface IdeaCreateInput {
  id?: string
  content: string
  pinned?: boolean
  status?: IdeaStatus
  color?: IdeaColor
  aiNote?: string
  createdAt?: number
  updatedAt?: number
}

export interface IdeaUpdateInput {
  id: string
  content?: string
  pinned?: boolean
  status?: IdeaStatus
  color?: IdeaColor
  aiNote?: string
}

export interface IdeaExportResult {
  ok: boolean
  filePath?: string
  canceled?: boolean
}

export interface IdeaAPI {
  list: () => Promise<IdeaItem[]>
  add: (input: IdeaCreateInput) => Promise<IdeaItem>
  update: (input: IdeaUpdateInput) => Promise<IdeaItem | null>
  delete: (id: string) => Promise<boolean>
  openQuickWindow: () => Promise<void>
  collapseQuickWindow: () => Promise<void>
  setQuickWindowPinned: (pinned: boolean) => Promise<boolean>
  getDockState: () => Promise<IdeaDockState>
  moveDock: (x: number, y: number) => Promise<void>
  snapDock: () => Promise<IdeaDockState>
  readClipboardText: () => Promise<string>
  exportMarkdown: (markdown: string, defaultFileName?: string) => Promise<IdeaExportResult>
  openFullVault: () => Promise<void>
  onOpenFullVault: (callback: () => void) => () => void
  onChanged: (callback: (items: IdeaItem[]) => void) => () => void
  onFocusInput: (callback: () => void) => () => void
  onDockState: (callback: (state: IdeaDockState) => void) => () => void
}

export function extractIdeaTags(content: string): string[] {
  const tags: string[] = []
  const seen = new Set<string>()
  const pattern = /(?:^|\s)#([^\s#]{1,20})/g

  for (const match of content.matchAll(pattern)) {
    const tag = match[1]
    if (!tag || seen.has(tag)) continue
    seen.add(tag)
    tags.push(tag)
    if (tags.length >= 8) break
  }

  return tags
}

export function formatIdeaRelativeTime(timestamp: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - timestamp) / 1000))
  if (diffSec < 60) return '刚刚'
  const diffMin = Math.floor(diffSec / 60)
  if (diffMin < 60) return `${diffMin} 分钟前`
  const diffHour = Math.floor(diffMin / 60)
  if (diffHour < 24) return `${diffHour} 小时前`
  const date = new Date(timestamp)
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${month}-${day}`
}

export function buildIdeasMarkdown(items: readonly IdeaItem[]): string {
  const now = new Date()
  const headerDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
  const lines: string[] = ['# 灵感库导出', '', `> 导出时间：${headerDate} · 共 ${items.length} 条`, '']

  for (const item of items) {
    const statusLabel = getIdeaStatusMeta(item.status).label
    const colorLabel = getIdeaColorMeta(item.color).label
    const time = new Date(item.createdAt)
    const timeText = `${time.getFullYear()}-${String(time.getMonth() + 1).padStart(2, '0')}-${String(time.getDate()).padStart(2, '0')} ${String(time.getHours()).padStart(2, '0')}:${String(time.getMinutes()).padStart(2, '0')}`
    const pinPrefix = item.pinned ? '📌 ' : ''
    const firstLine = item.content.split(/\r?\n/)[0].slice(0, 40)

    lines.push(`## ${pinPrefix}${firstLine}${item.content.length > 40 ? '…' : ''}`)
    lines.push('')
    lines.push(
      `- **状态**：${statusLabel} · **分类**：${colorLabel} · **记录时间**：${timeText}${item.tags.length ? ` · **标签**：${item.tags.map((t) => `#${t}`).join(' ')}` : ''}`
    )
    lines.push('')
    lines.push(item.content)

    if (item.aiNote?.trim()) {
      lines.push('')
      lines.push('### AI 整理')
      lines.push('')
      lines.push(item.aiNote.trim())
    }

    lines.push('')
    lines.push('---')
    lines.push('')
  }

  return lines.join('\n')
}

export function buildIdeaAiMessages(mode: IdeaAiMode, content: string): AiMessage[] {
  if (mode === 'expand') {
    return [
      {
        role: 'system',
        content:
          '你是一位务实的产品与技术顾问。请将用户的简短灵感扩写为结构清晰的可执行方案，包含「核心想法」「落地思路（2-3点）」「潜在风险/注意点」，控制在 220 字以内，使用简洁中文 Markdown。'
      },
      { role: 'user', content }
    ]
  }

  if (mode === 'tasks') {
    return [
      {
        role: 'system',
        content:
          '你是一位擅长拆解任务的执行教练。请把用户的灵感拆解为 3-5 条具体的 Markdown 待办清单（每行以 `- [ ] ` 开头），直奔行动、简明扼要，不要多余客套。'
      },
      { role: 'user', content }
    ]
  }

  return [
    {
      role: 'system',
      content:
        '请为下面这条灵感提炼 2 到 4 个简短中文或英文分类标签，格式必须为 `#标签1 #标签2`，只输出空格分隔的 `#标签`，不要输出任何解释或标点。'
    },
    { role: 'user', content }
  ]
}

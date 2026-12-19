import type { CategoryInfo, ToolCategory } from './types'

export const CATEGORIES: readonly CategoryInfo[] = [
  { id: 'network', name: '网络工具', icon: 'globe-alt' },
  { id: 'ai', name: 'AI 工具', icon: 'sparkles' },
  { id: 'system', name: '系统工具', icon: 'computer-desktop' },
  { id: 'game', name: '游戏', icon: 'gamepad' }
]

export const CATEGORY_IDS: readonly ToolCategory[] = CATEGORIES.map((item) => item.id)

export function categoryName(id: string): string {
  return CATEGORIES.find((item) => item.id === id)?.name ?? id
}

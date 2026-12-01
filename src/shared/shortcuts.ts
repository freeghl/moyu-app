export const MOUSE_BUTTON_IDS = ['MouseLeft', 'MouseRight', 'MouseMiddle', 'MouseX1', 'MouseX2'] as const

export type MouseButtonId = (typeof MOUSE_BUTTON_IDS)[number]

export interface MouseShortcut {
  button: MouseButtonId
  control: boolean
  alt: boolean
  shift: boolean
  meta: boolean
}

export function isMouseShortcut(accelerator: string): boolean {
  const last = accelerator.split('+').pop()?.trim()
  return MOUSE_BUTTON_IDS.includes(last as MouseButtonId)
}

export function parseMouseShortcut(accelerator: string): MouseShortcut | null {
  const parts = accelerator.split('+').map((part) => part.trim()).filter(Boolean)
  if (parts.length < 2) return null

  const button = parts[parts.length - 1] as MouseButtonId
  if (!MOUSE_BUTTON_IDS.includes(button)) return null

  const shortcut: MouseShortcut = { button, control: false, alt: false, shift: false, meta: false }
  for (const part of parts.slice(0, -1)) {
    switch (part.toLowerCase()) {
      case 'commandorcontrol':
      case 'ctrl':
      case 'control':
        shortcut.control = true
        break
      case 'alt':
        shortcut.alt = true
        break
      case 'shift':
        shortcut.shift = true
        break
      case 'meta':
      case 'command':
      case 'cmd':
      case 'win':
        shortcut.meta = true
        break
      default:
        return null
    }
  }

  if (!shortcut.control && !shortcut.alt && !shortcut.shift && !shortcut.meta) return null
  return shortcut
}

const MOUSE_BUTTON_LABELS: Record<MouseButtonId, string> = {
  MouseLeft: '鼠标左键',
  MouseRight: '鼠标右键',
  MouseMiddle: '鼠标中键',
  MouseX1: '鼠标侧键1',
  MouseX2: '鼠标侧键2'
}

export function formatShortcut(accelerator: string): string {
  if (!accelerator) return '未设置'
  return accelerator
    .split('+')
    .map((part) => {
      const key = part.trim()
      switch (key.toLowerCase()) {
        case 'commandorcontrol':
        case 'ctrl':
        case 'control':
          return 'Ctrl'
        case 'alt':
          return 'Alt'
        case 'shift':
          return 'Shift'
        case 'meta':
        case 'command':
        case 'cmd':
        case 'win':
          return 'Win'
        default:
          return MOUSE_BUTTON_LABELS[key as MouseButtonId] ?? key
      }
    })
    .join(' + ')
}
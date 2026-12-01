import * as koffi from 'koffi'
import { parseMouseShortcut, type MouseButtonId, type MouseShortcut } from '@shared/shortcuts'

type NativeFn = (...args: any[]) => any

interface NativeApi {
  setHook: NativeFn
  unhook: NativeFn
  callNext: NativeFn
  asyncKeyState: NativeFn
  moduleHandle: NativeFn
}

interface Listener {
  accelerator: string
  shortcut: MouseShortcut
  callback: () => void
}

const WH_MOUSE_LL = 14
const WM_LBUTTONDOWN = 0x0201
const WM_LBUTTONUP = 0x0202
const WM_RBUTTONDOWN = 0x0204
const WM_RBUTTONUP = 0x0205
const WM_MBUTTONDOWN = 0x0207
const WM_MBUTTONUP = 0x0208
const WM_XBUTTONDOWN = 0x020b
const WM_XBUTTONUP = 0x020c
const VK_SHIFT = 0x10
const VK_CONTROL = 0x11
const VK_MENU = 0x12
const VK_LWIN = 0x5b
const VK_RWIN = 0x5c

class MouseShortcutService {
  private native: NativeApi | null = null
  private mouseProc: koffi.TypeObject | null = null
  private hook: unknown = null
  private registeredCallback: bigint | null = null
  private listeners: Listener[] = []
  private suppressed = new Set<MouseButtonId>()

  register(accelerator: string, callback: () => void): string | undefined {
    if (process.platform !== 'win32') return '鼠标组合键仅支持 Windows'
    const shortcut = parseMouseShortcut(accelerator)
    if (!shortcut) return '鼠标组合键至少需要 Ctrl / Alt / Shift / Win 之一'
    try {
      this.ensureHook()
    } catch {
      return '鼠标组合键监听初始化失败'
    }
    this.listeners.push({ accelerator, shortcut, callback })
    return undefined
  }

  unregister(accelerator: string): void {
    this.listeners = this.listeners.filter((listener) => listener.accelerator !== accelerator)
    if (!this.listeners.length) this.releaseHook()
  }

  unregisterAll(): void {
    this.listeners = []
    this.releaseHook()
  }

  dispose(): void {
    this.unregisterAll()
  }

  private ensureHook(): void {
    if (this.hook) return
    const native = this.ensureNative()
    const proc = (nCode: number, wParam: number | bigint, lParam: number | bigint): unknown => {
      let swallow = false
      try {
        if (nCode >= 0) swallow = this.handleMessage(Number(wParam), lParam)
      } catch {
        swallow = false
      }
      // 命中组合键时吞掉这次鼠标事件，避免右键菜单等原生行为继续触发
      if (swallow) return 1
      return native.callNext(null, nCode, wParam, lParam)
    }
    this.registeredCallback = koffi.register(proc, koffi.pointer(this.mouseProc!))
    this.hook = native.setHook(WH_MOUSE_LL, this.registeredCallback, native.moduleHandle(null), 0)
    if (!this.hook) {
      koffi.unregister(this.registeredCallback)
      this.registeredCallback = null
      throw new Error('SetWindowsHookExW failed')
    }
  }

  private ensureNative(): NativeApi {
    if (this.native) return this.native
    const user32 = koffi.load('user32.dll')
    const kernel32 = koffi.load('kernel32.dll')
    this.mouseProc = koffi.proto('__stdcall', 'MouseProc', 'intptr', ['int', 'uintptr', 'intptr'])
    this.native = {
      setHook: user32.func('__stdcall', 'SetWindowsHookExW', 'void *', ['int', koffi.pointer(this.mouseProc), 'void *', 'uint32']),
      unhook: user32.func('__stdcall', 'UnhookWindowsHookEx', 'bool', ['void *']),
      callNext: user32.func('__stdcall', 'CallNextHookEx', 'intptr', ['void *', 'int', 'uintptr', 'intptr']),
      asyncKeyState: user32.func('__stdcall', 'GetAsyncKeyState', 'int16', ['int']),
      moduleHandle: kernel32.func('__stdcall', 'GetModuleHandleW', 'void *', ['void *'])
    }
    return this.native
  }

  private releaseHook(): void {
    if (this.hook && this.native) this.native.unhook(this.hook)
    if (this.registeredCallback !== null) koffi.unregister(this.registeredCallback)
    this.hook = null
    this.registeredCallback = null
    this.suppressed.clear()
  }

  private handleMessage(message: number, lParam: number | bigint): boolean {
    const event = this.decodeButton(message, lParam)
    if (!event) return false
    const { button, isDown } = event

    if (!isDown) {
      if (!this.suppressed.has(button)) return false
      this.suppressed.delete(button)
      return true
    }

    let matched = false
    for (const listener of this.listeners) {
      if (listener.shortcut.button === button && this.modifiersMatch(listener.shortcut)) {
        matched = true
        listener.callback()
      }
    }
    if (!matched) return false
    this.suppressed.add(button)
    return true
  }

  private decodeButton(message: number, lParam: number | bigint): { button: MouseButtonId; isDown: boolean } | null {
    switch (message) {
      case WM_LBUTTONDOWN:
        return { button: 'MouseLeft', isDown: true }
      case WM_LBUTTONUP:
        return { button: 'MouseLeft', isDown: false }
      case WM_RBUTTONDOWN:
        return { button: 'MouseRight', isDown: true }
      case WM_RBUTTONUP:
        return { button: 'MouseRight', isDown: false }
      case WM_MBUTTONDOWN:
        return { button: 'MouseMiddle', isDown: true }
      case WM_MBUTTONUP:
        return { button: 'MouseMiddle', isDown: false }
      case WM_XBUTTONDOWN:
      case WM_XBUTTONUP: {
        const mouseData = koffi.decode(BigInt(lParam), 8, 'uint32') as number
        const xButton = mouseData >> 16
        const button = xButton === 1 ? 'MouseX1' : xButton === 2 ? 'MouseX2' : null
        return button ? { button, isDown: message === WM_XBUTTONDOWN } : null
      }
      default:
        return null
    }
  }

  private modifiersMatch(shortcut: MouseShortcut): boolean {
    const native = this.native
    if (!native) return false
    const down = (vk: number): boolean => (native.asyncKeyState(vk) & 0x8000) !== 0
    if (shortcut.control !== down(VK_CONTROL)) return false
    if (shortcut.alt !== down(VK_MENU)) return false
    if (shortcut.shift !== down(VK_SHIFT)) return false
    if (shortcut.meta !== (down(VK_LWIN) || down(VK_RWIN))) return false
    return true
  }
}

export const mouseShortcutService = new MouseShortcutService()
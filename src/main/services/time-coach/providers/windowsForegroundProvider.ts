import { basename } from 'node:path'
import * as koffi from 'koffi'
import type { ActivityProvider, ForegroundWindowInfo } from './types'

type NativeFn = (...args: any[]) => any

interface Win32ForegroundApi {
  getForegroundWindow: NativeFn
  getWindowThreadProcessId: NativeFn
  getWindowTextW: NativeFn
  openProcess: NativeFn
  queryFullProcessImageNameW: NativeFn
  closeHandle: NativeFn
}

const PROCESS_QUERY_LIMITED_INFORMATION = 0x1000
const TITLE_BUFFER_CHARS = 512
const PATH_BUFFER_CHARS = 1024

/**
 * Windows 轻量前台窗口采集器：
 * 直接通过 koffi 调用 Win32 API，避免启动 PowerShell 子进程执行 Add-Type 时拉起 csc.exe 闪烁控制台窗口。
 */
export class WindowsForegroundProvider implements ActivityProvider {
  private native: Win32ForegroundApi | null = null
  private disposed = false

  private ensureNative(): Win32ForegroundApi | null {
    if (this.disposed || process.platform !== 'win32') return null
    if (this.native) return this.native

    try {
      const user32 = koffi.load('user32.dll')
      const kernel32 = koffi.load('kernel32.dll')
      this.native = {
        getForegroundWindow: user32.func('__stdcall', 'GetForegroundWindow', 'void *', []),
        getWindowThreadProcessId: user32.func('__stdcall', 'GetWindowThreadProcessId', 'uint32', [
          'void *',
          koffi.out(koffi.pointer('uint32'))
        ]),
        getWindowTextW: user32.func('__stdcall', 'GetWindowTextW', 'int', [
          'void *',
          'void *',
          'int'
        ]),
        openProcess: kernel32.func('__stdcall', 'OpenProcess', 'void *', [
          'uint32',
          'bool',
          'uint32'
        ]),
        queryFullProcessImageNameW: kernel32.func(
          '__stdcall',
          'QueryFullProcessImageNameW',
          'bool',
          ['void *', 'uint32', 'void *', koffi.inout(koffi.pointer('uint32'))]
        ),
        closeHandle: kernel32.func('__stdcall', 'CloseHandle', 'bool', ['void *'])
      }
      return this.native
    } catch {
      return null
    }
  }

  getForegroundWindow(): Promise<ForegroundWindowInfo | null> {
    if (process.platform !== 'win32' || this.disposed) {
      return Promise.resolve(null)
    }

    const native = this.ensureNative()
    if (!native) {
      return Promise.resolve(null)
    }

    try {
      const hwnd = native.getForegroundWindow()
      if (!hwnd) {
        return Promise.resolve(null)
      }

      const pidOut = [0]
      native.getWindowThreadProcessId(hwnd, pidOut)
      const pid = pidOut[0] >>> 0
      if (!pid) {
        return Promise.resolve(null)
      }

      const handle = native.openProcess(PROCESS_QUERY_LIMITED_INFORMATION, false, pid)
      if (!handle) {
        return Promise.resolve(null)
      }

      let appName = ''
      try {
        const pathBuf = Buffer.alloc(PATH_BUFFER_CHARS * 2)
        const sizeOut = [PATH_BUFFER_CHARS]
        const ok = native.queryFullProcessImageNameW(handle, 0, pathBuf, sizeOut)
        if (ok && sizeOut[0] > 0) {
          const fullPath = pathBuf.toString('utf16le', 0, sizeOut[0] * 2)
          appName = basename(fullPath).replace(/\.exe$/i, '').trim()
        }
      } finally {
        native.closeHandle(handle)
      }

      if (!appName) {
        return Promise.resolve(null)
      }

      const titleBuf = Buffer.alloc(TITLE_BUFFER_CHARS * 2)
      const titleLen = Number(native.getWindowTextW(hwnd, titleBuf, TITLE_BUFFER_CHARS))
      const windowTitle =
        titleLen > 0 ? titleBuf.toString('utf16le', 0, titleLen * 2).trim() : ''

      return Promise.resolve({
        appKey: appName.toLowerCase(),
        appName,
        windowTitle,
        pid
      })
    } catch {
      return Promise.resolve(null)
    }
  }

  dispose(): void {
    this.disposed = true
    this.native = null
  }
}

export function createActivityProvider(): ActivityProvider {
  if (process.platform === 'win32') {
    return new WindowsForegroundProvider()
  }
  return {
    getForegroundWindow: async () => null,
    dispose: () => undefined
  }
}

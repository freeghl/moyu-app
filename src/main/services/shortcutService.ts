import { globalShortcut } from 'electron'
import type { AppSettings } from '@shared/preferences'
import { isMouseShortcut } from '@shared/shortcuts'
import { mouseShortcutService } from './mouseShortcutService'

export interface ShortcutHandlers {
  toggleBoss: () => void
  toggleHide: () => void
  summon: () => void
  toggleVideo: () => void
  previousVideo: () => void
  nextVideo: () => void
  toggleIdea: () => void
}

export interface ShortcutApplyResult {
  ok: boolean
  error?: string
  saved?: boolean
}

type ShortcutKeys = Pick<AppSettings, 'bossKey' | 'hideKey' | 'summonKey' | 'videoSummonKey' | 'videoPreviousKey' | 'videoNextKey' | 'ideaKey'>

class ShortcutService {
  private keys: ShortcutKeys = {
    bossKey: '',
    hideKey: '',
    summonKey: '',
    videoSummonKey: '',
    videoPreviousKey: '',
    videoNextKey: '',
    ideaKey: ''
  }
  private handlers?: ShortcutHandlers
  private hoverVideoActive = false
  private videoShortcutsRegistered = false

  setHandlers(handlers: ShortcutHandlers): void {
    this.handlers = handlers
  }

  setHoverVideoActive(active: boolean): ShortcutApplyResult {
    if (this.hoverVideoActive === active) return { ok: true }
    this.hoverVideoActive = active
    if (!active) {
      this.unregisterVideoShortcuts()
      return { ok: true }
    }
    const error = this.registerVideoShortcuts()
    return error ? { ok: false, error } : { ok: true }
  }

  apply(keys: ShortcutKeys): ShortcutApplyResult {
    const wanted: ShortcutKeys = {
      bossKey: keys.bossKey.trim(),
      hideKey: keys.hideKey.trim(),
      summonKey: keys.summonKey.trim(),
      videoSummonKey: keys.videoSummonKey.trim(),
      videoPreviousKey: keys.videoPreviousKey.trim(),
      videoNextKey: keys.videoNextKey.trim(),
      ideaKey: keys.ideaKey.trim()
    }
    const values = Object.values(wanted).filter(Boolean)
    if (new Set(values).size !== values.length) {
      return { ok: false, error: '快捷键不能使用同一个组合', saved: false }
    }

    this.unregisterAll()
    this.keys = wanted

    const definitions: { key: keyof ShortcutKeys; label: string; run: () => void }[] = [
      { key: 'bossKey', label: '老板键', run: () => this.handlers?.toggleBoss() },
      { key: 'hideKey', label: '快速隐藏', run: () => this.handlers?.toggleHide() },
      { key: 'summonKey', label: '全局唤出', run: () => this.handlers?.summon() },
      { key: 'videoSummonKey', label: '视频播放', run: () => this.handlers?.toggleVideo() },
      { key: 'ideaKey', label: '全局灵感快记', run: () => this.handlers?.toggleIdea() }
    ]
    const failures = definitions
      .map((definition) => this.tryRegister(wanted[definition.key], definition.run, definition.label))
      .filter((result): result is string => Boolean(result))
    if (this.hoverVideoActive) {
      const videoFailure = this.registerVideoShortcuts()
      if (videoFailure) failures.push(videoFailure)
    }

    if (failures.length) return { ok: false, error: failures.join('；'), saved: true }
    return { ok: true, saved: true }
  }

  dispose(): void {
    this.hoverVideoActive = false
    this.unregisterAll()
    this.keys = {
      bossKey: '',
      hideKey: '',
      summonKey: '',
      videoSummonKey: '',
      videoPreviousKey: '',
      videoNextKey: '',
      ideaKey: ''
    }
  }

  private registerVideoShortcuts(): string | undefined {
    if (!this.hoverVideoActive || this.videoShortcutsRegistered) return
    const failure = this.tryRegister(
      this.keys.videoPreviousKey,
      () => this.handlers?.previousVideo(),
      '视频上一条'
    ) || this.tryRegister(
      this.keys.videoNextKey,
      () => this.handlers?.nextVideo(),
      '视频下一条'
    )
    if (failure) {
      this.unregisterVideoShortcuts()
      return failure
    }
    this.videoShortcutsRegistered = true
  }

  private unregisterVideoShortcuts(): void {
    this.unregisterAccelerator(this.keys.videoPreviousKey)
    this.unregisterAccelerator(this.keys.videoNextKey)
    this.videoShortcutsRegistered = false
  }

  private tryRegister(accelerator: string | undefined, callback: () => void, label: string): string | undefined {
    if (!accelerator) return
    if (isMouseShortcut(accelerator)) {
      const error = mouseShortcutService.register(accelerator, callback)
      return error ? `${label}「${accelerator}」${error}` : undefined
    }
    try {
      const ok = globalShortcut.register(accelerator, callback)
      return ok ? undefined : `${label}「${accelerator}」已被其他程序占用`
    } catch {
      return `${label}「${accelerator}」不是合法的快捷键组合`
    }
  }

  private unregisterAccelerator(accelerator: string): void {
    if (!accelerator) return
    if (isMouseShortcut(accelerator)) mouseShortcutService.unregister(accelerator)
    else globalShortcut.unregister(accelerator)
  }

  private unregisterAll(): void {
    this.unregisterVideoShortcuts()
    mouseShortcutService.unregisterAll()
    globalShortcut.unregisterAll()
  }
}

export const shortcutService = new ShortcutService()

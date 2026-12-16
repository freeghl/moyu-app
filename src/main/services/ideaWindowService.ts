import { BrowserWindow, screen, type Display } from 'electron'
import { join } from 'node:path'
import { is } from '@electron-toolkit/utils'
import type { IdeaDockSide, IdeaDockState } from '@shared/idea'
import { resourcePath } from './assetPath'
import { lifecycle } from './lifecycle'

const PILL_WIDTH = 52
const PILL_HEIGHT = 76
const PANEL_WIDTH = 376
const PANEL_HEIGHT = 480
const PANEL_EDGE_GAP = 8

class IdeaWindowService {
  private win: BrowserWindow | null = null
  private ready = false
  private expanded = false
  private pinned = false
  private side: IdeaDockSide = 'right'
  private dockY: number | null = null
  private displayId: number | null = null
  private expandedPos: { x: number; y: number } | null = null
  private suppressBlurUntil = 0
  private programmaticMove = false

  getState(): IdeaDockState {
    return {
      expanded: this.expanded,
      side: this.side,
      pinned: this.pinned
    }
  }

  init(): void {
    const win = this.ensureWindow()
    const mountCapsule = (): void => {
      if (win.isDestroyed()) return
      this.expanded = false
      const bounds = this.computePillBounds()
      this.applyBounds(win, bounds)
      win.setAlwaysOnTop(true, 'floating')
      win.showInactive()
      this.emitState()
    }

    if (this.ready) {
      mountCapsule()
    } else {
      win.once('ready-to-show', mountCapsule)
    }
  }

  showDock(): void {
    if (this.expanded) {
      this.expand()
      return
    }
    const win = this.ensureWindow()
    const reveal = (): void => {
      if (win.isDestroyed()) return
      this.applyBounds(win, this.computePillBounds())
      win.setAlwaysOnTop(true, 'floating')
      if (!win.isVisible()) win.showInactive()
      this.emitState()
    }
    if (this.ready) reveal()
    else win.once('ready-to-show', reveal)
  }

  hideDock(): void {
    if (!this.win || this.win.isDestroyed()) return
    this.expanded = false
    if (this.win.isVisible()) {
      this.win.hide()
    }
    this.emitState()
  }

  isDockVisible(): boolean {
    return Boolean(this.win && !this.win.isDestroyed() && this.win.isVisible())
  }

  toggleDockVisible(): void {
    if (this.isDockVisible()) {
      this.hideDock()
    } else {
      this.showDock()
    }
  }

  expand(): void {
    const win = this.ensureWindow()
    this.expanded = true
    this.suppressBlurUntil = Date.now() + 250

    const reveal = (): void => {
      if (win.isDestroyed()) return
      this.expanded = true
      this.suppressBlurUntil = Date.now() + 250
      const bounds = this.computePanelBounds()
      this.applyBounds(win, bounds)
      win.setAlwaysOnTop(true, 'floating')
      if (!win.isVisible()) win.show()
      win.focus()
      this.emitState()
      win.webContents.send('idea:focus-input')
    }

    if (this.ready) {
      reveal()
    } else {
      win.once('ready-to-show', reveal)
    }
  }

  collapse(): void {
    if (!this.win || this.win.isDestroyed()) return
    this.expanded = false
    const bounds = this.computePillBounds()
    this.applyBounds(this.win, bounds)
    this.win.setAlwaysOnTop(true, 'floating')
    this.emitState()
  }

  toggleExpand(): void {
    if (!this.isDockVisible() || !this.expanded) {
      this.expand()
    } else {
      this.collapse()
    }
  }

  moveDock(x: number, y: number): void {
    if (!this.win || this.win.isDestroyed() || this.expanded) return
    if (!Number.isFinite(x) || !Number.isFinite(y)) return
    this.win.setPosition(Math.round(x), Math.round(y), false)
  }

  snapDock(): IdeaDockState {
    if (!this.win || this.win.isDestroyed()) return this.getState()
    const current = this.win.getBounds()
    const display = screen.getDisplayMatching(current)
    const area = display.workArea
    this.displayId = display.id

    const centerX = current.x + current.width / 2
    this.side = centerX < area.x + area.width / 2 ? 'left' : 'right'
    this.dockY = Math.max(
      area.y + 12,
      Math.min(area.y + area.height - PILL_HEIGHT - 12, current.y)
    )
    this.expandedPos = null

    if (!this.expanded) {
      this.applyBounds(this.win, this.computePillBounds())
    }
    this.emitState()
    return this.getState()
  }

  setPinned(pinned: boolean): boolean {
    this.pinned = Boolean(pinned)
    this.emitState()
    return this.pinned
  }

  dispose(): void {
    if (this.win && !this.win.isDestroyed()) {
      this.win.destroy()
    }
    this.win = null
    this.ready = false
    this.expanded = false
  }

  private ensureWindow(): BrowserWindow {
    if (this.win && !this.win.isDestroyed()) {
      return this.win
    }

    this.ready = false
    const win = new BrowserWindow({
      width: PILL_WIDTH,
      height: PILL_HEIGHT,
      frame: false,
      transparent: true,
      backgroundColor: '#00000000',
      thickFrame: false,
      resizable: true,
      minimizable: false,
      maximizable: false,
      fullscreenable: false,
      skipTaskbar: true,
      alwaysOnTop: true,
      show: false,
      hasShadow: false,
      icon: resourcePath('icon.png'),
      webPreferences: {
        preload: join(__dirname, '../preload/index.js'),
        sandbox: false,
        contextIsolation: true,
        nodeIntegration: false
      }
    })

    win.once('ready-to-show', () => {
      this.ready = true
    })

    win.webContents.on('did-finish-load', () => {
      if (win.isDestroyed()) return
      win.webContents.send('idea:dock-state', this.getState())
      if (this.expanded) {
        win.webContents.send('idea:focus-input')
      }
    })

    win.on('moved', () => {
      if (!this.expanded || this.programmaticMove || win.isDestroyed()) return
      const current = win.getBounds()
      const display = screen.getDisplayMatching(current)
      const area = display.workArea
      this.displayId = display.id
      const centerX = current.x + current.width / 2
      const nextSide: IdeaDockSide = centerX < area.x + area.width / 2 ? 'left' : 'right'
      const sideChanged = nextSide !== this.side
      this.side = nextSide
      this.dockY = Math.max(
        area.y + 8,
        Math.min(area.y + area.height - PILL_HEIGHT - 8, current.y)
      )
      this.expandedPos = { x: current.x, y: current.y }
      if (sideChanged) this.emitState()
    })

    win.on('blur', () => {
      if (this.expanded && !this.pinned && Date.now() > this.suppressBlurUntil) {
        this.collapse()
      }
    })

    win.on('close', (event) => {
      if (!lifecycle.isQuitting()) {
        event.preventDefault()
        this.collapse()
      }
    })

    win.on('closed', () => {
      this.win = null
      this.ready = false
      this.expanded = false
    })

    if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
      void win.loadURL(`${process.env['ELECTRON_RENDERER_URL']}#idea-quick`)
    } else {
      void win.loadFile(join(__dirname, '../renderer/index.html'), { hash: 'idea-quick' })
    }

    this.win = win
    return win
  }

  private emitState(): void {
    if (this.win && !this.win.isDestroyed()) {
      this.win.webContents.send('idea:dock-state', this.getState())
    }
  }

  private resolveDisplay(): Display {
    const displays = screen.getAllDisplays()
    if (this.displayId !== null) {
      const matched = displays.find((d) => d.id === this.displayId)
      if (matched) return matched
    }
    return screen.getPrimaryDisplay()
  }

  private resolveDockY(area: Electron.Rectangle, targetHeight: number): number {
    const baseY =
      this.dockY !== null ? this.dockY : area.y + Math.round(area.height * 0.28)
    const minY = area.y + 8
    const maxY = Math.max(minY, area.y + area.height - targetHeight - 8)
    return Math.max(minY, Math.min(maxY, baseY))
  }

  private computePillBounds(): Electron.Rectangle {
    const area = this.resolveDisplay().workArea
    this.displayId ??= this.resolveDisplay().id
    const y = this.resolveDockY(area, PILL_HEIGHT)
    this.dockY ??= y
    const x = this.side === 'left' ? area.x : area.x + area.width - PILL_WIDTH
    return { x, y, width: PILL_WIDTH, height: PILL_HEIGHT }
  }

  private applyBounds(win: BrowserWindow, bounds: Electron.Rectangle): void {
    this.programmaticMove = true
    try {
      win.setBounds(bounds, false)
    } finally {
      this.programmaticMove = false
    }
  }

  private computePanelBounds(): Electron.Rectangle {
    if (this.expandedPos) {
      const targetRect = {
        x: this.expandedPos.x,
        y: this.expandedPos.y,
        width: PANEL_WIDTH,
        height: PANEL_HEIGHT
      }
      const display = screen.getDisplayMatching(targetRect)
      const area = display.workArea
      const overlapX =
        Math.min(targetRect.x + PANEL_WIDTH, area.x + area.width) - Math.max(targetRect.x, area.x)
      const overlapY =
        Math.min(targetRect.y + PANEL_HEIGHT, area.y + area.height) - Math.max(targetRect.y, area.y)
      if (overlapX >= 80 && overlapY >= 80) {
        const clampedX = Math.max(
          area.x + 8,
          Math.min(area.x + area.width - PANEL_WIDTH - 8, targetRect.x)
        )
        const clampedY = Math.max(
          area.y + 8,
          Math.min(area.y + area.height - PANEL_HEIGHT - 8, targetRect.y)
        )
        return { x: clampedX, y: clampedY, width: PANEL_WIDTH, height: PANEL_HEIGHT }
      }
    }
    const area = this.resolveDisplay().workArea
    const y = this.resolveDockY(area, PANEL_HEIGHT)
    const x =
      this.side === 'left'
        ? area.x + PANEL_EDGE_GAP
        : area.x + area.width - PANEL_WIDTH - PANEL_EDGE_GAP
    return { x, y, width: PANEL_WIDTH, height: PANEL_HEIGHT }
  }
}

export const ideaWindowService = new IdeaWindowService()

import { BrowserWindow, clipboard, dialog, ipcMain } from 'electron'
import { writeFile } from 'node:fs/promises'
import type { IdeaCreateInput, IdeaUpdateInput } from '@shared/idea'
import { ideaStore, normalizeIdeaColor, normalizeIdeaStatus } from '../services/ideaStore'
import { ideaWindowService } from '../services/ideaWindowService'
import { windowService } from '../services/windowService'
import { isTrustedSender } from './guard'

let subscribed = false

export function registerIdeaIpc(): void {
  if (!subscribed) {
    subscribed = true
    ideaStore.subscribe((items) => {
      for (const win of BrowserWindow.getAllWindows()) {
        if (!win.isDestroyed()) {
          win.webContents.send('idea:changed', items)
        }
      }
    })
  }

  ipcMain.handle('idea:list', (event) => {
    if (!isTrustedSender(event)) return []
    return ideaStore.list()
  })

  ipcMain.handle('idea:add', (event, input: unknown) => {
    if (!isTrustedSender(event)) {
      throw new Error('来源不可信')
    }
    const raw = input && typeof input === 'object' ? (input as Partial<IdeaCreateInput>) : {}
    const content = typeof raw.content === 'string' ? raw.content.trim() : ''
    if (!content) {
      throw new Error('灵感内容不能为空')
    }
    return ideaStore.add({
      content,
      ...(raw.status !== undefined ? { status: normalizeIdeaStatus(raw.status) } : {}),
      ...(raw.color !== undefined ? { color: normalizeIdeaColor(raw.color) } : {})
    })
  })

  ipcMain.handle('idea:update', (event, input: unknown) => {
    if (!isTrustedSender(event)) return null
    if (!input || typeof input !== 'object') return null
    const raw = input as Partial<IdeaUpdateInput>
    if (typeof raw.id !== 'string' || !raw.id) return null

    const patch: IdeaUpdateInput = { id: raw.id }
    if (typeof raw.content === 'string') patch.content = raw.content
    if (typeof raw.pinned === 'boolean') patch.pinned = raw.pinned
    if (raw.status !== undefined) patch.status = normalizeIdeaStatus(raw.status)
    if (raw.color !== undefined) patch.color = normalizeIdeaColor(raw.color)
    if (typeof raw.aiNote === 'string') patch.aiNote = raw.aiNote
    return ideaStore.update(patch)
  })

  ipcMain.handle('idea:delete', (event, id: unknown) => {
    if (!isTrustedSender(event)) return false
    if (typeof id !== 'string' || !id) return false
    return ideaStore.delete(id)
  })

  ipcMain.handle('idea:open-quick', (event) => {
    if (!isTrustedSender(event)) return
    ideaWindowService.expand()
  })

  ipcMain.handle('idea:collapse-quick', (event) => {
    if (!isTrustedSender(event)) return
    ideaWindowService.collapse()
  })

  ipcMain.handle('idea:set-quick-pinned', (event, pinned: unknown) => {
    if (!isTrustedSender(event)) return false
    return ideaWindowService.setPinned(Boolean(pinned))
  })

  ipcMain.handle('idea:get-dock-state', (event) => {
    if (!isTrustedSender(event)) return ideaWindowService.getState()
    return ideaWindowService.getState()
  })

  ipcMain.handle('idea:move-dock', (event, x: unknown, y: unknown) => {
    if (!isTrustedSender(event)) return
    if (typeof x !== 'number' || typeof y !== 'number') return
    ideaWindowService.moveDock(x, y)
  })

  ipcMain.handle('idea:snap-dock', (event) => {
    if (!isTrustedSender(event)) return ideaWindowService.getState()
    return ideaWindowService.snapDock()
  })

  ipcMain.handle('idea:read-clipboard', (event) => {
    if (!isTrustedSender(event)) return ''
    return clipboard.readText()
  })

  ipcMain.handle('idea:export-markdown', async (event, markdown: unknown, defaultFileName: unknown) => {
    if (!isTrustedSender(event)) return { ok: false }
    if (typeof markdown !== 'string') return { ok: false }

    const today = new Date()
    const fallbackName = `ideas-${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}.md`
    const fileName =
      typeof defaultFileName === 'string' && defaultFileName.trim()
        ? defaultFileName.trim()
        : fallbackName

    const owner = BrowserWindow.fromWebContents(event.sender) ?? windowService.getMainWindow() ?? undefined
    const result = await dialog.showSaveDialog(owner as BrowserWindow, {
      title: '导出灵感库为 Markdown',
      defaultPath: fileName,
      filters: [{ name: 'Markdown 文件', extensions: ['md'] }]
    })

    if (result.canceled || !result.filePath) {
      return { ok: false, canceled: true }
    }

    await writeFile(result.filePath, markdown, 'utf8')
    return { ok: true, filePath: result.filePath }
  })

  ipcMain.handle('idea:open-full-vault', (event) => {
    if (!isTrustedSender(event)) return
    const mainWin = windowService.getMainWindow()
    if (!mainWin || mainWin.isDestroyed()) return
    ideaWindowService.collapse()
    if (!mainWin.isVisible()) mainWin.show()
    mainWin.focus()
    mainWin.webContents.send('idea:open-full-vault')
  })
}

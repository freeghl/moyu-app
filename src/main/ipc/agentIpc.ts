import { dialog, ipcMain, type IpcMainInvokeEvent } from 'electron'
import { readFileSync, realpathSync, statSync } from 'node:fs'
import { basename, relative } from 'node:path'
import type { Decision, Mission, Workspace } from '../../shared/agent'
import { openWorkbench } from '../services/agentService'
import { windowService } from '../services/windowService'
import { isTrustedSender } from './guard'

export function registerAgentIpc() {
  const roots = new Set<string>()
  let ready: ReturnType<typeof openWorkbench> | undefined
  function service(event: IpcMainInvokeEvent) {
    if (!isTrustedSender(event) || event.sender !== windowService.getMainWindow()?.webContents) {
      throw Error('非法来源')
    }
    return ready ??= openWorkbench(state => {
      const window = windowService.getMainWindow()
      if (window && !window.isDestroyed()) window.webContents.send('agents:change', state)
    }).then(workbench => {
      workbench.state.spaces.forEach(s => s.projects.forEach(p => roots.add(p)))
      return workbench
    })
  }

  ipcMain.handle('agents:load', async event => (await service(event)).state)
  ipcMain.handle('agents:save', async (event, space: Workspace) => {
    const workbench = await service(event)
    if (space.projects.some(p => !roots.has(p))) throw Error('请通过目录选择器添加项目')
    workbench.save(space)
  })
  ipcMain.handle('agents:start', async (event, input: Mission) => (await service(event)).start(input))
  ipcMain.handle('agents:decide', async (event, input: Decision) => (await service(event)).decide(input))
  ipcMain.handle('agents:pick', async (event, kind: string, root?: string) => {
    await service(event)
    if (kind === 'files' && (!root || !roots.has(root))) throw Error('未授权项目')
    const result = await dialog.showOpenDialog(windowService.getMainWindow()!, {
      defaultPath: kind === 'files' ? root : undefined,
      properties: kind === 'project' ? ['openDirectory'] : kind === 'files' ? ['openFile', 'multiSelections'] : ['openFile'],
      filters: kind === 'skill' ? [{ name: 'SKILL.md', extensions: ['md'] }] : []
    })
    if (result.canceled) return []
    return result.filePaths.map(file => {
      const path = realpathSync.native(file)
      if (kind === 'project') {
        roots.add(path)
        return path
      }
      if (kind === 'skill') {
        if (basename(path).toLowerCase() !== 'skill.md' || statSync(path).size > 32000) {
          throw Error('请选择 32 KB 以内的 SKILL.md')
        }
        return readFileSync(path, 'utf8')
      }
      return relative(root!, path).replaceAll('\\', '/')
    })
  })
}

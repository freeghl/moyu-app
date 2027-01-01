import { dialog, ipcMain, type IpcMainInvokeEvent } from 'electron'
import { readFileSync, realpathSync, statSync } from 'node:fs'
import { relative } from 'node:path'
import { writeFile } from 'node:fs/promises'
import type { GitRequest, AgentDefaults, AgentTeam, AgentEngine, Decision, Mission, Workspace } from '../../shared/agent'
import { validateEngine } from '../services/agentProtocol'
import { runAgent } from '../services/agentRunner'
import { readSnapshot, readSubscription } from '../services/agentSubscription'
import type { AgentModel } from '../../shared/agent'
import { discoverDesktopCodex, discoverDesktopWorkBuddy } from '../services/agentProgram'
import { cliStatus } from '../services/agentCli'
import { workspaceGit } from '../services/agentGit'
import { openWorkbench } from '../services/agentService'
import { sendTaskNotification } from '../services/notificationService'
import { windowService } from '../services/windowService'
import { isTrustedSender } from './guard'
import { mobileServer } from '../services/mobileServer'
import type { MobileCommand } from '../../shared/agentMobile'

export function registerAgentIpc() {
  const roots = new Set<string>()
  let ready: ReturnType<typeof openWorkbench> | undefined
  function openService() {
    return ready ??= openWorkbench(state => {
      mobileServer.changed()
      const window = windowService.getMainWindow()
      if (window && !window.isDestroyed()) window.webContents.send('agents:change', state)
    }, chunk => {
      mobileServer.output(chunk)
      const window = windowService.getMainWindow()
      if (window && !window.isDestroyed()) window.webContents.send('agents:output', chunk)
    }, payload => {
      mobileServer.notify(payload)
      sendTaskNotification(payload)
    }).then(workbench => {
      workbench.state.spaces.forEach(s => s.projects.forEach(p => roots.add(p)))
      return workbench
    })
  }
  function service(event: IpcMainInvokeEvent) {
    if (!isTrustedSender(event) || event.sender !== windowService.getMainWindow()?.webContents) {
      throw Error('非法来源')
    }
    return openService()
  }

  ipcMain.handle('agents:mobile', async (event, command: MobileCommand) =>
    mobileServer.control(await service(event), command))
  ipcMain.handle('agents:git-action', async (event, request: GitRequest) =>
    (await service(event)).gitAction(request))
  ipcMain.handle('agents:git', async (event, id: string) => {
    const space = (await service(event)).state.spaces.find(item => item.id === id)
    return space ? workspaceGit(space.projects) : []
  })
  ipcMain.handle('agents:load', async event => (await service(event)).state)
  ipcMain.handle('agents:catalog', async (event, id: string) => {
    await service(event)
    if (id === 'codex') return readSnapshot(id)
    if (id !== 'agy' && id !== 'opencode' && id !== 'workbuddy') throw Error('不支持查询该模型列表')
    const models: AgentModel[] = []
    const status = await cliStatus(id, models)
    return { models, status }
  })
  ipcMain.handle('agents:cli-status', async (event, id: string) => {
    await service(event)
    return cliStatus(id)
  })
  ipcMain.handle('agents:subscription', async (event, provider: string) => {
    await service(event)
    if (provider !== 'codex' && provider !== 'agy') throw Error('不支持此订阅')
    return readSubscription(provider)
  })
  ipcMain.handle('agents:configure', async (event, action: string, input: AgentEngine) => {
    const workbench = await service(event)
    if (action === 'scan') await Promise.all([discoverDesktopCodex(true), discoverDesktopWorkBuddy(true)])
    const parent = windowService.getMainWindow()!
    const filters = [{ name: 'Agent JSON', extensions: ['json'] }]
    if (action === 'import') {
      const result = await dialog.showOpenDialog(parent, { properties: ['openFile'], filters })
      if (result.canceled) return ''
      const path = result.filePaths[0]
      if (statSync(path).size > 65536) throw Error('配置文件不能超过 64 KB')
      const data = JSON.parse(readFileSync(path, 'utf8'))
      return { ...validateEngine({ ...data, id: '', profile: 'unbound' }), profile: '' }
    }
    if (action === 'export') {
      const data = { ...validateEngine(input), profile: '', id: '' }
      const file = await dialog.showSaveDialog(parent, { defaultPath: 'agent.json', filters })
      if (file.canceled || !file.filePath) return ''
      await writeFile(file.filePath, JSON.stringify(data, null, 2))
      return '已导出，不包含全局配置和环境变量的值'
    }
    if (action === 'test') {
      const engine = validateEngine(input)
      const answer = await runAgent(engine, '请只回复 OK', AbortSignal.timeout(60000), () => {})
      return '已收到响应 · ' + answer.slice(0, 160)
    }
    return workbench.configure(action, input)
  })
  ipcMain.handle('agents:team', async (event, action: 'save' | 'remove', team: AgentTeam) =>
    (await service(event)).team(action, team))
  ipcMain.handle('agents:save', async (event, space: Workspace) => {
    const workbench = await service(event)
    if (space.projects.some(p => !roots.has(p))) throw Error('请通过目录选择器添加项目')
    workbench.save(space)
  })
  ipcMain.handle('agents:save-defaults', async (event, defaults: AgentDefaults) =>
    (await service(event)).saveDefaults(defaults))
  ipcMain.handle('agents:start', async (event, input: Mission) => (await service(event)).start(input))
  ipcMain.handle('agents:decide', async (event, input: Decision) => (await service(event)).decide(input))
  ipcMain.handle('agents:pick', async (event, kind: string, root?: string) => {
    await service(event)
    if (kind === 'files' && (!root || !roots.has(root))) throw Error('未授权项目')
    const result = await dialog.showOpenDialog(windowService.getMainWindow()!, {
      defaultPath: kind === 'files' ? root : undefined,
      properties: kind === 'project' ? ['openDirectory'] : kind === 'files' ? ['openFile', 'multiSelections'] : ['openFile']
    })
    if (result.canceled) return []
    return result.filePaths.map(file => {
      const path = realpathSync.native(file)
      if (kind === 'program') return path
      if (kind === 'project') {
        roots.add(path)
        return path
      }
      return relative(root!, path).replaceAll('\\', '/')
    })
  })

  if (mobileServer.shouldAutoStart()) {
    void openService()
      .then(wb => mobileServer.tryAutoStart(wb))
      .catch(err => console.warn('[moyu] 自动开启手机访问失败：', err))
  }
}

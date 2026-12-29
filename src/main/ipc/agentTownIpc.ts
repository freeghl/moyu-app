import { ipcMain, type BrowserWindow, type IpcMainInvokeEvent } from 'electron'
import type {
  TownLogFilter,
  TownManualBuildRequest,
  TownManualUpgradeRequest,
  TownReplyChatRequest,
  TownSendChatRequest,
  TownSyncExchangeRequest,
  TownTriggerTickRequest,
  TownUpdateEconomyRequest,
  TownUpdateSimulationRequest
} from '@shared/agentTown'
import { agentTownService } from '../services/agentTownService'
import { windowService } from '../services/windowService'
import { isTrustedSender } from './guard'

function assertTrustedMainWindow(event: IpcMainInvokeEvent): void {
  if (!isTrustedSender(event) || event.sender !== windowService.getMainWindow()?.webContents) {
    throw new Error('来源不可信')
  }
}

export function registerAgentTownIpc(): void {
  ipcMain.handle('agent-town:load', (event) => {
    assertTrustedMainWindow(event)
    return agentTownService.load()
  })

  ipcMain.handle('agent-town:sync-exchange', (event, input?: TownSyncExchangeRequest) => {
    assertTrustedMainWindow(event)
    return agentTownService.syncAndExchange(input)
  })

  ipcMain.handle('agent-town:trigger-tick', (event, input?: TownTriggerTickRequest) => {
    assertTrustedMainWindow(event)
    return agentTownService.triggerTick(input)
  })

  ipcMain.handle('agent-town:update-economy', (event, patch: TownUpdateEconomyRequest) => {
    assertTrustedMainWindow(event)
    return agentTownService.updateEconomy(patch)
  })

  ipcMain.handle('agent-town:update-simulation', (event, patch: TownUpdateSimulationRequest) => {
    assertTrustedMainWindow(event)
    return agentTownService.updateSimulation(patch)
  })

  ipcMain.handle('agent-town:build', (event, input: TownManualBuildRequest) => {
    assertTrustedMainWindow(event)
    return agentTownService.build(input)
  })

  ipcMain.handle('agent-town:upgrade', (event, input: TownManualUpgradeRequest) => {
    assertTrustedMainWindow(event)
    return agentTownService.upgrade(input)
  })

  ipcMain.handle('agent-town:send-chat', (event, input: TownSendChatRequest) => {
    assertTrustedMainWindow(event)
    return agentTownService.sendChat(input)
  })

  ipcMain.handle('agent-town:reply-chat', (event, input: TownReplyChatRequest) => {
    assertTrustedMainWindow(event)
    return agentTownService.replyChat(input)
  })

  ipcMain.handle('agent-town:query-logs', (event, filter?: TownLogFilter) => {
    assertTrustedMainWindow(event)
    return agentTownService.queryLogs(filter)
  })

  ipcMain.handle('agent-town:reset', (event, options?: { keepConfig?: boolean }) => {
    assertTrustedMainWindow(event)
    return agentTownService.reset(options)
  })
}

export function setupAgentTownEvents(window: BrowserWindow): () => void {
  const unsubscribe = agentTownService.subscribe((townEvent) => {
    if (!window.isDestroyed()) {
      window.webContents.send('agent-town:event', townEvent)
    }
  })
  window.once('closed', unsubscribe)
  return () => {
    window.removeListener('closed', unsubscribe)
    unsubscribe()
  }
}

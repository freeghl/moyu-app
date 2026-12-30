import { BrowserWindow, dialog, ipcMain } from 'electron'
import { writeFile } from 'node:fs/promises'
import type {
  MeetingAudioSource,
  MeetingModelId,
  MeetingModelMirror,
  MeetingProcessOptions,
  MeetingSegmentPatch,
  MeetingUpdatePatch
} from '@shared/meeting'
import { meetingModelService } from '../services/meetingModelService'
import { meetingService } from '../services/meetingService'
import { meetingStore } from '../services/meetingStore'
import { windowService } from '../services/windowService'
import { isTrustedSender } from './guard'

let subscribed = false

function broadcast(channel: string, payload: unknown): void {
  for (const win of BrowserWindow.getAllWindows()) {
    if (!win.isDestroyed()) {
      win.webContents.send(channel, payload)
    }
  }
}

export function registerMeetingIpc(): void {
  if (!subscribed) {
    subscribed = true
    meetingStore.subscribe((records) => broadcast('meeting:changed', records))
    meetingModelService.subscribeProgress((event) => broadcast('meeting:model-progress', event))
    meetingService.subscribeCaption((event) => broadcast('meeting:live-caption', event))
    meetingService.subscribeJobProgress((event) => broadcast('meeting:job-progress', event))
  }

  // Models
  ipcMain.handle('meeting:models-state', (event) => {
    if (!isTrustedSender(event)) throw new Error('来源不可信')
    return meetingModelService.getState()
  })

  ipcMain.handle('meeting:models-mirror', (event, mirror: MeetingModelMirror) => {
    if (!isTrustedSender(event)) throw new Error('来源不可信')
    return meetingModelService.setMirror(mirror)
  })

  ipcMain.handle('meeting:models-download', (event, modelIds?: MeetingModelId[]) => {
    if (!isTrustedSender(event)) throw new Error('来源不可信')
    return meetingModelService.downloadModels(modelIds)
  })

  ipcMain.handle('meeting:models-cancel', (event) => {
    if (!isTrustedSender(event)) return
    meetingModelService.cancelDownload()
  })

  ipcMain.handle('meeting:models-import', (event, modelId: MeetingModelId) => {
    if (!isTrustedSender(event)) throw new Error('来源不可信')
    return meetingModelService.importModelFile(modelId)
  })

  ipcMain.handle('meeting:models-open-dir', (event) => {
    if (!isTrustedSender(event)) return
    return meetingModelService.openModelsDir()
  })

  // Live recording
  ipcMain.handle(
    'meeting:record-start',
    (event, input: { title?: string; source: MeetingAudioSource }) => {
      if (!isTrustedSender(event)) throw new Error('来源不可信')
      return meetingService.startRecording(input)
    }
  )

  ipcMain.handle('meeting:record-chunk', (event, meetingId: string, pcm16: ArrayBuffer) => {
    if (!isTrustedSender(event)) return
    return meetingService.pushRecordingChunk(meetingId, pcm16)
  })

  ipcMain.handle(
    'meeting:record-stop',
    (event, meetingId: string, options?: MeetingProcessOptions) => {
      if (!isTrustedSender(event)) throw new Error('来源不可信')
      return meetingService.stopRecording(meetingId, options)
    }
  )

  ipcMain.handle('meeting:record-cancel', (event, meetingId: string) => {
    if (!isTrustedSender(event)) return false
    return meetingService.cancelRecording(meetingId)
  })

  // Import audio (chunked)
  ipcMain.handle(
    'meeting:import-begin',
    (event, input: { title: string; durationSec: number }) => {
      if (!isTrustedSender(event)) throw new Error('来源不可信')
      return meetingService.beginImportAudio(input)
    }
  )

  ipcMain.handle('meeting:import-chunk', (event, meetingId: string, pcm16: ArrayBuffer) => {
    if (!isTrustedSender(event)) return
    return meetingService.appendImportChunk(meetingId, pcm16)
  })

  ipcMain.handle(
    'meeting:import-finish',
    (event, meetingId: string, options?: MeetingProcessOptions) => {
      if (!isTrustedSender(event)) throw new Error('来源不可信')
      return meetingService.finishImportAudio(meetingId, options)
    }
  )

  // Reprocess
  ipcMain.handle(
    'meeting:reprocess',
    (event, meetingId: string, options?: MeetingProcessOptions) => {
      if (!isTrustedSender(event)) throw new Error('来源不可信')
      return meetingService.reprocessMeeting(meetingId, options)
    }
  )

  // CRUD & export
  ipcMain.handle('meeting:list', (event) => {
    if (!isTrustedSender(event)) return []
    return meetingStore.list()
  })

  ipcMain.handle('meeting:get', (event, id: string) => {
    if (!isTrustedSender(event)) return null
    return meetingStore.get(id)
  })

  ipcMain.handle('meeting:update', (event, patch: MeetingUpdatePatch) => {
    if (!isTrustedSender(event)) return null
    return meetingStore.update(patch)
  })

  ipcMain.handle(
    'meeting:rename-speaker',
    (event, meetingId: string, speakerId: string, name: string) => {
      if (!isTrustedSender(event)) return null
      return meetingStore.renameSpeaker(meetingId, speakerId, name)
    }
  )

  ipcMain.handle(
    'meeting:update-segment',
    (event, meetingId: string, segmentId: string, patch: MeetingSegmentPatch) => {
      if (!isTrustedSender(event)) return null
      return meetingStore.updateSegment(meetingId, segmentId, patch)
    }
  )

  ipcMain.handle('meeting:delete', (event, id: string) => {
    if (!isTrustedSender(event)) return false
    return meetingStore.delete(id)
  })

  ipcMain.handle(
    'meeting:export-markdown',
    async (event, markdown: unknown, defaultFileName: unknown) => {
      if (!isTrustedSender(event) || typeof markdown !== 'string') return { ok: false }
      const today = new Date()
      const fallback = `meeting-${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}.md`
      const fileName =
        typeof defaultFileName === 'string' && defaultFileName.trim()
          ? defaultFileName.trim().replace(/[<>:"/\\|?*]/g, '_')
          : fallback
      const owner =
        BrowserWindow.fromWebContents(event.sender) ?? windowService.getMainWindow() ?? undefined
      const result = await dialog.showSaveDialog(owner as BrowserWindow, {
        title: '导出会议纪要为 Markdown',
        defaultPath: fileName,
        filters: [{ name: 'Markdown 文件', extensions: ['md'] }]
      })
      if (result.canceled || !result.filePath) {
        return { ok: false, canceled: true }
      }
      await writeFile(result.filePath, markdown, 'utf8')
      return { ok: true, filePath: result.filePath }
    }
  )
}

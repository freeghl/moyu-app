import { Notification } from 'electron'
import type { TaskNotifyPayload } from '../../shared/agent'
import { resourcePath } from './assetPath'
import { preferenceStore } from './preferenceStore'
import { windowService } from './windowService'

const TASK_NOTIFY_DEDUP_MS = 5000
const recentTaskNotifications = new Map<string, number>()

function shouldSuppressDuplicate(payload: TaskNotifyPayload): boolean {
  const now = Date.now()
  for (const [key, timestamp] of recentTaskNotifications) {
    if (now - timestamp >= TASK_NOTIFY_DEDUP_MS) recentTaskNotifications.delete(key)
  }
  const dedupKey = payload.status === 'chat'
    ? `${payload.taskId}:chat:${payload.body.slice(0, 40)}`
    : `${payload.taskId}:${payload.status}`
  const last = recentTaskNotifications.get(dedupKey)
  if (last != null && now - last < TASK_NOTIFY_DEDUP_MS) return true
  recentTaskNotifications.set(dedupKey, now)
  return false
}

export interface DesktopNotificationOptions {
  title: string
  body: string
  onClick?: () => void
}

/** 恢复并聚焦应用主窗口 */
export function focusMainWindow(): void {
  const window = windowService.getMainWindow()
  if (!window || window.isDestroyed()) return
  if (window.isMinimized()) window.restore()
  window.show()
  window.focus()
}

/**
 * 发送系统桌面通知（安全校验 Notification.isSupported()，异常时安全降级）。
 * 点击通知默认恢复并聚焦主窗口。
 */
export function showDesktopNotification(options: DesktopNotificationOptions): boolean {
  try {
    if (!Notification.isSupported()) return false
    const notification = new Notification({
      title: options.title,
      body: options.body,
      icon: resourcePath('icon.png')
    })
    notification.on('click', () => {
      try {
        if (options.onClick) options.onClick()
        else focusMainWindow()
      } catch (error) {
        console.warn('[moyu] 处理桌面通知点击失败：', error)
      }
    })
    notification.on('failed', (_event, error) => {
      console.warn('[moyu] 桌面通知发送失败：', error)
    })
    notification.show()
    return true
  } catch (error) {
    console.warn('[moyu] 创建桌面通知异常：', error)
    return false
  }
}

/**
 * 发送任务状态提醒：受全局偏好 settings.taskNotify 控制并做短窗去重，
 * 同时派发系统桌面通知与渲染进程事件 'agents:task-notify'。
 */
export function sendTaskNotification(payload: TaskNotifyPayload): boolean {
  if (preferenceStore.getCached()?.settings.taskNotify === false) return false
  if (shouldSuppressDuplicate(payload)) return false

  const window = windowService.getMainWindow()
  if (window && !window.isDestroyed()) {
    try {
      window.webContents.send('agents:task-notify', payload)
    } catch (error) {
      console.warn('[moyu] 发送任务通知 IPC 事件失败：', error)
    }
  }
  return showDesktopNotification({
    title: payload.title,
    body: payload.body
  })
}

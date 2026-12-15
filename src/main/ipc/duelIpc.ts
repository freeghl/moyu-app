import { ipcMain, type IpcMainEvent } from 'electron'
import { addresses, DuelRoom } from '../services/duelService'
import { isTrustedSender } from './guard'

export function registerDuelIpc() {
  const rooms = new Map<number, DuelRoom>()

  function open(event: IpcMainEvent) {
    const sender = event.sender
    const id = sender.id
    rooms.get(id)?.close()
    if (!rooms.has(id)) {
      const clean = () => {
        rooms.get(id)?.close()
        rooms.delete(id)
        sender.removeListener('destroyed', clean)
        sender.removeListener('did-start-loading', clean)
        sender.removeListener('render-process-gone', clean)
      }
      sender.once('destroyed', clean)
      sender.once('did-start-loading', clean)
      sender.once('render-process-gone', clean)
    }
    const room = new DuelRoom(message => {
      if (!sender.isDestroyed() && rooms.get(id) === room) sender.send('duel:event', message)
    })
    rooms.set(id, room)
    return room
  }

  ipcMain.handle('duel:addresses', event => isTrustedSender(event) ? addresses() : [])
  ipcMain.on('duel:host', (event, address, hero) => {
    if (isTrustedSender(event)) open(event).host(address, hero)
  })
  ipcMain.on('duel:join', (event, code, hero) => {
    if (isTrustedSender(event)) open(event).join(code, hero)
  })
  ipcMain.on('duel:input', (event, mask) => {
    if (isTrustedSender(event)) rooms.get(event.sender.id)?.input(mask)
  })
  ipcMain.on('duel:choose', (event, hero, stage, ready) => {
    if (isTrustedSender(event)) rooms.get(event.sender.id)?.choose(hero, stage, ready)
  })
  ipcMain.on('duel:leave', event => {
    if (isTrustedSender(event)) rooms.get(event.sender.id)?.close()
  })
}

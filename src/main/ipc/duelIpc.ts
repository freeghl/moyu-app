import { ipcMain, type IpcMainEvent } from 'electron'
import { DuelRoom } from '../services/duelService'
import { ArenaRoom } from '../services/arenaService'
import { addresses } from '../services/lanRoom'
import { isTrustedSender } from './guard'

function roomSessions<T extends { close(): void }>(channel: string, create: (emit: (message: unknown) => void) => T) {
  const rooms = new Map<number, T>()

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
    const room = create(message => {
      if (!sender.isDestroyed() && rooms.get(id) === room) sender.send(channel, message)
    })
    rooms.set(id, room)
    return room
  }

  return { rooms, open }
}

export function registerDuelIpc() {
  const { rooms, open } = roomSessions('duel:event', emit => new DuelRoom(emit))
  const arena = roomSessions('arena:event', emit => new ArenaRoom(emit))
  ipcMain.on('arena:discover', event => {
    if (isTrustedSender(event)) arena.open(event).discover()
  })
  ipcMain.on('arena:host', (event, address) => {
    if (isTrustedSender(event)) arena.open(event).host(address)
  })
  ipcMain.on('arena:join', (event, code) => {
    if (isTrustedSender(event)) arena.open(event).join(code)
  })
  ipcMain.on('arena:input', (event, input) => {
    if (isTrustedSender(event)) arena.rooms.get(event.sender.id)?.input(input)
  })
  ipcMain.on('arena:leave', event => {
    if (isTrustedSender(event)) arena.rooms.get(event.sender.id)?.close()
  })
  ipcMain.handle('duel:addresses', event => isTrustedSender(event) ? addresses() : [])
  ipcMain.on('duel:discover', (event, address) => {
    if (isTrustedSender(event)) open(event).discover(address)
  })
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

import { randomInt } from 'node:crypto'
import type { Socket } from 'node:net'
import { networkInterfaces } from 'node:os'

const alphabet = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'

// 25 位私网地址索引 + 15 位随机房间标识，无需广播发现。
const ranges = [
  [0x0a000000, 2 ** 24],
  [0xac100000, 2 ** 20],
  [0xc0a80000, 2 ** 16]
]

export function addressIndex(address: string) {
  const ip = address.split('.').reduce((n, part) => n * 256 + Number(part), 0)
  let offset = 0
  for (const [base, size] of ranges) {
    if (ip >= base && ip < base + size) return offset + ip - base
    offset += size
  }
  return -1
}

export function addresses() {
  return Object.entries(networkInterfaces()).flatMap(([name, list]) =>
    (list ?? []).filter(i => !i.internal && i.family === 'IPv4' && addressIndex(i.address) >= 0)
      .map(i => ({ name, address: i.address }))
  )
}

export function makeCode(address: string) {
  let value = addressIndex(address) * 32768 + randomInt(32768)
  let code = ''
  for (let i = 0; i < 8; i++) {
    code = alphabet[value % 32] + code
    value = Math.floor(value / 32)
  }
  return code
}

export function decode(code: string) {
  if (typeof code !== 'string' || code.length !== 8 || [...code].some(c => !alphabet.includes(c))) return
  let index = Math.floor([...code].reduce((v, c) => v * 32 + alphabet.indexOf(c), 0) / 32768)
  for (const [base, size] of ranges) {
    if (index < size) return [24, 16, 8, 0].map(bits => ((base + index) >>> bits) & 255).join('.')
    index -= size
  }
}

export function listenLines(socket: Socket, receive: (line: string) => void) {
  socket.setNoDelay(true)
  const timeout = setTimeout(() => socket.destroy(), 5000)
  socket.on('error', () => socket.destroy())
  socket.on('close', () => clearTimeout(timeout))
  let buffer = ''
  socket.setEncoding('utf8')
  socket.on('data', chunk => {
    buffer += chunk
    let end: number
    while ((end = buffer.indexOf('\n')) >= 0) {
      if (end > 4096) return socket.destroy()
      const line = buffer.slice(0, end)
      buffer = buffer.slice(end + 1)
      try {
        receive(line)
        timeout.refresh()
      } catch {
        return socket.destroy()
      }
      if (socket.destroyed) return
    }
    if (buffer.length > 4096) socket.destroy()
  })
}

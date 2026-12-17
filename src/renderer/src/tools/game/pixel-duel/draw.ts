import { contact, floorAt, levels, roster, starSpirit, terrain, type Fight, type Player } from '@shared/pixelDuel'
import { loadFighters, colors } from './fighters'
import { effects } from './effects'
import roof from './roof.png'
import arenas from './arenas.png'
import chibiFront from './chibi-front.png'
import chibiSide from './chibi-side.png'

export async function createStage(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')!
  const scenes = [roof, arenas].map(src => {
    const image = new Image()
    image.src = src
    return image
  })
  const chibi = [chibiFront, chibiSide].map(src => {
    const image = new Image()
    image.src = src
    return image
  })
  const [paintFighter] = await Promise.all([loadFighters(), ...scenes.map(image => image.decode()), ...chibi.map(image => image.decode())])
  let zoom = 1
  let center = 240
  let last = 0
  ctx.setTransform(canvas.width / 480, 0, 0, canvas.height / 240, 0, 0)
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  const shade = ctx.createLinearGradient(0, 0, 0, 65)
  shade.addColorStop(0, '#100e2acc')
  shade.addColorStop(1, '#100e2a00')

  function label(x: number, y: number, text: string, color: string) {
    ctx.textAlign = 'center'
    ctx.font = 'italic bold 9px "Microsoft YaHei", sans-serif'
    ctx.fillStyle = '#110e28df'
    ctx.beginPath()
    ctx.roundRect(x - 25, y - 10, 50, 14, 4)
    ctx.fill()
    ctx.fillStyle = color
    ctx.fillText(text, x, y)
  }

  function drawStarSpirit(p: Player, foe: Player) {
    const age = starSpirit.duration - p.assist
    const fade = Math.min(1, age / 16, p.assist / 24)
    const charge = p.assistCd <= p.assist ? Math.max(0, 1 - p.assistCd / 16) : 0
    const flash = p.assistHit / 12
    const x = Math.max(17, Math.min(463, p.x - p.dir * 28))
    const y = 207 - p.y - 62 + Math.sin(age / 14) * 4 - charge * 5
    ctx.save()
    ctx.translate(x, y)
    ctx.lineCap = 'round'
    if (flash || (charge && Math.abs(foe.x - p.x) <= starSpirit.reach)) {
      ctx.save()
      ctx.globalCompositeOperation = 'lighter'
      ctx.globalAlpha = flash || charge * .45
      ctx.beginPath()
      ctx.moveTo(0, 0)
      ctx.lineTo(foe.x - x, 207 - foe.y - 38 - y)
      ctx.lineWidth = flash ? 6 * flash : 1
      ctx.strokeStyle = '#ff702a'
      ctx.stroke()
      if (flash) {
        ctx.lineWidth = 2 * flash
        ctx.strokeStyle = '#fff6bc'
        ctx.stroke()
      }
      ctx.restore()
    }
    ctx.globalAlpha = fade
    const size = fade * (1 + charge * .22 + flash * .3)
    ctx.scale(size, size)
    ctx.strokeStyle = '#ffdc89'
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.ellipse(0, -13, 6, 1.6, -.14, 0, Math.PI * 2)
    ctx.stroke()
    for (const side of [-1, 1]) {
      ctx.save()
      ctx.scale(side, 1)
      ctx.rotate(Math.sin(age / 4) * .28)
      ctx.fillStyle = '#fff1c1'
      ctx.beginPath()
      ctx.moveTo(5, 0)
      ctx.quadraticCurveTo(13, -3, 16, -7)
      ctx.quadraticCurveTo(15, 4, 5, 4)
      ctx.fill()
      ctx.restore()
    }
    ctx.beginPath()
    for (let i = 0; i < 16; i++) {
      const r = i % 2 ? 6 : i % 4 ? 8 : 11
      ctx.lineTo(Math.cos(i * Math.PI / 8) * r, Math.sin(i * Math.PI / 8) * r)
    }
    ctx.closePath()
    ctx.fillStyle = flash ? '#fff2a9' : '#ff873d'
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = '#482134'
    for (const dx of [-2.5, 2.5]) ctx.fillRect(dx + p.dir - 1, -2, 2, age % 137 < 5 ? 1 : 4)
    ctx.restore()
  }

  return (fight: Fight, t: number) => {
    const [a,b] = fight.players
    const dt = Math.min(60, t - last)
    last = t
    const ko = fight.ending && (!a.hp || !b.hp)
    const slam = fight.freeze && fight.players.some(p => p.spark === 17 && p.heavy && p.impact < 3)
    const target = ko ? 1.38 : 1 + .21 * Math.max(0, 1 - Math.abs(a.x - b.x) / 260) + (slam ? .055 : 0)
    zoom += (target - zoom) * (1 - Math.exp(-dt / 115))
    center += ((a.x + b.x) / 2 - center) * (1 - Math.exp(-dt / 80))
    const scroll = Math.max(0, Math.min(480 * (zoom - 1), center * zoom - 240))
    const shake = ko ? Math.max(0, fight.ending - 103) * .18 : fight.freeze && fight.players.some(p => p.spark === 17 && p.impact < 3) ? fight.freeze * (slam ? .55 : .32) : 0
    ctx.save()
    ctx.translate(shake * Math.sin(t * .24), shake * .5 * Math.cos(t * .16))
    ctx.translate(-scroll, (1 - zoom) * 171)
    ctx.scale(zoom, zoom)
    if (fight.stage === 0) ctx.drawImage(scenes[0], -6, -3, 492, 246)
    else ctx.drawImage(scenes[1], 0, (fight.stage - 1) * 512 + 2, 1024, 506, -6, -3, 492, 246)
    ctx.fillStyle = shade
    ctx.fillRect(0, 0, 480, 65)
    for (let i = 0; i < [23, 100, 46, 85][fight.stage]; i++) {
      const wet = fight.stage === 1
      const cold = fight.stage === 3
      const x = (i * 79 + t / (wet ? 14 : 52)) % 490
      const y = (i * 33 + t / (wet ? 2.9 : 85)) % 240 + Math.sin(i + t / 550) * 6
      if (wet) {
        ctx.fillStyle = '#a8eaff72'
        ctx.beginPath()
        ctx.ellipse(x, y, 6, .28, 1.36, 0, Math.PI * 2)
        ctx.fill()
        if (i % 6 === 0) ctx.fillRect(x, 198 + i % 34, 5, .5)
        continue
      }
      ctx.beginPath()
      ctx.ellipse(x, y, cold ? 1 : 1.9, .7, i + t / 720, 0, Math.PI * 2)
      ctx.fillStyle = cold ? "#ffffffdc" : i % 2 ? '#ffbacec0' : '#ffefd7a0'
      ctx.fill()
    }
    const edge = ['#ffb675', '#55e9ff', '#ffa7d2', '#c5f4ff'][fight.stage]
    ctx.save()
    ctx.beginPath()
    for (const [x, height] of terrain[fight.stage]) ctx.lineTo(x, 207 - height)
    ctx.lineTo(480, 217)
    ctx.lineTo(0, 217)
    const face = ctx.createLinearGradient(0, 185, 0, 217)
    face.addColorStop(0, '#493a60')
    face.addColorStop(.85, '#100f25ed')
    face.addColorStop(1, '#100f2500')
    ctx.fillStyle = face
    ctx.fill()
    ctx.strokeStyle = edge
    ctx.shadowColor = edge
    ctx.shadowBlur = 8
    ctx.lineWidth = 1.2
    ctx.beginPath()
    for (const [x, height] of terrain[fight.stage]) ctx.lineTo(x, 207 - height)
    ctx.stroke()
    ctx.fillStyle = edge
    for (let x = 8; x < 480; x += 16) {
      ctx.globalAlpha = x % 64 === 8 ? .8 : .35
      ctx.fillRect(x - 2, 210 - floorAt(fight.stage, x), 4, 1)
    }
    ctx.restore()
    const eclipse = fight.players.find(p => roster[p.hero].id === 'claude' && p.move === 3 && p.super && p.attack)
    if (eclipse) {
      ctx.save()
      ctx.globalAlpha = Math.min(1, eclipse.attack / 6)
      ctx.fillStyle = '#100921db'
      ctx.fillRect(0, 0, 480, 240)
      const x = eclipse.aim
      const y = 78
      const halo = ctx.createRadialGradient(x, y, 31, x, y, 155)
      halo.addColorStop(0, '#fff2b4')
      halo.addColorStop(.05, '#ff802f')
      halo.addColorStop(.34, '#ab30478c')
      halo.addColorStop(1, '#420d6500')
      ctx.fillStyle = halo
      ctx.fillRect(x - 155, y - 155, 310, 310)
      ctx.fillStyle = '#100922'
      ctx.beginPath()
      ctx.arc(x, y, 30, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#ffdb91'
      for (let i = 0; i < 96; i++) {
        const angle = i * 2.4
        const r = 40 + (i * 71 + t * .08) % 350
        ctx.fillRect(x + r * Math.cos(angle), y + r * Math.sin(angle), i % 3 + 1, 1)
      }
      ctx.restore()
    } else if (fight.players.some(p => p.move === 3 && p.attack > 6)) {
      ctx.fillStyle = '#110b325e'
      ctx.fillRect(0, 0, 480, 240)
    }
    for (const p of fight.players) {
      ctx.save()
      ctx.translate(p.x, 207)
      ctx.scale(p.dir, 1)
      ctx.beginPath()
      ctx.ellipse(0, -p.floor, 23 - Math.min(11, (p.y - p.floor) / 8), 3.4, 0, 0, Math.PI * 2)
      ctx.fillStyle = '#110e29a8'
      ctx.fill()
      ctx.translate(0, -p.y)
      if (p.blink) {
        ctx.save()
        ctx.globalAlpha = p.blink / 16
        ctx.translate((p.origin - p.x) * p.dir, 0)
        ctx.filter = roster[p.hero].id === 'yeyan' ? 'brightness(.5) hue-rotate(30deg)' : 'brightness(2)'
        paintFighter(ctx, p, t)
        ctx.restore()
      }
      if (p.dash) {
        for (const n of [3, 2, 1]) {
          ctx.save()
          ctx.globalAlpha = .41 - n * .1
          ctx.translate(-n * p.vx * p.dir * 1.6, 0)
          paintFighter(ctx, p, t)
          ctx.restore()
        }
      }
      paintFighter(ctx, p, t, fight.ending || (fight.result ? 1 : 0))
      ctx.restore()
    }
    fight.players.forEach((p, i) => {
      if (fight.ending || fight.result) return
      if (p.pup) {
        const burst = p.pupHit ? 1 - p.pup / 16 : 0
        const flight = 76 - p.pup
        const image = chibi[1]
        const height = 34 + burst * 12
        const width = height * image.width / image.height
        const y = 207 - 36
        ctx.save()
        ctx.translate(p.pupX, y)
        if (p.pupHit) {
          ctx.save()
          ctx.globalCompositeOperation = 'lighter'
          ctx.globalAlpha = Math.max(0, 1 - burst)
          ctx.strokeStyle = '#8fe6ff'
          ctx.lineWidth = 4
          ctx.beginPath()
          ctx.arc(0, 0, 12 + burst * 30, 0, Math.PI * 2)
          ctx.stroke()
          ctx.restore()
          ctx.globalAlpha = Math.max(0, 1 - burst)
          ctx.rotate(p.pupDir * .95 * (1 - burst))
        } else {
          for (let n = Math.min(3, flight); n > 0; n--) {
            ctx.save()
            ctx.globalAlpha = .2 - n * .04
            ctx.translate(-n * p.pupDir * 9, Math.sin((flight - n) * .22) * 3)
            ctx.rotate(p.pupDir * .95)
            ctx.scale(-p.pupDir, 1)
            ctx.drawImage(image, -width / 2, -height / 2, width, height)
            ctx.restore()
          }
          ctx.translate(0, Math.sin(flight * .22) * 3)
          ctx.save()
          ctx.strokeStyle = '#8fe6ff'
          ctx.lineWidth = .8
          for (let n = 0; n < 12; n++) {
            const d = (n * 13 + flight * 4) % 46
            if (d > flight * 9) continue
            ctx.globalAlpha = 1 - d / 46
            ctx.beginPath()
            ctx.arc(-p.pupDir * (d + 8), Math.sin(n * 4) * (6 + d * .22), 1 + n % 3, 0, Math.PI * 2)
            ctx.stroke()
          }
          ctx.restore()
          ctx.rotate(p.pupDir * (.95 + Math.cos(flight * .22) * .08))
        }
        ctx.save()
        ctx.scale(-p.pupDir, 1)
        ctx.drawImage(image, -width / 2, -height / 2, width, height)
        ctx.restore()
        ctx.restore()
        return
      }
      if (!p.assist || !p.hp) return
      const foe = fight.players[1 - i]
      if (roster[p.hero].id === 'claude') return drawStarSpirit(p, foe)
      const hoverX = p.x - p.dir * 24 + Math.sin(t / 260 + i) * 3
      const hoverY = 207 - p.y - 70 + Math.sin(t / 210 + i) * 3
      let x = hoverX
      let y = hoverY
      let image = chibi[0]
      // 协战在冷却归零时命中，提前 8 帧俯冲，再用 12 帧回到肩侧。
      const k = p.assistHit ? p.assistHit / 12 : Math.max(0, 1 - p.assistCd / 8)
      const w = k * k * (3 - 2 * k)
      if (w > 0) {
        const tx = foe.x - p.dir * 12
        const ty = 207 - foe.y - 36
        x += (tx - x) * w
        y += (ty - y) * w - Math.sin(k * Math.PI) * (p.assistHit ? 22 : 8)
        image = chibi[1]
      }
      ctx.save()
      ctx.globalAlpha = Math.min(1, p.assist / 24, (540 - p.assist) / 10)
      ctx.translate(x, y)
      ctx.rotate(p.dir * w * .7)
      if (image === chibi[1]) ctx.scale(-p.dir, 1)
      const height = 29 + w * 3
      const width = height * image.width / image.height
      ctx.drawImage(image, -width / 2, -height / 2, width, height)
      ctx.restore()
    })
    fight.players.forEach((p, i) => {
      const x = p.x, y = 207 - p.y
      ctx.save()
      ctx.translate(x, y)
      ctx.scale(p.dir, 1)
      effects(ctx, p)
      ctx.restore()
      if (p.hp) {
        const lx = Math.max(32, Math.min(448, x - 18 * p.dir))
        const ly = Math.max(58, y - 86)
        if (p.counter) label(lx, ly, '精准 · 反击', '#ffed7f')
        else if (p.ice) label(lx, ly, '冻结', '#98efff')
        else if (p.spark && p.impact >= 2) {
          label(lx, ly, ['', '', '防御失误', '格挡', '精准格挡'][p.impact], ['','','#ff946b','#71ffff','#fff980'][p.impact])
        } else if (p.attack && p.launcher) {
          label(lx, ly, p.confirmed ? '追踢 K + J' : '挑空', '#ffdb89')
        } else if (p.attack > contact && p.level) {
          label(lx, ly, levels[p.level] + (p.level === 1 ? ' ↑' : ' ↓'), p.level === 1 ? '#ffbb70' : '#6febff')
        }
        if (p.move === 3 && p.attack) label(((i ? 427 : 53) + scroll) / zoom, 171 + 59 / zoom, p.super ? roster[p.hero].ultimate : roster[p.hero].skill, colors[p.hero][2])
        if (fight.players[0].hero === fight.players[1].hero) label(Math.min(454, Math.max(26, x)), 219, (i + 1) + 'P', i ? '#71ffff' : '#ff9969')
      }
    })
    ctx.restore()
  }
}

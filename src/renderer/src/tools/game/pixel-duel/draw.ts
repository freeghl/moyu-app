import { beams, contact, landingScale, levels, pupAngle, pupHeight, roster, starPixels, starSpirit, whalePup, type Fight, type Player } from '@shared/pixelDuel'
import { loadFighters, colors } from './fighters'
import { drawDamage, effects } from './effects'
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
      if (flash) {
        ctx.translate(p.x - x, 207 - p.y - y)
        ctx.scale(p.dir, 1)
        drawDamage(ctx, fill => starPixels(p, foe, flash, fill))
      } else {
        ctx.beginPath()
        ctx.moveTo(0, 0)
        ctx.lineTo(foe.x - x, 207 - foe.y - 38 - y)
        ctx.lineWidth = 1
        ctx.strokeStyle = '#ff702a'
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

  function drawBeam(stage: number, x: number, y: number, w: number, t: number) {
    ctx.save()
    ctx.translate(x, y)
    const rect = (color: string, left: number, top: number, width: number, height: number) => {
      ctx.fillStyle = color
      ctx.fillRect(left, top, width, height)
    }
    const line = (color: string, width: number, x1: number, y1: number, x2: number, y2: number) => {
      ctx.strokeStyle = color
      ctx.lineWidth = width
      ctx.beginPath()
      ctx.moveTo(x1, y1)
      ctx.lineTo(x2, y2)
      ctx.stroke()
    }
    const wave = Math.sin(t / 720 + x)
    const night = stage === 1
    const snow = stage === 3
    if (stage < 2) {
      // 天台的悬挑钢架和雨巷的吊装灯箱。
      const light = night ? (x < 200 ? '#ff59c7' : '#51efff') : '#ffac65'
      if (night) {
        for (const post of [7, w - 7]) {
          line('#0e1129b0', 1.2, post, 0, post + (post < 10 ? -20 : 20), -340)
          rect('#20213a', post - 2, -3, 4, 4)
          rect('#8083ae', post - 1, -2, 2, 1)
        }
      } else {
        for (const side of [0, w - 19]) {
          line('#362442', 3, side + 2, 5, side + 10, 13)
          line('#362442', 3, side + 10, 13, side + 18, 5)
          rect('#805675', side + 6, 11, 8, 2)
          rect('#ffc381', side + 8, 11, 4, 1)
        }
      }
      rect('#13132d', -1, 0, w + 2, 8)
      rect(night ? '#343556' : '#72435a', 1, 1, w - 2, 5)
      rect('#1a182e', 4, 2, w - 8, 4)
      ctx.shadowColor = light
      ctx.shadowBlur = night ? 9 : 5
      rect(light, 0, 0, w, 1.2)
      for (let i = 6; i < w - 10; i += 12) {
        rect(light, i, 3, Math.min(9, w - 5 - i), night ? 1.8 : .9)
      }
      ctx.shadowBlur = 0
      rect(night ? '#e5ffff' : '#fff1b9', 1, 0, w - 2, .55)
      for (const end of [0, w - 5]) {
        rect('#46405c', end, 1, 5, 6)
        rect('#d4b8ab', end + 2, 3, 1, 1)
      }
      if (night) {
        const drop = (t / 580 + x) % 1
        rect('#a2eaffba', w - 6, 8 + drop * drop * 18, .8, 1 + drop * 3)
        ctx.globalAlpha = .32 + wave * .12
        rect(light, 5, 7, w - 10, 1)
      }
    } else {
      // 朱漆斗拱、铜包角和分段木纹。
      rect('#3a192a', -1, 0, w + 2, 7)
      rect(snow ? '#8c3033' : '#be4633', 0, 1, w, 4)
      rect('#ec8450', 0, 1, w, 1)
      rect('#722230', 4, 4, w - 8, 1)
      for (let i = 5; i < w - 9; i += 13) rect('#fba26c85', i, 2, 8, .65)
      for (const post of [8, w - 8]) {
        rect('#502434', post - 6, 6, 12, 3)
        rect('#a73b31', post - 4, 8, 8, 3)
        rect('#e8a34e', post - 3, 10, 6, 1)
        rect('#572e31', post - 2, 0, 4, 7)
        rect('#db9652', post - 1, 0, 2, 6)
        rect('#ffdf8c', post - 1, 2, 2, 1)
      }
      if (snow) {
        rect('#85b3d9', -1, 0, w + 2, 2)
        rect('#e8f7ff', 0, -1, w, 2)
        for (let i = 2; i < w - 4; i += 5) {
          rect('#f5fbff', i, -1 - Math.sin(i + x) * .8, 5, 2)
        }
        ctx.strokeStyle = '#e3b579'
        ctx.lineWidth = 1.5
        ctx.beginPath()
        ctx.moveTo(8, 10)
        ctx.quadraticCurveTo(w / 2, 21, w - 8, 10)
        ctx.stroke()
        for (const u of [.25, .5, .75]) {
          const px = 8 + (w - 16) * u, py = 10 + 22 * u * (1 - u)
          line('#e1ebff', 2, px, py, px + 2 + wave, py + 4)
          line('#ffffff', 2, px + wave, py + 3, px + 2 + wave, py + 7)
        }
      } else {
        rect('#ffcf8c', 0, 0, w, 1)
        for (let i = 0; i < 7; i++) {
          const px = 3 + (x + i * 17) % (w - 6)
          rect(i % 2 ? '#ffb4d2' : '#fff2f7', px, i % 3 - 2, 3, 1.5)
        }
        ctx.translate(x < 240 ? 8 : w - 8, 10)
        ctx.rotate(wave * .1)
        rect('#452137', -1, 0, 2, 5)
        ctx.shadowColor = '#ff8557'
        ctx.shadowBlur = 8
        rect('#d93449', -4, 5, 8, 8)
        rect('#ff925b', -3, 4, 6, 10)
        rect('#ffebaa', -1, 5, 2, 8)
        ctx.shadowBlur = 0
        rect('#512235', -3, 3, 6, 2)
        rect('#512235', -3, 13, 6, 2)
        rect('#c9383e', -1, 15, 2, 4)
      }
    }
    ctx.restore()
  }

  return (fight: Fight, t: number) => {
    const [a,b] = fight.players
    const dt = Math.min(60, t - last)
    last = t
    const ko = fight.ending && (!a.hp || !b.hp)
    const slam = fight.freeze && fight.players.some(p => p.spark === 17 && p.heavy && p.impact < 3)
    const target = ko ? 1.38 : 1 + .21 * Math.max(0, 1 - Math.abs(a.x - b.x) / 260) + (slam ? .055 : 0)
    // 高处拉远对战层，背景始终铺满画布，给顶部血条留空。
    const limit = 161 / (Math.max(a.y, b.y) + 81)
    zoom += (Math.min(target, limit) - zoom) * (1 - Math.exp(-dt / 115))
    zoom = Math.min(zoom, limit + .035)
    center += ((a.x + b.x) / 2 - center) * (1 - Math.exp(-dt / 80))
    const scroll = zoom < 1 ? 240 * (zoom - 1) : Math.max(0, Math.min(480 * (zoom - 1), center * zoom - 240))
    const offsetY = (1 - zoom) * (zoom < 1 ? 207 : 171)
    const shake = ko ? Math.max(0, fight.ending - 103) * .18 : fight.freeze && fight.players.some(p => p.spark === 17 && p.impact < 3) ? fight.freeze * (slam ? .55 : .32) : 0
    ctx.save()
    ctx.translate(shake * Math.sin(t * .24), shake * .5 * Math.cos(t * .16))
    ctx.save()
    if (zoom > 1) {
      ctx.translate(-scroll, offsetY)
      ctx.scale(zoom, zoom)
    }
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
    ctx.restore()
    ctx.translate(-scroll, offsetY)
    ctx.scale(zoom, zoom)
    for (const [left, right, height] of beams[fight.stage]) {
      drawBeam(fight.stage, left, 207 - height, right - left, t)
    }
    // 缩放后擂台外也要覆盖技能暗幕。
    const shadeStage = (color: string) => {
      ctx.fillStyle = color
      ctx.fillRect((scroll - 4) / zoom, (-offsetY - 4) / zoom, 488 / zoom, 248 / zoom)
    }
    const eclipse = fight.players.find(p => roster[p.hero].id === 'claude' && p.move === 3 && p.super && p.attack)
    const laugh = fight.players.find(p => roster[p.hero].id === 'gulu' && p.move === 3 && p.super && p.attack)
    if (laugh) {
      // 捧腹狂笑：笑波从肚皮向整个擂台扩散，漂浮的「哈」字铺满画面。
      const age = contact - laugh.attack
      const x = laugh.x
      const y = 207 - laugh.y - 30
      ctx.save()
      ctx.globalAlpha = Math.min(1, laugh.attack / 8)
      shadeStage('#2a1d0b8c')
      ctx.globalCompositeOperation = 'lighter'
      const glow = ctx.createRadialGradient(x, y, 4, x, y, 120)
      glow.addColorStop(0, '#fff6a8')
      glow.addColorStop(.3, '#ffcf4a66')
      glow.addColorStop(1, '#ff9a2a00')
      ctx.fillStyle = glow
      ctx.fillRect(x - 120, y - 120, 240, 240)
      if (age >= 0) {
        for (let i = 0; i < 6; i++) {
          const r = ((age * 9 + i * 48) % 290) + 10
          ctx.globalAlpha = Math.min(1, laugh.attack / 8) * (1 - r / 300)
          ctx.strokeStyle = i % 2 ? '#ffe46b' : '#c8ffb0'
          ctx.lineWidth = 5 - r / 80
          ctx.beginPath()
          ctx.ellipse(x, y, r, r * .62, 0, 0, Math.PI * 2)
          ctx.stroke()
        }
      }
      ctx.globalCompositeOperation = 'source-over'
      ctx.textAlign = 'center'
      for (let i = 0; i < 18; i++) {
        const life = (age + 16 + i * 7) / 40
        if (life < 0) continue
        const hx = (i * 97 + 23) % 470 + 5
        const hy = 190 - ((i * 53) % 120) - life * 30
        const size = 10 + (i % 4) * 4
        ctx.globalAlpha = Math.max(0, Math.min(1, laugh.attack / 8, 1.4 - life % 1.4))
        ctx.save()
        ctx.translate(hx, hy)
        ctx.rotate(Math.sin(i * 3 + t / 90) * .3)
        ctx.font = `900 ${size}px "Microsoft YaHei", sans-serif`
        ctx.lineWidth = 3
        ctx.strokeStyle = '#4a2a0c'
        ctx.strokeText('哈', 0, 0)
        ctx.fillStyle = i % 3 ? '#ffe46b' : '#c8ffb0'
        ctx.fillText('哈', 0, 0)
        ctx.restore()
      }
      ctx.restore()
    }
    if (eclipse) {
      ctx.save()
      ctx.globalAlpha = Math.min(1, eclipse.attack / 6)
      shadeStage('#100921db')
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
    } else if (!laugh && fight.players.some(p => p.move === 3 && p.attack > 6)) {
      shadeStage('#110b325e')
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
      const age = fight.tick - p.landed
      const landing = landingScale(p, fight.tick)
      if (landing && !p.down && !p.stun) {
        ctx.save()
        ctx.globalAlpha = landing * .8
        ctx.fillStyle = colors[p.hero][2]
        for (const side of [-1, 1]) {
          for (let n = 0; n < 4; n++) {
            const distance = 10 + n * 3 + age * (1 + n * .5)
            ctx.fillRect(side * distance, -2 - age * (4 - n) * .6 + age * age * .2, 3, 1.5)
          }
        }
        ctx.restore()
      }
      if (p.blink) {
        ctx.save()
        ctx.globalAlpha = p.blink / 16
        ctx.translate((p.origin - p.x) * p.dir, 0)
        ctx.filter = roster[p.hero].id === 'yeyan' ? 'brightness(.5) hue-rotate(30deg)' : 'brightness(2)'
        paintFighter(ctx, p, fight.tick)
        ctx.restore()
      }
      if (p.dash) {
        for (const n of [3, 2, 1]) {
          ctx.save()
          ctx.globalAlpha = .41 - n * .1
          ctx.translate(-n * p.vx * p.dir * 1.6, 0)
          paintFighter(ctx, p, fight.tick)
          ctx.restore()
        }
      }
      paintFighter(ctx, p, fight.tick, fight.ending || (fight.result ? 1 : 0))
      ctx.restore()
    }
    fight.players.forEach((p, i) => {
      if (fight.ending || fight.result) return
      if (p.pup) {
        const burst = p.pupHit ? 1 - p.pup / 16 : 0
        const flight = 76 - p.pup
        const image = chibi[1]
        const height = whalePup.radius * 2 + burst * 12
        const width = height * image.width / image.height
        const y = 207 - pupHeight(p)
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
            ctx.translate(-n * p.pupDir * 9, (Math.sin((flight - n) * .22) - Math.sin(flight * .22)) * 3)
            ctx.rotate(p.pupDir * .95)
            ctx.scale(-p.pupDir, 1)
            ctx.drawImage(image, -width / 2, -height / 2, width, height)
            ctx.restore()
          }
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
          ctx.rotate(pupAngle(p))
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
        const ly = Math.max((52 - offsetY) / zoom, y - 86)
        if (p.counter) label(lx, ly, '精准 · 反击', '#ffed7f')
        else if (p.ice) label(lx, ly, '冻结', '#98efff')
        else if (p.spark && p.impact >= 2) {
          label(lx, ly, ['', '', '防御失误', '格挡', '精准格挡'][p.impact], ['','','#ff946b','#71ffff','#fff980'][p.impact])
        } else if (p.stun && !p.down) {
          label(lx, ly, '僵直', '#ff946b')
        } else if (p.attack && p.launcher) {
          label(lx, ly, p.confirmed ? '追踢 K + J' : '挑空', '#ffdb89')
        } else if (p.attack > contact && p.level) {
          label(lx, ly, levels[p.level] + (p.level === 1 ? ' ↑' : ' ↓'), p.level === 1 ? '#ffbb70' : '#6febff')
        }
        if (p.move === 3 && p.attack) label(((i ? 427 : 53) + scroll) / zoom, (230 - offsetY) / zoom, p.super ? roster[p.hero].ultimate : roster[p.hero].skill, colors[p.hero][2])
        if (fight.players[0].hero === fight.players[1].hero) label(Math.min(454, Math.max(26, x)), 219, (i + 1) + 'P', i ? '#71ffff' : '#ff9969')
      }
    })
    ctx.restore()
  }
}

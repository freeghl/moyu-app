import { contact, dodging, perfectGuard, punchTip, punchFrames, roster, skillPaths, skillPixels, technique, type DamageSpan, type Player } from '@shared/pixelDuel'
import { colors } from './fighters'

const tau = Math.PI * 2
const white = '#fffbe7'

export function drawDamage(c: CanvasRenderingContext2D, paint: (fill: DamageSpan) => void, main = '', bright = '') {
  const layers = new Map<string, Path2D>()
  paint((x, y, w, h, color) => {
    let layer = layers.get(color)
    if (!layer) {
      layer = new Path2D()
      layers.set(color, layer)
    }
    layer.rect(x, y, w, h)
  })
  for (const [color, layer] of layers) {
    c.fillStyle = color === 'main' ? main : color === 'bright' ? bright : color === 'white' ? white : color
    c.fill(layer)
  }
}

export function effects(c: CanvasRenderingContext2D, p: Player) {
  const id = roster[p.hero].id
  const [main, , bright] = colors[p.hero]
  const move = technique(p)
  const age = contact - p.attack
  const phase = Math.max(0, Math.min(1, (age + 5) / 5))
  const h = p.level === 2 ? -8 : -34
  const reach = move.reach * phase

  function line(x: number, y: number, x2: number, y2: number, width: number, color: string) {
    c.strokeStyle = color
    c.lineWidth = width
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(x2, y2)
    c.stroke()
  }
  function arc(x: number, y: number, radius: number, start: number, end: number, width: number, color: string) {
    c.strokeStyle = color
    c.lineWidth = width
    c.beginPath()
    c.arc(x, y, radius, start, end)
    c.stroke()
  }
  function shard(x: number, y: number, angle: number, length: number, width: number, color: string) {
    c.save()
    c.translate(x, y)
    c.rotate(angle)
    c.beginPath()
    c.moveTo(0, -width)
    c.lineTo(length, 0)
    c.lineTo(0, width)
    c.lineTo(-length / 4, 0)
    c.fillStyle = color
    c.fill()
    c.restore()
  }
  function glow(x: number, y: number, r: number, color: string) {
    const gradient = c.createRadialGradient(x, y, 0, x, y, r)
    gradient.addColorStop(0, color)
    gradient.addColorStop(1, color + '00')
    c.fillStyle = gradient
    c.fillRect(x - r, y - r, r * 2, r * 2)
  }

  function drawSkillPixels() {
    drawDamage(c, fill => skillPixels(p, fill), main, bright)
  }

  c.save()
  c.globalCompositeOperation = 'lighter'
  if (p.wall) {
    const x = (p.wallX - p.x) * p.dir
    c.save()
    c.translate(0, p.y - p.wallY)
    c.globalAlpha = Math.min(1, p.wall / 12)
    for (let i = -2; i <= 2; i++) {
      shard(x + i * 3, 0, -1.57 + i * .09, 50 - Math.abs(i) * 9, 6, '#3689df')
      shard(x + i * 3, 0, -1.57 + i * .09, 45 - Math.abs(i) * 8, 1, '#bfffff')
    }
    c.restore()
  }
  if (p.ice) {
    glow(0, -28, 36, '#349ae1')
    for (let i = 0; i < 6; i++) shard(i * 7 - 17, -6, -1.65, 23 + i * 17 % 33, 3, '#7dfaff')
  }
  if (p.burn) {
    for (let i = 0; i < 13; i++) {
      const y = (i * 17 + p.burn) % 53 - 60
      glow(Math.sin(i * 32 + y * .1) * 13, y, 4, i % 2 ? '#ff3617' : '#ff8911')
    }
  }
  if (p.counter) {
    const r = 24 + (19 - p.counter) * 3
    c.save()
    c.globalAlpha = p.counter / 19
    arc(4,-36,r,0,tau,2,'#ffd768')
    arc(4,-36,r + 5,0,tau,.5,white)
    for (let i = 0; i < 28; i++) {
      const a = i * tau / 28
      shard(4 + Math.cos(a) * r, -36 + Math.sin(a) * r, a, 10 + i % 4 * 4, 1, '#ffbd35')
    }
    c.restore()
  }
  if (p.dash) {
    if (dodging(p)) {
      glow(0, -35, 32, '#309bd9')
      arc(0, -35, 30, -.95, .95, 2, '#baffff')
    }
    for (let i = 0; i < 9; i++) {
      const x = (p.vx * p.dir < 0 ? 1 : -1) * (22 + (i * 13 + p.dash * 6) % 40)
      shard(x, -4 - i * 5, 0, 23, 1, bright)
    }
  }
  if (p.guard) {
    const y = p.guard === 2 ? -13 : -39
    arc(1, y, 23, -1, 1, 4, '#236dc6')
    arc(1, y, 24, -1, 1, 1, '#abffff')
    if (perfectGuard(p)) glow(22, y, 21, '#ffdc62')
  }
  if (p.attack && p.move !== 3 && age >= 0 && age < punchFrames) {
    const box = punchTip(p)
    c.globalAlpha = 1 - age / (punchFrames + 1)
    const y = -box.height
    if (p.launcher || p.chain === 2) {
      arc(box.front - 25, y, 25, 0, 1.12, 8, main)
      arc(box.front - 25, y, 25, 0, 1.12, 2, white)
    } else if (p.move === 0) {
      const angle = p.chain === 1 ? -.28 : 0
      const length = (box.front - 18) / Math.cos(angle)
      const startY = y - length * Math.sin(angle)
      shard(18, startY, angle, length, 4 + p.chain * 2, main)
      shard(18, startY, angle, length - 2, 2, white)
    } else {
      const end = p.move === 1 ? .25 : 1.15
      arc(8, y, box.front - 8, -.1, end, 6, main)
      arc(8, y, box.front - 8, -.1, end, 2, white)
    }
  }
  if (p.attack && p.move === 3 && id === 'claude' && !p.super) {
    c.save()
    c.translate(0, -34)
    if (age <= 0) {
      const r = 32 + 6 * phase
      glow(0, 0, r + 10, main)
      arc(0, 0, r, 0, tau, 2, bright)
      for (let i = 0; i < 6; i++) {
        const a = i * tau / 6 + age * .08
        const x = Math.cos(a) * r, y = Math.sin(a) * r
        line(x, y, Math.cos(a + tau / 3) * r, Math.sin(a + tau / 3) * r, 1, main)
        shard(x, y, a, 7, 3, white)
      }
    }
    if (age >= 0 && age < 10) {
      c.globalAlpha = 1 - age / 10
      glow(move.reach - 14, 0, 42, main)
      c.translate(0, 34)
      drawSkillPixels()
    }
    c.restore()
  } else if (p.attack && p.move === 3 && id === 'claude') {
    const [column] = skillPaths(p)
    const x = column.points[0][0]
    const radius = column.width / 2
    const charge = Math.min(1, 1 + age / move.windup)
    const finalHit = 9
    c.save()
    c.translate(x, p.y)
    c.globalAlpha = Math.min(1, p.attack / 5)
    // 地面圆环标出实际判定范围，空中星盘反向旋转。
    for (const ground of [true, false]) {
      c.save()
      c.translate(0, ground ? -2 : -129)
      c.scale(1, ground ? .26 : .46)
      c.rotate(age * (ground ? .09 : -.09))
      const r = ground ? radius : radius * (1.9 - charge * .65)
      arc(0, 0, r, 0, tau, 1.6, age < -6 ? main : bright)
      arc(0, 0, r * .78, 0, tau, 1, main)
      for (let i = 0; i < 12; i++) {
        c.rotate(tau / 12)
        line(r, 0, -r * .5, r * .866, .55, bright)
        shard(r, 0, 0, i % 3 ? 4 : 9, 1.5, white)
      }
      c.restore()
    }
    if (age < 0) {
      for (let i = 0; i < 18; i++) {
        const a = i * 2.4 + age * .16
        const y = -((i * 37 + charge * 130) % 130)
        shard(Math.cos(a) * radius, y, -1.57, 3 + charge * 7, 1, bright)
      }
      glow(0, -129, 12 + charge * 31, main)
      if (age >= -6) line(0, -129, 0, 0, 1, bright)
    } else {
      const burst = age >= finalHit
      glow(0, -12, radius * (burst ? 3 : 1.6), main)
      c.save()
      c.translate(-x, -p.y)
      drawSkillPixels()
      c.restore()
      for (let i = 0; i < 26; i++) {
        const a = -Math.PI * (i + .5) / 26
        const d = (i * 13 % 23) + (burst ? 10 + (age - finalHit) * 7 : age % 3 * 5)
        shard(d * Math.cos(a), d * Math.sin(a), a, burst ? 23 : 9, 1.6, i % 2 ? bright : main)
      }
    }
    c.restore()
  } else if (p.attack && p.move === 3 && !(id === 'deepseek' && p.super) && !(id === 'gulu' && p.super)) {
    if (p.super) {
      const radius = age < 0 ? 42 + age : 40 + age * 4
      c.save()
      c.globalAlpha = Math.min(1, p.attack / 9)
      for (let i = 0; i < 44; i++) {
        const a = i * tau / 44 + age * .04
        const x = (age < 0 ? 0 : reach * .57) + Math.cos(a) * radius
        const y = -37 + Math.sin(a) * radius
        shard(x,y,a,12 + i * 29 % 49, i % 3 ? .6 : 2, i % 4 ? main : bright)
      }
      arc(0,-37,radius,age * .2,age * .2 + 5,1.2,bright)
      if (age >= 0) {
        glow(reach * .8, -28, 60, main)
      }
      c.restore()
    }
    const charge = 1 + age / move.windup
    if (age < 0) {
      const r = 11 + 22 * (1 - charge)
      glow(14, h, 25, main)
      arc(14, h, r, age * .35, age * .35 + 4.8, 2, bright)
      for (let i = 0; i < 10; i++) {
        const angle = i * tau / 10 + charge
        shard(14 + r * Math.cos(angle), h + r * Math.sin(angle), angle, 7, 1, white)
      }
    }
    if (age > -5) {
      c.globalAlpha = Math.min(1, p.attack / 10)
      glow(reach * .6, h, 46, main)
      drawSkillPixels()
      if (id === 'feiying') {
        glow(p.aim * phase, -35 - p.aimY, 21, bright)
      }
      for (let i = 0; i < 22; i++) {
        const x = (i * 37 % 101) / 100 * reach
        const y = h - ((i * 17 + (age + 5) * 3) % 41) + 9
        shard(x, y, -1.1, 2 + i % 5, 1, i % 3 ? bright : white)
      }
    }
  }
  c.restore()

  if (p.spark) {
    const color = p.impact === 4 ? '#fff696' : p.impact === 3 ? '#72edff' : '#ff8d38'
    const x = p.impactX
    const y = -p.impactY
    const heavy = p.heavy && p.impact < 3
    const radius = (heavy ? 11 : 5) + (17 - p.spark) * (heavy ? 3 : 2)
    c.save()
    c.globalCompositeOperation = 'lighter'
    c.globalAlpha = Math.min(1, p.spark / 12)
    glow(x, y, heavy ? 41 : 28, color)
    if (heavy && p.spark > 10) {
      for (let i = 0; i < 8; i++) {
        shard(x, y, i * tau / 8 + .24, (p.spark - 10) * (i % 2 ? 4 : 7), 3, white)
      }
      arc(x, y, radius * 1.45, 0, tau, 2, '#ffd790')
    }
    arc(x, y, radius, 0, tau, p.impact >= 3 ? 3 : 1, color)
    for (let i = 0; i < 14; i++) {
      const a = i * 2.4
      shard(x + Math.cos(a) * radius, y + Math.sin(a) * radius, a, 4 + i * 7 % 17, 2, i % 2 ? white : color)
    }
    c.restore()
  }
}

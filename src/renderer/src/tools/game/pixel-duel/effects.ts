import { contact, dodging, perfectGuard, punchBox, punchFrames, roster, starRadius, technique, type Player } from '@shared/pixelDuel'
import { colors } from './fighters'

const tau = Math.PI * 2
const white = '#fffbe7'

export function effects(c: CanvasRenderingContext2D, p: Player) {
  const id = roster[p.hero].id
  const [main, , bright] = colors[p.hero]
  const move = technique(p)
  const age = contact - p.attack
  const phase = Math.max(0, Math.min(1, (age + 5) / 6))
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
    const box = punchBox(p)
    c.globalAlpha = 1 - age / (punchFrames + 1)
    if (p.launcher) {
      arc(5, -39, box.front - 9, -1.12, .5, 8, main)
      arc(5, -39, box.front - 6, -1.12, .5, 2, white)
    } else if (p.move === 0) {
      const angle = p.chain === 1 ? -.28 : p.chain === 2 ? .18 : 0
      const y = -(box.top + box.bottom) / 2
      const length = (box.front - 18) / Math.cos(angle)
      shard(18, y, angle, length, 4 + p.chain * 2, main)
      shard(18, y, angle, length - 2, 2, white)
    } else {
      const y = p.move === 1 ? -17 : -24
      const start = p.move === 1 ? -.25 : -.1
      const end = p.move === 1 ? .25 : 1.15
      arc(8, y, box.front - 11, start, end, 6, main)
      arc(8, y, box.front - 9, start, end, 2, white)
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
      for (const side of [-1, 1]) {
        const y = side * (26 + age)
        line(9, 0, move.reach - 12, y, 4, main)
        line(9, 0, move.reach - 12, y, 1, bright)
      }
      arc(move.reach - 44, 0, 42, -.98, .98, 5, main)
      arc(move.reach - 44, 0, 44, -.98, .98, 2, white)
      shard(12, 0, 0, move.reach - 12, 7, bright)
    }
    c.restore()
  } else if (p.attack && p.move === 3 && id === 'claude') {
    const x = (p.aim - p.x) * p.dir
    const radius = starRadius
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
      const pulse = burst ? 1 : 1 - age % 3 / 3
      const top = -220
      const width = radius * (burst ? 1.6 : .45 + pulse * .42)
      glow(0, -12, radius * (burst ? 3 : 1.6), main)
      line(0, top, 0, 0, width, '#b33b18')
      line(0, top, 0, 0, width * .36, bright)
      for (const side of [-1, 1]) {
        const dx = side * radius
        line(dx, top, dx, 0, 1, bright)
        const offset = burst ? 96 : 36
        line(side * offset, top, 0, -24, 4 * pulse, main)
        line(side * offset, top, 0, -24, pulse, white)
      }
      for (let i = 0; i < 26; i++) {
        const a = -Math.PI * (i + .5) / 26
        const d = (i * 13 % 23) + (burst ? 10 + (age - finalHit) * 7 : age % 3 * 5)
        shard(d * Math.cos(a), d * Math.sin(a), a, burst ? 23 : 9, 1.6, i % 2 ? bright : main)
      }
    }
    c.restore()
  } else if (p.attack && p.move === 3 && !(id === 'deepseek' && p.super)) {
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
        line(0,h,reach,h,9,main)
        line(0,h,reach,h,2,white)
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
      if (id === 'deepseek') {
        for (let i = 0; i < 3; i++) {
          const wave = age - i * 3
          if (wave < -4 || wave > 6) continue
          const x = move.reach * Math.min(1, (wave + 4) / 4)
          const y = h + (i - 1) * 8
          const radius = 12 + (wave + 4) * 1.5
          c.save()
          c.globalAlpha *= 1 - Math.max(0, wave) / 6
          arc(x - radius, y, radius, -1.2, 1.2, 5, main)
          arc(x - radius, y, radius, -.95, .95, 1.5, bright)
          c.restore()
        }
      } else if (id === 'chiyan') {
        for (let i = 0; i < 19; i++) {
          const a = 1.1 - phase * 2.5 * i / 18
          const x = 24 + Math.cos(a) * 40, y = -50 + Math.sin(a) * 40
          shard(x, y, a - 1.1, 14 + (i * 17 + age * 3 + 60) % 23, 8, '#da3610')
          shard(x, y, a - 1.5, 17, 4, '#ffaa23')
        }
        arc(24, -50, 38, 1.1 - phase * 2.5, 1.1, 4, white)
      } else if (id === 'binglan') {
        for (let i = 0; i < 7; i++) {
          const x = i * 14 + 16
          const size = Math.max(0, Math.min(1, (reach + 22 - x) / 23)) * (18 + (i * 19) % 27)
          if (!size) continue
          shard(x, -5, -1.3, size, 9, '#2468eb')
          shard(x - 2, -6, -1.3, size, 4, bright)
          shard(x + 3, -6, -1.3, size * .8, 1, white)
        }
        line(0, -2, reach, -2, 4, bright)
      } else if (id === 'leichi') {
        for (let j = 0; j < 3; j++) {
          let y = -37
          for (let i = 1; i <= 12; i++) {
            const end = -37 + Math.sin(i * 43 + age * 7 + j) * (j * 7 + 5)
            const x = (reach - 16) / 12
            line(16 + (i - 1) * x, y, 16 + i * x, end, 5, '#ec7420')
            line(16 + (i - 1) * x, y, 16 + i * x, end, 1, white)
            y = end
          }
        }
      } else if (id === 'yeyan') {
        const a = phase * 3 - 3.6 + age * .07
        for (let i = 0; i < 3; i++) {
          const start = a + i * tau / 3
          arc(52, -40, 37, start, start + 1.65, 12, '#8225cb')
          arc(52, -40, 42, start, start + 1.5, 3, bright)
          arc(52, -40, 43, start + .6, start + 1.4, 1, white)
        }
      } else if (id === 'qingheng') {
        c.save()
        c.scale(1, .26)
        for (let i = 0; i < 4; i++) {
          const angle = i * 2 + age * .45
          arc(30, -33 - i * 13, reach * .68, angle, angle + 4.6, 8, main)
          arc(30, -35 - i * 13, reach * .68, angle, angle + 3.4, 3, white)
        }
        c.restore()
      } else if (id === 'feiying') {
        for (let i = 0; i < 32; i++) {
          const a = i * 2.4 + age * .12
          const x = p.aim * phase * (i + 1) / 33
          const y = -32 - p.aimY * (i + 1) / 33 + Math.sin(a) * (i + 4) * .85
          shard(x, y, a, 9, 4, main)
          shard(x, y, a, 6, 1.5, white)
        }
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
    const y = p.impactLevel === 2 ? -9 : -38
    const heavy = p.heavy && p.impact < 3
    const radius = (heavy ? 11 : 5) + (17 - p.spark) * (heavy ? 3 : 2)
    c.save()
    c.globalCompositeOperation = 'lighter'
    c.globalAlpha = Math.min(1, p.spark / 12)
    glow(10, y, heavy ? 41 : 28, color)
    if (heavy && p.spark > 10) {
      for (let i = 0; i < 8; i++) {
        shard(10, y, i * tau / 8 + .24, (p.spark - 10) * (i % 2 ? 4 : 7), 3, white)
      }
      arc(10, y, radius * 1.45, 0, tau, 2, '#ffd790')
    }
    arc(10, y, radius, 0, tau, p.impact >= 3 ? 3 : 1, color)
    for (let i = 0; i < 14; i++) {
      const a = i * 2.4
      shard(10 + Math.cos(a) * radius, y + Math.sin(a) * radius, a, 4 + i * 7 % 17, 2, i % 2 ? white : color)
    }
    c.restore()
  }
}

import { contact, technique, type Player } from '@shared/pixelDuel'
import { frames, motions } from './frames'

export const colors = [
  ['#eb3036', '#811939', '#ffaf30'],
  ['#3381ed', '#203177', '#6ffaff'],
  ['#ffa817', '#a14a16', '#fff37e'],
  ['#8534d1', '#421771', '#ff67ff'],
  ['#18ad84', '#095654', '#98ffbd'],
  ['#ef3887', '#881450', '#ffabd7']
]

// 扩展图按跑步、拳击、升龙、旋踢、倒地起身排列，每组 6 帧。
function pose(p: Player, t: number, ending: number) {
  const prone = motions[p.hero][27][4] < motions[p.hero][26][4] ? 39 : 38
  if (!p.hp) return ending > 114 ? 36 : ending > 98 || p.y ? 37 : prone
  if (p.down) {
    if (p.y || p.vy) return p.vy > 0 ? 36 : 37
    return p.down > 10 ? prone : p.down > 5 ? (prone === 39 ? 38 : 39) : 40
  }
  if (p.stun) return p.spark >= 13 ? 11 : 36
  if (p.guard) return p.guard === 2 ? 9 : 8
  if (p.attack) {
    const age = contact - p.attack
    const windup = technique(p).windup
    const part = age < 0 ? Math.floor((age + windup) * 3 / windup) : age < 5 ? 3 : age < 9 ? 4 : 5
    if (p.move === 0) {
      if (p.chain === 2) return 24 + part
      return (p.chain ? [19, 18, 20, 22, 21, 23] : [4, 19, 20, 5, 21, 23])[part]
    }
    if (p.move === 1) return [4, 9, 24, 6, 6, 25][part]
    if (p.move === 2) return age === 0 ? 7 : [30, 31, 32, 33, 34, 35][part]
    if (p.hero === 4) return [24, 30, 31, 10, 33, 34][part]
    if (p.hero === 0) return [24, 25, 26, 10, 28, 29][part]
    if (p.hero === 2 && age >= 0 && age < 9) return [10, 21, 22][Math.floor(age / 3)]
    return [4, 18, 19, 10, 10, 23][part]
  }
  if (ending) return 41
  if (p.dash) return p.dash > 4 ? 1 : 2
  if (p.y) return p.vy < -4 ? 29 : 3
  if (p.moving) return 12 + Math.floor(t / 67) % 6
  return 0
}

export async function loadFighters() {
  const sources = import.meta.glob(['./hero*.png', './motion*.png'], { eager: true, import: 'default' }) as Record<string, string>
  const images = await Promise.all(Object.entries(sources).map(async ([path, url]) => {
    const image = new Image()
    image.src = url
    await image.decode()
    return [path, image] as const
  }))
  const atlas = Object.fromEntries(images)

  return (ctx: CanvasRenderingContext2D, p: Player, t: number, ending = 0) => {
    const frame = pose(p, t, ending)
    const extra = frame >= 12
    const image = atlas['./' + (extra ? 'motion' : 'hero') + p.hero + '.png']
    const [x, y, w, h, height, pivot] = extra ? motions[p.hero][frame - 12] : frames[p.hero][frame]
    const width = w * height / h
    const advance = p.attack ? Math.max(0, Math.min(1, (contact + 3 - p.attack) / 3, (p.attack - 4) / 5)) : 0
    const offset = [6, 5, 5, 7][p.move] * advance
    ctx.save()
    if (p.spark > 14 && p.impact < 3) ctx.filter = 'brightness(1.8)'
    ctx.drawImage(image, x, y, w, h, offset - width * pivot, -height, width, height)
    ctx.restore()
  }
}

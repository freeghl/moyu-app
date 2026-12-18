import { attackOffset, contact, punchFrames, technique, roster, type HeroId, type Player } from '@shared/pixelDuel'
import { frames, motions } from './frames'

const palette: Record<HeroId, [string, string, string]> = {
  chiyan: ['#eb3036', '#811939', '#ffaf30'],
  binglan: ['#3381ed', '#203177', '#6ffaff'],
  leichi: ['#ffa817', '#a14a16', '#fff37e'],
  yeyan: ['#8534d1', '#421771', '#ff67ff'],
  qingheng: ['#18ad84', '#095654', '#98ffbd'],
  feiying: ['#ef3887', '#881450', '#ffabd7'],
  claude: ['#f97839', '#883521', '#ffdb91'],
  deepseek: ['#2f7bff', '#143a9c', '#8fe6ff']
}
export const colors = roster.map(hero => palette[hero.id])

// 扩展图按跑步、拳击、升龙、旋踢、倒地起身排列，每组 6 帧。
function pose(p: Player, t: number, ending: number) {
  const id = roster[p.hero].id
  const prone = motions[id][27][4] < motions[id][26][4] ? 39 : 38
  if (!p.hp) return ending > 114 ? 36 : ending > 98 || p.y > p.floor ? 37 : prone
  if (p.down) {
    if (p.y > p.floor || p.vy) return p.vy > 0 ? 36 : 37
    return p.down > 10 ? prone : p.down > 5 ? (prone === 39 ? 38 : 39) : 40
  }
  if (p.stun) return p.spark >= 13 ? 11 : 36
  if (p.guard) return p.guard === 2 ? 9 : 8
  if (p.attack) {
    const age = contact - p.attack
    const windup = technique(p).windup
    const active = p.move === 3 ? 5 : punchFrames
    const part = age < 0 ? Math.floor((age + windup) * 3 / windup) : age < active ? 3 : age < 9 ? 4 : 5
    if (p.launcher) return 24 + part
    if (id === 'deepseek') {
      if (p.move === 0) {
        if (p.chain === 2) return [24, 25, 26, 27, 29, 35][part]
        return (p.chain ? [23, 31, 32, 34, 33, 35] : [18, 19, 20, 21, 22, 23])[part]
      }
      if (p.move === 1) return [9, 24, 28, 6, 5, 30][part]
      if (p.move === 2) return [3, 31, 32, 34, 33, 35][part]
      // 大招起手即发射，普通技能在第 0、3、6 帧命中。
      if (p.super) return [21, 22, 10, 10, 29, 35][part]
      if (age >= 0 && age < 9) return 20 + Math.floor(age / 3)
      return [24, 27, 18, 20, 22, 23][part]
    }
    if (p.move === 0) {
      if (p.chain === 2) return 24 + part
      return (p.chain ? [19, 18, 20, 22, 21, 23] : [4, 19, 20, 5, 21, 23])[part]
    }
    if (p.move === 1) return [4, 9, 24, 6, 24, 25][part]
    if (p.move === 2) return [30, 31, 32, 7, 34, 35][part]
    if (id === 'claude') return age >= 0 ? 10 : [9, 24, 27][part]
    if (id === 'qingheng') return [24, 30, 31, 10, 33, 34][part]
    if (id === 'chiyan') return [24, 25, 26, 10, 28, 29][part]
    if (id === 'leichi' && age >= 0 && age < 9) return [10, 21, 22][Math.floor(age / 3)]
    return [4, 18, 19, 10, 10, 23][part]
  }
  if (ending) return 41
  if (p.dash) return p.dash > 4 ? 1 : 2
  if (p.y > p.floor) return 3
  if (p.moving) return 12 + Math.floor(t / 67) % 6
  return 0
}

// 专用抱膝帧：起跳时身体舒展，顶点收腿，下落时脚向下探。
function jumpPose(ctx: CanvasRenderingContext2D, p: Player, height: number) {
  const rise = Math.min(1, Math.max(0, p.vy / 6))
  const fall = Math.min(1, Math.max(0, -p.vy / 5))
  const tuck = 1 - rise - fall
  ctx.translate(0, -height * .55)
  ctx.rotate(-.09 * rise + .07 * fall + .025 * p.vx * p.dir)
  ctx.translate(0, height * .55)
  ctx.scale(1 + .04 * tuck, 1 + .09 * rise - .04 * tuck + .1 * fall)
}

export async function loadFighters() {
  const sources = import.meta.glob(['./hero-*.png', './motion-*.png'], { eager: true, import: 'default' }) as Record<string, string>
  const images = await Promise.all(Object.entries(sources).map(async ([path, url]) => {
    const image = new Image()
    image.src = url
    await image.decode()
    return [path, image] as const
  }))
  const atlas = Object.fromEntries(images)

  return (ctx: CanvasRenderingContext2D, p: Player, t: number, ending = 0, landing = 0) => {
    const frame = pose(p, t, ending)
    const extra = frame >= 12
    const id = roster[p.hero].id
    const image = atlas['./' + (extra ? 'motion' : 'hero') + '-' + id + '.png']
    const [x, y, w, h, height, pivot] = extra ? motions[id][frame - 12] : frames[id][frame]
    const width = w * height / h
    const offset = attackOffset(p)
    ctx.save()
    if (p.spark > 14 && p.impact < 3) ctx.filter = 'brightness(1.8)'
    const recoil = p.stun && p.impact < 3 ? Math.max(0, p.spark - 10) / 7 : 0
    ctx.translate(offset - recoil * (p.heavy ? 6 : 3), 0)
    ctx.rotate(-recoil * (p.heavy ? .19 : .08))
    if (frame === 3 && !p.attack) jumpPose(ctx, p, height)
    if (landing && !p.attack && !p.dash && !p.stun && !p.down && !p.guard && !ending) {
      ctx.scale(1 + .06 * landing, 1 - .14 * landing)
    }
    if (id === 'deepseek') {
      // 基础图和扩展图第三行朝左，绕落脚点翻转。
      if (!extra || (frame >= 24 && frame <= 29)) ctx.scale(-1, 1)
      if (frame === 0) ctx.scale(1, 1 + .012 * Math.sin(t / 320))
    }
    ctx.drawImage(image, x, y, w, h, -width * pivot, -height, width, height)
    ctx.restore()
  }
}

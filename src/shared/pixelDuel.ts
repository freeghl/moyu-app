import { framePixels, frames, motions } from '../renderer/src/tools/game/pixel-duel/frames'

export const keys = { KeyA: 1, KeyD: 2, KeyS: 4, KeyK: 8, KeyJ: 16, KeyU: 32, KeyL: 64, KeyO: 256 }

const heroes = {
  chiyan: {
    name: '赤焰', skill: '焚日升龙', level: 1, extension: .42, windup: 21, damage: 25, lift: 7,
    strikes: 1, ultimate: '烬天龙啸', trait: '灼烧 · 升龙浮空'
  },
  binglan: {
    name: '冰岚', skill: '霜棘裂地', level: 2, extension: .95, windup: 25, damage: 20, lift: 4,
    strikes: 1, ultimate: '极夜冰狱', trait: '冻结 · 冰墙拦截'
  },
  leichi: {
    name: '雷驰', skill: '瞬光雷拳', level: 0, extension: .7, windup: 12, damage: 18, lift: 2,
    strikes: 3, ultimate: '九霄雷骤', trait: '瞬移 · 三重雷拳'
  },
  yeyan: {
    name: '夜魇', skill: '蚀月轮', level: 1, extension: .75, windup: 24, damage: 22, lift: 5,
    strikes: 2, ultimate: '千影月蚀', trait: '影分身 · 绕背突袭'
  },
  qingheng: {
    name: '青衡', skill: '回风扫', level: 2, extension: .42, windup: 20, damage: 23, lift: 3,
    strikes: 2, ultimate: '苍岚破空', trait: '二段跳 · 回旋连踢'
  },
  feiying: {
    name: '绯樱', skill: '千瓣绽', level: 0, extension: 1.05, windup: 17, damage: 19, lift: 4,
    strikes: 3, ultimate: '万樱归蝶', trait: '追踪花瓣 · 连续命中'
  },
  claude: {
    name: 'Claude娘', skill: '星盾震波', level: 1, extension: 1, windup: 12, damage: 18, lift: 4,
    strikes: 1, ultimate: '日蚀天坠', trait: '起手星盾 · 星灵协战'
  },
  deepseek: {
    name: 'DeepSeek娘', skill: '鲸崽出击', level: 1, extension: .78, windup: 20, damage: 21, lift: 4,
    strikes: 3, ultimate: '大肥鱼炮', trait: 'Q版鲸崽 · 发射与协战'
  },
  gulu: {
    name: '咕噜龙', skill: '肚皮冲撞', level: 0, extension: .5, windup: 18, damage: 22, lift: 5,
    strikes: 1, ultimate: '捧腹狂笑', trait: '头槌连击 · 全屏笑波'
  },
}
export type HeroId = keyof typeof heroes
// 技能从出招帧前缘向外延伸，特效长度以角色站高为单位。
function skillReach(id: HeroId, frame: number, ultimate: boolean) {
  const model = modelFrame(id, frame)
  const height = modelFrame(id, 0).height
  const extension = heroes[id].extension + (ultimate ? .65 : 0)
  return Math.round(model.front + height * (.1 + extension))
}

export const roster = (Object.keys(heroes) as HeroId[]).map(id => ({
  id, ...heroes[id], reach: skillReach(id, id === 'deepseek' ? 20 : 10, false)
}))
export const levels = ['普通', '中段', '下段']
export const validHero = (id: number) => Number.isInteger(id) && id >= 0 && id < roster.length

export type DuelEvent =
  | { type: 'nearby'; rooms: { address: string; code: string }[] }
  | { type: 'discoveryError'; reason: string }
  | { type: 'room'; code: string }
  | { type: 'frame'; fight: Fight }
  | { type: 'closed'; reason: string }

export const stages = ['落日天台', '霓虹雨巷', '樱庭春晓', '雪岭神社']

// 单向横梁 [左端、右端、离地高度]，地面统一为 0。
export const beams: [number, number, number][][] = [
  [[16, 106, 136], [120, 206, 78], [274, 360, 78], [374, 464, 136]],
  [[12, 92, 82], [108, 191, 142], [202, 278, 76], [289, 372, 142], [388, 468, 82]],
  [[22, 118, 80], [133, 211, 134], [269, 347, 134], [362, 458, 80]],
  [[10, 77, 140], [96, 186, 82], [202, 278, 144], [294, 384, 82], [403, 470, 140]]
]

function fighter(hero: number, x: number, dir: number) {
  return {
    hero, x, dir, landed: -10, floor: 0, y: 0, vy: 0, vx: 0, hp: 100, energy: 40,
    backTap: 0, backKey: 0, backHeld: false, launcher: false, heavy: false, queuedJab: false,
    attack: 0, move: 0, level: 0, stun: 0, guard: 0, guardAge: 0, block: 0,
    dash: 0, cooldown: 0, moving: false, spark: 0, impact: 0, impactX: 10, impactY: 38,
    previous: 0, buffer: 0, ttl: 0, chain: 0, confirmed: false, punchSpent: false, double: false,
    hits: 0, total: 0, combo: 0, down: 0, wake: 0, burn: 0, ice: 0, counter: 0,
    wall: 0, wallX: 0, wallY: 0, wallSide: 1, origin: 0, blink: 0, aim: 0, aimY: 0, super: false,
    assist: 0, assistCd: 0, assistHit: 0,
    pup: 0, pupX: 0, pupY: 0, pupDir: 1, pupHit: false
  }
}

export function newFight(first = 0, second = 1, stage = 0) {
  return {
    players: [fighter(first, 115, 1), fighter(second, 365, -1)], stage,
    time: 3600, countdown: 180, freeze: 0, result: '', wins: [0, 0],
    round: 1, ending: 0, slow: 0, tick: 0, cut: 0, caster: 0,
    choosing: false, ready: [false, false], ping: -1
  }
}

export type Fight = ReturnType<typeof newFight>
export type Player = ReturnType<typeof fighter>

export const contact = 18
export const punchFrames = 5
const moves = [
  { level: 0, windup: 7, damage: 5, lift: 0 },
  { level: 2, windup: 13, damage: 10, lift: 2 },
  { level: 1, windup: 7, damage: 11, lift: 0 },
  { level: 0, windup: 9, damage: 6, lift: 0 },
  { level: 0, windup: 12, damage: 10, lift: 4 },
  { level: 0, windup: 10, damage: 7, lift: 6 }
]
// 拖尾和预览用的拳端、脚尖在原图裁剪框中的位置，左上为 (0, 0)，右下为 (1, 1)。
// 依次为首拳、下扫、跳踢、二拳、上勾拳起手和抬拳。三拳收尾与升龙共用上勾拳动作。
type StrikePose = [frame: number, u: number, v: number]
const strikePoses: Record<HeroId, StrikePose[]> = {
  chiyan: [[5, 0.994, 0.235], [6, 0.984, 0.792], [7, 0.995, 0.490], [22, 0.965, 0.347], [26, 0.911, 0.408], [27, 0.842, 0.065]],
  binglan: [[5, 0.984, 0.271], [6, 0.986, 0.854], [7, 0.983, 0.511], [22, 0.975, 0.230], [26, 0.951, 0.134], [27, 0.825, 0.054]],
  leichi: [[5, 0.995, 0.216], [6, 0.977, 0.824], [7, 0.990, 0.509], [22, 0.875, 0.375], [26, 0.907, 0.254], [27, 0.896, 0.073]],
  yeyan: [[5, 0.981, 0.235], [6, 0.984, 0.867], [7, 0.987, 0.473], [22, 0.984, 0.314], [26, 0.975, 0.227], [27, 0.912, 0.052]],
  qingheng: [[5, 0.986, 0.286], [6, 0.992, 0.860], [7, 0.995, 0.531], [22, 0.990, 0.338], [26, 0.902, 0.203], [27, 0.836, 0.095]],
  feiying: [[5, 0.984, 0.279], [6, 0.985, 0.896], [7, 0.985, 0.490], [22, 0.976, 0.423], [26, 0.987, 0.400], [27, 0.976, 0.053]],
  claude: [[5, 0.975, 0.299], [6, 0.972, 0.667], [7, 0.972, 0.246], [22, 0.965, 0.282], [26, 0.907, 0.344], [27, 0.908, 0.265]],
  deepseek: [[21, 0.714, 0.380], [6, 0.180, 0.855], [34, 0.683, 0.303], [34, 0.683, 0.303], [26, 0.330, 0.391], [27, 0.142, 0.187]],
  gulu: [[5, 0.983, 0.247], [6, 0.984, 0.643], [7, 0.983, 0.566], [22, 0.973, 0.349], [26, 0.946, 0.112], [27, 0.684, 0.020]]
}

export function modelFrame(id: HeroId, frame: number) {
  const [x, y, w, h, height, pivot] = frame < 12 ? frames[id][frame] : motions[id][frame - 12]
  const width = w * height / h
  const flipped = id === 'deepseek' && (frame < 12 || (frame >= 24 && frame <= 29))
  const front = width * (flipped ? pivot : 1 - pivot)
  return { x, y, w, h, height, pivot, width, flipped, front }
}

const moveIndex = (p: Player) => p.launcher ? 5 : p.chain ? p.chain + 2 : p.move

function strikePose(p: Player, phase?: number) {
  const index = moveIndex(p)
  const part = phase ?? (index < 4 ? index : contact - p.attack < 2 ? 4 : 5)
  const id = roster[p.hero].id
  const [frame, u, v] = strikePoses[id][part]
  const model = modelFrame(id, frame)
  const forward = (u - model.pivot) * model.width * (model.flipped ? -1 : 1)
  return { frame, forward, height: (1 - v) * model.height }
}

function advanceDistance(p: Player) {
  const height = modelFrame(roster[p.hero].id, 0).height
  if (p.move === 3) return height * .1
  if (p.launcher || p.chain === 2) return height * .24
  return height * (p.move === 0 ? .085 : .07)
}

export function technique(p: Player) {
  if (p.move !== 3) {
    const index = moveIndex(p)
    const extent = index >= 4 ? Math.max(strikePose(p, 4).forward, strikePose(p, 5).forward) : strikePose(p).forward
    return { ...moves[index], reach: Math.round(extent + advanceDistance(p)) }
  }
  const base = roster[p.hero]
  const frame = skillFrame(p) ?? (base.id === 'deepseek' && !p.super ? 20 : 10)
  const reach = skillReach(base.id, frame, p.super)
  return p.super ? { ...base, reach, damage: 36, windup: 16 } : { ...base, reach }
}

export function attackOffset(p: Player) {
  if (!p.attack) return 0
  const advance = Math.max(0, Math.min(1, (contact + 3 - p.attack) / 3, (p.attack - 4) / 5))
  return advanceDistance(p) * advance
}

export function punchTip(p: Player) {
  const { forward, height } = strikePose(p)
  return { front: attackOffset(p) + forward, height }
}

// 扩展图按跑步、拳击、升龙、旋踢、倒地起身排列，每组 6 帧。
export function pose(p: Player, tick: number, ending = 0) {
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
    if (p.move === 3) {
      const frame = skillFrame(p)
      if (frame !== undefined) return frame
      // 狂笑起手先蓄气，笑声结束后保持捧腹姿势收招。
      if (id === 'gulu' && p.super) return [18, 4, 41, 41, 41, 41][part]
    }
    if (p.move !== 3 && part === 3) return strikePose(p).frame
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
    return [4, 18, 19, 10, 10, 23][part]
  }
  if (ending) return 41
  if (p.dash) return p.dash > 4 ? 1 : 2
  if (p.y > p.floor) return 3
  if (p.moving) return 12 + Math.floor(tick / 4) % 6
  return 0
}

export function landingScale(p: Player, tick: number) {
  const age = tick - p.landed
  return p.y === p.floor && age >= 0 && age < 7 ? (1 - age / 7) ** 2 : 0
}

// 绘制和碰撞共用从源像素到角色局部坐标的变换，原点在双脚之间。
export function spritePose(p: Player, tick: number, ending = 0) {
  const id = roster[p.hero].id
  const frame = pose(p, tick, ending)
  const model = modelFrame(id, frame)
  const { height, h, w, pivot, flipped } = model
  const recoil = p.stun && p.impact < 3 ? Math.max(0, p.spark - 10) / 7 : 0
  let tx = attackOffset(p) - recoil * (p.heavy ? 6 : 3)
  let ty = 0
  let angle = -recoil * (p.heavy ? .19 : .08)
  let sx = height / h * (flipped ? -1 : 1)
  let sy = height / h
  if (frame === 3 && !p.attack) {
    const rise = Math.min(1, Math.max(0, p.vy / 6))
    const fall = Math.min(1, Math.max(0, -p.vy / 5))
    const tuck = 1 - rise - fall
    angle = -.09 * rise + .07 * fall + .025 * p.vx * p.dir
    tx -= height * .55 * Math.sin(angle)
    ty += height * .55 * (Math.cos(angle) - 1)
    sx *= 1 + .04 * tuck
    sy *= 1 + .09 * rise - .04 * tuck + .1 * fall
  }
  if (!p.attack && !p.dash && !p.stun && !p.down && !p.guard && !ending) {
    const landing = landingScale(p, tick)
    sx *= 1 + .06 * landing
    sy *= 1 - .14 * landing
  }
  if (id === 'deepseek' && frame === 0) sy *= 1 + .012 * Math.sin(tick / 19.2)
  const a = sx * Math.cos(angle), b = sx * Math.sin(angle)
  const c = -sy * Math.sin(angle), d = sy * Math.cos(angle)
  const e = tx - a * w * pivot - c * h
  const f = ty - b * w * pivot - d * h
  const sheet = (frame < 12 ? 'hero-' : 'motion-') + id + '.png'
  return { ...model, id, frame, sheet, a, b, c, d, e, f }
}

type SpriteReader = (sheet: string) => { width: number; data: Uint8Array | Uint8ClampedArray }
let readSprite: SpriteReader
const masks = new Map<string, ReturnType<typeof framePixels>[]>()

export function setSpriteReader(reader: SpriteReader) {
  readSprite = reader
  masks.clear()
  whaleMask = undefined
}

function spriteMask(id: HeroId, frame: number) {
  const extra = frame >= 12
  const sheet = (extra ? 'motion-' : 'hero-') + id + '.png'
  const cached = masks.get(sheet)
  if (cached) {
    masks.delete(sheet)
    masks.set(sheet, cached)
    return cached[extra ? frame - 12 : frame]
  }
  // Canvas 的 RGBA 和 Electron 的 BGRA 都在第四通道存放透明度。
  const { width, data } = readSprite(sheet)
  // 相邻帧的裁剪框可能重叠，各自保留独立的受击像素。
  const masksByFrame = (extra ? motions : frames)[id].map(([x, y, w, h], index) => {
    const pixels = new Uint8Array(w * h)
    for (let row = 0; row < h; row++) {
      const offset = ((y + row) * width + x) * 4 + 3
      for (let col = 0; col < w; col++) pixels[row * w + col] = data[offset + col * 4]
    }
    return framePixels(id, extra ? index + 12 : index, pixels, w, h)
  })
  if (masks.size >= 4) masks.delete(masks.keys().next().value!)
  masks.set(sheet, masksByFrame)
  return masksByFrame[extra ? frame - 12 : frame]
}

// 攻击坐标系中逐段检查。反变换只缩小扫描区，最终判定只认有颜色的源像素。
function pixelContact(p: Player, target: Player, tick: number) {
  const m = spritePose(target, tick)
  const side = p.dir * target.dir
  const a = m.a * side, b = m.b, c = m.c * side, d = m.d
  const x0 = (target.x - p.x) * p.dir + m.e * side
  const y0 = p.y - target.y + m.f
  const det = a * d - b * c
  let best = Infinity
  let hitX = 0, hitY = 0
  let mask: Uint8Array | undefined
  function scan(left: number, top: number, right: number, bottom: number, score: (x: number, y: number) => number) {
    const dx = (left + right) / 2 - x0, dy = (top + bottom) / 2 - y0
    const rx = (right - left) / 2, ry = (bottom - top) / 2
    const u = (d * dx - c * dy) / det, v = (a * dy - b * dx) / det
    const du = (Math.abs(d) * rx + Math.abs(c) * ry) / Math.abs(det)
    const dv = (Math.abs(b) * rx + Math.abs(a) * ry) / Math.abs(det)
    const start = Math.max(0, Math.floor(u - du)), end = Math.min(m.w, Math.ceil(u + du))
    const first = Math.max(0, Math.floor(v - dv)), last = Math.min(m.h, Math.ceil(v + dv))
    if (start >= end || first >= last) return
    mask ??= spriteMask(m.id, m.frame).body
    for (let j = first; j < last; j++) {
      const row = j * m.w
      for (let i = start; i < end; i++) {
        if (!mask[row + i]) continue
        const x = x0 + a * (i + .5) + c * (j + .5)
        const y = y0 + b * (i + .5) + d * (j + .5)
        if (x < left || x > right || y < top || y > bottom) continue
        const value = score(x, y)
        if (value >= best) continue
        best = value
        hitX = x
        hitY = y
      }
    }
  }
  function result() {
    if (best === Infinity) return false
    return { x: (p.x + hitX * p.dir - target.x) * target.dir, y: p.y - target.y - hitY }
  }
  return { scan, result }
}

// 把受击像素中心反投影到攻击原图。裁剪边界仅用于缩小扫描范围。
function imageContact(hit: ReturnType<typeof pixelContact>, pixels: Uint8Array, w: number, h: number,
  a: number, b: number, c: number, d: number, cx: number, cy: number) {
  const rx = (Math.abs(a) * w + Math.abs(c) * h) / 2
  const ry = (Math.abs(b) * w + Math.abs(d) * h) / 2
  const det = a * d - b * c
  hit.scan(cx - rx, cy - ry, cx + rx, cy + ry, (x, y) => {
    const dx = x - cx, dy = y - cy
    const u = Math.floor((d * dx - c * dy) / det + w / 2)
    const v = Math.floor((a * dy - b * dx) / det + h / 2)
    if (u < 0 || u >= w || v < 0 || v >= h || !pixels[v * w + u]) return Infinity
    return dx * dx + dy * dy
  })
  return hit.result()
}

function punchContact(p: Player, target: Player, tick: number) {
  const { id, frame, a, b, c, d, e, f, w, h } = spritePose(p, tick)
  const { attack } = spriteMask(id, frame)
  if (!attack) return false
  return imageContact(pixelContact(p, target, tick), attack, w, h, a, b, c, d,
    e + (a * w + c * h) / 2, f + (b * w + d * h) / 2)
}

let whaleMask: { pixels: Uint8Array; w: number; h: number } | undefined

export function pupAngle(p: Player) {
  return p.pupDir * (.95 + Math.cos((76 - p.pup) * .22) * .08)
}

function whaleContact(hit: ReturnType<typeof pixelContact>, p: Player, [x, y]: Point, assist: boolean) {
  if (!whaleMask) {
    const { data, width } = readSprite('chibi-side.png')
    const pixels = new Uint8Array(data.length / 4)
    for (let i = 0; i < pixels.length; i++) pixels[i] = data[i * 4 + 3]
    whaleMask = { pixels, w: width, h: pixels.length / width }
  }
  const { pixels, w, h } = whaleMask
  const scale = (assist ? 32 : whalePup.radius * 2) / h
  const angle = assist ? p.dir * .7 : pupAngle(p)
  const facing = assist ? p.dir : p.pupDir
  const cos = Math.cos(angle) * scale, sin = Math.sin(angle) * scale
  return imageContact(hit, pixels, w, h, -facing * cos * p.dir, -facing * sin, -sin * p.dir, cos, x, y)
}

const incapacitated = (p: Player) => !!(p.stun || p.down || p.ice)

function interrupt(p: Player, frames: number) {
  p.stun = Math.max(p.stun, frames)
  p.guard = p.guardAge = p.block = p.dash = p.attack = p.counter = 0
  p.buffer = p.ttl = p.backTap = 0
  p.queuedJab = p.confirmed = p.backHeld = p.moving = false
  p.hits = p.total = p.combo = 0
}

function collect(p: Player, input: number) {
  if (incapacitated(p)) {
    // 记录按住的键，恢复后必须重新按下才出招。
    p.previous = input
    return
  }
  const back = p.dir === 1 ? keys.KeyA : keys.KeyD
  const direction = input & (keys.KeyA | keys.KeyD)
  if (p.backKey !== back) {
    p.backHeld = false
    p.backTap = 0
    p.backKey = back
  }
  if (direction !== back) {
    p.backHeld = false
    if (direction) p.backTap = 0
  } else if (!(p.previous & back)) {
    p.backHeld = !!p.backTap
    p.backTap = p.backHeld ? 0 : 16
  }
  if (p.backTap) p.backTap--
  const tap = input & ~p.previous & (keys.KeyJ | keys.KeyU | keys.KeyO | keys.KeyK | keys.KeyL)
  p.previous = input
  if (tap) {
    p.queuedJab = tap === keys.KeyJ && !!(p.buffer & keys.KeyJ) && p.move === 0 &&
      !p.chain && !!p.attack && !(input & (keys.KeyS | keys.KeyA | keys.KeyD))
    const chase = p.launcher && p.attack && (tap & (keys.KeyK | keys.KeyJ))
    p.buffer = tap | (chase ? p.buffer & (keys.KeyK | keys.KeyJ) : 0) | (input & (keys.KeyS | keys.KeyA | keys.KeyD))
    p.ttl = 14
  }
}

export const dashCooldown = 36
export const dodging = (p: Player) => p.dash > 2
const invulnerable = (p: Player) => dodging(p) || p.wake > 0 || (!!p.down && p.y === p.floor)
export const perfectGuard = (p: Player) => !!p.guard && p.guardAge <= 5 && !p.block

function move(p: Player, other: Player, input: number) {
  if (p.dash === 1) p.vx = 0
  for (const key of ['stun','attack','cooldown','dash','spark','block','counter','ice','burn','wall','blink','combo'] as const) {
    if (p[key]) p[key]--
  }
  if (p.burn && p.burn % 30 === 0) p.hp = Math.max(1, p.hp - 1)
  if (p.wake) p.wake--
  const grounded = p.y === p.floor
  if (p.down && grounded && !p.vy && --p.down === 0) p.wake = 12
  if (!p.combo) p.hits = p.total = 0
  p.energy = Math.min(100, p.energy + 0.09)
  const walk = Number(!!(input & keys.KeyD)) - Number(!!(input & keys.KeyA))
  const low = !!(input & keys.KeyS)
  const free = !incapacitated(p) && !p.dash && !p.block
  const cancel = p.confirmed && p.attack > 0 && p.attack <= contact - 4 && p.move === 0 && p.chain < 2
  const oldGuard = p.guard
  if (!p.block) p.guard = 0
  else if (oldGuard && (low || p.backHeld)) p.guard = low ? 2 : 1
  p.moving = false
  const cmd = p.buffer
  const jump = !!(cmd & keys.KeyK) && (grounded || (roster[p.hero].id === 'qingheng' && !p.double))
  const ultimate = !!(cmd & keys.KeyO) && p.energy >= 100
  const skill = grounded && (ultimate || !!(cmd & keys.KeyU) && p.energy >= 40)
  const follow = cancel && !p.launcher && !!(cmd & keys.KeyJ)
  if (free && (!p.attack || (cancel && (skill || follow || jump)))) {
    if (jump && !skill && grounded && p.floor > 0 && (cmd & keys.KeyS) && !(cmd & keys.KeyJ)) {
      p.floor = 0
      p.vy = -2
      p.attack = p.buffer = 0
      return
    }
    if (jump && !skill) {
      p.double = !grounded
      p.vy = p.double ? 4.7 : p.floor ? 6.4 : 7
      p.attack = 0
      p.vx = walk * 2
      p.buffer = 0
    }
    const air = !grounded || p.vy > 0
    if (skill || cmd & keys.KeyJ) {
      // 二拳接技能缩短前摇，避免延长硬直导致首拳循环。
      const link = skill && !ultimate && cancel && !p.launcher && p.chain === 1
      p.wake = 0
      p.move = skill ? 3 : air ? 2 : (cmd & keys.KeyS) ? 1 : 0
      p.chain = follow && !p.move ? p.chain + 1 : 0
      p.launcher = p.chain === 1 && !!(cmd & (p.dir === 1 ? keys.KeyD : keys.KeyA))
      p.super = ultimate && skill
      p.confirmed = false
      p.punchSpent = false
      const tech = technique(p)
      p.level = tech.level
      p.attack = contact + (link ? Math.min(16, tech.windup) : tech.windup)
      p.buffer = p.queuedJab && p.chain === 1 && !p.launcher ? keys.KeyJ : 0
      if (p.buffer) p.ttl = 15
      p.queuedJab = false
      p.vx = air ? walk * 1.6 : follow ? p.dir * 2.6 : 0
      if (skill) {
        p.energy -= ultimate ? 100 : 40
        p.aim = Math.min(tech.reach, Math.abs(other.x - p.x))
        p.aimY = other.y - p.y
      }
    } else if (cmd & keys.KeyL && !p.cooldown) {
      p.dash = 8
      p.cooldown = dashCooldown
      p.vx = (walk || p.dir) * 6.5
      p.buffer = 0
    } else if (!air && (low || p.backHeld)) {
      p.guard = low ? 2 : 1
    } else {
      p.moving = !!walk
      p.x += walk * 1.85
    }
  }
  if (p.ttl && --p.ttl === 0) p.buffer = 0
  // 连续防御可切换站蹲，但不会刷新精准格挡窗口。
  p.guardAge = p.guard ? (oldGuard ? p.guardAge + 1 : 1) : 0
  p.x += p.vx
  if (!p.dash) p.vx *= .76
}

function land(p: Player, stage: number, tick: number) {
  const airborne = p.y > p.floor
  // 只接住从上方落下的角色，走出梁端后自然下落。
  p.floor = 0
  if (p.vy <= 0) {
    for (const [left, right, height] of beams[stage]) {
      if (p.x >= left && p.x <= right && p.y >= height) p.floor = Math.max(p.floor, height)
    }
  }
  p.y = Math.max(p.floor, Math.min(220, p.y + p.vy))
  if (p.y === 220 && p.vy > 0) p.vy = 0
  p.vy = p.y > p.floor ? p.vy - .28 : 0
  if (airborne && p.y === p.floor) p.landed = tick
  if (p.y === p.floor) p.double = false
}

function rewardParry(target: Player) {
  target.impact = 4
  target.energy = Math.min(100, target.energy + 18)
  target.counter = 19
  target.block = 3
  target.vx = 0
}

// 必杀「大肥鱼炮」：Q版鲸崽被发射出去，命中或飞出擂台后回到主人身边协战。
function launchPup(p: Player, target: Player, tick: number) {
  if (!p.pup) return
  if (p.pupHit) {
    p.pup--
    return
  }
  p.pup--
  p.pupX += p.pupDir * 9
  if (p.pupX <= 6 || p.pupX >= 474) {
    p.pup = 0
    return
  }
  if (!target.hp) return
  const hit = pixelContact(p, target, tick)
  const center: Point = [(p.pupX - p.x) * p.dir, p.y - pupHeight(p)]
  const point = whaleContact(hit, p, center, false)
  if (!point) return
  if (invulnerable(target)) {
    p.pup = 0
    return
  }
  p.pupHit = true
  p.pup = 16
  p.pupX = target.x + point.x * target.dir
  p.pupY = target.y + point.y
  target.heavy = true
  target.spark = 17
  target.impactX = (p.pupX - target.x) * target.dir
  target.impactY = p.pupY - target.y
  const guarded = target.guard === 1
  if (guarded && perfectGuard(target)) return rewardParry(target)
  const guarding = !!target.guard
  const before = target.hp
  const amount = guarded ? 12 : whalePup.launchDamage
  target.hp = Math.max(0, before - amount)
  target.energy = Math.min(100, target.energy + (guarded ? 4 : amount))
  p.hits++
  p.total += Math.min(before, amount)
  p.combo = 36
  p.confirmed = true
  target.impact = guarded ? 3 : guarding ? 2 : 1
  target.counter = 0
  target.ice = 0
  if (guarded) {
    target.block = 10
    target.vx = p.pupDir * 2
  } else {
    interrupt(target, 21)
    target.vx = p.pupDir * 9
    target.vy = 5
    target.down = 17
  }
}

export const starSpirit = { duration: 480, reach: skillReach('claude', 10, true), damage: 4 }
export const whalePup = { duration: 540, launchDamage: 30, damage: 4, radius: modelFrame('deepseek', 10).height / 4 }

export function pupHeight(p: Player) {
  return p.pupHit ? p.pupY : p.pupY - Math.sin((76 - p.pup) * .22) * 3
}

function assistAttack(p: Player, target: Player, tick: number) {
  if (p.assistHit > 0) p.assistHit--
  if (!p.assist || p.pup) return
  p.assist--
  if (p.assistCd > 0) p.assistCd--
  if (p.assistCd || !target.hp) return
  const star = roster[p.hero].id === 'claude'
  // 闪避消耗本轮协战，避免无敌结束后立即补打。
  p.assistCd = star ? 72 : 64
  if (incapacitated(p)) return
  if (invulnerable(target) || starShield(target) || target.down || (star && Math.abs(target.x - p.x) > starSpirit.reach)) return
  const hit = pixelContact(p, target, tick)
  const x = (target.x - p.x) * p.dir
  const y = p.y - target.y
  if (star) {
    starPixels(p, target, 1, damageContact(hit))
  } else {
    const center: Point = [x - 12, y - 36]
    whaleContact(hit, p, center, true)
  }
  const point = hit.result()
  if (!point) return
  p.assistHit = 12
  target.heavy = false
  const guarded = target.guard === 1
  target.spark = 17
  target.impactX = point.x
  target.impactY = point.y
  if (guarded && perfectGuard(target)) return rewardParry(target)
  const guarding = !!target.guard
  const amount = star ? (guarded ? 0 : starSpirit.damage) : (guarded ? 1 : whalePup.damage)
  target.hp = Math.max(0, target.hp - amount)
  target.energy = Math.min(100, target.energy + (guarded ? 2 : amount))
  p.energy = Math.min(100, p.energy + 2)
  target.impact = guarded ? 3 : guarding ? 2 : 1
  if (!guarded) {
    interrupt(target, 10)
    if (!star) target.vx += p.dir * .8
  }
}

const starShield = (p: Player) => p.move === 3 && !p.super && p.attack >= contact && roster[p.hero].id === 'claude'

function ability(p: Player, target: Player) {
  if (p.move !== 3 || !p.attack) return
  const distance = Math.abs(target.x - p.x)
  const reach = technique(p).reach
  // 星阵在命中前 6 帧锁定擂台坐标，换边和击退不会带走光柱。
  if (p.super && roster[p.hero].id === 'claude' && p.attack >= contact + 6) {
    p.aim = p.x + Math.max(-reach, Math.min(reach, target.x - p.x))
  }
  if (roster[p.hero].id === 'feiying') {
    p.aim += Math.max(-5, Math.min(5, Math.min(reach, distance) - p.aim))
    p.aimY += Math.max(-4, Math.min(4, target.y - p.y - p.aimY))
  }
  // 肚皮冲撞在出招瞬间向前猛冲，速度按 0.76 衰减，约滑行 4 倍初速。
  if (roster[p.hero].id === 'gulu' && !p.super && p.attack === contact) {
    p.vx = p.dir * Math.max(0, Math.min(8, (distance - 30) / 4.2))
  }
  if (p.attack !== contact + 3) return
  if (roster[p.hero].id === 'binglan') {
    p.wall = 49
    p.wallY = p.y
    p.wallSide = p.dir
    p.wallX = p.x + p.dir * Math.min(52, Math.max(13, distance - 14))
  }
  if ((roster[p.hero].id === 'leichi' || roster[p.hero].id === 'yeyan') && distance <= reach) {
    p.origin = p.x
    p.blink = 12
    p.x = target.x + p.dir * (roster[p.hero].id === 'yeyan' ? 35 : -31)
  }
}

function strikes(p: Player) {
  return p.move === 3 ? (p.super ? 4 : roster[p.hero].strikes) : 1
}

// 每段命中时保持发招姿势。雷拳和鲸崽的三张出招帧与三段特效同步。
export function skillFrame(p: Player) {
  const age = contact - p.attack
  if (age < 0 || age >= strikes(p) * 3) return
  const id = roster[p.hero].id
  const beat = Math.floor(age / 3)
  if (id === 'leichi') return [10, 21, 22, 10][beat]
  if (id === 'deepseek' && !p.super) return 20 + beat
  if (id === 'gulu' && p.super) return 41
  return 10
}

type Point = [x: number, y: number]
type SkillPath = { points: Point[]; width: number }

// 与画布共用局部坐标，向前为正，向上为负。蓄力光晕、残影和散粒不参与碰撞。
export function skillPaths(p: Player) {
  const id = roster[p.hero].id
  const age = contact - p.attack
  const phase = Math.max(0, Math.min(1, (age + 5) / 5))
  const range = technique(p).reach
  const reach = range * phase
  const paths: SkillPath[] = []
  const add = (width: number, ...points: Point[]) => paths.push({ width, points })
  function arc(x: number, y: number, rx: number, ry: number, start: number, sweep: number, width: number) {
    const points: Point[] = []
    for (let i = 0; i <= 32; i++) {
      const angle = start + sweep * i / 32
      points.push([x + rx * Math.cos(angle), y + ry * Math.sin(angle)])
    }
    paths.push({ width, points })
  }
  if (id === 'claude') {
    if (p.super) {
      const x = (p.aim - p.x) * p.dir
      add(modelFrame(id, 10).width, [x, p.y - 220], [x, p.y])
    } else if (age >= 0) {
      add(8, [28, -50], [range, -34])
      for (const side of [-1, 1]) add(4, [28, -50], [range - 12, -34 + side * (26 + age)])
      arc(range - 44, -34, 44, 44, -.98, 1.96, 5)
    }
  } else if (id === 'gulu') {
    // 肚皮顶出的冲击波，高度与肚皮齐平。笑波为全屏判定，不走路径。
    if (p.super) return paths
    const belly = -modelFrame(id, 10).height * .42
    arc(range - 34, belly, 34 * phase, 30, -1.25, 2.5, 9)
    arc(range - 50, belly, 22 * phase, 20, -1.1, 2.2, 5)
  } else if (id === 'deepseek') {
    if (p.super) return paths
    const beat = Math.max(0, Math.min(2, Math.ceil(age / 3)))
    const y = -42 + beat * 8
    const travel = Math.max(0, Math.min(1, 1 + (age - beat * 3) / (beat ? 3 : 5)))
    const x = 28 + (range - 28) * travel
    add(6, [22, -40], [x, y])
    arc(x - 18, y, 18, 18, -1.2, 2.4, 5)
  } else if (id === 'chiyan') {
    arc(20, -50, range - 30, 40, 1.48, -phase * 2.88, 14)
  } else if (id === 'binglan') {
    for (let x = 16, i = 0; x < range; x += 14, i++) {
      const size = Math.max(0, Math.min(1, (reach + 22 - x) / 23)) * (18 + (i * 19) % 27)
      if (size) add(11, [x, -5], [x + Math.cos(1.3) * size, -5 - Math.sin(1.3) * size])
    }
    add(4, [14, -2], [reach, -2])
  } else if (id === 'leichi') {
    const frame = skillFrame(p)
    const y = frame === 22 ? -45 : frame === 21 ? -56 : -51
    for (let j = 0; j < 3; j++) {
      const points: Point[] = [[17, y]]
      for (let i = 1; i <= 12; i++) {
        points.push([17 + (reach - 17) * i / 12, y + Math.sin(i * 43 + age * 7 + j) * (j * 7 + 5)])
      }
      paths.push({ points, width: 5 })
    }
  } else if (id === 'yeyan') {
    const a = phase * 3 - 3.6 + age * .07
    for (let i = 0; i < 3; i++) {
      arc(range / 2 + 4, -40, range / 2 - 11, 37, a + i * Math.PI * 2 / 3, 1.65, 12)
    }
  } else if (id === 'qingheng') {
    for (let i = 0; i < 4; i++) {
      arc(30, -(33 + i * 13) * .26, Math.max(0, reach - 30), reach * .18, i * 2 + age * .45, 4.6, 5)
    }
  } else if (id === 'feiying') {
    const x = p.aim * phase
    const y = -35 - p.aimY
    const a = age * .12
    for (let i = 0; i < 6; i++) {
      const angle = a + i * Math.PI / 3
      add(7, [x, y], [x + Math.cos(angle) * 17, y + Math.sin(angle) * 24])
    }
  }
  return paths
}

// 同一批像素行用于绘制和命中。每个场地单位取 2 × 2 个采样点，保留细光束。
export type DamageSpan = (left: number, top: number, width: number, height: number, color: string) => void

function damageRaster(fill: DamageSpan) {
  function polygon(points: Point[], color: string) {
    let top = Infinity, bottom = -Infinity
    for (const [, y] of points) {
      top = Math.min(top, y)
      bottom = Math.max(bottom, y)
    }
    // 所有伤害图元均为凸多边形，扫描线只取左右两个交点。
    for (let row = Math.ceil(top * 2 - .5); row + .5 < bottom * 2; row++) {
      const y = (row + .5) / 2
      let left = Infinity, right = -Infinity
      for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
        const [x1, y1] = points[j], [x2, y2] = points[i]
        if ((y1 > y) === (y2 > y)) continue
        const x = x1 + (x2 - x1) * (y - y1) / (y2 - y1)
        left = Math.min(left, x)
        right = Math.max(right, x)
      }
      const start = Math.ceil(left * 2 - .5), end = Math.ceil(right * 2 - .5)
      if (end > start) fill(start / 2, row / 2, (end - start) / 2, .5, color)
    }
  }
  function stroke(points: Point[], width: number, color: string) {
    let previous: Point | undefined
    for (let i = 1; i < points.length; i++) {
      const [x, y] = points[i - 1], [u, v] = points[i]
      const length = Math.hypot(u - x, v - y)
      if (!length) continue
      const dx = (y - v) * width / (2 * length), dy = (u - x) * width / (2 * length)
      polygon([[x + dx, y + dy], [u + dx, v + dy], [u - dx, v - dy], [x - dx, y - dy]], color)
      if (previous) {
        const [a, b] = previous
        for (const side of [-1, 1]) {
          polygon([[x, y], [x + a * side, y + b * side], [x + dx * side, y + dy * side]], color)
        }
      }
      previous = [dx, dy]
    }
  }
  function shard(x: number, y: number, angle: number, length: number, width: number, color: string) {
    const a = Math.cos(angle), b = Math.sin(angle)
    polygon([[x + b * width, y - a * width], [x + a * length, y + b * length],
      [x - b * width, y + a * width], [x - a * length / 4, y - b * length / 4]], color)
  }
  return { stroke, shard }
}

export function starPixels(p: Player, foe: Player, flash: number, fill: DamageSpan) {
  const { stroke } = damageRaster(fill)
  const origin = Math.max(17, Math.min(463, p.x - p.dir * 28))
  const height = 62 - Math.sin((starSpirit.duration - p.assist) / 14) * 4
  const beam: Point[] = [[(origin - p.x) * p.dir, -height], [(foe.x - p.x) * p.dir, p.y - foe.y - 38]]
  stroke(beam, 6 * flash, '#ff702a')
  stroke(beam, 2 * flash, '#fff6bc')
}

export function skillPixels(p: Player, fill: DamageSpan) {
  const id = roster[p.hero].id
  const age = contact - p.attack
  const paths = skillPaths(p)
  const { stroke, shard } = damageRaster(fill)
  if (id === 'claude' && p.super) {
    const [column] = paths
    const [x, top] = column.points[0]
    const radius = column.width / 2
    const burst = age >= 9
    const pulse = burst ? 1 : 1 - age % 3 / 3
    const width = radius * (burst ? 1.6 : .45 + pulse * .42)
    stroke(column.points, width, '#b33b18')
    stroke(column.points, width * .36, 'bright')
    for (const side of [-1, 1]) {
      const edge = x + side * radius
      stroke([[edge, top], [edge, p.y]], 1, 'bright')
      const ray: Point[] = [[x + side * (burst ? 96 : 36), top], [x, p.y - 24]]
      stroke(ray, 4 * pulse, 'main')
      stroke(ray, pulse, 'white')
    }
    return
  }
  for (const { points, width } of paths) {
    if (id === 'binglan' && points[0][1] !== points[1][1]) {
      const [x, y] = points[0]
      const size = Math.hypot(points[1][0] - x, points[1][1] - y)
      shard(x, y, -1.3, size, 9, '#2468eb')
      shard(x - 2, y - 1, -1.3, size, 4, 'bright')
      shard(x + 3, y - 1, -1.3, size * .8, 1, 'white')
      continue
    }
    if (id === 'chiyan') {
      for (let i = 0; i < points.length; i += 2) {
        const [x, y] = points[i]
        const a = Math.atan2(y + 50, x - 20)
        shard(x, y, a - 1.1, 14 + (i * 17 + age * 3 + 60) % 23, 8, '#da3610')
        shard(x, y, a - 1.5, 17, 4, '#ffaa23')
      }
    }
    stroke(points, width, 'main')
    stroke(points, width * .3, 'bright')
  }
  if (id === 'feiying') {
    const phase = Math.max(0, Math.min(1, (age + 5) / 5))
    for (let i = 0; i < 32; i++) {
      const a = i * 2.4 + age * .12
      const x = 34 + (p.aim * phase - 34) * (i + 1) / 33
      const y = -50 + (15 - p.aimY) * (i + 1) / 33 + Math.sin(a) * (i + 4) * .85
      shard(x, y, a, 9, 4, 'main')
      shard(x, y, a, 6, 1.5, 'white')
    }
  }
}

function damageContact(hit: ReturnType<typeof pixelContact>): DamageSpan {
  return (x, y, w, h) => {
    hit.scan(x, y, x + w, y + h, (u, v) => u < x + w && v < y + h ? u * u + v * v : Infinity)
  }
}

function skillContact(p: Player, target: Player, tick: number) {
  const hit = pixelContact(p, target, tick)
  skillPixels(p, damageContact(hit))
  return hit.result()
}

// 「捧腹狂笑」的笑波覆盖整个擂台，无论远近、空中地面都会命中，仅闪避与起身无敌可躲。
function laughContact(target: Player) {
  const height = modelFrame(roster[target.hero].id, 0).height
  return { x: 4, y: Math.round(height * .55) }
}

function strike(p: Player, target: Player, tick: number) {
  if (!p.attack || incapacitated(p)) return false
  if (p.move === 3 && p.super && roster[p.hero].id === 'deepseek') return false
  const age = contact - p.attack
  if (age < 0 || invulnerable(target) || (!p.super && starShield(target))) return false
  if (p.move !== 3) return age < punchFrames && !p.punchSpent && punchContact(p, target, tick)
  if (age % 3 || age >= strikes(p) * 3) return false
  if (p.super && roster[p.hero].id === 'gulu') return laughContact(target)
  return skillContact(p, target, tick)
}

function hit(p: Player, target: Player, point: { x: number; y: number }) {
  const special = p.move === 3
  if (!special) p.punchSpent = true
  const guarded = target.guard && (!p.level || target.guard === p.level)
  const perfect = guarded && perfectGuard(target)
  target.spark = 17
  target.impactX = point.x
  target.impactY = point.y
  target.impact = perfect ? 4 : guarded ? 3 : target.guard ? 2 : 1
  target.heavy = false
  if (guarded) {
    if (perfect) {
      rewardParry(target)
      interrupt(p, 20)
    } else {
      target.block = 10
      target.vx = p.dir * 2
      target.energy = Math.min(100, target.energy + 4)
    }
    return perfect ? 6 : 3
  }
  const { damage, lift } = technique(p)
  const count = strikes(p)
  const last = !special || contact - p.attack === (count - 1) * 3
  target.heavy = last && (special || p.launcher || p.chain === 2 || p.move !== 0)
  const amount = Math.floor(damage / count) + (last ? damage % count : 0) + (p.counter ? 4 : 0)
    + (roster[p.hero].id === 'deepseek' && p.move === 0 && p.chain === 2 && last ? 3 : 0)
  p.counter = 0
  p.confirmed = true
  p.hits++
  p.total += Math.min(amount, target.hp)
  p.combo = 36
  interrupt(target, p.launcher ? 32 : p.move === 0 && p.chain === 1 ? 23 : 21)
  target.hp = Math.max(0, target.hp - amount)
  target.energy = Math.min(100, target.energy + amount)
  if (!special) p.energy = Math.min(100, p.energy + 12)
  target.vx = p.dir * (last ? special ? 9 : p.move === 0 ? 1 : 4 : .25)
  if (p.move === 0 && p.chain === 2) {
    target.vx = p.dir * 10
    // 速度每帧保留 76%，墙边放不下的击退距离转为出拳者后滑。
    const room = p.dir > 0 ? 462 - target.x : target.x - 18
    p.vx = -p.dir * Math.max(0, 10 - room * .24)
  }
  target.ice = 0
  if (last) {
    if (special && roster[p.hero].id === 'chiyan') target.burn = 121
    if (special && roster[p.hero].id === 'binglan') target.ice = 34
    else if (lift) target.vy = lift
    if (p.launcher || p.chain === 2 || p.move === 1 || (special && roster[p.hero].id !== 'binglan')) target.down = 17
  }
  return last ? target.heavy ? 9 : p.chain ? 6 : 5 : 3
}

function finish(f: Fight) {
  const [a, b] = f.players
  const winner = a.hp === b.hp ? -1 : a.hp > b.hp ? 0 : 1
  if (winner >= 0) f.wins[winner]++
  f.cut = 0
  f.ending = 125
  f.freeze = 0
}

export function step(f: Fight, inputs: number[], training = false) {
  if (f.result || f.choosing) return
  const [a, b] = f.players
  if (f.ending) {
    // 终结前半段以三分之一速度播放击飞，随后落地收招。
    if (f.ending <= 80 || f.ending % 3 === 0) {
      for (const p of f.players) {
        p.x = Math.min(462, Math.max(18, p.x + p.vx))
        p.vx *= .78
        land(p, f.stage, f.tick)
        p.attack = Math.max(0, p.attack - 1)
        p.spark = Math.max(0, p.spark - 1)
        p.blink = Math.max(0, p.blink - 1)
        p.dash = p.guard = p.stun = 0
      }
    }
    if (--f.ending) return
    if (f.wins.includes(2)) f.result = (f.wins[0] === 2 ? '1P' : '2P') + ' 获胜'
    else Object.assign(f, newFight(a.hero, b.hero, f.stage), { round: f.round + 1, wins: f.wins, ping: f.ping })
    return
  }
  if (f.countdown) {
    // 倒计时分帧读取双方图集，避免第一次命中时同步解码。
    const n = 180 - f.countdown
    if (n >= 0 && n < 4) {
      const id = roster[f.players[n % 2].hero].id
      spriteMask(id, n < 2 ? 0 : 12)
    }
    f.countdown--
    return
  }
  collect(a, inputs[0])
  collect(b, inputs[1])
  if (f.cut) { f.cut--; return }
  if (f.freeze) { f.freeze--; return }
  if (f.slow && --f.slow % 2) return
  f.tick++
  move(a, b, inputs[0])
  move(b, a, inputs[1])
  for (const [i, p] of f.players.entries()) {
    const target = f.players[1 - i]
    ability(p, target)
    if (p.wall) {
      const gap = (target.x - p.wallX) * p.wallSide
      if (Math.abs(target.y - p.wallY) >= 36 || target.blink) p.wallSide = Math.sign(target.x - p.wallX) || p.wallSide
      else if (gap < 10) target.x = p.wallX + p.wallSide * 10
    }
  }
  const [left, right] = a.x <= b.x ? [a, b] : [b, a]
  left.x = Math.max(18, Math.min(462, left.x))
  right.x = Math.max(18, Math.min(462, right.x))
  if (right.x - left.x < 26 && Math.abs(a.y - b.y) < 38) {
    left.x = Math.max(18, Math.min(436, (left.x + right.x - 26) / 2))
    right.x = left.x + 26
  }
  left.dir = 1
  right.dir = -1
  land(a, f.stage, f.tick)
  land(b, f.stage, f.tick)
  for (const [i, p] of f.players.entries()) {
    const target = f.players[1 - i]
    launchPup(p, target, f.tick)
    assistAttack(p, target, f.tick)
    if (p.super && p.attack === contact + technique(p).windup) {
      f.cut = 41
      f.caster = i
      if (roster[p.hero].id === 'claude') {
        p.assist = starSpirit.duration
        p.assistCd = 84
        p.assistHit = 0
      } else if (roster[p.hero].id === 'deepseek') {
        const palm = strikePose(p, 0)
        p.pup = 76
        p.pupX = p.x + p.dir * (palm.forward - whalePup.radius)
        p.pupY = p.y + palm.height
        p.pupDir = p.dir
        p.pupHit = false
        p.assist = whalePup.duration
        p.assistCd = 48
        p.assistHit = 0
      }
    }
  }
  const first = strike(a, b, f.tick)
  const second = strike(b, a, f.tick)
  // 双方同时碰到时，先进入攻击有效期的一方优先。同帧起效则拼招弹开。
  if (first && second && a.attack === b.attack) {
    for (const p of f.players) {
      interrupt(p, 10)
      p.vx = -p.dir * 3
    }
    f.freeze = 5
  } else if (first && (!second || a.attack < b.attack)) {
    f.freeze = hit(a, b, first)
  } else if (second) {
    f.freeze = hit(b, a, second)
  }
  if (a.counter === 19 || b.counter === 19) f.slow = 24
  if (training) {
    for (const p of f.players) {
      p.energy = 100
      if (!p.hp || (!p.stun && !p.spark && !p.down && !p.burn)) p.hp = 100
    }
  } else if (!--f.time || !a.hp || !b.hp) finish(f)
}

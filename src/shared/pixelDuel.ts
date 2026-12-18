export const keys = { KeyA: 1, KeyD: 2, KeyS: 4, KeyK: 8, KeyJ: 16, KeyU: 32, KeyL: 64, KeyO: 256 }

const heroes = {
  chiyan: {
    name: '赤焰', skill: '焚日升龙', level: 1, reach: 74, windup: 21, damage: 25, lift: 7,
    strikes: 1, ultimate: '烬天龙啸', trait: '灼烧 · 升龙浮空'
  },
  binglan: {
    name: '冰岚', skill: '霜棘裂地', level: 2, reach: 111, windup: 25, damage: 20, lift: 4,
    strikes: 1, ultimate: '极夜冰狱', trait: '冻结 · 冰墙拦截'
  },
  leichi: {
    name: '雷驰', skill: '瞬光雷拳', level: 0, reach: 108, windup: 12, damage: 18, lift: 2,
    strikes: 3, ultimate: '九霄雷骤', trait: '瞬移 · 三重雷拳'
  },
  yeyan: {
    name: '夜魇', skill: '蚀月轮', level: 1, reach: 96, windup: 24, damage: 22, lift: 5,
    strikes: 2, ultimate: '千影月蚀', trait: '影分身 · 绕背突袭'
  },
  qingheng: {
    name: '青衡', skill: '回风扫', level: 2, reach: 86, windup: 20, damage: 23, lift: 3,
    strikes: 2, ultimate: '苍岚破空', trait: '二段跳 · 回旋连踢'
  },
  feiying: {
    name: '绯樱', skill: '千瓣绽', level: 0, reach: 120, windup: 17, damage: 19, lift: 4,
    strikes: 3, ultimate: '万樱归蝶', trait: '追踪花瓣 · 连续命中'
  },
  claude: {
    name: 'Claude娘', skill: '星盾震波', level: 1, reach: 112, windup: 12, damage: 18, lift: 4,
    strikes: 1, ultimate: '日蚀天坠', trait: '起手星盾 · 星灵协战'
  },
  deepseek: {
    name: 'DeepSeek娘', skill: '鲸崽出击', level: 1, reach: 104, windup: 20, damage: 21, lift: 4,
    strikes: 3, ultimate: '大肥鱼炮', trait: 'Q版鲸崽 · 发射与协战'
  },
}
export type HeroId = keyof typeof heroes
export const roster = (Object.keys(heroes) as HeroId[]).map(id => ({ id, ...heroes[id] }))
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
    hero, x, dir, floor: 0, y: 0, vy: 0, vx: 0, hp: 100, energy: 40,
    backTap: 0, backKey: 0, backHeld: false, launcher: false, heavy: false, queuedJab: false,
    attack: 0, move: 0, level: 0, stun: 0, guard: 0, guardAge: 0, block: 0,
    dash: 0, cooldown: 0, moving: false, spark: 0, impact: 0, impactLevel: 0,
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
  { level: 0, reach: 49, windup: 7, damage: 5, lift: 0 },
  { level: 2, reach: 59, windup: 13, damage: 10, lift: 2 },
  { level: 1, reach: 51, windup: 7, damage: 11, lift: 0 },
  { level: 0, reach: 54, windup: 9, damage: 6, lift: 0 },
  { level: 0, reach: 58, windup: 12, damage: 10, lift: 4 },
  { level: 0, reach: 55, windup: 10, damage: 7, lift: 6 }
]
export function technique(p: Player) {
  if (p.move !== 3) return moves[p.launcher ? 5 : p.chain ? p.chain + 2 : p.move]
  const base = roster[p.hero]
  return p.super ? { ...base, reach: base.reach + 46, damage: 36, windup: 16 } : base
}

export function attackOffset(p: Player) {
  if (!p.attack) return 0
  const advance = Math.max(0, Math.min(1, (contact + 3 - p.attack) / 3, (p.attack - 4) / 5))
  return [6, 5, 5, 7][p.move] * advance
}

const bodyRadius = 12

// 以落脚点为原点，向前、向上为正。reach 包含站立对手的半身宽。
export function punchBox(p: Player) {
  const front = technique(p).reach - bodyRadius
  if (p.launcher) return { back: 9, front, bottom: 20, top: 70 }
  if (p.move === 1) return { back: 10, front, bottom: 5, top: 29 }
  if (p.move === 2) return { back: 8, front, bottom: -7, top: 31 }
  const height = p.chain === 1 ? 41 : p.chain === 2 ? 35 : 37
  return { back: 10, front, bottom: height - 10, top: height + 10 }
}

function punchOverlaps(p: Player, target: Player) {
  const box = punchBox(p)
  const low = target.guard === 2 || (target.move === 1 && target.attack > contact - punchFrames)
  const air = target.y > target.floor || (target.attack && target.move === 2)
  const height = low ? 46 : air ? 52 : 68
  const center = target.x + target.dir * attackOffset(target)
  const x = (center - p.x) * p.dir
  const y = target.y - p.y
  return box.back <= x + bodyRadius && box.front >= x - bodyRadius
    && box.bottom <= y + height && box.top >= y
}

function collect(p: Player, input: number) {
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
  const free = !p.stun && !p.dash && !p.block && !p.down && !p.ice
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

function land(p: Player, stage: number) {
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
function launchPup(p: Player, target: Player) {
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
  if (!target.hp || Math.abs(target.y - p.pupY) >= 45 || Math.abs(p.pupX - target.x) > 24) return
  if (invulnerable(target)) {
    p.pup = 0
    return
  }
  p.pupHit = true
  p.pup = 16
  p.pupX = target.x
  target.heavy = true
  target.spark = 17
  target.impactLevel = 1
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
    target.hits = target.total = target.combo = 0
    target.guard = target.block = target.dash = target.attack = target.buffer = 0
    target.stun = 21
    target.vx = p.pupDir * 9
    target.vy = 5
    target.down = 17
  }
}

export const starSpirit = { duration: 480, reach: 160, damage: 4 }
export const whalePup = { duration: 540, launchDamage: 30, damage: 4 }

function assistAttack(p: Player, target: Player) {
  if (p.assistHit > 0) p.assistHit--
  if (!p.assist || p.pup) return
  p.assist--
  if (p.assistCd > 0) p.assistCd--
  if (p.assistCd || !target.hp) return
  const star = roster[p.hero].id === 'claude'
  // 闪避消耗本轮协战，避免无敌结束后立即补打。
  p.assistCd = star ? 72 : 64
  if (invulnerable(target) || starShield(target) || target.down || (star && Math.abs(target.x - p.x) > starSpirit.reach)) return
  p.assistHit = 12
  target.heavy = false
  const guarded = target.guard === 1
  target.spark = 17
  target.impactLevel = 1
  if (guarded && perfectGuard(target)) return rewardParry(target)
  const guarding = !!target.guard
  const amount = star ? (guarded ? 0 : starSpirit.damage) : (guarded ? 1 : whalePup.damage)
  target.hp = Math.max(0, target.hp - amount)
  target.energy = Math.min(100, target.energy + (guarded ? 2 : amount))
  p.energy = Math.min(100, p.energy + 2)
  target.impact = guarded ? 3 : guarding ? 2 : 1
  if (!guarded && !star) target.vx += p.dir * .8
}

export const starRadius = 30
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

function strike(p: Player, target: Player) {
  if (p.move === 3 && p.super && roster[p.hero].id === 'deepseek') return false
  const age = contact - p.attack
  if (age < 0 || invulnerable(target) || (!p.super && starShield(target))) return false
  if (p.move !== 3) return age < punchFrames && !p.punchSpent && punchOverlaps(p, target)
  if (age % 3 || age >= strikes(p) * 3) return false
  const distance = Math.abs(target.x - p.x)
  if (p.super && roster[p.hero].id === 'claude') return Math.abs(target.x - p.aim) <= starRadius
  if (distance > technique(p).reach) return false
  if (p.move === 3 && roster[p.hero].id === 'feiying') return Math.abs(p.aim - distance) <= 21 && Math.abs(target.y - p.y - p.aimY) <= 30
  if (p.level === 2) return target.y - target.floor < 9 && Math.abs(target.y - p.y) < 26
  return Math.abs(p.y - target.y) < (p.move === 3 && roster[p.hero].id === 'chiyan' ? 68 : 39)
}

function hit(p: Player, target: Player, attack: number) {
  const special = p.move === 3
  if (!special) p.punchSpent = true
  const guarded = target.guard && (!p.level || target.guard === p.level)
  const perfect = guarded && perfectGuard(target)
  target.spark = 17
  target.impactLevel = p.level
  target.impact = perfect ? 4 : guarded ? 3 : target.guard ? 2 : 1
  target.heavy = false
  if (guarded) {
    if (perfect) {
      rewardParry(target)
      p.stun = 20
      p.attack = 0
    } else {
      target.block = 10
      target.vx = p.dir * 2
      target.energy = Math.min(100, target.energy + 4)
    }
    return perfect ? 6 : 3
  }
  const { damage, lift } = technique(p)
  const count = strikes(p)
  const last = !special || contact - attack === (count - 1) * 3
  target.heavy = last && (special || p.launcher || p.chain === 2 || p.move !== 0)
  const amount = Math.floor(damage / count) + (last ? damage % count : 0) + (p.counter ? 4 : 0)
    + (roster[p.hero].id === 'deepseek' && p.move === 0 && p.chain === 2 && last ? 3 : 0)
  p.counter = 0
  p.confirmed = true
  p.hits++
  p.total += Math.min(amount, target.hp)
  p.combo = 36
  target.hits = target.total = target.combo = 0
  target.hp = Math.max(0, target.hp - amount)
  target.energy = Math.min(100, target.energy + amount)
  if (!special) p.energy = Math.min(100, p.energy + 12)
  target.guard = target.block = target.dash = target.attack = target.buffer = 0
  target.vx = p.dir * (last ? special ? 9 : p.move === 0 ? 1 : 4 : .25)
  if (p.move === 0 && p.chain === 2) {
    target.vx = p.dir * 10
    // 速度每帧保留 76%，墙边放不下的击退距离转为出拳者后滑。
    const room = p.dir > 0 ? 462 - target.x : target.x - 18
    p.vx = -p.dir * Math.max(0, 10 - room * .24)
  }
  target.stun = p.launcher ? 32 : p.move === 0 && p.chain === 1 ? 23 : 21
  target.counter = 0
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
        land(p, f.stage)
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
    launchPup(p, target)
    assistAttack(p, target)
    if (p.super && p.attack === contact + technique(p).windup) {
      f.cut = 41
      f.caster = i
      if (roster[p.hero].id === 'claude') {
        p.assist = starSpirit.duration
        p.assistCd = 84
        p.assistHit = 0
      } else if (roster[p.hero].id === 'deepseek') {
        p.pup = 76
        p.pupX = p.x + p.dir * 22
        p.pupY = p.y
        p.pupDir = p.dir
        p.pupHit = false
        p.assist = whalePup.duration
        p.assistCd = 48
        p.assistHit = 0
      }
    }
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
  land(a, f.stage)
  land(b, f.stage)
  const first = strike(a, b)
  const second = strike(b, a)
  const secondAttack = b.attack
  if (first) f.freeze = hit(a, b, a.attack)
  if (second) f.freeze = Math.max(f.freeze, hit(b, a, secondAttack))
  if (a.counter === 19 || b.counter === 19) f.slow = 24
  if (training) {
    for (const p of f.players) {
      p.energy = 100
      if (!p.hp || (!p.stun && !p.spark && !p.down && !p.burn)) p.hp = 100
    }
  } else if (!--f.time || !a.hp || !b.hp) finish(f)
}

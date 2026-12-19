// 海关货场，单位为米。场景、移动和射线共用障碍物边界。
export const width = 50, height = 26
const spawnY = height/2-1.2
export type Block = [number, number, number, number, number, 'house'|'crate'|'cargo'|'wall']
export const blocks: Block[] = [
  [-1,-1,width+2,1,5,'wall'], [-1,height,width+2,1,5,'wall'],
  [-1,0,1,height,5,'wall'], [width,0,1,height,5,'wall'],
  [22,10,6,6,5.4,'house']
]
for (const [x,y,w,h,z,kind] of [
  // 出生区与中路，留出练枪靶横移空间。
  [4.6,spawnY-.7,1.4,1.4,2.8,'crate'],
  [5,5,6,5,6.5,'house'], [6,16,5,5,4.8,'house'],
  [4.6,16,1.4,1.4,2.8,'crate'], [8,10,1.4,1.4,1.4,'crate'],
  [11,14.6,1.4,1.4,2.8,'crate'], [12.4,14.6,1.4,1.4,1.4,'crate'],
  [15,6.5,2.4,5,2.55,'cargo'], [16,15,2.4,5,2.55,'cargo'],
  [20.6,10,1.4,1.4,2.8,'crate'], [23.4,8.6,1.4,1.4,1.4,'crate'],
  // 外侧长道，沿墙和转角交错布置掩体。
  [6,3.6,1.4,1.4,2.8,'crate'], [9,21,1.4,1.4,1.4,'crate'],
  [13,0,1.4,1.4,2.8,'crate'], [14.4,0,1.4,1.4,1.4,'crate'],
  [20,3,2.4,5,2.55,'cargo'], [21,18,2.4,5,2.55,'cargo'],
  [22.4,3,1.4,1.4,1.4,'crate'], [24.3,0,1.4,1.4,2.8,'crate']
] as Block[]) {
  blocks.push([x,y,w,h,z,kind], [width-x-w,height-y-h,w,h,z,kind])
}

export const goal = 5, radius = .32, magazine = 30, reloadTicks = 105
export const keys = { KeyW: 1, KeyS: 2, KeyA: 4, KeyD: 8, fire: 16, KeyR: 32, ShiftLeft: 64, KeyC: 128, Space: 256, Digit1: 512, Digit3: 1024, KeyF: 2048 }
export const tapKeys = keys.fire|keys.Space|keys.KeyR|keys.Digit1|keys.Digit3|keys.KeyF
export const swingTicks = 23
export const inspectTicks = (knife:boolean) => knife ? 190 : 130
export type Control = { mask: number; yaw: number; tilt: number; seq?: number }

function spawn(side: number) {
  return {
    x: side ? width-3 : 3, y: side ? height-spawnY : spawnY, z: 0, vx: 0, vy: 0, vz: 0, yaw: side * Math.PI, tilt: 0,
    ack: 0, hp: 100, flash: 0, hurt: 0, ammo: magazine, reserve: 90, reload: 0,
    knife: false, swing: 0, inspect: 0, inspectHeld: false,
    kick: 0, burst: 0, crouch: 0, jumpHeld: false, headshot: false, stride: 0,
    hitX: 0, hitY: 0, hitZ: 0
  }
}

export function match() {
  return { players: [spawn(0), spawn(1)], scores: [0, 0], countdown: 150, pause: 0, remaining: 4500 }
}
export type Match = ReturnType<typeof match>
export type Pilot = Match['players'][number]
export type ArenaEvent =
  | { type: 'nearby'; rooms: { address: string; code: string }[] }
  | { type: 'discoveryError'; reason: string }
  | { type: 'room'; code: string }
  | { type: 'frame'; game: Match }
  | { type: 'closed'; reason: string }

export const eye = (p: Pilot) => p.z + 1.62 - .48*p.crouch
export const speed = (p: Pilot) => Math.hypot(p.vx,p.vy)
export const recoil = (p: Pilot) => Math.sin(p.burst*.8)*p.kick*.28
export const barrel = { x:.611, z:.021 }

// 与第三人称枪身共用局部坐标和 ZYX 旋转。
export function riflePose(p: Pilot, lift:number, breath:number) {
  const kick = Math.max(0,p.flash-2)/3
  const tilt = p.tilt*.56+(p.flash===5 ? 0 : breath)+lift*.26+kick*.041
  return { x:.374-kick*.022, y:.137, z:-.219+lift*.07+.24*Math.sin(tilt), yaw:-.13-lift*.49, tilt }
}

export function muzzle(p: Pilot, offset=barrel.x): [number,number,number] {
  const gun = riflePose(p,0,0)
  const c = Math.cos(p.yaw), s = Math.sin(p.yaw)
  const length = offset*Math.cos(gun.tilt)-barrel.z*Math.sin(gun.tilt)
  return [
    p.x+gun.x*c-gun.y*s+length*Math.cos(p.yaw+gun.yaw),
    p.y+gun.x*s+gun.y*c+length*Math.sin(p.yaw+gun.yaw),
    eye(p)+gun.z+offset*Math.sin(gun.tilt)+barrel.z*Math.cos(gun.tilt)
  ]
}

// 脚下取最高支撑面。房屋和边界始终阻挡，避免从高箱翻出地图。
function surface(x: number, y: number) {
  let top = 0
  for (const [a,b,w,h,z,kind] of blocks) {
    if (x+radius<=a || x-radius>=a+w || y+radius<=b || y-radius>=b+h) continue
    if (kind==='wall' || kind==='house') return Infinity
    top = Math.max(top,z)
  }
  return top
}

export const grounded = (p: Pilot) => p.vz===0 && p.z===surface(p.x,p.y)

export function move(p: Pilot, other: Pilot, c: Control) {
  if (c.seq !== undefined) p.ack = c.seq
  p.yaw = c.yaw
  p.tilt = c.tilt
  const forward = Number(!!(c.mask & keys.KeyW)) - Number(!!(c.mask & keys.KeyS))
  const right = Number(!!(c.mask & keys.KeyD)) - Number(!!(c.mask & keys.KeyA))
  p.crouch = Math.max(0,Math.min(1,p.crouch + (c.mask & keys.KeyC ? .16 : -.16)))
  const jump = !!(c.mask & keys.Space)
  const floor = surface(p.x,p.y)
  if (jump && !p.jumpHeld && p.z===floor && !p.vz) p.vz = 7.8
  p.jumpHeld = jump
  p.vz -= .36
  p.z = Math.max(floor,p.z+p.vz*.02)
  if (p.z===floor) p.vz = 0
  const angle = c.yaw + Math.atan2(right, forward)
  const pace = !forward && !right ? 0 : p.crouch ? 1.7 : c.mask & keys.ShiftLeft ? 2.4 : 5.2
  const friction = p.z===floor ? .33 : .045
  p.vx += (Math.cos(angle)*pace-p.vx)*friction
  p.vy += (Math.sin(angle)*pace-p.vy)*friction
  const free = (x: number, y: number) => Math.hypot(x-other.x,y-other.y) >= radius*2 &&
    surface(x,y)<=p.z
  const x = p.x+p.vx*.02, y = p.y+p.vy*.02
  if (free(x,p.y)) p.x = x
  else p.vx = 0
  if (free(p.x,y)) p.y = y
  else p.vy = 0
  if (grounded(p)) p.stride += speed(p)*.02
}

// 射线与长方体的首个交点。平行于某个面时单独处理，避免 0 / 0。
function shoot(p: Pilot, q: Pilot) {
  const spread = p.knife ? 0 : (!grounded(p) ? .065 : Math.max(0,speed(p)-1.8)*.008) + p.burst*.0006
  const yaw = p.yaw+recoil(p)+(Math.random()-.5)*spread
  const tilt = p.tilt+p.kick+(Math.random()-.5)*spread
  const dx = Math.cos(yaw), dy = Math.sin(yaw), dz = Math.tan(tilt)
  let origin = [p.x,p.y,eye(p)], direction = [dx,dy,dz]
  function cast(x: number,y: number,z: number,w: number,h: number,d: number) {
    const lo = [x,y,z], hi = [x+w,y+h,z+d]
    let near = 0, far = Infinity
    for (let i=0;i<3;i++) {
      const v = direction[i], o = origin[i]
      if (Math.abs(v)<1e-8) {
        if (o<lo[i] || o>hi[i]) return Infinity
        continue
      }
      const a = (lo[i]-o)/v, b = (hi[i]-o)/v
      near = Math.max(near,Math.min(a,b))
      far = Math.min(far,Math.max(a,b))
      if (far<near) return Infinity
    }
    return near
  }
  const neck = eye(q)-.15
  function trace(limit:number) {
    let dist = direction[2]<0 ? Math.min(limit,-origin[2]/direction[2]) : limit
    for (const [x,y,w,h,z] of blocks) dist = Math.min(dist,cast(x,y,0,w,h,z))
    const head = cast(q.x-.145,q.y-.145,neck,.29,.29,.33)
    const body = cast(q.x-.245,q.y-.245,q.z,.49,.49,neck-q.z)
    return {dist,head,body}
  }
  let hit = trace(p.knife ? 1.65*Math.cos(tilt) : 60)
  if (!p.knife) {
    p.flash = 5
    const start = muzzle(p)
    const range = Math.min(hit.dist,hit.head,hit.body)
    const target = origin.map((v,i)=>v+range*direction[i])
    // 准星落在枪口后面时保持向前，避免贴墙反向射击。
    if ((target[0]-start[0])*dx+(target[1]-start[1])*dy<=0) {
      for (let i=0;i<3;i++) target[i]=start[i]+60*direction[i]
    }
    // 依次检查枪身、枪管、枪口到目标，首个遮挡即为落点。
    for (const end of [muzzle(p,0),start,target]) {
      direction = end.map((v,i)=>v-origin[i])
      hit = trace(1+1e-7)
      if (end===target || Math.min(hit.dist,hit.head,hit.body)<=1) break
      origin = end
    }
  }
  let {dist,head,body} = hit
  if (Math.min(head,body)<dist) {
    q.headshot = !p.knife && head<=body
    dist = Math.min(head,body)
    const damage = p.knife ? 55 : q.headshot ? 100 : origin[2]+dist*direction[2] < neck-.68 ? 24 : 36
    q.hp = Math.max(0,q.hp-damage)
    q.hurt = 8
  }
  if (p.knife) return
  p.hitX = origin[0]+dist*direction[0]
  p.hitY = origin[1]+dist*direction[1]
  p.hitZ = origin[2]+dist*direction[2]
  p.ammo--
  p.burst = Math.min(15,p.burst+1)
  p.kick = Math.min(.094,p.kick+.015)
}

export function advance(game: Match, controls: Control[]) {
  if (game.scores.includes(goal)) return
  if (game.pause) {
    for (const p of game.players) if (p.flash) p.flash--
    if (!--game.pause) Object.assign(game,match(),{ scores:game.scores, countdown:75 })
    return
  }
  if (game.countdown) { game.countdown--; return }
  game.players.forEach((p,i) => {
    const input = controls[i]
    if (input.seq !== p.ack) move(p,game.players[1-i],input)
    if (p.flash) p.flash--
    if (p.hurt) p.hurt--
    p.kick = Math.max(0,p.kick-(p.flash ? .001 : .0035))
    if (!p.kick) p.burst = 0
  })
  game.players.forEach((p,i) => {
    const mask = controls[i].mask
    const inspect = !!(mask & keys.KeyF)
    const startInspect = inspect && !p.inspectHeld
    p.inspectHeld = inspect
    if (p.inspect) p.inspect--
    if (p.swing) p.swing--
    const knife = mask & keys.Digit3 ? true : mask & keys.Digit1 ? false : p.knife
    if (knife !== p.knife) {
      p.knife = knife
      p.inspect = p.reload = p.kick = p.burst = 0
    }
    if (p.swing || p.flash) return
    if (startInspect && !p.reload) p.inspect = inspectTicks(p.knife)
    if (mask & keys.fire) p.inspect = 0
    if (p.knife) {
      if (mask & keys.fire) {
        p.swing = swingTicks
        shoot(p,game.players[1-i])
      }
      return
    }
    if (p.reload) {
      if (!--p.reload) {
        const rounds = Math.min(magazine-p.ammo,p.reserve)
        p.ammo += rounds
        p.reserve -= rounds
      }
    } else {
      if ((mask & keys.KeyR || !p.ammo) && p.reserve && p.ammo<magazine) {
        p.inspect = 0
        p.reload = reloadTicks
      }
      else if (mask & keys.fire && p.ammo) shoot(p,game.players[1-i])
    }
  })
  const [a,b] = game.players
  game.remaining--
  if (!a.hp || !b.hp || !game.remaining) {
    if (a.hp !== b.hp) game.scores[a.hp ? 0 : 1]++
    game.pause = 100
  }
}

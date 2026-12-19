<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import { useTabStore } from '@/stores'
import { advance, blocks, goal, grounded, height, keys, match, move, reloadTicks, speed, tapKeys, width, type Control, type Match } from '@shared/pulseArena'
import { createView } from './draw'
import { createSound } from './sound'

const api = window.api!.arena
const tabs = useTabStore()
const active = computed(() => tabs.activeTab?.toolId === 'pulse-arena')
const arena = ref<HTMLElement>()
const fullscreen = ref(false)
const canvas = ref<HTMLCanvasElement>()
const interfaces = ref<Awaited<ReturnType<typeof api.addresses>>>([])
const address = ref('')
const code = ref('')
const nearby = ref<{ address: string; code: string }[]>([])
const discoveryError = ref('')
const message = ref('')
const phase = ref<'lobby'|'connecting'|'waiting'|'playing'>('lobby')
const game = shallowRef(match())
const side = ref(0)
const me = computed(() => game.value.players[side.value])
const won = computed(() => game.value.scores[side.value] === goal)
const finished = computed(() => game.value.scores.includes(goal))
const locked = ref(false)
const training = ref(false)
const renderError = ref('')
const heading = ref(0)
const enemy = computed(() => game.value.players[1-side.value])
const clock = computed(() => {
  const seconds = Math.ceil(game.value.remaining/50)
  return Math.floor(seconds/60) + ':' + String(seconds%60).padStart(2,'0')
})
const spread = computed(() => 4+me.value.kick*90+speed(me.value)*1.1+(grounded(me.value) ? 0 : 8))
let audio: ReturnType<typeof createSound> | undefined
const loading = ref(true)
let stopDiscovery: (()=>void) | undefined
let view: Awaited<ReturnType<typeof createView>> | undefined
let pendingTaps = 0
let sequence = 0
let pendingShot = false
let shotTime = -Infinity
const aim: Control = { mask: 0, yaw: 0, tilt: 0 }
const status = computed(() => {
  const g = game.value
  if (finished.value) return won.value ? '胜利' : '落败'
  if (g.pause) return me.value.hp===enemy.value.hp ? '平局' : me.value.hp>enemy.value.hp ? '本轮胜利' : '本轮落败'
  return g.countdown ? String(Math.ceil(g.countdown/50)) : ''
})

function connect(host: boolean, roomCode = code.value) {
  message.value = ''
  discoveryError.value = ''
  side.value = host ? 0 : 1
  phase.value = 'connecting'
  if (host) api.host(address.value)
  else api.join(roomCode.trim().toUpperCase())
}

function center() {
  pendingShot = false
  shotTime = -Infinity
  aim.yaw = side.value * Math.PI
  heading.value = aim.yaw
  aim.tilt = 0
}

function send() {
  if (!training.value && phase.value === 'playing' && !finished.value) api.input({ ...aim, mask:0 })
}

function clearInput() {
  resetPrediction()
  aim.mask = 0
  locked.value = false
  send()
  if (canvas.value && document.pointerLockElement === canvas.value) document.exitPointerLock()
}

function leave(reason = '') {
  clearInput()
  api.leave()
  training.value = false
  phase.value = 'lobby'
  message.value = reason
  code.value = ''
  side.value = 0
  game.value = match()
  center()
}

function screenChange() {
  fullscreen.value = document.fullscreenElement === arena.value
  if (fullscreen.value && !active.value) void toggleScreen()
}

async function toggleScreen() {
  try {
    if (document.fullscreenElement === arena.value) await document.exitFullscreen()
    else if (active.value && !document.fullscreenElement) await arena.value?.requestFullscreen()
  } catch {
    message.value = '全屏切换失败，请重试'
  }
}

function lockChange() {
  if (document.pointerLockElement !== canvas.value || !active.value || phase.value !== 'playing' || finished.value) {
    clearInput()
    return
  }
  locked.value = true
  message.value = ''
}

async function lock() {
  if (phase.value !== 'playing' || finished.value || locked.value) return
  audio ??= createSound()
  void audio.resume()
  try {
    await canvas.value?.requestPointerLock({ unadjustedMovement:true }).catch(error => {
      if (error.name !== 'NotSupportedError') throw error
      return canvas.value?.requestPointerLock()
    })
  }
  catch { message.value = '鼠标锁定失败，请稍后重试' }
}

const history: Match[] = []
let renderTick = 0
const motion = ['x','y','z','crouch','stride'] as const
const unconfirmed: (Control & { seq:number })[] = []
let predicted: Match['players'][number] | undefined
let reconciled: Match | undefined
let partial = 0
const correction = { x:0, y:0, z:0, crouch:0, stride:0 }

function resetPrediction() {
  pendingTaps = 0
  predicted = undefined
  reconciled = undefined
  unconfirmed.length = 0
  partial = 0
  for (const k of motion) correction[k] = 0
}

function predictLocal(local: Match['players'][number], other: Match['players'][number], dt: number) {
  if (!predicted || reconciled !== game.value) {
    const ack = local.ack
    while (unconfirmed.length && unconfirmed[0].seq <= ack) unconfirmed.shift()
    const updated = { ...local }
    for (const input of unconfirmed) move(updated,other,input)
    // 只平滑画面上的位置差，碰撞始终从已校正的状态继续计算。
    if (predicted) {
      const snap = Math.hypot(predicted.x-updated.x,predicted.y-updated.y,predicted.z-updated.z)>1
      for (const k of motion) correction[k] = snap ? 0 : correction[k]+predicted[k]-updated[k]
    }
    predicted = updated
    reconciled = game.value
  }
  partial += dt
  while (partial>=20 && unconfirmed.length<12) {
    partial -= 20
    const input = { ...aim, mask:aim.mask|pendingTaps, seq:++sequence }
    pendingTaps = 0
    unconfirmed.push(input)
    api.input(input)
    move(predicted,other,input)
  }
  // 断流时限制预测距离，恢复后不补发积压的时间。
  if (unconfirmed.length===12) partial = 0
  const ahead = { ...predicted }
  if (unconfirmed.length<12) move(ahead,other,{ ...aim, mask:aim.mask|pendingTaps })
  const decay = Math.exp(-dt/85)
  for (const k of motion) {
    correction[k] *= decay
    local[k] = predicted[k]+(ahead[k]-predicted[k])*partial/20+correction[k]
  }
}

function renderFrame(dt: number, practiceElapsed: number) {
  const latest = game.value
  if (!history.length || !locked.value) return latest
  // 用剩余时间标记模拟帧。只缓慢校准播放速度，避免每次收包重置渲染时钟。
  const tick = -latest.remaining
  const drift = tick+.5-(renderTick+dt/20)
  if (drift>5) renderTick = tick
  else renderTick = Math.min(tick+4,renderTick+dt/20*(1+Math.max(-.08,Math.min(.08,drift*.06))))

  const players = latest.players.map(p => ({ ...p }))
  const sideIndex = side.value
  const local = players[sideIndex]
  const other = players[1-sideIndex]
  if (training.value) {
    const ahead = { ...local }
    move(ahead,other,aim)
    for (const k of motion) local[k] += (ahead[k]-local[k])*practiceElapsed/20
  } else predictLocal(local,other,dt)

  // 对手延后两帧插值，跨过角度边界时沿短弧转身。
  const target = renderTick-2
  let a = history[0]
  for (const b of history) {
    if (-b.remaining<target) { a = b; continue }
    const from = a.players[1-sideIndex], to = b.players[1-sideIndex]
    const f = Math.max(0,(target+a.remaining)/Math.max(1,a.remaining-b.remaining))
    for (const k of [...motion,'tilt'] as const) other[k] = from[k]+(to[k]-from[k])*f
    const angle = to.yaw-from.yaw
    other.yaw = from.yaw+Math.atan2(Math.sin(angle),Math.cos(angle))*f
    break
  }
  return { ...latest, players }
}

function receive(next: Match) {
  const reset = phase.value !== 'playing' || (game.value.pause && next.countdown)
  if (reset || next.pause || next.countdown) {
    history.length = 0
    resetPrediction()
  } else {
    if (!history.length) renderTick = -next.remaining
    history.push(next)
    if (history.length>8) history.shift()
  }
  const ended = finished.value
  const player = next.players[side.value]
  if (active.value && !reset) audio?.update(game.value,next,side.value,aim.yaw,pendingShot)
  if (player.ammo < me.value.ammo) {
    if (!pendingShot) shotTime = performance.now()
    pendingShot = false
  }
  if (next.pause || player.reload || performance.now()-shotTime>250) pendingShot = false
  phase.value = 'playing'
  game.value = next
  if (reset) { center(); send() }
  if (!ended && finished.value) clearInput()
}

function placePracticePlayers(next: Match) {
  next.players[0].y = next.players[1].y = height/2
  next.players[1].x = 20
}

function practice() {
  api.leave()
  training.value = true
  side.value = 0
  const next = match()
  next.countdown = 25
  placePracticePlayers(next)
  receive(next)
  void lock()
}

function train() {
  const next = structuredClone(game.value)
  const mask = Math.floor((4500-next.remaining+25)/50)%2 ? keys.KeyD : keys.KeyA
  advance(next,[{ ...aim, mask:aim.mask|pendingTaps },{ yaw:Math.PI, tilt:0, mask:mask|keys.ShiftLeft }])
  pendingTaps = 0
  if (next.countdown) placePracticePlayers(next)
  receive(next)
}

function key(e: KeyboardEvent) {
  if (active.value && e.code === 'F11' && e.type === 'keydown') {
    e.preventDefault()
    if (!e.repeat) void toggleScreen()
    return
  }
  if (!locked.value || !Object.hasOwn(keys,e.code)) return
  e.preventDefault()
  if (e.repeat) return
  const bit = keys[e.code as keyof typeof keys]
  if (e.type === 'keydown') {
    aim.mask |= bit
    pendingTaps |= bit & tapKeys
  } else aim.mask &= ~bit
}

function fire(e: MouseEvent) {
  if (!locked.value || e.button !== 0) return
  if (e.type === 'mousedown') {
    aim.mask |= keys.fire
    pendingTaps |= keys.fire
    const p = me.value
    if (!game.value.countdown && !game.value.pause && !pendingShot && p.hp && p.ammo &&
        !p.knife && !p.swing && !(aim.mask & keys.Digit3) && !p.reload && !p.flash && !(aim.mask & keys.KeyR)) {
      pendingShot = true
      shotTime = performance.now()
      audio?.shot()
    }
  } else aim.mask &= ~keys.fire
}

function look(e: MouseEvent) {
  if (!locked.value || document.pointerLockElement !== canvas.value) return
  // 过滤鼠标回中等异常单次位移，避免瞬间抬头或转身。
  if (Math.abs(e.movementX)>320 || Math.abs(e.movementY)>240) return
  aim.yaw = (aim.yaw + e.movementX*.0018) % (2*Math.PI)
  heading.value = aim.yaw
  aim.tilt = Math.max(-1.38,Math.min(1.38,aim.tilt-e.movementY*.0018))
}

let frame = 0
let resumeFrames: (() => void) | undefined
let unsubscribe: (() => void) | undefined
watch(active, visible => {
  if (visible) return resumeFrames?.()
  cancelAnimationFrame(frame)
  clearInput()
  if (document.fullscreenElement === arena.value) void toggleScreen()
})
onMounted(async () => {
  document.addEventListener('fullscreenchange',screenChange)
  window.addEventListener('keydown',key)
  try {
    const ready = await createView(canvas.value!)
    if (!canvas.value) { ready.dispose(); return }
    view = ready
    loading.value = false
  }
  catch (error) {
    renderError.value = error instanceof Error ? error.message : '3D 场景加载失败'
    return
  }
  api.addresses().then(list => {
    interfaces.value = list
    address.value = list[0]?.address ?? ''
  })
  unsubscribe = api.onEvent(event => {
    if (training.value) return
    if (event.type === 'nearby') {
      if (phase.value === 'lobby' && active.value) nearby.value = event.rooms
      return
    }
    if (event.type === 'discoveryError') {
      discoveryError.value = event.reason
      nearby.value = []
      return
    }
    if (phase.value === 'lobby') return
    if (event.type === 'closed') {
      if (!finished.value) leave(event.reason)
    } else if (event.type === 'room') {
      code.value = event.code
      phase.value = 'waiting'
    } else receive(event.game)
  })
  stopDiscovery = watch([active, phase], ([visible, state]) => {
    nearby.value = []
    if (state !== 'lobby') return
    discoveryError.value = ''
    if (visible) api.discover()
    else api.leave()
  }, { immediate: true })
  document.addEventListener('pointerlockchange',lockChange)
  window.addEventListener('blur',clearInput)
  window.addEventListener('keyup',key)
  window.addEventListener('mousemove',look)
  window.addEventListener('mousedown',fire)
  window.addEventListener('mouseup',fire)
  const { paint } = view
  const preview = match()
  Object.assign(preview.players[0],{ x:12.78, y:12.75, yaw:3.43, tilt:-.39 })
  Object.assign(preview.players[1],{ x:13.02, y:13.48, yaw:3.48, tilt:-.28, knife:true })
  let previous = 0, elapsed = 0
  let last = -Infinity
  let finalPainted = false
  function draw(t: number) {
    frame = requestAnimationFrame(draw)
    const dt = previous ? Math.min(100, t - previous) : 0
    previous = t
    if (!active.value) return
    if (phase.value === 'playing') {
      if (training.value && locked.value) {
        elapsed += dt
        while (elapsed>=20) { train(); elapsed -= 20 }
      }
      const flash = Math.max(0,5-Math.floor(Math.max(0,t-shotTime)/20))
      if (!finalPainted || !finished.value) {
        const scene = renderFrame(dt,elapsed)
        paint(scene,side.value,aim,true,t,flash,pendingShot)
      }
      finalPainted = finished.value
    }
    else if (t-last > 65) {
      paint(preview,0,aim,false,t)
      last = t
    }
  }
  resumeFrames = () => {
    previous = 0
    frame = requestAnimationFrame(draw)
  }
  if (active.value) resumeFrames()
})
onBeforeUnmount(() => {
  document.removeEventListener('fullscreenchange',screenChange)
  if (document.fullscreenElement === arena.value) void toggleScreen()
  stopDiscovery?.()
  unsubscribe?.()
  cancelAnimationFrame(frame)
  view?.dispose()
  void audio?.dispose()
  clearInput()
  api.leave()
  document.removeEventListener('pointerlockchange',lockChange)
  window.removeEventListener('blur',clearInput)
  window.removeEventListener('keydown',key)
  window.removeEventListener('keyup',key)
  window.removeEventListener('mousemove',look)
  window.removeEventListener('mousedown',fire)
  window.removeEventListener('mouseup',fire)
})
</script>

<template>
  <main ref="arena" class="arena">
    <canvas ref="canvas" @click="lock" />
    <section v-if="renderError" class="menu"><p class="panel">{{ renderError }}</p></section>
    <section v-else-if="loading" class="menu"><p class="panel">正在加载角色和武器…</p></section>
    <section v-else-if="phase !== 'playing'" class="menu">
      <div class="panel">
        <small>◢◢　PULSE　/　TACTICAL</small>
        <h1>脉冲竞技场</h1>
        <p>海关货场　 /　 1v1　 /　 先得 {{ goal }} 分</p>
        <template v-if="phase === 'lobby'">
          <button class="practice" @click="practice">单人练枪 <span>移动靶　↗</span></button>
          <div class="nearby">
            <label>附近房间　{{ nearby.length }}</label>
            <p v-if="discoveryError" class="error">{{ discoveryError }}</p>
            <p v-else-if="!nearby.length"><i /> 正在搜索局域网房间…</p>
            <button v-for="room in nearby" :key="room.address" class="secondary" @click="connect(false, room.code)">
              <span>房主　{{ room.address }}</span><b>加入 →</b>
            </button>
          </div>
          <label for="arena-network">房主网卡</label>
          <select id="arena-network" v-model="address">
            <option v-if="!interfaces.length" value="">未找到局域网 IPv4 地址</option>
            <option v-for="i in interfaces" :key="i.address" :value="i.address">{{ i.name }} · {{ i.address }}</option>
          </select>
          <button :disabled="!address" @click="connect(true)">创建局域网公开房间</button>
          <form @submit.prevent="connect(false)">
            <input v-model.trim="code" placeholder="8 位房间码" maxlength="8" aria-label="房间码" />
            <button class="secondary" :disabled="code.length !== 8">加入房间</button>
          </form>
          <p v-if="message" class="error">{{ message }}</p>
        </template>
        <template v-else>
          <template v-if="phase === 'waiting'">
            <p v-if="discoveryError" class="error">{{ discoveryError }}</p>
            <p v-else>对手可在「附近房间」点击 {{ address }} 加入</p>
            <label>备用房间码</label>
            <strong>{{ code }}</strong>
            <p>等待对手加入…</p>
          </template>
          <p v-else>连接中…</p>
          <button class="secondary" @click="leave()">取消</button>
        </template>
        <footer>WASD 移动　Shift 静步　C 蹲伏　空格 跳跃<br>1 步枪　3 爪子刀　F 检视　左键攻击<br>R 换弹　Esc 释放鼠标　F11 切换全屏</footer>
      </div>
      <div class="location">01　 /　 CUSTOMS YARD<br><b>海关货场</b></div>
    </section>
    <template v-else>
      <div class="hud">
        <div v-if="me.hurt" class="damage" :style="{opacity:me.hurt/9}" />
        <div class="score"><b>{{ game.scores[side] }}</b><span>{{ clock }}</span><em>{{ game.scores[1-side] }}</em></div>
        <svg class="map" :viewBox="`-1 -1 ${width+2} ${height+2}`">
          <rect v-for="([x,y,w,h,z],i) in blocks" :key="i" :x="x" :y="y" :width="w" :height="h"
            :fill="z>3?'#bac1bd':'#747970'" />
          <g :transform="'translate('+me.x+' '+me.y+') rotate('+heading*180/Math.PI+')'">
            <path d="M0 0 L6 -4 L6 4 Z" fill="#ffd15a70" />
            <path d="M1.25 0 L-1 -.95 L-.55 0 L-1 .95 Z" fill="#ffc44e" stroke="#29200e" stroke-width=".15"/>
          </g>
        </svg>
        <div class="health"><small>{{ side ? '匪方' : '警方' }}　/　生命值</small><br>✚ {{ me.hp }} <progress :value="me.hp" max="100" /></div>
        <div v-if="me.knife" class="ammo"><small>3　/　近战　 F 检视</small><br>爪子刀</div>
        <div v-else class="ammo"><small>AR–30　 /　 自动</small><br>{{ me.ammo }} <span>/ {{ me.reserve }}</span></div>
        <div v-if="me.reload" class="reload">换弹中 <progress :value="reloadTicks-me.reload" :max="reloadTicks" /></div>
        <div v-if="me.hp && !game.pause" class="reticle" :class="{ hit:enemy.hurt, head:enemy.hurt && enemy.headshot }">
          <i v-for="n in 4" :key="n" :style="{transform:'rotate('+n*90+'deg) translateX('+spread+'px)'}" />
        </div>
        <div v-if="status" class="status">{{ status }}</div>
        <div v-if="game.pause && !enemy.hp" class="feed">{{ me.knife ? '爪子刀' : 'AR–30' }}　{{ enemy.headshot ? '爆头击杀' : '击杀对手' }}</div>
      </div>
      <aside v-if="!locked">
        <p v-if="message" class="error">{{ message }}</p>
        <button v-if="!finished" @click="lock">点击进入战斗</button>
        <button class="secondary" @click="leave()">{{ finished ? '返回大厅' : '退出房间' }}</button>
      </aside>
    </template>
    <button v-if="!locked" class="secondary screen" aria-keyshortcuts="F11" @click="toggleScreen">
      {{ fullscreen ? '退出全屏' : '全屏' }}　<kbd>F11</kbd>
    </button>
  </main>
</template>

<style scoped>
.arena { position:relative; width:100%; height:100%; overflow:hidden; background:#14191c; color:#f8f8f3; font:14px system-ui; user-select:none; --accent:#ffbf49 }
.screen { position:absolute; top:16px; right:16px; z-index:2; width:auto; height:34px; font-size:13px }
.screen kbd { color:var(--accent) }
canvas,.menu,.hud,.damage { position:absolute; inset:0; width:100%; height:100% }
.menu { display:flex; align-items:safe center; overflow:auto; background:linear-gradient(90deg,#101519fa 0%,#141a1fe8 29%,transparent 53%),linear-gradient(0deg,#11181d91,transparent 28%) }
.panel { margin:24px 6%; width:min(350px,88%); z-index:1 }
small,b,strong { color:var(--accent) }
small { letter-spacing:2px; font:bold 12px monospace }
h1 { margin:8px 0; font-size:clamp(32px,4.7vw,54px); font-weight:900; letter-spacing:2px; transform:skewX(-6deg) }
p,footer,label { color:#d4d6d3; margin:8px 0 22px }
label { display:block; margin-bottom:7px; font-size:12px; font-weight:700 }
button,input,select { height:40px; border-radius:2px; width:100%; padding:0 14px; box-sizing:border-box; font:inherit }
input,select,.secondary { background:#1a2228e8; color:#f1f3ef; border:1px solid #ffffff42; min-width:0 }
input { text-transform:uppercase; letter-spacing:2px }
button { cursor:pointer; color:#191710; font-weight:700; background:var(--accent); border:none; white-space:nowrap }
button:hover:enabled { filter:brightness(1.15) }
button:disabled { opacity:.55; cursor:default }
select + button { margin-top:9px }
.practice,.nearby button { display:flex; align-items:center; justify-content:space-between }
.practice { background:#ffffff16; color:white; border-left:3px solid var(--accent) }
.practice span { color:var(--accent); font-size:12px }
.nearby { margin:17px 0; max-height:148px; overflow:auto; padding-bottom:15px; border-bottom:1px solid #ffffff30 }
.nearby p { font-size:13px; margin:0 }
.nearby i { display:inline-block; width:6px; height:6px; background:var(--accent); border-radius:50%; margin-right:6px }
.nearby button { margin-top:6px }
.nearby button:hover { border-color:var(--accent) }
form,aside { display:flex; gap:10px; margin-top:12px }
form button,aside button { width:auto }
footer { font-size:12px; margin:20px 0 0; line-height:2 }
strong { display:block; user-select:text; font:bold 36px monospace; letter-spacing:5px }
.error,em { color:#ff9279; font-style:normal }
.location { position:absolute; bottom:5%; right:4%; text-align:right; font:bold 12px/1.8 monospace; letter-spacing:2px }
.location b { font-size:22px }
.hud { pointer-events:none; text-shadow:0 2px 4px #14191c99 }
.damage { box-shadow:inset 0 0 13vh 3vh #bb2818 }
.map { position:absolute; left:2%; top:3%; width:clamp(94px,16%,195px); background:#14191cba; border:5px solid #10171a66 }
.score,.health,.ammo,.status,aside,.feed,.reload { position:absolute; background:#121a20d9; padding:9px 16px; border-radius:2px }
.score,.status,aside,.reload { left:50%; transform:translateX(-50%); white-space:nowrap }
.score { top:3%; display:flex; align-items:center; gap:16px; padding:0; font:bold 20px monospace }
.score b,.score em { padding:8px 14px; font:bold 25px monospace }
.score b { background:#305d7f; color:#dcf2ff }
.score em { background:#795c2c; color:#ffdb89 }
.status { top:27%; font-size:30px; font-weight:900 }
.feed { top:3%; right:2%; border-left:3px solid var(--accent) }
aside { top:54%; align-items:center; flex-wrap:wrap; justify-content:center }
aside p { width:100%; margin:0 }
.health,.ammo { bottom:4%; font:bold 28px/1.1 monospace; min-width:124px }
.health { left:3% }
.ammo { right:3%; text-align:right }
.ammo span { font-size:17px; color:#ced1d3 }
.reload { bottom:12%; text-align:center }
progress { display:block; height:5px; width:110px; accent-color:var(--accent); margin-top:6px }
.reticle { position:absolute; top:50%; left:50%; color:#8eff83 }
.reticle i { position:absolute; height:2px; width:7px; top:-1px; background:currentColor; box-shadow:0 0 2px #000; transform-origin:0 50% }
.hit { color:white; transform:rotate(45deg) }
.head { color:#ff6739 }
@media(max-width:720px) { .location { display:none } .menu { background:#12181ec7 } }
</style>

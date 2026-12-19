<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import { dashCooldown, keys, levels, newFight, roster, starSpirit, step, stages, technique, whalePup } from '@shared/pixelDuel'
import { useTabStore } from '@/stores'
import { createStage } from './draw'
import { colors } from './fighters'

const api = window.api!.duel
const tabs = useTabStore()
const active = computed(() => tabs.activeTab?.toolId === 'pixel-duel')
const canvas = ref<HTMLCanvasElement>()
const artwork = ref('载入角色与场景…')
const fight = shallowRef(newFight())
const phase = ref<'lobby' | 'connecting' | 'waiting' | 'select' | 'training' | 'playing'>('lobby')
const host = ref(false)
const code = ref('')
const invite = ref('')
const nearby = ref<{ address: string; code: string }[]>([])
const hostIp = ref('')
const searchingIp = ref('')
const discoveryError = ref('')
const notice = ref('')
const networks = ref<{ name: string; address: string }[]>([])
const address = ref('')
const controls = [['A D', '移动'], ['J', '出拳'], ['K', '跳跃'], ['L', '闪避'], ['U', '技能 · 40 气'], ['O', '必杀 · 满气'], ['后 后', '防御'], ['S', '蹲防']]
const selected = ref(0)
const hero = computed(() => roster[selected.value])
const defense = ['后后或蹲防', '后后防御', 'S 蹲防']
const previewKeys = ['J', 'U', 'O'] as const
type PreviewKey = typeof previewKeys[number]
const previewKey = ref<PreviewKey>('U')
const stats = computed(() => {
  const player = newFight(selected.value).players[0]
  const jab = technique(player)
  const skill = hero.value
  const ultimate = technique({ ...player, move: 3, super: true })
  const whale = skill.id === 'deepseek'
  const assist = whale ? whalePup : skill.id === 'claude' ? starSpirit : null
  return {
    J: { name: skill.id === 'gulu' ? '三连头槌' : '三连拳', damage: jab.damage + technique({ ...player, chain: 1 }).damage +
      technique({ ...player, chain: 2 }).damage + (whale ? 3 : 0), level: jab.level, cost: 0,
      detail: `首拳前摇 ${jab.windup} 帧 · 距离 ${jab.reach}` },
    U: { name: skill.skill, damage: skill.damage, level: skill.level, cost: 40,
      detail: skill.id === 'claude'
        ? `起手护盾 ${skill.windup} 帧 · 挡普攻和普通技能 · 距离 ${skill.reach}`
        : `前摇 ${skill.windup} 帧 · 距离 ${skill.reach} · ${skill.strikes} 段` },
    O: { name: skill.ultimate, damage: whale ? whalePup.launchDamage : ultimate.damage, level: skill.level, cost: 100,
      detail: assist ? `${whale ? '鲸崽' : '星灵'} ${assist.duration / 60} 秒 · 每击 ${assist.damage} 伤害`
        : skill.id === 'gulu' ? `前摇 ${ultimate.windup} 帧 · 全屏判定 · 4 段笑波`
        : `前摇 ${ultimate.windup} 帧 · 距离 ${ultimate.reach}` }
  }
})
const shownMove = computed(() => stats.value[previewKey.value])
const stage = ref(0)
const area = ref<HTMLElement>()
const fullscreen = ref(false)
const training = computed(() => phase.value === 'training')
const side = computed(() => host.value ? 0 : 1)
const ready = computed(() => fight.value.ready[side.value])
const dummy = ref(0)
const partner = ref(1)
let practice = newFight()
let last = 0
let accumulator = 0
let tapped = 0

function resetPractice() {
  phase.value = 'training'
  host.value = true
  practice = newFight(selected.value, partner.value, stage.value)
  practice.countdown = 0
  practice.players[0].x = 218
  practice.players[1].x = 262
  practice.players.forEach(p => p.energy = 100)
  fight.value = practice
  last = 0
  accumulator = 0
  release()
}

function train(t: number) {
  accumulator += last ? Math.min(100, t - last) : 0
  last = t
  while (accumulator >= 1000 / 60) {
    const pulse = practice.tick % 95 === 0
    const opponent = practice.players[1]
    const back = opponent.dir === 1 ? keys.KeyA : keys.KeyD
    const guard = !opponent.backHeld && (opponent.previous & back) ? 0 : back
    const input = [0, guard, keys.KeyS, pulse ? keys.KeyS | keys.KeyJ : 0,
      pulse ? keys.KeyU : 0, pulse ? keys.KeyK : practice.tick % 95 === 29 ? keys.KeyJ : 0][dummy.value]
    step(practice, [held | tapped, input], true)
    tapped = 0
    accumulator -= 1000 / 60
  }
  fight.value = { ...practice }
}

function select(id: number) {
  selected.value = id
  if (phase.value === 'select') api.choose(id, stage.value, false)
}

function screenChange() {
  fullscreen.value = document.fullscreenElement === area.value
}
async function toggleScreen() {
  if (fullscreen.value) await document.exitFullscreen()
  else await area.value?.requestFullscreen()
}

const picking = computed(() => phase.value !== 'playing' && !training.value)
const portraits = import.meta.glob<string>('./portrait-*.png', { eager: true, import: 'default' })
function portrait(index: number) {
  const id = roster[index].id
  const backgroundImage = 'url(' + portraits['./portrait-' + id + '.png'] + ')'
  return id === 'claude'
    ? { backgroundImage, backgroundSize: '512% auto', backgroundPosition: '11.65% top' }
    : { backgroundImage }
}
let demo = newFight()
let demoStart = -1
let demoFrame = 0
let demoGuard = false

function replay(move: PreviewKey) {
  previewKey.value = move
  demoStart = -1
}

function preview(t: number) {
  const id = selected.value
  const move = previewKey.value
  const summon = move === 'O' && (hero.value.id === 'claude' || hero.value.id === 'deepseek')
  const duration = summon ? 4200 : move === 'J' ? 2300 : 2400
  if (demo.stage !== stage.value || demoStart < 0 || demo.players[0].hero !== id || t - demoStart >= duration) {
    demoGuard = move === 'U' && demoStart >= 0 && demo.players[0].hero === id && demo.stage === stage.value && !demoGuard
    demo = newFight(id, (id + 1) % roster.length, stage.value)
    demo.countdown = 0
    demo.players[0].energy = 100
    const gap = move === 'J' ? technique(demo.players[0]).reach * .85 : hero.value.reach - 10
    demo.players[0].x = 240 - gap / 2
    demo.players[1].x = 240 + gap / 2
    demoStart = t
    demoFrame = 0
  }
  // U 交替展示命中和格挡。O 跳过对战特写的停帧，保留实际出招和协战。
  const frame = Math.floor((t - demoStart) * .046)
  while (demoFrame < frame) {
    const guard = hero.value.level === 2 ? keys.KeyS : demoFrame === 13 ? 0 : keys.KeyD
    const follow = move === 'J' && (demoFrame === 24 || demoFrame === 43)
    step(demo, [demoFrame === 10 || follow ? keys[`Key${move}` as const] : 0, demoGuard && demoFrame >= 12 ? guard : 0])
    demo.cut = 0
    demoFrame++
  }
  return demo
}
let held = 0
let animation = 0
let resumeFrames: (() => void) | undefined

async function refresh() {
  networks.value = await api.addresses()
  if (!networks.value.some(item => item.address === address.value)) {
    address.value = networks.value[0]?.address ?? ''
  }
}

function connect(create: boolean) {
  discoveryError.value = ''
  host.value = create
  phase.value = 'connecting'
  notice.value = ''
  if (create) api.host(address.value, selected.value)
  else api.join(code.value.trim().toUpperCase(), selected.value)
}

function release() {
  last = 0
  if (held && !training.value) api.input(0)
  tapped = 0
  held = 0
}

function leave(message = '') {
  release()
  api.leave()
  phase.value = 'lobby'
  notice.value = message
  fight.value = newFight()
  invite.value = ''
  void refresh()
}

const unsubscribe = api.onEvent(event => {
  if (event.type === 'nearby') {
    if (phase.value === 'lobby') nearby.value = event.rooms
    return
  }
  if (event.type === 'discoveryError') {
    if (phase.value === 'lobby' || phase.value === 'waiting') discoveryError.value = event.reason
    return
  }
  if (phase.value === 'lobby' || training.value) return
  if (event.type === 'closed') leave(event.reason)
  else if (event.type === 'room') {
    phase.value = 'waiting'
    invite.value = event.code
  } else {
    if (event.fight.choosing && phase.value !== 'select' && host.value) {
      api.choose(selected.value, stage.value, false)
    }
    phase.value = event.fight.choosing ? 'select' : 'playing'
    if (!host.value) stage.value = event.fight.stage
    fight.value = event.fight
    if (event.fight.result) release()
  }
})

function key(event: KeyboardEvent) {
  if (!active.value || fight.value.result) return
  if (picking.value && event.type !== 'keydown') return
  const bit = keys[event.code as keyof typeof keys]
  if (!bit) return
  if (event.type === 'keydown') {
    if (event.ctrlKey || event.altKey || event.metaKey || event.repeat ||
        document.querySelector('[data-search-palette]') ||
        (event.target as HTMLElement)?.closest?.('input,textarea,[contenteditable=true]')) return
    if (picking.value) {
      const move = previewKeys.find(k => event.code === 'Key' + k)
      if (move && !(event.target as HTMLElement)?.closest?.('select')) {
        event.preventDefault()
        replay(move)
      }
      return
    }
    if (training.value) tapped |= bit
    held |= bit
  } else held &= ~bit
  event.preventDefault()
  if (!training.value) api.input(held)
}

function searchRooms(ip = '') {
  searchingIp.value = ip
  nearby.value = []
  discoveryError.value = ''
  api.discover(ip || undefined)
}

watch(() => active.value && phase.value === 'lobby', searching => {
  if (searching) searchRooms()
  else if (phase.value === 'lobby' || training.value) api.leave()
}, { immediate: true })
watch(active, visible => {
  if (visible) return resumeFrames?.()
  cancelAnimationFrame(animation)
  release()
})
onMounted(async () => {
  void refresh()
  document.addEventListener('fullscreenchange', screenChange)
  window.addEventListener('keydown', key)
  window.addEventListener('keyup', key)
  window.addEventListener('blur', release)
  let draw
  try {
    draw = await createStage(canvas.value!)
  } catch {
    artwork.value = '美术资源载入失败，请重新打开游戏'
    return
  }
  if (!canvas.value) return
  artwork.value = ''
  const paint = draw
  function render(t: number) {
    if (active.value && training.value) train(t)
    if (active.value) paint(picking.value ? preview(t) : fight.value, t)
    animation = requestAnimationFrame(render)
  }
  resumeFrames = () => {
    animation = requestAnimationFrame(render)
  }
  if (active.value) resumeFrames()
})
onBeforeUnmount(() => {
  document.removeEventListener('fullscreenchange', screenChange)
  unsubscribe()
  api.leave()
  cancelAnimationFrame(animation)
  window.removeEventListener('keydown', key)
  window.removeEventListener('keyup', key)
  window.removeEventListener('blur', release)
})
</script>

<template>
  <section ref="area" class="duel">
    <div class="machine">
      <header>
        <h1>霓虹对决</h1>
        <span>NEON DUEL</span>
        <small>{{ training ? '自由训练' : '局域网　 /　 1 VS 1' }}　{{ !training && fight.ping >= 0 ? fight.ping + ' ms' : '' }}</small>
        <button @click="toggleScreen">{{ fullscreen ? '退出全屏' : '全屏' }}</button>
      </header>
      <div :class="{ selection: picking }">
        <div v-if="picking" class="roster">
          <button v-for="(item, id) in roster" :key="item.id" class="card" :class="{ compact: item.name.length > 3 }"
            :style="{ '--tint': colors[id][2] }" :aria-pressed="selected === id"
            :disabled="phase !== 'lobby' && (phase !== 'select' || ready)" @click="select(id)">
            <span class="portrait" :style="portrait(id)"></span>
            <strong>{{ item.name }}</strong>
          </button>
        </div>
        <div class="stage">
          <canvas ref="canvas" width="1440" height="720" :aria-label="stages[picking ? stage : fight.stage] + '格斗场'"></canvas>
          <div v-if="artwork" class="loading">{{ artwork }}</div>
          <div v-else-if="picking" class="profile" :style="{ '--tint': colors[selected][2] }">
            <strong>{{ hero.name }}</strong>　{{ hero.trait }}
            <div>{{ previewKey }} · {{ shownMove.name }}　/　{{ levels[shownMove.level] }}　/　{{ defense[shownMove.level] }}</div>
          </div>
          <div v-else class="hud">
            <div v-for="(p, i) in fight.players" :key="i" class="fighter" :class="{ blue: i }">
              <span class="portrait avatar" :style="portrait(p.hero)"></span>
              <strong>{{ i + 1 }}P　{{ roster[p.hero].name }}　{{ '◆'.repeat(fight.wins[i]) }}{{ '◇'.repeat(2 - fight.wins[i]) }}</strong>
              <small v-if="p.assist" class="pup">{{ roster[p.hero].id === 'claude' ? '星灵' : '鲸崽' }}协战 {{ Math.ceil(p.assist / 60) }}s</small>
              <em v-if="i === side">你</em>
              <div class="bar"><i :style="{ width: p.hp + '%' }"></i></div>
              <div class="meters">
                <div class="bar energy" :class="{ ready: p.energy >= 40, full: p.energy >= 100 }">
                  <i :style="{ width: p.energy + '%' }"></i>
                </div>
                <span>闪避</span>
                <div class="bar dodge" :class="{ charged: !p.cooldown }">
                  <i :style="{ width: (1 - p.cooldown / dashCooldown) * 100 + '%' }"></i>
                </div>
              </div>
              <div v-if="p.hits > 1" :key="p.hits" class="combo">{{ p.hits }} HIT <small>{{ p.total }} 伤害 · {{ p.hits >= 5 ? '绝妙' : p.hits >= 3 ? '漂亮' : '连击' }}</small></div>
            </div>
            <b class="timer">{{ training ? '∞' : Math.ceil(fight.time / 60) }}</b>
          </div>
          <div v-if="!picking && fight.cut" class="cut" :style="{ '--tint': colors[fight.players[fight.caster].hero][2] }">
            <span class="portrait" :style="portrait(fight.players[fight.caster].hero)"></span>
            <strong>{{ roster[fight.players[fight.caster].hero].ultimate }}</strong>
          </div>
          <div v-if="phase === 'playing' && fight.countdown > 96" class="versus">
            <span v-for="p in fight.players" :key="p.dir" class="portrait" :style="portrait(p.hero)"></span>
            <b>VS</b><strong>ROUND {{ fight.round }}　 /　 {{ stages[fight.stage] }}</strong>
          </div>
          <div v-else-if="fight.countdown && !picking" class="banner">{{ fight.countdown > 24 ? '第 ' + fight.round + ' 回合' : 'FIGHT' }}</div>
          <div v-if="fight.ending && fight.ending < 100" class="banner ko">
            {{ fight.players[0].hp === fight.players[1].hp ? 'DRAW' : fight.time ? 'K.O.' : 'TIME UP' }}
          </div>
          <div v-if="fight.result" class="banner">{{ fight.result }}　{{ fight.wins.join(' : ') }}</div>
        </div>
      </div>
      <section v-if="picking" class="stats" :style="{ '--tint': colors[selected][2] }" aria-label="角色数值">
        <div><b>角色数值</b>　点击卡片或按对应键演示，再按重播<span>直伤不含反击、灼烧和协战</span></div>
        <button v-for="k in previewKeys" :key="k" :aria-pressed="previewKey === k" @click="replay(k)">
          <span><kbd>{{ k }}</kbd> {{ stats[k].name }} <small>{{ stats[k].cost }} 气</small></span>
          <span><b>{{ stats[k].damage }}</b> 直伤</span>
          <span>{{ stats[k].detail }}</span>
        </button>
      </section>
      <div v-if="phase === 'lobby' || phase === 'select'" class="maps row">
        <button v-for="(name, i) in stages" :key="name" :aria-pressed="stage === i"
          :disabled="phase === 'select' && (!host || ready)" @click="stage = i; select(selected)">{{ name }}</button>
        <button v-if="phase === 'lobby'" class="practice" :disabled="!!artwork" @click="resetPractice">单人训练</button>
      </div>
      <div class="room">
        <template v-if="phase === 'lobby'">
          <div class="row">
            <select v-if="networks.length" v-model="address" aria-label="建房网卡">
              <option v-for="item in networks" :key="item.address" :value="item.address">
                {{ item.name }} · {{ item.address }}
              </option>
            </select>
            <button v-else @click="refresh">刷新网卡</button>
            <button class="primary" :disabled="!address || !!artwork" @click="connect(true)">创建房间</button>
          </div>
          <form class="row" @submit.prevent="connect(false)">
            <input v-model.trim="code" placeholder="8 位房间码" maxlength="8" aria-label="房间码" spellcheck="false" />
            <button class="cyan" :disabled="code.length !== 8 || !!artwork">加入房间</button>
          </form>
          <form class="row nearby" @submit.prevent="searchRooms(hostIp)">
            <input v-model.trim="hostIp" class="host-ip" placeholder="房主 IPv4 地址" maxlength="15" aria-label="房主 IPv4 地址" spellcheck="false" />
            <button class="cyan" :disabled="!hostIp">按 IP 查找</button>
            <button type="button" @click="searchRooms()">{{ searchingIp ? '返回自动搜索' : '刷新房间' }}</button>
            <span v-if="discoveryError" class="error">{{ discoveryError }}</span>
            <span v-else-if="searchingIp && !nearby.length">正在查询 {{ searchingIp }}…</span>
            <span v-else-if="!nearby.length">正在搜索局域网空房…</span>
            <button v-for="room in nearby" :key="room.code" type="button" class="cyan" :disabled="!!artwork"
              @click="code = room.code; connect(false)">加入 {{ room.address }}</button>
          </form>
        </template>
        <template v-else-if="training">
          <select v-model="partner" aria-label="训练对手" @change="resetPractice">
            <option v-for="(item, i) in roster" :key="i" :value="i">{{ item.name }}</option>
          </select>
          <select v-model="dummy" aria-label="固定指令" @change="resetPractice">
            <option v-for="(name, i) in ['站立', '后后防御', '蹲防', '重复下扫', '重复技能', '重复跳踢']" :key="i" :value="i">{{ name }}</option>
          </select>
          <span>无限气 · 自动回血</span>
          <button class="cyan" @click="resetPractice">重置站位</button>
          <button @click="leave()">退出训练</button>
        </template>
        <template v-else>
          <div v-if="phase === 'select'" class="row">
            <span v-for="(p,i) in fight.players" :key="i">{{ i === side ? '你' : '对方' }} · {{ roster[p.hero].name }}　{{ fight.ready[i] ? '✓ 已准备' : '选人中' }}</span>
            <button class="primary" @click="api.choose(selected, stage, !ready)">{{ ready ? '取消准备' : '准备' }}</button>
          </div>
          <div v-else-if="phase === 'waiting'" class="row">
            <span>房间码</span><strong class="code">{{ invite }}</strong><span>{{ discoveryError || '已向局域网广播，等待好友加入…' }}</span>
          </div>
          <span v-else-if="phase === 'connecting'">{{ host ? '正在建房…' : '正在连接房主…' }}</span>
          <span v-else>{{ host ? '1P' : '2P' }}　{{ hero.name }}　 /　 {{ fight.result ? '对局结束' : hero.skill + ' · ' + levels[hero.level] }}</span>
          <div class="row">
            <button v-if="phase === 'playing' && fight.result" class="primary" @click="api.choose(selected, stage, false)">重新选人</button>
            <button @click="leave()">退出房间</button>
          </div>
        </template>
      </div>
      <p v-if="phase === 'lobby'" :class="{ error: notice || !address }">
        {{ notice || (address ? '搜不到空房时，可按房主 IP 查找，或用 8 位房间码加入。双方准备后开战，先赢两回合获胜。' : '未找到局域网 IPv4 地址，联网后请刷新。') }}
      </p>
      <footer>
        <span v-for="[letter, label] in controls" :key="letter">
          <kbd v-for="(k, i) in letter.split(' ')" :key="i">{{ k }}</kbd>{{ label }}
        </span>
      </footer>
      <p class="guide">K 跳上横梁，S + K 向下穿过。<br>命中后接招　J → J → J 击飞　·　J → J → S + J 下扫　·　J → J → U 技能　·　J → 前 + J 挑空 → K + J 追踢<br>背离对手连按两次，第二次按住防中段（面右 A A，面左 D D）。S 防下段，普通拳两种都能挡，空中无法格挡。<br>起防前 5 帧精准格挡，回 18 气，金光期间反击 +4 伤害。防御中可按 L 闪避，前 6 帧无敌。</p>
    </div>
  </section>
</template>

<style scoped>
.duel {
  min-height: 100%;
  padding: clamp(12px, 3vw, 38px);
  background: radial-gradient(ellipse at 50% 15%, #302147, #100f1f 75%);
  color: #f8f2ff;
  font-size: 13px;
}
.machine { width: min(100%, 1020px, max(650px, calc(200vh - 720px))); margin: auto; container-type: inline-size; }
header, .row, .room, footer, footer span, .hud { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
header { margin-bottom: 16px; }
h1 { font-size: 25px; font-weight: 1000; letter-spacing: 3px; transform: skew(-9deg); text-shadow: 3px 3px #b63065; }
header span, small, .code, .timer, kbd { font-family: Consolas, monospace; font-weight: bold; }
header span { letter-spacing: 2px; color: #ffad80; }
small { margin-left: auto; color: #99e8ff; font-size: 12px; }
.stage { position: relative; border: 3px solid #65527d; box-shadow: 0 5px #090715; container-type: inline-size; }
.selection { display: grid; grid-template-columns: 42fr 58fr; gap: 14px; }
.selection .stage { overflow: hidden; border-color: #554261; }
.selection canvas { position: absolute; width: 148%; left: -24%; height: 128%; bottom: -6%; object-fit: cover; object-position: 50% bottom; }
.roster { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; }
.roster .card {
  position: relative; width: 100%; height: auto; aspect-ratio: .83; overflow: hidden; padding: 0;
  border: 2px solid #534464; opacity: 1; border-radius: 2px; background: #151020;
}
.portrait { display: block; background: center / cover no-repeat; }
.card .portrait { width: 100%; aspect-ratio: 1; position: absolute; top: 0; transition: transform .16s; }
.card strong { position: absolute; inset: auto 0 0; background: linear-gradient(transparent,#100b1d 52%); padding: 14% 0 4%; letter-spacing: .18em; }
.card.compact strong { letter-spacing: 0; font-size: min(13px, 2.15cqw); }
.card[aria-pressed=true] { border-color: var(--tint); color: var(--tint); box-shadow: 0 0 13px color-mix(in srgb, var(--tint) 40%, transparent); }
.card[aria-pressed=true]::after { content: '✓'; position: absolute; top: 0; left: 0; background: var(--tint); color: #140d26; padding: 1px 6px; }
.card:enabled:hover .portrait { transform: scale(1.08); }
.profile { position: absolute; inset: 0 0 auto; padding: 3% 5% 7%; font-size: 3.4cqw; background: linear-gradient(#120e28eb,transparent); }
.profile strong { font-size: 5cqw; color: var(--tint); font-weight: 900; }
.profile div { color: #ffefd7; font-size: max(11px, 2.6cqw); }
.avatar { float: left; width: 7cqw; height: 7cqw; margin-right: 1.5cqw; border: 2px solid currentColor; }
.blue .avatar { float: right; margin: 0 0 0 1.5cqw; transform: scaleX(-1); }
.fighter > .bar, .fighter > .meters { margin-left: 8.5cqw; }
.fighter.blue > .bar, .fighter.blue > .meters { margin-left: 0; margin-right: 8.5cqw; }
.guide { margin-top: 12px; line-height: 1.8; }
@container (max-width: 580px) {
  .selection { grid-template-columns: 1fr; }
  .selection .stage { aspect-ratio: 2; }
  .roster { grid-template-columns: repeat(auto-fit, minmax(54px, 1fr)); }
  .card strong { font-size: 11px; }
}
canvas { display: block; width: 100%; }
.loading { position: absolute; inset: 0; display: grid; place-items: center; background: #17152c; }
.hud { position: absolute; inset: 4% 4% auto; justify-content: space-between; align-items: flex-start; }
.fighter { width: 42%; color: #ffad74; font-size: 2cqw; text-shadow: 1px 2px #180d2d; }
.blue { color: #73f7ff; text-align: right; }
em { color: white; font-size: 1.6cqw; margin-inline: 6px; }
.pup { margin-left: 6px; padding: 1px 5px; border: 1px solid #58d8ff; border-radius: 3px; color: #9be9ff; font-size: 1.5cqw; text-shadow: none; vertical-align: middle; }
.blue .pup { margin: 0 6px 0 0; }
.bar { background: #210f2d; padding: 0.35cqw; margin-top: .4cqw; height: 2.5cqw; transform: skew(-12deg); }
.bar i { display: block; height: 100%; background: linear-gradient(#ffe489, #ff6250); }
.blue .bar { transform: scaleX(-1) skew(-12deg); }
.blue i { background: linear-gradient(#a3fffc, #419bf4); }
.energy { height: 1.35cqw; width: 64%; }
.meters { display: flex; align-items: center; gap: 2%; font-size: 1.35cqw; color: #ccfaff; }
.blue .meters { flex-direction: row-reverse; }
.dodge { flex: 1; height: 1.35cqw; }
.dodge i { background: #7093a8; }
.dodge.charged i { background: #78fff1; box-shadow: 0 0 5px #52eaff; }
.energy i { background: #928cae; }
.ready i { background: #fff58a; box-shadow: 0 0 6px #ffdc51; }
.timer, .banner { position: absolute; left: 50%; transform: translateX(-50%); text-shadow: 0 .45cqw #401539, .3cqw 0 #401539; }
.timer { font-size: 5cqw; line-height: 1.2; }
.banner { top: 29%; font-size: 6cqw; font-weight: 1000; color: #fff6cc; }
.room { justify-content: space-between; margin: 23px 0 10px; }
.row { gap: 8px; }
.nearby { flex-basis: 100%; color: #99e8ff; font-size: 13px; }
.host-ip { width: 175px; letter-spacing: normal; }
input, select, button { border: 1px solid #524661; background: #241e36; padding: 0 12px; height: 38px; border-radius: 5px; }
select { max-width: 212px; }
input { width: 145px; text-transform: uppercase; letter-spacing: 2px; font-family: monospace; user-select: text; }
button { cursor: pointer; font-weight: bold; }
button:hover { filter: brightness(1.15); }
button:disabled { opacity: .45; cursor: default; }
.primary, .cyan { background: #ff9969; color: #201428; border: 0; box-shadow: 0 3px #a33b50; }
.cyan { background: #71e6ff; box-shadow: 0 3px #326d9c; }
.code { font-size: 24px; letter-spacing: 3px; color: #ffb982; user-select: all; }
p { color: #b8acc9; font-size: 12px; }
.error { color: #ff9c90; }
footer { margin-top: 18px; padding-top: 14px; border-top: 1px solid #3c324e; justify-content: space-between; color: #cdc4df; font-size: 12px; }
footer span { gap: 5px; }
kbd { background: #322944; color: white; padding: 2px 7px; border: 1px solid #65577d; border-bottom-width: 3px; border-radius: 4px; }
.stats { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; margin-top: 16px; color: #bfb5d2; font-size: 12px; }
.stats > div { grid-column: 1 / -1; }
.stats > div span { float: right; }
.stats b { color: var(--tint); font-size: 14px; }
.stats button { height: auto; text-align: left; padding: 9px 12px; font-weight: 400; color: #cfc5e0; background: #1b152b; }
.stats button[aria-pressed=true] { border-color: var(--tint); background: linear-gradient(115deg, color-mix(in srgb, var(--tint) 14%, #1b152b), #1b152b); }
.stats button span { display: flex; align-items: baseline; gap: 6px; font-size: 12px; }
.stats button span:first-child { color: #fff; font-size: 14px; font-weight: bold; }
.stats button b { font: bold 24px/1.4 Consolas, monospace; }
.stats button[aria-pressed=true] kbd { background: var(--tint); border-color: var(--tint); color: #1b152b; }
@container (max-width: 600px) {
  .stats { grid-template-columns: 1fr; }
  .stats button { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; padding: 4px 8px; }
  .stats button span:first-child { flex: 1; min-width: 135px; }
  .stats button b { font-size: 18px; }
}
.maps { margin-top: 20px; }
.maps button { height: 31px; font-size: 12px; }
.maps [aria-pressed=true] { color: #ffe5b6; border-color: #ff9969; background: #4f2934; opacity: 1; }
.practice { margin-left: auto; color: #aaf7ff; border-color: #5cbaba; }
.stage { overflow: hidden; }
.full i { background: linear-gradient(100deg,#ff5079,#ffe887,#fff,#ff7c46); box-shadow: 0 0 12px #ffa547; }
.combo { margin-top: 2.5cqw; font: italic 1000 4.2cqw Impact, sans-serif; animation: pop .17s ease-out; }
.combo small { display: block; font-size: 1.55cqw; color: white; }
.cut, .versus { position: absolute; inset: 0; display: flex; align-items: center; overflow: hidden; background: #110822f7; }
.cut { inset: 15% 0; background: linear-gradient(120deg,#140c2b 30%,var(--tint) 190%); border-block: .5cqw solid var(--tint); transform: skewY(-5deg); animation: rush .21s ease-out; }
.cut .portrait { width: 55%; aspect-ratio: 1; mask-image: linear-gradient(100deg,black 74%,transparent 98%); animation: surge .7s ease-out both; }
.cut strong, .versus b, .ko { font-style: italic; font-weight: 1000; text-shadow: .4cqw .5cqw #280b2d, 0 0 2cqw currentColor; }
.cut strong { position: absolute; right: 6%; font-size: 8cqw; color: var(--tint); }
.versus .portrait { width: 50%; aspect-ratio: 1; animation: rush .3s ease-out; }
.versus .portrait:nth-child(2) { scale: -1 1; }
.versus b { position: absolute; left: 50%; translate: -50%; font-size: 12cqw; color: #ffdf84; animation: pop .45s; }
.versus strong { position: absolute; inset: auto 0 0; background: linear-gradient(transparent,#0f091d); padding: 5% 0 3%; text-align: center; font-size: 2.4cqw; letter-spacing: .3em; }
.ko { font-size: 12cqw; top: 26%; color: #ffdc85; animation: pop .24s ease-out; white-space: nowrap; }
@keyframes rush { from { transform: translateX(-100%); } }
@keyframes surge { to { transform: scale(1.18) translateX(3%); } }
@keyframes pop { from { scale: 1.8; opacity: .15; } }
.duel:fullscreen { overflow: auto; padding: 12px; display: grid; align-items: center; }
.duel:fullscreen .machine { width: min(100%, calc(200vh - 350px)); }
.duel:fullscreen .machine:has(.selection) { max-width: 1150px; }
.duel:fullscreen .machine:not(:has(.selection)) .guide,
.duel:fullscreen .machine:not(:has(.selection)) footer { display: none; }
</style>

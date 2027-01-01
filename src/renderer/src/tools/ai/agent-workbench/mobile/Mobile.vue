<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import type { MobileDetail, MobileSend, MobileState } from '../../../../../../shared/agentMobile'
import { labels } from '../labels'

const state = ref<MobileState>()
const detail = ref<MobileDetail>()
const online = ref(false)
const notice = ref('正在连接电脑…')
const error = ref('')
const space = ref('')
const project = ref(-1)
const selected = ref('')
const team = ref('')
const role = ref(0)
const engine = ref('')
const task = ref(false)
const drafts = ref<Record<string,string>>({})
const draftKey = computed(() => selected.value || space.value + (task.value ? ':task' : ':chat'))
const message = computed({
  get: () => drafts.value[draftKey.value] ?? '',
  set: value => { drafts.value[draftKey.value] = value }
})
const sending = ref(false)
const drawer = ref<HTMLDialogElement>()
const thread = ref<HTMLElement>()
const historyList = computed(() => state.value?.jobs.filter(j => j.space === space.value) ?? [])
const job = computed(() => historyList.value.find(j => j.id === selected.value))
const currentSpace = computed(() => state.value?.spaces.find(s => s.id === space.value))
const projects = computed(() => currentSpace.value?.projects ?? [])
const roster = computed(() => state.value?.teams.find(t => t.id === team.value))
const running = computed(() => job.value && ['planning','executing','reviewing','chatting'].includes(job.value.phase))
const locked = computed(() => job.value && ['done','cancelled','queued'].includes(job.value.phase))
const roles = computed(() => detail.value?.roles ?? roster.value?.roles ?? [])
const title = computed(() => currentSpace.value?.name)
let socket: WebSocket
let retry: number | undefined
let pair = location.hash.slice(1)
if (pair) history.replaceState(null, '', location.pathname)
let token = localStorage.getItem('device')
let pinned = true

function bottom() {
  if (pinned) void nextTick(() => {
    if (thread.value) thread.value.scrollTop = thread.value.scrollHeight
  })
}
function select(id = '') {
  if (sending.value) return
  drawer.value?.close()
  selected.value = id
  role.value = job.value?.chatRole ?? 0
  detail.value = undefined
  error.value = ''
  pinned = true
  if (online.value) socket.send(JSON.stringify({ type: 'watch', job: id }))
  bottom()
}
function syncDefaultProject() {
  const list = state.value?.spaces.find(s => s.id === space.value)?.projects ?? []
  project.value = list.length ? 0 : -1
}
function onSpaceChange() {
  syncDefaultProject()
  select()
}
function connect() {
  if (!pair && !token) {
    notice.value = '请打开电脑端「手机访问」，扫描新的二维码。'
    return
  }
  const wsProto = location.protocol === 'https:' ? 'wss://' : 'ws://'
  const ws = socket = new WebSocket(wsProto + location.host + '/ws')
  ws.onopen = () => ws.send(JSON.stringify({
    type: pair ? 'pair' : 'auth',
    key: pair || token,
    name: '手机浏览器',
    platform: 'web'
  }))
  ws.onmessage = event => {
    const msg = JSON.parse(event.data)
    if (msg.type === 'pending') {
      pair = ''
      token = null
      localStorage.removeItem('device')
      notice.value = '设备码 ' + msg.id + '，请在电脑上核对并允许访问。'
    } else if (msg.type === 'state') {
      const reconnect = !online.value
      online.value = true
      if (msg.token) {
        pair = ''
        token = msg.token
        localStorage.setItem('device', msg.token)
      }
      state.value = msg.state
      if (!msg.state.spaces.some((s: { id: string }) => s.id === space.value)) {
        space.value = msg.state.spaces[0]?.id ?? ''
        syncDefaultProject()
      } else if (project.value >= (msg.state.spaces.find((s: { id: string }) => s.id === space.value)?.projects?.length ?? 0)) {
        syncDefaultProject()
      }
      if (!roster.value) team.value = msg.state.teams[0]?.id ?? ''
      detail.value = msg.detail?.id === selected.value ? msg.detail : undefined
      if (selected.value && !job.value) select()
      else if (reconnect && selected.value) ws.send(JSON.stringify({ type: 'watch', job: selected.value }))
      bottom()
    } else if (msg.type === 'output' && detail.value?.id === msg.id && detail.value) {
      detail.value.output = msg.output
      bottom()
    } else if (msg.type === 'sent') {
      sending.value = false
      message.value = ''
      if (msg.id !== selected.value) select(msg.id)
      bottom()
    } else if (msg.type === 'error') {
      sending.value = false
      error.value = msg.text
    }
  }
  ws.onclose = event => {
    online.value = false
    if (sending.value) error.value = '连接中断，请查看记录后再决定是否重发。'
    sending.value = false
    if (event.code === 4003 || (event.code === 4001 && !online.value) || (!token && !pair)) {
      localStorage.removeItem('device')
      token = null
      state.value = detail.value = undefined
      drawer.value?.close()
      notice.value = '授权已失效，请重新扫码配对。'
      return
    }
    notice.value = '连接中断，正在重连…'
    retry = window.setTimeout(connect, 2500)
  }
}
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && socket?.readyState === WebSocket.CLOSED && token) {
    window.clearTimeout(retry)
    connect()
  }
})
watch(team, () => { if (!selected.value) role.value = 0 })
function submit() {
  if (!online.value || sending.value || !message.value.trim() || socket.readyState !== WebSocket.OPEN) return
  const request: MobileSend = {
    type: 'send',
    job: selected.value,
    space: space.value,
    team: team.value,
    role: role.value,
    engine: engine.value,
    task: task.value,
    text: message.value.trim(),
    directProject: project.value >= 0 ? project.value : undefined,
    mode: task.value && project.value >= 0 ? 'auto' : 'review'
  }
  pinned = true
  sending.value = true
  error.value = ''
  socket.send(JSON.stringify(request))
}
connect()
</script>

<template>
  <section v-if="!state" class="splash">
    <b class="mark">M</b><h1>Agent 工作台</h1><p role="status">{{ notice }}</p>
  </section>
  <template v-else>
    <header>
      <button aria-label="历史会话" @click="drawer?.showModal()">☰</button>
      <div><strong>{{ title || '未选择空间' }}</strong><small>{{ online ? (job ? labels[job.phase] : '已连接') : '正在重连…' }}</small></div>
      <button aria-label="新建会话" :disabled="sending" @click="select()">＋</button>
    </header>
    <dialog ref="drawer" aria-label="工作空间和历史会话">
      <header><strong>工作空间</strong><button aria-label="关闭" @click="drawer?.close()">×</button></header>
      <select aria-label="工作空间" v-model="space" :disabled="sending" @change="onSpaceChange">
        <option v-for="s in state.spaces" :key="s.id" :value="s.id">{{ s.name }}</option>
      </select>
      <button class="new" :disabled="sending" @click="select()">＋ 新建会话</button>
      <small>历史会话 · {{ historyList.length }}</small>
      <button v-for="j in historyList" :key="j.id" class="history" :aria-pressed="j.id === selected"
        :disabled="sending" @click="select(j.id)">
        <strong>{{ j.goal }}</strong>
        <small>{{ j.chatRole == null ? '任务' : '对话' }} · {{ labels[j.phase] }} · {{ new Date(j.created).toLocaleDateString() }}</small>
      </button>
    </dialog>
    <main ref="thread" @scroll="pinned = !thread || thread.scrollHeight - thread.clientHeight - thread.scrollTop < 80">
      <section v-if="!selected" class="setup">
        <b class="mark">M</b><h1>今天想做什么？</h1>
        <nav>
          <button :aria-pressed="!task" @click="task = false" :disabled="sending">快速对话</button>
          <button :aria-pressed="task" @click="task = true" :disabled="sending">新建任务</button>
        </nav>
        <p v-if="!state.teams.length">请先在电脑上创建团队。</p>
        <label>工作空间<select v-model="space" :disabled="sending" @change="onSpaceChange">
          <option v-for="s in state.spaces" :key="s.id" :value="s.id">{{ s.name }}</option>
        </select></label>
        <label v-if="projects.length">项目目录<select v-model.number="project" :disabled="sending">
          <option v-for="(p, i) in projects" :key="p" :value="i">直连 · {{ p }}</option>
          <option :value="-1">仅纯对话（只读）</option>
        </select></label>
        <label>团队<select v-model="team" :disabled="sending">
          <option v-for="t in state.teams" :key="t.id" :value="t.id">{{ t.name }}</option>
        </select></label>
        <template v-if="!task">
          <label>角色<select v-model="role" :disabled="sending">
            <option v-for="(r,i) in roles" :key="i" :value="i">{{ r }}</option>
          </select></label>
          <label>Agent<select v-model="engine" :disabled="sending">
            <option value="">跟随角色配置</option>
            <option v-for="e in state.engines" :key="e.id" :value="e.id" :disabled="project >= 0 && e.cli === false">{{ e.name }}{{ project >= 0 && e.cli === false ? '（仅纯对话）' : '' }}</option>
          </select></label>
        </template>
        <small v-else>{{ project >= 0 ? '将在所选项目目录全自动执行（可修改代码与部署）。' : '按团队配置发起只读任务，审批请回电脑操作。' }}</small>
      </section>
      <template v-else-if="detail && job">
        <small v-if="detail.projectPath">项目直连 · {{ detail.projectPath }}</small>
        <p class="me" v-if="job.chatRole == null">{{ detail.goal }}</p>
        <details v-if="detail.plan"><summary>任务计划</summary><p>{{ detail.plan }}</p></details>
        <p v-for="(m,i) in detail.messages" :key="i">{{ m }}</p>
        <article v-for="(t,i) in detail.turns" :key="i">
          <p v-if="t.question" class="me">{{ t.question }}</p>
          <small v-else>{{ t.request }}</small>
          <small>{{ detail.roles[t.role] }} · {{ t.name }}</small>
          <p v-if="t.answer || t.error">{{ t.answer || t.error }}</p>
        </article>
        <p v-if="running" aria-live="off">{{ detail.output || '正在处理…' }}</p>
        <p v-if="detail.review">{{ detail.review }}</p>
        <p v-if="detail.error" role="alert">{{ detail.error }}</p>
        <p class="me" v-for="(m,i) in detail.pendingChats" :key="i">排队 {{ i + 1 }} · {{ m.text }}</p>
      </template>
    </main>
    <footer>
      <small v-if="error" role="alert">{{ error }}</small>
      <small v-if="locked">{{ job?.phase === 'queued' ? '任务等待启动' : '会话已结束' }}</small>
      <form v-else @submit.prevent="submit">
        <label v-if="job && job.chatRole == null">单独提问，不推进任务
          <select v-model="role" aria-label="提问角色" :disabled="sending">
            <option v-for="(r,i) in roles" :key="i" :value="i">{{ r }}</option>
          </select>
        </label>
        <div class="compose">
          <textarea v-model="message" rows="2" maxlength="8000" :readonly="sending" aria-label="消息"
            :placeholder="running ? '回复结束后自动发送…' : task && !job ? '描述任务目标…' : '输入消息…'"></textarea>
          <button :disabled="!online || !space || sending || !message.trim() || (selected ? !detail : !roles.length)">
            {{ running ? '排队' : '发送' }}
          </button>
        </div>
      </form>
    </footer>
  </template>
</template>
<style src="./mobile.css"></style>

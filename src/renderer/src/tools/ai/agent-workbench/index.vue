<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import type { AgentState, Workspace, Mission, AgentRole, Decision } from '@shared/agent'
import { useAiStore } from '@/stores/aiStore'
import { useAi } from '@/utils/useAi'
import JobDetail from './JobDetail.vue'
import { labels } from './labels'

const api = window.api?.agents
const ai = useAiStore()
const { openConfig } = useAi()
const state = ref<AgentState>({ spaces: [], jobs: [], available: [] })
const error = ref('')
const busy = ref(false)
const ready = ref(false)
const page = ref<'setup' | 'publish' | 'job'>('setup')
const selected = ref('')
const space = ref(fresh())
const files = ref<string[]>([])
const goal = ref('')
const mode = ref<Mission['mode']>('review')
const write = ref(true)
const auto = ref(false)
const job = computed(() => state.value.jobs.find(j => j.id === selected.value))
const history = computed(() => state.value.jobs.filter(j => j.space.id === space.value.id))
const engines = computed(() => [
  ...['claude', 'codex'].map(id => ({
    id, name: (id === 'claude' ? 'Claude Code' : 'Codex') + (state.value.available.includes(id) ? ' · CLI' : ' · 未检测到')
  })),
  ...ai.enabledProfiles.map(p => ({ id: 'api:' + p.id, name: p.name + ' · ' + p.model }))
])
const invalid = computed(() => space.value.roles.some(r =>
  !state.value.available.includes(r.engine) && !ai.enabledProfiles.some(p => r.engine === 'api:' + p.id)))

function fresh(): Workspace {
  return {
    id: crypto.randomUUID(), name: '', projects: [], rules: '', memory: '',
    roles: [
      { name: '技术负责人', engine: 'claude', prompt: '规划任务、分配角色并审核交付质量', skill: '' },
      { name: '开发工程师', engine: 'codex', prompt: '实现最小变更，说明验证方法', skill: '' }
    ]
  }
}
function clone<T>(input: T): T { return JSON.parse(JSON.stringify(input)) }
function switchSpace(item?: Workspace) {
  space.value = item ? clone(item) : fresh()
  files.value = space.value.projects.map(() => '')
  goal.value = error.value = ''
  auto.value = false
  page.value = item ? 'publish' : 'setup'
}
async function perform(fn: () => Promise<void>) {
  if (busy.value) return
  busy.value = true
  error.value = ''
  try { await fn() } catch (e) { error.value = String(e) }
  finally { busy.value = false }
}
function project() {
  perform(async () => {
    const [path] = await api!.pick('project')
    if (path && !space.value.projects.includes(path)) {
      space.value.projects.push(path)
      files.value.push('')
      space.value.name ||= path.split(/[\\/]/).pop() || ''
    }
  })
}
function addFiles(i: number) {
  perform(async () => {
    const paths = await api!.pick('files', space.value.projects[i])
    files.value[i] = [...new Set([...files.value[i].split('\n'), ...paths].filter(Boolean))].join('\n')
  })
}
function skill(role: AgentRole) {
  perform(async () => {
    const [text] = await api!.pick('skill')
    if (text) role.skill = text
  })
}
function save() {
  perform(async () => {
    await api!.save(clone(space.value))
    page.value = 'publish'
  })
}
function show(id: string) {
  selected.value = id
  page.value = 'job'
  error.value = ''
}
function publish() {
  perform(async () => {
    if (invalid.value) throw Error('团队中有不可用的 Agent，请在工作空间设置中更换')
    show(await api!.start(clone({
      goal: goal.value, space: space.value, mode: mode.value, files: files.value.map(f => f.split('\n')),
      write: write.value, autoApply: mode.value === 'auto' && write.value && auto.value
    })))
    goal.value = ''
    auto.value = false
  })
}
function decide(input: Decision) {
  perform(async () => {
    await api!.decide(clone(input))
    if (input.action === 'remove') switchSpace(state.value.spaces.find(s => s.id === space.value.id))
  })
}
let unsubscribe: (() => void) | undefined
onMounted(() => perform(async () => {
  if (!api) throw Error('工作台需要桌面端支持，请重新启动应用')
  unsubscribe = api.onChange(next => state.value = next)
  state.value = await api.load()
  switchSpace(state.value.spaces[0])
  await ai.init()
  ready.value = true
}))
onUnmounted(() => unsubscribe?.())
</script>

<template>
  <div class="agent-desk">
    <p v-if="!ready" role="status" class="warn">{{ error || '正在加载工作空间…' }}</p>
    <div v-else class="desk-grid">
      <aside>
        <h1>Agent 工作台</h1>
        <label>工作空间
          <select :value="space.id" @change="switchSpace(state.spaces.find(s => s.id === ($event.target as HTMLSelectElement).value))">
            <option v-if="!state.spaces.some(s => s.id === space.id)" :value="space.id">新工作空间</option>
            <option v-for="s in state.spaces" :key="s.id" :value="s.id">{{ s.name }}</option>
          </select>
        </label>
        <div class="row">
          <button @click="switchSpace()">＋ 新建</button>
          <button :aria-pressed="page === 'setup'" @click="page = 'setup'">团队设置</button>
        </div>
        <button class="primary" :disabled="!state.spaces.some(s => s.id === space.id)" @click="switchSpace(state.spaces.find(s => s.id === space.id))">＋ 发布任务</button>
        <h2>历史任务 · {{ history.length }}</h2>
        <p v-if="!history.length">暂无任务</p>
        <button v-for="item in history" :key="item.id" class="history" :aria-pressed="page === 'job' && selected === item.id" @click="show(item.id)">
          <strong>{{ item.goal }}</strong>
          <small>{{ labels[item.phase] }} · {{ new Date(item.created).toLocaleDateString() }}</small>
        </button>
      </aside>
      <section class="desk-body" :key="page + selected">
        <p v-if="error" class="warn" role="alert">{{ error }}</p>
        <form v-if="page === 'setup'" aria-label="工作空间设置" @submit.prevent="save">
          <header><h2>工作空间与团队</h2><button type="button" @click="openConfig">AI 模型配置</button></header>
          <label>工作空间名称<input v-model.trim="space.name" name="space" required maxlength="60" placeholder="例如，商城开发组"></label>
          <fieldset>
            <legend>项目目录</legend>
            <div v-for="(path, i) in space.projects" :key="path" class="row">
              <code>{{ path }}</code>
              <button type="button" @click="space.projects.splice(i, 1); files.splice(i, 1)">移除</button>
            </div>
            <button type="button" @click="project">＋ 添加本地项目</button>
            <p>可添加多个项目。需要隔离时，请选择已创建的 Git Worktree 目录。</p>
          </fieldset>
          <div class="columns">
            <label>项目规则<textarea v-model="space.rules" rows="3" placeholder="自动附带各项目根目录的 AGENTS.md"></textarea></label>
            <label>长期记忆<textarea v-model="space.memory" rows="3" placeholder="填写需要在后续任务中保留的约定"></textarea></label>
          </div>
          <header><h2>团队成员</h2><button type="button" @click="space.roles.push({ name: '', prompt: '', skill: '', engine: 'codex' })">＋ 添加角色</button></header>
          <fieldset v-for="(role, i) in space.roles" :key="i">
            <legend>{{ i === 0 ? '主 Agent' : '执行 Agent ' + i }}</legend>
            <div class="columns">
              <label>角色名称<input v-model.trim="role.name" required></label>
              <label>运行方式<select v-model="role.engine" required>
                <option v-for="e in engines" :key="e.id" :value="e.id">{{ e.name }}</option>
              </select></label>
            </div>
            <label>职责与提示词<textarea v-model="role.prompt" rows="2"></textarea></label>
            <label v-if="i" class="check"><input v-model="role.readOnly" type="checkbox">只读角色，仅允许提交分析和交接消息</label>
            <div class="row">
              <button type="button" @click="skill(role)">导入 SKILL.md</button>
              <button type="button" @click="space.roles.push({ ...role, name: role.name + ' 副本' })">复制为执行角色</button>
              <button v-if="i && space.roles.length > 2" type="button" @click="space.roles.splice(i, 1)">移除角色</button>
            </div>
            <label v-if="role.skill">技能内容<textarea v-model="role.skill" rows="4"></textarea></label>
          </fieldset>
          <p v-if="invalid">未检测到部分引擎。可改选全局 AI 模型，或安装对应 CLI 并重启应用。</p>
          <button class="primary" :disabled="busy">保存并前往发布</button>
        </form>
        <form v-else-if="page === 'publish'" aria-label="发布任务" @submit.prevent="publish">
          <header><h2>发布任务</h2><button type="button" @click="page = 'setup'">编辑团队</button></header>
          <div class="row"><span v-for="(r,i) in space.roles" :key="i" class="badge">{{ i ? '执行' : '主控' }} · {{ r.name }} / {{ engines.find(e => e.id === r.engine)?.name || '不可用' }}</span></div>
          <label>任务目标<textarea v-model.trim="goal" required rows="5" placeholder="描述需求、限制条件和验收标准"></textarea></label>
          <fieldset v-for="(path,i) in space.projects" :key="path">
            <legend>项目 {{ i + 1 }}</legend>
            <code>{{ path }}</code>
            <label>授权文件（每行一个相对路径，可填写待新建文件）
              <textarea v-model="files[i]" rows="3" placeholder="不填则仅附带项目根目录 AGENTS.md"></textarea>
            </label>
            <button type="button" @click="addFiles(i)">选择已有文件</button>
          </fieldset>
          <label>执行模式
            <select v-model="mode">
              <option value="manual">手动 · 审批方案、逐步确认、最终验收</option>
              <option value="review">半自动 · 审批方案和最终验收</option>
              <option value="auto">全自动 · 自动规划、执行和复核</option>
            </select>
          </label>
          <label class="check"><input v-model="write" type="checkbox">允许生成文件变更，验收后写入</label>
          <label v-if="write && mode === 'auto'" class="check"><input v-model="auto" type="checkbox">复核通过后自动写入授权文件，跳过人工验收</label>
          <p>任务、规则、记忆、角色和授权文件内容将发送给所选模型，并在本机保留任务记录。请排除密钥和敏感信息。子任务串行执行，不运行项目命令。每次调用限时 5 分钟，自动返工最多两轮。</p>
          <button class="primary" :disabled="busy">发布并生成方案</button>
        </form>
        <JobDetail v-else-if="job" :job="job" :busy="busy" @decide="decide" />
      </section>
    </div>
  </div>
</template>

<style src="./desk.css"></style>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import type { AgentState, Workspace, Mission, AgentRole, Decision } from '@shared/agent'
import { useAiStore } from '@/stores/aiStore'
import { useAi } from '@/utils/useAi'
import GitOverview from './GitOverview.vue'
import UsagePanel from './UsagePanel.vue'
import { since, sum } from './usage'
import JobDetail from './JobDetail.vue'
import EngineManager from './EngineManager.vue'
import WorkbenchGuide from './WorkbenchGuide.vue'
import { templates } from '@shared/agentEngines'
import type { EngineOption } from '@shared/agent'
import { labels } from './labels'

const api = window.api?.agents
const ai = useAiStore()
const { openConfig } = useAi()
const state = ref<AgentState>({ spaces: [], jobs: [], available: [], engines: [] })
const error = ref('')
const busy = ref(false)
const ready = ref(false)
const nav = { publish: '任务中心', engines: 'Agent 管理', team: '团队管理', setup: '工作空间', monitor: '执行监控', usage: '用量统计', guide: '使用说明' }
const page = ref<keyof typeof nav | 'job'>('setup')
const today = ref(since(1))
const clock = setInterval(() => { today.value = since(1) }, 30000)
onUnmounted(() => clearInterval(clock))
const jobUsage = computed(() => (state.value.calls ?? []).filter(c => c.jobId === selected.value))
const direct = ref(-1)
const gitProject = ref(0)
const newBranch = ref(false)
const branchName = ref('')
const autoCommit = ref(false)
const commitMessage = ref('')
const commitPaths = ref('')
function clearGitOptions() {
  newBranch.value = autoCommit.value = false
  branchName.value = commitMessage.value = commitPaths.value = ''
  gitProject.value = 0
}

const consent = ref(false)
const filter = ref('')
const draftSpace = computed(() => !state.value.spaces.some(s => s.id === space.value.id))
const changed = computed(() => JSON.stringify(state.value.spaces.find(s => s.id === space.value.id)) !== JSON.stringify(space.value))
const groups = [
  { name: '待处理', phases: ['approval','question','checkpoint','acceptance','failed','paused'] },
  { name: '运行中', phases: ['planning','executing','reviewing'] },
  { name: '已结束', phases: ['done','cancelled'] }
]
const selected = ref('')
const space = ref(fresh())
watch(() => JSON.stringify([space.value.projects, space.value.roles, state.value.engines]), () => {
  consent.value = false
  auto.value = false
})
const files = ref<string[]>([])
const goal = ref('')
const mode = ref<Mission['mode']>('review')
const write = ref(true)
watch([direct, write, () => JSON.stringify(space.value.projects)], clearGitOptions)
watch(newBranch, enabled => {
  if (enabled && !branchName.value) branchName.value = 'agent/' + crypto.randomUUID().slice(0, 8)
})
const auto = ref(false)
const job = computed(() => state.value.jobs.find(j => j.id === selected.value))
const history = computed(() => state.value.jobs.filter(j => j.space.id === space.value.id))
const engines = computed<EngineOption[]>(() => [
  ...[...state.value.engines, ...templates].map(e => {
    const cli = e.kind === 'cli'
    const available = cli ? state.value.available.includes(e.id) : ai.enabledProfiles.some(p => p.id === e.profile)
    return { id: e.id, cli, available, name: e.name + ' · ' + e.kind.toUpperCase() + (available ? '' : '（不可用）') }
  }),
  ...ai.enabledProfiles.map(p => ({ id: 'api:' + p.id, name: p.name + ' · ' + p.model, available: true, cli: false }))
])
const invalid = computed(() => space.value.roles.some(r => !engines.value.some(e => e.id === r.engine && e.available)))
const canDirect = computed(() => {
  const workers = space.value.roles.slice(1).filter(r => !r.readOnly)
  return workers.length && workers.every(r => engines.value.some(e => e.id === r.engine && e.cli))
})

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
  auto.value = consent.value = false
  direct.value = -1
  clearGitOptions()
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
function save(target: keyof typeof nav) {
  perform(async () => {
    await api!.save(clone(space.value))
    page.value = target
  })
}
function show(id: string) {
  selected.value = id
  page.value = 'job'
  error.value = ''
}
function publish() {
  perform(async () => {
    if (changed.value) throw Error('请先保存工作空间和团队设置')
    if (direct.value >= 0 && (!canDirect.value || !consent.value)) throw Error('请选择可写的 CLI 并确认项目权限')
    if (invalid.value) throw Error('团队中有不可用的 Agent，请在工作空间设置中更换')
    if (newBranch.value && !branchName.value.trim()) throw Error('请输入新分支名')
    if (autoCommit.value && !commitMessage.value.trim()) throw Error('请输入自动提交信息')
    show(await api!.start(clone({
      goal: goal.value, space: space.value, mode: mode.value, files: files.value.map(f => direct.value < 0 ? f.split('\n') : []),
      gitTask: newBranch.value || autoCommit.value ? {
        project: direct.value >= 0 ? direct.value : gitProject.value,
        branch: newBranch.value ? branchName.value.trim() : undefined,
        message: autoCommit.value ? commitMessage.value.trim() : undefined,
        paths: autoCommit.value && direct.value >= 0 ? commitPaths.value.split('\n').map(p => p.trim().replaceAll('\\', '/')).filter(Boolean) : undefined
      } : undefined,
      directProject: direct.value < 0 ? undefined : direct.value,
      write: direct.value >= 0 || write.value, autoApply: direct.value < 0 && mode.value === 'auto' && write.value && auto.value
    })))
    goal.value = ''
    clearGitOptions()
    auto.value = consent.value = false
  })
}
function decide(input: Decision) {
  perform(async () => {
    await api!.decide(clone(input))
    if (input.action === 'remove') switchSpace(state.value.spaces.find(s => s.id === space.value.id))
  })
}
let offOutput: (() => void) | undefined
let unsubscribe: (() => void) | undefined
onMounted(() => perform(async () => {
  if (!api) throw Error('工作台需要桌面端支持，请重新启动应用')
  unsubscribe = api.onChange(next => state.value = next)
  offOutput = api.onOutput(chunk => {
    const target = state.value.jobs.find(j => j.id === chunk.id)
    if (target) target.output = chunk.output
  })
  state.value = await api.load()
  switchSpace(state.value.spaces[0])
  await ai.init()
  ready.value = true
}))
onUnmounted(() => { unsubscribe?.(); offOutput?.() })
</script>

<template>
  <div class="agent-desk">
    <p v-if="!ready" role="status" class="warn">{{ error || '正在加载工作空间…' }}</p>
    <div v-else class="desk-grid">
      <aside>
        <h1>Agent 工作台</h1>
        <label>工作空间
          <select :value="space.id" @change="switchSpace(state.spaces.find(s => s.id === ($event.target as HTMLSelectElement).value))">
            <option v-if="draftSpace" :value="space.id">新工作空间</option>
            <option v-for="s in state.spaces" :key="s.id" :value="s.id">{{ s.name }}</option>
          </select>
        </label>
        <nav aria-label="工作台导航">
          <button v-for="(label,key) in nav" :key="key" :aria-current="page === key ? 'page' : undefined"
            @click="page = key; error = ''">{{ label }}<span v-if="key === 'monitor'">{{ history.length }}</span></button>
        </nav>
        <button @click="switchSpace()">＋ 新建工作空间</button>
        <h2>最近任务</h2>
        <p v-if="!history.length">暂无任务</p>
        <button v-for="item in history.slice(0,6)" :key="item.id" class="history" :aria-pressed="page === 'job' && selected === item.id" @click="show(item.id)">
          <strong>{{ item.goal }}</strong>
          <small>{{ labels[item.phase] }} · {{ new Date(item.created).toLocaleDateString() }}</small>
        </button>
      </aside>
      <section class="desk-body" :key="page + selected">
        <p v-if="error" class="warn" role="alert">{{ error }}</p>
        <WorkbenchGuide v-if="page === 'guide'" />
        <UsagePanel v-else-if="page === 'usage'" :state="state" :space-id="draftSpace ? '' : space.id" :today="today" :engines="engines" />
        <EngineManager v-else-if="page === 'engines'" :state="state" />
        <form v-else-if="page === 'setup'" aria-label="工作空间设置" @submit.prevent="save('team')">
          <header><h2>工作空间</h2><span class="badge">{{ space.projects.length }} 个项目</span></header>
          <label>工作空间名称<input v-model.trim="space.name" name="space" required maxlength="60" placeholder="例如，商城开发组"></label>
          <fieldset>
            <legend>项目目录</legend>
            <div v-for="(path, i) in space.projects" :key="path" class="row">
              <code>{{ path }}</code>
              <button type="button" @click="space.projects.splice(i, 1); files.splice(i, 1); direct = -1">移除</button>
            </div>
            <button type="button" @click="project">＋ 添加本地项目</button>
            <p>可添加多个项目。需要隔离时，请选择已创建的 Git Worktree 目录。</p>
          </fieldset>
          <div class="columns">
            <label>项目规则<textarea v-model="space.rules" rows="3" placeholder="自动附带各项目根目录的 AGENTS.md"></textarea></label>
            <label>长期记忆<textarea v-model="space.memory" rows="3" placeholder="填写需要在后续任务中保留的约定"></textarea></label>
          </div>

          <button class="primary" :disabled="busy">保存并设置团队</button>
        </form>
        <form v-else-if="page === 'team'" aria-label="团队管理" @submit.prevent="save('publish')">
          <header><h2>团队管理</h2><button type="button" @click="page = 'engines'">管理运行方式</button></header>
          <p>主 Agent 负责规划与复核。执行角色可复用同一配置，也可分别绑定本地程序或远程模型。</p>
          <header><h2>团队成员</h2><button type="button" @click="space.roles.push({ name: '', prompt: '', skill: '', engine: 'codex' })">＋ 添加角色</button></header>
          <fieldset v-for="(role, i) in space.roles" :key="i">
            <legend>{{ i === 0 ? '主 Agent' : '执行 Agent ' + i }}</legend>
            <div class="columns">
              <label>角色名称<input v-model.trim="role.name" required></label>
              <label>运行方式<select v-model="role.engine" required>
                <option v-for="e in engines" :key="e.id" :value="e.id" :disabled="!e.available">{{ e.name }}</option>
              </select></label>
            </div>
            <label>职责与提示词<textarea v-model="role.prompt" rows="2"></textarea></label>
            <label v-if="i" class="check"><input v-model="role.readOnly" type="checkbox">只读角色，仅允许提交分析和交接消息</label>
            <details>
              <summary>高级设置 · 技能文档{{ role.skill ? '（已配置）' : '（可选）' }}</summary>
              <section>
                <p>用技能文档补充这个角色的工作步骤和规范。执行任务时，文档正文会随提示词一起发送给模型。</p>
                <div class="row">
                  <button type="button" @click="skill(role)">导入技能文档</button>
                  <small>请选择不超过 32 KB 的 SKILL.md。再次导入会替换当前内容。</small>
                </div>
                <label v-if="role.skill">技能内容<textarea v-model="role.skill" rows="4"></textarea></label>
              </section>
            </details>
            <div class="row">
              <button type="button" @click="space.roles.push({ ...role, name: role.name + ' 副本' })">复制为执行角色</button>
              <button v-if="i && space.roles.length > 2" type="button" @click="space.roles.splice(i, 1)">移除角色</button>
            </div>
          </fieldset>
          <p v-if="invalid">未检测到部分引擎。可改选全局 AI 模型，或安装对应 CLI 并重启应用。</p>

          <div class="row">
            <button v-if="!space.projects.length || !space.name" type="button" @click="page = 'setup'">先设置工作空间</button>
            <button v-else class="primary" :disabled="busy">保存并前往发布</button>
            <button type="button" @click="openConfig">AI 模型配置</button>
          </div>
        </form>
        <article v-else-if="page === 'monitor'">
          <header><h2>执行监控</h2><button class="primary" @click="page = 'publish'">＋ 发布任务</button></header>
          <label>搜索任务<input v-model="filter" type="search" placeholder="输入任务关键词"></label>
          <div class="columns">
            <section v-for="group in groups" :key="group.name" class="lane">
              <h3>{{ group.name }}</h3>
              <button v-for="j in history.filter(t => group.phases.includes(t.phase) && t.goal.includes(filter))" :key="j.id" class="history" @click="show(j.id)">
                <strong>{{ j.goal }}</strong>
                <small>{{ labels[j.phase] }} · {{ j.steps.filter(s => s.result).length }}/{{ j.steps.length }} 步</small>
              </button>
            </section>
          </div>
          <p v-if="!history.length">当前工作空间还没有任务。</p>
        </article>
        <form v-else-if="page === 'publish'" aria-label="发布任务" @submit.prevent="publish">
          <header><h2>任务中心</h2><button type="button" @click="page = 'team'">编辑团队</button></header>
          <UsagePanel v-if="!draftSpace" overview :state="state" :space-id="space.id" :today="today" :engines="engines" />
          <GitOverview v-if="!changed" :space-id="space.id" />
          <div v-if="changed" class="notice">请先保存工作空间和团队设置。 <button type="button" @click="page = draftSpace ? 'setup' : 'team'">前往设置</button></div>
          <div class="row"><span v-for="(r,i) in space.roles" :key="i" class="badge">{{ i ? '执行' : '主控' }} · {{ r.name }} / {{ engines.find(e => e.id === r.engine)?.name || '不可用' }}</span></div>
          <p v-if="invalid" class="warn">有运行方式不可用，请在团队管理中更换。</p>
          <label>任务目标<textarea v-model.trim="goal" required rows="5" placeholder="描述需求、限制条件和验收标准"></textarea></label>

          <label>项目操作方式
            <select v-model="direct" @change="consent = false">
              <option :value="-1">授权文件 · 预览变更后写入</option>
              <option v-for="(path, i) in space.projects" :key="path" :value="i">项目直连 · {{ path }}</option>
            </select>
          </label>
          <template v-if="direct >= 0">
            <p v-if="!canDirect" class="warn">项目直连需要至少一位可写的执行角色，所有可写执行角色都要使用 CLI。</p>
            <p>可写执行角色在所选项目目录内运行。主 Agent 和只读角色根据规则与交接信息工作。自定义程序遵循其自身的权限配置。</p>
            <label class="check"><input v-model="consent" required type="checkbox">允许执行工具直接读写项目和执行命令。变更即时生效，取消或拒绝验收不会撤销。</label>
          </template>
          <div v-else class="file-list">
          <fieldset v-for="(path,i) in space.projects" :key="path">
            <legend>项目 {{ i + 1 }}</legend>
            <code>{{ path }}</code>
            <label>授权文件（每行一个相对路径，可填写待新建文件）
              <textarea v-model="files[i]" rows="3" placeholder="不填则仅附带项目根目录 AGENTS.md"></textarea>
            </label>
            <button type="button" @click="addFiles(i)">选择已有文件</button>
          </fieldset>

          </div>
          <label>执行模式
            <select v-model="mode">
              <option value="manual">手动 · 审批方案、逐步确认、最终验收</option>
              <option value="review">半自动 · 审批方案和最终验收</option>
              <option value="auto">全自动 · 自动规划、执行和复核</option>
            </select>
          </label>
          <label v-if="direct < 0" class="check"><input v-model="write" type="checkbox">允许生成文件变更，验收后写入</label>
          <label v-if="direct < 0 && write && mode === 'auto'" class="check"><input v-model="auto" type="checkbox">复核通过后自动写入授权文件，跳过人工验收</label>

          <details v-if="!changed && (write || direct >= 0)">
            <summary>Git 自动化 · {{ newBranch || autoCommit ? '仅本次任务' : '默认关闭' }}</summary>
            <section>
              <label v-if="direct < 0">目标项目<select v-model="gitProject">
                <option v-for="(path, i) in space.projects" :key="path" :value="i">{{ path }}</option>
              </select></label>
              <p>需要干净且已有提交的本地分支。取消任务会保留新分支和已有变更。不会自动推送。</p>
              <label class="check"><input v-model="newBranch" type="checkbox">发布时创建并切换到 Agent 分支</label>
              <label v-if="newBranch">新分支名<input v-model.trim="branchName" required></label>
              <label class="check"><input v-model="autoCommit" type="checkbox">验收完成后自动提交到本地</label>
              <template v-if="autoCommit">
                <label v-if="direct >= 0">允许自动提交的文件（每行一个项目相对路径，包含这些文件的全部修改）
                  <textarea v-model.trim="commitPaths" required rows="3" placeholder="src/index.ts" />
                </label>
                <p v-else>只提交目标项目中由本次任务写入的授权文件。</p>
                <label>提交信息<input v-model.trim="commitMessage" required maxlength="4000"></label>
              </template>
            </section>
          </details>

          <p>所选模型将收到任务、项目规则、记忆、角色及上下文。记录保存在本机。仅使用可信程序，临时目录无法隔离程序的系统权限。</p>
          <button class="primary" :disabled="busy || invalid || changed || (direct >= 0 && !canDirect)">发布并生成方案</button>
        </form>
        <JobDetail v-else-if="job" :job="job" :engines="engines" :busy="busy" @decide="decide">
          <details>
            <summary>Agent 用量 · {{ jobUsage.length ? sum(jobUsage).text + ' Token' : '暂无记录' }}</summary>
            <UsagePanel :state="state" :space-id="job.space.id" :job-id="job.id" :today="today" :engines="engines" />
          </details>
          <details v-if="job.git">
            <summary>启动时 Git 快照 · {{ job.git.map(p => p.branch || p.error).join(' / ') }}</summary>
            <GitOverview :snapshot="job.git" />
          </details>
        </JobDetail>
      </section>
    </div>
  </div>
</template>

<style src="./desk.css"></style>

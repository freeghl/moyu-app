<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useIdeaStore } from '@/stores/ideaStore'
import { normalizeAgentDefaults, type AgentDefaults, type AgentRole, type AgentTeam, type Decision, type DispatchMode, type Workspace } from '@shared/agent'
import { clone, provideWorkbench, useWorkbench } from './useWorkbench'
import { sum } from './usage'
import { labels } from './labels'
import GitOverview from './GitOverview.vue'
import UsagePanel from './UsagePanel.vue'
import JobDetail from './JobDetail.vue'
import WorkbenchGuide from './WorkbenchGuide.vue'
import WorkspaceSetup from './WorkspaceSetup.vue'
import TeamHub from './TeamHub.vue'
import QuickChat from './QuickChat.vue'
import TaskPublisher from './TaskPublisher.vue'
import DefaultsSettings from './DefaultsSettings.vue'
import MobileAccess from './MobileAccess.vue'

const workbench = useWorkbench(() => {
  switchSpace(state.value.spaces[0])
  editTeam(teams.value[0])
})
provideWorkbench(workbench)

const {
  api, openConfig, state, error, busy, ready, today,
  subscriptions, alerts, exhausted, refreshAll,
  engines, teams, available, engineName, perform
} = workbench

const QUOTA_DISMISS_KEY = 'moyu_agent_dismissed_quota_v1'
const dismissedQuotaSig = ref(sessionStorage.getItem(QUOTA_DISMISS_KEY) ?? '')
const currentQuotaSig = computed(() =>
  alerts.value.map(w => `${w.id}:${w.label}:${w.remaining > 0 ? 1 : 0}`).join('|')
)
const visibleAlerts = computed(() =>
  alerts.value.length && dismissedQuotaSig.value !== currentQuotaSig.value ? alerts.value : []
)
function dismissQuotaAlert() {
  dismissedQuotaSig.value = currentQuotaSig.value
  try {
    sessionStorage.setItem(QUOTA_DISMISS_KEY, dismissedQuotaSig.value)
  } catch {
    // Ignore storage errors
  }
}
function refreshQuota() {
  dismissedQuotaSig.value = ''
  try {
    sessionStorage.removeItem(QUOTA_DISMISS_KEY)
  } catch {
    // Ignore storage errors
  }
  refreshAll()
}

const nav = { publish: '任务中心', chat: '快速对话', team: '团队与引擎', defaults: '通用配置', setup: '工作空间', mobile: '手机访问' }
const page = ref<keyof typeof nav | 'usage' | 'guide' | 'job'>('setup')
const teamTab = ref<'teams' | 'engines'>('teams')

const defaults = computed(() => normalizeAgentDefaults(state.value.defaults))

const space = ref(fresh())
const draftSpace = computed(() => !state.value.spaces.some(s => s.id === space.value.id))
const changed = computed(() => JSON.stringify(state.value.spaces.find(s => s.id === space.value.id)) !== JSON.stringify(space.value))
const selected = ref('')
const job = computed(() => state.value.jobs.find(j => j.id === selected.value))
const history = computed(() => state.value.jobs.filter(j => j.space.id === space.value.id))
const jobUsage = computed(() => (state.value.calls ?? []).filter(c => c.jobId === selected.value))

const files = ref<string[]>([])
const goal = ref('')
const chosen = ref<string[]>([])
const draft = ref(newTeam())
const removing = ref(false)
const publishing = ref(false)
const publisherRef = ref<InstanceType<typeof TaskPublisher>>()

const ideas = useIdeaStore()
const importedGoal = ref('')
const incomingIdea = ref('')

function fresh(): Workspace {
  return { id: crypto.randomUUID(), name: '', projects: [], rules: '', memory: '', roles: [] }
}
function newTeam(): AgentTeam {
  return {
    id: crypto.randomUUID(), name: '',
    roles: [
      { name: '技术负责人', engine: 'claude', prompt: '分配队内任务，核对并汇报交付结果' },
      { name: '开发工程师', engine: 'codex', prompt: '实现最小变更，说明验证方法' }
    ]
  }
}

function importIdea() {
  const content = incomingIdea.value
  if (!content) return
  if (!goal.value) {
    files.value = space.value.projects.map(() => '')
    publisherRef.value?.resetForNewSpace()
  }
  if (goal.value !== content) goal.value = [goal.value, content].filter(Boolean).join('\n\n')
  importedGoal.value = goal.value
  incomingIdea.value = ''
  publisherRef.value?.focusGoal()
}

watch([ready, busy, () => ideas.pendingAgentGoal], ([loaded, working, content]) => {
  if (!loaded || working || !content) return
  incomingIdea.value = content
  ideas.pendingAgentGoal = ''
  page.value = draftSpace.value ? 'setup' : 'publish'
  if (!goal.value || goal.value === content) importIdea()
  else publisherRef.value?.scrollToGoal()
})

function editTeam(team?: AgentTeam) {
  draft.value = team ? clone(team) : newTeam()
  removing.value = false
  error.value = ''
}

function openTeams(team?: AgentTeam, tab: 'teams' | 'engines' = 'teams') {
  if (tab === 'teams') editTeam(team)
  teamTab.value = tab
  page.value = 'team'
  error.value = ''
}

function saveTeam(action: 'join' | 'save' | 'remove' = 'join') {
  perform(async () => {
    const item = clone(draft.value)
    const remove = action === 'remove'
    await api!.team(remove ? 'remove' : 'save', item)
    if (action === 'save') {
      editTeam()
      return
    }
    if (remove) {
      chosen.value = chosen.value.filter(id => id !== item.id)
      editTeam()
    } else {
      if (!chosen.value.includes(item.id)) chosen.value.push(item.id)
      page.value = 'publish'
    }
  })
}

function switchSpace(item?: Workspace) {
  space.value = item ? clone(item) : fresh()
  const last = history.value.find(j => j.chatRole == null && j.groups?.length)
  const previous = last?.groups?.map(g => g.id).filter(id => teams.value.some(t => t.id === id)) ?? []
  const configured = defaults.value.defaultTeams.filter(id => teams.value.some(t => t.id === id))
  const fallback = teams.value.find(t => t.id === item?.id) ?? teams.value[0]
  chosen.value = previous.length ? previous : configured.length ? configured : fallback ? [fallback.id] : []
  files.value = space.value.projects.map(() => '')
  if (goal.value !== importedGoal.value) importedGoal.value = ''
  goal.value = importedGoal.value
  error.value = ''
  publisherRef.value?.resetForNewSpace()
  page.value = item ? 'publish' : 'setup'
}

function pickProject() {
  perform(async () => {
    const [path] = await api!.pick('project')
    if (path && !space.value.projects.includes(path)) {
      space.value.projects.push(path)
      files.value.push('')
      space.value.name ||= path.split(/[\\/]/).pop() || ''
    }
  })
}

function removeProject(index: number) {
  space.value.projects.splice(index, 1)
  files.value.splice(index, 1)
  publisherRef.value?.clearGitOptions()
}

function addFiles(i: number) {
  perform(async () => {
    const paths = await api!.pick('files', space.value.projects[i])
    files.value[i] = [...new Set([...files.value[i].split('\n'), ...paths].filter(Boolean))].join('\n')
  })
}

function saveSpace() {
  perform(async () => {
    await api!.save(clone(space.value))
    page.value = teams.value.length ? 'publish' : 'team'
    if (!teams.value.length) teamTab.value = 'teams'
  })
}

function saveDefaults(next: AgentDefaults) {
  perform(async () => {
    await api!.saveDefaults(clone(normalizeAgentDefaults(next)))
  })
}

function saveQuickChat(quickChat: NonNullable<AgentDefaults['quickChat']>) {
  void api?.saveDefaults(clone(normalizeAgentDefaults({
    ...defaults.value,
    quickChat
  }))).catch(() => {})
}

function show(id: string) {
  selected.value = id
  page.value = 'job'
  error.value = ''
}

function swap(role: AgentRole) {
  if (!role.backup) return
  const primary = role.engine
  role.choice = undefined
  role.engine = role.backup
  role.backup = primary
}

async function runPublish(fn: () => Promise<void>) {
  if (publishing.value) return
  publishing.value = true
  error.value = ''
  try { await fn() } catch (e) {
    error.value = String(e).replace(/^Error: Error invoking remote method .*?Error: /, '').replace(/^Error:\s*/, '')
  } finally {
    publishing.value = false
  }
}

function startChat(payload: {
  chatTeam?: string
  chatRole: number
  chatEngine: string
  directProject?: number
  goal: string
  difficulty?: 'simple' | 'normal' | 'complex'
  models: Partial<Record<'codex' | 'agy', string>>
}) {
  void runPublish(async () => {
    if (changed.value) throw Error('请先保存工作空间设置')
    show(await api!.start(clone({
      ...payload,
      space: space.value,
      mode: 'manual',
      files: space.value.projects.map(() => []),
      directProject: payload.directProject,
      write: payload.directProject != null,
      autoApply: false
    })))
  })
}

function publish(payload: {
  dispatchMode: DispatchMode
  commander: string
  commanderChoice?: AgentRole['choice']
  orders: { id: string; task?: string }[]
  difficulty?: 'simple' | 'normal' | 'complex'
  models: Partial<Record<'codex' | 'agy', string>>
  mode: 'manual' | 'review' | 'auto'
  direct: number
  write: boolean
  autoApply: boolean
  gitTask?: { project: number; branch?: string; message?: string; paths?: string[]; excludeTests?: boolean }
}) {
  void runPublish(async () => {
    if (changed.value) throw Error('请先保存工作空间')
    if (!chosen.value.length) throw Error('请选择参与团队')
    if (payload.dispatchMode === 'commander' && !available(payload.commander)) throw Error('请检查总指挥的运行方式')
    if (payload.gitTask?.branch === '') throw Error('请输入新分支名')
    if (payload.direct < 0 && payload.write) {
      const hasWritable = files.value.some(text => text.split('\n').some(p => {
        const trimmed = p.trim()
        return Boolean(trimmed) && !/(^|[\\/])AGENTS\.md$/i.test(trimmed)
      }))
      if (!hasWritable) {
        throw Error('当前为受控写入模式，但未指定可修改的授权文件（AGENTS.md 仅作只读规范）。请填写授权文件路径、改用「项目直连」模式，或切换为「只读分析」。')
      }
    }
    show(await api!.start(clone({
      dispatchMode: payload.dispatchMode,
      commander: payload.dispatchMode === 'commander' ? payload.commander : undefined,
      commanderChoice: payload.dispatchMode === 'commander' ? payload.commanderChoice : undefined,
      orders: payload.orders,
      difficulty: payload.difficulty,
      models: payload.models,
      goal: goal.value,
      space: space.value,
      mode: payload.mode,
      files: files.value.map(f => payload.direct < 0 ? f.split('\n') : []),
      gitTask: payload.gitTask,
      directProject: payload.direct < 0 ? undefined : payload.direct,
      write: payload.write,
      autoApply: payload.autoApply
    })))
    goal.value = importedGoal.value = ''
    publisherRef.value?.resetAfterPublish()
  })
}

function decide(input: Decision) {
  perform(async () => {
    await api!.decide(clone(input))
    if (input.action === 'remove') switchSpace(state.value.spaces.find(s => s.id === space.value.id))
  })
}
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
          <button v-for="(label, key) in nav" :key="key" :aria-current="page === key ? 'page' : undefined"
            @click="page = key; error = ''">{{ label }}<span v-if="key === 'publish'">{{ history.length }}</span></button>
        </nav>
        <button @click="switchSpace()">＋ 新建工作空间</button>
        <h2>最近任务</h2>
        <p v-if="!history.length">暂无任务</p>
        <button v-for="item in history.slice(0, 6)" :key="item.id" class="history" :aria-pressed="page === 'job' && selected === item.id" @click="show(item.id)">
          <strong>{{ item.goal }}</strong>
          <small>{{ labels[item.phase] }} · {{ new Date(item.created).toLocaleDateString() }}</small>
        </button>
        <div class="aside-foot">
          <button :aria-current="page === 'usage' ? 'page' : undefined" @click="page = 'usage'; error = ''">用量统计</button>
          <button :aria-current="page === 'guide' ? 'page' : undefined" @click="page = 'guide'; error = ''">使用说明</button>
        </div>
      </aside>
      <section class="desk-body" :key="page + selected">
        <div v-if="visibleAlerts.length" class="quota-alert" role="alert">
          <div class="quota-alert-head">
            <div class="quota-alert-list">
              <p v-for="(w, i) in visibleAlerts" :key="i">
                <strong>{{ w.name }} · {{ w.label }}</strong>
                {{ w.remaining ? '剩余 ' + Number(w.remaining.toFixed(2)) + '%' : '额度耗尽，建议切换 Agent' }}
                · {{ w.resetsAt ? '预计 ' + new Date(w.resetsAt).toLocaleString() + ' 恢复' : '恢复时间未知' }}
              </p>
            </div>
            <button type="button" class="tip-close" aria-label="关闭额度提醒" @click="dismissQuotaAlert">✕</button>
          </div>
          <div class="row">
            <button v-if="page !== 'team' || teamTab !== 'teams'" @click="openTeams(teams[0], 'teams')">设置备用 Agent</button>
            <button :disabled="subscriptions.some(s => s.loading)" @click="refreshQuota">刷新用量</button>
          </div>
        </div>

        <MobileAccess v-if="page === 'mobile'" :spaces="state.spaces" :engines="engines" />
        <WorkbenchGuide v-else-if="page === 'guide'" />
        <UsagePanel v-else-if="page === 'usage'" :state="state" :space-id="draftSpace ? '' : space.id" :today="today" :engines="engines" />
        <TeamHub
          v-else-if="page === 'team'"
          v-model:sub-tab="teamTab"
          v-model:removing-model="removing"
          :state="state"
          :teams="teams"
          :engines="engines"
          :subscriptions="subscriptions"
          :draft="draft"
          :removing="removing"
          :busy="busy"
          :available="available"
          @edit-team="editTeam"
          @save-team="saveTeam"
          @swap="swap"
          @open-config="openConfig"
          @refresh="refreshAll"
        />
        <DefaultsSettings
          v-else-if="page === 'defaults'"
          :defaults="defaults"
          :teams="teams"
          :engines="engines"
          :busy="busy"
          @save="saveDefaults"
          @open-teams="openTeams(teams[0], 'teams')"
        />
        <QuickChat
          v-else-if="page === 'chat'"
          :space="space"
          :defaults="defaults"
          :teams="teams"
          :engines="engines"
          :history="history"
          :changed="changed"
          :busy="publishing"
          @start="startChat"
          @save-quick-chat="saveQuickChat"
          @open-job="show"
          @edit-teams="openTeams(teams[0], 'teams')"
        />
        <WorkspaceSetup
          v-else-if="page === 'setup'"
          :space="space"
          :defaults="defaults"
          :draft-space="draftSpace"
          :changed="changed"
          :busy="busy"
          :imported-goal="importedGoal"
          @pick-project="pickProject"
          @remove-project="removeProject"
          @save="saveSpace"
          @open-defaults="page = 'defaults'"
        />
        <TaskPublisher
          v-else-if="page === 'publish'"
          ref="publisherRef"
          v-model:goal="goal"
          v-model:chosen="chosen"
          v-model:files="files"
          :space="space"
          :defaults="defaults"
          :teams="teams"
          :engines="engines"
          :history="history"
          :changed="changed"
          :busy="publishing"
          :incoming-idea="incomingIdea"
          :imported-goal="importedGoal"
          :available="available"
          :engine-name="engineName"
          @publish="publish"
          @import-idea="importIdea"
          @dismiss-idea="incomingIdea = ''"
          @pick-files="addFiles"
          @open-setup="page = 'setup'"
          @open-defaults="page = 'defaults'"
          @edit-team="t => openTeams(t, 'teams')"
          @open-job="show"
        />
        <JobDetail v-else-if="job" :key="job.id" :job="job" :exhausted="exhausted" :engines="engines" :busy="busy" @decide="decide" @new-task="page = 'publish'; error = ''">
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
    <div v-if="ready && error" class="desk-error-toast" role="alert">
      <div class="desk-error-body">
        <strong>操作未完成</strong>
        <p>{{ error }}</p>
      </div>
      <button type="button" class="desk-error-close" aria-label="关闭提示" @click="error = ''">✕</button>
    </div>
  </div>
</template>

<style src="./desk.css"></style>

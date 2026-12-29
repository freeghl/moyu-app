<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import {
  formatCommitMessage,
  normalizeBranchPrefix,
  resolveWorkspaceDefaults,
  type AgentDefaults,
  type AgentRole,
  type AgentTeam,
  type DispatchMode,
  type EngineOption,
  type Job,
  type Mission,
  type SubscriptionProvider,
  type Workspace
} from '@shared/agent'
import ModelPicker from './ModelPicker.vue'
import { estimateDifficulty, selectModel } from './subscriptions'
import { labels } from './labels'
import { useWorkbenchContext } from './useWorkbench'

const props = defineProps<{
  space: Workspace
  defaults: AgentDefaults
  teams: AgentTeam[]
  engines: EngineOption[]
  history: Job[]
  changed: boolean
  busy: boolean
  incomingIdea: string
  importedGoal: string
  available: (id: string) => boolean
  engineName: (id: string) => string
}>()

const goal = defineModel<string>('goal', { required: true })
const chosen = defineModel<string[]>('chosen', { required: true })
const files = defineModel<string[]>('files', { required: true })

const emit = defineEmits<{
  publish: [payload: {
    dispatchMode: DispatchMode
    commander: string
    commanderChoice?: AgentRole['choice']
    orders: { id: string; task?: string }[]
    difficulty?: Mission['difficulty']
    models: Partial<Record<SubscriptionProvider, string>>
    mode: Mission['mode']
    direct: number
    write: boolean
    autoApply: boolean
    gitTask?: { project: number; branch?: string; message?: string; paths?: string[]; excludeTests?: boolean }
  }]
  'import-idea': []
  'dismiss-idea': []
  'pick-files': [projectIndex: number]
  'open-setup': []
  'open-defaults': []
  'edit-team': [team?: AgentTeam]
  'open-job': [id: string]
}>()

const workbench = useWorkbenchContext()
const levels = { simple: '简单', normal: '常规', complex: '复杂' }
const modeLabels = { manual: '手动', review: '半自动', auto: '全自动' }
const groups = [
  { name: '待处理', phases: ['approval', 'question', 'checkpoint', 'acceptance', 'failed', 'paused', 'chatReady'] },
  { name: '运行中', phases: ['queued', 'planning', 'executing', 'reviewing', 'chatting'] },
  { name: '已结束', phases: ['done', 'cancelled'] }
]

const mode = ref<Mission['mode']>('review')
const dispatchMode = ref<DispatchMode>('direct')
const commanderEngine = ref('')
const commanderModel = ref<AgentRole['choice']>(undefined)
const write = ref(true)
const auto = ref(false)
const direct = ref(-1)
const consent = ref(false)
const tasks = ref<Record<string, string>>({})
const filter = ref('')
const gitProject = ref(0)

const goalEditor = ref<HTMLTextAreaElement>()
const monitor = ref<HTMLElement>()

const effective = computed(() => resolveWorkspaceDefaults(props.defaults, props.space))
const configSource = computed(() =>
  props.space.overrides?.useCustomExecution || props.space.overrides?.useCustomGit
    ? '工作空间专属配置'
    : '通用配置'
)

function makeBranchName() {
  return normalizeBranchPrefix(effective.value.git.branchPrefix) + crypto.randomUUID().slice(0, 8)
}

function applyEffectiveDefaults() {
  const { execution } = effective.value
  mode.value = execution.mode
  dispatchMode.value = execution.dispatchMode
  commanderEngine.value = execution.commander
  commanderModel.value = execution.commanderChoice ? { ...execution.commanderChoice } : undefined
  direct.value = execution.access === 'direct' && props.space.projects.length ? 0 : -1
  write.value = execution.access !== 'readonly'
  auto.value = execution.autoApply
  consent.value = execution.trustDirect
  gitProject.value = direct.value >= 0 ? direct.value : 0
}

function clearGitOptions() {
  gitProject.value = direct.value >= 0 ? direct.value : 0
}

function resetForNewSpace() {
  filter.value = ''
  tasks.value = {}
  applyEffectiveDefaults()
}

function focusGoal() {
  nextTick(() => goalEditor.value?.focus())
}

function scrollToGoal() {
  nextTick(() => goalEditor.value?.scrollIntoView({ block: 'center' }))
}

function resetAfterPublish() {
  tasks.value = {}
  if (!effective.value.execution.trustDirect) consent.value = false
}

defineExpose({ resetForNewSpace, focusGoal, scrollToGoal, resetAfterPublish, clearGitOptions })

watch(() => JSON.stringify([props.space.id, props.space.projects.length > 0, effective.value]), () => applyEffectiveDefaults(), { immediate: true })
watch(direct, value => {
  if (value >= 0) gitProject.value = value
})
watch(() => props.space.projects.length, len => {
  if (gitProject.value >= len) gitProject.value = 0
  if (direct.value >= len) direct.value = len > 0 && effective.value.execution.access === 'direct' ? 0 : -1
})

const roster = computed(() => chosen.value.flatMap(id => props.teams.filter(t => t.id === id)))
const lead = computed(() => roster.value.find(t => t.hasLead !== false)?.roles[0] ?? roster.value[0]?.roles[0])
const commander = computed(() => commanderEngine.value || lead.value?.engine || '')
const commanderChoice = computed(() => commanderEngine.value ? commanderModel.value : lead.value?.choice)

watch(() => JSON.stringify([props.space.projects, roster.value, commander.value, commanderChoice.value, workbench?.state.value.engines]), () => {
  if (!effective.value.execution.trustDirect) consent.value = false
})

const authorizedPaths = computed(() => files.value.flatMap((text, i) =>
  text.split('\n').map(p => p.trim()).filter(Boolean).map(p => files.value.length > 1 ? `项目 ${i + 1} / ${p}` : p)
))

const hasWritableFiles = computed(() =>
  files.value.some(text => text.split('\n').some(p => {
    const trimmed = p.trim()
    return Boolean(trimmed) && !/(^|[\\/])AGENTS\.md$/i.test(trimmed)
  }))
)
const missingWritableFiles = computed(() => direct.value < 0 && write.value && !hasWritableFiles.value)

const level = computed(() => {
  const pref = effective.value.execution.difficulty
  return pref === 'auto'
    ? estimateDifficulty(goal.value, direct.value >= 0 ? 0 : files.value.flatMap(f => f.split('\n').filter(s => s.trim())).length)
    : pref === 'default' ? undefined : pref
})

const models = computed(() => {
  const codexList = workbench?.subscriptions.value[0]?.data?.models ?? []
  const agyList = (workbench?.catalogMap.value.agy ?? []).map(m => m.id)
  return {
    codex: level.value ? selectModel(codexList, level.value) : undefined,
    agy: level.value ? selectModel(agyList, level.value) : undefined
  }
})

const invalid = computed(() => (dispatchMode.value === 'commander' && !props.available(commander.value)) || roster.value.some(t => t.roles.some(r => !props.available(r.engine))))
const canDirect = computed(() => {
  const workers = roster.value.flatMap(t => t.hasLead === false ? t.roles : t.roles.slice(1)).filter(r => !r.readOnly)
  return workers.length && workers.every(r => props.engines.some(e => e.id === r.engine && e.cli))
})

const activePreset = computed<'preview' | 'readonly' | 'direct' | 'custom'>(() => {
  if (direct.value >= 0) return 'direct'
  if (mode.value === 'review' && !write.value && !auto.value) return 'readonly'
  if (mode.value === 'review' && write.value && !auto.value) return 'preview'
  return 'custom'
})

function applyPreset(preset: 'preview' | 'readonly' | 'direct') {
  if (preset === 'readonly') {
    direct.value = -1
    mode.value = 'review'
    write.value = false
    auto.value = false
  } else if (preset === 'preview') {
    direct.value = -1
    mode.value = 'review'
    write.value = true
    auto.value = false
  } else if (preset === 'direct' && props.space.projects.length) {
    direct.value = 0
    mode.value = 'review'
    write.value = true
    auto.value = false
    consent.value = effective.value.execution.trustDirect
  }
}

const accessSummary = computed(() =>
  direct.value >= 0 ? '项目直连' : write.value ? (auto.value && mode.value === 'auto' ? '自动写入' : '预览后写入') : '只读'
)

const difficultySummary = computed(() => {
  const pref = effective.value.execution.difficulty
  if (pref === 'default') return '默认模型'
  return (pref === 'auto' ? '自动难度' : '难度') + (level.value ? '·' + levels[level.value] : '')
})

const gitSummary = computed(() => {
  const { newBranch, autoCommit } = effective.value.git
  if (newBranch && autoCommit) return '新建分支 + 自动提交'
  if (newBranch) return '仅新建分支'
  if (autoCommit) return '仅自动提交'
  return '关闭'
})

const lanes = computed(() => groups.map(group => ({
  name: group.name,
  jobs: props.history.filter(j => group.phases.includes(j.phase) && j.goal.includes(filter.value.trim()))
})))

function moveUp(index: number) {
  const next = [...chosen.value]
  const [id] = next.splice(index, 1)
  next.splice(index - 1, 0, id)
  chosen.value = next
}

function submit() {
  const { git } = effective.value
  const enableGit = (write.value || direct.value >= 0) && (git.newBranch || git.autoCommit)
  emit('publish', {
    dispatchMode: dispatchMode.value,
    commander: commander.value,
    commanderChoice: commanderChoice.value,
    orders: chosen.value.map(id => ({
      id,
      task: mode.value === 'manual' || (dispatchMode.value === 'direct' && roster.value.length > 1)
        ? (tasks.value[id] || undefined)
        : undefined
    })),
    difficulty: level.value,
    models: models.value,
    mode: mode.value,
    direct: direct.value,
    write: direct.value >= 0 || write.value,
    autoApply: direct.value < 0 && mode.value === 'auto' && write.value && auto.value,
    gitTask: enableGit ? {
      project: direct.value >= 0 ? direct.value : gitProject.value,
      branch: git.newBranch ? makeBranchName() : undefined,
      message: git.autoCommit ? formatCommitMessage(git.commitTemplate, goal.value) : undefined,
      excludeTests: git.excludeTests
    } : undefined
  })
}
</script>

<template>
  <section class="task-publisher">
    <form class="task-form" aria-label="发布任务" @submit.prevent="submit">
      <header>
        <h2>任务中心</h2>
        <button type="button" @click="monitor?.focus(); monitor?.scrollIntoView({ block: 'start' })">执行监控 · {{ history.length }}</button>
      </header>
      <div v-if="changed" class="notice">请先保存工作空间。 <button type="button" @click="emit('open-setup')">前往设置</button></div>
      <div v-if="incomingIdea" class="notice">
        <p>已有任务草稿，要追加这条灵感吗？</p>
        <pre>{{ incomingIdea }}</pre>
        <div class="row">
          <button type="button" @click="emit('import-idea')">追加到任务目标</button>
          <button type="button" @click="emit('dismiss-idea')">取消导入</button>
        </div>
      </div>
      <small v-else-if="importedGoal && goal" role="status">已从灵感库带入正文，请确认工作空间、团队和文件权限后再发布。</small>

      <label>任务目标<textarea ref="goalEditor" v-model.trim="goal" required rows="4" placeholder="描述需求、限制条件和验收标准"></textarea></label>

      <div class="preset-bar" role="group" aria-label="场景预设">
        <button type="button" :aria-pressed="activePreset === 'preview'" @click="applyPreset('preview')">预览修改（推荐）</button>
        <button type="button" :aria-pressed="activePreset === 'readonly'" @click="applyPreset('readonly')">只读分析</button>
        <button type="button" :disabled="!space.projects.length" :aria-pressed="activePreset === 'direct'" @click="applyPreset('direct')">项目直连</button>
      </div>

      <div class="preset-bar" role="group" aria-label="派发方式">
        <button type="button" :aria-pressed="dispatchMode === 'direct'" @click="dispatchMode = 'direct'">直接指派团队（小任务推荐）</button>
        <button type="button" :aria-pressed="dispatchMode === 'commander'" @click="dispatchMode = 'commander'">主模型指挥（跨团队统筹）</button>
      </div>

      <div v-if="dispatchMode === 'commander'" class="columns">
        <label>总指挥模型
          <select v-model="commanderEngine" @change="commanderModel = undefined">
            <option value="">自动选择（优先首个团队指挥，否则首个成员）</option>
            <option v-for="e in engines" :key="e.id" :value="e.id" :disabled="!e.available">{{ e.name }}</option>
          </select>
        </label>
        <ModelPicker v-if="commanderEngine" v-model="commanderModel" :engine="commanderEngine" />
      </div>

      <div class="config-summary" role="status">
        <div class="config-summary-text">
          <span class="config-summary-source">{{ configSource }}</span>
          <span>{{ dispatchMode === 'direct' ? '直接指派' : '主模型指挥' }}</span>
          <span>·</span>
          <span>{{ modeLabels[mode] }} · {{ accessSummary }}</span>
          <span>·</span>
          <span>{{ difficultySummary }}</span>
          <span>·</span>
          <span>Git：{{ write || direct >= 0 ? gitSummary : '不适用（只读）' }}</span>
        </div>
        <button type="button" @click="emit('open-defaults')">修改配置</button>
      </div>

      <details v-if="teams.length">
        <summary>参与团队 · {{ roster.map(t => t.name).join('、') || '请选择团队' }}</summary>
        <section>
          <div v-for="t in teams" :key="t.id" class="team-choice">
            <label class="check">
              <input v-model="chosen" name="teams" type="checkbox" :value="t.id">
              <strong>{{ t.name }}</strong> · {{ t.roles.length }} 人 · {{ t.hasLead === false ? '纯执行团队' : '指挥 ' + engineName(t.roles[0].engine) }}
            </label>
            <details>
              <summary>查看成员</summary>
              <p v-for="(r, i) in t.roles" :key="i">{{ (t.hasLead !== false && i === 0) ? '指挥' : (r.readOnly ? '只读' : '执行') }} · {{ r.name }} / {{ [engineName(r.engine), r.choice?.model, r.choice?.effort].filter(Boolean).join(' · ') }}</p>
              <button type="button" @click="emit('edit-team', t)">编辑此团队</button>
            </details>
          </div>
          <p v-if="!chosen.length">至少选择一个团队。可同时选择多个团队协作。</p>
          <button type="button" @click="emit('edit-team')">＋ 新建团队</button>
        </section>
      </details>
      <button v-else type="button" @click="emit('edit-team')">＋ 创建首个团队</button>

      <p v-if="invalid && roster.length" class="warn">{{ dispatchMode === 'commander' ? '总指挥或团队成员不可用，请检查参与团队和通用配置。' : '部分团队成员不可用，请检查参与团队。' }}</p>

      <fieldset v-if="mode === 'manual' && roster.length">
        <legend>按以下顺序执行</legend>
        <div v-for="(t, i) in roster" :key="t.id">
          <label>{{ i + 1 }} · {{ t.name }} 的任务（必填）
            <textarea v-model.trim="tasks[t.id]" :name="'task-' + t.id" required rows="2"></textarea>
          </label>
          <button v-if="i" type="button" @click="moveUp(i)">上移 {{ t.name }}</button>
        </div>
      </fieldset>

      <details v-else-if="dispatchMode === 'direct' && roster.length > 1">
        <summary>按团队拆分任务（可选）</summary>
        <div v-for="(t, i) in roster" :key="t.id">
          <label>{{ i + 1 }} · {{ t.name }} 的子任务
            <textarea v-model.trim="tasks[t.id]" :name="'subtask-' + t.id" rows="2" placeholder="留空则共用上方任务目标"></textarea>
          </label>
        </div>
      </details>

      <details v-if="direct < 0">
        <summary>授权文件 · {{ authorizedPaths.length ? authorizedPaths.join('、') : '仅附带项目根目录 AGENTS.md' }}</summary>
        <div class="file-list">
          <fieldset v-for="(path, i) in space.projects" :key="path">
            <legend>项目 {{ i + 1 }}</legend>
            <code>{{ path }}</code>
            <label>授权文件（每行一个相对路径，可填写待新建文件）
              <textarea v-model="files[i]" rows="3" placeholder="不填则仅附带项目根目录 AGENTS.md"></textarea>
            </label>
            <button type="button" @click="emit('pick-files', i)">选择已有文件</button>
          </fieldset>
        </div>
      </details>

      <label v-if="direct >= 0 && space.projects.length > 1">直连项目
        <select v-model="direct">
          <option v-for="(path, i) in space.projects" :key="path" :value="i">{{ path }}</option>
        </select>
      </label>

      <label v-if="direct < 0 && write && space.projects.length > 1 && (effective.git.newBranch || effective.git.autoCommit)">Git 目标项目
        <select v-model="gitProject">
          <option v-for="(path, i) in space.projects" :key="path" :value="i">{{ path }}</option>
        </select>
      </label>

      <template v-if="direct >= 0">
        <p v-if="!canDirect" class="warn">项目直连需要至少一位可写的执行角色，所有可写执行角色都要使用 CLI。</p>
        <label v-if="!effective.execution.trustDirect" class="check"><input v-model="consent" required type="checkbox">允许执行工具直接读写项目和执行命令。变更即时生效，取消或拒绝验收不会撤销。</label>
      </template>

      <div v-if="missingWritableFiles" class="notice" role="alert">
        <p>当前为受控写入模式，但未填写可修改的授权文件（AGENTS.md 仅作只读规范，直接发布只会生成文字方案）。</p>
        <div class="row">
          <button v-if="space.projects.length && canDirect" type="button" @click="applyPreset('direct')">切换为项目直连</button>
          <button type="button" @click="applyPreset('readonly')">切换为只读分析</button>
        </div>
      </div>

      <small>所选模型将收到任务、项目规则、记忆、角色及上下文。记录保存在本机。仅使用可信程序，临时目录无法隔离程序的系统权限。</small>
      <button class="primary" :disabled="busy || !!incomingIdea || !chosen.length || invalid || changed || missingWritableFiles || (direct >= 0 && !canDirect)">发布并生成方案</button>
    </form>

    <article ref="monitor" class="task-monitor" tabindex="-1">
      <header>
        <h2>执行监控</h2>
        <input v-model="filter" type="search" aria-label="搜索任务" placeholder="搜索任务目标">
      </header>
      <div v-if="lanes.some(l => l.jobs.length)" class="columns">
        <section v-for="group in lanes" :key="group.name" class="lane">
          <h3>{{ group.name }} · {{ group.jobs.length }}</h3>
          <button v-for="j in group.jobs" :key="j.id" class="history" @click="emit('open-job', j.id)">
            <strong>{{ j.goal }}</strong>
            <small>{{ labels[j.phase] }} · {{ j.steps.filter(s => s.result).length }}/{{ j.steps.length }} 步</small>
          </button>
        </section>
      </div>
      <p v-else>{{ history.length ? '没有匹配的任务。' : '当前工作空间还没有任务。' }}</p>
    </article>
  </section>
</template>

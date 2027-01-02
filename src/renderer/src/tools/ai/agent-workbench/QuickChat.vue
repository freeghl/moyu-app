<script setup lang="ts">
import { computed, ref, useId, watch } from 'vue'
import type { AgentDefaults, AgentTeam, Difficulty, EngineOption, Job, Mission, SubscriptionProvider, Workspace } from '@shared/agent'
import { labels } from './labels'
import { estimateDifficulty, selectModel } from './subscriptions'
import { useWorkbenchContext } from './useWorkbench'

const props = defineProps<{
  space: Workspace
  defaults: AgentDefaults
  teams: AgentTeam[]
  engines: EngineOption[]
  history: Job[]
  changed: boolean
  busy: boolean
}>()

const emit = defineEmits<{
  start: [payload: {
    chatTeam?: string
    chatRole: number
    chatEngine: string
    directProject?: number
    goal: string
    difficulty?: Difficulty
    models: Partial<Record<SubscriptionProvider, string>>
  }]
  'save-quick-chat': [quickChat: NonNullable<AgentDefaults['quickChat']>]
  'open-job': [id: string]
  'edit-teams': []
}>()

const workbench = useWorkbenchContext()
const levels = { simple: '简单', normal: '常规', complex: '复杂' }
const savedChat = props.defaults.quickChat
const initialTeam = savedChat?.team && props.teams.some(t => t.id === savedChat.team) ? savedChat.team : ''
const initialRoster = props.teams.find(t => t.id === initialTeam) ?? props.teams[0]
const initialRole = savedChat?.role != null && initialRoster?.roles[savedChat.role] ? savedChat.role : 0
const difficulty = ref<Mission['difficulty'] | 'auto' | 'default'>(savedChat?.difficulty ?? props.defaults.execution.difficulty)
const chatTeam = ref(initialTeam)
const chatRole = ref(initialRole)
const question = ref('')
const chatEngine = ref(savedChat?.engine && props.engines.some(e => e.id === savedChat.engine && e.available) ? savedChat.engine : '')
const directProject = ref(props.space.projects.length && savedChat?.direct !== false ? 0 : -1)
const inputId = useId()
const formRef = ref<HTMLFormElement | null>(null)
let userEditedEngine = false

const chatRoster = computed(() => props.teams.find(t => t.id === chatTeam.value) ?? props.teams[0])
function buildQuickChatPrefs(): NonNullable<AgentDefaults['quickChat']> {
  return {
    team: chatRoster.value?.id,
    role: chatRole.value,
    engine: chatEngine.value,
    difficulty: difficulty.value,
    direct: directProject.value >= 0
  }
}
function persistQuickChat() {
  const next = buildQuickChatPrefs()
  const prev = props.defaults.quickChat
  if (
    prev &&
    prev.team === next.team &&
    prev.role === next.role &&
    (prev.engine ?? '') === (next.engine ?? '') &&
    prev.difficulty === next.difficulty &&
    prev.direct === next.direct
  ) {
    return
  }
  emit('save-quick-chat', next)
}
watch(() => props.engines, (list) => {
  const savedEngine = props.defaults.quickChat?.engine
  if (!userEditedEngine && !chatEngine.value && savedEngine && list.some(e => e.id === savedEngine && e.available)) {
    chatEngine.value = savedEngine
  }
})
watch(() => [props.space.id, props.space.projects.length], ([, len], [oldId]) => {
  if (!len) {
    directProject.value = -1
    return
  }
  if (props.space.id !== oldId) {
    directProject.value = props.defaults.quickChat?.direct === false ? -1 : 0
    return
  }
  if (directProject.value >= Number(len)) directProject.value = 0
})
watch(() => chatRoster.value?.id, () => {
  if (!chatRoster.value?.roles[chatRole.value]) chatRole.value = 0
  if (chatEngine.value && !props.engines.some(e => e.id === chatEngine.value && e.available)) chatEngine.value = ''
})
watch(chatRole, () => {
  if (chatEngine.value && !props.engines.some(e => e.id === chatEngine.value && e.available)) chatEngine.value = ''
})
watch([chatTeam, chatRole, chatEngine, difficulty, directProject], () => {
  persistQuickChat()
})

const level = computed(() => difficulty.value === 'auto'
  ? estimateDifficulty(question.value, 0)
  : difficulty.value === 'default' ? undefined : difficulty.value)

const models = computed(() => {
  const codexList = workbench?.subscriptions.value[0]?.data?.models ?? []
  const agyList = (workbench?.catalogMap.value.agy ?? []).map(m => m.id)
  return {
    codex: level.value ? selectModel(codexList, level.value) : undefined,
    agy: level.value ? selectModel(agyList, level.value) : undefined
  }
})

const activeRole = computed(() => chatRoster.value?.roles[chatRole.value])
const activeEngine = computed(() =>
  props.engines.find(e => e.id === (chatEngine.value || activeRole.value?.engine))
)
const activeEngineName = computed(() => activeEngine.value?.name ?? '')
const directBlockedReason = computed(() => {
  if (directProject.value < 0) return ''
  if (activeRole.value?.readOnly) {
    return '当前角色为只读角色，无法直连修改代码，请切换非只读角色或选择「纯对话（只读）」。'
  }
  if (activeEngine.value && !activeEngine.value.cli) {
    return '工作空间直连对话需要使用 CLI 类型的 Agent，请在上方改选 CLI 或切换为「纯对话（只读）」。'
  }
  return ''
})
const chatHistory = computed(() => props.history.filter(j => j.chatRole != null))

const canSubmit = computed(() =>
  !props.busy &&
  !props.changed &&
  Boolean(activeRole.value) &&
  Boolean(question.value) &&
  !directBlockedReason.value &&
  Boolean(activeEngine.value?.available)
)

function onInputKeydown(e: KeyboardEvent) {
  if (e.key === 'Enter' && !e.shiftKey) {
    if (e.isComposing || e.keyCode === 229) return
    e.preventDefault()
    if (canSubmit.value) formRef.value?.requestSubmit()
  }
}

function submit() {
  if (!canSubmit.value) return
  emit('save-quick-chat', {
    team: chatRoster.value?.id,
    role: chatRole.value,
    engine: chatEngine.value,
    difficulty: difficulty.value,
    direct: directProject.value >= 0
  })
  emit('start', {
    chatTeam: chatRoster.value?.id,
    chatRole: chatRole.value,
    chatEngine: chatEngine.value,
    directProject: directProject.value >= 0 ? directProject.value : undefined,
    goal: question.value,
    difficulty: level.value,
    models: models.value
  })
  question.value = ''
}
</script>

<template>
  <section class="quick-chat">
    <section class="model-choice">
      <label>任务难度<select v-model="difficulty">
        <option value="auto">自动判断{{ level ? ' · ' + levels[level] : '' }}</option>
        <option v-for="(label, id) in levels" :key="id" :value="id">{{ label }}</option>
        <option value="default">沿用 Agent 默认模型</option>
      </select></label>
      <small v-if="level">Codex · {{ models.codex || '默认模型' }}　Antigravity · {{ models.agy || '默认模型' }}。手动指定的模型优先。其他 Agent 沿用原配置。</small>
    </section>

    <form ref="formRef" class="quick-chat-form" aria-label="快速对话" @submit.prevent="submit">
      <header>
        <h2>快速对话</h2>
        <button type="button" @click="emit('edit-teams')">编辑团队</button>
      </header>
      <p v-if="directProject >= 0">已直连项目目录 <code>{{ space.projects[directProject] }}</code>。Agent 可直接读写代码、运行构建测试、执行 Git 提交推送或部署脚本。</p>
      <p v-else>只向选定角色发送消息、角色设置、工作空间规则和记忆。不会启动规划或项目直连。</p>
      <div class="qc-card">
        <div class="qc-selectors">
          <label>工作空间项目<select v-model.number="directProject">
            <option v-for="(p, i) in space.projects" :key="p" :value="i">直连 · {{ p }}</option>
            <option :value="-1">纯对话（只读，不进入项目目录）</option>
          </select></label>
          <label>团队<select :value="chatRoster?.id" required @change="chatTeam = ($event.target as HTMLSelectElement).value">
            <option v-for="t in teams" :key="t.id" :value="t.id">{{ t.name }}</option>
          </select></label>
          <label>角色<select v-model="chatRole" required>
            <option v-for="(r, i) in chatRoster?.roles" :key="i" :value="i">{{ r.name }}</option>
          </select></label>
          <label>本次对话使用的 Agent<select v-model="chatEngine" @change="userEditedEngine = true">
            <option value="">角色默认 · {{ engines.find(e => e.id === chatRoster?.roles[chatRole]?.engine)?.name }}</option>
            <option v-for="e in engines" :key="e.id" :value="e.id" :disabled="!e.available || (directProject >= 0 && !e.cli)">{{ e.name }}{{ directProject >= 0 && !e.cli ? '（仅纯对话）' : '' }}</option>
          </select></label>
        </div>
      </div>
      <p v-if="directBlockedReason" class="notice">{{ directBlockedReason }}</p>
      <div class="qc-composer">
        <label :for="inputId" class="sr-only">消息</label>
        <textarea
          :id="inputId"
          v-model.trim="question"
          class="qc-composer-input"
          required
          rows="4"
          :placeholder="directProject >= 0 ? '输入指令，让 Agent 在当前工作空间目录中直接修改代码、构建或部署…' : '输入你想问的问题，开始与该角色独立对话…'"
          @keydown="onInputKeydown"
        />
        <div class="qc-composer-foot">
          <div class="qc-target">
            <span class="qc-target-dot" aria-hidden="true" />
            <span>发给 <strong>{{ chatRoster?.roles[chatRole]?.name || '未选择角色' }}</strong></span>
            <template v-if="activeEngineName">
              <span class="qc-target-sep">·</span>
              <span>{{ activeEngineName }}</span>
            </template>
          </div>
          <div class="qc-composer-actions">
            <span class="qc-shortcut">Enter 发送 · Shift + Enter 换行</span>
            <button type="submit" class="primary" :disabled="!canSubmit">开始对话</button>
          </div>
        </div>
      </div>
      <p v-if="changed" class="notice">请先保存工作空间设置。</p>
      <div v-if="chatHistory.length" class="qc-history">
        <div class="qc-history-head">
          <h3>历史对话</h3>
          <span class="badge">{{ chatHistory.length }}</span>
        </div>
        <div class="qc-history-list">
          <button v-for="j in chatHistory" :key="j.id" type="button" class="qc-history-item" @click="emit('open-job', j.id)">
            <strong class="qc-history-goal">{{ j.goal }}</strong>
            <span class="qc-history-meta">{{ j.space.roles[j.chatRole!]?.name }} · {{ labels[j.phase] }}</span>
          </button>
        </div>
      </div>
    </form>
  </section>
</template>

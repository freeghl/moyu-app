<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { AgentTeam, Difficulty, EngineOption, Job, Mission, SubscriptionProvider } from '@shared/agent'
import { labels } from './labels'
import { estimateDifficulty, selectModel } from './subscriptions'
import { useWorkbenchContext } from './useWorkbench'

const props = defineProps<{
  teams: AgentTeam[]
  engines: EngineOption[]
  history: Job[]
  changed: boolean
  busy: boolean
}>()

const emit = defineEmits<{
  start: [payload: { chatTeam?: string; chatRole: number; chatEngine: string; goal: string; difficulty?: Difficulty; models: Partial<Record<SubscriptionProvider, string>> }]
  'open-job': [id: string]
  'edit-teams': []
}>()

const workbench = useWorkbenchContext()
const levels = { simple: '简单', normal: '常规', complex: '复杂' }
const difficulty = ref<Mission['difficulty'] | 'auto' | 'default'>('auto')
const chatTeam = ref('')
const chatRole = ref(0)
const question = ref('')
const chatEngine = ref('')

const chatRoster = computed(() => props.teams.find(t => t.id === chatTeam.value) ?? props.teams[0])
watch(() => chatRoster.value?.id, () => {
  chatRole.value = 0
  chatEngine.value = ''
})
watch(chatRole, () => { chatEngine.value = '' })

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

const canSubmit = computed(() =>
  !props.busy &&
  !props.changed &&
  Boolean(chatRoster.value?.roles[chatRole.value]) &&
  Boolean(question.value) &&
  props.engines.some(e => e.id === (chatEngine.value || chatRoster.value?.roles[chatRole.value]?.engine) && e.available)
)

function submit() {
  if (!canSubmit.value) return
  emit('start', {
    chatTeam: chatRoster.value?.id,
    chatRole: chatRole.value,
    chatEngine: chatEngine.value,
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

    <form aria-label="快速对话" @submit.prevent="submit">
      <header>
        <h2>快速对话</h2>
        <button type="button" @click="emit('edit-teams')">编辑团队</button>
      </header>
      <p>只向选定角色发送消息、角色设置、工作空间规则和记忆。不会启动规划或项目直连。</p>
      <div class="columns">
        <label>团队<select :value="chatRoster?.id" required @change="chatTeam = ($event.target as HTMLSelectElement).value">
          <option v-for="t in teams" :key="t.id" :value="t.id">{{ t.name }}</option>
        </select></label>
        <label>角色<select v-model="chatRole" required>
          <option v-for="(r, i) in chatRoster?.roles" :key="i" :value="i">{{ r.name }}</option>
        </select></label>
        <label>本次对话使用的 Agent<select v-model="chatEngine">
          <option value="">角色默认 · {{ engines.find(e => e.id === chatRoster?.roles[chatRole]?.engine)?.name }}</option>
          <option v-for="e in engines" :key="e.id" :value="e.id" :disabled="!e.available">{{ e.name }}</option>
        </select></label>
      </div>
      <label>消息<textarea v-model.trim="question" required rows="5" /></label>
      <p v-if="changed">请先保存工作空间设置。</p>
      <button class="primary" :disabled="!canSubmit">开始对话</button>
      <h3>历史对话</h3>
      <button v-for="j in history.filter(j => j.chatRole != null)" :key="j.id" type="button" class="history" @click="emit('open-job', j.id)">
        <strong>{{ j.goal }}</strong><small>{{ j.space.roles[j.chatRole!].name }} · {{ labels[j.phase] }}</small>
      </button>
    </form>
  </section>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, ref, useId, watch } from 'vue'
import { hasJobLead, hasTopCommander, isWorkerRole, type Action, type Decision, type EngineOption, type Job, type Source, type Step } from '@shared/agent'
import MarkdownContent from '@/components/MarkdownContent.vue'
import { labels } from './labels'
import { dismissTip, isTipDismissed } from './dismissedTips'

const props = defineProps<{ job: Job; exhausted: string[]; busy: boolean; engines: EngineOption[] }>()
const selection = ref<string[]>([])
const direct = computed(() => props.job.directProject != null)
const refresh = ref(false)
const emit = defineEmits<{ decide: [decision: Decision]; 'new-task': [] }>()
const note = ref('')
const removing = ref(false)
const views = ['看板', '流程图', '对话', '终端', '变更']
const standalone = computed(() => props.job.chatRole != null)
const view = ref(standalone.value ? '对话' : views[0])
const recipient = ref(props.job.chatRole ?? 0)
const message = ref('')
const roleFilter = ref(-1)
const copiedIndex = ref<number | null>(null)
const composerId = useId()
const composerFormRef = ref<HTMLFormElement | null>(null)
const chatScrollRef = ref<HTMLElement | null>(null)
const isNearBottom = ref(true)
let forceScrollBottom = false
const SCROLL_BOTTOM_THRESHOLD = 64
const recipientRole = computed(() => props.job.space.roles[recipient.value])
const recipientEngineName = computed(() => props.engines.find(e => e.id === recipientRole.value?.engine)?.name ?? recipientRole.value?.engine ?? '')
const turns = computed(() => (props.job.turns ?? []).filter(t => roleFilter.value < 0 || t.role === roleFilter.value))
function onChatScroll() {
  const el = chatScrollRef.value
  if (!el) return
  isNearBottom.value = el.scrollHeight - el.scrollTop - el.clientHeight <= SCROLL_BOTTOM_THRESHOLD
}
function scrollChatToBottom(force = false) {
  if (!force && !isNearBottom.value && !forceScrollBottom) return
  void nextTick(() => {
    const el = chatScrollRef.value
    if (!el) return
    el.scrollTop = el.scrollHeight
    isNearBottom.value = true
    forceScrollBottom = false
  })
}
function send(text: string, role: number) {
  roleFilter.value = role
  forceScrollBottom = true
  isNearBottom.value = true
  emit('decide', { action: 'chat', id: props.job.id, version: props.job.version, note: text, role })
  scrollChatToBottom(true)
}
function formatTime(ts: number) {
  return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
}
async function copyText(text: string, index: number) {
  await navigator.clipboard.writeText(text)
  copiedIndex.value = index
  window.setTimeout(() => {
    if (copiedIndex.value === index) copiedIndex.value = null
  }, 1500)
}
function onComposerKeydown(e: KeyboardEvent) {
  if (e.key === 'Enter' && !e.shiftKey) {
    if (e.isComposing || e.keyCode === 229) return
    e.preventDefault()
    if (!props.busy && message.value) composerFormRef.value?.requestSubmit()
  }
}
watch([() => props.job.turns?.length ?? 0, () => props.job.pendingChats?.length ?? 0], ([turns, queued], [oldTurns, oldQueued]) => {
  const text = message.value.trim()
  if (text && ((turns > oldTurns && props.job.turns?.at(-1)?.question === text) ||
    (queued > oldQueued && props.job.pendingChats?.at(-1)?.text === text))) message.value = ''
})
watch(() => turns.value.length, () => {
  if (view.value === '对话') scrollChatToBottom()
})
watch(() => props.job.output, () => {
  if (view.value === '对话' && props.job.chat && props.job.output) scrollChatToBottom()
})
watch(view, (v) => {
  if (v === '对话') scrollChatToBottom(true)
})
watch(() => props.job.id, () => {
  isNearBottom.value = true
  if (view.value === '对话') scrollChatToBottom(true)
})
watch(roleFilter, () => {
  if (view.value === '对话') scrollChatToBottom(true)
})
onMounted(() => {
  if (view.value === '对话') scrollChatToBottom(true)
})
const pending = ref<Step[]>([])
const running = computed(() => ['planning', 'executing', 'reviewing', 'chatting'].includes(props.job.phase))
const queued = computed(() => props.job.phase === 'queued')
function canAssign(from: number, to: number) {
  return !props.job.groups || from === to || props.job.groups.some(g => g.workers.includes(from) && g.workers.includes(to))
}
const pendingNumbers = computed(() => props.job.steps.flatMap((step, i) => step.result ? [] : [i + 1]))
const finished = computed(() => ['cancelled', 'done'].includes(props.job.phase))
const editable = computed(() => !running.value && !queued.value && !finished.value && props.job.stage === 'executing')
const changed = computed(() => props.job.sources.filter(f => f.content !== (f.original ?? '')))
const completed = computed(() => props.job.steps.filter(s => s.result).length)
const progressOpen = ref(false)
const stepStatusLabels: Record<'pending' | 'running' | 'done' | 'failed', string> = {
  pending: '等待中',
  running: '进行中',
  done: '已完成',
  failed: '失败'
}
const activeStepSet = computed(() => new Set(props.job.activeSteps ?? []))
function stepStatus(step: Step, index: number): 'pending' | 'running' | 'done' | 'failed' {
  if (step.status) return step.status
  if (step.result) return 'done'
  if (activeStepSet.value.has(index) || (index === completed.value && props.job.phase === 'executing')) return 'running'
  return 'pending'
}
const stepStats = computed(() => {
  const list = props.job.steps
  let done = 0
  let run = 0
  let fail = 0
  list.forEach((s, i) => {
    const st = stepStatus(s, i)
    if (st === 'done') done++
    else if (st === 'running') run++
    else if (st === 'failed') fail++
  })
  const total = list.length
  const pctDone = total ? Math.round((done / total) * 100) : 0
  const pctRun = total ? Math.round((run / total) * 100) : 0
  const pctFail = total ? Math.round((fail / total) * 100) : 0
  return { total, done, running: run, failed: fail, pctDone, pctRun, pctFail }
})
const currentStepSummary = computed(() => {
  const runningList = props.job.steps
    .map((step, index) => ({ step, index }))
    .filter(({ step, index }) => stepStatus(step, index) === 'running')
  if (runningList.length === 1) {
    const { step, index } = runningList[0]
    const roleName = props.job.space.roles[step.role]?.name ?? `角色 ${step.role + 1}`
    return `当前 #${index + 1} · ${roleName}：${step.task}`
  }
  if (runningList.length > 1) {
    return `并行执行 ${runningList.length} 步（${runningList.map(item => `#${item.index + 1}`).join('、')}）`
  }
  if (stepStats.value.failed > 0) {
    return `${stepStats.value.failed} 步执行失败`
  }
  if (stepStats.value.total > 0 && stepStats.value.done === stepStats.value.total) {
    return `已完成全部 ${stepStats.value.total} 步`
  }
  return ''
})
watch(() => props.job.id, () => {
  progressOpen.value = false
})
watch(() => props.job.space.roles.map(r => r.engine).join('\n'), () => {
  selection.value = props.job.space.roles.map(r => r.engine)
  refresh.value = false
})
watch(() => props.job.phase, (phase, previous) => {
  if (phase === 'chatting' || previous === 'chatting') {
    view.value = '对话'
    if (previous) return
  }
  selection.value = props.job.space.roles.map(r => r.engine)
  refresh.value = false
  pending.value = props.job.steps.filter(s => !s.result).map(s => ({ ...s }))
  if (phase === 'question') view.value = '对话'
  if (phase === 'acceptance') view.value = direct.value ? '对话' : '变更'
  if (phase === 'approval') view.value = '看板'
}, { immediate: true })
function decide(action: Action) {
  emit('decide', {
    action, id: props.job.id, version: props.job.version, note: note.value,
    engines: action === 'continue' && refresh.value ? selection.value : undefined,
    assignments: editable.value && action === 'continue' ? pending.value : undefined
  })
}
watch(() => props.job.messages.length, () => { note.value = '' })
function diff(source: Source) {
  const before = source.original?.split('\n') ?? []
  const after = source.content.split('\n')
  let start = 0
  while (start < before.length && before[start] === after[start]) start++
  while (before.length > start && after.length > start && before.at(-1) === after.at(-1)) {
    before.pop()
    after.pop()
  }
  return ['@@ 第 ' + (start + 1) + ' 行 @@', ...before.slice(start).map(s => '- ' + s),
    ...after.slice(start).map(s => '+ ' + s)].join('\n')
}
</script>

<template>
  <article class="job-detail">
    <header>
      <h2>{{ standalone ? '独立对话' : '任务详情' }}</h2>
      <div class="row">
        <button type="button" @click="emit('new-task')">＋ 新建任务</button>
        <span role="status" class="badge" :class="{ 'is-running': running }">{{ labels[job.phase] }}</span>
      </div>
    </header>
    <p v-if="queued" class="notice" role="status">排队中：目标项目有前序直连或 Git 自动化任务正在处理，前序任务完成或取消后将自动开始执行。</p>
    <MarkdownContent v-if="!standalone" class="md-panel" :content="job.goal" compact />
    <div v-if="!finished && !running && !queued && job.space.roles.some(r => r.backup)" class="row">
      <template v-for="(role,i) in job.space.roles" :key="i">
        <button v-if="role.backup && role.backup !== role.engine && (!standalone || job.chatRole === i)"
          :disabled="busy || !engines.some(e => e.id === role.backup && e.available && (!direct || (standalone ? job.chatRole !== i : !isWorkerRole(job, i)) || role.readOnly || e.cli))"
          @click="emit('decide', { action: 'backup', role: i, id: job.id, version: job.version })">
          {{ exhausted.includes(role.engine) ? '额度耗尽 · ' : '' }}{{ role.name }} 切换至 {{ engines.find(e => e.id === role.backup)?.name || '不可用' }}
        </button>
      </template>
    </div>
    <p v-if="job.difficulty">任务难度 · {{ { simple: '简单', normal: '常规', complex: '复杂' }[job.difficulty] }}</p>
    <slot />
    <div v-if="direct && !isTipDismissed(`job.direct:${job.id}`)" class="notice notice-row">
      <span v-if="standalone">工作空间直连对话 · {{ job.space.projects[job.directProject!] }}。Agent 可直接读写项目代码并执行构建、Git 提交推送或部署命令。</span>
      <span v-else>项目直连 · {{ job.space.projects[job.directProject!] }}。文件修改即时生效，取消和重新规划都不会撤销修改。</span>
      <button type="button" class="tip-close" aria-label="关闭提示" @click="dismissTip(`job.direct:${job.id}`)">✕</button>
    </div>
    <div v-if="job.gitTask?.branch && (job.phase === 'done' || job.phase === 'acceptance') && !isTipDismissed(`job.git-done:${job.id}`)" class="notice notice-row">
      <span>分支提示：本次任务在分支 {{ job.gitTask.branch }} 上实现{{ job.gitTask.baseBranch ? '，请确认是否需要合并回 ' + job.gitTask.baseBranch + ' 分支' : '，请确认是否需要合并到目标分支' }}（可在工作空间「源代码管理」中查看或切换分支）。</span>
      <button type="button" class="tip-close" aria-label="关闭提示" @click="dismissTip(`job.git-done:${job.id}`)">✕</button>
    </div>
    <div v-else-if="job.gitTask?.branch && job.gitTask.autoSwitched && !isTipDismissed(`job.git-switch:${job.id}`)" class="notice notice-row">
      <span>分支提示：原工作区有未提交改动，已自动切换到分支 {{ job.gitTask.branch }}{{ job.gitTask.baseBranch ? '（原分支 ' + job.gitTask.baseBranch + '）' : '' }} 执行，完成后会提醒您确认是否合并。</span>
      <button type="button" class="tip-close" aria-label="关闭提示" @click="dismissTip(`job.git-switch:${job.id}`)">✕</button>
    </div>
    <div v-if="job.groups" class="row">
      <span v-if="hasTopCommander(job)" class="badge">总指挥 · {{ engines.find(e => e.id === job.space.roles[0].engine)?.name ?? job.space.roles[0].engine }}</span>
      <span v-else class="badge">直接指派</span>
      <span v-for="g in job.groups" :key="g.id" class="badge">{{ g.name }} · {{ g.workers.length + (g.lead != null ? 1 : 0) }} 人{{ g.lead == null ? ' · 纯执行' : '' }}</span>
    </div>
    <div v-if="!standalone" class="job-sticky-bar">
      <div class="job-sticky-top">
        <div class="job-sticky-info">
          <span class="badge" :class="{ 'is-running': running }">{{ labels[job.phase] }}</span>
          <span class="job-sticky-meta">
            {{ hasTopCommander(job) ? job.space.roles[0].name : hasJobLead(job) ? job.space.roles[0].name + '（直接指派）' : '直接指派团队' }}
            · {{ { manual: '手动', review: '半自动', auto: '全自动' }[job.mode] }}
            · 已完成 {{ stepStats.done }} / {{ stepStats.total }} 步
          </span>
          <span v-if="stepStats.running > 1" class="job-sticky-pill is-run">并行 {{ stepStats.running }}</span>
          <span v-if="stepStats.failed > 0" class="job-sticky-pill is-fail">失败 {{ stepStats.failed }}</span>
        </div>
        <button
          v-if="stepStats.total > 0"
          type="button"
          class="job-sticky-toggle"
          :aria-expanded="progressOpen"
          @click="progressOpen = !progressOpen"
        >
          {{ progressOpen ? '收起步骤 ▴' : '步骤进度 ▾' }}
        </button>
      </div>
      <p v-if="currentStepSummary" class="job-sticky-current">{{ currentStepSummary }}</p>
      <div
        v-if="stepStats.total > 0"
        class="job-progress-track"
        role="progressbar"
        :aria-label="'任务进度 ' + stepStats.done + '/' + stepStats.total"
        :aria-valuenow="stepStats.done"
        :aria-valuemin="0"
        :aria-valuemax="stepStats.total"
      >
        <span class="seg-done" :style="{ width: stepStats.pctDone + '%' }" />
        <span class="seg-run" :style="{ width: stepStats.pctRun + '%' }" />
        <span class="seg-fail" :style="{ width: stepStats.pctFail + '%' }" />
      </div>
      <ul v-if="progressOpen && stepStats.total > 0" class="job-sticky-steps">
        <li v-for="(step, i) in job.steps" :key="i" class="job-sticky-step" :data-status="stepStatus(step, i)">
          <span class="job-step-idx">#{{ i + 1 }}</span>
          <span class="job-step-role">{{ job.space.roles[step.role]?.name ?? `角色 ${step.role + 1}` }}</span>
          <span class="job-step-task">{{ step.task }}</span>
          <span class="job-step-state" :data-status="stepStatus(step, i)">{{ stepStatusLabels[stepStatus(step, i)] }}</span>
        </li>
      </ul>
      <nav class="job-tabs" aria-label="任务视图">
        <button v-for="v in views" :key="v" :aria-pressed="v === view" @click="view = v">{{ v }}{{ v === '变更' ? ' · ' + changed.length : '' }}</button>
      </nav>
    </div>
    <MarkdownContent v-if="job.plan" class="md-panel" :content="job.plan" />
    <MarkdownContent v-if="job.review" class="md-panel" :content="job.review" />
    <div v-if="view === '看板'" class="columns">
      <section v-for="(name, col) in ['待执行', '进行中', '已交付']" :key="name" class="lane">
        <h3>{{ name }}</h3>
        <template v-for="(step, i) in job.steps" :key="i">
          <details v-if="(step.result ? 2 : i === completed && job.phase === 'executing' ? 1 : 0) === col">
            <summary>#{{ i + 1 }} · {{ job.space.roles[step.role].name }}<br>{{ step.task }}</summary>
            <p v-if="step.contextRequest" role="status">等待主 Agent 补充上下文 · {{ step.contextRequest }}</p>
            <p v-if="step.brief">交接说明 · {{ step.brief }}</p>
            <p v-if="step.dependsOn?.length">引用步骤 · {{ step.dependsOn.join('、') }}</p>
            <p v-if="direct">项目直连 · 文件访问由本地程序权限决定</p>
            <template v-else-if="step.fileIds">
              <p>分配文件 · {{ step.fileIds.length }} 个，另附根目录规则</p>
              <p v-for="id in step.fileIds" :key="id">项目 {{ job.sources[id].project + 1 }} / {{ job.sources[id].path }}</p>
            </template>
            <p v-else>旧版步骤 · 全部授权文件</p>
            <MarkdownContent v-if="step.result" class="md-panel" :content="step.result" compact />
            <p v-else>尚无交付结果</p>
          </details>
        </template>
      </section>
    </div>
    <ol v-else-if="view === '流程图'" class="flow">
      <li v-if="hasJobLead(job)">{{ job.space.roles[0].name }} · 规划</li>
      <li v-else-if="job.groups?.some(g => g.lead != null)">各队指挥 · 拆分任务</li>
      <li v-for="(s,i) in job.steps" :key="i">
        {{ s.result ? '✓' : i + 1 }} · {{ job.space.roles[s.role].name }} · {{ s.task }}
      </li>
      <li v-if="hasJobLead(job)">{{ job.space.roles[0].name }} · 复核与验收</li>
      <li v-else>验收交付</li>
    </ol>
    <section v-else-if="view === '对话'" class="chat-view">
      <details v-if="job.messages.length" class="chat-handoff" open>
        <summary>团队交接与用户反馈 · {{ job.messages.length }}</summary>
        <div class="chat-handoff-list">
          <pre v-for="(item,i) in job.messages" :key="i">{{ item }}</pre>
        </div>
      </details>
      <div v-if="!standalone" class="chat-toolbar">
        <span class="chat-toolbar-label">历史消息</span>
        <select v-model="roleFilter" aria-label="按角色筛选历史消息">
          <option :value="-1">全部角色</option>
          <option v-for="(r,i) in job.space.roles" :key="i" :value="i">{{ r.name }}</option>
        </select>
      </div>
      <div v-if="!turns.length && !(job.chat && job.output)" class="chat-empty">暂无该角色的调用记录</div>
      <div v-else ref="chatScrollRef" class="chat-scroll" @scroll="onChatScroll">
        <div v-if="turns.length" class="chat-stream">
          <div v-for="(turn, i) in turns" :key="i" class="chat-turn">
            <div v-if="turn.question" class="chat-row chat-row--user">
              <div class="chat-bubble chat-bubble--user">{{ turn.question }}</div>
            </div>
            <div v-else class="chat-row chat-row--request">
              <span class="chat-request-tag">任务指令</span>
              <MarkdownContent class="chat-request-text" :content="turn.request" compact />
            </div>
            <div class="chat-row chat-row--assistant">
              <div class="chat-card">
                <div class="chat-card-head">
                  <div class="chat-author">
                    <span class="chat-avatar" aria-hidden="true">{{ (job.space.roles[turn.role]?.name || 'A').slice(0, 1) }}</span>
                    <strong class="chat-role">{{ job.space.roles[turn.role]?.name }}</strong>
                    <span class="chat-model-pill">{{ turn.name }}<template v-if="turn.model"> · {{ turn.model }}</template></span>
                  </div>
                  <div class="chat-meta-actions">
                    <time class="chat-time" :title="new Date(turn.at).toLocaleString()">{{ formatTime(turn.at) }}</time>
                    <button v-if="turn.answer" type="button" class="chat-icon-btn" @click="copyText(turn.answer, i)">
                      {{ copiedIndex === i ? '已复制' : '复制' }}
                    </button>
                  </div>
                </div>
                <MarkdownContent v-if="turn.answer" class="chat-answer" :content="turn.answer" />
                <div v-if="turn.error" role="alert" class="chat-error">
                  <span>{{ turn.error }}</span>
                  <button v-if="turn.question && !running && !queued" type="button" :disabled="busy" @click="send(turn.question, turn.role)">在原会话重试</button>
                </div>
                <details class="chat-prompt">
                  <summary>查看完整请求{{ turn.thread ? ' · Codex 会话 ' + turn.thread : '' }}</summary>
                  <pre class="chat-prompt-code">{{ turn.prompt }}</pre>
                </details>
              </div>
            </div>
          </div>
        </div>
        <div v-if="job.chat && job.output" class="chat-row chat-row--assistant">
          <div class="chat-card chat-card--streaming">
            <div class="chat-card-head">
              <div class="chat-author">
                <span class="chat-dot" aria-hidden="true" />
                <strong class="chat-role">{{ job.space.roles[job.chat.role]?.name }}</strong>
                <span class="chat-model-pill">正在回复…</span>
              </div>
            </div>
            <pre class="chat-stream-out">{{ job.output }}</pre>
          </div>
        </div>
        <p v-for="(pending, i) in job.pendingChats" :key="i">排队 {{ i + 1 }} · {{ job.space.roles[pending.role].name }} · {{ pending.text }}</p>
      </div>
      <form v-if="!queued" ref="composerFormRef" class="chat-composer" @submit.prevent="send(message, recipient)">
        <div v-if="!standalone" class="chat-composer-top">
          <span class="chat-composer-label">单独提问</span>
          <select v-model="recipient" aria-label="选择提问角色">
            <option v-for="(r,i) in job.space.roles" :key="i" :value="i">{{ r.name }} · {{ r.engine }}</option>
          </select>
        </div>
        <label :for="composerId" class="sr-only">发给 {{ recipientRole?.name }} · {{ recipientEngineName }}</label>
        <textarea
          :id="composerId"
          v-model.trim="message"
          class="chat-composer-input"
          required
          rows="3"
          :placeholder="standalone && direct ? '输入消息，让 Agent 在当前工作空间中修改代码、构建或部署…' : '输入消息，仅与该角色对话，不推进任务…'"
          @keydown="onComposerKeydown"
        />
        <div class="chat-composer-foot">
          <div class="chat-target">
            <span class="chat-target-dot" aria-hidden="true" />
            <span>发给 <strong>{{ recipientRole?.name }}</strong></span>
            <span class="chat-target-sep">·</span>
            <span class="chat-target-engine">{{ recipientEngineName }}</span>
          </div>
          <div class="chat-composer-actions">
            <span class="chat-shortcut">Enter 发送 · Shift + Enter 换行</span>
            <button type="submit" class="primary" :disabled="busy || !message.trim()">{{ running ? '加入队列' : '发送消息' }}</button>
          </div>
        </div>
      </form>
      <details v-if="standalone && (job.logs.length || job.output)" class="chat-logs">
        <summary>运行日志 · {{ job.logs.length }} 条</summary>
        <pre class="terminal">{{ job.logs.join('\n') }}{{ job.output ? '\n\n最近一次调用输出\n' + job.output : '' }}</pre>
      </details>
    </section>
    <pre v-else-if="view === '终端'" class="terminal">{{ job.logs.join('\n') }}{{ job.output ? '\n\n最近一次调用输出\n' + job.output : '' }}</pre>
    <p v-else-if="direct">直连工具直接修改项目，请在项目目录检查实际改动。执行报告见对话。</p>
    <section v-else>
      <p>{{ job.phase === 'done' ? '已写入的变更' : '预览变更，尚未写入' }} · {{ changed.length }} 个文件</p>
      <details v-for="file in changed" :key="file.project + file.path" open>
        <summary>{{ job.space.projects[file.project] }}/{{ file.path }}</summary>
        <pre>{{ diff(file) }}</pre>
      </details>
    </section>
    <details v-if="['paused','failed','checkpoint','approval'].includes(job.phase)">
      <summary>更换 Agent · 仅影响本次任务</summary>
      <div class="columns">
        <label v-for="(role, i) in job.space.roles" :key="i">{{ role.name }}
          <select v-model="selection[i]" @change="refresh = true">
            <option v-for="e in engines" :key="e.id" :value="e.id"
              :disabled="!e.available || (direct && isWorkerRole(job, i) && !role.readOnly && !e.cli)">{{ e.name }}</option>
          </select>
        </label>
      </div>
      <label class="check"><input v-model="refresh" type="checkbox">继续时应用所选 Agent 的最新配置</label>
    </details>
    <fieldset v-if="editable">
      <legend>调整剩余步骤与执行角色</legend>
      <div v-for="(step, i) in pending" :key="i" class="columns">
        <label>步骤 {{ pendingNumbers[i] }}<textarea v-model="step.task" rows="2"></textarea></label>
        <label>执行角色<select v-model="step.role">
          <option v-for="(role, j) in job.space.roles" :key="j" :value="j" :disabled="!isWorkerRole(job, j) || !canAssign(step.role, j)">{{ role.name }} · {{ role.engine }}</option>
        </select></label>
      </div>
    </fieldset>
    <div v-if="job.error" role="alert" class="job-error-banner">
      <strong>执行异常</strong>
      <p>{{ job.error }}</p>
    </div>
    <template v-if="!finished">
      <label v-if="!running && !queued && !standalone">{{ job.phase === 'question' ? '回答主 Agent 的问题' : '补充说明或返工要求' }}
        <textarea v-model.trim="note" rows="2"></textarea>
      </label>
      <div class="row job-actions">
        <button v-if="running" :disabled="busy" @click="decide('pause')">{{ job.chat ? '停止回复' : '暂停' }}</button>
        <template v-else-if="!standalone && !queued">
          <button v-if="job.phase === 'acceptance'" class="primary" :disabled="busy" @click="decide('accept')">
            {{ changed.length ? '验收并写入 ' + changed.length + ' 个文件' : '确认验收' }}
          </button>
          <button v-else class="primary" :disabled="busy || (job.phase === 'question' && !note)" @click="decide('continue')">
            {{ job.phase === 'approval' ? '批准并执行' : job.phase === 'failed' ? '接续会话并重试' : '继续' }}
          </button>
          <button v-if="job.phase !== 'question'" :disabled="busy || !note" @click="decide('revise')">丢弃草稿并重新规划</button>
        </template>
        <button :disabled="busy" @click="decide('cancel')">{{ standalone ? '结束对话' : '取消任务' }}</button>
      </div>
    </template>
    <div v-else class="row job-actions">
      <button v-if="!removing" @click="removing = true">删除历史记录</button>
      <template v-else>
        <p>删除本地任务、对话和文件快照，保留项目文件和 CLI 自身的会话记录。</p>
        <button :disabled="busy" @click="decide('remove')">确认删除</button>
        <button @click="removing = false">保留记录</button>
      </template>
    </div>
  </article>
</template>

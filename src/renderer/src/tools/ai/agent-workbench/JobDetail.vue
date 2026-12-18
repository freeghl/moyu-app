<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { Action, Decision, EngineOption, Job, Source, Step } from '@shared/agent'
import { labels } from './labels'

const props = defineProps<{ job: Job; busy: boolean; engines: EngineOption[] }>()
const selection = ref<string[]>([])
const direct = computed(() => props.job.directProject != null)
const refresh = ref(false)
const emit = defineEmits<{ decide: [decision: Decision] }>()
const note = ref('')
const removing = ref(false)
const views = ['看板', '流程图', '对话', '终端', '变更']
const view = ref(views[0])
function canAssign(from: number, to: number) {
  return !props.job.groups || from === to || props.job.groups.some(g => g.workers.includes(from) && g.workers.includes(to))
}
const pending = ref<Step[]>([])
const pendingNumbers = computed(() => props.job.steps.flatMap((step, i) => step.result ? [] : [i + 1]))
const running = computed(() => ['planning', 'executing', 'reviewing'].includes(props.job.phase))
const finished = computed(() => ['cancelled', 'done'].includes(props.job.phase))
const editable = computed(() => !running.value && !finished.value && props.job.stage === 'executing')
const changed = computed(() => props.job.sources.filter(f => f.content !== (f.original ?? '')))
const completed = computed(() => props.job.steps.filter(s => s.result).length)
watch(() => props.job.phase, phase => {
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
  <article>
    <header><h2>任务详情</h2><span role="status" class="badge">{{ labels[job.phase] }}</span></header>
    <pre>{{ job.goal }}</pre>
    <slot />
    <p v-if="direct" class="notice">项目直连 · {{ job.space.projects[job.directProject!] }}。文件修改即时生效，取消和重新规划都不会撤销修改。</p>
    <div v-if="job.groups" class="row">
      <span class="badge">{{ engines.find(e => e.id === job.space.roles[0].engine)?.name ?? job.space.roles[0].engine }}</span>
      <span v-for="g in job.groups" :key="g.id" class="badge">{{ g.name }} · {{ g.workers.length + 1 }} 人</span>
    </div>
    <p>{{ job.space.roles[0].name }} · {{ { manual: '手动', review: '半自动', auto: '全自动' }[job.mode] }} · 已完成 {{ completed }} / {{ job.steps.length }} 步</p>
    <progress v-if="job.steps.length" :value="completed" :max="job.steps.length" aria-label="任务进度" />
    <pre v-if="job.plan">{{ job.plan }}</pre>
    <pre v-if="job.review">{{ job.review }}</pre>
    <p v-if="job.error" role="alert" class="warn">{{ job.error }}</p>
    <nav class="row" aria-label="任务视图">
      <button v-for="v in views" :key="v" :aria-pressed="v === view" @click="view = v">{{ v }}{{ v === '变更' ? ' · ' + changed.length : '' }}</button>
    </nav>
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
            <pre>{{ step.result || '尚无交付结果' }}</pre>
          </details>
        </template>
      </section>
    </div>
    <ol v-else-if="view === '流程图'" class="flow">
      <li>主 Agent · 规划</li>
      <li v-for="(s,i) in job.steps" :key="i">
        {{ s.result ? '✓' : i + 1 }} · {{ job.space.roles[s.role].name }} · {{ s.task }}
      </li>
      <li>主 Agent · 复核与验收</li>
    </ol>
    <section v-else-if="view === '对话'">
      <p v-if="!job.messages.length">暂无交接消息</p>
      <pre v-for="(message,i) in job.messages" :key="i">{{ message }}</pre>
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
              :disabled="!e.available || (direct && i > 0 && !role.readOnly && !e.cli)">{{ e.name }}</option>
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
          <option v-for="(role, j) in job.space.roles.slice(1)" :key="j" :value="j + 1" :disabled="!canAssign(step.role, j + 1)">{{ role.name }} · {{ role.engine }}</option>
        </select></label>
      </div>
    </fieldset>
    <template v-if="!finished">
      <label v-if="!running">{{ job.phase === 'question' ? '回答主 Agent 的问题' : '补充说明或返工要求' }}
        <textarea v-model.trim="note" rows="2"></textarea>
      </label>
      <div class="row">
        <button v-if="running" :disabled="busy" @click="decide('pause')">暂停</button>
        <template v-else>
          <button v-if="job.phase === 'acceptance'" class="primary" :disabled="busy" @click="decide('accept')">
            {{ changed.length ? '验收并写入 ' + changed.length + ' 个文件' : '确认验收' }}
          </button>
          <button v-else class="primary" :disabled="busy || (job.phase === 'question' && !note)" @click="decide('continue')">
            {{ job.phase === 'approval' ? '批准并执行' : job.phase === 'failed' ? '重试当前阶段' : '继续' }}
          </button>
          <button v-if="job.phase !== 'question'" :disabled="busy || !note" @click="decide('revise')">丢弃草稿并重新规划</button>
        </template>
        <button :disabled="busy" @click="decide('cancel')">取消任务</button>
      </div>
    </template>
    <div v-else class="row">
      <button v-if="!removing" @click="removing = true">删除历史记录</button>
      <template v-else>
        <p>删除本地任务、对话和文件快照，保留项目文件。</p>
        <button :disabled="busy" @click="decide('remove')">确认删除</button>
        <button @click="removing = false">保留记录</button>
      </template>
    </div>
  </article>
</template>

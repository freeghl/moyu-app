<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { AgentState, EngineOption } from '@shared/agent'
import { byAgent, since, sum } from './usage'

const props = defineProps<{
  state: AgentState
  spaceId: string
  engines: EngineOption[]
  today: number
  jobId?: string
  overview?: boolean
}>()
const space = ref(props.spaceId)
const task = ref(props.jobId ?? '')
const days = ref(0)
watch(() => props.spaceId, id => { space.value = id })
watch(space, () => { task.value = '' })
const jobs = computed(() => props.state.jobs.filter(j => !space.value || j.space.id === space.value))
const calls = computed(() => {
  const start = since(days.value, new Date(props.today))
  return (props.state.calls ?? []).filter(c => (!space.value || c.spaceId === space.value)
    && (!task.value || c.jobId === task.value) && c.at >= start)
})
const rows = computed(() => byAgent(calls.value))
const total = computed(() => sum(calls.value))
const active = computed(() => jobs.value.filter(j => ['planning','executing','reviewing'].includes(j.phase)).length)
</script>

<template>
  <div v-if="overview" class="metrics">
    <div><small>今日 Token</small><strong>{{ sum(calls.filter(c => c.at >= today)).text }}</strong></div>
    <div><small>累计 Token</small><strong>{{ total.text }}</strong></div>
    <div><small>运行中任务</small><strong>{{ active }}</strong></div>
  </div>
  <section v-else>
    <template v-if="!jobId">
      <header><h2>用量统计</h2><span class="badge">{{ calls.length }} 次调用</span></header>
      <div class="columns">
        <label>工作空间<select v-model="space">
          <option value="">全部工作空间</option>
          <option v-for="s in state.spaces" :key="s.id" :value="s.id">{{ s.name }}</option>
        </select></label>
        <label>任务<select v-model="task">
          <option value="">全部任务</option>
          <option v-for="j in jobs" :key="j.id" :value="j.id">{{ new Date(j.created).toLocaleString() }} · {{ j.goal.slice(0, 60) }}</option>
        </select></label>
        <label>时间范围<select v-model="days">
          <option :value="0">全部时间</option><option :value="1">今日</option>
          <option :value="7">近 7 天</option><option :value="30">近 30 天</option>
        </select></label>
      </div>
    </template>
    <div v-if="calls.length" class="metrics">
      <div><small>输入 Token</small><strong>{{ sum(calls, 'input').text }}</strong></div>
      <div><small>输出 Token</small><strong>{{ sum(calls, 'output').text }}</strong></div>
      <div><small>总 Token</small><strong>{{ total.text }}</strong></div>
    </div>
    <div v-if="rows.length" class="usage-table" role="region" aria-label="各 Agent 的 Token 用量" tabindex="0">
      <table>
        <thead><tr><th>Agent / 运行方式</th><th>输入</th><th>输出</th><th>总 Token</th><th>调用次数</th></tr></thead>
        <tbody>
          <tr v-for="row in rows" :key="row.key">
            <th scope="row">{{ row.agent.name }}
              <small v-if="!space">{{ state.spaces.find(s => s.id === row.agent.spaceId)?.name }}</small>
              <small>{{ row.agent.role ? '执行 ' + row.agent.role : '主控' }} ·
                {{ engines.find(e => e.id === row.agent.engine)?.name ?? row.agent.engineName }}</small>
            </th>
            <td>{{ row.input }}</td><td>{{ row.output }}</td><td><strong>{{ row.total.text }}</strong></td><td>{{ row.count }}</td>
          </tr>
        </tbody>
      </table>
    </div>
    <p v-else>暂无调用记录。旧任务没有记录的用量无法补算。</p>
    <p v-if="total.missing">{{ total.missing }} 次调用尚未返回总用量。≥ 表示仅汇总已知部分。</p>
    <p v-if="!jobId">按本地调用时间统计。删除任务后，用量仍计入工作空间累计值。</p>
  </section>
</template>

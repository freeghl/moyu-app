<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import type { AgentModel, AgentCliStatus, AgentEngine, AgentState, AgentSubscription, SubscriptionProvider } from '@shared/agent'
import { blankEngine, templates } from '@shared/agentEngines'
import { useAiStore } from '@/stores/aiStore'
import { useAi } from '@/utils/useAi'

const props = defineProps<{ state: AgentState }>()
const api = window.api!.agents
const ai = useAiStore()
const { openConfig } = useAi()
const draft = ref<AgentEngine>()
const args = ref('')
const vars = ref('')
const status = ref('')
const failed = ref(false)
const busy = ref(false)
const removing = ref('')
const kinds = { cli: '本地 CLI', api: '全局 API', http: '自定义 HTTP' }
const profile = computed(() => ai.enabledProfiles.find(p => p.id === draft.value?.profile))

const catalog = ref<Record<string, AgentModel[]>>({})
const checks = ref<Record<string, AgentCliStatus | undefined>>({})
const loginCommands: Record<string, string> = { codex: 'codex login', agy: 'agy login', claude: 'claude auth login' }
function detectCli() {
  checks.value = {}
  catalog.value = {}
  const current = checks.value
  for (const item of templates) {
    if (!props.state.available.includes(item.id)) continue
    if (item.id === 'agy' || item.id === 'opencode') {
      catalog.value[item.id] = []
      api.catalog(item.id).then(result => {
        if (current !== checks.value) return
        current[item.id] = result.status
        catalog.value[item.id] = result.models
      }).catch(() => { current[item.id] = {} })
      continue
    }
    api.cliStatus(item.id).catch(() => ({})).then(result => {
      current[item.id] = result
    })
  }
}

const subscriptions = ref<{
  id: SubscriptionProvider; name: string; loading: boolean; data?: AgentSubscription; updated?: string
}[]>([
  { id: 'codex', name: 'Codex', loading: false },
  { id: 'agy', name: 'Antigravity', loading: false }
])
function modelList(id: string) {
  return catalog.value[id] ?? []
}
const resetTime = new Intl.DateTimeFormat('zh-CN', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })
const percent = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 1 })
function refreshSubscriptions() {
  for (const item of subscriptions.value) {
    if (item.loading) continue
    item.loading = true
    const request = item.id === 'codex' ? api.catalog('codex').then(result => {
      catalog.value.codex = result.models
      return result.subscription!
    }) : api.subscription(item.id)
    request.then(data => {
      item.data = data
      item.updated = new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
    }).catch(() => {
      if (item.id === 'codex') catalog.value.codex = []
      item.data = { windows: [], error: '查询失败，请重试' }
    }).finally(() => { item.loading = false })
  }
}
let timer: number
const list = ref<HTMLElement>()
onMounted(() => {
  detectCli()
  refreshSubscriptions()
  timer = window.setInterval(() => {
    if (!document.hidden && list.value?.getClientRects().length) {
      detectCli()
      refreshSubscriptions()
    }
  }, 300000)
})
onUnmounted(() => window.clearInterval(timer))

function edit(source = blankEngine(), copy = false) {
  draft.value = JSON.parse(JSON.stringify(source))
  if (copy) {
    draft.value!.id = ''
    draft.value!.name += ' 副本'
  }
  args.value = source.args.map(a => a || '""').join('\n')
  vars.value = source.env.join('\n')
  status.value = removing.value = ''
}
function current() {
  return JSON.parse(JSON.stringify({
    ...draft.value, args: args.value.split('\n').filter(Boolean).map(a => a === '""' ? '' : a),
    env: vars.value.split('\n').map(v => v.trim()).filter(Boolean)
  }))
}
async function manage(action: Parameters<typeof api.configure>[0], config?: AgentEngine) {
  if (busy.value) return
  busy.value = true
  failed.value = false
  status.value = action === 'test' ? '测试中，最多等待 60 秒…' : ''
  try {
    const result = await api.configure(action, config ? JSON.parse(JSON.stringify(config)) : draft.value ? current() : undefined)
    if (action === 'scan') {
      detectCli()
      refreshSubscriptions()
    }
    if (typeof result === 'string') {
      status.value = result
      if (action === 'save') draft.value = undefined
    } else {
      edit(result)
      status.value = '已导入为草稿。请检查程序、参数与请求体，重新选择全局配置后再保存。'
    }
    removing.value = ''
  } catch (e) {
    status.value = String(e)
    failed.value = true
  } finally { busy.value = false }
}
async function browse() {
  try {
    const [file] = await api.pick('program')
    if (file && draft.value) draft.value.command = file
  } catch (e) { status.value = String(e); failed.value = true }
}
</script>

<template>
  <article>
    <header>
      <h2>{{ draft ? draft.id ? '编辑运行配置' : '添加 Agent' : 'Agent 管理' }}</h2>
      <div v-if="!draft" class="row">
        <button :disabled="busy" @click="manage('scan')">重新检测</button>
        <button :disabled="busy" @click="manage('import')">导入 JSON</button>
        <button class="primary" :disabled="busy" @click="edit()">＋ 添加 Agent</button>
      </div>
      <button v-else :disabled="busy" @click="draft = undefined; status = ''">返回列表</button>
    </header>
    <p v-if="status" role="status" :class="failed ? 'warn' : 'notice'">{{ status }}</p>
    <form v-if="draft" aria-label="运行配置" @submit.prevent="manage('save')">
      <div class="columns">
        <label>名称<input v-model.trim="draft.name" placeholder="例如，团队代码助手" required maxlength="60"></label>
        <label>类型<select v-model="draft.kind" @change="draft.output = 'text'; draft.field = ''">
          <option v-for="(label,key) in kinds" :key="key" :value="key">{{ label }}</option>
        </select></label>
      </div>
      <fieldset v-if="draft.kind === 'cli'">
        <legend>程序与参数</legend>
        <label>可执行文件或 PATH 中的命令
          <input v-model.trim="draft.command" required placeholder="例如，codex 或 D:\tools\agent.exe">
        </label>
        <div class="row"><button type="button" @click="browse">浏览本机</button><p>支持原生程序及常见 npm .cmd 启动器</p></div>
        <label>输入方式<select v-model="draft.input">
          <option value="stdin">标准输入（推荐）</option><option value="argument">启动参数中的 {prompt}</option>
          <option value="agy">Antigravity 流式 JSON</option>
        </select></label>
        <label>启动参数 · 每行一个，空参数填 ""<textarea v-model="args" rows="5" spellcheck="false" placeholder="exec&#10;--json&#10;-"></textarea></label>
        <p>{prompt} 代表任务全文，{cwd} 代表工作目录，{output} 让工作台从临时结果文件读取回复。参数输入可能在进程列表中暴露任务内容。</p>
        <label>环境变量 · 继承系统环境，每行填变量名或映射<textarea v-model="vars" rows="2" placeholder="HTTP_PROXY&#10;AGENT_TOKEN&lt;-MY_TEAM_TOKEN"></textarea></label>
        <p>用「目标变量&lt;-来源变量」映射系统变量。模型名称可按程序要求在启动参数中指定。自定义 CLI 在直连模式下沿用这些参数，请检查读写权限。</p>
      </fieldset>
      <fieldset v-else>
        <legend>模型与连接</legend>
        <label>全局 AI 配置<select v-model="draft.profile" required>
          <option value="" disabled>选择已启用的配置</option>
          <option v-for="p in ai.enabledProfiles" :key="p.id" :value="p.id">{{ p.name }} · {{ p.model }}</option>
        </select></label>
        <div><button type="button" @click="openConfig">打开 AI 模型配置</button></div>
        <template v-if="draft.kind === 'http'">
          <p>POST 到全局配置中的原始地址，沿用其请求头和认证信息。请使用专门的接口配置。</p>
          <code>{{ profile?.baseUrl }}</code>
          <label>JSON 请求体 · 用 {prompt} 插入任务全文<textarea v-model="draft.body" required rows="5" spellcheck="false"></textarea></label>
        </template>
      </fieldset>
      <fieldset>
        <legend>输出协议</legend>
        <label>响应格式<select v-model="draft.output">
          <option value="text">原始回复</option>
          <option value="json">提取 JSON 字段</option>
          <option value="stream">{{ draft.kind === 'cli' ? '流式 JSON Lines' : '流式 SSE' }}</option>
        </select></label>
        <label v-if="draft.output === 'json' || (draft.output === 'stream' && draft.kind !== 'api')">结果字段路径
          <input v-model.trim="draft.field" :required="draft.output === 'json'" placeholder="例如 result 或 choices.0.delta.content">
        </label>
        <p>规划、复核及预览执行需要工具按提示返回工作台 JSON。外层有包装时，请填入实际回复的字段路径。</p>
      </fieldset>
      <p>仅使用可信程序。测试会实际启动程序或请求模型，可能产生费用。请勿在参数和请求体中填写密钥。</p>
      <div class="row">
        <button class="primary" :disabled="busy">保存配置</button>
        <button type="button" :disabled="busy" @click="manage('test')">测试调用</button>
        <button type="button" :disabled="busy" @click="manage('export')">导出 JSON</button>
      </div>
      <p v-if="status" :class="{ warn: failed }">{{ status }}</p>
    </form>
    <template v-else>
      <h3>我的配置 · {{ state.engines.length }}</h3>
      <p v-if="!state.engines.length">添加自定义运行方式，或复制下方模板。保存后可在团队管理中分配给任意角色。</p>
      <section v-for="item in state.engines" :key="item.id" class="lane engine-row">
        <div>
          <div class="row"><strong>{{ item.name }}</strong><small>{{ kinds[item.kind] }}</small></div>
          <code>{{ item.kind === 'cli' ? item.command : ai.enabledProfiles.find(p => p.id === item.profile)?.name || '配置已停用' }}</code>
          <p v-if="item.kind === 'cli' && !state.available.includes(item.id)" class="warn">未找到程序</p>
        </div>
        <div class="row">
          <button :disabled="busy" @click="manage('test',item)">测试调用</button>
          <button @click="edit(item)">编辑</button><button @click="edit(item,true)">复制</button>
          <button @click="manage('export',item)">导出</button>
          <button v-if="removing !== item.id" @click="removing = item.id">删除</button>
          <template v-else><button @click="manage('remove',item)">确认删除</button><button @click="removing = ''">取消</button></template>
        </div>
      </section>
      <h3>本地 CLI 模板</h3>
      <div class="columns templates">
        <section v-for="item in templates" :key="item.id" class="lane">
          <div class="row"><strong>{{ item.name }}</strong><small v-if="checks[item.id]?.version">v{{ checks[item.id]?.version }}</small></div>
          <p v-if="!state.available.includes(item.id)">未找到程序</p>
          <p v-else-if="!checks[item.id]">正在检测…</p>
          <p v-else-if="checks[item.id]?.loggedIn === false" class="warn">未登录 · <code>{{ loginCommands[item.id] }}</code></p>
          <p v-else-if="checks[item.id]?.loggedIn" class="detected">已登录</p>
          <p v-else-if="!checks[item.id]?.version">已找到程序，版本检测失败</p>
          <p v-else>已安装 · 登录状态未知</p>
          <details v-if="modelList(item.id).length">
            <summary>模型列表 · {{ modelList(item.id).length }}</summary>
            <div class="model-list">
              <div v-for="model in modelList(item.id)" :key="model.id">
                <span>{{ model.name }}{{ model.default ? '（默认）' : '' }}</span>
                <small v-if="model.efforts.length">{{ model.efforts.join(' / ') }}</small>
              </div>
            </div>
          </details>
          <small v-else-if="item.id === 'codex' && checks.codex?.loggedIn">
            {{ subscriptions.some(s => s.id === 'codex' && s.loading) ? '正在读取模型…' : '已登录，未获取到模型。请重新检测或检查 CLI 版本。' }}
          </small>
          <button @click="edit(item,true)">复制并自定义</button>
        </section>
      </div>
      <header ref="list">
        <h3>订阅用量</h3>
        <button :disabled="subscriptions.some(s => s.loading)" @click="refreshSubscriptions">刷新用量</button>
      </header>
      <div class="columns" aria-live="polite">
        <section v-for="item in subscriptions" :key="item.id" class="lane subscription">
          <div class="row">
            <strong>{{ item.name }}</strong>
            <span v-if="item.data?.plan" class="badge">{{ item.data.plan }}</span>
            <small v-if="item.loading">查询中…</small>
            <small v-else-if="item.data?.windows.length">{{ item.updated }} 更新</small>
          </div>
          <p v-if="!item.loading && !item.data?.windows.length">{{ item.data?.error || '当前账号未返回订阅额度' }}</p>
          <div v-for="(quota, i) in item.data?.windows" :key="i">
            <div class="row">
              <span>{{ quota.label }}</span>
              <strong>剩余 {{ percent.format(quota.remaining) }}%</strong>
            </div>
            <progress :aria-label="quota.label + '剩余额度'" :value="quota.remaining" max="100" />
            <small v-if="quota.resetsAt">{{ resetTime.format(quota.resetsAt) }} 重置</small>
          </div>
        </section>
      </div>
      <header><h3>全局 API · {{ ai.enabledProfiles.length }}</h3><button @click="openConfig">管理模型</button></header>
      <p>已启用的模型可直接分配给角色。</p>
      <div class="row"><span v-for="p in ai.enabledProfiles" :key="p.id" class="badge">{{ p.name }} · {{ p.model }}</span></div>
    </template>
  </article>
</template>

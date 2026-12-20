<script setup lang="ts">
import type { AgentRole, AgentState, AgentTeam, EngineOption, SubscriptionItem } from '@shared/agent'
import ModelPicker from './ModelPicker.vue'
import EngineManager from './EngineManager.vue'

defineProps<{
  state: AgentState
  teams: AgentTeam[]
  engines: EngineOption[]
  subscriptions: SubscriptionItem[]
  draft: AgentTeam
  removing: boolean
  busy: boolean
  available: (id: string) => boolean
}>()

const subTab = defineModel<'teams' | 'engines'>('subTab', { default: 'teams' })
const removingModel = defineModel<boolean>('removingModel', { default: false })

const emit = defineEmits<{
  'edit-team': [team?: AgentTeam]
  'save-team': [action: 'join' | 'save' | 'remove']
  'pick-skill': [role: AgentRole]
  swap: [role: AgentRole]
  'open-config': []
  refresh: []
}>()
</script>

<template>
  <section class="team-hub">
    <div class="sub-tabs" role="tablist" aria-label="团队与引擎">
      <button type="button" role="tab" :aria-selected="subTab === 'teams'" :aria-pressed="subTab === 'teams'" @click="subTab = 'teams'">
        团队管理 · {{ teams.length }}
      </button>
      <button type="button" role="tab" :aria-selected="subTab === 'engines'" :aria-pressed="subTab === 'engines'" @click="subTab = 'engines'">
        Agent 引擎 · {{ state.engines.length }}
      </button>
    </div>

    <EngineManager
      v-if="subTab === 'engines'"
      :state="state"
      :subscriptions="subscriptions"
      @refresh="emit('refresh')"
    />

    <form v-else aria-label="团队管理" @submit.prevent="emit('save-team', ($event.submitter as HTMLButtonElement)?.value === 'save' ? 'save' : 'join')">
      <header>
        <h2>团队管理</h2>
        <button type="button" @click="subTab = 'engines'">管理运行方式</button>
      </header>
      <p>团队可跨工作空间复用。每队由一名指挥拆分任务并汇报结果，至少配置一名执行成员。</p>
      <div class="row">
        <button v-for="t in teams" :key="t.id" type="button" :aria-pressed="draft.id === t.id"
          @click="emit('edit-team', t)">{{ t.name }} · {{ t.roles.length }} 人</button>
        <button type="button" @click="emit('edit-team')">＋ 新建团队</button>
      </div>
      <label>团队名称（必填）<input v-model.trim="draft.name" name="teamName" required maxlength="60" placeholder="例如，后端团队"></label>
      <header>
        <h2>团队成员</h2>
        <button type="button" @click="draft.roles.push({ name: '', prompt: '', skill: '', engine: 'codex' })">＋ 添加角色</button>
      </header>
      <fieldset v-for="(role, i) in draft.roles" :key="i">
        <legend>{{ i === 0 ? '团队指挥 · 只读' : '执行 Agent ' + i }}</legend>
        <div class="columns">
          <label>角色名称<input v-model.trim="role.name" required></label>
          <label>运行方式<select v-model="role.engine" required @change="role.choice = undefined; role.backup === role.engine && (role.backup = '')">
            <option v-for="e in engines" :key="e.id" :value="e.id" :disabled="!e.available">{{ e.name }}</option>
          </select></label>
          <ModelPicker v-model="role.choice" :engine="role.engine" />
        </div>
        <div class="columns">
          <label>备用 Agent<select :value="role.backup || ''" @change="role.backup = ($event.target as HTMLSelectElement).value">
            <option value="">不指定</option>
            <option v-for="e in engines.filter(e => e.id !== role.engine)" :key="e.id" :value="e.id" :disabled="!e.available">{{ e.name }}</option>
          </select></label>
          <button v-if="role.backup" type="button" @click="emit('swap', role)">互换主备 · 保存后生效</button>
        </div>
        <label>职责与提示词<textarea v-model="role.prompt" rows="2"></textarea></label>
        <label v-if="i" class="check"><input v-model="role.readOnly" type="checkbox">只读角色，仅允许提交分析和交接消息</label>
        <details>
          <summary>高级设置 · 技能文档{{ role.skill ? '（已配置）' : '（可选）' }}</summary>
          <section>
            <p>用技能文档补充这个角色的工作步骤和规范。执行任务时，文档正文会随提示词一起发送给模型。</p>
            <div class="row">
              <button type="button" @click="emit('pick-skill', role)">导入技能文档</button>
              <small>请选择不超过 32 KB 的 SKILL.md。再次导入会替换当前内容。</small>
            </div>
            <label v-if="role.skill">技能内容<textarea v-model="role.skill" rows="4"></textarea></label>
          </section>
        </details>
        <div class="row">
          <button type="button" @click="draft.roles.push({ ...role, name: role.name + ' 副本' })">复制为执行角色</button>
          <button v-if="i && draft.roles.length > 2" type="button" @click="draft.roles.splice(i, 1)">移除角色</button>
        </div>
      </fieldset>
      <p v-if="draft.roles.some(r => !available(r.engine))">未检测到部分引擎。可改选全局 AI 模型，或安装对应 CLI 并重启应用。</p>

      <div class="row">
        <button class="primary" :disabled="busy">保存并加入本次任务</button>
        <button type="submit" value="save" :disabled="busy">保存并新建下一个团队</button>
        <template v-if="teams.some(t => t.id === draft.id)">
          <button v-if="!removing && !removingModel" type="button" @click="removingModel = true">删除团队</button>
          <template v-else>
            <span>从所有工作空间移除？历史任务保留。</span>
            <button type="button" :disabled="busy" @click="emit('save-team', 'remove')">确认删除</button>
            <button type="button" @click="removingModel = false">取消</button>
          </template>
        </template>
        <button type="button" @click="emit('open-config')">AI 模型配置</button>
      </div>
    </form>
  </section>
</template>

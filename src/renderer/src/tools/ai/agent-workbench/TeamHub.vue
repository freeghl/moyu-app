<script setup lang="ts">
import type { AgentRole, AgentState, AgentTeam, EngineOption, SubscriptionItem } from '@shared/agent'
import ModelPicker from './ModelPicker.vue'
import EngineManager from './EngineManager.vue'

const props = defineProps<{
  state: AgentState
  teams: AgentTeam[]
  engines: EngineOption[]
  subscriptions: SubscriptionItem[]
  draft: AgentTeam
  removing: boolean
  busy: boolean
  available: (id: string) => boolean
}>()

function toggleLead(checked: boolean) {
  props.draft.hasLead = checked
  if (checked && props.draft.roles.length < 2) {
    props.draft.roles.unshift({ name: '技术负责人', engine: 'claude', prompt: '分配队内任务，核对并汇报交付结果' })
  }
}

const subTab = defineModel<'teams' | 'engines'>('subTab', { default: 'teams' })
const removingModel = defineModel<boolean>('removingModel', { default: false })

const emit = defineEmits<{
  'edit-team': [team?: AgentTeam]
  'save-team': [action: 'join' | 'save' | 'remove']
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

    <form v-else class="team-form" aria-label="团队管理" @submit.prevent="emit('save-team', ($event.submitter as HTMLButtonElement)?.value === 'save' ? 'save' : 'join')">
      <header>
        <h2>团队管理</h2>
        <button type="button" @click="subTab = 'engines'">管理运行方式</button>
      </header>
      <p>团队可跨工作空间复用。支持「带指挥团队」（由首名成员拆分并汇报）和「纯执行团队」（直接由总指挥分配任务给成员执行）。</p>
      <div class="team-pills">
        <button v-for="t in teams" :key="t.id" type="button" :aria-pressed="draft.id === t.id"
          @click="emit('edit-team', t)">{{ t.name }} · {{ t.roles.length }} 人{{ t.hasLead === false ? ' · 纯执行' : '' }}</button>
        <button type="button" class="btn-dashed" @click="emit('edit-team')">＋ 新建团队</button>
      </div>
      <div class="form-card">
        <label>团队名称（必填）<input v-model.trim="draft.name" name="teamName" required maxlength="60" placeholder="例如，后端团队"></label>
        <label class="check">
          <input type="checkbox" :checked="draft.hasLead !== false" @change="toggleLead(($event.target as HTMLInputElement).checked)">
          包含团队指挥（首名角色只读，负责拆分任务并汇总汇报；取消勾选则为纯执行团队）
        </label>
      </div>
      <div class="section-head">
        <h3>团队成员</h3>
        <span class="badge">{{ draft.roles.length }} 人</span>
        <button type="button" class="btn-dashed section-head-action" @click="draft.roles.push({ name: '', prompt: '', engine: 'codex' })">＋ 添加角色</button>
      </div>
      <div v-for="(role, i) in draft.roles" :key="i" class="role-card">
        <div class="role-card-head">
          <div class="role-card-title">
            <span class="role-badge" :class="{ 'is-lead': draft.hasLead !== false && i === 0 }">{{ draft.hasLead !== false && i === 0 ? '团队指挥 · 只读' : '执行 Agent ' + (draft.hasLead === false ? i + 1 : i) }}</span>
            <strong v-if="role.name">{{ role.name }}</strong>
          </div>
          <div class="role-card-actions">
            <button type="button" class="btn-ghost" @click="draft.roles.push({ ...role, name: role.name + ' 副本' })">复制</button>
            <button v-if="(draft.hasLead === false && draft.roles.length > 1) || (draft.hasLead !== false && i > 0 && draft.roles.length > 2)" type="button" class="btn-ghost btn-danger-ghost" @click="draft.roles.splice(i, 1)">移除</button>
          </div>
        </div>
        <div class="columns">
          <label>角色名称<input v-model.trim="role.name" required></label>
          <label>运行方式<select v-model="role.engine" required @change="role.choice = undefined; role.backup === role.engine && (role.backup = '')">
            <option v-for="e in engines" :key="e.id" :value="e.id" :disabled="!e.available">{{ e.name }}</option>
          </select></label>
          <ModelPicker v-model="role.choice" :engine="role.engine" />
        </div>
        <div class="backup-row">
          <label>备用 Agent<select :value="role.backup || ''" @change="role.backup = ($event.target as HTMLSelectElement).value">
            <option value="">不指定</option>
            <option v-for="e in engines.filter(e => e.id !== role.engine)" :key="e.id" :value="e.id" :disabled="!e.available">{{ e.name }}</option>
          </select></label>
          <button v-if="role.backup" type="button" @click="emit('swap', role)">互换主备 · 保存后生效</button>
        </div>
        <label>职责与提示词<textarea v-model="role.prompt" rows="2" class="auto-textarea" placeholder="描述该角色的职责、输出规范或边界…" /></label>
        <label v-if="draft.hasLead === false || i > 0" class="check"><input v-model="role.readOnly" type="checkbox">只读角色，仅允许提交分析和交接消息</label>
      </div>
      <p v-if="draft.roles.some(r => !available(r.engine))" class="notice">未检测到部分引擎。可改选全局 AI 模型，或安装对应 CLI 并重启应用。</p>

      <div class="form-actions">
        <div class="row">
          <button class="primary" :disabled="busy">保存并加入本次任务</button>
          <button type="submit" value="save" :disabled="busy">保存并新建下一个团队</button>
        </div>
        <div class="row form-actions-right">
          <button type="button" @click="emit('open-config')">AI 模型配置</button>
          <template v-if="teams.some(t => t.id === draft.id)">
            <button v-if="!removing && !removingModel" type="button" class="btn-danger-ghost" @click="removingModel = true">删除团队</button>
            <template v-else>
              <span class="confirm-hint">从所有工作空间移除？历史任务保留。</span>
              <button type="button" class="btn-danger" :disabled="busy" @click="emit('save-team', 'remove')">确认删除</button>
              <button type="button" @click="removingModel = false">取消</button>
            </template>
          </template>
        </div>
      </div>
    </form>
  </section>
</template>

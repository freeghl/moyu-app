<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import {
  createDefaultAgentDefaults,
  formatCommitMessage,
  normalizeAgentDefaults,
  normalizeBranchPrefix,
  type AgentDefaults,
  type AgentTeam,
  type EngineOption
} from '@shared/agent'
import ModelPicker from './ModelPicker.vue'
import { clone } from './useWorkbench'

const props = defineProps<{
  defaults: AgentDefaults
  teams: AgentTeam[]
  engines: EngineOption[]
  busy: boolean
}>()

const emit = defineEmits<{
  save: [defaults: AgentDefaults]
  'open-teams': []
}>()

const draft = ref<AgentDefaults>(clone(normalizeAgentDefaults(props.defaults)))
const levels = { simple: '简单', normal: '常规', complex: '复杂' }

watch(
  () => props.defaults,
  next => {
    draft.value = clone(normalizeAgentDefaults(next))
  },
  { deep: true }
)

const changed = computed(() =>
  JSON.stringify(normalizeAgentDefaults(draft.value)) !== JSON.stringify(normalizeAgentDefaults(props.defaults))
)

const commitPreview = computed(() =>
  formatCommitMessage(draft.value.git.commitTemplate, '修复登录页表单校验问题')
)

const branchPreview = computed(() =>
  normalizeBranchPrefix(draft.value.git.branchPrefix) + 'a1b2c3d4'
)

function resetFactory() {
  draft.value = {
    ...createDefaultAgentDefaults(),
    quickChat: draft.value.quickChat ? clone(draft.value.quickChat) : undefined
  }
}

function submit() {
  emit('save', clone(normalizeAgentDefaults(draft.value)))
}
</script>

<template>
  <section class="defaults-settings">
    <form class="workspace-form" aria-label="通用配置" @submit.prevent="submit">
      <header>
        <h2>通用配置</h2>
        <div class="row">
          <span v-if="changed" class="pill pill-warn">未保存</span>
          <span v-else class="save-hint">全局默认已生效</span>
        </div>
      </header>
      <p>一次配置，所有工作空间默认继承。单个工作空间可按需覆盖，单次发布任务时仍可临时调整。</p>

      <div class="form-card">
        <h3 class="form-card-title">执行与权限默认设置</h3>
        <div class="columns">
          <label>默认执行模式
            <select v-model="draft.execution.mode">
              <option value="manual">手动 · 指定各队任务和顺序，逐步确认</option>
              <option value="review">半自动 · 审批方案和最终验收</option>
              <option value="auto">全自动 · 自动规划、执行和复核</option>
            </select>
          </label>
          <label>默认项目操作方式
            <select v-model="draft.execution.access">
              <option value="direct">项目直连 · 默认操作首个项目目录</option>
              <option value="preview">授权文件 · 预览后写入</option>
              <option value="readonly">只读分析 · 不修改文件</option>
            </select>
          </label>
        </div>
        <label v-if="draft.execution.mode === 'auto' && draft.execution.access === 'preview'" class="check">
          <input v-model="draft.execution.autoApply" type="checkbox">
          全自动模式下，复核通过后默认自动写入授权文件
        </label>
        <label class="check">
          <input v-model="draft.execution.trustDirect" type="checkbox">
          信任已配置工作空间，项目直连时不再每次重复勾选风险确认
        </label>
        <label>默认派发方式
          <select v-model="draft.execution.dispatchMode">
            <option value="direct">直接指派团队 · 不启用顶层总指挥，小团队直接执行</option>
            <option value="commander">主模型指挥 · 由总指挥统筹规划、协调多团队并复核</option>
          </select>
        </label>
        <div class="columns">
          <label>默认总指挥运行方式（主模型指挥模式生效）
            <select v-model="draft.execution.commander" @change="draft.execution.commanderChoice = undefined">
              <option value="">自动选择（优先首个团队指挥，否则首个成员）</option>
              <option v-for="e in engines" :key="e.id" :value="e.id" :disabled="!e.available">{{ e.name }}</option>
            </select>
          </label>
          <ModelPicker v-if="draft.execution.commander" v-model="draft.execution.commanderChoice" :engine="draft.execution.commander" />
        </div>
        <label>默认任务难度
          <select v-model="draft.execution.difficulty">
            <option value="auto">自动判断</option>
            <option v-for="(label, id) in levels" :key="id" :value="id">{{ label }}</option>
            <option value="default">沿用 Agent 默认模型</option>
          </select>
        </label>
      </div>

      <div class="form-card">
        <h3 class="form-card-title">Git 自动化默认设置</h3>
        <p>新建任务时自动应用以下开关，发布完成后不再重置，无需每次重复勾选和填写提交信息。</p>
        <label class="check">
          <input v-model="draft.git.newBranch" type="checkbox">
          发布任务时默认创建并切换到 Agent 分支
        </label>
        <label>分支名前缀
          <input v-model.trim="draft.git.branchPrefix" maxlength="40" placeholder="agent/">
          <small>示例分支名：<code>{{ branchPreview }}</code></small>
        </label>
        <label class="check">
          <input v-model="draft.git.autoCommit" type="checkbox">
          验收完成后默认自动提交到本地（不自动推送）
        </label>
        <label>默认提交信息模板
          <input v-model="draft.git.commitTemplate" maxlength="200" placeholder="chore(agent): {goal}">
          <small>支持 <code>{goal}</code> 占位符（留空自动生成）。示例：<code>{{ commitPreview }}</code></small>
        </label>
        <label class="check">
          <input v-model="draft.git.excludeTests" type="checkbox">
          自动提交时排除测试文件
        </label>
      </div>

      <div class="form-card">
        <h3 class="form-card-title">默认团队与全局规则</h3>
        <div v-if="teams.length" class="file-list">
          <span class="field-title">默认参与团队（新工作空间或未发过任务时自动选中）</span>
          <label v-for="t in teams" :key="t.id" class="check">
            <input v-model="draft.defaultTeams" type="checkbox" :value="t.id">
            <strong>{{ t.name }}</strong> · {{ t.roles.length }} 人{{ t.hasLead === false ? ' · 纯执行' : '' }}
          </label>
        </div>
        <div v-else class="row">
          <span class="empty-hint">暂未创建团队。</span>
          <button type="button" @click="emit('open-teams')">前往创建团队</button>
        </div>
        <label>全局通用规则
          <textarea
            v-model="draft.globalRules"
            class="auto-textarea"
            rows="4"
            placeholder="例如：统一使用中文回复；仅做最小改动；不要主动运行测试命令。"
          ></textarea>
          <small>发布任务时会自动与当前工作空间的「项目规则」合并发送给 Agent。</small>
        </label>
      </div>

      <div class="form-actions">
        <div class="row">
          <button class="primary" :disabled="busy || !changed">保存通用配置</button>
          <button type="button" :disabled="busy" @click="resetFactory">恢复出厂默认</button>
        </div>
        <span v-if="!changed" class="save-hint">当前配置已保存</span>
      </div>
    </form>
  </section>
</template>

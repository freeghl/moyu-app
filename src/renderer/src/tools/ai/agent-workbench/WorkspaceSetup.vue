<script setup lang="ts">
import type { AgentDefaults, Workspace } from '@shared/agent'
import GitOverview from './GitOverview.vue'

const props = defineProps<{
  space: Workspace
  defaults: AgentDefaults
  draftSpace: boolean
  changed: boolean
  busy: boolean
  importedGoal: string
}>()

const emit = defineEmits<{
  'pick-project': []
  'remove-project': [index: number]
  save: []
  'open-defaults': []
}>()

const levels = { simple: '简单', normal: '常规', complex: '复杂' }

function toggleCustomExecution(checked: boolean) {
  const overrides = (props.space.overrides ??= {})
  overrides.useCustomExecution = checked
  if (checked && !overrides.execution) {
    overrides.execution = { ...props.defaults.execution }
  }
}

function toggleCustomGit(checked: boolean) {
  const overrides = (props.space.overrides ??= {})
  overrides.useCustomGit = checked
  if (checked && !overrides.git) {
    overrides.git = { ...props.defaults.git }
  }
}
</script>

<template>
  <section class="workspace-setup">
    <form class="workspace-form" aria-label="工作空间设置" @submit.prevent="emit('save')">
      <p v-if="importedGoal" class="notice">已带入灵感正文。保存工作空间并选择团队后，即可查看任务草稿。</p>
      <header>
        <h2>工作空间</h2>
        <div class="row">
          <span class="badge">{{ space.projects.length }} 个项目</span>
          <span v-if="changed" class="pill pill-warn">未保存</span>
        </div>
      </header>
      <div class="form-card">
        <label>工作空间名称<input v-model.trim="space.name" name="space" required maxlength="60" placeholder="例如，商城开发组"></label>
        <div class="project-section">
          <div class="project-head">
            <span class="field-title">项目目录</span>
            <button type="button" class="btn-dashed" @click="emit('pick-project')">＋ 添加本地项目</button>
          </div>
          <div v-if="space.projects.length" class="project-list">
            <div v-for="(path, i) in space.projects" :key="path" class="project-item">
              <span class="project-dot" aria-hidden="true" />
              <code class="project-path">{{ path }}</code>
              <button type="button" class="btn-ghost btn-danger-ghost" @click="emit('remove-project', i)">移除</button>
            </div>
          </div>
          <p v-else class="empty-hint">暂未添加项目目录，点击上方按钮选择本地文件夹。</p>
          <p class="field-hint">可添加多个项目。需要隔离时，请选择已创建的 Git Worktree 目录。</p>
        </div>
      </div>
      <div class="form-card">
        <h3 class="form-card-title">上下文与约定</h3>
        <p v-if="defaults.globalRules.trim()" class="field-hint">已启用全局通用规则，执行时将自动与下方项目规则合并。</p>
        <div class="columns">
          <label>项目规则<textarea v-model="space.rules" class="auto-textarea" rows="3" placeholder="自动附带各项目根目录的 AGENTS.md"></textarea></label>
          <label>长期记忆<textarea v-model="space.memory" class="auto-textarea" rows="3" placeholder="填写需要在后续任务中保留的约定"></textarea></label>
        </div>
      </div>
      <details class="form-card">
        <summary>
          工作空间专属覆盖 ·
          {{ space.overrides?.useCustomExecution || space.overrides?.useCustomGit ? '已自定义部分项' : '默认跟随通用配置' }}
        </summary>
        <section>
          <div class="row">
            <small>仅在当前工作空间需要与全局通用配置不同时开启。</small>
            <button type="button" @click="emit('open-defaults')">前往编辑全局通用配置</button>
          </div>
          <label class="check">
            <input type="checkbox" :checked="!!space.overrides?.useCustomExecution" @change="toggleCustomExecution(($event.target as HTMLInputElement).checked)">
            自定义此工作空间的执行与权限
          </label>
          <div v-if="space.overrides?.useCustomExecution && space.overrides.execution" class="columns">
            <label>派发方式
              <select v-model="space.overrides.execution.dispatchMode">
                <option value="direct">直接指派团队</option>
                <option value="commander">主模型指挥</option>
              </select>
            </label>
            <label>执行模式
              <select v-model="space.overrides.execution.mode">
                <option value="manual">手动</option>
                <option value="review">半自动</option>
                <option value="auto">全自动</option>
              </select>
            </label>
            <label>项目操作方式
              <select v-model="space.overrides.execution.access">
                <option value="direct">项目直连</option>
                <option value="preview">授权文件 · 预览写入</option>
                <option value="readonly">只读分析</option>
              </select>
            </label>
            <label>任务难度
              <select v-model="space.overrides.execution.difficulty">
                <option value="auto">自动判断</option>
                <option v-for="(label, id) in levels" :key="id" :value="id">{{ label }}</option>
                <option value="default">沿用 Agent 默认模型</option>
              </select>
            </label>
            <label v-if="space.overrides.execution.mode === 'auto' && space.overrides.execution.access === 'preview'" class="check">
              <input v-model="space.overrides.execution.autoApply" type="checkbox">
              复核后自动写入授权文件
            </label>
            <label class="check">
              <input v-model="space.overrides.execution.trustDirect" type="checkbox">
              免重复确认项目直连
            </label>
          </div>
          <label class="check">
            <input type="checkbox" :checked="!!space.overrides?.useCustomGit" @change="toggleCustomGit(($event.target as HTMLInputElement).checked)">
            自定义此工作空间的 Git 自动化
          </label>
          <div v-if="space.overrides?.useCustomGit && space.overrides.git" class="columns">
            <label class="check">
              <input v-model="space.overrides.git.newBranch" type="checkbox">
              默认新建并切换 Agent 分支
            </label>
            <label>分支名前缀
              <input v-model.trim="space.overrides.git.branchPrefix" maxlength="40" placeholder="agent/">
            </label>
            <label class="check">
              <input v-model="space.overrides.git.autoCommit" type="checkbox">
              验收后默认自动提交到本地
            </label>
            <label>提交信息模板
              <input v-model="space.overrides.git.commitTemplate" maxlength="200" placeholder="chore(agent): {goal}">
            </label>
            <label class="check">
              <input v-model="space.overrides.git.excludeTests" type="checkbox">
              自动提交时排除测试文件
            </label>
          </div>
        </section>
      </details>
      <div class="form-actions">
        <div class="row">
          <button class="primary" :disabled="busy">保存工作空间</button>
          <span v-if="!draftSpace && !changed" class="save-hint">当前配置已保存</span>
        </div>
      </div>
    </form>
    <div v-if="!draftSpace && !changed" class="task-extra">
      <GitOverview :space-id="space.id" />
    </div>
  </section>
</template>

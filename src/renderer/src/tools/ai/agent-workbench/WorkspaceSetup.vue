<script setup lang="ts">
import type { Workspace } from '@shared/agent'
import GitOverview from './GitOverview.vue'

defineProps<{
  space: Workspace
  draftSpace: boolean
  changed: boolean
  busy: boolean
  importedGoal: string
}>()

const emit = defineEmits<{
  'pick-project': []
  'remove-project': [index: number]
  save: []
}>()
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
        <div class="columns">
          <label>项目规则<textarea v-model="space.rules" class="auto-textarea" rows="3" placeholder="自动附带各项目根目录的 AGENTS.md"></textarea></label>
          <label>长期记忆<textarea v-model="space.memory" class="auto-textarea" rows="3" placeholder="填写需要在后续任务中保留的约定"></textarea></label>
        </div>
      </div>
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

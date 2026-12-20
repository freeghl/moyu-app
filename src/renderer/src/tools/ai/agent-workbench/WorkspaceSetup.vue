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
    <form aria-label="工作空间设置" @submit.prevent="emit('save')">
      <p v-if="importedGoal" class="notice">已带入灵感正文。保存工作空间并选择团队后，即可查看任务草稿。</p>
      <header><h2>工作空间</h2><span class="badge">{{ space.projects.length }} 个项目</span></header>
      <label>工作空间名称<input v-model.trim="space.name" name="space" required maxlength="60" placeholder="例如，商城开发组"></label>
      <fieldset>
        <legend>项目目录</legend>
        <div v-for="(path, i) in space.projects" :key="path" class="row">
          <code>{{ path }}</code>
          <button type="button" @click="emit('remove-project', i)">移除</button>
        </div>
        <button type="button" @click="emit('pick-project')">＋ 添加本地项目</button>
        <p>可添加多个项目。需要隔离时，请选择已创建的 Git Worktree 目录。</p>
      </fieldset>
      <div class="columns">
        <label>项目规则<textarea v-model="space.rules" rows="3" placeholder="自动附带各项目根目录的 AGENTS.md"></textarea></label>
        <label>长期记忆<textarea v-model="space.memory" rows="3" placeholder="填写需要在后续任务中保留的约定"></textarea></label>
      </div>
      <button class="primary" :disabled="busy">保存工作空间</button>
    </form>
    <div v-if="!draftSpace && !changed" class="task-extra">
      <GitOverview :space-id="space.id" />
    </div>
  </section>
</template>

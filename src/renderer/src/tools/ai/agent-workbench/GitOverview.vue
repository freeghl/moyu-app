<script setup lang="ts">
import GitActions from './GitActions.vue'
import { ref, watch } from 'vue'
import type { ProjectGit } from '@shared/agent'

const props = defineProps<{ spaceId?: string; snapshot?: ProjectGit[] }>()
const projects = ref<ProjectGit[]>([])
const loading = ref(false)
const error = ref('')
let request = 0
async function refresh() {
  const id = ++request
  error.value = ''
  loading.value = !!props.spaceId
  if (!props.spaceId) return
  try {
    const next = await window.api!.agents.git(props.spaceId)
    if (request === id) projects.value = next
  } catch {
    if (request === id) error.value = 'Git 读取失败，请重试'
  } finally {
    if (request === id) loading.value = false
  }
}
watch(() => props.spaceId, () => { projects.value = []; void refresh() }, { immediate: true })
function changes(p: ProjectGit) {
  return [p.changed && p.changed + ' 修改', p.added && p.added + ' 新增', p.deleted && p.deleted + ' 删除',
    p.conflicts && p.conflicts + ' 冲突'].filter(Boolean).join(' · ') || '工作区干净'
}
</script>

<template>
  <div class="git-overview">
    <div v-if="spaceId" class="row">
      <h3>项目分支</h3><small>基于本地 Git 记录</small>
      <button type="button" :disabled="loading" @click="refresh">{{ loading ? '读取中…' : '刷新 Git' }}</button>
    </div>
    <p v-if="error" role="alert">{{ error }}</p>
    <div class="repositories">
      <div v-for="p in snapshot ?? projects" :key="p.path" class="lane">
        <div class="row">
          <strong>{{ p.path.split(/[\\/]/).pop() || p.path }}</strong>
          <code v-if="p.branch" class="badge">{{ p.branch }}</code>
        </div>
        <small>{{ p.path }}</small>
        <p v-if="p.error">{{ p.error }}</p>
        <template v-else>
          <p>上游 · {{ p.upstream || '未设置' }}
            <span v-if="p.ahead != null"> · 领先 {{ p.ahead }} / 落后 {{ p.behind }}</span>
            <span v-else-if="p.upstream"> · 同步状态未知</span>
          </p>
          <div :class="{ warn: p.conflicts }">{{ changes(p) }}</div>
          <small>{{ p.commit || '暂无提交' }}</small>
          <GitActions v-if="spaceId" :space-id="spaceId" :project="p" @refresh="refresh" />
        </template>
      </div>
    </div>
  </div>
</template>

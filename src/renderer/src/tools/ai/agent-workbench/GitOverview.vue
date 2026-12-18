<script setup lang="ts">
import GitActions from './GitActions.vue'
import { ref, watch } from 'vue'
import type { ProjectGit } from '@shared/agent'

const props = defineProps<{ spaceId?: string; snapshot?: ProjectGit[] }>()
const projects = ref<ProjectGit[]>([])
const loading = ref(false)
const revision = ref(0)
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
      <h3>源代码管理</h3><small>{{ projects.length }} 个项目</small>
      <button type="button" :disabled="loading" @click="revision++; refresh()">{{ loading ? '读取中…' : '刷新 Git' }}</button>
    </div>
    <p v-if="error" role="alert">{{ error }}</p>
    <div class="repositories" :class="{ live: spaceId }">
      <div v-for="p in snapshot ?? projects" :key="p.path" class="lane">
        <GitActions v-if="spaceId && !p.error" :space-id="spaceId" :project="p" :revision="revision" @refresh="refresh" />
        <template v-else>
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
          </template>
        </template>
      </div>
    </div>
  </div>
</template>

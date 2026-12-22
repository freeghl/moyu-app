<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { AgentModel, ModelChoice } from '@shared/agent'
import { useWorkbenchContext } from './useWorkbench'

const props = defineProps<{ engine: string }>()
const choice = defineModel<ModelChoice>()
const workbench = useWorkbenchContext()
const supported = computed(() => ['codex', 'agy', 'opencode', 'workbuddy'].includes(props.engine))
const fallbackModels = ref<AgentModel[]>([])
const fallbackLoading = ref(false)

const models = computed(() => {
  if (!supported.value) return []
  if (workbench) {
    return props.engine === 'codex'
      ? (workbench.catalogMap.value.codex ?? workbench.subscriptions.value.find(s => s.id === 'codex')?.catalog ?? [])
      : (workbench.catalogMap.value[props.engine] ?? [])
  }
  return fallbackModels.value
})
const loading = computed(() => workbench ? Boolean(workbench.catalogLoading.value[props.engine]) : fallbackLoading.value)
const selected = computed(() => models.value.find(m => m.id === choice.value?.model))

watch(() => props.engine, async (id, _, cleanup) => {
  if (!supported.value) {
    fallbackModels.value = []
    fallbackLoading.value = false
    return
  }
  if (workbench) {
    if (!models.value.length) void workbench.ensureCatalog(id)
    return
  }
  let stale = false
  cleanup(() => { stale = true })
  fallbackModels.value = []
  fallbackLoading.value = true
  const result = await window.api?.agents.catalog(id).catch(() => undefined)
  if (!stale) {
    fallbackModels.value = result?.models ?? []
    fallbackLoading.value = false
  }
}, { immediate: true })

function selectModel(event: Event) {
  const model = (event.target as HTMLSelectElement).value
  const item = models.value.find(m => m.id === model)
  const effort = props.engine === 'agy' ? item?.efforts[0] : undefined
  choice.value = item ? { model, effort } : undefined
}
function selectEffort(event: Event) {
  const effort = (event.target as HTMLSelectElement).value || undefined
  if (choice.value) choice.value = { model: choice.value.model, effort }
}
</script>

<template>
  <div v-if="supported" class="model-picker">
    <label>模型
      <select :value="choice?.model ?? ''" @change="selectModel">
        <option value="">使用 CLI 默认模型</option>
        <option v-if="choice && !selected" :value="choice.model">{{ choice.model }}（已保存）</option>
        <option v-for="m in models" :key="m.id" :value="m.id">{{ m.name }}</option>
      </select>
    </label>
    <label v-if="choice && selected?.efforts.length">推理强度
      <select :value="choice.effort ?? ''" @change="selectEffort">
        <option v-if="engine !== 'agy'" value="">使用 CLI 默认强度</option>
        <option v-for="level in selected.efforts" :key="level" :value="level">{{ level }}</option>
      </select>
    </label>
    <small v-if="loading" role="status">正在读取模型…</small>
    <small v-else-if="!models.length" role="status">未获取到模型，请在 Agent 引擎中重新检测。</small>
    <small v-else-if="choice && !selected" class="warn">当前列表中没有已保存的模型，请复核。</small>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import {
  buildIdeaAiMessages,
  buildIdeasMarkdown,
  extractIdeaTags,
  formatIdeaRelativeTime,
  getIdeaColorMeta,
  getIdeaStatusMeta,
  IDEA_COLOR_LIST,
  IDEA_STATUS_LIST,
  nextIdeaStatus,
  type IdeaAiMode,
  type IdeaColor,
  type IdeaItem,
  type IdeaStatus
} from '@shared/idea'
import { useAiStore, useIdeaStore, useTabStore } from '../../../stores'
import { useAi } from '../../../utils/useAi'

const ideaStore = useIdeaStore()
const tabs = useTabStore()
const aiStore = useAiStore()
const ai = useAi()

const composerFormRef = ref<HTMLFormElement | null>(null)
const draftContent = ref('')
const draftColor = ref<IdeaColor>('default')
const draftStatus = ref<IdeaStatus>('spark')
const submitting = ref(false)

const selectedId = ref<string | null>(null)
const editContent = ref('')
const savingEdit = ref(false)

function sendToWorkbench() {
  const content = editContent.value.trim()
  if (!content) return
  ideaStore.pendingAgentGoal = content
  tabs.openTool('agent-workbench')
}

const clipboardFeedback = ref('')
const exportFeedback = ref('')
const copiedId = ref<string | null>(null)

const aiDraft = ref('')
const aiModeActive = ref<IdeaAiMode | null>(null)
const aiTargetId = ref<string | null>(null)
const aiError = ref('')

let feedbackTimer: ReturnType<typeof setTimeout> | null = null
let copyTimer: ReturnType<typeof setTimeout> | null = null

const selectedItem = computed<IdeaItem | null>(() => {
  if (!selectedId.value) return null
  return ideaStore.items.find((item) => item.id === selectedId.value) ?? null
})

const isEditDirty = computed(() => {
  if (!selectedItem.value) return false
  return editContent.value.trim() !== selectedItem.value.content
})

const canSubmitDraft = computed(() => draftContent.value.trim().length > 0 && !submitting.value)

const displayAiText = computed(() => {
  if (ai.loading.value && aiTargetId.value === selectedItem.value?.id) {
    return aiDraft.value
  }
  return selectedItem.value?.aiNote ?? ''
})

watch(
  () => selectedItem.value,
  (item) => {
    if (item) {
      editContent.value = item.content
      if (aiTargetId.value !== item.id) {
        aiError.value = ''
      }
    } else {
      editContent.value = ''
    }
  },
  { immediate: true }
)

watch(
  () => ideaStore.filteredItems,
  (list) => {
    if (!selectedId.value && list.length > 0) {
      selectedId.value = list[0].id
    } else if (selectedId.value && !ideaStore.items.some((item) => item.id === selectedId.value)) {
      selectedId.value = list[0]?.id ?? null
    }
  },
  { immediate: true }
)

function showFeedback(target: 'clipboard' | 'export', message: string): void {
  if (target === 'clipboard') clipboardFeedback.value = message
  else exportFeedback.value = message
  if (feedbackTimer) clearTimeout(feedbackTimer)
  feedbackTimer = setTimeout(() => {
    clipboardFeedback.value = ''
    exportFeedback.value = ''
  }, 2400)
}

async function handleCreate(): Promise<void> {
  const content = draftContent.value.trim()
  if (!content || submitting.value) return
  submitting.value = true
  try {
    const created = await ideaStore.addIdea(content, {
      color: draftColor.value,
      status: draftStatus.value
    })
    draftContent.value = ''
    if (created) {
      if (ideaStore.activeStatus !== 'all' && ideaStore.activeStatus !== created.status) {
        ideaStore.setActiveStatus('all')
      }
      selectedId.value = created.id
    }
  } finally {
    submitting.value = false
  }
}

function handleComposerKeydown(event: KeyboardEvent): void {
  if (event.key === 'Enter' && !event.shiftKey) {
    event.preventDefault()
    if (event.isComposing || event.keyCode === 229) return
    composerFormRef.value?.requestSubmit()
  }
}

async function handleClipboardImport(): Promise<void> {
  const res = await ideaStore.captureFromClipboard({ color: draftColor.value })
  if (res.ok && res.item) {
    selectedId.value = res.item.id
    showFeedback('clipboard', '已从剪贴板入库')
  } else if (res.empty) {
    showFeedback('clipboard', '剪贴板为空')
  } else {
    showFeedback('clipboard', '读取剪贴板失败')
  }
}

async function handleExportMarkdown(): Promise<void> {
  const list = ideaStore.filteredItems.length > 0 ? ideaStore.filteredItems : ideaStore.items
  if (list.length === 0) {
    showFeedback('export', '暂无可导出的灵感')
    return
  }
  const md = buildIdeasMarkdown(list)
  if (window.api?.idea) {
    const res = await window.api.idea.exportMarkdown(md)
    if (res.ok) showFeedback('export', '已导出 Markdown')
  } else {
    await navigator.clipboard.writeText(md)
    showFeedback('export', '已复制 Markdown')
  }
}

function openQuickCapsule(): void {
  void window.api?.idea.openQuickWindow()
}

async function saveEdit(): Promise<void> {
  if (!selectedItem.value || !isEditDirty.value || savingEdit.value) return
  const trimmed = editContent.value.trim()
  if (!trimmed) return
  savingEdit.value = true
  try {
    await ideaStore.updateIdea({ id: selectedItem.value.id, content: trimmed })
  } finally {
    savingEdit.value = false
  }
}

function handleEditKeydown(event: KeyboardEvent): void {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
    event.preventDefault()
    void saveEdit()
  }
}

async function setItemStatus(id: string, status: IdeaStatus): Promise<void> {
  await ideaStore.updateIdea({ id, status })
}

async function cycleCardStatus(item: IdeaItem): Promise<void> {
  await ideaStore.updateIdea({ id: item.id, status: nextIdeaStatus(item.status) })
}

async function setItemColor(id: string, color: IdeaColor): Promise<void> {
  await ideaStore.updateIdea({ id, color })
}

async function copyText(id: string, text: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text)
    copiedId.value = id
    if (copyTimer) clearTimeout(copyTimer)
    copyTimer = setTimeout(() => {
      if (copiedId.value === id) copiedId.value = null
    }, 1500)
  } catch {
    // 忽略剪贴板权限拒绝
  }
}

async function runAiAction(mode: IdeaAiMode): Promise<void> {
  const item = selectedItem.value
  if (!item || ai.loading.value) return
  if (!ai.isConfigured.value) {
    aiError.value = '尚未配置 AI 模型，请先前往配置中心添加'
    return
  }

  aiError.value = ''
  aiModeActive.value = mode
  aiTargetId.value = item.id
  aiDraft.value = ''

  try {
    const messages = buildIdeaAiMessages(mode, item.content)
    await ai.askStream(messages, (delta) => {
      aiDraft.value += delta
    })

    const output = aiDraft.value.trim()
    if (!output) return

    if (mode === 'tags') {
      const extracted = extractIdeaTags(` ${output}`)
      const missing = extracted.filter((tag) => !item.tags.includes(tag))
      if (missing.length > 0) {
        const nextContent = `${item.content}\n${missing.map((t) => `#${t}`).join(' ')}`
        await ideaStore.updateIdea({ id: item.id, content: nextContent })
      }
    } else {
      await ideaStore.updateIdea({ id: item.id, aiNote: output })
    }
  } catch (err) {
    aiError.value = err instanceof Error ? err.message : 'AI 生成失败'
  } finally {
    aiModeActive.value = null
  }
}

async function appendAiNoteToContent(): Promise<void> {
  const item = selectedItem.value
  if (!item || !item.aiNote) return
  const merged = `${item.content}\n\n---\n${item.aiNote}`
  await ideaStore.updateIdea({ id: item.id, content: merged })
}

async function clearAiNote(): Promise<void> {
  const item = selectedItem.value
  if (!item) return
  aiDraft.value = ''
  await ideaStore.updateIdea({ id: item.id, aiNote: '' })
}

onMounted(() => {
  void ideaStore.init()
  void aiStore.init()
})

onBeforeUnmount(() => {
  ai.stop()
  if (feedbackTimer) clearTimeout(feedbackTimer)
  if (copyTimer) clearTimeout(copyTimer)
})
</script>

<template>
  <div class="idea-vault-page flex h-full w-full flex-col overflow-hidden select-none">
    <!-- Top Header -->
    <header
      class="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b px-6 py-4"
      style="border-color: var(--color-border-muted)"
    >
      <div>
        <div class="flex items-center gap-2.5">
          <h1 class="text-base font-semibold" style="color: var(--color-text-primary)">灵感库</h1>
          <span
            class="rounded-full px-2 py-0.5 font-mono text-[11px]"
            style="background: var(--color-bg-overlay); color: var(--color-text-secondary)"
          >
            {{ ideaStore.count }} 条
          </span>
        </div>
        <p class="mt-1 text-xs" style="color: var(--color-text-secondary)">
          随手沉淀闪念、分类流转、AI 扩写拆解，并与桌面边缘快记胶囊实时同步
        </p>
      </div>

      <div class="flex items-center gap-2">
        <button
          type="button"
          class="flex h-8 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors hover:border-indigo-500/40"
          style="
            background: var(--control-bg);
            border-color: var(--panel-border);
            color: var(--color-text-primary);
          "
          @click="handleClipboardImport"
        >
          <svg class="h-3.5 w-3.5" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24">
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              d="M9 12h3.75M9 15h3.75M9 18h3.75m3 .75H18a2.25 2.25 0 0 0 2.25-2.25V6.108c0-1.135-.845-2.098-1.976-2.192a48.424 48.424 0 0 0-1.123-.08m-5.801 0c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 0 0 .75-.75 2.25 2.25 0 0 0-.1-.664m-5.8 0A2.251 2.251 0 0 1 13.5 2.25H15c1.012 0 1.867.668 2.15 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 4.01 8.25 4.973 8.25 6.108V8.25m0 0H4.875c-.621 0-1.125.504-1.125 1.125v11.25c0 .621.504 1.125 1.125 1.125h9.75c.621 0 1.125-.504 1.125-1.125V9.375c0-.621-.504-1.125-1.125-1.125H8.25Z"
            />
          </svg>
          <span>{{ clipboardFeedback || '剪贴板入库' }}</span>
        </button>

        <button
          type="button"
          class="flex h-8 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors hover:border-indigo-500/40"
          style="
            background: var(--control-bg);
            border-color: var(--panel-border);
            color: var(--color-text-primary);
          "
          @click="handleExportMarkdown"
        >
          <svg class="h-3.5 w-3.5" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24">
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M16.5 12 12 16.5m0 0L7.5 12m4.5 4.5V3"
            />
          </svg>
          <span>{{ exportFeedback || '导出 Markdown' }}</span>
        </button>

        <button
          type="button"
          class="flex h-8 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors hover:border-indigo-500/40"
          style="
            background: var(--control-bg);
            border-color: var(--panel-border);
            color: var(--color-text-secondary);
          "
          @click="openQuickCapsule"
        >
          <span>桌面胶囊</span>
        </button>
      </div>
    </header>

    <!-- Composer & Filter Bar -->
    <section
      class="shrink-0 space-y-3 border-b px-6 py-4"
      style="border-color: var(--color-border-muted); background: var(--panel-bg)"
    >
      <form ref="composerFormRef" class="space-y-2.5" @submit.prevent="handleCreate">
        <label for="vault-composer-input" class="sr-only">记录新灵感</label>
        <textarea
          id="vault-composer-input"
          v-model="draftContent"
          class="vault-textarea select-text rounded-xl border px-3.5 py-2.5 text-xs leading-relaxed outline-none transition-colors"
          style="
            background: var(--control-bg);
            border-color: var(--color-border-default);
            color: var(--color-text-primary);
          "
          placeholder="记录一条新想法… 支持 #标签（例如：#产品 #效率），Enter 保存，Shift+Enter 换行"
          @keydown="handleComposerKeydown"
        />

        <div class="flex flex-wrap items-center justify-between gap-3">
          <div class="flex flex-wrap items-center gap-4">
            <div class="flex items-center gap-1.5">
              <span class="text-[11px]" style="color: var(--color-text-secondary)">分类色标：</span>
              <button
                v-for="color in IDEA_COLOR_LIST"
                :key="color.id"
                type="button"
                class="flex h-6 items-center gap-1 rounded-md border px-2 text-[11px] transition-colors"
                :style="{
                  background: draftColor === color.id ? 'var(--color-accent-muted)' : 'transparent',
                  borderColor:
                    draftColor === color.id ? 'var(--color-accent)' : 'var(--color-border-default)',
                  color:
                    draftColor === color.id
                      ? 'var(--color-text-primary)'
                      : 'var(--color-text-secondary)'
                }"
                @click="draftColor = color.id"
              >
                <span class="h-2 w-2 rounded-full" :style="{ background: color.dot }" />
                <span>{{ color.label }}</span>
              </button>
            </div>

            <div class="flex items-center gap-1.5">
              <span class="text-[11px]" style="color: var(--color-text-secondary)">初始状态：</span>
              <button
                v-for="status in IDEA_STATUS_LIST.filter((s) => s.id !== 'archived')"
                :key="status.id"
                type="button"
                class="h-6 rounded-md border px-2 text-[11px] transition-colors"
                :style="{
                  background: draftStatus === status.id ? status.badgeBg : 'transparent',
                  borderColor:
                    draftStatus === status.id ? 'var(--color-accent)' : 'var(--color-border-default)',
                  color:
                    draftStatus === status.id ? status.badgeText : 'var(--color-text-secondary)'
                }"
                @click="draftStatus = status.id"
              >
                {{ status.label }}
              </button>
            </div>
          </div>

          <button
            type="submit"
            :disabled="!canSubmitDraft"
            class="h-8 shrink-0 rounded-lg px-4 text-xs font-medium text-white transition-opacity disabled:cursor-not-allowed disabled:opacity-40"
            style="background: var(--color-accent)"
          >
            {{ submitting ? '保存中…' : '记录灵感' }}
          </button>
        </div>
      </form>

      <!-- Filters -->
      <div class="flex flex-wrap items-center justify-between gap-3 pt-1">
        <div class="flex flex-wrap items-center gap-1.5">
          <button
            v-for="tab in [
              { id: 'all' as const, label: '全部' },
              ...IDEA_STATUS_LIST
            ]"
            :key="tab.id"
            type="button"
            class="flex h-7 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors"
            :style="{
              background:
                ideaStore.activeStatus === tab.id ? 'var(--color-accent-muted)' : 'var(--control-bg)',
              borderColor:
                ideaStore.activeStatus === tab.id
                  ? 'var(--color-accent)'
                  : 'var(--color-border-default)',
              color:
                ideaStore.activeStatus === tab.id
                  ? 'var(--color-text-primary)'
                  : 'var(--color-text-secondary)'
            }"
            @click="ideaStore.setActiveStatus(tab.id)"
          >
            <span>{{ tab.label }}</span>
            <span class="font-mono text-[10px]">{{ ideaStore.statusCounts[tab.id] }}</span>
          </button>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <div class="flex items-center gap-1">
            <button
              v-for="color in IDEA_COLOR_LIST"
              :key="color.id"
              type="button"
              class="flex h-7 w-7 items-center justify-center rounded-lg border transition-colors"
              :style="{
                background:
                  ideaStore.activeColor === color.id ? 'var(--color-accent-muted)' : 'var(--control-bg)',
                borderColor:
                  ideaStore.activeColor === color.id
                    ? 'var(--color-accent)'
                    : 'var(--color-border-default)'
              }"
              :title="`筛选分类：${color.label}`"
              :aria-label="`筛选分类：${color.label}`"
              @click="ideaStore.setActiveColor(color.id)"
            >
              <span class="h-2.5 w-2.5 rounded-full" :style="{ background: color.dot }" />
            </button>
          </div>

          <div class="relative flex items-center">
            <label for="vault-search-input" class="sr-only">搜索灵感</label>
            <svg
              class="pointer-events-none absolute left-2.5 h-3.5 w-3.5"
              style="color: var(--color-text-secondary)"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              viewBox="0 0 24 24"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                d="m21 21-4.35-4.35m0 0A7.5 7.5 0 1 0 6.04 6.04a7.5 7.5 0 0 0 10.61 10.61Z"
              />
            </svg>
            <input
              id="vault-search-input"
              v-model="ideaStore.searchQuery"
              type="search"
              class="h-7 w-52 select-text rounded-lg border pl-8 pr-2.5 text-xs outline-none transition-colors"
              style="
                background: var(--control-bg);
                border-color: var(--color-border-default);
                color: var(--color-text-primary);
              "
              placeholder="搜索正文、AI 笔记或 #标签…"
            />
          </div>
        </div>
      </div>

      <div v-if="ideaStore.allTags.length > 0" class="flex items-center gap-1.5 overflow-x-auto pb-0.5">
        <span class="shrink-0 text-[11px]" style="color: var(--color-text-secondary)">标签：</span>
        <button
          v-for="tag in ideaStore.allTags"
          :key="tag"
          type="button"
          class="h-6 shrink-0 rounded-md border px-2 text-[11px] font-medium transition-colors"
          :style="{
            background:
              ideaStore.activeTag === tag ? 'var(--color-accent-muted)' : 'var(--control-bg)',
            borderColor:
              ideaStore.activeTag === tag ? 'var(--color-accent)' : 'var(--color-border-default)',
            color:
              ideaStore.activeTag === tag ? 'var(--color-text-primary)' : 'var(--color-text-secondary)'
          }"
          @click="ideaStore.setActiveTag(tag)"
        >
          #{{ tag }}
        </button>
      </div>
    </section>

    <!-- Main 2-Column Body -->
    <div class="flex min-h-0 flex-1 overflow-hidden">
      <!-- Left: Card Wall -->
      <div class="flex-1 overflow-y-auto p-6">
        <div
          v-if="ideaStore.filteredItems.length === 0"
          class="rounded-2xl border border-dashed p-12 text-center"
          style="border-color: var(--color-border-default); background: var(--panel-bg)"
        >
          <p class="text-sm font-medium" style="color: var(--color-text-primary)">
            {{ ideaStore.count === 0 ? '灵感库还是空的' : '当前筛选下没有灵感' }}
          </p>
          <p class="mt-1.5 text-xs" style="color: var(--color-text-secondary)">
            {{
              ideaStore.count === 0
                ? '在上方输入想法，或使用桌面贴边胶囊 / 剪贴板入库随时捕捉。'
                : '试试切换状态、分类色标或清空搜索条件。'
            }}
          </p>
        </div>

        <div v-else class="grid grid-cols-1 gap-3 xl:grid-cols-2">
          <article
            v-for="item in ideaStore.filteredItems"
            :key="item.id"
            class="group relative flex cursor-pointer flex-col justify-between rounded-xl border p-3.5 transition-all"
            :style="{
              background:
                selectedId === item.id ? 'var(--color-bg-overlay)' : 'var(--panel-bg)',
              borderColor:
                selectedId === item.id ? 'var(--color-accent)' : 'var(--panel-border)',
              borderLeftWidth: '3px',
              borderLeftColor: item.pinned
                ? 'var(--color-accent-hover)'
                : getIdeaColorMeta(item.color).border
            }"
            @click="selectedId = item.id"
          >
            <div>
              <div class="mb-2 flex items-center justify-between gap-2">
                <div class="flex items-center gap-1.5">
                  <button
                    type="button"
                    class="rounded-md px-2 py-0.5 text-[10px] font-medium transition-opacity hover:opacity-85"
                    :style="{
                      background: getIdeaStatusMeta(item.status).badgeBg,
                      color: getIdeaStatusMeta(item.status).badgeText
                    }"
                    title="点击切换状态"
                    @click.stop="cycleCardStatus(item)"
                  >
                    {{ getIdeaStatusMeta(item.status).label }}
                  </button>
                  <span
                    class="inline-flex items-center gap-1 text-[10px]"
                    style="color: var(--color-text-secondary)"
                  >
                    <span
                      class="h-1.5 w-1.5 rounded-full"
                      :style="{ background: getIdeaColorMeta(item.color).dot }"
                    />
                    {{ getIdeaColorMeta(item.color).label }}
                  </span>
                  <span
                    v-if="item.aiNote"
                    class="rounded px-1.5 py-0.5 font-mono text-[10px]"
                    style="background: var(--color-accent-subtle); color: var(--color-accent-hover)"
                  >
                    AI
                  </span>
                </div>

                <span class="text-[11px]" style="color: var(--color-text-secondary)">
                  {{ formatIdeaRelativeTime(item.createdAt) }}
                </span>
              </div>

              <p
                class="line-clamp-3 select-text whitespace-pre-wrap break-words text-xs leading-relaxed"
                style="color: var(--color-text-primary)"
              >
                {{ item.content }}
              </p>

              <div v-if="item.tags.length > 0" class="mt-2 flex flex-wrap gap-1">
                <button
                  v-for="tag in item.tags"
                  :key="tag"
                  type="button"
                  class="rounded px-1.5 py-0.5 text-[10px] font-medium transition-colors hover:bg-white/[0.08]"
                  style="background: var(--color-accent-subtle); color: var(--color-accent-hover)"
                  @click.stop="ideaStore.setActiveTag(tag)"
                >
                  #{{ tag }}
                </button>
              </div>
            </div>

            <div class="mt-3 flex items-center justify-end gap-1 border-t pt-2 opacity-75 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100" style="border-color: var(--color-border-muted)">
              <button
                type="button"
                class="flex h-6 items-center rounded px-2 text-[11px] transition-colors hover:bg-white/[0.08]"
                style="color: var(--color-text-secondary)"
                @click.stop="copyText(item.id, item.content)"
              >
                {{ copiedId === item.id ? '已复制' : '复制' }}
              </button>
              <button
                type="button"
                class="flex h-6 items-center rounded px-2 text-[11px] transition-colors hover:bg-white/[0.08]"
                :style="{
                  color: item.pinned ? 'var(--color-accent-hover)' : 'var(--color-text-secondary)'
                }"
                @click.stop="ideaStore.togglePin(item.id)"
              >
                {{ item.pinned ? '取消置顶' : '置顶' }}
              </button>
              <button
                type="button"
                class="flex h-6 items-center rounded px-2 text-[11px] transition-colors hover:bg-rose-500/20 hover:text-rose-400"
                style="color: var(--color-text-secondary)"
                @click.stop="ideaStore.removeIdea(item.id)"
              >
                删除
              </button>
            </div>
          </article>
        </div>
      </div>

      <!-- Right: Detail & AI Studio -->
      <aside
        class="flex w-[390px] shrink-0 flex-col border-l overflow-y-auto p-5"
        style="border-color: var(--color-border-muted); background: var(--panel-bg)"
      >
        <div v-if="!selectedItem" class="my-auto text-center px-4">
          <p class="text-xs font-medium" style="color: var(--color-text-primary)">
            选择一条灵感以编辑或调用 AI
          </p>
          <p class="mt-1.5 text-[11px]" style="color: var(--color-text-secondary)">
            点击左侧任意卡片即可就地修改正文、调整状态与分类，或使用 AI 一键扩写与拆解待办。
          </p>
        </div>

        <template v-else>
          <div class="flex items-center justify-between gap-2 pb-3 border-b" style="border-color: var(--color-border-muted)">
            <span class="text-xs font-semibold" style="color: var(--color-text-primary)">详情与编辑</span>
            <span class="text-[11px]" style="color: var(--color-text-secondary)">
              更新于 {{ formatIdeaRelativeTime(selectedItem.updatedAt) }}
            </span>
          </div>

          <div class="mt-3 space-y-3">
            <div>
              <label for="vault-detail-editor" class="sr-only">编辑灵感内容</label>
              <textarea
                id="vault-detail-editor"
                v-model="editContent"
                class="vault-detail-textarea select-text rounded-xl border px-3 py-2.5 text-xs leading-relaxed outline-none transition-colors"
                style="
                  background: var(--control-bg);
                  border-color: var(--color-border-default);
                  color: var(--color-text-primary);
                "
                @keydown="handleEditKeydown"
              />
              <div class="mt-2 flex items-center justify-between gap-2">
                <span class="text-[11px]" style="color: var(--color-text-secondary)">
                  Ctrl+S 保存修改
                </span>
                <button
                  type="button"
                  :disabled="!isEditDirty || savingEdit"
                  class="h-7 rounded-lg px-3 text-xs font-medium text-white transition-opacity disabled:cursor-not-allowed disabled:opacity-40"
                  style="background: var(--color-accent)"
                  @click="saveEdit"
                >
                  {{ savingEdit ? '保存中…' : '保存修改' }}
                </button>
              </div>
              <button
                type="button"
                class="mt-2 w-full rounded-lg border px-3 py-2 text-xs font-medium disabled:opacity-40"
                style="background: var(--color-accent-muted); border-color: var(--color-accent); color: var(--color-text-primary)"
                :disabled="!editContent.trim()"
                title="将当前正文填入任务草稿，确认发布后才会执行"
                @click="sendToWorkbench"
              >
                发送到 Agent 工作台
              </button>
            </div>

            <!-- Status & Color Controls -->
            <div class="space-y-2 rounded-xl border p-3" style="border-color: var(--color-border-muted); background: var(--control-bg)">
              <div>
                <span class="block text-[11px] mb-1.5" style="color: var(--color-text-secondary)">状态流转</span>
                <div class="flex flex-wrap gap-1.5">
                  <button
                    v-for="status in IDEA_STATUS_LIST"
                    :key="status.id"
                    type="button"
                    class="h-6 rounded-md border px-2 text-[11px] font-medium transition-colors"
                    :style="{
                      background:
                        selectedItem.status === status.id ? status.badgeBg : 'transparent',
                      borderColor:
                        selectedItem.status === status.id
                          ? 'var(--color-accent)'
                          : 'var(--color-border-default)',
                      color:
                        selectedItem.status === status.id
                          ? status.badgeText
                          : 'var(--color-text-secondary)'
                    }"
                    @click="setItemStatus(selectedItem.id, status.id)"
                  >
                    {{ status.label }}
                  </button>
                </div>
              </div>

              <div>
                <span class="block text-[11px] mb-1.5" style="color: var(--color-text-secondary)">分类色标</span>
                <div class="flex flex-wrap gap-1.5">
                  <button
                    v-for="color in IDEA_COLOR_LIST"
                    :key="color.id"
                    type="button"
                    class="flex h-6 items-center gap-1 rounded-md border px-2 text-[11px] transition-colors"
                    :style="{
                      background:
                        selectedItem.color === color.id
                          ? 'var(--color-accent-muted)'
                          : 'transparent',
                      borderColor:
                        selectedItem.color === color.id
                          ? 'var(--color-accent)'
                          : 'var(--color-border-default)',
                      color:
                        selectedItem.color === color.id
                          ? 'var(--color-text-primary)'
                          : 'var(--color-text-secondary)'
                    }"
                    @click="setItemColor(selectedItem.id, color.id)"
                  >
                    <span class="h-2 w-2 rounded-full" :style="{ background: color.dot }" />
                    <span>{{ color.label }}</span>
                  </button>
                </div>
              </div>
            </div>

            <!-- AI Studio -->
            <div class="space-y-2.5 rounded-xl border p-3" style="border-color: var(--color-border-muted); background: var(--control-bg)">
              <div class="flex items-center justify-between gap-2">
                <span class="text-xs font-semibold" style="color: var(--color-text-primary)">
                  AI 灵感实验室
                </span>
                <span
                  v-if="ai.defaultProfile.value"
                  class="truncate text-[10px] font-mono"
                  style="color: var(--color-text-secondary)"
                >
                  {{ ai.defaultProfile.value.name }}
                </span>
              </div>

              <div v-if="!ai.isConfigured.value" class="space-y-2 py-1">
                <p class="text-[11px] leading-relaxed" style="color: var(--color-text-secondary)">
                  尚未配置可用的 AI 模型。连接全局 AI 配置中心后即可一键扩写方案、拆解待办与自动提炼标签。
                </p>
                <button
                  type="button"
                  class="h-7 rounded-lg px-3 text-xs font-medium text-white"
                  style="background: var(--color-accent)"
                  @click="ai.openConfig()"
                >
                  前往 AI 配置中心
                </button>
              </div>

              <template v-else>
                <div class="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    :disabled="ai.loading.value"
                    class="h-7 rounded-lg border px-2.5 text-[11px] font-medium transition-colors hover:border-indigo-500/50 disabled:opacity-50"
                    style="border-color: var(--color-border-default); color: var(--color-text-primary)"
                    @click="runAiAction('expand')"
                  >
                    {{ ai.loading.value && aiModeActive === 'expand' ? '扩写中…' : 'AI 扩写方案' }}
                  </button>
                  <button
                    type="button"
                    :disabled="ai.loading.value"
                    class="h-7 rounded-lg border px-2.5 text-[11px] font-medium transition-colors hover:border-indigo-500/50 disabled:opacity-50"
                    style="border-color: var(--color-border-default); color: var(--color-text-primary)"
                    @click="runAiAction('tasks')"
                  >
                    {{ ai.loading.value && aiModeActive === 'tasks' ? '拆解中…' : '拆解待办' }}
                  </button>
                  <button
                    type="button"
                    :disabled="ai.loading.value"
                    class="h-7 rounded-lg border px-2.5 text-[11px] font-medium transition-colors hover:border-indigo-500/50 disabled:opacity-50"
                    style="border-color: var(--color-border-default); color: var(--color-text-primary)"
                    @click="runAiAction('tags')"
                  >
                    {{ ai.loading.value && aiModeActive === 'tags' ? '提炼中…' : '提炼标签' }}
                  </button>
                  <button
                    v-if="ai.loading.value"
                    type="button"
                    class="h-7 rounded-lg border px-2.5 text-[11px] font-medium"
                    style="border-color: var(--color-error); color: var(--color-error)"
                    @click="ai.stop()"
                  >
                    停止
                  </button>
                </div>

                <p v-if="aiError" role="alert" class="text-[11px]" style="color: var(--color-error)">
                  {{ aiError }}
                </p>

                <div
                  v-if="displayAiText"
                  class="space-y-2 rounded-lg border p-2.5"
                  style="border-color: var(--color-border-default); background: var(--color-bg-elevated)"
                >
                  <pre
                    class="select-text whitespace-pre-wrap break-words font-sans text-xs leading-relaxed"
                    style="color: var(--color-text-primary)"
                  >{{ displayAiText }}</pre>

                  <div v-if="!ai.loading.value" class="flex items-center justify-end gap-2 border-t pt-2" style="border-color: var(--color-border-muted)">
                    <button
                      type="button"
                      class="h-6 rounded px-2 text-[11px] transition-colors hover:bg-white/[0.08]"
                      style="color: var(--color-text-secondary)"
                      @click="copyText(`ai-${selectedItem.id}`, displayAiText)"
                    >
                      {{ copiedId === `ai-${selectedItem.id}` ? '已复制' : '复制结果' }}
                    </button>
                    <button
                      type="button"
                      class="h-6 rounded px-2 text-[11px] transition-colors hover:bg-white/[0.08]"
                      style="color: var(--color-accent-hover)"
                      @click="appendAiNoteToContent"
                    >
                      追加到正文
                    </button>
                    <button
                      type="button"
                      class="h-6 rounded px-2 text-[11px] transition-colors hover:bg-rose-500/20 hover:text-rose-400"
                      style="color: var(--color-text-secondary)"
                      @click="clearAiNote"
                    >
                      清空
                    </button>
                  </div>
                </div>
              </template>
            </div>
          </div>
        </template>
      </aside>
    </div>
  </div>
</template>

<style scoped>
.vault-textarea {
  field-sizing: content;
  width: 100%;
  height: auto;
  min-block-size: 2.5lh;
  max-block-size: 6lh;
  resize: none;
}

.vault-detail-textarea {
  field-sizing: content;
  width: 100%;
  height: auto;
  min-block-size: 5lh;
  max-block-size: 14lh;
  resize: vertical;
}

.vault-textarea::placeholder,
#vault-search-input::placeholder {
  color: var(--color-text-secondary);
  opacity: 0.75;
}

.vault-textarea:focus,
.vault-detail-textarea:focus,
#vault-search-input:focus {
  border-color: var(--color-accent);
}

.idea-vault-page :is(button, textarea, input):focus-visible {
  outline: 2px solid var(--color-accent-hover);
  outline-offset: 2px;
}
</style>

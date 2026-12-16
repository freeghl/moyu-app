<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import {
  buildIdeaAiMessages,
  formatIdeaRelativeTime,
  getIdeaColorMeta,
  getIdeaStatusMeta,
  IDEA_COLOR_LIST,
  IDEA_STATUS_LIST,
  nextIdeaStatus,
  type IdeaColor,
  type IdeaDockState,
  type IdeaItem
} from '@shared/idea'
import { useAiStore, useIdeaStore } from '../stores'
import { useAi } from '../utils/useAi'

const ideaStore = useIdeaStore()
const aiStore = useAiStore()
const ai = useAi()

const formRef = ref<HTMLFormElement | null>(null)
const textareaRef = ref<HTMLTextAreaElement | null>(null)

const dockState = reactive<IdeaDockState>({
  expanded: false,
  side: 'right',
  pinned: false
})

const draft = ref('')
const draftColor = ref<IdeaColor>('default')
const submitting = ref(false)
const clipboardHint = ref('')
const copiedId = ref<string | null>(null)
const expandedIds = ref<Set<string>>(new Set())

const editingId = ref<string | null>(null)
const editingText = ref('')

const aiTargetId = ref<string | null>(null)
const aiDraft = ref('')
const aiNotice = ref('')
const openAiNoteIds = ref<Set<string>>(new Set())

let copyTimer: ReturnType<typeof setTimeout> | null = null
let clipTimer: ReturnType<typeof setTimeout> | null = null
let unsubFocus: (() => void) | null = null
let unsubDockState: (() => void) | null = null

let pointerState: {
  pointerId: number
  startScreenX: number
  startScreenY: number
  startWinX: number
  startWinY: number
  dragged: boolean
} | null = null

const canSubmit = computed(() => draft.value.trim().length > 0 && !submitting.value)

function applyDockState(next: IdeaDockState): void {
  dockState.expanded = next.expanded
  dockState.side = next.side
  dockState.pinned = next.pinned
}

function isExpanded(id: string): boolean {
  return expandedIds.value.has(id)
}

function toggleExpandCard(id: string): void {
  const next = new Set(expandedIds.value)
  if (next.has(id)) next.delete(id)
  else next.add(id)
  expandedIds.value = next
}

function toggleAiNoteOpen(id: string): void {
  const next = new Set(openAiNoteIds.value)
  if (next.has(id)) next.delete(id)
  else next.add(id)
  openAiNoteIds.value = next
}

async function handleSubmit(): Promise<void> {
  const content = draft.value.trim()
  if (!content || submitting.value) return
  submitting.value = true
  try {
    await ideaStore.addIdea(content, { color: draftColor.value })
    draft.value = ''
    await nextTick()
    textareaRef.value?.focus()
  } finally {
    submitting.value = false
  }
}

function handleTextareaKeydown(event: KeyboardEvent): void {
  if (event.key === 'Enter' && !event.shiftKey) {
    event.preventDefault()
    if (event.isComposing || event.keyCode === 229) return
    formRef.value?.requestSubmit()
  }
}

async function handleClipboardImport(): Promise<void> {
  const res = await ideaStore.captureFromClipboard({ color: draftColor.value })
  if (res.ok) clipboardHint.value = '已入库'
  else if (res.empty) clipboardHint.value = '剪贴板为空'
  else clipboardHint.value = '读取失败'
  if (clipTimer) clearTimeout(clipTimer)
  clipTimer = setTimeout(() => {
    clipboardHint.value = ''
  }, 1800)
}

function startEdit(item: IdeaItem): void {
  editingId.value = item.id
  editingText.value = item.content
}

function cancelEdit(): void {
  editingId.value = null
  editingText.value = ''
}

async function saveEdit(id: string): Promise<void> {
  const trimmed = editingText.value.trim()
  if (!trimmed) return
  await ideaStore.updateIdea({ id, content: trimmed })
  cancelEdit()
}

async function cycleStatus(item: IdeaItem): Promise<void> {
  await ideaStore.updateIdea({ id: item.id, status: nextIdeaStatus(item.status) })
}

async function runQuickAiExpand(item: IdeaItem): Promise<void> {
  if (ai.loading.value) return
  if (!ai.isConfigured.value) {
    aiTargetId.value = item.id
    aiNotice.value = '尚未配置 AI 模型，请打开完整库前往配置中心设置'
    return
  }

  aiNotice.value = ''
  aiTargetId.value = item.id
  aiDraft.value = ''
  const openSet = new Set(openAiNoteIds.value)
  openSet.add(item.id)
  openAiNoteIds.value = openSet

  try {
    await ai.askStream(buildIdeaAiMessages('expand', item.content), (delta) => {
      aiDraft.value += delta
    })
    const output = aiDraft.value.trim()
    if (output) {
      await ideaStore.updateIdea({ id: item.id, aiNote: output })
    }
  } catch (err) {
    aiNotice.value = err instanceof Error ? err.message : 'AI 生成失败'
  }
}

function displayAiNote(item: IdeaItem): string {
  if (ai.loading.value && aiTargetId.value === item.id) return aiDraft.value
  return item.aiNote ?? ''
}

async function copyIdea(id: string, content: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(content)
    copiedId.value = id
    if (copyTimer) clearTimeout(copyTimer)
    copyTimer = setTimeout(() => {
      if (copiedId.value === id) copiedId.value = null
    }, 1500)
  } catch {
    // 忽略剪贴板权限拒绝
  }
}

async function toggleWindowPin(): Promise<void> {
  const next = !dockState.pinned
  const result = await window.api?.idea.setQuickWindowPinned(next)
  dockState.pinned = typeof result === 'boolean' ? result : next
}

function collapseToCapsule(): void {
  void window.api?.idea.collapseQuickWindow()
}

function expandFromCapsule(): void {
  void window.api?.idea.openQuickWindow()
}

function openFullVault(): void {
  void window.api?.idea.openFullVault()
}

function onCapsulePointerDown(event: PointerEvent): void {
  if (event.button !== 0) return
  const target = event.currentTarget as HTMLElement | null
  target?.setPointerCapture?.(event.pointerId)
  pointerState = {
    pointerId: event.pointerId,
    startScreenX: event.screenX,
    startScreenY: event.screenY,
    startWinX: window.screenX,
    startWinY: window.screenY,
    dragged: false
  }
}

function onCapsulePointerMove(event: PointerEvent): void {
  if (!pointerState || event.pointerId !== pointerState.pointerId) return
  const dx = event.screenX - pointerState.startScreenX
  const dy = event.screenY - pointerState.startScreenY
  if (!pointerState.dragged && Math.hypot(dx, dy) >= 5) {
    pointerState.dragged = true
  }
  if (pointerState.dragged) {
    void window.api?.idea.moveDock(pointerState.startWinX + dx, pointerState.startWinY + dy)
  }
}

async function onCapsulePointerUp(event: PointerEvent): Promise<void> {
  if (!pointerState || event.pointerId !== pointerState.pointerId) return
  const target = event.currentTarget as HTMLElement | null
  if (target?.hasPointerCapture?.(event.pointerId)) {
    target.releasePointerCapture(event.pointerId)
  }
  const wasDragged = pointerState.dragged
  pointerState = null
  if (wasDragged) {
    const snapped = await window.api?.idea.snapDock()
    if (snapped) applyDockState(snapped)
  } else {
    expandFromCapsule()
  }
}

function onCapsulePointerCancel(): void {
  if (pointerState?.dragged) {
    void window.api?.idea.snapDock()
  }
  pointerState = null
}

function onCapsuleKeydown(event: KeyboardEvent): void {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault()
    expandFromCapsule()
  }
}

function handleWindowKeydown(event: KeyboardEvent): void {
  if (!dockState.expanded) return
  if (event.key === 'Escape') {
    if (editingId.value) {
      event.preventDefault()
      cancelEdit()
      return
    }
    if (ideaStore.searchQuery) {
      ideaStore.searchQuery = ''
      return
    }
    event.preventDefault()
    collapseToCapsule()
  }
}

onMounted(async () => {
  document.documentElement.setAttribute('data-transparent-window', 'true')
  void ideaStore.init()
  void aiStore.init()

  const initialDock = await window.api?.idea.getDockState()
  if (initialDock) {
    applyDockState(initialDock)
    if (initialDock.expanded) {
      void nextTick(() => textareaRef.value?.focus())
    }
  }

  unsubDockState =
    window.api?.idea.onDockState((state) => {
      applyDockState(state)
      if (state.expanded) {
        void nextTick(() => textareaRef.value?.focus())
      }
    }) ?? null

  unsubFocus =
    window.api?.idea.onFocusInput(() => {
      void nextTick(() => textareaRef.value?.focus())
    }) ?? null

  window.addEventListener('keydown', handleWindowKeydown)
})

onBeforeUnmount(() => {
  document.documentElement.removeAttribute('data-transparent-window')
  ai.stop()
  unsubDockState?.()
  unsubFocus?.()
  window.removeEventListener('keydown', handleWindowKeydown)
  if (copyTimer) clearTimeout(copyTimer)
  if (clipTimer) clearTimeout(clipTimer)
})
</script>

<template>
  <!-- Collapsed Desktop Edge Capsule -->
  <div v-if="!dockState.expanded" class="flex h-screen w-screen items-center bg-transparent select-none">
    <button
      type="button"
      class="idea-capsule group flex h-[72px] w-[46px] flex-col items-center justify-center gap-1 border transition-all duration-150 active:scale-95"
      :class="
        dockState.side === 'right'
          ? 'ml-auto rounded-l-2xl border-r-0 pl-0.5'
          : 'mr-auto rounded-r-2xl border-l-0 pr-0.5'
      "
      title="点击展开灵感快记，拖动可贴边调整位置"
      aria-label="展开桌面灵感快记"
      @pointerdown="onCapsulePointerDown"
      @pointermove="onCapsulePointerMove"
      @pointerup="onCapsulePointerUp"
      @pointercancel="onCapsulePointerCancel"
      @keydown="onCapsuleKeydown"
    >
      <svg
        class="h-4.5 w-4.5 shrink-0 transition-transform duration-150 group-hover:scale-110"
        style="color: var(--color-accent-hover)"
        fill="none"
        stroke="currentColor"
        stroke-width="1.8"
        viewBox="0 0 24 24"
      >
        <path
          stroke-linecap="round"
          stroke-linejoin="round"
          d="M12 18v-5.25m0 0a6.01 6.01 0 0 0 1.5-.189m-1.5.189a6.01 6.01 0 0 1-1.5-.189m3.75 7.478a12.06 12.06 0 0 1-4.5 0m3.75 2.383a14.406 14.406 0 0 1-3 0M14.25 18v-.192c0-.983.658-1.823 1.508-2.316a7.5 7.5 0 1 0-7.517 0c.85.493 1.509 1.333 1.509 2.316V18"
        />
      </svg>
      <span
        v-if="ideaStore.count > 0"
        class="rounded-full px-1.5 py-0.5 font-mono text-[10px] font-medium leading-none"
        style="background: var(--color-bg-overlay); color: var(--color-text-primary)"
      >
        {{ ideaStore.count > 99 ? '99+' : ideaStore.count }}
      </span>
      <span v-else class="text-[10px] font-medium leading-none" style="color: var(--color-text-secondary)">
        灵感
      </span>
    </button>
  </div>

  <!-- Expanded Quick Capture Panel -->
  <div v-else class="h-screen w-screen bg-transparent p-2 select-none">
    <main
      class="idea-quick-shell flex h-full w-full flex-col overflow-hidden rounded-2xl border"
      style="
        background: rgba(17, 18, 23, 0.96);
        border-color: rgba(255, 255, 255, 0.12);
        box-shadow: 0 12px 32px rgba(0, 0, 0, 0.55);
        color: var(--color-text-primary);
      "
    >
      <!-- Header -->
      <header
        class="flex h-10 shrink-0 cursor-move items-center justify-between border-b px-3 select-none"
        style="border-color: var(--color-border-muted); -webkit-app-region: drag"
      >
        <div class="flex items-center gap-2">
          <svg
            class="h-4 w-4 shrink-0"
            style="color: var(--color-accent-hover)"
            fill="none"
            stroke="currentColor"
            stroke-width="1.8"
            viewBox="0 0 24 24"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              d="M12 18v-5.25m0 0a6.01 6.01 0 0 0 1.5-.189m-1.5.189a6.01 6.01 0 0 1-1.5-.189m3.75 7.478a12.06 12.06 0 0 1-4.5 0m3.75 2.383a14.406 14.406 0 0 1-3 0M14.25 18v-.192c0-.983.658-1.823 1.508-2.316a7.5 7.5 0 1 0-7.517 0c.85.493 1.509 1.333 1.509 2.316V18"
            />
          </svg>
          <h1 class="text-xs font-semibold" style="color: var(--color-text-primary)">灵感快记</h1>
          <span
            class="rounded-full px-1.5 py-0.5 font-mono text-[10px] leading-none"
            style="background: var(--color-bg-overlay); color: var(--color-text-secondary)"
          >
            {{ ideaStore.count }}
          </span>
        </div>

        <div class="flex items-center gap-1" style="-webkit-app-region: no-drag">
          <button
            type="button"
            class="flex h-6 items-center rounded-md px-2 text-[11px] font-medium transition-colors hover:bg-white/[0.08]"
            style="color: var(--color-text-secondary)"
            title="在主应用中打开完整灵感库"
            @click="openFullVault"
          >
            完整库
          </button>

          <button
            type="button"
            class="flex h-6 items-center gap-1 rounded-md px-1.5 text-[11px] font-medium transition-colors hover:bg-white/[0.08]"
            :style="{
              background: dockState.pinned ? 'var(--color-accent-muted)' : 'transparent',
              color: dockState.pinned ? 'var(--color-accent-hover)' : 'var(--color-text-secondary)'
            }"
            :aria-pressed="dockState.pinned"
            :title="dockState.pinned ? '已固定展开（失焦不自动收起）' : '固定展开（失焦不自动收起）'"
            @click="toggleWindowPin"
          >
            <span>{{ dockState.pinned ? '已固定' : '固定' }}</span>
          </button>

          <button
            type="button"
            class="flex h-6 w-6 items-center justify-center rounded-md transition-colors hover:bg-white/[0.08]"
            style="color: var(--color-text-secondary)"
            title="收起为贴边胶囊 (Esc)"
            aria-label="收起为贴边胶囊"
            @click="collapseToCapsule"
          >
            <svg class="h-3.5 w-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
              <path
                v-if="dockState.side === 'right'"
                stroke-linecap="round"
                stroke-linejoin="round"
                d="m8.25 4.5 7.5 7.5-7.5 7.5"
              />
              <path
                v-else
                stroke-linecap="round"
                stroke-linejoin="round"
                d="M15.75 19.5 8.25 12l7.5-7.5"
              />
            </svg>
          </button>
        </div>
      </header>

      <!-- Quick Capture Form -->
      <form
        ref="formRef"
        class="shrink-0 border-b px-3 py-2.5"
        style="border-color: var(--color-border-muted)"
        @submit.prevent="handleSubmit"
      >
        <label for="quick-idea-input" class="sr-only">记录新灵感</label>
        <textarea
          id="quick-idea-input"
          ref="textareaRef"
          v-model="draft"
          class="quick-idea-textarea select-text rounded-lg border px-2.5 py-2 text-xs leading-relaxed outline-none transition-colors"
          style="
            background: var(--control-bg);
            border-color: var(--color-border-default);
            color: var(--color-text-primary);
          "
          placeholder="记下闪现的想法… 支持 #标签，Enter 保存"
          @keydown="handleTextareaKeydown"
        />

        <div class="mt-2 flex items-center justify-between gap-2">
          <div class="flex items-center gap-1.5">
            <button
              v-for="color in IDEA_COLOR_LIST"
              :key="color.id"
              type="button"
              class="flex h-5 w-5 items-center justify-center rounded-full border transition-transform"
              :class="draftColor === color.id ? 'scale-110' : 'opacity-70 hover:opacity-100'"
              :style="{
                borderColor: draftColor === color.id ? 'var(--color-text-primary)' : 'transparent',
                background: 'var(--control-bg)'
              }"
              :title="`分类：${color.label}`"
              :aria-label="`分类：${color.label}`"
              @click="draftColor = color.id"
            >
              <span class="h-2.5 w-2.5 rounded-full" :style="{ background: color.dot }" />
            </button>

            <button
              type="button"
              class="ml-1 h-6 rounded-md border px-2 text-[11px] transition-colors hover:border-indigo-500/40"
              style="
                background: var(--control-bg);
                border-color: var(--color-border-default);
                color: var(--color-text-secondary);
              "
              title="一键收入当前剪贴板文本"
              @click="handleClipboardImport"
            >
              {{ clipboardHint || '剪贴板' }}
            </button>
          </div>

          <button
            type="submit"
            :disabled="!canSubmit"
            class="h-7 shrink-0 rounded-lg px-3 text-xs font-medium text-white transition-opacity disabled:cursor-not-allowed disabled:opacity-40"
            style="background: var(--color-accent)"
          >
            {{ submitting ? '保存中…' : '记录' }}
          </button>
        </div>
      </form>

      <!-- Status, Search & Tag Filter -->
      <div
        v-if="ideaStore.count > 0"
        class="shrink-0 space-y-2 border-b px-3 py-2"
        style="border-color: var(--color-border-muted)"
      >
        <div class="flex items-center gap-1 overflow-x-auto pb-0.5">
          <button
            v-for="tab in [{ id: 'all' as const, label: '全部' }, ...IDEA_STATUS_LIST]"
            :key="tab.id"
            type="button"
            class="h-6 shrink-0 rounded-md border px-2 text-[10px] font-medium transition-colors"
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
            {{ tab.label }}
          </button>
        </div>

        <div class="relative flex items-center">
          <label for="quick-idea-search" class="sr-only">搜索灵感</label>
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
            id="quick-idea-search"
            v-model="ideaStore.searchQuery"
            type="search"
            class="h-7 w-full select-text rounded-lg border pl-8 pr-2.5 text-xs outline-none transition-colors"
            style="
              background: var(--control-bg);
              border-color: var(--color-border-default);
              color: var(--color-text-primary);
            "
            placeholder="搜索灵感或 #标签…"
          />
        </div>
      </div>

      <!-- Compact Feed -->
      <div class="flex-1 overflow-y-auto px-3 py-2.5 space-y-2">
        <div
          v-if="ideaStore.filteredItems.length === 0"
          class="rounded-xl border border-dashed px-4 py-8 text-center"
          style="border-color: var(--color-border-default)"
        >
          <p class="text-xs font-medium" style="color: var(--color-text-primary)">
            {{ ideaStore.count === 0 ? '还没有记下任何灵感' : '没有匹配的灵感' }}
          </p>
          <p class="mt-1 text-[11px]" style="color: var(--color-text-secondary)">
            {{
              ideaStore.count === 0
                ? '在上方输入想法并按 Enter，随时记录、无需切回主窗口。'
                : '试试更换状态、关键词或标签筛选。'
            }}
          </p>
        </div>

        <article
          v-for="item in ideaStore.filteredItems"
          :key="item.id"
          class="group relative rounded-xl border p-2.5 transition-colors hover:border-indigo-500/40"
          :style="{
            background: 'var(--control-bg)',
            borderColor: item.pinned ? 'rgba(99, 102, 241, 0.4)' : 'var(--color-border-muted)',
            borderLeftWidth: '3px',
            borderLeftColor: item.pinned
              ? 'var(--color-accent)'
              : getIdeaColorMeta(item.color).border
          }"
        >
          <div class="mb-1.5 flex items-center justify-between gap-2">
            <button
              type="button"
              class="rounded px-1.5 py-0.5 text-[10px] font-medium transition-opacity hover:opacity-85"
              :style="{
                background: getIdeaStatusMeta(item.status).badgeBg,
                color: getIdeaStatusMeta(item.status).badgeText
              }"
              title="点击切换状态"
              @click="cycleStatus(item)"
            >
              {{ getIdeaStatusMeta(item.status).label }}
            </button>
            <span class="text-[11px]" style="color: var(--color-text-secondary)">
              {{ formatIdeaRelativeTime(item.createdAt) }}
            </span>
          </div>

          <!-- Inline Edit Mode -->
          <div v-if="editingId === item.id" class="space-y-2">
            <textarea
              v-model="editingText"
              class="quick-edit-textarea select-text rounded-lg border px-2 py-1.5 text-xs leading-relaxed outline-none"
              style="
                background: var(--color-bg-elevated);
                border-color: var(--color-accent);
                color: var(--color-text-primary);
              "
              @keydown.ctrl.enter.prevent="saveEdit(item.id)"
            />
            <div class="flex items-center justify-end gap-1.5">
              <button
                type="button"
                class="h-6 rounded px-2 text-[11px] hover:bg-white/[0.08]"
                style="color: var(--color-text-secondary)"
                @click="cancelEdit"
              >
                取消
              </button>
              <button
                type="button"
                class="h-6 rounded px-2.5 text-[11px] font-medium text-white"
                style="background: var(--color-accent)"
                @click="saveEdit(item.id)"
              >
                保存
              </button>
            </div>
          </div>

          <!-- Normal Display -->
          <template v-else>
            <button
              type="button"
              class="w-full rounded-sm text-left"
              :title="isExpanded(item.id) ? '点击收起' : '点击展开全文（双击按钮编辑）'"
              @click="toggleExpandCard(item.id)"
              @dblclick="startEdit(item)"
            >
              <p
                class="select-text whitespace-pre-wrap break-words text-xs leading-relaxed"
                :class="{ 'line-clamp-3': !isExpanded(item.id) }"
                style="color: var(--color-text-primary)"
              >
                {{ item.content }}
              </p>
            </button>

            <div v-if="item.tags.length > 0" class="mt-1.5 flex flex-wrap gap-1">
              <button
                v-for="tag in item.tags"
                :key="tag"
                type="button"
                class="rounded px-1.5 py-0.5 text-[10px] font-medium transition-colors hover:bg-white/[0.08]"
                style="background: var(--color-accent-subtle); color: var(--color-accent-hover)"
                @click="ideaStore.setActiveTag(tag)"
              >
                #{{ tag }}
              </button>
            </div>

            <!-- AI Expansion Note -->
            <div v-if="displayAiNote(item)" class="mt-2 rounded-lg border p-2" style="border-color: var(--color-border-default); background: var(--color-bg-elevated)">
              <button
                type="button"
                class="flex w-full items-center justify-between text-[10px] font-medium"
                style="color: var(--color-accent-hover)"
                @click="toggleAiNoteOpen(item.id)"
              >
                <span>{{ ai.loading.value && aiTargetId === item.id ? 'AI 扩写中…' : 'AI 扩写方案' }}</span>
                <span>{{ openAiNoteIds.has(item.id) || (ai.loading.value && aiTargetId === item.id) ? '收起' : '展开' }}</span>
              </button>
              <pre
                v-if="openAiNoteIds.has(item.id) || (ai.loading.value && aiTargetId === item.id)"
                class="mt-1.5 select-text whitespace-pre-wrap break-words font-sans text-[11px] leading-relaxed"
                style="color: var(--color-text-primary)"
              >{{ displayAiNote(item) }}</pre>
            </div>

            <p
              v-if="aiNotice && aiTargetId === item.id"
              class="mt-1.5 text-[11px]"
              style="color: var(--color-warning)"
            >
              {{ aiNotice }}
            </p>
          </template>

          <div class="mt-2 flex items-center justify-end gap-1 opacity-75 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
            <button
              type="button"
              class="flex h-6 items-center gap-1 rounded px-1.5 text-[11px] transition-colors hover:bg-white/[0.08]"
              style="color: var(--color-accent-hover)"
              :disabled="ai.loading.value"
              title="AI 一键扩写"
              @click="runQuickAiExpand(item)"
            >
              {{ ai.loading.value && aiTargetId === item.id ? '生成中…' : 'AI 扩写' }}
            </button>

            <button
              type="button"
              class="flex h-6 items-center rounded px-1.5 text-[11px] transition-colors hover:bg-white/[0.08]"
              style="color: var(--color-text-secondary)"
              title="就地编辑"
              @click="startEdit(item)"
            >
              编辑
            </button>

            <button
              type="button"
              class="flex h-6 items-center gap-1 rounded px-1.5 text-[11px] transition-colors hover:bg-white/[0.08]"
              style="color: var(--color-text-secondary)"
              :title="copiedId === item.id ? '已复制' : '复制内容'"
              @click="copyIdea(item.id, item.content)"
            >
              <span v-if="copiedId === item.id" style="color: var(--color-success)">已复制</span>
              <span v-else>复制</span>
            </button>

            <button
              type="button"
              class="flex h-6 items-center rounded px-1.5 text-[11px] transition-colors hover:bg-white/[0.08]"
              :style="{
                color: item.pinned ? 'var(--color-accent-hover)' : 'var(--color-text-secondary)'
              }"
              :title="item.pinned ? '取消置顶' : '置顶'"
              @click="ideaStore.togglePin(item.id)"
            >
              {{ item.pinned ? '已顶' : '置顶' }}
            </button>

            <button
              type="button"
              class="flex h-6 items-center rounded px-1.5 text-[11px] transition-colors hover:bg-rose-500/20 hover:text-rose-400"
              style="color: var(--color-text-secondary)"
              title="删除"
              @click="ideaStore.removeIdea(item.id)"
            >
              删除
            </button>
          </div>
        </article>
      </div>
    </main>
  </div>
</template>

<style scoped>
.idea-capsule {
  background: rgba(17, 18, 23, 0.78);
  border-color: rgba(255, 255, 255, 0.14);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.45);
  cursor: pointer;
}

.idea-capsule:hover {
  background: rgba(17, 18, 23, 0.96);
  border-color: rgba(99, 102, 241, 0.55);
}

.idea-capsule:focus-visible,
.idea-quick-shell :is(button, textarea, input):focus-visible {
  outline: 2px solid var(--color-accent-hover);
  outline-offset: 2px;
}

.quick-idea-textarea,
.quick-edit-textarea {
  field-sizing: content;
  width: 100%;
  height: auto;
  min-block-size: 2.5lh;
  max-block-size: 6lh;
  resize: none;
}

.quick-idea-textarea::placeholder,
#quick-idea-search::placeholder {
  color: var(--color-text-secondary);
  opacity: 0.75;
}

.quick-idea-textarea:focus,
#quick-idea-search:focus {
  border-color: var(--color-accent);
}
</style>

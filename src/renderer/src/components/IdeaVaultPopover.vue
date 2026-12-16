<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { formatIdeaRelativeTime, getIdeaColorMeta, getIdeaStatusMeta } from '@shared/idea'
import { formatShortcut } from '@shared/shortcuts'
import { useIdeaStore, useNavStore, usePrefsStore, useTabStore } from '../stores'

const ideaStore = useIdeaStore()
const prefsStore = usePrefsStore()
const tabStore = useTabStore()
const navStore = useNavStore()

const popoverRef = ref<HTMLElement | null>(null)
const formRef = ref<HTMLFormElement | null>(null)
const textareaRef = ref<HTMLTextAreaElement | null>(null)

const draft = ref('')
const submitting = ref(false)
const copiedId = ref<string | null>(null)
const expandedIds = ref<Set<string>>(new Set())
let copyTimer: ReturnType<typeof setTimeout> | null = null

const canSubmit = computed(() => draft.value.trim().length > 0 && !submitting.value)
const globalShortcutLabel = computed(() => {
  const key = prefsStore.state.settings.ideaKey
  return key ? formatShortcut(key) : 'Alt + I'
})

function isExpanded(id: string): boolean {
  return expandedIds.value.has(id)
}

function toggleExpand(id: string): void {
  const next = new Set(expandedIds.value)
  if (next.has(id)) {
    next.delete(id)
  } else {
    next.add(id)
  }
  expandedIds.value = next
}

async function handleSubmit(): Promise<void> {
  const content = draft.value.trim()
  if (!content || submitting.value) return
  submitting.value = true
  try {
    await ideaStore.addIdea(content)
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

function closePopover(): void {
  popoverRef.value?.hidePopover?.()
}

function openQuickWindow(): void {
  closePopover()
  void window.api?.idea.openQuickWindow()
}

function openFullVault(): void {
  closePopover()
  navStore.exitSettings()
  tabStore.openTool('idea-vault')
}

function handlePopoverToggle(event: Event): void {
  const toggleEvent = event as ToggleEvent
  if (toggleEvent.newState === 'open') {
    void ideaStore.init()
    void nextTick(() => {
      textareaRef.value?.focus()
    })
  }
}

function handleWindowKeydown(event: KeyboardEvent): void {
  if ((event.ctrlKey || event.metaKey) && event.shiftKey && !event.altKey) {
    if (event.key.toLowerCase() === 'i') {
      event.preventDefault()
      popoverRef.value?.togglePopover?.()
    }
  }
}

onMounted(() => {
  void ideaStore.init()
  window.addEventListener('keydown', handleWindowKeydown)
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleWindowKeydown)
  if (copyTimer) clearTimeout(copyTimer)
})
</script>

<template>
  <div class="relative flex items-center" style="-webkit-app-region: no-drag">
    <button
      type="button"
      popovertarget="idea-vault-popover"
      class="idea-vault-trigger flex h-7 items-center gap-1.5 rounded-md px-2 text-xs font-medium transition-colors hover:bg-white/[0.08]"
      style="color: var(--color-text-secondary)"
      title="灵感库 (Ctrl+Shift+I)"
    >
      <svg
        class="h-3.5 w-3.5 shrink-0"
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
      <span>灵感</span>
      <span
        v-if="ideaStore.count > 0"
        class="inline-flex min-w-[18px] items-center justify-center rounded-full px-1.5 py-0.5 font-mono text-[10px] leading-none"
        style="background: var(--color-bg-overlay); color: var(--color-text-secondary)"
      >
        {{ ideaStore.count }}
      </span>
    </button>

    <div
      id="idea-vault-popover"
      ref="popoverRef"
      popover="auto"
      class="idea-vault-panel flex flex-col overflow-hidden text-left select-none"
      @toggle="handlePopoverToggle"
    >
      <!-- Header -->
      <div
        class="flex shrink-0 items-center justify-between border-b px-3.5 py-2.5"
        style="border-color: var(--color-border-muted)"
      >
        <div class="flex items-center gap-2">
          <span class="text-xs font-semibold" style="color: var(--color-text-primary)">灵感库</span>
          <span
            class="rounded-full px-1.5 py-0.5 font-mono text-[10px] leading-none"
            style="background: var(--color-bg-overlay); color: var(--color-text-secondary)"
          >
            {{ ideaStore.count }}
          </span>
        </div>

        <div class="flex items-center gap-1">
          <button
            type="button"
            class="flex h-6 items-center rounded-md px-1.5 text-[11px] transition-colors hover:bg-white/[0.08]"
            style="color: var(--color-text-secondary)"
            title="在工作区打开完整灵感库"
            @click="openFullVault"
          >
            <span>完整库</span>
          </button>

          <button
            type="button"
            class="flex h-6 items-center gap-1 rounded-md px-1.5 text-[11px] transition-colors hover:bg-white/[0.08]"
            style="color: var(--color-text-secondary)"
            :title="`打开独立浮窗 (${globalShortcutLabel})`"
            @click="openQuickWindow"
          >
            <svg class="h-3 w-3" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" d="M13.5 6H5.25A2.25 2.25 0 0 0 3 8.25v10.5A2.25 2.25 0 0 0 5.25 21h10.5A2.25 2.25 0 0 0 18 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25" />
            </svg>
            <span>独立浮窗</span>
          </button>

          <button
            type="button"
            class="flex h-6 w-6 items-center justify-center rounded-md transition-colors hover:bg-white/[0.08]"
            style="color: var(--color-text-secondary)"
            title="关闭 (Esc)"
            aria-label="关闭灵感库"
            @click="closePopover"
          >
            <svg class="h-3.5 w-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
              <path stroke-linecap="round" d="m6 6 12 12M6 18 18 6" />
            </svg>
          </button>
        </div>
      </div>

      <!-- Quick Capture Form -->
      <form
        ref="formRef"
        class="shrink-0 border-b px-3.5 py-3"
        style="border-color: var(--color-border-muted)"
        @submit.prevent="handleSubmit"
      >
        <label for="idea-capture-input" class="sr-only">记录新灵感</label>
        <textarea
          id="idea-capture-input"
          ref="textareaRef"
          v-model="draft"
          class="idea-capture-textarea select-text rounded-lg border px-2.5 py-2 text-xs leading-relaxed outline-none transition-colors"
          style="
            background: var(--control-bg);
            border-color: var(--color-border-default);
            color: var(--color-text-primary);
          "
          placeholder="记下闪现的想法… 支持 #标签，Enter 保存"
          @keydown="handleTextareaKeydown"
        />

        <div class="mt-2 flex items-center justify-between gap-2">
          <span class="text-[11px]" style="color: var(--color-text-secondary)">
            Shift+Enter 换行 · 全局 {{ globalShortcutLabel }}
          </span>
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

      <!-- Filter & Tags (only when items exist) -->
      <div
        v-if="ideaStore.count > 0"
        class="shrink-0 space-y-2 border-b px-3.5 py-2.5"
        style="border-color: var(--color-border-muted)"
      >
        <div class="relative flex items-center">
          <label for="idea-search-input" class="sr-only">搜索灵感</label>
          <svg
            class="pointer-events-none absolute left-2.5 h-3.5 w-3.5"
            style="color: var(--color-text-secondary)"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            viewBox="0 0 24 24"
          >
            <path stroke-linecap="round" stroke-linejoin="round" d="m21 21-4.35-4.35m0 0A7.5 7.5 0 1 0 6.04 6.04a7.5 7.5 0 0 0 10.61 10.61Z" />
          </svg>
          <input
            id="idea-search-input"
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

        <div v-if="ideaStore.allTags.length > 0" class="flex items-center gap-1.5 overflow-x-auto pb-0.5">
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
                ideaStore.activeTag === tag
                  ? 'var(--color-text-primary)'
                  : 'var(--color-text-secondary)'
            }"
            @click="ideaStore.setActiveTag(tag)"
          >
            #{{ tag }}
          </button>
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
                ? '在上方输入想法并按 Enter，即可随时沉淀。'
                : '试试更换关键词或取消标签筛选。'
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
          <button
            type="button"
            class="w-full text-left rounded-sm"
            :title="isExpanded(item.id) ? '点击收起' : '点击展开全文'"
            @click="toggleExpand(item.id)"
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

          <div class="mt-2 flex items-center justify-between gap-2">
            <div class="flex items-center gap-1.5">
              <span
                class="rounded px-1.5 py-0.5 text-[10px] font-medium"
                :style="{
                  background: getIdeaStatusMeta(item.status).badgeBg,
                  color: getIdeaStatusMeta(item.status).badgeText
                }"
              >
                {{ getIdeaStatusMeta(item.status).label }}
              </span>
              <span class="text-[11px]" style="color: var(--color-text-secondary)">
                {{ formatIdeaRelativeTime(item.createdAt) }}
              </span>
            </div>

            <div class="flex items-center gap-1 opacity-75 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
              <button
                type="button"
                class="flex h-6 items-center gap-1 rounded px-1.5 text-[11px] transition-colors hover:bg-white/[0.08]"
                style="color: var(--color-text-secondary)"
                :title="copiedId === item.id ? '已复制' : '复制内容'"
                @click="copyIdea(item.id, item.content)"
              >
                <span v-if="copiedId === item.id" style="color: var(--color-success)">已复制</span>
                <svg
                  v-else
                  class="h-3.5 w-3.5"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.8"
                  viewBox="0 0 24 24"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    d="M15.75 17.25v3.375c0 .621-.504 1.125-1.125 1.125h-9.75a1.125 1.125 0 0 1-1.125-1.125V7.875c0-.621.504-1.125 1.125-1.125H6.75a9.06 9.06 0 0 1 1.5.124m7.5 10.376h3.375c.621 0 1.125-.504 1.125-1.125V11.25c0-4.46-3.243-8.161-7.5-8.876a9.06 9.06 0 0 0-1.5-.124H9.375c-.621 0-1.125.504-1.125 1.125v3.5m7.5 10.375H9.375a1.125 1.125 0 0 1-1.125-1.125v-9.25m12 6.625v-1.875a3.375 3.375 0 0 0-3.375-3.375h-1.5a1.125 1.125 0 0 1-1.125-1.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H9.75"
                  />
                </svg>
              </button>

              <button
                type="button"
                class="flex h-6 w-6 items-center justify-center rounded transition-colors hover:bg-white/[0.08]"
                :style="{
                  color: item.pinned ? 'var(--color-accent-hover)' : 'var(--color-text-secondary)'
                }"
                :title="item.pinned ? '取消置顶' : '置顶'"
                :aria-label="item.pinned ? '取消置顶' : '置顶'"
                @click="ideaStore.togglePin(item.id)"
              >
                <svg class="h-3.5 w-3.5" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24">
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    d="M16.5 3.75V16.5L12 14.25 7.5 16.5V3.75m9 0H18A2.25 2.25 0 0 1 20.25 6v12A2.25 2.25 0 0 1 18 20.25H6A2.25 2.25 0 0 1 3.75 18V6A2.25 2.25 0 0 1 6 3.75h1.5m9 0h-9"
                  />
                </svg>
              </button>

              <button
                type="button"
                class="flex h-6 w-6 items-center justify-center rounded transition-colors hover:bg-rose-500/20 hover:text-rose-400"
                style="color: var(--color-text-secondary)"
                title="删除"
                aria-label="删除灵感"
                @click="ideaStore.removeIdea(item.id)"
              >
                <svg class="h-3.5 w-3.5" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24">
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0"
                  />
                </svg>
              </button>
            </div>
          </div>
        </article>
      </div>
    </div>
  </div>
</template>

<style>
.idea-vault-trigger {
  anchor-name: --idea-vault-trigger;
}

.idea-capture-textarea {
  field-sizing: content;
  width: 100%;
  height: auto;
  min-block-size: 2.5lh;
  max-block-size: 6lh;
  resize: none;
}

.idea-capture-textarea::placeholder,
#idea-search-input::placeholder {
  color: var(--color-text-secondary);
  opacity: 0.75;
}

.idea-capture-textarea:focus,
#idea-search-input:focus {
  border-color: var(--color-accent);
}

.idea-vault-trigger:focus-visible,
#idea-vault-popover :is(button, textarea, input):focus-visible {
  outline: 2px solid var(--color-accent-hover);
  outline-offset: 2px;
}

#idea-vault-popover {
  width: 340px;
  max-width: calc(100vw - 24px);
  max-height: 460px;
  background: var(--panel-strong-bg);
  border: 1px solid var(--panel-border);
  border-radius: 14px;
  backdrop-filter: blur(18px);
  -webkit-backdrop-filter: blur(18px);
  box-shadow: 0 20px 50px -12px rgba(0, 0, 0, 0.65);
  color: var(--color-text-primary);
  opacity: 0;
  transition-property: opacity, transform, display, overlay;
  transition-duration: 0.2s;
  transition-timing-function: cubic-bezier(0.16, 1, 0.3, 1);
  transition-behavior: allow-discrete;
}

@media (prefers-reduced-motion: no-preference) {
  #idea-vault-popover {
    transform: translateY(-6px) scale(0.97);
  }
}

#idea-vault-popover:popover-open {
  display: flex;
  opacity: 1;

  @starting-style {
    opacity: 0;
  }

  @media (prefers-reduced-motion: no-preference) {
    transform: translateY(0) scale(1);

    @starting-style {
      transform: translateY(-6px) scale(0.97);
    }
  }
}

@media (prefers-reduced-motion: reduce) {
  #idea-vault-popover {
    transition-duration: 0.1s;
  }
}

@supports (position-area: block-end) {
  #idea-vault-popover {
    position-anchor: --idea-vault-trigger;
    inset: auto;
    margin: 0;
    margin-block-start: 6px;
    position-area: block-end span-inline-start;
    position-try-fallbacks: flip-block, flip-inline, flip-block flip-inline;
  }
}

@supports not (position-area: block-end) {
  #idea-vault-popover {
    position: fixed;
    top: 46px;
    right: 12px;
    inset-block-end: auto;
    inset-inline-start: auto;
    margin: 0;
  }
}
</style>

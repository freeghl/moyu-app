<script setup lang="ts">
import { computed } from 'vue'
import { renderMarkdown } from '@/utils/markdown'

const props = withDefaults(defineProps<{
  content: string
  compact?: boolean
}>(), {
  compact: false
})

const html = computed(() => renderMarkdown(props.content))
</script>

<template>
  <div class="md-content" :class="{ 'is-compact': compact }" v-html="html" />
</template>

<style scoped>
.md-content {
  min-width: 0;
  color: var(--color-text-primary);
  font-size: 0.875rem;
  line-height: 1.7;
  user-select: text;
  overflow-wrap: anywhere;
}

.md-content.is-compact {
  font-size: 0.8125rem;
  line-height: 1.6;
}

.md-content :deep(> :first-child) {
  margin-top: 0;
}

.md-content :deep(> :last-child) {
  margin-bottom: 0;
}

.md-content :deep(p) {
  margin: 0.45em 0;
  color: inherit;
  font-size: inherit;
  line-height: inherit;
}

.md-content :deep(h1),
.md-content :deep(h2),
.md-content :deep(h3),
.md-content :deep(h4),
.md-content :deep(h5),
.md-content :deep(h6) {
  margin: 0.85em 0 0.4em;
  font-weight: 600;
  line-height: 1.4;
  color: var(--color-text-primary);
}

.md-content :deep(h1) {
  font-size: 1.25em;
  padding-bottom: 0.25em;
  border-bottom: 1px solid var(--color-border-default);
}

.md-content :deep(h2) {
  font-size: 1.15em;
  padding-bottom: 0.25em;
  border-bottom: 1px solid var(--color-border-default);
}

.md-content :deep(h3) {
  font-size: 1.05em;
}

.md-content :deep(h4),
.md-content :deep(h5),
.md-content :deep(h6) {
  font-size: 1em;
}

.md-content :deep(ul),
.md-content :deep(ol) {
  margin: 0.45em 0;
  padding-left: 1.4em;
}

.md-content :deep(ul) {
  list-style: disc;
}

.md-content :deep(ol) {
  list-style: decimal;
}

.md-content :deep(li + li) {
  margin-top: 0.2em;
}

.md-content :deep(li > input[type='checkbox']) {
  margin-right: 0.4em;
  vertical-align: middle;
  accent-color: var(--color-accent);
}

.md-content :deep(strong) {
  font-weight: 600;
  color: var(--color-text-primary);
}

.md-content :deep(em) {
  font-style: italic;
}

.md-content :deep(a) {
  color: var(--color-accent-hover);
  text-decoration: underline;
  text-underline-offset: 2px;
}

.md-content :deep(blockquote) {
  margin: 0.5em 0;
  padding: 0.35em 0.85em;
  border-left: 3px solid var(--color-accent);
  background: var(--color-accent-subtle);
  color: var(--color-text-secondary);
  border-radius: 0 0.35rem 0.35rem 0;
}

.md-content :deep(hr) {
  margin: 0.8em 0;
  border: 0;
  border-top: 1px solid var(--color-border-default);
}

.md-content :deep(:not(pre) > code) {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 0.85em;
  padding: 0.12em 0.38em;
  border-radius: 0.3rem;
  background: var(--color-bg-muted);
  border: 1px solid var(--color-border-default);
  color: var(--color-text-primary);
  white-space: break-spaces;
}

.md-content :deep(pre) {
  margin: 0.6em 0;
  padding: 0.75rem 0.9rem;
  border-radius: 0.55rem;
  background: #12161e;
  border: 1px solid var(--color-border-default);
  overflow-x: auto;
  max-height: 26rem;
}

.md-content :deep(pre code) {
  display: block;
  padding: 0;
  border: 0;
  background: transparent;
  color: #e4e4e7;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 0.8rem;
  line-height: 1.55;
  white-space: pre;
  overflow: visible;
  max-height: none;
}

.md-content :deep(table) {
  width: 100%;
  border-collapse: collapse;
  margin: 0.6em 0;
  font-size: 0.85em;
  display: block;
  overflow-x: auto;
}

.md-content :deep(th),
.md-content :deep(td) {
  border: 1px solid var(--color-border-default);
  padding: 0.4em 0.65em;
  text-align: left;
}

.md-content :deep(th) {
  background: var(--color-bg-muted);
  font-weight: 600;
  color: var(--color-text-primary);
}
</style>

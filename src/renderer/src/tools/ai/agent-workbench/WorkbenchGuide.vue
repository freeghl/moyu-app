<script setup lang="ts">
import manual from '../../../../../../docs/agent-workbench.md?raw'

// Only render the block types used in the bundled guide. Keep all examples as text.
const sections = manual.trim().replace(/\r\n/g, '\n').replace(/^# /, '').split(/^## /m).map(chapter => {
  const [heading, ...paragraphs] = chapter.trim().split(/\n\n+/)
  const blocks = paragraphs.map(text => {
    if (text.startsWith('> ')) return { tag: 'ol', flow: true, items: text.slice(2).split(' → ') }
    const tag = text.startsWith('- ') ? 'ul' : /^\d+\. /.test(text) ? 'ol' : 'p'
    return { tag, flow: false, items: text.split('\n').map(line => line.replace(/^(?:-|\d+\.) /, '')) }
  })
  return { heading, blocks }
})
</script>

<template>
  <article class="guide">
    <component v-for="(section, index) in sections" :key="section.heading"
      :is="index ? 'details' : 'section'" :open="index === 1">
      <summary v-if="index">{{ section.heading }}</summary>
      <header v-else><h2>{{ section.heading }}</h2></header>
      <component v-for="(block, i) in section.blocks" :key="i" :is="block.tag" :class="{ steps: block.flow }">
        <component v-for="(line, j) in block.items" :key="j" :is="block.tag === 'p' ? 'span' : 'li'">
          <template v-for="(part, k) in line.split('`')" :key="k">
            <code v-if="k % 2">{{ part }}</code>
            <template v-else>{{ part }}</template>
          </template>
        </component>
      </component>
    </component>
  </article>
</template>

<style scoped>
.agent-desk .guide {
  gap: .75rem;
  line-height: 1.8;
  user-select: text;
}
.guide summary { font-weight: 600; padding: .2rem; }
.guide summary::marker, .guide li::marker { color: var(--color-accent-hover); }
.guide details > * + * { margin-block: .75rem; }
.guide ul { list-style: disc; }
.guide ol { list-style: decimal; }
.guide :is(ul, ol):not(.steps) { padding-inline-start: 1.6rem; }
.guide li + li { margin-top: .55rem; }
.guide code { background: var(--control-bg); padding: .1rem .3rem; border-radius: .25rem; }
.guide .steps { display: flex; flex-wrap: wrap; gap: .5rem; list-style: none; }
.guide .steps li { margin: 0; padding: .25rem .55rem; background: var(--color-accent-muted); border-radius: .4rem; }
.guide .steps li:not(:last-child)::after { content: ' →'; color: var(--color-accent-hover); }
</style>

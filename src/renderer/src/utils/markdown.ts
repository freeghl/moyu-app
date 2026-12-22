import { Marked } from 'marked'
import DOMPurify from 'dompurify'

const md = new Marked({
  gfm: true,
  breaks: true
})

DOMPurify.addHook('afterSanitizeAttributes', (node) => {
  if (node.tagName === 'A') {
    node.setAttribute('target', '_blank')
    node.setAttribute('rel', 'noopener noreferrer')
  }
})

export function renderMarkdown(content: string): string {
  if (!content) return ''
  const rawHtml = md.parse(content, { async: false }) as string
  return DOMPurify.sanitize(rawHtml, {
    ADD_ATTR: ['target', 'rel']
  })
}

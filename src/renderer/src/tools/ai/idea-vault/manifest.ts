import type { ToolManifest } from '@shared/types'

export const manifest: ToolManifest = {
  id: 'idea-vault',
  name: '灵感库',
  description: '沉淀闪念灵感，支持状态流转、色标分类、AI 扩写拆解与 Markdown 导出',
  icon: '💡',
  category: 'ai',
  keywords: ['idea', '灵感', '便签', '闪念', '笔记', 'ai', 'markdown', '待办'],
  component: () => import('./index.vue')
}

export default manifest

import type { ToolManifest } from '@shared/types'

export const manifest: ToolManifest = {
  id: 'junk-cleaner',
  name: '垃圾清理',
  description: '清理系统临时文件、AI 模型与推理缓存、AI 编程助手日志及开发冗余文件',
  icon: 'CLN',
  category: 'system',
  keywords: ['垃圾', '清理', '缓存', 'AI', '模型', '临时文件', '磁盘', '释放空间', 'cleaner', 'HuggingFace', 'Ollama'],
  component: () => import('./index.vue')
}

export default manifest

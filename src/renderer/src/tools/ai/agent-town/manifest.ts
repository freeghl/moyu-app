import type { ToolManifest } from '@shared/types'

export default {
  id: 'agent-town',
  name: 'Agent 小镇',
  description: '将工作台 Token 兑换为构建金，可视化观察 AI 团队自主建造、演进与交流的小镇',
  icon: '🏘️',
  category: 'ai',
  keywords: ['agent', '小镇', 'town', 'token', '构建金', '建筑', '团队', '可视化', '演进'],
  component: () => import('./index.vue')
} satisfies ToolManifest

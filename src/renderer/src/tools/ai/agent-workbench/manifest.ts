import type { ToolManifest } from '@shared/types'

export default {
  id: 'agent-workbench',
  name: 'Agent 工作台',
  description: '组建多 Agent 团队，拆解开发任务、审核方案与文件变更',
  icon: '🧩',
  category: 'ai',
  keywords: ['agent', '协作', '任务', 'codex', 'claude', '智能体'],
  component: () => import('./index.vue')
} satisfies ToolManifest

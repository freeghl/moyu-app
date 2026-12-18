import type { Phase } from '@shared/agent'

export const labels: Record<Phase, string> = {
  planning: '规划中', question: '待澄清', approval: '待审批', executing: '执行中',
  checkpoint: '待确认', reviewing: '复核中', acceptance: '待验收', paused: '已暂停',
  failed: '执行失败', done: '已完成', cancelled: '已取消'
}

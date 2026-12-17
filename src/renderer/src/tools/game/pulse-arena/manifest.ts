import type { ToolManifest } from '@shared/types'

export const manifest: ToolManifest = {
  id: 'pulse-arena',
  name: '脉冲竞技场',
  description: '海关货场 3D 战术射击，单人练枪或局域网 1v1，先得 5 分获胜',
  category: 'game',
  icon: '🎯',
  keywords: ['FPS', '联机', '游戏', '射击', '双人', '局域网'],
  component: () => import('./index.vue')
}

export default manifest

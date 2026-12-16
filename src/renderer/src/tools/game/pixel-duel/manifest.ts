import type { ToolManifest } from '@shared/types'

export const manifest: ToolManifest = {
  id: 'pixel-duel',
  name: '霓虹对决',
  description: '多名英雄可选，四座擂台。单人训练或局域网双人对战，三局两胜',
  category: 'game',
  icon: '🎮',
  keywords: ['游戏', '双人', '联机', '格斗', '动漫', 'PK', '4399'],
  component: () => import('./index.vue')
}

export default manifest

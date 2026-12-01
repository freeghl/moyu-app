import type { ToolManifest } from '@shared/types'

export const manifest: ToolManifest = {
  id: 'desktop-hover-video',
  name: '桌面悬浮视频',
  description: '按快捷键在当前鼠标位置随机播放 TikTok、抖音或哔哩哔哩推荐视频',
  icon: 'VID',
  category: 'system',
  keywords: ['桌面', '悬浮', '视频', '快捷键', '播放', '浮窗'],
  component: () => import('./index.vue')
}

export default manifest

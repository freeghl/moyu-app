import type { ToolManifest } from '@shared/types'

export const manifest: ToolManifest = {
  id: 'cookie-sync',
  name: '站点 Cookie 同步',
  description: '读取本地浏览器或文本导入指定网站 Cookie，并注入摸鱼浏览器访问',
  icon: '🍪',
  category: 'network',
  keywords: ['cookie', '浏览器', '同步', '登录', 'chrome', 'edge', 'firefox', '摸鱼'],
  component: () => import('./index.vue')
}

export default manifest

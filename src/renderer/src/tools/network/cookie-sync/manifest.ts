import type { ToolManifest } from '@shared/types'

export const manifest: ToolManifest = {
  id: 'cookie-sync',
  name: '站点 Cookie 同步',
  description: '从本地浏览器或文本导入指定网站的 Cookie，查看和清除应用内临时会话中的 Cookie',
  icon: '🍪',
  category: 'network',
  keywords: ['cookie', '浏览器', '同步', '登录', 'chrome', 'edge', 'firefox'],
  component: () => import('./index.vue')
}

export default manifest

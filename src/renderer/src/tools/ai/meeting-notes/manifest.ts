import type { ToolManifest } from '@shared/types'

export const manifest: ToolManifest = {
  id: 'meeting-notes',
  name: '会议纪要',
  description: '离线会议录音与音频导入，支持实时字幕预览、多说话人声纹分离、自定义说话人姓名、回放检索与 Markdown 导出',
  icon: '🎙️',
  category: 'ai',
  keywords: ['meeting', '会议', '纪要', '录音', '转文字', 'asr', '说话人', '字幕', '语音', 'sherpa'],
  component: () => import('./index.vue')
}

export default manifest

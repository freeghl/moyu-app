import type {
  TownBuildingStyle,
  TownLogType,
  TownResidentStatus
} from '@shared/agentTown'
import type { TownLogMeta, TownStatusMeta, TownStyleMeta } from './types'

export const TOWN_STATUS_META: Record<TownResidentStatus, TownStatusMeta> = {
  working: {
    label: '工作中',
    fallbackActivity: '正在处理工作台任务',
    color: '#38bdf8',
    bg: 'rgba(56, 189, 248, 0.14)',
    border: 'rgba(56, 189, 248, 0.42)',
    dotClass: 'bg-sky-400',
    pulse: true
  },
  building: {
    label: '建造中',
    fallbackActivity: '正在规划施工',
    color: '#f59e0b',
    bg: 'rgba(245, 158, 11, 0.14)',
    border: 'rgba(245, 158, 11, 0.45)',
    dotClass: 'bg-amber-400',
    pulse: true
  },
  chatting: {
    label: '交流中',
    fallbackActivity: '正在与其他团队交流',
    color: '#a78bfa',
    bg: 'rgba(167, 139, 250, 0.15)',
    border: 'rgba(167, 139, 250, 0.45)',
    dotClass: 'bg-violet-400',
    pulse: true
  },
  wandering: {
    label: '巡视中',
    fallbackActivity: '在小镇里闲逛巡视',
    color: '#10b981',
    bg: 'rgba(16, 185, 129, 0.12)',
    border: 'rgba(16, 185, 129, 0.36)',
    dotClass: 'bg-emerald-400',
    pulse: false
  }
}

export const TOWN_STYLE_META: Record<TownBuildingStyle, TownStyleMeta> = {
  minimal: {
    label: '极简',
    bgGradient: 'linear-gradient(145deg, rgba(46, 52, 68, 0.92), rgba(24, 27, 36, 0.96))',
    borderColor: 'rgba(148, 163, 184, 0.35)',
    accentColor: '#94a3b8',
    roofColor: 'rgba(226, 232, 240, 0.12)'
  },
  cyber: {
    label: '赛博',
    bgGradient: 'linear-gradient(145deg, rgba(24, 48, 74, 0.92), rgba(18, 22, 42, 0.96))',
    borderColor: 'rgba(56, 189, 248, 0.46)',
    accentColor: '#38bdf8',
    roofColor: 'rgba(56, 189, 248, 0.18)'
  },
  classic: {
    label: '古典',
    bgGradient: 'linear-gradient(145deg, rgba(64, 48, 34, 0.9), rgba(32, 25, 22, 0.96))',
    borderColor: 'rgba(251, 191, 36, 0.4)',
    accentColor: '#fbbf24',
    roofColor: 'rgba(251, 191, 36, 0.16)'
  },
  eco: {
    label: '生态',
    bgGradient: 'linear-gradient(145deg, rgba(20, 56, 44, 0.9), rgba(16, 28, 26, 0.96))',
    borderColor: 'rgba(52, 211, 153, 0.42)',
    accentColor: '#34d399',
    roofColor: 'rgba(52, 211, 153, 0.16)'
  },
  industrial: {
    label: '工业',
    bgGradient: 'linear-gradient(145deg, rgba(58, 42, 36, 0.9), rgba(28, 22, 24, 0.96))',
    borderColor: 'rgba(249, 115, 22, 0.42)',
    accentColor: '#fb923c',
    roofColor: 'rgba(249, 115, 22, 0.15)'
  },
  arcane: {
    label: '奥术',
    bgGradient: 'linear-gradient(145deg, rgba(48, 32, 74, 0.92), rgba(24, 18, 38, 0.96))',
    borderColor: 'rgba(167, 139, 250, 0.48)',
    accentColor: '#a78bfa',
    roofColor: 'rgba(167, 139, 250, 0.2)'
  }
}

export const TOWN_LOG_META: Record<TownLogType, TownLogMeta> = {
  token_exchange: { label: 'Token 兑换', icon: '🪙', color: '#fbbf24' },
  build: { label: '新建建筑', icon: '🏗️', color: '#34d399' },
  construct: { label: '参与施工', icon: '👷', color: '#f59e0b' },
  upgrade: { label: '建筑升级', icon: '⬆️', color: '#38bdf8' },
  facility_income: { label: '公共收益', icon: '🏛️', color: '#4ade80' },
  facility_use: { label: '设施消费', icon: '🏪', color: '#2dd4bf' },
  chat: { label: '团队交流', icon: '💬', color: '#a78bfa' },
  loan: { label: '借贷协商', icon: '🤝', color: '#f472b6' },
  upkeep: { label: '每日开销', icon: '💸', color: '#fb923c' },
  vanish: { label: '团队消失', icon: '💨', color: '#f87171' },
  activity: { label: '小镇动态', icon: '✨', color: '#94a3b8' }
}

export function formatCompactNumber(value: number): string {
  if (!Number.isFinite(value)) return '0'
  if (Math.abs(value) >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`
  if (Math.abs(value) >= 10_000) return `${(value / 1_000).toFixed(1)}K`
  if (Math.abs(value) >= 1_000) return `${(value / 1_000).toFixed(2)}K`
  if (Number.isInteger(value)) return String(value)
  return value.toFixed(1)
}

export function formatGold(value: number): string {
  if (!Number.isFinite(value)) return '0'
  return Number.isInteger(value) ? String(value) : value.toFixed(2).replace(/\.?0+$/, '')
}

export function formatRelativeTime(timestamp: number): string {
  if (!timestamp) return '—'
  const diff = Math.max(0, Date.now() - timestamp)
  if (diff < 10_000) return '刚刚'
  if (diff < 60_000) return `${Math.floor(diff / 1000)} 秒前`
  if (diff < 3_600_000) return `${Math.floor(diff / 60_000)} 分钟前`
  if (diff < 86_400_000) return `${Math.floor(diff / 3_600_000)} 小时前`
  const date = new Date(timestamp)
  const mm = String(date.getMonth() + 1).padStart(2, '0')
  const dd = String(date.getDate()).padStart(2, '0')
  const hh = String(date.getHours()).padStart(2, '0')
  const mi = String(date.getMinutes()).padStart(2, '0')
  return `${mm}-${dd} ${hh}:${mi}`
}

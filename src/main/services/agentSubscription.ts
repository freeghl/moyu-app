import { spawn } from 'node:child_process'
import { homedir } from 'node:os'
import type { AgentCliStatus, AgentModel, AgentSubscription, SubscriptionProvider } from '../../shared/agent'
import type { MobileSubscriptionQuota } from '../../shared/agentMobile'
import { codexModels, supportsModelChoice } from '../../shared/agentModels'
import { cliStatus, resolveAgentCommand, stopCli } from './agentCli'

type Windows = AgentSubscription['windows']
function add(
  windows: Windows,
  label: string,
  remaining: number,
  resetsAt: number,
  extra?: { group?: string; models?: string[] }
) {
  if (!Number.isFinite(remaining)) return
  windows.push({
    label,
    remaining: Math.max(0, Math.min(100, remaining)),
    resetsAt: resetsAt > 0 && Number.isFinite(new Date(resetsAt).getTime()) ? resetsAt : undefined,
    ...(extra?.group ? { group: extra.group } : {}),
    ...(extra?.models?.length ? { models: extra.models } : {})
  })
}

function parseAgyGroupModels(group: { description?: unknown; models?: unknown }): string[] {
  if (Array.isArray(group.models)) {
    return group.models.filter((m): m is string => typeof m === 'string' && Boolean(m.trim())).map(m => m.trim())
  }
  if (typeof group.description !== 'string') return []
  const match = group.description.match(/models\s+within\s+this\s+group\s*:\s*(.+)$/i)
  if (!match) return []
  return match[1]
    .replace(/\.$/, '')
    .split(',')
    .map(item => item.trim())
    .filter(Boolean)
}

interface CodexLimits {
  limitId?: string
  planType?: string
  primary?: { usedPercent: number; windowDurationMins?: number; resetsAt: number }
  secondary?: CodexLimits['primary']
  individualLimit?: { remainingPercent: number; resetsAt: number }
}

function codexLimits(result: { rateLimitsByLimitId?: { codex?: CodexLimits }; rateLimits?: CodexLimits }): AgentSubscription {
  const limits = result.rateLimitsByLimitId?.codex ?? result.rateLimits
  const windows: Windows = []
  if (!limits || limits.limitId && limits.limitId !== 'codex') return { windows }
  const plan = typeof limits.planType === 'string' ? limits.planType : undefined
  for (const key of ['primary', 'secondary'] as const) {
    const item = limits[key]
    if (!item || !Number.isFinite(item.usedPercent)) continue
    const mins = item.windowDurationMins ?? (key === 'secondary' ? 10080 : plan === 'free' || plan === 'go' ? 43200 : 300)
    const label = mins === 10080 ? '每周' : mins === 43200 ? '每月' :
      mins % 1440 === 0 ? mins / 1440 + ' 天' : mins % 60 === 0 ? mins / 60 + ' 小时' : mins + ' 分钟'
    add(windows, label, 100 - item.usedPercent, item.resetsAt * 1000)
  }
  const monthly = limits.individualLimit
  if (monthly) add(windows, '个人月度额度', monthly.remainingPercent, monthly.resetsAt * 1000)
  return { windows, plan }
}

function agyLimits(raw: string): AgentSubscription {
  const data = JSON.parse(raw)
  const windows: Windows = []
  if (data.status !== 'SUCCESS') throw Error()
  for (const group of data.command.data.groups) {
    const groupModels = parseAgyGroupModels(group)
    for (const bucket of group.buckets ?? []) {
      if (!Number.isFinite(bucket.remaining_fraction)) continue
      const family = group.name?.trim().replace(/ models$/i, '') || bucket.id
      const period = bucket.window === 'weekly' ? '每周' : bucket.window === '5h' ? '5 小时' : bucket.name || bucket.window || ''
      add(windows, [family, period].join(' ').trim(), bucket.remaining_fraction * 100, Date.parse(bucket.reset_time), {
        group: family,
        models: groupModels
      })
    }
  }
  return { windows }
}

type Snapshot = { subscription: AgentSubscription; models: AgentModel[] }
function query(provider: SubscriptionProvider): Promise<Snapshot> {
  let program: string[]
  try { program = resolveAgentCommand(provider) } catch {
    return Promise.resolve({ subscription: { windows: [], error: '未找到可用的 ' + provider + ' 命令' }, models: [] })
  }
  const [exe, ...prefix] = program
  const codex = provider === 'codex'
  const args = codex ? ['app-server'] : ['usage', '--json']
  return new Promise(resolve => {
    const child = spawn(exe, prefix.concat(args), { windowsHide: true, cwd: homedir(), stdio: ['pipe', 'pipe', 'ignore'] })
    const failure = { windows: [], error: codex ? '无法读取额度，请检查 Codex 登录状态' : '请检查 Google 登录状态及 agy 版本（需 1.5.22+）' }
    let done = false
    let buffer = ''
    let quota: AgentSubscription | undefined
    let models: AgentModel[] | undefined
    const pages = new Set<string>()
    const timer = setTimeout(() => finish(quota ?? { windows: [], error: '查询超时，请重试' }), 30000)
    function finish(value: AgentSubscription) {
      if (done) return
      done = true
      clearTimeout(timer)
      if (child.pid && child.exitCode === null && !child.signalCode) {
        child.stdin.end()
        const shutdown = setTimeout(() => {
          if (child.exitCode === null && !child.signalCode) stopCli(child)
        }, 1000)
        child.once('close', () => clearTimeout(shutdown))
      }
      resolve({ subscription: models ? { ...value, models: models.map(m => m.id) } : value, models: models ?? [] })
    }
    function send(message: object) {
      child.stdin.write(JSON.stringify(message) + '\n')
    }
    child.on('error', () => finish(failure))
    child.stdin.on('error', () => finish(failure))
    child.on('close', code => {
      if (done) return
      try { finish(!codex && code === 0 ? agyLimits(buffer) : failure) }
      catch { finish(failure) }
    })
    child.stdout.setEncoding('utf8').on('data', (chunk: string) => {
      if (done) return
      buffer += chunk
      if (buffer.length > 1024 * 1024) return finish(failure)
      if (!codex) return
      // Codex app-server uses newline-delimited JSON-RPC over stdio.
      const lines = buffer.split('\n')
      buffer = lines.pop()!
      for (const line of lines) {
        if (!line.trim()) continue
        try {
          const msg = JSON.parse(line)
          if (msg.id === 1) {
            if (msg.error) return finish(failure)
            send({ method: 'initialized' })
            send({ method: 'account/rateLimits/read', id: 2, params: null })
            send({ method: 'model/list', id: 3, params: { limit: 100 } })
          } else if (msg.id === 2) {
            quota = msg.result ? codexLimits(msg.result) : failure
          } else if (msg.id === 3) {
            const entries = msg.result?.data
            models = [...(models ?? []), ...codexModels(Array.isArray(entries) ? entries : [])]
            const cursor = msg.result?.nextCursor
            if (cursor && !pages.has(cursor) && pages.size < 20) {
              pages.add(cursor)
              send({ method: 'model/list', id: 3, params: { limit: 100, cursor } })
              continue
            }
            models = [...new Map(models.map(m => [m.id, m])).values()]
            pages.clear()
          }
          if (quota && models && !pages.size) return finish(quota)
        } catch { return finish(failure) }
      }
    })
    if (codex) send({ method: 'initialize', id: 1, params: { clientInfo: { name: 'moyu', version: '1.0' } } })
    else child.stdin.end()
  })
}

export const SUBSCRIPTION_PROVIDERS: ReadonlyArray<{ id: SubscriptionProvider; name: string }> = [
  { id: 'codex', name: 'Codex' },
  { id: 'agy', name: 'Antigravity' }
]

const pending = new Map<SubscriptionProvider, Promise<Snapshot>>()
const cache = new Map<SubscriptionProvider, { data: AgentSubscription; updatedAt: number }>()
const catalogCache = new Map<string, { models: AgentModel[]; status?: AgentCliStatus; updatedAt: number }>()
const catalogPending = new Map<string, Promise<{ models: AgentModel[]; status?: AgentCliStatus; subscription?: AgentSubscription }>>()
const listeners = new Set<() => void>()

function emitSubscriptionChange() {
  listeners.forEach(fn => {
    try {
      fn()
    } catch {
      // Ignore listener errors
    }
  })
}

export function subscribeSubscriptionChanges(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function getCachedSubscriptions(): MobileSubscriptionQuota[] {
  return SUBSCRIPTION_PROVIDERS.map(({ id, name }) => {
    const entry = cache.get(id)
    return {
      id,
      name,
      plan: entry?.data.plan,
      windows: entry?.data.windows ?? [],
      error: entry?.data.error,
      loading: pending.has(id),
      updatedAt: entry?.updatedAt
    }
  })
}

export function getCachedCatalogs(): Record<string, AgentModel[]> {
  const out: Record<string, AgentModel[]> = {}
  for (const [id, entry] of catalogCache) {
    if (entry.models.length) out[id] = entry.models
  }
  return out
}

export function getCatalogLoading(): Record<string, boolean> {
  const out: Record<string, boolean> = {}
  for (const id of catalogPending.keys()) out[id] = true
  if (pending.has('codex')) out.codex = true
  return out
}

export function readSnapshot(provider: SubscriptionProvider) {
  const current = pending.get(provider)
  if (current) return current
  const request = query(provider)
    .then(snapshot => {
      const now = Date.now()
      cache.set(provider, { data: snapshot.subscription, updatedAt: now })
      if (provider === 'codex' && snapshot.models.length) {
        catalogCache.set('codex', { models: snapshot.models, updatedAt: now })
      }
      return snapshot
    })
    .finally(() => {
      pending.delete(provider)
      emitSubscriptionChange()
    })
  pending.set(provider, request)
  emitSubscriptionChange()
  return request
}

export function readModelCatalog(
  id: string,
  force = false,
  maxAgeMs = 300_000
): Promise<{ models: AgentModel[]; status?: AgentCliStatus; subscription?: AgentSubscription }> {
  if (!supportsModelChoice(id)) throw Error('不支持查询该模型列表')
  const cached = catalogCache.get(id)
  if (!force && cached && cached.models.length && Date.now() - cached.updatedAt < maxAgeMs) {
    return Promise.resolve({
      models: cached.models,
      status: cached.status,
      ...(id === 'codex' ? { subscription: cache.get('codex')?.data } : {})
    })
  }
  const existing = catalogPending.get(id)
  if (existing) return existing
  const request = (id === 'codex'
    ? readSnapshot('codex').then(snapshot => ({
        models: snapshot.models,
        subscription: snapshot.subscription
      }))
    : (async () => {
        const models: AgentModel[] = []
        const status = await cliStatus(id, models)
        if (models.length || force) {
          catalogCache.set(id, { models, status, updatedAt: Date.now() })
        }
        return { models, status }
      })()
  ).finally(() => {
    catalogPending.delete(id)
    emitSubscriptionChange()
  })
  catalogPending.set(id, request)
  emitSubscriptionChange()
  return request
}

export async function readSubscription(provider: SubscriptionProvider) {
  return (await readSnapshot(provider)).subscription
}

function isProviderStale(provider: SubscriptionProvider, now: number, maxAgeMs: number): boolean {
  const entry = cache.get(provider)
  if (!entry) return true
  if (now - entry.updatedAt >= maxAgeMs) return true
  return entry.data.windows.some(w => w.resetsAt && w.resetsAt > entry.updatedAt && w.resetsAt <= now)
}

export async function refreshAllSubscriptions(force = false, maxAgeMs = 300_000): Promise<MobileSubscriptionQuota[]> {
  const now = Date.now()
  const targets = SUBSCRIPTION_PROVIDERS.filter(({ id }) => force || isProviderStale(id, now, maxAgeMs))
  if (targets.length) {
    await Promise.allSettled(targets.map(({ id }) => readSnapshot(id)))
  }
  return getCachedSubscriptions()
}

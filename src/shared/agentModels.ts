import type { AgentModel, ModelChoice } from './agent'

export const MODEL_CHOICE_ENGINES = ['codex', 'agy', 'opencode', 'workbuddy'] as const

const validId = (id: unknown): id is string =>
  typeof id === 'string' && /^[a-zA-Z0-9_][\w./:@+-]{0,199}$/.test(id)

export function supportsModelChoice(engine: string): boolean {
  return (MODEL_CHOICE_ENGINES as readonly string[]).includes(engine)
}

export function validateModelChoice(engine: string, choice?: ModelChoice): void {
  if (!choice) return
  const { model, effort } = choice
  if (!validId(model) || (effort !== undefined && !/^[a-z]{1,24}$/.test(effort)) ||
      !supportsModelChoice(engine) || (engine === 'opencode' && effort)) {
    throw Error('模型或推理强度无效，请重新选择')
  }
}

interface CodexModel {
  model?: string
  id?: string
  displayName?: string
  isDefault?: boolean
  hidden?: boolean
  supportedReasoningEfforts?: { reasoningEffort: string }[]
}

export function codexModels(entries: CodexModel[]): AgentModel[] {
  const models = new Map<string, AgentModel>()
  for (const entry of entries) {
    const id = entry?.model ?? entry?.id
    if (!validId(id) || entry.hidden) continue
    const efforts = (entry.supportedReasoningEfforts ?? []).map(e => e.reasoningEffort).filter(validId)
    models.set(id, { id, name: entry.displayName || id, efforts, default: !!entry.isDefault })
  }
  return [...models.values()]
}

export function cliModels(engine: string, text: string): AgentModel[] {
  const models = new Map<string, AgentModel>()
  for (const line of text.split(/\r?\n/)) {
    const [id, label] = line.trim().split('\t')
    if (!validId(id)) continue
    const variant = engine === 'agy' && label?.match(/^(.+) \((Low|Medium|High|XHigh|Max|Ultra)\)$/i)
    const effort = variant ? variant[2].toLowerCase() : ''
    const family = effort && id.endsWith('-' + effort) ? id.slice(0, -effort.length - 1) : id
    const item = models.get(family) ?? { id: family, name: variant ? variant[1] : label || id, efforts: [] as string[] }
    if (family !== id && !item.efforts.includes(effort)) item.efforts.push(effort)
    models.set(family, item)
  }
  return [...models.values()]
}

export function workbuddyModels(text: string): AgentModel[] {
  const effortMatch = text.match(/Reasoning effort level\s*\(([^)]+)\)/)
  const efforts = effortMatch
    ? [...new Set(effortMatch[1].split(',').map(s => s.trim().toLowerCase()).filter(s => /^[a-z]{1,24}$/.test(s)))]
    : []
  const modelMatch = text.match(/Currently supported:\s*\(([^)]+)\)/)
  if (!modelMatch) return []
  const models = new Map<string, AgentModel>()
  for (const raw of modelMatch[1].split(',')) {
    const id = raw.trim()
    if (!validId(id) || models.has(id)) continue
    models.set(id, { id, name: id, efforts, ...(id === 'auto' ? { default: true } : {}) })
  }
  return [...models.values()]
}

export function withModel(engine: string, args: string[], choice?: ModelChoice) {
  if (!choice) return args
  validateModelChoice(engine, choice)
  const { model, effort } = choice
  const selected = engine === 'agy' && effort ? model + '-' + effort : model
  const flags = ['--model', selected]
  if (engine === 'codex' && effort) flags.push('-c', 'model_reasoning_effort="' + effort + '"')
  if (engine === 'workbuddy' && effort) flags.push('--effort', effort)
  // Keep the subcommand first and Codex's stdin marker last.
  const offset = engine === 'agy' || engine === 'workbuddy' ? 0 : 1
  return [...args.slice(0, offset), ...flags, ...args.slice(offset)]
}

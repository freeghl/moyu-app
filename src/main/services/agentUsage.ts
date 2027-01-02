import type { AgentCall } from '../../shared/agent'

type Usage = Pick<AgentCall, 'input' | 'output' | 'total'>
function count(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 ? value : undefined
}

// Streaming APIs repeat cumulative counters. Only independent CLI turns are additive.
export function recordUsage(call: Usage, payload: unknown) {
  if (typeof payload === 'string') {
    try { payload = JSON.parse(payload) } catch { return }
  }
  if (!payload || typeof payload !== 'object') return
  type Counters = Record<string, unknown>
  const event = payload as {
    event?: string; result?: { usage?: Counters }
    type?: string; usage?: Counters; message?: { usage?: Counters }
    part?: { tokens?: Counters & { cache?: Counters } }
    stats?: Counters & { models?: Record<string, { tokens?: Counters } & Counters> }
  }
  const stats = event.stats
  if (stats && typeof stats === 'object') {
    const directInput = count(stats.input_tokens ?? stats.input)
    const directOutput = count(stats.output_tokens)
    const directTotal = count(stats.total_tokens)
    if (directInput != null || directOutput != null || directTotal != null) {
      call.input = directInput
      call.output = directOutput
      call.total = directTotal ?? (directInput != null && directOutput != null ? directInput + directOutput : undefined)
      return
    }
    const models = stats.models
    if (models && typeof models === 'object') {
      const tokens = Object.values(models).map(m => m?.tokens ?? m)
      const sum = (key: string) => tokens.length && tokens.every(t => count(t?.[key]) != null)
        ? tokens.reduce((n, t) => n + Number(t?.[key]), 0) : undefined
      const input = sum('input_tokens') ?? sum('input') ?? sum('prompt')
      const total = sum('total_tokens') ?? sum('total')
      const output = sum('output_tokens') ?? (total != null && input != null ? count(total - input) : sum('candidates'))
      if (input != null || total != null || output != null) {
        call.input = input
        call.output = output
        call.total = total ?? (input != null && output != null ? input + output : undefined)
      }
      return
    }
  }
  const step = event.type === 'step_finish' ? event.part?.tokens : undefined
  const usage = step ?? event.usage ?? event.message?.usage ?? (event.event === 'result' ? event.result?.usage : undefined)
  if (!usage) return
  const input = count(usage.prompt_tokens ?? usage.input_tokens ?? usage.input)
  const output = count(usage.completion_tokens ?? usage.output_tokens ?? usage.output)
  const total = count(usage.total_tokens ?? usage.total)
  const add = step || event.type === 'turn.completed'
  if (input != null) {
    call.input = (add ? call.input ?? 0 : 0) + input +
      (count(usage.cache_read_input_tokens ?? step?.cache?.read) ?? 0) +
      (count(usage.cache_creation_input_tokens ?? step?.cache?.write) ?? 0)
  }
  if (output != null) call.output = (add ? call.output ?? 0 : 0) + output + (count(step?.reasoning) ?? 0)
  if (total != null) call.total = (add ? call.total ?? 0 : 0) + total
  else if (call.input != null && call.output != null) call.total = call.input + call.output
}

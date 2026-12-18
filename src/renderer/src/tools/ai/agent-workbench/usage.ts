import type { AgentCall } from '@shared/agent'

export function since(days: number, now = new Date()) {
  return days ? new Date(now.getFullYear(), now.getMonth(), now.getDate() - days + 1).getTime() : 0
}

export function sum(calls: AgentCall[], field: 'input' | 'output' | 'total' = 'total') {
  let value = 0
  let missing = 0
  for (const call of calls) {
    const n = call[field]
    if (n == null) missing++
    else value += n
  }
  return { value, missing, text: !missing ? value.toLocaleString() :
    missing === calls.length ? '未知' : '≥ ' + value.toLocaleString() }
}

export function byAgent(calls: AgentCall[]) {
  const groups = new Map<string, AgentCall[]>()
  for (const call of calls) {
    const key = JSON.stringify([call.spaceId, call.role, call.name, call.engine])
    const group = groups.get(key)
    if (group) group.push(call)
    else groups.set(key, [call])
  }
  return Array.from(groups, ([key, items]) => ({
    key, agent: items[0], count: items.length, input: sum(items, 'input').text,
    output: sum(items, 'output').text, total: sum(items)
  })).sort((a,b) => b.total.value - a.total.value)
}

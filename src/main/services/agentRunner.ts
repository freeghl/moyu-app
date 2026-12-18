import { randomUUID } from 'node:crypto'
import { realpathSync } from 'node:fs'
import type { AgentEngine } from '../../shared/agent'
import { blankEngine, projectArgs, templates } from '../../shared/agentEngines'
import { aiClientService } from './aiClientService'
import { callCli, resolveProgram } from './agentCli'
import { extract, httpBody } from './agentProtocol'

export function availableAgents(custom: AgentEngine[]) {
  return [...templates, ...custom].filter(e => {
    if (e.kind !== 'cli') return false
    try { resolveProgram(e.command); return true } catch { return false }
  }).map(e => e.id)
}

export function engineById(id: string, engines: AgentEngine[]): AgentEngine {
  if (id.startsWith('api:') && id.length > 4) {
    return { ...blankEngine(), kind: 'api', id, profile: id.slice(4), name: '全局 AI' }
  }
  const config = [...templates, ...engines].find(e => e.id === id)
  if (!config) throw Error('运行配置已失效，请重新选择 Agent')
  return config
}

export async function runAgent(config: AgentEngine, prompt: string, signal: AbortSignal,
  emit: (text: string) => void, project?: string, observe?: (data: unknown) => void, activity?: () => void,
  model?: string, thread?: string) {
  signal.throwIfAborted()
  let result = ''
  if (config.kind === 'cli') {
    if (project && realpathSync.native(project) !== project) throw Error('项目路径已发生变化')
    const direct = project && templates.some(t => t.id === config.id)
    const args = direct ? projectArgs(config.id) : [...config.args]
    if (model && /^[\w][\w./:@-]{0,119}$/.test(model)) {
      if (config.id === 'codex') args.splice(1, 0, '--model', model)
      if (config.id === 'agy') args.push('--model', model)
    }
    // Keep sandbox and tool restrictions on the parent exec command.
    if (config.id === 'codex' && thread) args.splice(-1, 0, 'resume', thread)
    result = await callCli({ ...config, args }, prompt, signal, emit, project, observe, activity)
  } else if (config.kind === 'http') {
    const stream = config.output === 'stream'
    const text = await aiClientService.agentHttp(config.profile, httpBody(config.body, prompt), signal,
      stream ? event => {
        if (event === '[DONE]') return
        observe?.(event)
        const part = extract(event, config.field, true)
        result += part
        emit(part)
      } : undefined)
    if (!stream) {
      if (config.output === 'json') observe?.(text)
      result = text
    }
  } else {
    const requestId = randomUUID()
    const cancel = () => aiClientService.abort(requestId)
    signal.addEventListener('abort', cancel, { once: true })
    try {
      const request = { requestId, profileId: config.profile, temperature: 0.2,
        messages: [{ role: 'user' as const, content: prompt }] }
      if (config.output === 'stream') {
        let error = ''
        await aiClientService.chatStream(request, chunk => {
          if (chunk.error) error = chunk.error
          if (chunk.delta) { result += chunk.delta; emit(chunk.delta) }
        }, observe)
        if (error) throw Error(error)
      } else result = (await aiClientService.chat(request, observe)).content
    } finally {
      signal.removeEventListener('abort', cancel)
    }
  }
  if (!result.trim()) throw Error('未收到有效输出，请检查输入方式、输出协议和结果字段')
  const answer = config.output === 'json' ? extract(result, config.field) : result
  if (config.input === 'agy' || ['claude', 'gemini', 'codex'].includes(config.id)) emit(answer)
  return answer
}

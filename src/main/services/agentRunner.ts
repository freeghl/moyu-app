import { randomUUID } from 'node:crypto'
import { realpathSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { join, relative, isAbsolute, sep } from 'node:path'
import { app } from 'electron'
import type { AgentEngine, AgentImage, ModelChoice } from '../../shared/agent'
import { withModel } from '../../shared/agentModels'
import { blankEngine, projectArgs, templates } from '../../shared/agentEngines'
import { aiClientService } from './aiClientService'
import { streamDirectCodex } from './agentCodexStream'
import { callCli, resolveAgentCommand } from './agentCli'
import { extract, httpBody } from './agentProtocol'

export function availableAgents(custom: AgentEngine[]) {
  return [...templates, ...custom].filter(e => {
    if (e.kind !== 'cli') return false
    try { resolveAgentCommand(e.command, templates.includes(e)); return true } catch { return false }
  }).map(e => e.id)
}

export function engineById(id: string, engines: AgentEngine[]): AgentEngine {
  if (id.startsWith('api:') && id.length > 4) {
    return { ...blankEngine(), kind: 'api', id, profile: id.slice(4), name: '全局 AI', output: 'stream' }
  }
  const config = [...templates, ...engines].find(e => e.id === id)
  if (!config) throw Error('运行配置已失效，请重新选择 Agent')
  return config
}

export async function runAgent(config: AgentEngine, prompt: string, signal: AbortSignal,
  emit: (text: string) => void, project?: string, observe?: (data: unknown) => void, activity?: () => void,
  choice?: ModelChoice, thread?: string, images: AgentImage[] = [], _mobileStream = false) {
  signal.throwIfAborted()
  const uploadRootPath = join(app.getPath('userData'), 'mobile-uploads')
  const imageFiles = images.map(image => {
    let path: string
    let uploadRoot: string
    try {
      path = realpathSync.native(image.path)
      uploadRoot = realpathSync.native(uploadRootPath)
    } catch {
      throw Error('上传的图片文件不存在或已过期，请重新上传')
    }
    const local = relative(uploadRoot, path)
    if (!local || local === '..' || local.startsWith('..' + sep) || isAbsolute(local)) throw Error('图片路径无效')
    return { path, mime: image.mime }
  })
  const cliCanReadImagePath = config.kind === 'cli' && (Boolean(project) || ['agy', 'gemini', 'opencode'].includes(config.id))
  if (imageFiles.length && config.kind !== 'api' && config.id !== 'codex' && !cliCanReadImagePath) {
    throw Error('当前只读模式下的引擎不支持图片输入，请开启项目直连，或切换到 Codex / 支持图片的全局 AI 模型')
  }
  let result = ''
  let emitted = false
  const emitChunk = (text: string) => {
    if (!text) return
    emitted = true
    emit(text)
  }
  if (config.kind === 'cli') {
    if (project && realpathSync.native(project) !== project) throw Error('项目路径已发生变化')
    const builtin = templates.some(t => t.id === config.id)
    const direct = project && builtin
    const args = withModel(config.id, direct ? projectArgs(config.id) : [...config.args], choice)
    if (builtin && config.id === 'codex') {
      return streamDirectCodex(config, project, prompt, signal, emitChunk, observe, activity, choice, thread, imageFiles)
    }
    // Keep sandbox and tool restrictions on the parent exec command.
    if (config.id === 'codex') {
      if (thread) args.splice(-1, 0, 'resume', thread)
      for (const image of imageFiles) args.splice(-1, 0, '--image', image.path)
    }
    result = await callCli({ ...config, args }, prompt, signal, emitChunk, project, observe, activity)
  } else if (config.kind === 'http') {
    const stream = config.output === 'stream'
    const text = await aiClientService.agentHttp(config.profile, httpBody(config.body, prompt), signal,
      stream ? event => {
        if (event === '[DONE]') return
        observe?.(event)
        const part = extract(event, config.field, true)
        result += part
        emitChunk(part)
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
        messages: [{ role: 'user' as const, content: prompt, images: await Promise.all(imageFiles.map(async file => ({
          mime: file.mime, data: (await readFile(file.path)).toString('base64')
        }))) }] }
      if (config.output === 'stream') {
        let error = ''
        await aiClientService.chatStream(request, chunk => {
          if (chunk.error) error = chunk.error
          if (chunk.delta) { result += chunk.delta; emitChunk(chunk.delta) }
        }, observe)
        if (error) throw Error(error)
      } else result = (await aiClientService.chat(request, observe)).content
    } finally {
      signal.removeEventListener('abort', cancel)
    }
  }
  if (!result.trim()) throw Error('未收到有效输出，请检查输入方式、输出协议和结果字段')
  const answer = config.output === 'json' ? extract(result, config.field) : result
  if (!emitted && (config.input === 'agy' || ['claude', 'gemini', 'codex', 'workbuddy'].includes(config.id))) {
    emitChunk(answer)
  }
  return answer
}

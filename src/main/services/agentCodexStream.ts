import { spawn } from 'node:child_process'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createInterface } from 'node:readline'
import { agentEnvironment } from './agentProtocol'
import { resolveAgentCommand, stopCli } from './agentCli'
import type { AgentEngine, AgentImage, ModelChoice } from '../../shared/agent'

// One stdio server per active Codex session keeps cancellation and incremental output independent.
export async function streamDirectCodex(engine: AgentEngine, project: string | undefined, prompt: string, signal: AbortSignal,
  emit: (delta: string) => void, observe?: (event: unknown) => void, activity?: () => void,
  choice?: ModelChoice, resume?: string, images: AgentImage[] = []): Promise<string> {
  signal.throwIfAborted()
  const temp = project ? undefined : await mkdtemp(join(tmpdir(), 'moyu-codex-'))
  const cwd = project ?? temp!
  const sandbox = project ? 'danger-full-access' : 'read-only'
  const [exe, ...prefix] = resolveAgentCommand(engine.command)
  try {
    const child = spawn(exe, [...prefix, 'app-server'], {
      cwd, windowsHide: true, env: agentEnvironment(engine.env, process.env)
    })
    return await new Promise<string>((resolve, reject) => {
      let threadId = ''
      let finished = false
      let stderr = ''
      let currentItem = ''
      let finalText = ''
      let itemText = ''
      let exitTimer: ReturnType<typeof setTimeout> | undefined
      const lines = createInterface({ input: child.stdout })
      function finish(error?: Error) {
        if (finished) return
        finished = true
        if (exitTimer) { clearTimeout(exitTimer); exitTimer = undefined }
        signal.removeEventListener('abort', abort)
        lines.close()
        child.stdin.end()
        child.stdout.destroy()
        child.stderr.destroy()
        stopCli(child)
        if (error) reject(error)
        else resolve(finalText)
      }
      function abort() { finish(Error('已停止生成')) }
      function send(frame: object) { child.stdin.write(JSON.stringify(frame) + '\n') }
      signal.addEventListener('abort', abort, { once: true })
      child.stdout.on('error', () => {})
      child.stderr.on('error', () => {})
      child.once('error', finish)
      child.stdin.on('error', finish)
      child.stderr.setEncoding('utf8').on('data', chunk => { stderr = (stderr + chunk).slice(-1200) })
      child.once('exit', () => {
        if (finished || exitTimer) return
        exitTimer = setTimeout(() => finish(Error(stderr || 'Codex 连接已关闭')), 1500)
      })
      child.once('close', () => finish(Error(stderr || 'Codex 连接已关闭')))
      lines.on('line', line => {
        if (finished) return
        try {
          const msg = JSON.parse(line)
          const p = msg.params
          activity?.()
          if (msg.error) return finish(Error(msg.error.message || 'Codex 请求失败'))
          if (msg.id === 1 && msg.result) {
            send({ method: 'initialized' })
            send({ id: 2, method: resume ? 'thread/resume' : 'thread/start', params: {
              threadId: resume, cwd, approvalPolicy: 'never', sandbox, model: choice?.model
            } })
          } else if (msg.id === 2 && msg.result) {
            threadId = msg.result.thread.id
            observe?.(JSON.stringify({ type: 'thread.started', thread_id: threadId }))
            send({ id: 3, method: 'turn/start', params: { threadId, effort: choice?.effort,
              input: [{ type: 'text', text: prompt, text_elements: [] }, ...images.map(image => ({ type: 'localImage', path: image.path }))]
            } })
          } else if (msg.method && msg.id != null) {
            send({ id: msg.id, error: { code: -32601, message: '此客户端不支持交互请求' } })
          } else if (threadId && p?.threadId === threadId) {
            if (msg.method === 'item/agentMessage/delta') {
              if (currentItem !== p.itemId) {
                if (currentItem) emit('\n')
                currentItem = p.itemId
                itemText = ''
              }
              itemText += p.delta
              emit(p.delta)
            } else if (msg.method === 'item/completed' && p.item?.type === 'agentMessage') {
              finalText = p.item.text
              if (currentItem !== p.item.id) emit((currentItem ? '\n' : '') + finalText)
              else if (finalText.startsWith(itemText)) emit(finalText.slice(itemText.length))
              currentItem = p.item.id
            } else if (msg.method === 'thread/tokenUsage/updated' && p.tokenUsage?.last) {
              const usage = p.tokenUsage.last
              observe?.({ usage: { input: usage.inputTokens, output: usage.outputTokens, total: usage.totalTokens } })
            } else if (msg.method === 'turn/completed') {
              if (p.turn.status !== 'completed') return finish(Error(p.turn.error?.message || '生成已中断'))
              if (!finalText.trim()) return finish(Error('Codex 未返回正文'))
              finish()
            }
          }
        } catch (error) { finish(error instanceof Error ? error : Error('Codex 响应无效')) }
      })
      send({ id: 1, method: 'initialize', params: { clientInfo: { name: 'moyu_app', version: '1' }, capabilities: {} } })
    })
  } finally {
    if (temp) await rm(temp, { recursive: true, force: true, maxRetries: 3 }).catch(() => {})
  }
}

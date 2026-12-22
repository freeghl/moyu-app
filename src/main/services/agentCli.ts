import { execFile, spawn, type ChildProcess } from 'node:child_process'
import { resolveProgram } from './agentProgram'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { homedir, tmpdir } from 'node:os'
import { join } from 'node:path'
import type { AgentCliStatus, AgentEngine, AgentModel } from '../../shared/agent'
import { cliModels, workbuddyModels } from '../../shared/agentModels'
import { templates } from '../../shared/agentEngines'
import { agentEnvironment, expandArgs, extract } from './agentProtocol'

const win = process.platform === 'win32'
export function resolveAgentCommand(name: string, builtin = true) {
  return resolveProgram(name, builtin && templates.some(t => t.command === name))
}

export async function cliStatus(id: string, catalog?: AgentModel[]): Promise<AgentCliStatus> {
  const template = templates.find(item => item.id === id)
  if (!template) throw Error('仅支持检测内置 CLI')
  const [exe, ...prefix] = resolveAgentCommand(template.command)
  function read(...args: string[]) {
    return new Promise<{ text: string; code?: number }>(resolve => {
      const child = execFile(exe, prefix.concat(args), {
        cwd: homedir(), windowsHide: true, timeout: 30000, maxBuffer: 256 * 1024, encoding: 'utf8'
      }, (err, stdout, stderr) => {
        resolve({ text: (stdout || stderr).trim(), code: !err ? 0 : typeof err.code === 'number' ? err.code : undefined })
      })
      child.stdin?.end()
    })
  }
  const version = await read('--version')
  const status: AgentCliStatus = {}
  if (version.code !== 0) return status
  status.version = version.text.match(/\b\d+\.\d+\.\d+(?:-[\w.-]+)?/)?.[0]
  if (id === 'claude') {
    const auth = await read('auth', 'status', '--json')
    try {
      const data = JSON.parse(auth.text)
      if (typeof data.loggedIn === 'boolean') status.loggedIn = data.loggedIn
    } catch { /* Older versions may not support JSON status. */ }
  } else if (id === 'codex') {
    const auth = await read('login', 'status')
    if (auth.code === 0) status.loggedIn = true
    else if (/not logged in/i.test(auth.text)) status.loggedIn = false
  } else if (id === 'agy') {
    const help = await read('login', '--help')
    if (help.text.includes('--status')) {
      const auth = await read('login', '--status')
      if (auth.code === 0 || auth.code === 1) status.loggedIn = auth.code === 0
    }
  } else if (id === 'workbuddy') {
    const help = await read('--help')
    if (help.code === 0) {
      const models = workbuddyModels(help.text)
      if (models.length) {
        catalog?.push(...models)
        status.models = models.map(m => m.id)
      }
    }
  }
  if ((id === 'agy' && status.loggedIn) || id === 'opencode') {
    const result = await read('models')
    if (result.code === 0) {
      catalog?.push(...cliModels(id, result.text))
      status.models = result.text.split(/\r?\n/).map(line => line.split('\t')[0].trim())
        .filter(name => /^[\w./:@-]+$/.test(name)).slice(0, 200)
    }
  }
  return status
}

export function stopCli(child: ChildProcess) {
  if (win && child.pid && child.exitCode === null) {
    const killer = spawn(join(process.env.SystemRoot || 'C:\\Windows', 'System32/taskkill.exe'),
      ['/PID', String(child.pid), '/T', '/F'], { windowsHide: true, stdio: 'ignore' })
    killer.on('error', () => child.kill())
    killer.on('close', () => child.kill())
  } else child.kill()
}

export async function callCli(config: AgentEngine, prompt: string, signal: AbortSignal,
  emit: (text: string) => void, project?: string, observe?: (data: unknown) => void, activity?: () => void) {
  const [exe, ...prefix] = resolveAgentCommand(config.command, templates.some(t => t.id === config.id))
  const env = agentEnvironment(config.env, process.env)
  const temp = await mkdtemp(join(tmpdir(), 'moyu-agent-'))
  const cwd = project ?? temp
  const output = join(temp, 'result.txt')
  const args = prefix.concat(expandArgs(config.args, prompt, cwd, output))
  try {
    signal.throwIfAborted()
    const { raw, err } = await new Promise<{ raw: string; err: string }>((resolve, reject) => {
      const child = spawn(exe, args, { env, cwd, windowsHide: true, shell: false })
      let out = ''
      let observed = 0
      let err = ''
      let failure: Error | undefined
      const stop = () => stopCli(child)
      signal.addEventListener('abort', stop, { once: true })
      child.stdout.setEncoding('utf8').on('data', (chunk: string) => {
        if (failure) return
        activity?.()
        out += chunk
        if (config.id === 'codex') {
          let end: number
          while ((end = out.indexOf('\n', observed)) !== -1) {
            observe?.(out.slice(observed, end))
            observed = end + 1
          }
        }
        if (out.length > 1000000) {
          failure = Error('CLI 输出超过 100 万字符')
          stop()
        } else if (config.input !== 'agy' && !['claude', 'gemini', 'codex', 'workbuddy'].includes(config.id)) emit(chunk)
      })
      child.stderr.setEncoding('utf8').on('data', (chunk: string) => {
        err = (err + chunk).slice(-1200)
        emit(chunk)
      })
      child.on('error', e => { failure = e })
      child.on('close', code => {
        signal.removeEventListener('abort', stop)
        if (config.output === 'stream' || config.args.includes('--json') && config.output === 'text') {
          for (const line of out.slice(observed).split(/\r?\n/)) observe?.(line)
        } else if (config.output === 'json') observe?.(out)
        if (signal.aborted || failure) reject(failure ?? signal.reason)
        else if (code === 0) resolve({ raw: out, err })
        else reject(Error(config.name + ' 退出 ' + code + ' ' + (err || out.slice(-500))))
      })
      child.stdin.on('error', () => { /* Some commands close stdin after reading one line. */ })
      child.stdin.end(config.input === 'agy'
        ? JSON.stringify({ event: 'user', message: { content: prompt } }) + '\n'
        : config.input === 'stdin' ? prompt : '')
    })
    const detail = err.trim()
    if (config.args.some(arg => arg.includes('{output}'))) {
      let text = ''
      try { text = await readFile(output, 'utf8') } catch (e) {
        if ((e as NodeJS.ErrnoException).code !== 'ENOENT') throw e
      }
      if (!text.trim() && detail) throw Error(config.name + ' 未返回结果：' + detail)
      return text
    }
    if (config.output === 'stream') {
      if (config.input === 'agy') {
        for (const line of raw.split(/\r?\n/)) {
          if (!line.trim()) continue
          const event = JSON.parse(line)
          if (event.event !== 'result') continue
          if (event.result?.status !== 'SUCCESS') {
            const reason = typeof event.result?.error === 'string' ? event.result.error : event.result?.error?.message
            throw Error(reason || detail || 'Antigravity 执行失败')
          }
          const text = extract(line, config.field, true)
          if (!text.trim() && detail) throw Error(config.name + ' 未返回结果：' + detail)
          return text
        }
        throw Error(detail ? config.name + ' 未返回最终结果：' + detail : 'Antigravity 未返回最终结果')
      }
      const text = raw.split(/\r?\n/).filter(s => s.trim()).map(s => extract(s, config.field, true)).join('')
      if (!text.trim() && detail) throw Error(config.name + ' 未返回结果：' + detail)
      return text
    }
    if (!raw.trim() && detail) throw Error(config.name + ' 未返回结果：' + detail)
    if (config.output === 'json' && detail) {
      try {
        if (!extract(raw, config.field, true).trim()) throw Error(config.name + ' 未返回结果：' + detail)
      } catch (e) {
        if (e instanceof SyntaxError) throw Error(config.name + ' 未返回结果：' + detail)
        throw e
      }
    }
    return raw
  } finally {
    await rm(temp, { recursive: true, force: true, maxRetries: 3 })
  }
}

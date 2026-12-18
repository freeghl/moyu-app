import { spawn } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { existsSync } from 'node:fs'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { delimiter, isAbsolute, join } from 'node:path'
import { aiClientService } from './aiClientService'

function locate(engine: string) {
  const win = process.platform === 'win32'
  for (const dir of (process.env.PATH || '').split(delimiter).filter(isAbsolute)) {
    const exe = join(dir, engine + (win ? '.exe' : ''))
    if (existsSync(exe)) return exe
    if (!win) continue
    const modules = join(dir, 'node_modules')
    const codex = join(modules, '@openai/codex')
    const platform = process.arch === 'arm64' ? 'aarch64' : 'x86_64'
    const vendor = join('vendor', platform + '-pc-windows-msvc')
    const base = join(codex, 'node_modules/@openai/codex-win32-' + process.arch, vendor)
    const choices = engine === 'claude'
      ? [join(modules, '@anthropic-ai/claude-code/bin/claude.exe')]
      : [join(base, 'bin/codex.exe'), join(base, 'codex/codex.exe'), join(codex, vendor, 'codex/codex.exe')]
    const found = choices.find(p => existsSync(p))
    if (found) return found
  }
}

export const availableAgents = () => ['claude', 'codex'].filter(locate)

async function cli(engine: string, prompt: string, signal: AbortSignal) {
  const exe = locate(engine)
  if (!exe) throw Error('未找到 ' + engine + '，请检查安装和 PATH')
  const cwd = await mkdtemp(join(tmpdir(), 'moyu-agent-'))
  const output = join(cwd, 'result.txt')
  const args = engine === 'claude'
    ? ['-p', '--safe-mode', '--tools', '', '--no-session-persistence', '--output-format', 'text']
    : ['exec', '--ignore-user-config', '--ephemeral', '--skip-git-repo-check', '--sandbox', 'read-only',
        '--disable', 'shell_tool', '--disable', 'unified_exec', '--output-last-message', output, '-']
  try {
    signal.throwIfAborted()
    const stdout = await new Promise<string>((resolve, reject) => {
      const child = spawn(exe, args, { cwd, windowsHide: true, signal, shell: false })
      let out = ''
      let err = ''
      child.stdout.setEncoding('utf8').on('data', chunk => {
        out += chunk
        if (out.length > 500000) child.kill()
      })
      child.stderr.setEncoding('utf8').on('data', chunk => { err = (err + chunk).slice(-1200) })
      child.on('error', reject)
      child.on('close', code => {
        if (code === 0) resolve(out)
        else reject(Error(engine + ' 退出 ' + code + ' ' + (err || out.slice(-500))))
      })
      child.stdin.on('error', () => child.kill())
      child.stdin.end(prompt)
    })
    return engine === 'claude' ? stdout : await readFile(output, 'utf8')
  } finally {
    await rm(cwd, { recursive: true, force: true, maxRetries: 3 })
  }
}

export async function runAgent(engine: string, prompt: string, signal: AbortSignal) {
  signal.throwIfAborted()
  if (engine === 'claude' || engine === 'codex') return cli(engine, prompt, signal)
  if (!engine.startsWith('api:') || engine.length === 4) throw Error('请选择已启用的模型')
  const requestId = randomUUID()
  const cancel = () => aiClientService.abort(requestId)
  signal.addEventListener('abort', cancel, { once: true })
  try {
    const response = await aiClientService.chat({
      requestId, profileId: engine.slice(4), temperature: 0.2, messages: [{ role: 'user', content: prompt }]
    })
    return response.content
  } finally {
    signal.removeEventListener('abort', cancel)
  }
}

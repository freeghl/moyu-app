import { spawn } from 'node:child_process'
import { existsSync, readFileSync, statSync } from 'node:fs'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, delimiter, dirname, isAbsolute, join } from 'node:path'
import type { AgentEngine } from '../../shared/agent'
import { agentEnvironment, expandArgs, extract } from './agentProtocol'

const win = process.platform === 'win32'
function search(name: string) {
  if (isAbsolute(name)) return statSync(name, { throwIfNoEntry: false })?.isFile() ? name : undefined
  if (/[\\/]/.test(name)) return
  for (const dir of (process.env.PATH ?? '').split(delimiter).filter(isAbsolute)) {
    for (const ext of win && !/\.(cmd|exe)$/i.test(name) ? ['.exe', '.cmd'] : ['']) {
      const path = join(dir, name + ext)
      if (statSync(path, { throwIfNoEntry: false })?.isFile()) return path
    }
  }
}

// Resolve npm launchers to a native binary or Node entry point without invoking cmd.exe.
export function resolveProgram(name: string): string[] {
  const path = search(name)
  if (!path) throw Error('未找到程序 ' + name + '，请检查 PATH 或使用绝对路径')
  if (!win || /\.exe$/i.test(path)) return [path]
  if (!/\.cmd$/i.test(path) || statSync(path).size > 16384) throw Error('请选择 .exe 或 npm 生成的 .cmd')
  const source = readFileSync(path, 'utf8')
  const entry = source.match(/"%dp0%[\\/]node_modules[\\/]([^"%\r\n]+\.(?:exe|[cm]?js))"\s+%\*/i)?.[1]
  if (!entry || entry.split(/[\\/]/).includes('..')) throw Error('无法解析此启动器，请直接选择可执行文件')
  const dir = dirname(path)
  const target = join(dir, 'node_modules', entry)
  if (!existsSync(target)) throw Error('启动器目标文件不存在')
  if (/\.exe$/i.test(target)) return [target]
  if (basename(path).toLowerCase() === 'codex.cmd') {
    const vendor = join(dir, 'node_modules/@openai/codex/node_modules/@openai/codex-win32-' + process.arch,
      'vendor', (process.arch === 'arm64' ? 'aarch64' : 'x86_64') + '-pc-windows-msvc')
    for (const folder of ['bin','codex']) {
      const exe = join(vendor, folder, 'codex.exe')
      if (existsSync(exe)) return [exe]
    }
  }
  const node = search(join(dir, 'node.exe')) ?? search('node.exe')
  if (!node) throw Error('此程序需要 Node.js')
  return [node, target]
}

export async function callCli(config: AgentEngine, prompt: string, signal: AbortSignal,
  emit: (text: string) => void, project?: string, observe?: (data: unknown) => void) {
  const [exe, ...prefix] = resolveProgram(config.command)
  const env = agentEnvironment(config.env, process.env)
  const temp = await mkdtemp(join(tmpdir(), 'moyu-agent-'))
  const cwd = project ?? temp
  const output = join(temp, 'result.txt')
  const args = prefix.concat(expandArgs(config.args, prompt, cwd, output))
  try {
    signal.throwIfAborted()
    const raw = await new Promise<string>((resolve, reject) => {
      const child = spawn(exe, args, { env, cwd, windowsHide: true, shell: false })
      let out = ''
      let err = ''
      let failure: Error | undefined
      function stop() {
        if (win && child.pid && child.exitCode === null) {
          const killer = spawn(join(process.env.SystemRoot || 'C:\\Windows', 'System32/taskkill.exe'),
            ['/PID', String(child.pid), '/T', '/F'], { windowsHide: true, stdio: 'ignore' })
          killer.on('error', () => child.kill())
          killer.on('close', () => child.kill())
        } else child.kill()
      }
      signal.addEventListener('abort', stop, { once: true })
      child.stdout.setEncoding('utf8').on('data', (chunk: string) => {
        if (failure) return
        out += chunk
        if (out.length > 1000000) {
          failure = Error('CLI 输出超过 100 万字符')
          stop()
        } else if (!['claude', 'gemini', 'codex'].includes(config.id)) emit(chunk)
      })
      child.stderr.setEncoding('utf8').on('data', (chunk: string) => {
        err = (err + chunk).slice(-1200)
        emit(chunk)
      })
      child.on('error', e => { failure = e })
      child.on('close', code => {
        signal.removeEventListener('abort', stop)
        if (config.output === 'stream' || config.args.includes('--json') && config.output === 'text') {
          for (const line of out.split(/\r?\n/)) observe?.(line)
        } else if (config.output === 'json') observe?.(out)
        if (signal.aborted || failure) reject(failure ?? signal.reason)
        else if (code === 0) resolve(out)
        else reject(Error(config.name + ' 退出 ' + code + ' ' + (err || out.slice(-500))))
      })
      child.stdin.on('error', () => { /* Some commands close stdin after reading one line. */ })
      child.stdin.end(config.input === 'stdin' ? prompt : '')
    })
    if (config.args.some(arg => arg.includes('{output}'))) return await readFile(output, 'utf8')
    if (config.output === 'stream') {
      return raw.split(/\r?\n/).filter(s => s.trim()).map(s => extract(s, config.field, true)).join('')
    }
    return raw
  } finally {
    await rm(temp, { recursive: true, force: true, maxRetries: 3 })
  }
}

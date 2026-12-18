import { accessSync, constants, readFileSync, statSync } from 'node:fs'
import { homedir } from 'node:os'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { basename, delimiter, dirname, isAbsolute, join } from 'node:path'

const win = process.platform === 'win32'
let desktopCodex: string | undefined

// Electron started from Explorer may not inherit the desktop application's PATH.
export async function discoverDesktopCodex() {
  if (!win || (desktopCodex && isFile(desktopCodex))) return
  const run = promisify(execFile)
  const options = { windowsHide: true, timeout: 5000 }
  try {
    const shell = join(process.env.SystemRoot || 'C:\\Windows', 'System32/WindowsPowerShell/v1.0/powershell.exe')
    const { stdout } = await run(shell, ['-NoProfile', '-NonInteractive', '-Command',
      '(Get-AppxPackage -Name OpenAI.Codex | Select-Object -First 1).InstallLocation'], options)
    const root = stdout.trim()
    if (!isAbsolute(root)) return
    const exe = join(root, 'app/resources/codex.exe')
    if (!isFile(exe)) return
    const help = await run(exe, ['exec', '--help'], options)
    if (['--ignore-user-config', '--output-last-message', '--sandbox', '--model'].every(flag => help.stdout.includes(flag))) {
      desktopCodex = exe
    }
  } catch { /* Unpackaged installations keep using PATH. */ }
}

function installedDirs(name: string) {
  const home = homedir()
  const dirs = [join(home, '.local/bin'), join(home, '.bun/bin')]
  if (name === 'opencode') dirs.push(join(home, '.opencode/bin'))
  if (win) {
    if (name === 'agy') dirs.push(join(process.env.LOCALAPPDATA || join(home, 'AppData/Local'), 'agy/bin'))
    dirs.push(join(process.env.APPDATA || join(home, 'AppData/Roaming'), 'npm'),
      join(process.env.LOCALAPPDATA || join(home, 'AppData/Local'), 'pnpm'),
      join(home, 'scoop/shims'), join(home, '.volta/bin'))
  } else {
    dirs.push('/opt/homebrew/bin', '/usr/local/bin', '/usr/bin', join(home, '.volta/bin'))
  }
  return dirs
}

function isFile(path: string) {
  try { return statSync(path, { throwIfNoEntry: false })?.isFile() } catch { return false }
}

function* candidates(name: string, includeInstalled: boolean) {
  if (isAbsolute(name)) {
    if (isFile(name)) yield name
    return
  }
  if (/[\\/]/.test(name)) return
  const dirs = (process.env.PATH ?? '').split(delimiter).map(dir => dir.replace(/^"(.*)"$/, '$1'))
  if (includeInstalled) dirs.push(...installedDirs(name))
  for (const dir of new Set(dirs.filter(isAbsolute))) {
    for (const ext of win && !/\.(cmd|exe)$/i.test(name) ? ['.exe', '.cmd'] : ['']) {
      const path = join(dir, name + ext)
      if (isFile(path)) yield path
    }
  }
}

export function resolveProgram(name: string, includeInstalled = false): string[] {
  if (includeInstalled && name === 'codex' && desktopCodex && isFile(desktopCodex)) return [desktopCodex]
  let failure: unknown
  for (const path of candidates(name, includeInstalled)) {
    try { return launcher(path) } catch (error) {
      if (!includeInstalled) throw error
      failure ??= error
    }
  }
  throw failure ?? Error('未找到程序 ' + name + '，请检查 PATH 或使用绝对路径')
}

// Resolve npm launchers to a native binary or Node entry point without invoking cmd.exe.
function launcher(path: string): string[] {
  if (!win) {
    accessSync(path, constants.X_OK)
    return [path]
  }
  if (/\.exe$/i.test(path)) return [path]
  if (!/\.cmd$/i.test(path) || statSync(path).size > 16384) throw Error('请选择 .exe 或 npm 生成的 .cmd')
  const source = readFileSync(path, 'utf8')
  const entry = source.match(/"%dp0%[\\/]node_modules[\\/]([^"%\r\n]+\.(?:exe|[cm]?js))"\s+%\*/i)?.[1]
  if (!entry || entry.split(/[\\/]/).includes('..')) throw Error('无法解析此启动器，请直接选择可执行文件')
  const dir = dirname(path)
  const target = join(dir, 'node_modules', entry)
  if (!isFile(target)) throw Error('启动器目标文件不存在')
  if (/\.exe$/i.test(target)) return [target]
  if (basename(path).toLowerCase() === 'codex.cmd') {
    const vendor = join(dir, 'node_modules/@openai/codex/node_modules/@openai/codex-win32-' + process.arch,
      'vendor', (process.arch === 'arm64' ? 'aarch64' : 'x86_64') + '-pc-windows-msvc')
    for (const folder of ['bin','codex']) {
      const exe = join(vendor, folder, 'codex.exe')
      if (isFile(exe)) return [exe]
    }
  }
  const local = join(dir, 'node.exe')
  const node = isFile(local) ? local : candidates('node.exe', false).next().value
  if (!node) throw Error('此程序需要 Node.js')
  return [node, target]
}

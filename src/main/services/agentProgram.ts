import { accessSync, constants, readFileSync, statSync } from 'node:fs'
import { homedir } from 'node:os'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { basename, delimiter, dirname, isAbsolute, join } from 'node:path'

const win = process.platform === 'win32'
const runFile = promisify(execFile)
let desktopCodex: string | undefined
let desktopWorkBuddy: string | undefined
let desktopCodexChecked = false
let desktopWorkBuddyChecked = false
let codexDiscovery: Promise<void> | undefined
let workBuddyDiscovery: Promise<void> | undefined

async function regQuery(...args: string[]): Promise<string> {
  if (!win) return ''
  try {
    const reg = join(process.env.SystemRoot || 'C:\\Windows', 'System32/reg.exe')
    const { stdout } = await runFile(reg, ['query', ...args], { windowsHide: true, timeout: 3000 })
    return stdout
  } catch {
    return ''
  }
}

function parseRegValue(line: string): string | undefined {
  const match = line.match(/^\s*\S+\s+REG_\w+\s+(.+?)\s*$/)
  return match?.[1]?.trim() || undefined
}

function parseInstallDir(raw: string): string | undefined {
  let value = raw.trim()
  if (!value) return undefined
  if (value.startsWith('"')) {
    const end = value.indexOf('"', 1)
    if (end > 1) value = value.slice(1, end)
  } else {
    value = value.replace(/,\d+$/, '').trim()
    const exeIndex = value.toLowerCase().indexOf('.exe ')
    if (exeIndex >= 0) value = value.slice(0, exeIndex + 4)
  }
  value = value.replace(/,\d+$/, '').trim()
  if (!isAbsolute(value)) return undefined
  return /\.exe$/i.test(value) ? dirname(value) : value
}

export async function discoverDesktopWorkBuddy(force = false): Promise<void> {
  if (!force && (desktopWorkBuddyChecked || (desktopWorkBuddy && isFile(desktopWorkBuddy)))) return
  if (!force && workBuddyDiscovery) return workBuddyDiscovery

  const task = (async () => {
    try {
      if (process.platform === 'darwin') {
        const cli = '/Applications/WorkBuddy.app/Contents/Resources/app.asar.unpacked/cli/bin/codebuddy'
        if (isFile(cli)) desktopWorkBuddy = cli
        return
      }
      if (!win) return

      const commonRoots = [
        join(process.env.LOCALAPPDATA || join(homedir(), 'AppData/Local'), 'Programs/WorkBuddy'),
        join(process.env.ProgramFiles || 'C:\\Program Files', 'WorkBuddy'),
        'D:\\WorkBuddy',
        'D:\\workbuddy'
      ]
      for (const root of commonRoots) {
        const cli = join(root, 'resources/app.asar.unpacked/cli/bin/codebuddy')
        if (isFile(cli)) {
          desktopWorkBuddy = cli
          return
        }
      }

      const roots = new Set<string>()
      const hives = [
        'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall',
        'HKLM\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall',
        'HKLM\\SOFTWARE\\WOW6432Node\\Microsoft\\Windows\\CurrentVersion\\Uninstall'
      ]
      const keys = new Set<string>()
      for (const hive of hives) {
        const stdout = await regQuery(hive, '/s', '/f', 'WorkBuddy', '/d')
        let currentKey = ''
        for (const line of stdout.split(/\r?\n/)) {
          const trimmed = line.trim()
          if (/^HK(?:CU|LM)\\/i.test(trimmed)) {
            currentKey = trimmed
            continue
          }
          if (currentKey && /DisplayName/i.test(trimmed)) {
            keys.add(currentKey)
          }
        }
      }
      for (const key of keys) {
        for (const valueName of ['InstallLocation', 'DisplayIcon', 'UninstallString']) {
          const stdout = await regQuery(key, '/v', valueName)
          for (const line of stdout.split(/\r?\n/)) {
            const value = parseRegValue(line)
            if (!value) continue
            const dir = parseInstallDir(value)
            if (dir) roots.add(dir)
          }
        }
      }
      for (const root of roots) {
        const cli = join(root, 'resources/app.asar.unpacked/cli/bin/codebuddy')
        if (isFile(cli)) {
          desktopWorkBuddy = cli
          return
        }
      }
    } finally {
      desktopWorkBuddyChecked = true
    }
  })()

  workBuddyDiscovery = task
  try {
    await task
  } finally {
    if (workBuddyDiscovery === task) workBuddyDiscovery = undefined
  }
}

// Electron started from Explorer may not inherit the desktop application's PATH.
export async function discoverDesktopCodex(force = false): Promise<void> {
  if (!win) return
  if (!force && (desktopCodexChecked || (desktopCodex && isFile(desktopCodex)))) return
  if (!force && codexDiscovery) return codexDiscovery

  const task = (async () => {
    try {
      const packagesKey = 'HKCU\\Software\\Classes\\Local Settings\\Software\\Microsoft\\Windows\\CurrentVersion\\AppModel\\Repository\\Packages'
      const stdout = await regQuery(packagesKey, '/f', 'OpenAI.Codex_', '/k')
      const packageKey = stdout
        .split(/\r?\n/)
        .map(line => line.trim())
        .find(line => /\\OpenAI\.Codex_/i.test(line))
      if (!packageKey) return

      const rootOut = await regQuery(packageKey, '/v', 'PackageRootFolder')
      let root = ''
      for (const line of rootOut.split(/\r?\n/)) {
        const value = parseRegValue(line)
        if (value) {
          root = value
          break
        }
      }
      if (!isAbsolute(root)) return
      const exe = join(root, 'app/resources/codex.exe')
      if (!isFile(exe)) return
      const help = await runFile(exe, ['exec', '--help'], { windowsHide: true, timeout: 5000 })
      if (['--ignore-user-config', '--output-last-message', '--sandbox', '--model'].every(flag => help.stdout.includes(flag))) {
        desktopCodex = exe
      }
    } catch {
      /* Unpackaged installations keep using PATH. */
    } finally {
      desktopCodexChecked = true
    }
  })()

  codexDiscovery = task
  try {
    await task
  } finally {
    if (codexDiscovery === task) codexDiscovery = undefined
  }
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
  if (includeInstalled && (name === 'workbuddy' || name === 'codebuddy')) {
    for (const path of candidates('codebuddy', true)) {
      try { return launcher(path) } catch (error) {
        failure ??= error
      }
    }
    if (desktopWorkBuddy && isFile(desktopWorkBuddy)) {
      const node = candidates(win ? 'node.exe' : 'node', false).next().value
      if (!node) throw Error('此程序需要 Node.js')
      return [node, desktopWorkBuddy]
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
  const entry = source.match(/"%dp0%[\\/]node_modules[\\/]([^"%\r\n]+)"\s+%\*/i)?.[1]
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

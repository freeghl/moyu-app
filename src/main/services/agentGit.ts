import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import type { ProjectGit } from '../../shared/agent'

const execute = promisify(execFile)

async function projectGit(path: string): Promise<ProjectGit> {
  const git = async (...args: string[]) => (await execute('git', [
    '--no-optional-locks', '-c', 'core.fsmonitor=false', '-C', path, ...args
  ], { windowsHide: true, timeout: 4000, maxBuffer: 4 * 1024 * 1024,
    env: { ...process.env, LC_ALL: 'C', GIT_TERMINAL_PROMPT: '0', GIT_NO_LAZY_FETCH: '1' }
  })).stdout
  try {
    const status = await git('status', '--porcelain=v2', '--branch', '--ahead-behind', '-z', '-uall')
    const info: ProjectGit = { path, added: 0, changed: 0, deleted: 0, conflicts: 0 }
    let oid = ''
    const lines = status.split('\0')
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i]
      if (line.startsWith('# branch.oid ')) oid = line.slice(13)
      else if (line.startsWith('# branch.head ')) info.branch = line.slice(14)
      else if (line.startsWith('# branch.upstream ')) info.upstream = line.slice(18)
      else if (line.startsWith('# branch.ab ')) {
        const counts = line.match(/\+(\d+) -(\d+)/)
        if (counts) { info.ahead = Number(counts[1]); info.behind = Number(counts[2]) }
      } else if (line.startsWith('u ')) info.conflicts!++
      else if (line.startsWith('? ')) info.added!++
      else if (/^[12] /.test(line)) {
        const flags = line.slice(2, 4)
        if (flags.includes('D')) info.deleted!++
        else if (flags.includes('A')) info.added!++
        else info.changed!++
        if (line.startsWith('2 ')) i++ // Rename records include a second path.
      }
    }
    if (info.branch === '(detached)') info.branch = '分离 HEAD · ' + oid.slice(0, 8)
    if (/^[a-f0-9]{40,64}$/.test(oid)) {
      info.commit = await git('log', '-1', '--no-show-signature', '--format=%h %s', oid, '--')
        .then(text => text.trim().slice(0, 240), () => oid.slice(0, 8))
    }
    return info
  } catch (error) {
    const e = error as { code?: string; stderr?: string }
    return { path, error: e.code === 'ENOENT' ? '未找到 Git' :
      e.stderr?.includes('not a git repository') ? '非 Git 仓库' : '无法读取 Git 状态' }
  }
}

export function workspaceGit(projects: string[]) {
  return Promise.all(projects.map(projectGit))
}

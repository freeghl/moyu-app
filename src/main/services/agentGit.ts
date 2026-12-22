import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { realpath, lstat } from 'node:fs/promises'
import { join } from 'node:path'
import type { GitInfo, GitRequest, ProjectGit } from '../../shared/agent'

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
      info.head = oid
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

export function isTestFile(filePath: string): boolean {
  const normalized = filePath.replaceAll('\\', '/')
  return /(^|\/)(__tests__|tests?|specs?|e2e|__mocks__)\//i.test(normalized) ||
    /\.(test|spec|e2e|cy)\.[^./]+$/i.test(normalized) ||
    /[_-](test|spec)\.[^./]+$/i.test(normalized) ||
    /(^|\/)(test|spec)_[^/]+$/i.test(normalized) ||
    /(?:Tests?|Spec|IT)\.(java|kt|groovy|cs)$/i.test(normalized)
}

export function workspaceGit(projects: string[]) {
  return Promise.all(projects.map(projectGit))
}

function command(path: string) {
  return async (...args: string[]) => {
    try {
      const result = await execute('git', ['--literal-pathspecs', '--no-optional-locks', '-c', 'core.fsmonitor=false',
        '-C', path, ...args], {
        windowsHide: true, timeout: 90000, maxBuffer: 4 * 1024 * 1024,
        env: { ...process.env, LC_ALL: 'C', GIT_TERMINAL_PROMPT: '0', GCM_INTERACTIVE: 'never' }
      })
      return result.stdout
    } catch (error) {
      const e = error as { code?: number; stdout?: string; stderr?: string; killed?: boolean }
      if (args[0] === 'diff' && args.includes('--no-index') && e.code === 1) return e.stdout ?? ''
      if (e.killed) throw Error('Git 操作超时，请刷新后检查结果')
      const detail = (e.stderr || '').replace(/\w+:\/\/[^\s]+/g, '[远程地址]').trim().slice(-800)
      throw Error(detail || 'Git 操作未完成，请检查仓库、凭据或输出大小')
    }
  }
}

async function inspectGit(path: string): Promise<GitInfo> {
  const git = command(path)
  if (await realpath(path) !== path || (await git('rev-parse', '--show-prefix')).trim()) {
    throw Error('请在工作空间中选择 Git 仓库的根目录')
  }
  const [raw, refs, remotes] = await Promise.all([
    git('status', '--porcelain=v2', '--branch', '--no-renames', '-z', '-uall'),
    git('for-each-ref', '--format=%(refname)%00%(upstream:remotename)%00%(upstream:remoteref)%00%(symref)', 'refs/heads', 'refs/remotes'),
    git('remote')
  ])
  const info: GitInfo = { head: '', branch: '', remote: '', target: '', upstream: false, local: [], tracking: [], files: [] }
  for (const line of raw.split('\0')) {
    if (line.startsWith('# branch.head ')) info.branch = line.slice(14)
    if (line.startsWith('# branch.oid ')) info.head = line.slice(13)
    if (line.startsWith('? ')) info.files.push({ path: line.slice(2), status: '??' })
    if (/^[1u] /.test(line)) {
      const status = line[0] === 'u' ? '冲突' : line.slice(2, 4)
      info.files.push({ path: line.split(' ').slice(line[0] === 'u' ? 10 : 8).join(' '), status })
    }
  }
  const names = remotes.trim().split(/\r?\n/).filter(n => n && !n.startsWith('-'))
  for (const line of refs.trimEnd().split(/\r?\n/)) {
    const [ref, remote, merge, symref] = line.split('\0')
    if (symref) continue
    if (ref.startsWith('refs/heads/')) info.local.push(ref.slice(11))
    if (ref.startsWith('refs/remotes/')) info.tracking.push(ref.slice(13))
    if (ref === 'refs/heads/' + info.branch && remote && merge.startsWith('refs/heads/')) {
      info.upstream = true
      if (names.includes(remote)) info.remote = remote
      info.target = merge.slice(11)
    }
  }
  if (!info.upstream) {
    info.remote = names.includes('origin') ? 'origin' : names.length === 1 ? names[0] : ''
    info.target = info.branch
  }
  return info
}

function selectedFiles(info: GitInfo, files: string[] = []) {
  if (!Array.isArray(files) || !files.length || files.length > 200) throw Error('请选择 1 至 200 个变更文件')
  return [...new Set(files)].map(name => {
    const matches = info.files.filter(item => item.path === name)
    if (matches.length > 1) throw Error('同一路径存在多种变更，请先整理暂存区')
    const file = matches[0]
    if (!file || !name || name.split('/').includes('..')) throw Error('文件状态已变化，请刷新')
    return file
  })
}

async function diffFiles(path: string, info: GitInfo, files: string[] | undefined) {
  const git = command(path)
  let text = ''
  for (const file of selectedFiles(info, files)) {
    const args = ['diff', '--no-ext-diff', '--no-textconv', '--no-color']
    if (file.status === '??') {
      const stat = await lstat(join(path, file.path))
      if (!stat.isFile() || stat.size > 512000) throw Error('新增文件过大或不是普通文件，无法预览')
      text += await git(...args, '--no-index', '--', '/dev/null', file.path)
    } else if (info.head === '(initial)') {
      text += await git(...args, '--cached', '--', file.path)
      text += await git(...args, '--', file.path)
    } else text += await git(...args, 'HEAD', '--', file.path)
    if (text.length > 60000) return text.slice(0, 60000) + '\n… 差异已截断'
  }
  return text || '工作目录与 HEAD 内容一致，请检查暂存区。'
}

export async function operateGit(path: string, request: GitRequest) {
  const git = command(path)
  const info = await inspectGit(path)
  const { action, expected, name = '' } = request
  if (action === 'inspect') return { info }
  if (!expected || expected.branch !== info.branch || expected.head !== info.head ||
    expected.remote !== info.remote || expected.target !== info.target) throw Error('分支、提交或上游已变化，请刷新后重试')
  if (action === 'diff') return { info, diff: await diffFiles(path, info, request.files) }
  if (action === 'fetch') await git('fetch', '--all', '--no-recurse-submodules')
  else if (action === 'create' || action === 'switch' || action === 'track') {
    if (!name || name.startsWith('-') || name.includes('@{')) throw Error('分支名无效')
    if (action === 'create') {
      if (info.head === '(initial)') throw Error('请先创建首次提交')
      await git('check-ref-format', '--branch', name)
      await git('switch', '-c', name)
    } else if (action === 'track' && info.tracking.includes(name)) {
      await git('switch', '--track', 'refs/remotes/' + name)
    } else if (action === 'switch' && info.local.includes(name)) await git('switch', '--no-guess', name)
    else throw Error('分支不存在，请刷新')
  } else {
    if (info.branch === '(detached)' || info.files.some(f => f.status === '冲突')) throw Error('请先切回本地分支或处理冲突')
    if (action === 'pull') {
      if (!info.upstream || !info.remote) throw Error('此分支未关联远程上游')
      if (info.files.length) throw Error('请先处理未提交的变更，再拉取代码')
      await git('pull', '--ff-only', '--no-rebase', '--no-autostash', '--no-recurse-submodules', info.remote, 'refs/heads/' + info.target)
    } else if (action === 'push') {
      if (!info.remote || info.head === '(initial)') throw Error('请先配置远程仓库并创建首次提交')
      await git('-c', 'remote.' + info.remote + '.mirror=false', 'push', '--no-follow-tags', '--recurse-submodules=no',
        ...(info.upstream ? [] : ['--set-upstream']), info.remote, 'refs/heads/' + info.branch + ':refs/heads/' + info.target)
    } else if (action === 'commit') {
      const selected = selectedFiles(info, request.files)
      const message = request.message?.trim()
      if (!message || message.length > 4000) throw Error('请填写 4000 字以内的提交信息')
      if (selected.some(f => f.status !== '??' && !f.status.includes('.'))) throw Error('选中文件同时有暂存和未暂存变更，请先整理暂存区')
      const added = selected.filter(f => f.status === '??').map(f => f.path)
      if (added.length) await git('add', '--intent-to-add', '--', ...added)
      try {
        await git('commit', '--only', '-m', message, '--', ...selected.map(f => f.path))
      } catch (error) {
        if (added.length) throw Error('提交未完成，新增文件已标记为待添加。' + String(error))
        throw error
      }
    } else throw Error('不支持该 Git 操作')
  }
  return { info: await inspectGit(path) }
}

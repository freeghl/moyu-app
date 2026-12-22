import { existsSync, lstatSync, mkdirSync, readFileSync, realpathSync, renameSync, unlinkSync, writeFileSync } from 'node:fs'
import { isAbsolute, join, resolve } from 'node:path'
import { randomUUID } from 'node:crypto'
import type { Mission, Source } from '../../shared/agent'

function inspect(root: string, name: string, create = false) {
  if (!isAbsolute(root) || realpathSync.native(root) !== root || !name || isAbsolute(name)) {
    throw Error('项目目录已变更或路径无效')
  }
  const parts = name.split(/[\\/]/)
  let path = root
  for (const [i, part] of parts.entries()) {
    if (!part || /[<>:"|?*\x00-\x1f]|[. ]$/.test(part) ||
      /^(\.git|\.env|\.ssh|\.npmrc|\.codex|\.claude|node_modules|con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(part)) {
      throw Error('不允许访问此路径 ' + name)
    }
    path = join(path, part)
    const last = i === parts.length - 1
    const stat = lstatSync(path, { throwIfNoEntry: false })
    if (!stat) {
      if (create && !last) mkdirSync(path)
      continue
    }
    if (stat.isSymbolicLink() || (last ? !stat.isFile() || stat.nlink !== 1 : !stat.isDirectory())) {
      throw Error('不支持链接或特殊文件 ' + name)
    }
    if (last && stat.size > 120000) throw Error('单个文件不能超过 120 KB ' + name)
  }
  if (!existsSync(path)) return { path, original: null }
  const bytes = readFileSync(path)
  const original = bytes.toString('utf8')
  if (original.includes('\0') || !Buffer.from(original).equals(bytes)) throw Error('仅支持 UTF-8 文本 ' + name)
  return { path, original }
}

export function snapshot({ space, files, directProject }: Mission): Source[] {
  const seen = new Set<string>()
  const sources: Source[] = []
  let size = 0
  for (const [project, root] of space.projects.entries()) {
    if (directProject != null && directProject !== project) continue
    const names = new Set<string>(directProject != null ? [] : files[project].map(s => s.trim()).filter(Boolean))
    if (existsSync(join(root, 'AGENTS.md'))) names.add('AGENTS.md')
    for (const path of names) {
      const key = resolve(root, path).toLowerCase()
      if (seen.has(key)) continue
      seen.add(key)
      const { original } = inspect(root, path)
      size += original?.length || 0
      if (size > 100000 || seen.size > 32) throw Error('请精简上下文，最多 32 个文件、10 万字符')
      sources.push({ project, path, original, content: original ?? '' })
    }
  }
  return sources
}

export function hasWritableSource(sources: Source[]): boolean {
  return sources.some(s => !/(^|[\\/])AGENTS\.md$/i.test(s.path))
}

export function applySources(projects: string[], sources: Source[]) {
  const changes = sources.filter(s => s.content !== (s.original ?? ''))
  function check(s: Source, create = false) {
    const file = inspect(projects[s.project], s.path, create)
    if (file.original !== s.original) throw Error('文件已被修改，请重新发布任务 ' + s.path)
    return file.path
  }
  changes.forEach(s => check(s))
  const applied: { source: Source, path: string }[] = []
  try {
    for (const source of changes) {
      const path = check(source, true)
      if (source.original === null) {
        writeFileSync(path, source.content, { flag: 'wx' })
      } else {
        const tmp = path + '.' + randomUUID() + '.tmp'
        writeFileSync(tmp, source.content, { flag: 'wx', mode: lstatSync(path).mode })
        try {
          check(source)
          renameSync(tmp, path)
        } finally {
          if (existsSync(tmp)) unlinkSync(tmp)
        }
      }
      applied.push({ source, path })
    }
  } catch (err) {
    for (const { source, path } of applied.reverse()) {
      if (inspect(projects[source.project], source.path).original !== source.content) continue
      if (source.original === null) unlinkSync(path)
      else writeFileSync(path, source.original)
    }
    throw err
  }
}

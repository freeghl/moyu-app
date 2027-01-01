import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

const stable = /^v\d+\.\d+\.\d+$/
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim()

export function formatNotes(subjects) {
  const groups = { 新增功能: [], 功能优化: [], 问题修复: [], 功能移除: [], 其他变更: [] }
  const seen = new Set()
  for (const subject of subjects) {
    const line = subject.replace(/\s+/g, ' ').trim()
    const prefix = line.match(/^(?:\[([a-z]+)\]|([a-z]+)(?:\([^)]+\))?!?[:：])\s*/i)
    const type = (prefix?.[1] ?? prefix?.[2] ?? '').toLowerCase()
    const text = line.slice(prefix?.[0].length ?? 0).trim()
    if (!text || seen.has(text) || stable.test(text) || /^(docs|test|style|ci)$/.test(type)
      || /^更新\s*readme/i.test(text)) continue
    seen.add(text)
    let group = '其他变更'
    if (type === 'fix' || /修复|修正/.test(text)) group = '问题修复'
    else if (/^(移除|删除|下线)/.test(text)) group = '功能移除'
    else if (/^(perf|refactor)$/.test(type) || /^(优化|改进|精简)|系统优化|[：:](调整|重做)/.test(text)) group = '功能优化'
    else if (type === 'feat' || /新增|支持/.test(text)) group = '新增功能'
    groups[group].push(text)
  }
  const sections = Object.entries(groups).filter(([, items]) => items.length)
  if (!sections.length) return { plain: '本次为维护更新。', markdown: '本次为维护更新。' }
  const plain = sections.map(([title, items]) =>
    [title, ...items.map(item => '• ' + item)].join('\n')).join('\n\n')
  const markdown = sections.map(([title, items]) =>
    ['## ' + title, '', ...items.map(item => '- ' + item.replace(/[\\*_[\]<>~\x60]/g, '\\$&'))].join('\n')).join('\n\n')
  return { plain, markdown }
}

export function releaseNotes(tag, revision = tag) {
  if (!stable.test(tag)) throw new Error('版本标签格式应为 vX.Y.Z')
  const tags = git('tag', '--merged', revision, '--sort=-version:refname').split('\n')
  const previous = tags.find(t => stable.test(t) && t.localeCompare(tag, 'en', { numeric: true }) < 0)
  const range = previous ? previous + '..' + revision : revision
  return formatNotes(git('log', '--no-merges', '--format=%s', range, '--').split('\n'))
}

/** 生成当前仓库所有正式版本标签的更新日志列表（供客户端离线兜底与历史回溯） */
export function allReleaseNotes(options = {}) {
  const { owner = 'freeghl', repo = 'moyu-app', limit = 30 } = options
  const tags = git('tag', '--sort=-version:refname')
    .split('\n')
    .map(t => t.trim())
    .filter(t => stable.test(t))
  const entries = []
  for (let i = 0; i < Math.min(tags.length, limit); i++) {
    const tag = tags[i]
    const previous = tags[i + 1]
    const range = previous ? `${previous}..${tag}` : tag
    const subjects = git('log', '--no-merges', '--format=%s', range, '--').split('\n')
    const { markdown } = formatNotes(subjects)
    const publishedAt = git('log', '-1', '--format=%cI', tag) || null
    entries.push({
      version: tag.slice(1),
      tag,
      title: tag,
      publishedAt,
      body: markdown,
      url: owner && repo ? `https://github.com/${owner}/${repo}/releases/tag/${encodeURIComponent(tag)}` : null,
      prerelease: false
    })
  }
  return entries
}

export function writeNotes(tag, directory) {
  const { plain, markdown } = releaseNotes(tag)
  const path = join(directory, 'latest.yml')
  const yaml = readFileSync(path, 'utf8')
  if (yaml.match(/^version: (\S+)/m)?.[1] !== tag.slice(1) || /^releaseNotes:/m.test(yaml)) {
    throw new Error('更新清单版本不匹配或已有更新说明')
  }
  // JSON 双引号字符串也是合法的 YAML 标量，保留换行和提交标题中的特殊字符。
  writeFileSync(path, yaml.trimEnd() + '\nreleaseNotes: ' + JSON.stringify(plain) + '\n')
  writeFileSync(join(directory, 'release-notes.md'), markdown + '\n')
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [, , tag, directory] = process.argv
  if (directory) writeNotes(tag, directory)
  else console.log(releaseNotes(tag).markdown)
}

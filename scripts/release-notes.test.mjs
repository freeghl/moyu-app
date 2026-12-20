import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseUpdateInfo } from 'electron-updater/out/providers/Provider.js'
import { formatNotes } from './release-notes.mjs'

test('按标题分组、去重并跳过版本和文档提交', () => {
  const { plain } = formatNotes([
    'v1.0.2', 'docs: 指南', '[feat] 新增搜索', 'feat(ui): 新增搜索',
    '[feat] 优化启动', 'fix(win): 修复窗口', '移除旧菜单'
  ])
  assert.equal(plain, '新增功能\n• 新增搜索\n\n功能优化\n• 优化启动\n\n问题修复\n• 修复窗口\n\n功能移除\n• 移除旧菜单')
  assert.ok(formatNotes(['v1.0.1']).plain)
})

test('从上个正式标签生成说明，客户端能读取且原有清单字段不变', t => {
  const cwd = mkdtempSync(join(tmpdir(), 'moyu-notes-'))
  t.after(() => rmSync(cwd, { recursive: true, force: true }))
  const git = (...args) => execFileSync('git', ['-c', 'user.name=Test', '-c', 'user.email=test@example.org', ...args], { cwd })
  git('init', '-q')
  git('commit', '--allow-empty', '-m', '旧功能')
  git('tag', 'v1.0.9')
  git('commit', '--allow-empty', '-m', '[feat] 支持 "A: B" #1')
  git('tag', 'v1.0.10-beta.1')
  git('commit', '--allow-empty', '-m', 'v1.0.10')
  git('tag', '-a', 'v1.0.10', '-m', 'v1.0.10')
  const file = join(cwd, 'latest.yml')
  const original = 'version: 1.0.10\npath: setup.exe\nsha512: example\n'
  writeFileSync(file, original)
  const script = fileURLToPath(new URL('./release-notes.mjs', import.meta.url))
  execFileSync(process.execPath, [script, 'v1.0.10', cwd], { cwd })
  const { releaseNotes, ...rest } = parseUpdateInfo(readFileSync(file, 'utf8'))
  assert.deepEqual(rest, parseUpdateInfo(original))
  assert.equal(releaseNotes, '新增功能\n• 支持 "A: B" #1')
  assert.equal(readFileSync(join(cwd, 'release-notes.md'), 'utf8'), '## 新增功能\n\n- 支持 "A: B" #1\n')
})

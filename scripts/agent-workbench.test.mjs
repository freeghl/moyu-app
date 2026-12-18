import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync, linkSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { snapshot, applySources } from '../src/main/services/agentFiles.ts'
import { agentPrompt, receive } from '../src/main/services/agentWorkflow.ts'

function fixture(t, mode = 'review') {
  const root = realpathSync.native(mkdtempSync(join(tmpdir(), 'agent-test-')))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  writeFileSync(join(root, 'app.ts'), 'before')
  writeFileSync(join(root, 'AGENTS.md'), 'rules')
  const space = { projects: [root], roles: [{ name: 'lead' }, { name: 'developer' }] }
  const files = [['app.ts', 'dir/new.ts']]
  return { space, files, mode, write: true, sources: snapshot({ space, files }),
    stage: 'planning', messages: [], steps: [], revisions: 0 }
}
const plan = JSON.stringify({ plan: 'update', steps: [{ task: 'change', role: 1 }] })
const result = JSON.stringify({ result: 'ready', edits: [{ id: 0, content: 'after' }, { id: 1, content: 'created' }] })
const review = JSON.stringify({ review: 'ok', pass: true })

test('manual approval and handoff leave the project untouched until acceptance', t => {
  const job = fixture(t, 'manual')
  const root = job.space.projects[0]
  receive(job, '{"question":"which module?"}')
  assert.equal(job.phase, 'question')
  receive(job, plan)
  assert.equal(job.phase, 'approval')
  receive(job, result)
  assert.equal(job.phase, 'checkpoint')
  assert.match(agentPrompt(job, 0), /after/)
  receive(job, review)
  assert.equal(job.phase, 'acceptance')
  assert.equal(readFileSync(join(root, 'app.ts'), 'utf8'), 'before')
  assert.equal(existsSync(join(root, 'dir/new.ts')), false)
  applySources([root], job.sources)
  assert.equal(readFileSync(join(root, 'app.ts'), 'utf8'), 'after')
  assert.equal(readFileSync(join(root, 'dir/new.ts'), 'utf8'), 'created')
})

test('reject malformed plans, unauthorized edits and partial updates', t => {
  const job = fixture(t)
  assert.throws(() => receive(job, 'invalid'))
  assert.throws(() => receive(job, plan.replace('"role":1', '"role":0')))
  receive(job, plan)
  for (const id of [2, -1, 3]) {
    assert.throws(() => receive(job, result.replace('"id":1', '"id":' + id)))
    assert.equal(job.sources[0].content, 'before')
  }
  job.write = false
  assert.throws(() => receive(job, result))
})

test('reject paths outside the project, sensitive files and hardlinks', t => {
  const { space } = fixture(t)
  const root = space.projects[0]
  linkSync(join(root, 'app.ts'), join(root, 'alias'))
  for (const path of ['../x', 'a/../../b', '.git/config', '.env.local', 'a:b', 'alias', 'app.ts']) {
    assert.throws(() => snapshot({ space, files: [[path]] }))
  }
})

test('detect external changes before writing any file', t => {
  const job = fixture(t)
  receive(job, plan)
  receive(job, result)
  const root = job.space.projects[0]
  writeFileSync(join(root, 'app.ts'), 'external')
  assert.throws(() => applySources([root], job.sources.reverse()), /已被修改/)
  assert.equal(existsSync(join(root, 'dir/new.ts')), false)
  assert.equal(readFileSync(join(root, 'app.ts'), 'utf8'), 'external')
})

test('limit automatic repair rounds and require acceptance after a failed review', t => {
  const job = fixture(t, 'auto')
  job.autoApply = true
  receive(job, plan)
  for (let i = 0; i < 3; i++) {
    assert.equal(job.phase, 'executing')
    receive(job, result)
    assert.equal(job.phase, 'reviewing')
    receive(job, JSON.stringify({ review: 'fix', pass: false, steps: [{ role: 1, task: 'fix' }] }))
  }
  assert.equal(job.phase, 'acceptance')
  assert.equal(job.revisions, 2)
})

test('auto write requires separate authorization', t => {
  for (const allowed of [false, true]) {
    const job = fixture(t, 'auto')
    job.autoApply = allowed
    for (const response of [plan, result, review]) receive(job, response)
    assert.equal(job.phase, allowed ? 'done' : 'acceptance')
  }
})

test('read-only roles can send handoff messages but cannot update sources', t => {
  const job = fixture(t)
  job.space.roles[1].readOnly = true
  receive(job, plan)
  assert.throws(() => receive(job, result))
  receive(job, JSON.stringify({ result: 'report', messages: [{ to: 0, text: 'check schema' }] }))
  assert.match(agentPrompt(job, 0), /developer 发给 lead · check schema/)
  assert.equal(job.sources[0].content, 'before')
})

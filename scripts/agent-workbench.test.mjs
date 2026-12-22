import { execFileSync } from 'node:child_process'
import { isTestFile, operateGit, workspaceGit } from '../src/main/services/agentGit.ts'
import { recordUsage } from '../src/main/services/agentUsage.ts'
import { byAgent, since, sum } from '../src/renderer/src/tools/ai/agent-workbench/usage.ts'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync, linkSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { registerHooks } from 'node:module'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { tmpdir } from 'node:os'
import { snapshot, applySources, hasWritableSource } from '../src/main/services/agentFiles.ts'
import { composeTeams, parallelCount, agentPrompt, currentRole, prepareTurn, receive, updateAssignments, exclusiveProjectPath, hasExclusiveConflict, nextQueuedJob } from '../src/main/services/agentWorkflow.ts'
import { agentEnvironment, expandArgs, extract, httpBody, validateEngine } from '../src/main/services/agentProtocol.ts'
import { blankEngine, templates, projectArgs } from '../src/shared/agentEngines.ts'
import { cliModels, codexModels, withModel, workbuddyModels } from '../src/shared/agentModels.ts'

test('Codex uses visible model IDs and keeps stdin last in preview and direct mode', () => {
  const models = codexModels([{ id: 'hidden', hidden: true }, { id: 'duplicate' }, { model: 'duplicate' },
    { model: 'astra', displayName: 'Astra', isDefault: true, supportedReasoningEfforts: [{ reasoningEffort: 'high' }] }])
  assert.deepEqual(models.map(m => m.id), ['duplicate', 'astra'])
  assert.deepEqual(models[1], { id: 'astra', name: 'Astra', efforts: ['high'], default: true })
  for (const args of [templates.find(t => t.id === 'codex').args, projectArgs('codex')]) {
    assert.deepEqual(withModel('codex', args), args)
    const selected = withModel('codex', args, { model: 'astra', effort: 'high' })
    assert.deepEqual(selected.slice(0, 5), ['exec', '--model', 'astra', '-c', 'model_reasoning_effort="high"'])
    assert.equal(selected.at(-1), '-')
    assert.ok(selected.includes('--sandbox'))
  }
  assert.throws(() => withModel('codex', [], { model: '--help' }))
  assert.throws(() => withModel('codex', [], { model: 'astra', effort: 'bad"\n' }))
})

test('group Antigravity variants while preserving distinct orchestrators and OpenCode IDs', () => {
  const models = cliModels('agy', 'Fetching available models...\na-low\tModel A (Low)\na-high\tModel A (High)\nb\tOrchestrator (Carbon)')
  assert.deepEqual(models[0], { id: 'a', name: 'Model A', efforts: ['low', 'high'] })
  assert.equal(models[1].name, 'Orchestrator (Carbon)')
  assert.deepEqual(withModel('agy', [], { model: 'a', effort: 'high' }), ['--model', 'a-high'])
  assert.deepEqual(withModel('opencode', ['run'], { model: 'vendor/model' }), ['run', '--model', 'vendor/model'])
})

test('Antigravity keeps plan mode safe and enables auto-approval in direct project mode', () => {
  const tpl = templates.find(t => t.id === 'agy')
  assert.ok(tpl)
  assert.equal(tpl.args[tpl.args.indexOf('--mode') + 1], 'plan')
  assert.ok(!tpl.args.includes('--dangerously-skip-permissions'))
  const direct = projectArgs('agy')
  assert.equal(direct[direct.indexOf('--mode') + 1], 'auto')
  assert.ok(direct.includes('--dangerously-skip-permissions'))
})

test('callCli surfaces stderr diagnostics when agy exits 0 with empty response', async () => {
  registerHooks({
    resolve(specifier, context, nextResolve) {
      if (specifier.startsWith('.') && !/\.[cm]?[jt]s$/.test(specifier) && context.parentURL?.startsWith('file:')) {
        const candidate = resolve(dirname(fileURLToPath(context.parentURL)), specifier + '.ts')
        if (existsSync(candidate)) return nextResolve(pathToFileURL(candidate).href, context)
      }
      return nextResolve(specifier, context)
    }
  })
  const { callCli } = await import('../src/main/services/agentCli.ts')
  const engine = {
    ...blankEngine(),
    id: 'custom:test-agy',
    name: 'Antigravity',
    kind: 'cli',
    command: process.execPath,
    args: ['-e', 'console.log(JSON.stringify({event:"result",result:{status:"SUCCESS",response:""}})); console.error("command permission auto-denied");'],
    input: 'agy',
    output: 'stream',
    field: 'result.response'
  }
  await assert.rejects(
    () => callCli(engine, 'hello', new AbortController().signal, () => {}),
    /command permission auto-denied/
  )
})

test('WorkBuddy template, help model parsing and flag injection', () => {
  const tpl = templates.find(t => t.id === 'workbuddy')
  assert.ok(tpl)
  assert.equal(tpl.command, 'workbuddy')
  assert.equal(tpl.output, 'json')
  assert.equal(tpl.field, 'result')
  const direct = projectArgs('workbuddy')
  assert.ok(direct.includes('--permission-mode'))
  assert.ok(direct.includes('acceptEdits'))
  assert.ok(direct.includes('--output-format'))
  assert.ok(direct.includes('json'))
  const help = [
    '  --model <model>  Model for the current session. Currently supported: (auto, glm-5.1, deepseek-v3-2-volc)',
    '  --effort <level>  Reasoning effort level (minimal, low, medium, high, xhigh, max)'
  ].join('\n')
  const models = workbuddyModels(help)
  assert.deepEqual(models, [
    { id: 'auto', name: 'auto', efforts: ['minimal', 'low', 'medium', 'high', 'xhigh', 'max'], default: true },
    { id: 'glm-5.1', name: 'glm-5.1', efforts: ['minimal', 'low', 'medium', 'high', 'xhigh', 'max'] },
    { id: 'deepseek-v3-2-volc', name: 'deepseek-v3-2-volc', efforts: ['minimal', 'low', 'medium', 'high', 'xhigh', 'max'] }
  ])
  assert.deepEqual(withModel('workbuddy', tpl.args, { model: 'glm-5.1', effort: 'high' }).slice(0, 4),
    ['--model', 'glm-5.1', '--effort', 'high'])
  assert.throws(() => withModel('workbuddy', tpl.args, { model: '--bad' }))
  assert.throws(() => withModel('workbuddy', tpl.args, { model: 'glm-5.1', effort: 'BAD!' }))
})

test('commander and team members retain independent model choices', () => {
  const roles = ['lead', 'worker'].map(name => ({ name, engine: 'codex', choice: { model: name } }))
  const result = composeTeams([{ id: 'a', name: 'A', roles }], {
    commander: 'codex', commanderChoice: { model: 'chief' }, orders: [{ id: 'a' }], mode: 'review'
  })
  assert.deepEqual(result.roles.map(r => r.choice.model), ['chief', 'lead', 'worker'])
})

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
const plan = JSON.stringify({ plan: 'update', steps: [{ task: 'change', role: 1, fileIds: [0, 1] }] })
const result = JSON.stringify({ result: 'ready', edits: [{ id: 0, content: 'after' }, { id: 1, content: 'created' }] })
const review = JSON.stringify({ review: 'ok', pass: true })

test('lead distributes stable source IDs, dependencies and directed messages per step', t => {
  const job = fixture(t)
  job.space.roles.push({ name: 'tester', skill: 'testing-skill' })
  job.messages.push('用户 · keep-api', 'old-discussion')
  receive(job, JSON.stringify({ plan: 'private-plan', steps: [
    { task: 'implement', role: 1, fileIds: [0] },
    { task: 'prepare', role: 1, fileIds: [] },
    { task: 'test', role: 2, fileIds: [1], dependsOn: [1], brief: 'check-interface' }
  ] }))
  assert.throws(() => receive(job, result), /越权/)
  assert.equal(job.sources[0].content, 'before')
  receive(job, JSON.stringify({ result: 'api-contract', edits: [{ id: 0, content: 'updated-code' }],
    messages: [{ to: 2, text: 'for-tester' }, { to: 0, text: 'for-lead' }] }))
  assert.doesNotMatch(agentPrompt(job, 1), /updated-code|api-contract|for-tester/)
  receive(job, '{"result":"unrelated-result"}')
  const prompt = agentPrompt(job, currentRole(job))
  for (const word of ['rules', 'testing-skill', 'for-tester', 'check-interface', 'api-contract', 'keep-api', '"id":1,"project":1']) {
    assert.ok(prompt.includes(word), word)
  }
  assert.doesNotMatch(prompt, /updated-code|app\.ts|unrelated-result|private-plan|for-lead|old-discussion/)
  receive(job, '{"result":"tested","edits":[{"id":1,"content":"tests"}]}')
  assert.match(agentPrompt(job, 0), /updated-code/)
  receive(job, '{"review":"fix","pass":false,"steps":[{"task":"repair","role":1,"fileIds":[0],"dependsOn":[3]}]}')
  assert.match(agentPrompt(job, 1), /tested/)
  assert.doesNotMatch(agentPrompt(job, 1), /dir\/new.ts/)
})

test('invalid or missing allocations fail closed and approval cannot inject new permissions', t => {
  const job = fixture(t)
  const step = { role: 1, task: 'check', fileIds: [] }
  for (const fields of [{ fileIds: undefined }, { fileIds: null }, { fileIds: [3] }, { fileIds: ['0'] },
    { dependsOn: [1] }, { dependsOn: [0] }, { dependsOn: [2] }]) {
    assert.throws(() => receive(job, JSON.stringify({ plan: 'bad', steps: [{ ...step, ...fields }] })))
  }
  receive(job, JSON.stringify({ plan: 'ok', steps: [step] }))
  job.space.roles.push({ name: 'replacement' })
  job.steps = updateAssignments(job, [{ ...step, role: 2, fileIds: [0], result: 'fake' }])
  assert.equal(currentRole(job), 2)
  assert.deepEqual(job.steps[0].fileIds, [])
  assert.throws(() => receive(job, result), /越权/)
})

test('context requests survive pause and resume, stay authorized and stop after two rounds', t => {
  let job = fixture(t, 'manual')
  receive(job, '{"plan":"ok","steps":[{"task":"change","role":1,"fileIds":[1]}]}')
  const ask = '{"contextRequest":"need implementation"}'
  assert.throws(() => receive(job, '{"contextRequest":"more","result":"done"}'))
  receive(job, ask)
  job = JSON.parse(JSON.stringify(job))
  job.steps = updateAssignments(job, [{ task: 'change', role: 1 }])
  assert.equal(currentRole(job), 0)
  assert.match(agentPrompt(job, 0), /need implementation/)
  assert.throws(() => receive(job, '{"fileIds":[8]}'), /未授权/)
  assert.deepEqual(job.steps[0].fileIds, [1])
  receive(job, '{"fileIds":[0],"brief":"match existing"}')
  assert.equal(currentRole(job), 1)
  assert.match(agentPrompt(job, 1), /match existing/)
  assert.deepEqual(job.steps[0].fileIds, [1, 0])
  receive(job, ask)
  assert.throws(() => receive(job, '{"denied":"outside scope"}'), /outside scope/)
  assert.equal(currentRole(job), 1)
  assert.throws(() => receive(job, ask), /两次/)
  receive(job, result)
  assert.equal(job.phase, 'checkpoint')
})

test('persisted legacy steps keep access to the original authorized snapshot', t => {
  const job = fixture(t)
  job.stage = 'executing'
  job.steps = [{ task: 'legacy', role: 1 }]
  assert.match(agentPrompt(job, 1), /before/)
  receive(job, result)
  assert.equal(job.stage, 'reviewing')
})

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
    receive(job, JSON.stringify({ review: 'fix', pass: false, steps: [{ role: 1, task: 'fix', fileIds: [0, 1] }] }))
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

test('CLI templates, input protocols and variable aliases', () => {
  for (const template of templates) assert.equal(validateEngine(template).command, template.id)
  const cli = { ...blankEngine(), name: 'Local', command: 'node', args: ['--input', '{prompt}'] }
  assert.throws(() => validateEngine(cli))
  assert.equal(validateEngine({ ...cli, input: 'argument' }).input, 'argument')
  const prompt = 'a & b " {cwd} $&'
  assert.deepEqual(expandArgs([...cli.args, '{cwd}', '{output}'], prompt, 'project', 'result'),
    ['--input', prompt, 'project', 'result'])
  const env = { TEAM_KEY: 'value' }
  assert.equal(agentEnvironment(['AGENT_KEY<-TEAM_KEY'], env).AGENT_KEY, 'value')
  assert.throws(() => agentEnvironment(['MISSING'], env))
  assert.throws(() => validateEngine({ ...templates[0], env: ['KEY=value'] }))
})

test('HTTP body preserves task text and nested JSON output', () => {
  const engine = { ...blankEngine(), name: 'Remote', kind: 'http', profile: 'shared' }
  assert.throws(() => validateEngine({ ...engine, body: '{"token":"secret","task":"{prompt}"}' }))
  const prompt = '"\\\n{prompt} $& 中文'
  assert.deepEqual(httpBody(validateEngine(engine).body, prompt), { prompt })
  assert.equal(extract('{"rows":[{"result":{"pass":true}}]}', 'rows.0.result'), '{"pass":true}')
  assert.equal(extract('{"type":"ping"}', 'part.text', true), '')
  assert.throws(() => extract('{}', 'result'))
})

test('direct mode reads only selected project rules, accepts a text report and rejects staged writes', t => {
  const job = fixture(t)
  job.space.projects.unshift('unused')
  job.directProject = 1
  job.sources = snapshot(job)
  assert.deepEqual(job.sources.map(s => s.path), ['AGENTS.md'])
  receive(job, JSON.stringify({ plan: 'direct', steps: [{ role: 1, task: 'change' }] }))
  assert.match(agentPrompt(job, 1), /直接使用本地工具/)
  assert.throws(() => receive(job, result))
  receive(job, 'Direct work complete')
  assert.equal(job.steps[0].result, 'Direct work complete')
  assert.equal(job.stage, 'reviewing')
})

test('stream counters replace partial values and include cache input only once', () => {
  const call = {}
  recordUsage(call, { message: { usage: { input_tokens: 10, cache_read_input_tokens: 4, output_tokens: 1 } } })
  recordUsage(call, { usage: { output_tokens: 5 } })
  recordUsage(call, { usage: { output_tokens: 5 } })
  assert.deepEqual(call, { input: 14, output: 5, total: 19 })
  const openai = {}
  recordUsage(openai, '{"usage":{"prompt_tokens":10,"completion_tokens":4,"total_tokens":14}}')
  assert.deepEqual(openai, { input: 10, output: 4, total: 14 })
  const unknown = {}
  for (const data of ['plain text', null, { usage: { total_tokens: -1 } }]) recordUsage(unknown, data)
  assert.deepEqual(unknown, {})
})

test('CLI turns add, cached Codex tokens are already included and Gemini totals include reasoning', () => {
  const call = {}
  for (let i = 0; i < 2; i++) recordUsage(call, { type: 'turn.completed',
    usage: { input_tokens: 12, cached_input_tokens: 8, output_tokens: 2 } })
  assert.deepEqual(call, { input: 24, output: 4, total: 28 })
  const gemini = {}
  recordUsage(gemini, { stats: { models: { a: { tokens: { prompt: 8, total: 13 } },
    b: { tokens: { prompt: 7, total: 9 } } } } })
  assert.deepEqual(gemini, { input: 15, output: 7, total: 22 })
  const step = {}
  recordUsage(step, { type: 'step_finish', part: { tokens: { input: 4, output: 2, reasoning: 1, cache: { read: 3 } } } })
  assert.deepEqual(step, { input: 7, output: 3, total: 10 })
})

test('usage separates roles, engines and spaces, preserving unknown counts and local dates', () => {
  const item = { role: 0, spaceId: 'a', engine: 'one', name: 'lead' }
  const rows = byAgent([item, { ...item, total: 7 }, { ...item, engine: 'two' },
    { ...item, role: 1 }, { ...item, spaceId: 'b' }])
  assert.equal(rows.length, 4)
  assert.equal(rows[0].count, 2)
  assert.equal(rows[0].total.text, '≥ 7')
  assert.equal(sum([item]).text, '未知')
  assert.equal(since(7, new Date(2026, 0, 2, 8)), new Date(2025, 11, 27).getTime())
})

test('Git snapshots support empty, dirty, detached and non-repository projects', async t => {
  const { space: { projects } } = fixture(t)
  const git = (...args) => execFileSync('git', ['-C', projects[0], ...args], { windowsHide: true })
  assert.equal((await workspaceGit(projects))[0].error, '非 Git 仓库')
  git('init', '-q', '-b', 'feature/test')
  const [before] = await workspaceGit(projects)
  assert.equal(before.branch, 'feature/test')
  assert.equal(before.added, 2)
  assert.equal(before.commit, undefined)
  git('add', '.')
  git('-c', 'user.name=Test', '-c', 'user.email=test@example.org', 'commit', '-q', '--no-gpg-sign', '-m', 'setup')
  git('checkout', '-q', '--detach')
  writeFileSync(join(projects[0], 'app.ts'), 'changed')
  const [after] = await workspaceGit(projects)
  assert.match(after.branch, /分离 HEAD/)
  assert.match(after.commit, /setup/)
  assert.equal(after.changed, 1)
  assert.equal(after.added, 0)
  assert.equal(before.branch, 'feature/test')
})

test('task center Git actions use explicit branches, selected paths and fast-forward only', async t => {
  const { space: { projects: [root] } } = fixture(t)
  const git = (cwd, ...args) => execFileSync('git', ['-C', cwd, ...args], { windowsHide: true, encoding: 'utf8', stdio: ['ignore','pipe','pipe'] }).trim()
  const remote = join(root, 'remote.git')
  const path = join(root, 'work')
  git(root, 'init', '--bare', '-q', '-b', 'main', remote)
  git(root, 'clone', '-q', remote, path)
  function identity(dir) {
    git(dir, 'config', 'user.name', 'Test')
    git(dir, 'config', 'user.email', 'test@example.org')
    git(dir, 'config', 'commit.gpgsign', 'false')
  }
  identity(path)
  const run = async (action, options = {}) => {
    const { info } = await operateGit(path, { action: 'inspect' })
    return operateGit(path, { action, expected: info, ...options })
  }
  const file = 'new file.txt'
  writeFileSync(join(path, file), 'selected')
  const preview = await run('diff', { files: [file] })
  assert.match(preview.diff, /selected/)
  await run('commit', { files: [file], message: 'first' })
  await run('push')
  assert.equal(git(remote, 'show', 'main:' + file), 'selected')
  writeFileSync(join(path, 'other.txt'), 'other')
  git(path, 'add', 'other.txt')
  writeFileSync(join(path, file), 'modified')
  await assert.rejects(run('pull'), /未提交/)
  await run('create', { name: 'carry' })
  assert.equal(git(path, 'branch', '--show-current'), 'carry')
  await run('switch', { name: 'main' })
  assert.equal(readFileSync(join(path, file), 'utf8'), 'modified')
  assert.equal(git(path, 'diff', '--cached', '--name-only'), 'other.txt')
  await assert.rejects(run('commit', { files: ['../app.ts'], message: 'no' }), /文件状态/)
  await run('commit', { files: [file], message: 'second' })
  assert.equal(git(path, 'diff', '--cached', '--name-only'), 'other.txt')
  await run('commit', { files: ['other.txt'], message: 'other' })
  writeFileSync(join(path, file), 'keep local')
  await assert.rejects(run('switch', { name: 'carry' }), /overwritten/)
  assert.equal(git(path, 'branch', '--show-current'), 'main')
  assert.equal(readFileSync(join(path, file), 'utf8'), 'keep local')
  writeFileSync(join(path, file), 'modified')
  await run('push')
  const { info: old } = await run('create', { name: 'agent/test' })
  await run('push')
  assert.equal(git(path, 'rev-parse', '--abbrev-ref', '@{u}'), 'origin/agent/test')
  await run('switch', { name: 'main' })
  await assert.rejects(run('push', { expected: old }), /已变化/)
  const peer = join(root, 'peer')
  git(root, 'clone', '-q', remote, peer)
  identity(peer)
  git(peer, 'commit', '--allow-empty', '-qm', 'remote')
  git(peer, 'push', 'origin', 'main', 'main:topic')
  await run('fetch')
  await run('track', { name: 'origin/topic' })
  assert.equal(git(path, 'branch', '--show-current'), 'topic')
  await run('switch', { name: 'main' })
  await run('pull')
  assert.equal(git(path, 'rev-parse', 'HEAD'), git(peer, 'rev-parse', 'HEAD'))
  git(peer, 'commit', '--allow-empty', '-qm', 'remote diverged')
  git(peer, 'push')
  git(path, 'commit', '--allow-empty', '-qm', 'local diverged')
  const head = git(path, 'rev-parse', 'HEAD')
  await assert.rejects(run('pull'))
  await assert.rejects(run('push'))
  assert.equal(git(path, 'rev-parse', 'HEAD'), head)
  assert.equal(git(remote, 'rev-parse', 'main'), git(peer, 'rev-parse', 'HEAD'))
})

function multiTeam(t, mode = 'review') {
  const job = fixture(t, mode)
  const teams = ['backend', 'frontend'].map(id => ({
    id, name: id, roles: [{ name: 'lead', engine: id + '-lead' }, { name: 'dev', engine: id }]
  }))
  const orders = teams.map(t => ({ id: t.id, task: 'manual-' + t.id }))
  const { roles, groups } = composeTeams(teams, { commander: 'chief', orders, mode })
  teams[0].roles[1].engine = 'edited'
  job.space.roles = roles
  job.groups = groups
  return job
}
const teamPlan = (dependsOn = []) => JSON.stringify({ plan: 'build', steps: [
  { role: 1, task: 'api', fileIds: [0] }, { role: 3, task: 'ui', fileIds: [1], dependsOn }
] })
const split = (role, fileIds) => JSON.stringify({ steps: [{ role, task: 'implement', fileIds }] })

test('global teams retain snapshots, restrict delegation and report to the commander', t => {
  const j = multiTeam(t)
  assert.deepEqual(j.space.roles.map(r => r.engine), ['chief', 'backend-lead', 'backend', 'frontend-lead', 'frontend'])
  assert.throws(() => receive(j, plan), /遗漏/)
  receive(j, teamPlan([1]))
  assert.equal(currentRole(j), 1)
  assert.doesNotMatch(agentPrompt(j, 1), /dir\/new.ts/)
  assert.throws(() => receive(j, split(4)), /本队/)
  assert.throws(() => receive(j, split(2, [1])), /范围/)
  receive(j, split(2))
  assert.equal(currentRole(j), 3)
  receive(j, split(4))
  assert.equal(j.phase, 'approval')
  assert.deepEqual(j.steps.map(s => s.role), [2, 1, 4, 3])
  assert.throws(() => updateAssignments(j, j.steps.map(s => ({ ...s, role: 4 }))), /本队/)
  receive(j, '{"result":"api-ready"}')
  assert.match(agentPrompt(j, 1), /api-ready/)
  assert.throws(() => receive(j, '{"result":"x","edits":[{"id":0,"content":"write"}]}'), /越权/)
  receive(j, '{"result":"contract-v1"}')
  assert.match(agentPrompt(j, 4), /contract-v1/)
  receive(j, '{"result":"ui-ready"}')
  receive(j, '{"result":"reported"}')
  assert.equal(currentRole(j), 0)
  receive(j, '{"review":"fix","pass":false,"steps":[{"role":3,"task":"repair","fileIds":[1],"dependsOn":[4]}]}')
  assert.equal(currentRole(j), 3)
  receive(j, split(4))
  assert.deepEqual(j.steps[4].dependsOn, [4])
  assert.equal(j.phase, 'approval')
})

test('manual orders override proposed tasks and serialize team work', t => {
  const j = multiTeam(t, 'manual')
  receive(j, teamPlan())
  assert.match(agentPrompt(j, 1), /manual-backend/)
  receive(j, split(2))
  receive(j, split(4))
  assert.deepEqual(j.steps[2].dependsOn, [2])
  assert.equal(parallelCount(j), 1)
})

test('parallel turns use their own file allocation and prefer explicit models', t => {
  const j = multiTeam(t, 'auto')
  receive(j, teamPlan())
  assert.equal(prepareTurn(j, 1, 'codex', 'Codex', false).scope, '[0]')
  receive(j, split(2))
  receive(j, split(4))
  j.models = { codex: 'automatic' }
  j.space.roles[4].choice = { model: 'explicit' }
  const first = prepareTurn(j, 2, 'codex', 'Codex', false, 0)
  const second = prepareTurn(j, 4, 'codex', 'Codex', false, 1)
  assert.equal(first.model, 'automatic')
  assert.equal(second.model, 'explicit')
  assert.equal(second.scope, '[1]')
  assert.doesNotMatch(first.prompt, /dir\/new.ts/)
  assert.match(second.prompt, /dir\/new.ts/)
})

test('private chat isolates commander history and resumes its own thread', t => {
  const j = multiTeam(t)
  const lead = prepareTurn(j, 0, 'codex', 'Codex', false)
  j.turns = [{ ...lead, thread: 'planning' }]
  j.chat = { role: 0, text: 'question' }
  const chat = prepareTurn(j, 0, 'codex', 'Codex', false)
  assert.equal(chat.thread, undefined)
  j.turns.push({ ...chat, thread: 'private' })
  assert.equal(prepareTurn(j, 0, 'codex', 'Codex', false).thread, 'private')
  delete j.chat
  assert.equal(prepareTurn(j, 0, 'codex', 'Codex', false).thread, 'planning')
})

test('parallel work respects file overlap, direct mode and partial completion', t => {
  const j = multiTeam(t, 'auto')
  receive(j, teamPlan())
  receive(j, split(2))
  receive(j, split(4))
  assert.equal(parallelCount(j), 2)
  assert.equal(parallelCount({ ...j, directProject: 0 }), 1)
  j.steps[1].fileIds.push(0)
  assert.equal(parallelCount(j), 1)
  j.steps[1].fileIds.pop()
  receive(j, '{"result":"ui"}', 1)
  assert.equal(parallelCount(j), 1)
  receive(j, '{"result":"api"}', 0)
  assert.equal(parallelCount(j), 2)
  receive(j, '{"result":"api-report"}', 2)
  receive(j, '{"result":"ui-report"}', 3)
  receive(j, review)
  assert.equal(j.phase, 'done')
})

test('worker-only teams compose without a lead, mix with led teams, and support manual/review flows', t => {
  const job = fixture(t, 'review')
  const teams = [
    { id: 'led', name: '后端', hasLead: true, roles: [{ name: '负责人', engine: 'be-lead' }, { name: '开发', engine: 'be-dev' }] },
    { id: 'solo', name: '前端', hasLead: false, roles: [{ name: '前端开发', engine: 'fe-dev' }, { name: '样式', engine: 'fe-css' }] }
  ]
  const { roles, groups } = composeTeams(teams, {
    commander: 'chief', orders: [{ id: 'led' }, { id: 'solo' }], mode: 'review'
  })
  assert.deepEqual(roles.map(r => r.engine), ['chief', 'be-lead', 'be-dev', 'fe-dev', 'fe-css'])
  assert.equal(groups[0].lead, 1)
  assert.deepEqual(groups[0].workers, [2])
  assert.equal(groups[1].lead, undefined)
  assert.deepEqual(groups[1].workers, [3, 4])
  assert.equal(roles[3].readOnly, false)
  job.space.roles = roles
  job.groups = groups
  assert.match(agentPrompt(job, 0), /无指挥的纯执行团队/)

  // Dispatch led team (1) and worker-only team (3 & 4)
  receive(job, JSON.stringify({ plan: 'mix', steps: [
    { role: 1, task: 'api', fileIds: [0] },
    { role: 3, task: 'ui', fileIds: [1], dependsOn: [1] }
  ] }))
  // Only led team needs delegation
  assert.equal(currentRole(job), 1)
  receive(job, split(2))
  assert.equal(job.phase, 'approval')
  assert.deepEqual(job.steps.map(s => s.role), [2, 1, 3])
  assert.deepEqual(job.steps[2].dependsOn, [2])

  // Pure worker-only team skips delegation entirely
  const soloJob = fixture(t, 'manual')
  const soloTeams = [{ id: 'solo', name: '快速组', hasLead: false, roles: [{ name: '开发', engine: 'dev' }] }]
  const composed = composeTeams(soloTeams, { commander: 'chief', orders: [{ id: 'solo', task: 'fix bug' }], mode: 'manual' })
  soloJob.space.roles = composed.roles
  soloJob.groups = composed.groups
  receive(soloJob, JSON.stringify({ plan: 'direct', steps: [{ role: 1, task: 'ignored', fileIds: [0] }] }))
  assert.equal(soloJob.phase, 'approval')
  assert.equal(soloJob.dispatch, undefined)
  assert.deepEqual(soloJob.steps.map(s => ({ role: s.role, task: s.task })), [{ role: 1, task: 'fix bug' }])
  receive(soloJob, '{"result":"done"}')
  assert.equal(soloJob.stage, 'reviewing')
  receive(soloJob, '{"review":"retry","pass":false,"steps":[{"role":1,"task":"polish","fileIds":[0],"dependsOn":[1]}]}')
  assert.equal(soloJob.phase, 'approval')
  assert.equal(soloJob.steps.length, 2)
  assert.equal(soloJob.steps[1].task, 'polish')
})

test('isTestFile matches common test file patterns and excludes production files', () => {
  for (const file of [
    'src/app.test.ts',
    'src/app.spec.tsx',
    'src/__tests__/util.js',
    'tests/unit/login.py',
    'e2e/checkout.cy.ts',
    'pkg/service_test.go',
    'src/test_helper.py',
    'src/main/java/FooTest.java',
    'src\\components\\Button.test.vue'
  ]) assert.equal(isTestFile(file), true, file)

  for (const file of [
    'src/index.ts',
    'src/components/ContestCard.vue',
    'src/utils/latest.ts',
    'src/main/services/agentGit.ts',
    'docs/testing-guide.md'
  ]) assert.equal(isTestFile(file), false, file)
})

test('hasWritableSource rejects empty or AGENTS.md-only snapshots', () => {
  assert.equal(hasWritableSource([]), false)
  assert.equal(hasWritableSource([{ project: 0, path: 'AGENTS.md', original: '', content: '' }]), false)
  assert.equal(hasWritableSource([{ project: 0, path: 'sub/agents.md', original: '', content: '' }]), false)
  assert.equal(hasWritableSource([
    { project: 0, path: 'AGENTS.md', original: '', content: '' },
    { project: 0, path: 'src/index.ts', original: '', content: '' }
  ]), true)
})

test('exclusiveProjectPath, hasExclusiveConflict and nextQueuedJob schedule FIFO without blocking non-exclusive jobs', () => {
  const space = { id: 's', name: 's', projects: ['P:/repo-a', 'P:/repo-b'], rules: '', memory: '', roles: [] }
  const makeJob = (id, phase, extra = {}) => ({ id, phase, space, ...extra })

  const activeA = makeJob('a1', 'executing', { gitTask: { project: 0 } })
  const chatJob = makeJob('chat', 'chatting', { chatRole: 1 })
  const snapshotJob = makeJob('snap', 'planning')
  const directB = makeJob('b1', 'executing', { directProject: 1 })
  const queuedA1 = makeJob('qa1', 'queued', { directProject: 0 })
  const queuedA2 = makeJob('qa2', 'queued', { gitTask: { project: 0 } })
  const queuedB = makeJob('qb', 'queued', { gitTask: { project: 1 } })
  const queuedNonExcl = makeJob('qne', 'queued')

  assert.equal(exclusiveProjectPath(chatJob), undefined)
  assert.equal(exclusiveProjectPath(snapshotJob), undefined)
  assert.equal(exclusiveProjectPath(activeA), 'P:/repo-a')
  assert.equal(exclusiveProjectPath(directB), 'P:/repo-b')

  // Newest jobs are at index 0 (unshift order), so FIFO runs from the end
  const jobs = [queuedNonExcl, queuedA2, queuedA1, activeA, chatJob, snapshotJob]
  assert.equal(hasExclusiveConflict(jobs, 'P:/repo-a'), true)
  assert.equal(hasExclusiveConflict(jobs, 'P:/repo-a', activeA), false)
  assert.equal(hasExclusiveConflict(jobs, 'P:/repo-b'), false)
  assert.equal(hasExclusiveConflict([chatJob, snapshotJob], 'P:/repo-a'), false)

  // Non-exclusive queued job can start even while repo-a is occupied
  assert.equal(nextQueuedJob([queuedA1, queuedNonExcl, activeA], new Set()), queuedNonExcl)

  // While repo-a is occupied, queued exclusive jobs for repo-a wait
  assert.equal(nextQueuedJob([queuedA2, queuedA1, activeA], new Set()), undefined)

  // Different project is not blocked
  assert.equal(nextQueuedJob([queuedB, queuedA1, activeA], new Set()), queuedB)

  // busyPaths also holds back queued jobs for that project
  assert.equal(nextQueuedJob([queuedA2, queuedA1], new Set(['P:/repo-a'])), undefined)

  // Once active job finishes or is cancelled, oldest queued job (qa1) runs first (FIFO)
  activeA.phase = 'done'
  assert.equal(nextQueuedJob([queuedA2, queuedA1, activeA], new Set()), queuedA1)
  queuedA1.phase = 'cancelled'
  assert.equal(nextQueuedJob([queuedA2, queuedA1, activeA], new Set()), queuedA2)
})

test('private chat gives commander full summary, team lead own team, and worker own deliverables', t => {
  const j = multiTeam(t, 'auto')
  j.plan = 'overall-plan-text'
  j.review = 'overall-review-text'
  j.gitTask = { project: 0, branch: 'agent/abc12345', baseBranch: 'develop', message: 'fix: task' }
  j.logs = ['10:00:00  已自动提交 1 个文件，未推送']
  j.sources[0].content = 'updated-content'
  j.steps = [
    { role: 2, task: 'be-work', result: 'backend-deliverable' },
    { role: 4, task: 'fe-work', result: 'frontend-deliverable' }
  ]
  j.chat = { role: 0, text: '改在了哪个分支和文件？' }

  const commanderTurn = prepareTurn(j, 0, 'agy', 'Antigravity', false)
  for (const token of ['overall-plan-text', 'overall-review-text', 'backend-deliverable', 'frontend-deliverable', 'app.ts', 'agent/abc12345', '已自动提交 1 个文件']) {
    assert.ok(commanderTurn.prompt.includes(token), `commander missing ${token}`)
  }

  const beLeadTurn = prepareTurn(j, 1, 'agy', 'Antigravity', false)
  assert.ok(beLeadTurn.prompt.includes('backend-deliverable'))
  assert.ok(beLeadTurn.prompt.includes('agent/abc12345'))
  assert.ok(!beLeadTurn.prompt.includes('frontend-deliverable'))

  const beWorkerTurn = prepareTurn(j, 2, 'agy', 'Antigravity', false)
  assert.ok(beWorkerTurn.prompt.includes('backend-deliverable'))
  assert.ok(beWorkerTurn.prompt.includes('agent/abc12345'))
  assert.ok(!beWorkerTurn.prompt.includes('frontend-deliverable'))
})

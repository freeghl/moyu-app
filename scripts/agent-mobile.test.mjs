import { test } from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { WebSocket } from 'ws'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { createRequire, registerHooks } from 'node:module'

// Run after pnpm build. Never open a LAN port, call a model or touch the user's database.
test('pair, resume, preserve legacy queues, run mobile sessions concurrently and revoke', { timeout: 15000 }, async t => {
  const dir = mkdtempSync(join(tmpdir(), 'moyu-mobile-'))
  const calls = []
  globalThis.require = createRequire(import.meta.url)
  globalThis.testAgent = {
    getPath: () => dir,
    once: (_,cb) => t.after(cb),
    run: (_engine, _prompt, _signal, output) => new Promise(done => calls.push({ done, output, signal: _signal }))
  }
  const mocks = {
    electron: 'export const app = globalThis.testAgent, net = {}, shell = {}, powerSaveBlocker = { start: () => 1, stop() {}, isStarted: () => true }',
    './ideaStore': 'export const ideaStore = { subscribe: () => () => {}, list: async () => [] }, normalizeIdeaColor = String, normalizeIdeaStatus = String',
    './aiClientService': 'export const aiClientService = {}',
    './aiConfigStore': 'export const aiConfigStore = {}',
    './agentSubscription': 'export const getCachedSubscriptions = () => [], refreshAllSubscriptions = async () => {}, subscribeSubscriptionChanges = () => () => {}',
    './agentRunner': 'export const availableAgents = () => [], engineById = id => ({ id, name: id, kind: "cli" }), runAgent = globalThis.testAgent.run',
    './agentProgram': 'export const discoverDesktopCodex = () => {}, discoverDesktopWorkBuddy = () => {}'
  }
  const hooks = registerHooks({
    resolve(s,c,next) {
      if (Object.hasOwn(mocks, s)) return { shortCircuit: true, url: 'data:text/javascript,' + encodeURIComponent(mocks[s]) }
      return next(s.startsWith('.') && !s.endsWith('.ts') && c.parentURL?.endsWith('.ts') ? s + '.ts' : s, c)
    }
  })
  const { openWorkbench } = await import('../src/main/services/agentService.ts')
  const { MobileServer } = await import('../src/main/services/mobileServer.ts')
  const server = new MobileServer(() => [{ id: '127.0.0.2', name: 'test' }], resolve('out/main'))
  hooks.deregister()
  const wb = await openWorkbench(() => server.changed(), chunk => server.output(chunk))
  t.after(() => {
    server.stop()
    rmSync(dir, { recursive: true, force: true })
    delete globalThis.testAgent
    delete globalThis.require
  })
  for (const id of ['a','private']) wb.save({ id, name: id, projects: [dir], roles: [], rules: '', memory: '' })
  wb.team('save', { id: 't', name: 'Team', hasLead: false, roles: [{ name: 'Agent', engine: 'mock', prompt: 'hidden-prompt' }] })
  const control = command => server.control(wb, command)
  const { url, pair } = await control({ action: 'start', host: '127.0.0.2', spaces: ['a'], engines: [] })
  assert.equal((await fetch(url + '/mobile.js')).status, 200)
  assert.equal((await fetch(url + '/index.js')).status, 404)
  async function connect() {
    const ws = new WebSocket(url.replace('http','ws') + '/ws', { origin: url })
    await once(ws, 'open')
    ws.write = data => ws.send(JSON.stringify(data))
    ws.receive = test => new Promise(resolve => {
      function handle(raw) {
        const data = JSON.parse(raw)
        if (test(data)) { ws.off('message',handle); resolve(data) }
      }
      ws.on('message',handle)
    })
    return ws
  }
  let client = await connect()
  client.write({ type: 'pair', key: pair })
  const initial = await client.receive(m => m.type === 'state')
  const id = initial.deviceId
  const replay = await connect()
  replay.write({ type: 'pair', key: pair })
  assert.equal((await once(replay,'close'))[0], 4001)
  assert.doesNotMatch(JSON.stringify(initial), /private|hidden-prompt/)
  const request = { type: 'send', space: 'a', team: 't', role: 0, text: 'one' }
  client.write({ ...request, space: 'private' })
  await client.receive(m => m.type === 'error')
  client.write(request)
  const { id: job } = await client.receive(m => m.type === 'sent')
  client.write({ type: 'watch', job })
  await client.receive(m => m.detail?.id === job)
  calls[0].output('stream')
  assert.equal((await client.receive(m => m.type === 'output')).output, 'stream')
  client.write({ ...request, job, text: 'two' })
  await client.receive(m => m.type === 'sent')
  const item = wb.state.jobs[0]
  await wb.decide({ id: job, version: item.version, action: 'chat', role: 0, note: 'three' })
  assert.deepEqual(item.pendingChats.map(m => m.text), ['two','three'])
  client.close()
  await once(client,'close')
  client = await connect()
  client.write({ type: 'auth', key: initial.token })
  await client.receive(m => m.type === 'state')
  client.write({ type: 'watch', job })
  await client.receive(m => m.detail?.pendingChats.length === 2)
  for (const [i,question] of ['one','two','three'].entries()) {
    assert.equal(item.turns.at(-1).question, question)
    calls[i].done('answer' + i)
    await client.receive(m => m.detail?.turns[i]?.answer === 'answer' + i)
  }
  assert.equal(item.phase, 'chatReady')
  client.write({ ...request, task: true, text: 'task' })
  await client.receive(m => m.type === 'sent')
  assert.equal(wb.state.jobs[0].write, false)
  assert.equal(wb.state.jobs[0].goal, 'task')
  const parallel = { ...request, directProject: 0, parallelSession: true }
  const upload = await fetch(url + '/api/upload', {
    method: 'POST', headers: { Authorization: 'Bearer ' + initial.token, 'Content-Type': 'image/png', 'X-File-Name': 'test.png' },
    body: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9Z9LkAAAAASUVORK5CYII=', 'base64')
  })
  assert.equal(upload.status, 200)
  const { file } = await upload.json()
  client.write({ ...parallel, attachments: [file] })
  const a = (await client.receive(m => m.type === 'sent')).id
  assert.equal(wb.state.jobs.find(item => item.id === a).chat.images[0].mime, 'image/png')
  const first = calls.at(-1)
  client.write({ ...parallel, task: true, mode: 'auto' })
  const b = (await client.receive(m => m.type === 'sent')).id
  const second = calls.at(-1)
  assert.notEqual(first, second)
  client.write({ type: 'watch', job: a })
  await client.receive(m => m.detail?.id === a)
  first.output('partial')
  await client.receive(m => m.type === 'output' && m.output === 'partial')
  client.write({ ...parallel, job: a })
  await client.receive(m => m.type === 'error')
  client.write({ type: 'decide', action: 'pause', job: a, version: 0 })
  await client.receive(m => m.type === 'decided')
  assert.equal(first.signal.aborted, true)
  assert.equal(second.signal.aborted, false)
  assert.equal(wb.state.jobs.find(item => item.id === a).turns.at(-1).answer, 'partial')
  second.output('still running')
  client.write({ type: 'watch', job: b })
  await client.receive(m => m.detail?.id === b && m.detail.output.includes('still running'))
  first.done('late')
  second.done('finished')
  await control({ action: 'revoke', id })
  assert.equal((await once(client,'close'))[0], 4003)
  const revoked = await connect()
  revoked.write({ type: 'auth', key: initial.token })
  assert.equal((await once(revoked,'close'))[0], 4003)

  await control({ action: 'stop' })
  const all = await control({ action: 'start', host: '127.0.0.2', spaces: [], engines: [] })
  client = await connect()
  client.write({ type: 'pair', key: all.pair })
  const shared = await client.receive(m => m.type === 'state')
  assert.deepEqual(shared.state.spaces.map(s => s.id).sort(), ['a', 'private'])
  assert.ok(shared.state.jobs.some(j => j.id === job))
  wb.save({ id: 'later', name: 'Later', projects: [dir], roles: [], rules: '', memory: '' })
  await client.receive(m => m.state?.spaces.some(s => s.id === 'later'))
  client.write({ ...request, space: 'later' })
  const sent = await client.receive(m => m.type === 'sent')
  client.write({ type: 'watch', job: sent.id })
  await client.receive(m => m.detail?.id === sent.id)
  calls.at(-1).output('new space')
  assert.equal((await client.receive(m => m.type === 'output')).output, 'new space')
  calls.at(-1).done('ok')
  await client.receive(m => m.detail?.turns[0]?.answer === 'ok')
})

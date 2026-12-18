import { randomUUID } from 'node:crypto'
import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { app } from 'electron'
import initSqlJs from 'sql.js'
import type { AgentCall, AgentEngine, AgentState, Decision, Job, Mission, Workspace } from '../../shared/agent'
import { agentPrompt, currentRole, receive, updateAssignments } from './agentWorkflow'
import { applySources, snapshot } from './agentFiles'
import { availableAgents, engineById, runAgent } from './agentRunner'
import { recordUsage } from './agentUsage'
import { workspaceGit } from './agentGit'
import { validateEngine } from './agentProtocol'

export async function openWorkbench(notify: (state: AgentState) => void,
  output: (chunk: { id: string; output: string }) => void = () => {}) {
  const path = join(app.getPath('userData'), 'agent-workbench.sqlite')
  const SQL = await initSqlJs({ locateFile: file => join(dirname(require.resolve('sql.js')), file) })
  const db = new SQL.Database(existsSync(path) ? readFileSync(path) : undefined)
  db.run('CREATE TABLE IF NOT EXISTS workspace_state (id INTEGER PRIMARY KEY, payload TEXT NOT NULL)')
  const saved = db.exec('SELECT payload FROM workspace_state WHERE id=1')[0]?.values[0][0]
  const state: AgentState = saved ? JSON.parse(String(saved)) : { spaces: [], jobs: [] }
  const calls = state.calls ??= []
  state.engines ??= []
  state.available = availableAgents(state.engines)
  const active = new Map<string, AbortController>()
  const running = (job: Job) => ['planning', 'executing', 'reviewing'].includes(job.phase)
  for (const job of state.jobs) {
    if (running(job)) {
      job.phase = 'paused'
      job.version++
    }
  }

  function persist() {
    db.run('INSERT OR REPLACE INTO workspace_state VALUES (1, ?)', [JSON.stringify(state)])
    writeFileSync(path + '.tmp', db.export(), { mode: 0o600 })
    renameSync(path + '.tmp', path)
    notify(state)
  }

  function configure(action: string, config?: AgentEngine) {
    if (action === 'save' && config) {
      const engine = validateEngine(config)
      if (!state.engines.some(e => e.id === engine.id)) engine.id = 'custom:' + randomUUID()
      state.engines = [engine, ...state.engines.filter(e => e.id !== engine.id)]
    } else if (action === 'remove' && config) {
      if (state.spaces.some(s => s.roles.some(r => r.engine === config.id))) throw Error('请先从团队移除此配置')
      state.engines = state.engines.filter(e => e.id !== config.id)
    } else if (action !== 'scan') throw Error('未知配置操作')
    state.available = availableAgents(state.engines)
    persist()
    return action === 'scan' ? '已检测到 ' + state.available.length + ' 个 CLI 配置' : '已更新运行配置'
  }

  function save(space: Workspace) {
    if (!space.id || !space.name.trim() || !space.projects.length || space.roles.length < 2 ||
      space.roles.some(r => !r.name.trim() || !r.engine)) throw Error('请填写工作空间、项目与角色')
    state.spaces = [space, ...state.spaces.filter(s => s.id !== space.id)]
    persist()
  }

  function log(job: Job, text: string) {
    job.version++
    job.logs.push(new Date().toLocaleTimeString() + '  ' + text)
  }

  function finish(job: Job) {
    job.phase = 'acceptance'
    applySources(job.space.projects, job.sources)
    job.phase = 'done'
    log(job, '验收完成')
  }

  async function drive(job: Job) {
    const control = new AbortController()
    active.set(job.id, control)
    try {
      while (running(job)) {
        const next = job.steps.find(s => !s.result)
        const role = currentRole(job)
        const member = job.space.roles[role]
        const config = engineById(member.engine, job.engines ?? [])
        const direct = job.directProject != null && role !== 0 && !member.readOnly
        if (direct && config.kind !== 'cli') throw Error('项目直连的执行角色需要使用 CLI')
        const prompt = agentPrompt(job, role)
        const call: AgentCall = { at: Date.now(), jobId: job.id, spaceId: job.space.id, role, name: member.name,
          engine: config.id, engineName: config.name }
        calls.push(call)
        job.output = ''
        log(job, member.name + ' [' + config.name + '] ' +
          (job.stage === 'planning' ? '设计方案' : job.stage === 'reviewing' ? '复核' :
            next!.contextRequest ? '分配补充上下文' : next!.task))
        persist()
        const timer = setTimeout(() => control.abort(), 300000)
        try {
          let last = 0
          const raw = await runAgent(config, prompt, control.signal, chunk => {
            if (active.get(job.id) !== control) return
            job.output = (job.output + chunk).slice(-16000)
            if (Date.now() - last >= 120) {
              last = Date.now()
              output({ id: job.id, output: job.output })
            }
          }, direct ? job.space.projects[job.directProject!] : undefined, data => {
            if (active.get(job.id) === control) recordUsage(call, data)
          })
          if (active.get(job.id) !== control) return
          control.signal.throwIfAborted()
          if (!job.output) job.output = raw.slice(-16000)
          receive(job, raw)
          log(job, member.name + ' 完成，返回 ' + raw.length + ' 字符')
          if (job.phase === 'done') finish(job)
        } finally {
          clearTimeout(timer)
        }
      }
    } catch (error) {
      if (active.get(job.id) !== control) return
      job.error = control.signal.aborted ? '调用超过 5 分钟' : String(error)
      if (job.phase !== 'acceptance') job.phase = 'failed'
      log(job, job.error)
    } finally {
      if (active.get(job.id) === control) {
        active.delete(job.id)
        persist()
      }
    }
  }

  function resolveTeam(space: Workspace, direct?: number) {
    if (direct != null && (!Number.isInteger(direct) || !space.projects[direct])) throw Error('请选择直连项目')
    const selected = space.roles.map(r => engineById(r.engine, state.engines))
    if (direct != null) {
      const workers = selected.filter((_, i) => i > 0 && !space.roles[i].readOnly)
      if (!workers.length || workers.some(e => e.kind !== 'cli')) throw Error('直连模式需要可写的 CLI 执行角色')
    }
    return structuredClone(state.engines.filter(e => selected.includes(e)))
  }

  async function start(mission: Mission) {
    const space = state.spaces.find(s => s.id === mission.space.id)
    if (!space || !mission.goal.trim() || !['manual','review','auto'].includes(mission.mode)) {
      throw Error('请先保存工作空间并填写任务')
    }
    const git = await workspaceGit(space.projects)
    if (!state.spaces.includes(space)) throw Error('工作空间已更新，请重新发布')
    const job: Job = {
      ...mission, git, space: structuredClone(space), engines: resolveTeam(space, mission.directProject),
      id: randomUUID(), version: 0, created: Date.now(),
      stage: 'planning', phase: 'planning', sources: snapshot({ ...mission, space }),
      plan: '', steps: [], logs: [], messages: [], review: '', error: '', revisions: 0
    }
    state.jobs.unshift(job)
    void drive(job)
    return job.id
  }

  function decide({ id, version, action, note, assignments, engines }: Decision) {
    const job = state.jobs.find(j => j.id === id)
    if (!job || job.version !== version) throw Error('任务状态已变化，请检查最新进度')
    if (job.phase === 'done' || job.phase === 'cancelled') {
      if (action !== 'remove') throw Error('任务已结束')
      state.jobs = state.jobs.filter(j => j !== job)
      return persist()
    }
    if (action === 'pause' || action === 'cancel') {
      if (action === 'pause' && !running(job)) throw Error('当前任务未运行')
      const runner = active.get(id)
      active.delete(id)
      runner?.abort()
      job.phase = action === 'cancel' ? 'cancelled' : 'paused'
      log(job, action === 'cancel' ? '已取消' : '已暂停')
      return persist()
    }
    if (running(job)) throw Error('请先暂停任务')
    if (action === 'accept' && job.phase === 'acceptance') {
      finish(job)
      job.error = ''
      return persist()
    }
    const pending = assignments && job.stage === 'executing' && action === 'continue'
      ? updateAssignments(job, assignments) : undefined
    if (engines && action === 'continue') {
      if (engines.length !== job.space.roles.length || !['paused', 'failed', 'approval', 'checkpoint'].includes(job.phase)) {
        throw Error('当前无法更换运行方式')
      }
      const team = structuredClone(job.space)
      team.roles.forEach((r,i) => { r.engine = engines[i] })
      const chosen = resolveTeam(team, job.directProject)
      job.engines = chosen
      job.space = team
      log(job, '已更新团队运行方式')
    }
    if (action === 'revise' && note?.trim()) {
      job.stage = 'planning'
      job.plan = ''
      job.steps = []
      job.review = ''
      job.revisions = 0
      job.sources.forEach(s => { s.content = s.original ?? '' })
    } else if (action !== 'continue' || job.phase === 'acceptance' ||
      (job.phase === 'question' && !note?.trim())) throw Error('请检查任务状态或填写反馈')
    if (pending) {
      const completed = job.steps.filter(s => s.result)
      job.steps = completed.concat(pending)
    }
    if (note?.trim()) job.messages.push('用户 · ' + note.trim())
    job.error = ''
    job.phase = job.stage
    void drive(job)
  }

  app.once('before-quit', () => {
    active.forEach(c => c.abort())
    active.clear()
  })
  return { state, save, start, decide, configure }
}

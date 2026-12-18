import { randomUUID } from 'node:crypto'
import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { app } from 'electron'
import initSqlJs from 'sql.js'
import type { AgentState, Decision, Job, Mission, Workspace } from '../../shared/agent'
import { agentPrompt, receive, validatePlan } from './agentWorkflow'
import { applySources, snapshot } from './agentFiles'
import { availableAgents, runAgent } from './agentRunner'

export async function openWorkbench(notify: (state: AgentState) => void) {
  const path = join(app.getPath('userData'), 'agent-workbench.sqlite')
  const SQL = await initSqlJs({ locateFile: file => join(dirname(require.resolve('sql.js')), file) })
  const db = new SQL.Database(existsSync(path) ? readFileSync(path) : undefined)
  db.run('CREATE TABLE IF NOT EXISTS workspace_state (id INTEGER PRIMARY KEY, payload TEXT NOT NULL)')
  const saved = db.exec('SELECT payload FROM workspace_state WHERE id=1')[0]?.values[0][0]
  const state: AgentState = saved ? JSON.parse(String(saved)) : { spaces: [], jobs: [] }
  state.available = availableAgents()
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
        const role = job.stage === 'executing' ? next!.role : 0
        const member = job.space.roles[role]
        log(job, member.name + ' [' + member.engine + '] ' +
          (job.stage === 'planning' ? '设计方案' : job.stage === 'reviewing' ? '复核' : next!.task))
        persist()
        const timer = setTimeout(() => control.abort(), 300000)
        try {
          const raw = await runAgent(member.engine, agentPrompt(job, role), control.signal)
          if (active.get(job.id) !== control) return
          control.signal.throwIfAborted()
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

  function start(mission: Mission) {
    const space = state.spaces.find(s => s.id === mission.space.id)
    if (!space || !mission.goal.trim() || !['manual','review','auto'].includes(mission.mode)) {
      throw Error('请先保存工作空间并填写任务')
    }
    const job: Job = {
      ...mission, space: structuredClone(space), id: randomUUID(), version: 0, created: Date.now(),
      stage: 'planning', phase: 'planning', sources: snapshot({ ...mission, space }),
      plan: '', steps: [], logs: [], messages: [], review: '', error: '', revisions: 0
    }
    state.jobs.unshift(job)
    void drive(job)
    return job.id
  }

  function decide({ id, version, action, note, assignments }: Decision) {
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
    if (action === 'revise' && note?.trim()) {
      job.stage = 'planning'
      job.plan = ''
      job.steps = []
      job.review = ''
      job.revisions = 0
      job.sources.forEach(s => { s.content = s.original ?? '' })
    } else if (action !== 'continue' || job.phase === 'acceptance' ||
      (job.phase === 'question' && !note?.trim())) throw Error('请检查任务状态或填写反馈')
    if (assignments && job.stage === 'executing') {
      const completed = job.steps.filter(s => s.result)
      job.steps = completed.concat(validatePlan(job, assignments))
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
  return { state, save, start, decide }
}

import { randomUUID } from 'node:crypto'
import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { app } from 'electron'
import initSqlJs from 'sql.js'
import type { GitRequest, AgentTeam, AgentCall, AgentEngine, AgentState, Decision, Job, Mission, Workspace } from '../../shared/agent'
import { parallelCount, composeTeams, agentPrompt, currentRole, receive, updateAssignments } from './agentWorkflow'
import { applySources, snapshot } from './agentFiles'
import { availableAgents, engineById, runAgent } from './agentRunner'
import { recordUsage } from './agentUsage'
import { operateGit, workspaceGit } from './agentGit'
import { validateEngine } from './agentProtocol'
import { discoverDesktopCodex } from './agentProgram'

export async function openWorkbench(notify: (state: AgentState) => void,
  output: (chunk: { id: string; output: string }) => void = () => {}) {
  await discoverDesktopCodex()
  const path = join(app.getPath('userData'), 'agent-workbench.sqlite')
  const SQL = await initSqlJs({ locateFile: file => join(dirname(require.resolve('sql.js')), file) })
  const db = new SQL.Database(existsSync(path) ? readFileSync(path) : undefined)
  db.run('CREATE TABLE IF NOT EXISTS workspace_state (id INTEGER PRIMARY KEY, payload TEXT NOT NULL)')
  const saved = db.exec('SELECT payload FROM workspace_state WHERE id=1')[0]?.values[0][0]
  const state: AgentState = saved ? JSON.parse(String(saved)) : { spaces: [], jobs: [] }
  const teams = state.teams ??= state.spaces.map(s => ({
    id: s.id, name: s.name + '团队', roles: structuredClone(s.roles)
  }))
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
      if (teams.some(s => s.roles.some(r => r.engine === config.id))) throw Error('请先从团队移除此配置')
      state.engines = state.engines.filter(e => e.id !== config.id)
    } else if (action !== 'scan') throw Error('未知配置操作')
    state.available = availableAgents(state.engines)
    if (action === 'scan') {
      notify(state)
      return '已重新检测本机程序'
    }
    persist()
    return '已更新运行配置'
  }

  function team(action: 'save' | 'remove', input: AgentTeam) {
    const index = teams.findIndex(t => t.id === input.id)
    if (action === 'remove') {
      if (index < 0) throw Error('团队已不存在')
      teams.splice(index, 1)
    } else if (action === 'save') {
      const name = input.name.trim()
      if (!input.id || !name || input.roles.length < 2 ||
        input.roles.some(r => !r.name.trim() || !r.engine)) throw Error('请填写团队名称、指挥和执行角色')
      if (teams.some(t => t.id !== input.id && t.name === name)) throw Error('团队名称已存在')
      const item = { id: input.id, name, roles: input.roles }
      if (index < 0) teams.push(item)
      else teams[index] = item
    } else throw Error('未知团队操作')
    persist()
  }

  function save(space: Workspace) {
    if (!space.id || !space.name.trim() || !space.projects.length) throw Error('请填写工作空间并选择项目')
    space.roles = []
    state.spaces = [space, ...state.spaces.filter(s => s.id !== space.id)]
    persist()
  }

  function log(job: Job, text: string) {
    job.version++
    job.logs.push(new Date().toLocaleTimeString() + '  ' + text)
  }

  const gitBusy = new Set<string>()
  function ensureIdle(path: string) {
    if (gitBusy.has(path)) throw Error('项目正在执行 Git 操作，请稍后重试')
  }

  function ensureTaskAccess(path: string, exclusive = false, self?: Job) {
    const conflict = state.jobs.some(j => j !== self && !['done', 'cancelled'].includes(j.phase) &&
      ((j.gitTask && j.space.projects[j.gitTask.project] === path) ||
        (exclusive && running(j) && j.space.projects.includes(path))))
    if (conflict) throw Error('项目有运行中的任务或未结束的 Git 自动化任务，请先处理该任务')
  }

  async function checkTaskBranch(job: Job) {
    const index = job.gitTask?.project
    if (index == null) return
    const initial = job.git?.[index]
    const [current] = await workspaceGit([job.space.projects[index]])
    if (!initial?.head || initial.branch !== current.branch || initial.head !== current.head) {
      throw Error('Git 分支或提交已变化，请检查任务启动时的 Git 快照')
    }
  }

  async function gitAction(request: GitRequest) {
    const space = state.spaces.find(s => s.id === request.spaceId)
    const { path, action } = request
    if (!space?.projects.includes(path)) throw Error('未授权的项目目录')
    if (action === 'inspect' || action === 'diff') return operateGit(path, request)
    ensureIdle(path)
    ensureTaskAccess(path, true)
    gitBusy.add(path)
    try { return await operateGit(path, request) }
    finally { gitBusy.delete(path) }
  }

  async function finish(job: Job) {
    job.phase = 'acceptance'
    const task = job.gitTask
    const path = task && job.space.projects[task.project]
    job.space.projects.forEach(ensureIdle)
    job.space.projects.forEach(p => ensureTaskAccess(p, false, job))
    if (task && path) {
      gitBusy.add(path)
      try { await checkTaskBranch(job) }
      finally { gitBusy.delete(path) }
    }
    applySources(job.space.projects, job.sources)
    if (task?.message && path) {
      gitBusy.add(path)
      try {
        const request = { spaceId: job.space.id, path }
        const { info } = await operateGit(path, { ...request, action: 'inspect' })
        const initial = job.git?.[task.project]
        if (initial?.branch !== info.branch || initial?.head !== info.head) throw Error('分支或提交已变化')
        const paths = job.directProject != null ? task.paths ?? [] : job.sources
          .filter(s => s.project === task.project && s.content !== (s.original ?? '')).map(s => s.path)
        const files = info.files.filter(f => paths.includes(f.path)).map(f => f.path)
        if (files.length) {
          await operateGit(path, { ...request, action: 'commit', files, message: task.message, expected: info })
          log(job, '已自动提交 ' + files.length + ' 个文件，未推送')
        } else log(job, '没有符合自动提交范围的变更')
      } catch (error) {
        job.error = '自动提交未完成，请检查本地变更：' + String(error)
        log(job, job.error)
      } finally { gitBusy.delete(path) }
    }
    job.phase = 'done'
    log(job, '验收完成')
  }

  async function drive(job: Job) {
    const control = new AbortController()
    active.set(job.id, control)
    try {
      while (running(job)) {
        const first = job.steps.findIndex(s => !s.result)
        const count = parallelCount(job)
        job.output = ''
        const invoke = async (index: number) => {
          const next = job.steps[index]
          const role = count === 1 ? currentRole(job) : next.role
          const member = job.space.roles[role]
          const config = engineById(member.engine, job.engines ?? [])
          const direct = job.directProject != null && role !== 0 && !member.readOnly
          if (direct && config.kind !== 'cli') throw Error('项目直连的执行角色需要使用 CLI')
          if (direct && job.gitTask) {
            await checkTaskBranch(job)
            if (active.get(job.id) !== control) return
          }
          const prompt = agentPrompt(job, role, index)
          const call: AgentCall = { at: Date.now(), jobId: job.id, spaceId: job.space.id, role, name: member.name,
            engine: config.id, engineName: [config.name, member.choice?.model, member.choice?.effort].filter(Boolean).join(' · ') }
          calls.push(call)
          log(job, member.name + ' [' + call.engineName + '] ' +
            (job.stage === 'planning' ? (role ? '分配队内任务' : '设计方案') : job.stage === 'reviewing' ? '复核' :
              next!.contextRequest ? '分配补充上下文' : next!.task))
          persist()
          const timer = setTimeout(() => control.abort(), 300000)
          const activity = () => {
            if (!control.signal.aborted) timer.refresh()
          }
          try {
            let last = 0
            const raw = await runAgent(config, prompt, control.signal, chunk => {
              if (active.get(job.id) !== control) return
              if (chunk) activity()
              job.output = (job.output + (count > 1 ? '[' + member.name + '] ' : '') + chunk).slice(-16000)
              if (Date.now() - last >= 120) {
                last = Date.now()
                output({ id: job.id, output: job.output })
              }
            }, direct ? job.space.projects[job.directProject!] : undefined, data => {
              if (active.get(job.id) !== control) return
              activity()
              recordUsage(call, data)
            }, activity, member.choice)
            clearTimeout(timer)
            if (active.get(job.id) !== control) return
            control.signal.throwIfAborted()
            return { raw, member, index }
          } finally {
            clearTimeout(timer)
          }
        }
        const results = await Promise.allSettled(Array.from({ length: count }, (_, i) => invoke(first + i)))
        if (active.get(job.id) !== control) return
        let failure: Error | undefined
        for (const result of results) {
          if (result.status === 'rejected') {
            failure ??= result.reason instanceof Error ? result.reason : Error(String(result.reason))
            continue
          }
          if (!result.value) continue
          const { raw, member, index } = result.value
          try {
            if (!job.output) job.output = raw.slice(-16000)
            receive(job, raw, index)
            log(job, member.name + ' 完成，返回 ' + raw.length + ' 字符')
          } catch (error) {
            failure ??= Error(member.name + ' · ' + String(error))
          }
        }
        if (failure) throw failure
        if (job.phase === 'done') await finish(job)
      }
    } catch (error) {
      if (active.get(job.id) !== control) return
      job.error = control.signal.aborted ? 'Agent 连续 5 分钟无输出，已停止本次调用' : String(error)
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
    space.projects.forEach(ensureIdle)
    const { roles, groups } = composeTeams(teams, mission)
    const roster = { ...space, roles }
    const engines = resolveTeam(roster, mission.directProject)
    const sources = snapshot({ ...mission, space })
    const task = mission.gitTask
    space.projects.forEach(p => ensureTaskAccess(p, !!task && p === space.projects[task.project]))
    let expectedBranch = ''
    let expectedHead = ''
    if (task) {
      const path = space.projects[task.project]
      if (!Number.isInteger(task.project) || !path || (mission.directProject != null && mission.directProject !== task.project)) {
        throw Error('请选择任务使用的 Git 项目')
      }
      if (task.message && (!mission.write || !task.message.trim() || (mission.directProject != null && !task.paths?.length))) {
        throw Error('请确认自动提交的文件范围和提交信息')
      }
      const { info } = await gitAction({ spaceId: space.id, path, action: 'inspect' })
      if (!state.spaces.includes(space)) throw Error('工作空间已更新，请重新发布')
      if (info.files.length || info.head === '(initial)' || info.branch === '(detached)') throw Error('任务自动化需要干净且已有提交的本地分支')
      expectedBranch = task.branch || info.branch
      expectedHead = info.head
      if (task.branch) await gitAction({ spaceId: space.id, path, action: 'create', name: task.branch, expected: info })
    }
    const git = await workspaceGit(space.projects)
    space.projects.forEach(ensureIdle)
    space.projects.forEach(p => ensureTaskAccess(p, !!task && p === space.projects[task.project]))
    if (task) {
      const initial = git[task.project]
      if (initial.head !== expectedHead || initial.branch !== expectedBranch || initial.changed || initial.added || initial.deleted || initial.conflicts) throw Error('请检查任务分支状态后重新发布')
    }
    if (!state.spaces.includes(space)) throw Error('工作空间已更新，请重新发布')
    const job: Job = {
      ...mission, git, space: structuredClone(roster), engines, groups, dispatch: undefined,
      id: randomUUID(), version: 0, created: Date.now(),
      stage: 'planning', phase: 'planning', sources,
      plan: '', steps: [], logs: [], messages: [], review: '', error: '', revisions: 0
    }
    state.jobs.unshift(job)
    void drive(job)
    return job.id
  }

  async function decide({ id, version, action, note, assignments, engines }: Decision) {
    const job = state.jobs.find(j => j.id === id)
    if (!job || job.version !== version) throw Error('任务状态已变化，请检查最新进度')
    if (job.phase === 'done' || job.phase === 'cancelled') {
      if (action !== 'remove') throw Error('任务已结束')
      state.jobs = state.jobs.filter(j => j !== job)
      return persist()
    }
    job.space.projects.forEach(ensureIdle)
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
    job.space.projects.forEach(p => ensureTaskAccess(p, false, job))
    if (action === 'accept' && job.phase === 'acceptance') {
      job.error = ''
      await finish(job)
      return persist()
    }
    const pending = assignments && job.stage === 'executing' && action === 'continue'
      ? updateAssignments(job, assignments) : undefined
    if (engines && action === 'continue') {
      if (engines.length !== job.space.roles.length || !['paused', 'failed', 'approval', 'checkpoint'].includes(job.phase)) {
        throw Error('当前无法更换运行方式')
      }
      const team = structuredClone(job.space)
      team.roles.forEach((r,i) => {
        if (r.engine !== engines[i]) delete r.choice
        r.engine = engines[i]
      })
      const chosen = resolveTeam(team, job.directProject)
      job.engines = chosen
      job.space = team
      log(job, '已更新团队运行方式')
    }
    if (action === 'revise' && note?.trim()) {
      job.stage = 'planning'
      delete job.dispatch
      job.plan = ''
      job.steps = []
      job.review = ''
      job.revisions = 0
      job.sources.forEach(s => { s.content = s.original ?? '' })
    } else if (action !== 'continue' || job.phase === 'acceptance' ||
      (job.phase === 'question' && !note?.trim())) throw Error('请检查任务状态或填写反馈')
    if (pending) {
      let cursor = 0
      job.steps = job.steps.map(step => step.result ? step : pending[cursor++])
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
  return { state, team, save, start, decide, configure, gitAction }
}

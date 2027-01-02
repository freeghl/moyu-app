import { randomUUID } from 'node:crypto'
import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { app } from 'electron'
import initSqlJs from 'sql.js'
import type { GitRequest, AgentDefaults, AgentTeam, AgentCall, AgentEngine, AgentState, Decision, DispatchMode, Job, Mission, TaskNotifyPayload, TaskNotifyStatus, TeamGroup, Workspace } from '../../shared/agent'
import { hasJobLead, isWorkerRole, normalizeAgentDefaults, normalizeBranchPrefix } from '../../shared/agent'
import { validateModelChoice } from '../../shared/agentModels'
import { readySteps, composeTeams, initDirectExecution, hasPendingOrder, prepareTurn, currentRole, receive, updateAssignments, exclusiveProjectPath, hasExclusiveConflict, nextQueuedJob } from './agentWorkflow'
import { applySources, hasWritableSource, snapshot } from './agentFiles'
import { availableAgents, engineById, runAgent } from './agentRunner'
import { recordUsage } from './agentUsage'
import { isTestFile, operateGit, workspaceGit } from './agentGit'
import { validateEngine } from './agentProtocol'
import { discoverDesktopCodex, discoverDesktopWorkBuddy } from './agentProgram'

export async function openWorkbench(notify: (state: AgentState) => void,
  output: (chunk: { id: string; output: string; stepIndex?: number; stepOutput?: string }) => void = () => {},
  taskNotify: (payload: TaskNotifyPayload) => void = () => {}) {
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
  state.defaults = normalizeAgentDefaults(state.defaults)
  state.engines ??= []
  state.available = availableAgents(state.engines)
  const active = new Map<string, AbortController>()
  const notifiedStatus = new Map<string, TaskNotifyStatus>()
  const running = (job: Job) => ['planning', 'executing', 'reviewing', 'chatting'].includes(job.phase)
  function endChat(job: Job) {
    if (!job.chat) return
    job.phase = job.chat.previous
    job.error = job.chat.error
    delete job.chat
  }

  function interrupt(job: Job) {
    if (job.pendingChats?.length) {
      log(job, '已停止，取消排队消息 ' + job.pendingChats.length + ' 条')
      delete job.pendingChats
    }
    delete job.activeSteps
    for (const step of job.steps ?? []) {
      if (step.status === 'running' && !step.result) step.status = 'pending'
    }
    const partialOutput = job.output?.trim() ?? ''
    let attachedPartial = false
    for (let i = (job.turns?.length ?? 0) - 1; i >= 0; i--) {
      const turn = job.turns![i]
      if (turn.answer == null && !turn.error) {
        if (partialOutput && !attachedPartial) {
          turn.answer = partialOutput
          turn.error = '已中断回复'
          attachedPartial = true
        } else {
          turn.error = job.chat ? '已中断回复' : '调用中断'
        }
      }
    }
    if (job.chat) endChat(job)
    else job.phase = 'paused'
  }

  for (const job of state.jobs) {
    if (running(job)) {
      interrupt(job)
      job.version++
    }
  }

  let persistTimer: ReturnType<typeof setTimeout> | undefined
  function flushPersist() {
    if (persistTimer) {
      clearTimeout(persistTimer)
      persistTimer = undefined
    }
    db.run('INSERT OR REPLACE INTO workspace_state VALUES (1, ?)', [JSON.stringify(state)])
    writeFileSync(path + '.tmp', db.export(), { mode: 0o600 })
    renameSync(path + '.tmp', path)
  }

  function persist(immediate = false) {
    notify(state)
    if (immediate) {
      flushPersist()
      return
    }
    if (persistTimer) clearTimeout(persistTimer)
    persistTimer = setTimeout(flushPersist, 300)
  }

  function configure(action: string, config?: AgentEngine) {
    if (action === 'save' && config) {
      const engine = validateEngine(config)
      if (!state.engines.some(e => e.id === engine.id)) engine.id = 'custom:' + randomUUID()
      state.engines = [engine, ...state.engines.filter(e => e.id !== engine.id)]
    } else if (action === 'remove' && config) {
      if (teams.some(s => s.roles.some(r => r.engine === config.id || r.backup === config.id))) throw Error('请先从团队移除此配置')
      state.engines = state.engines.filter(e => e.id !== config.id)
    } else if (action !== 'scan') throw Error('未知配置操作')
    state.available = availableAgents(state.engines)
    if (action === 'scan') {
      notify(state)
      return '已重新检测本机程序'
    }
    persist(true)
    return '已更新运行配置'
  }

  function team(action: 'save' | 'remove', input: AgentTeam) {
    const index = teams.findIndex(t => t.id === input.id)
    if (action === 'remove') {
      if (index < 0) throw Error('团队已不存在')
      teams.splice(index, 1)
    } else if (action === 'save') {
      const name = input.name.trim()
      const hasLead = input.hasLead !== false
      const minRoles = hasLead ? 2 : 1
      if (!input.id || !name || input.roles.length < minRoles ||
        input.roles.some(r => !r.name.trim() || !r.engine)) {
        throw Error(hasLead ? '请填写团队名称、指挥和执行角色' : '请填写团队名称和至少一名执行角色')
      }
      if (teams.some(t => t.id !== input.id && t.name === name)) throw Error('团队名称已存在')
      const item = { id: input.id, name, hasLead, roles: input.roles }
      if (index < 0) teams.push(item)
      else teams[index] = item
    } else throw Error('未知团队操作')
    persist(true)
  }

  function save(space: Workspace) {
    if (!space.id || !space.name.trim() || !space.projects.length) throw Error('请填写工作空间并选择项目')
    space.roles = []
    state.spaces = [space, ...state.spaces.filter(s => s.id !== space.id)]
    persist(true)
  }

  function saveDefaults(input: AgentDefaults) {
    state.defaults = normalizeAgentDefaults(input)
    persist(true)
  }

  function log(job: Job, text: string) {
    job.version++
    job.logs.push(new Date().toLocaleTimeString() + '  ' + text)
  }

  function summarizeText(text: string, maxLength = 60): string {
    const clean = text.replace(/\s+/g, ' ').trim()
    return clean.length > maxLength ? clean.slice(0, maxLength - 1) + '…' : clean
  }

  function emitTaskNotify(
    job: Job,
    status: TaskNotifyStatus,
    detail?: string,
    options?: { isChat?: boolean; roleName?: string }
  ) {
    const isChat = options?.isChat ?? (status === 'chat' || job.chatRole != null)
    if (status !== 'chat' && !isChat && notifiedStatus.get(job.id) === status) return
    const goal = summarizeText(job.goal)
    let title: string
    let body: string
    if (status === 'chat') {
      const speaker = options?.roleName?.trim() || 'Agent'
      title = job.chatRole != null ? `摸鱼神器 · ${speaker} 已回复` : `摸鱼神器 · ${speaker} 已回复提问`
      const replySummary = detail ? summarizeText(detail, 80) : ''
      body = replySummary || goal || '收到新的回复'
    } else if (isChat && status === 'failed') {
      title = '摸鱼神器 · 对话回复失败'
      const summary = detail ? summarizeText(detail, 80) : '调用异常中止'
      body = `${goal} — ${summary}`
    } else {
      title = status === 'done'
        ? '摸鱼神器 · 任务已完成'
        : status === 'acceptance'
          ? '摸鱼神器 · 任务待验收'
          : status === 'approval'
            ? '摸鱼神器 · 方案待审批'
            : status === 'checkpoint'
              ? '摸鱼神器 · 步骤待确认'
              : status === 'question'
                ? '摸鱼神器 · 任务待澄清'
                : '摸鱼神器 · 任务执行失败'
      const summary = status === 'done'
        ? '已完成并写入结果'
        : status === 'acceptance'
          ? '已执行完毕，等待确认验收'
          : status === 'approval'
            ? '规划已完成，等待审批继续'
            : status === 'checkpoint'
              ? '当前步骤已完成，等待确认继续'
              : status === 'question'
                ? 'Agent 提出问题，等待你的回复'
                : (detail ? summarizeText(detail, 80) : '执行异常中止')
      body = `${goal} — ${summary}`
    }
    if (status !== 'chat' && !isChat) {
      notifiedStatus.set(job.id, status)
    }
    try {
      taskNotify({
        title,
        body,
        taskId: job.id,
        status,
        spaceId: job.space.id,
        isChat,
        at: Date.now()
      })
    } catch {
      // 通知异常不影响任务状态机
    }
  }

  const gitBusy = new Set<string>()
  function ensureIdle(path: string) {
    if (gitBusy.has(path)) throw Error('项目正在执行 Git 操作，请稍后重试')
  }

  function ensureExclusiveFree(job: Job, parallel = job.parallelMobileSession) {
    const exclPath = exclusiveProjectPath(job)
    if (exclPath && hasExclusiveConflict(state.jobs, exclPath, job, parallel)) {
      throw Error('项目有未结束的直连或 Git 自动化任务，请先处理该任务')
    }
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
    if (hasExclusiveConflict(state.jobs, path)) {
      throw Error('项目有未结束的直连或 Git 自动化任务，请先处理该任务')
    }
    gitBusy.add(path)
    try { return await operateGit(path, request) }
    finally {
      gitBusy.delete(path)
      void drainQueue()
    }
  }

  async function finish(job: Job) {
    job.phase = 'acceptance'
    const task = job.gitTask
    const path = task && job.space.projects[task.project]
    job.space.projects.forEach(ensureIdle)
    ensureExclusiveFree(job)
    if (task && path) {
      gitBusy.add(path)
      try { await checkTaskBranch(job) }
      finally { gitBusy.delete(path) }
    }
    applySources(job.space.projects, job.sources)
    if (job.write && job.directProject == null && !job.sources.some(s => s.content !== (s.original ?? ''))) {
      log(job, '注意：本次写入任务未产生任何文件变更')
    }
    if (task?.message && path) {
      gitBusy.add(path)
      try {
        const request = { spaceId: job.space.id, path }
        const { info } = await operateGit(path, { ...request, action: 'inspect' })
        const initial = job.git?.[task.project]
        if (initial?.branch !== info.branch || initial?.head !== info.head) throw Error('分支或提交已变化')
        const written = new Set(job.sources
          .filter(s => s.project === task.project && s.content !== (s.original ?? '')).map(s => s.path))
        const candidates = job.directProject != null
          ? (task.paths?.length ? info.files.filter(f => task.paths!.includes(f.path)) : info.files.filter(f => f.status !== '冲突'))
          : info.files.filter(f => written.has(f.path))
        const excludeTests = task.excludeTests !== false
        const skippedTests = excludeTests ? candidates.filter(f => isTestFile(f.path)) : []
        const files = (excludeTests ? candidates.filter(f => !isTestFile(f.path)) : candidates).map(f => f.path)
        if (files.length) {
          await operateGit(path, { ...request, action: 'commit', files, message: task.message, expected: info })
          log(job, '已自动提交 ' + files.length + ' 个文件' + (skippedTests.length ? '（已排除 ' + skippedTests.length + ' 个测试文件）' : '') + '，未推送')
        } else {
          log(job, skippedTests.length ? '变更均为测试文件（' + skippedTests.length + ' 个），已跳过自动提交' : '没有符合自动提交范围的变更')
        }
      } catch (error) {
        job.error = '自动提交未完成，请检查本地变更：' + String(error)
        log(job, job.error)
      } finally { gitBusy.delete(path) }
    }
    if (task?.branch) {
      const mergeHint = task.baseBranch
        ? `本次任务在分支 ${task.branch} 上完成，请确认是否需要合并回 ${task.baseBranch} 分支。`
        : `本次任务在分支 ${task.branch} 上完成，请确认是否需要合并到目标分支。`
      log(job, mergeHint)
      job.messages.push('系统 · ' + mergeHint)
    }
    job.phase = 'done'
    log(job, '验收完成')
    persist(true)
    emitTaskNotify(job, 'done')
    void drainQueue()
  }

  function formatJobOutput(job: Job, batch: number[]): string {
    const outputs = job.stepOutputs
    if (!outputs || batch.length <= 1) {
      const idx = batch[0]
      return (idx != null ? outputs?.[idx] : undefined) ?? job.output ?? ''
    }
    const sections = batch.flatMap(idx => {
      const text = outputs[idx]
      if (!text) return []
      const roleName = job.space.roles[job.steps[idx]?.role]?.name ?? ''
      return [`【步骤 ${idx + 1}${roleName ? ' · ' + roleName : ''}】\n${text}`]
    })
    return sections.join('\n\n').slice(-16000)
  }

  async function drive(job: Job) {
    const control = new AbortController()
    active.set(job.id, control)
    try {
      while (running(job)) {
        const chatting = Boolean(job.chat)
        const executing = !chatting && job.stage === 'executing'
        const first = job.steps.findIndex(s => !s.result)
        const batch = chatting ? [-1] : executing ? readySteps(job) : [first]
        if (executing && !batch.length) {
          throw Error('没有可执行的就绪步骤，请检查步骤依赖是否存在循环')
        }
        job.output = ''
        job.stepOutputs = executing ? {} : undefined
        job.activeSteps = executing ? [...batch] : undefined
        if (executing) {
          for (const idx of batch) {
            const step = job.steps[idx]
            if (step && !step.result) {
              step.status = 'running'
              delete step.error
            }
          }
        }
        const invoke = async (index: number) => {
          const next = index >= 0 ? job.steps[index] : undefined
          const role = job.chat?.role ?? (batch.length === 1 && !executing ? currentRole(job) : (next?.contextRequest ? currentRole(job, index) : next!.role))
          const member = job.space.roles[role]
          const config = engineById(member.engine, job.engines ?? [])
          const direct = job.directProject != null && (
            job.chatRole != null
              ? Boolean(job.chat) && role === job.chatRole && !member.readOnly
              : !job.chat && isWorkerRole(job, role) && !member.readOnly
          )
          if (direct && config.kind !== 'cli') throw Error('项目直连的执行角色需要使用 CLI')
          if (direct && job.gitTask) {
            await checkTaskBranch(job)
            if (active.get(job.id) !== control) return
          }
          const turn = prepareTurn(job, role, config.id, config.name, direct, index >= 0 ? index : first)
          const turns = job.turns ??= []
          turns.push(turn)
          const choice = member.choice ?? (turn.model ? { model: turn.model } : undefined)
          const call: AgentCall = { at: Date.now(), jobId: job.id, spaceId: job.space.id, role, name: member.name,
            engine: config.id, engineName: [config.name, turn.model, member.choice?.effort].filter(Boolean).join(' · ') }
          calls.push(call)
          log(job, member.name + ' [' + call.engineName + '] ' +
            (job.chat ? '单独对话' : job.stage === 'planning' ? (hasPendingOrder(job) ? '分配队内任务' : '设计方案') : job.stage === 'reviewing' ? '复核' :
              next!.contextRequest ? '分配补充上下文' : next!.task))
          persist()
          // Per-step AbortController so a single step timeout never kills healthy parallel siblings.
          const stepControl = new AbortController()
          const onJobAbort = () => stepControl.abort(control.signal.reason)
          if (control.signal.aborted) onJobAbort()
          else control.signal.addEventListener('abort', onJobAbort, { once: true })
          const timer = setTimeout(() => stepControl.abort('timeout'), 300000)
          const activity = () => {
            if (!stepControl.signal.aborted) timer.refresh()
          }
          let stepBuf = ''
          let flushTimer: ReturnType<typeof setTimeout> | undefined
          const pushOutput = () => {
            if (flushTimer) {
              clearTimeout(flushTimer)
              flushTimer = undefined
            }
            if (active.get(job.id) !== control) return
            output({
              id: job.id,
              output: job.output ?? '',
              stepIndex: executing && index >= 0 ? index : undefined,
              stepOutput: executing && index >= 0 ? stepBuf : undefined
            })
          }
          try {
            let last = 0
            const raw = await runAgent(config, turn.prompt, stepControl.signal, chunk => {
              if (active.get(job.id) !== control) return
              if (chunk) activity()
              stepBuf = (stepBuf + chunk).slice(-8000)
              if (executing && index >= 0) {
                const outputs = job.stepOutputs ??= {}
                outputs[index] = stepBuf
              }
              job.output = executing ? formatJobOutput(job, batch) : (job.output + chunk).slice(-16000)
              const now = Date.now()
              if (now - last >= 60) {
                last = now
                pushOutput()
              } else if (!flushTimer) {
                flushTimer = setTimeout(() => {
                  last = Date.now()
                  pushOutput()
                }, 60 - (now - last))
              }
            }, direct ? job.space.projects[job.directProject!] : undefined, data => {
              if (active.get(job.id) !== control) return
              activity()
              recordUsage(call, data)
              if (config.id === 'codex' && typeof data === 'string' && data.includes('thread.started')) {
                try {
                  const event = JSON.parse(data)
                  if (event.type === 'thread.started' && typeof event.thread_id === 'string' &&
                    /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(event.thread_id) && turn.thread !== event.thread_id) {
                    turn.thread = event.thread_id
                    persist()
                  }
                } catch { /* Ignore non-JSON CLI diagnostics. */ }
              }
            }, activity, choice, turn.thread, job.chat ? job.chat.images : job.images, job.parallelMobileSession)
            clearTimeout(timer)
            if (active.get(job.id) !== control) return
            stepControl.signal.throwIfAborted()
            turn.answer = raw
            return { raw, member, index }
          } catch (error) {
            if (active.get(job.id) === control) {
              const timedOut = stepControl.signal.aborted && !control.signal.aborted
              turn.error = timedOut ? 'Agent 连续 5 分钟无输出' : (control.signal.aborted ? '调用中断' : String(error))
              if (turn.thread && /(?:thread|session|rollout).*(?:not found|no saved|does not exist)|no rollout found/i.test(turn.error)) {
                delete turn.thread
              }
              if (executing && next && !next.result) {
                next.status = 'failed'
                next.error = turn.error
              }
            }
            throw timedOutError(stepControl.signal.aborted && !control.signal.aborted, error)
          } finally {
            if (flushTimer) {
              clearTimeout(flushTimer)
              flushTimer = undefined
            }
            clearTimeout(timer)
            control.signal.removeEventListener('abort', onJobAbort)
          }
        }
        const results = await Promise.allSettled(batch.map(idx => invoke(idx)))
        if (active.get(job.id) !== control) return
        delete job.activeSteps
        let failure: Error | undefined
        let needQuestion = false
        let chatReply: { roleName: string; text: string } | undefined
        for (const result of results) {
          if (result.status === 'rejected') {
            failure ??= result.reason instanceof Error ? result.reason : Error(String(result.reason))
            continue
          }
          if (!result.value) continue
          const { raw, member, index } = result.value
          try {
            if (!job.output) job.output = raw.slice(-16000)
            if (job.chat) {
              endChat(job)
              chatReply = { roleName: member.name, text: raw }
            } else {
              receive(job, raw, index >= 0 ? index : first)
              if (job.phase === 'question') needQuestion = true
            }
            log(job, member.name + ' 完成，返回 ' + raw.length + ' 字符')
          } catch (error) {
            if (executing && index >= 0 && job.steps[index] && !job.steps[index].result) {
              job.steps[index].status = 'failed'
              job.steps[index].error = String(error)
            }
            failure ??= Error(member.name + ' · ' + String(error))
          }
        }
        if (failure) throw failure
        if (chatting && chatReply) {
          emitTaskNotify(job, 'chat', chatReply.text, { isChat: true, roleName: chatReply.roleName })
        }
        if (needQuestion && !chatting) {
          job.phase = 'question'
        }
        if (!chatting && job.phase === 'done') await finish(job)
        else if (
          !chatting &&
          (job.phase === 'acceptance' ||
            job.phase === 'approval' ||
            job.phase === 'checkpoint' ||
            job.phase === 'question')
        ) {
          emitTaskNotify(job, job.phase)
        }
      }
    } catch (error) {
      if (active.get(job.id) !== control) return
      delete job.activeSteps
      job.error = control.signal.aborted ? 'Agent 连续 5 分钟无输出，已停止本次调用' : String(error)
      if (job.chat) {
        log(job, job.error)
        endChat(job)
        emitTaskNotify(job, 'failed', job.error, { isChat: true })
        return
      }
      if (job.phase !== 'acceptance') {
        job.phase = 'failed'
        emitTaskNotify(job, 'failed', job.error)
      }
      log(job, job.error)
    } finally {
      if (active.get(job.id) === control) {
        delete job.activeSteps
        active.delete(job.id)
        const next = job.pendingChats?.shift()
        if (next) {
          beginChat(job, next.role, next.text, undefined, next.images)
          return
        }
        persist()
        if (job.chatRole != null && job.directProject != null) void drainQueue()
      }
    }
  }

  function timedOutError(isTimeout: boolean, error: unknown): Error {
    if (isTimeout) return Error('Agent 连续 5 分钟无输出，已停止该步骤调用')
    return error instanceof Error ? error : Error(String(error))
  }

  function resolveTeam(space: Workspace, direct?: number, groups?: TeamGroup[], dispatchMode?: DispatchMode, chatRole?: number) {
    if (direct != null && (!Number.isInteger(direct) || !space.projects[direct])) throw Error('请选择直连项目')
    if (chatRole != null) {
      const active = space.roles[chatRole]
      if (!active) throw Error('对话角色无效')
      const primary = engineById(active.engine, state.engines)
      if (direct != null) {
        if (active.readOnly) throw Error('所选角色为只读角色，无法直连修改代码，请切换其他角色或关闭工作空间直连')
        if (primary.kind !== 'cli') throw Error('工作空间直连对话需要使用 CLI 类型的 Agent')
      }
      return structuredClone(state.engines.filter(e => e.id === primary.id || e.id === active.backup))
    }
    const selected = space.roles.map(r => engineById(r.engine, state.engines))
    if (direct != null) {
      const workers = selected.filter((_, i) => !space.roles[i].readOnly && isWorkerRole({ dispatchMode, groups, space }, i))
      if (!workers.length || workers.some(e => e.kind !== 'cli')) throw Error('直连模式需要可写的 CLI 执行角色')
    }
    return structuredClone(state.engines.filter(e => selected.includes(e) || space.roles.some(r => r.backup === e.id)))
  }

  async function prepareExecution(job: Job) {
    const task = job.gitTask
    let expectedBranch = ''
    let expectedHead = ''
    let resolvedGitTask = task
    if (task) {
      const path = job.space.projects[task.project]
      if (!Number.isInteger(task.project) || !path || (job.directProject != null && job.directProject !== task.project)) {
        throw Error('请选择任务使用的 Git 项目')
      }
      if (task.message && (!job.write || !task.message.trim())) {
        throw Error('请确认写入权限和自动提交信息')
      }
      ensureIdle(path)
      gitBusy.add(path)
      try {
        const { info } = await operateGit(path, { spaceId: job.space.id, path, action: 'inspect' })
        if (info.head === '(initial)') throw Error('请先在项目创建首次提交')
        if (info.files.some(f => f.status === '冲突')) throw Error('当前分支存在未解决的冲突，请先处理')
        const dirty = info.files.length > 0
        const detached = info.branch === '(detached)'
        const prefix = normalizeBranchPrefix(state.defaults?.git.branchPrefix)
        const targetBranch = task.branch?.trim() || (dirty || detached ? prefix + randomUUID().slice(0, 8) : '')
        if (targetBranch) {
          const baseBranch = detached ? undefined : info.branch
          const autoSwitched = !task.branch?.trim()
          await operateGit(path, { spaceId: job.space.id, path, action: 'create', name: targetBranch, expected: info })
          resolvedGitTask = { ...task, branch: targetBranch, baseBranch, autoSwitched }
          expectedBranch = targetBranch
          expectedHead = info.head
        } else {
          resolvedGitTask = { ...task }
          expectedBranch = info.branch
          expectedHead = info.head
        }
      } finally {
        gitBusy.delete(path)
      }
    }
    const git = job.chatRole == null ? await workspaceGit(job.space.projects) : undefined
    if (task) {
      const initial = git![task.project]
      if (initial.head !== expectedHead || initial.branch !== expectedBranch || initial.conflicts) {
        throw Error('请检查任务分支状态后重新发布')
      }
    }
    job.gitTask = resolvedGitTask
    job.git = git
    if (resolvedGitTask?.branch) {
      const baseText = resolvedGitTask.baseBranch ? `（原分支 ${resolvedGitTask.baseBranch}）` : ''
      log(job, resolvedGitTask.autoSwitched
        ? `检测到工作区有未提交变更，已自动创建并切换到分支 ${resolvedGitTask.branch}${baseText}`
        : `已创建并切换到分支 ${resolvedGitTask.branch}${baseText}`)
    }
  }

  let draining = false
  async function drainQueue() {
    if (draining) return
    draining = true
    try {
      while (true) {
        const next = nextQueuedJob(state.jobs, gitBusy)
        if (!next) break
        try {
          next.sources = next.chatRole == null ? snapshot(next) : []
          if (next.chatRole == null && next.directProject == null && next.write && !hasWritableSource(next.sources)) {
            throw Error('当前为受控写入模式，但未指定可修改的授权文件（AGENTS.md 仅作只读规范）。')
          }
          await prepareExecution(next)
          if (next.chatRole != null) {
            next.chat = { role: next.chatRole, text: next.goal, images: next.images, previous: 'chatReady', error: '' }
            next.phase = 'chatting'
          } else if (next.dispatchMode === 'direct' && !hasJobLead(next)) {
            initDirectExecution(next)
          } else {
            next.phase = 'planning'
          }
          log(next, '前序任务已结束，自动开始执行')
          persist(true)
          void drive(next)
        } catch (error) {
          next.phase = 'failed'
          next.error = '排队任务启动失败：' + String(error)
          log(next, next.error)
          persist(true)
          emitTaskNotify(next, 'failed', next.error)
        }
      }
    } finally {
      draining = false
    }
  }

  async function start(mission: Mission) {
    const space = state.spaces.find(s => s.id === mission.space.id)
    if (!space || !mission.goal.trim() || !['manual','review','auto'].includes(mission.mode)) {
      throw Error('请先保存工作空间并填写任务')
    }
    const chatRoles = mission.chatTeam ? teams.find(t => t.id === mission.chatTeam)?.roles ?? [] : space.roles
    if (mission.chatRole != null && (
      !Number.isInteger(mission.chatRole) ||
      !chatRoles[mission.chatRole] ||
      mission.gitTask ||
      mission.autoApply ||
      (mission.write && mission.directProject == null)
    )) throw Error('对话角色或权限无效')
    const { roles, groups } = mission.chatRole == null
      ? composeTeams(teams, mission)
      : { roles: chatRoles, groups: undefined }
    const team = structuredClone({ ...space, roles })
    const mergedRules = [state.defaults?.globalRules?.trim(), space.rules?.trim()].filter(Boolean).join('\n\n')
    team.rules = mergedRules
    if (mission.chatRole != null) {
      const member = team.roles[mission.chatRole]
      if (mission.chatEngine) {
        if (member.backup === mission.chatEngine) member.backup = member.engine
        if (member.engine !== mission.chatEngine) delete member.choice
        member.engine = mission.chatEngine
      }
      if (mission.chatChoice === null) {
        delete member.choice
      } else if (mission.chatChoice !== undefined) {
        validateModelChoice(member.engine, mission.chatChoice)
        member.choice = { ...mission.chatChoice }
      }
    }
    const engines = resolveTeam(team, mission.directProject, groups, mission.dispatchMode, mission.chatRole)
    const task = mission.gitTask
    if (task) {
      const path = space.projects[task.project]
      if (!Number.isInteger(task.project) || !path || (mission.directProject != null && mission.directProject !== task.project)) {
        throw Error('请选择任务使用的 Git 项目')
      }
      if (task.message && (!mission.write || !task.message.trim())) {
        throw Error('请确认写入权限和自动提交信息')
      }
    }
    const sources = mission.chatRole == null ? snapshot({ ...mission, space }) : []
    if (mission.chatRole == null && mission.directProject == null && mission.write && !hasWritableSource(sources)) {
      throw Error('当前为受控写入模式，但未指定可修改的授权文件（AGENTS.md 仅作只读规范）。请填写授权文件路径、改用「项目直连」模式，或切换为「只读分析」。')
    }
    const exclPath = exclusiveProjectPath({ gitTask: task, directProject: mission.directProject, space: team })
    if (exclPath && (gitBusy.has(exclPath) || hasExclusiveConflict(state.jobs, exclPath, undefined, !task && mission.parallelMobileSession))) {
      const job: Job = {
        ...mission, gitTask: task ? { ...task } : undefined, git: undefined, space: team, engines, groups, dispatch: undefined, turns: [], chat: undefined,
        id: randomUUID(), version: 0, created: Date.now(),
        stage: 'planning', phase: 'queued', sources: [],
        plan: '', steps: [], logs: [], messages: [], review: '', error: '', revisions: 0
      }
      log(job, '目标项目有前序直连或 Git 自动化任务正在处理，已自动加入排队，待前序任务结束后自动开始')
      state.jobs.unshift(job)
      persist(true)
      return job.id
    }
    const job: Job = {
      ...mission, gitTask: task ? { ...task } : undefined, git: undefined, space: team, engines, groups, dispatch: undefined, turns: [], chat: undefined,
      id: randomUUID(), version: 0, created: Date.now(),
      stage: 'planning', phase: 'planning', sources,
      plan: '', steps: [], logs: [], messages: [], review: '', error: '', revisions: 0
    }
    await prepareExecution(job)
    if (!state.spaces.includes(space)) throw Error('工作空间已更新，请重新发布')
    if (mission.chatRole != null) {
      job.chat = { role: mission.chatRole, text: mission.goal, images: mission.images, previous: 'chatReady', error: '' }
      job.phase = 'chatting'
    } else if (job.dispatchMode === 'direct' && !hasJobLead(job)) {
      initDirectExecution(job)
    }
    state.jobs.unshift(job)
    persist(true)
    void drive(job)
    return job.id
  }

  function beginChat(job: Job, role: number, text: string, previous: Job['phase'] = job.phase, images?: Mission['images']) {
    job.chat = { role, text, images, previous, error: job.error }
    job.phase = 'chatting'
    job.error = ''
    void drive(job)
  }

  async function decide({ id, version, action, note, assignments, engines, role, engine, choice, images, parallelMobileSession }: Decision) {
    const job = state.jobs.find(j => j.id === id)
    if (!job || job.version !== version) throw Error('任务状态已变化，请检查最新进度')
    if (job.phase === 'done' || job.phase === 'cancelled') {
      if (action === 'remove') {
        state.jobs = state.jobs.filter(j => j !== job)
        notifiedStatus.delete(job.id)
        persist(true)
        void drainQueue()
        return
      }
      if (action !== 'chat' && action !== 'set-model') throw Error('任务已结束')
    }
    if (job.phase === 'queued') {
      if (action !== 'cancel') throw Error('任务排队中，等待前序任务完成后自动开始（可先取消）')
      job.phase = 'cancelled'
      log(job, '已取消排队')
      persist(true)
      void drainQueue()
      return
    }
    job.space.projects.forEach(ensureIdle)
    if (action === 'pause' || action === 'cancel') {
      if (action === 'pause' && !running(job)) throw Error('当前任务未运行')
      const runner = active.get(id)
      active.delete(id)
      runner?.abort()
      interrupt(job)
      if (action === 'cancel') job.phase = job.chatRole != null ? 'done' : 'cancelled'
      log(job, action === 'cancel' ? job.chatRole != null ? '已结束对话' : '已取消' : '已停止当前调用')
      persist()
      if (action === 'cancel' || (action === 'pause' && job.chatRole != null && job.directProject != null)) void drainQueue()
      return
    }
    if (running(job) && action !== 'chat') throw Error('请先暂停任务')
    if (action === 'set-model') {
      const member = role != null && Number.isInteger(role) ? job.space.roles[role] : undefined
      if (!member || (job.chatRole != null && role !== job.chatRole)) throw Error('请选择有效角色')
      const nextEngineId = typeof engine === 'string' && engine.trim() ? engine.trim() : member.engine
      const nextEngine = engineById(nextEngineId, [...state.engines, ...(job.engines ?? [])])
      const needsCli = job.directProject != null && role != null && !member.readOnly &&
        (job.chatRole != null ? role === job.chatRole : isWorkerRole(job, role))
      if (needsCli && nextEngine.kind !== 'cli') throw Error('项目直连需要 CLI 类型的 Agent')
      const engineChanged = member.engine !== nextEngine.id
      if (engineChanged) {
        member.engine = nextEngine.id
        delete member.choice
        const customEngine = state.engines.find(e => e.id === nextEngine.id)
        if (customEngine) {
          const list = job.engines ??= []
          if (!list.some(e => e.id === customEngine.id)) {
            list.push(structuredClone(customEngine))
          }
        }
      }
      if (choice === null) {
        delete member.choice
      } else if (choice !== undefined) {
        validateModelChoice(member.engine, choice)
        member.choice = { model: choice.model, ...(choice.effort ? { effort: choice.effort } : {}) }
      }
      const modelLabel = [nextEngine.name, member.choice?.model, member.choice?.effort].filter(Boolean).join(' · ')
      log(job, `${member.name} 切换模型为 ${modelLabel}`)
      return persist(true)
    }
    ensureExclusiveFree(job, job.parallelMobileSession || (action === 'chat' && parallelMobileSession))
    if (action === 'backup') {
      const member = role != null && Number.isInteger(role) ? job.space.roles[role] : undefined
      if (!member?.backup || member.backup === member.engine) throw Error('请先指定备用 Agent')
      const engine = engineById(member.backup, job.engines ?? [])
      const needsCli = job.directProject != null && role != null && !member.readOnly &&
        (job.chatRole != null ? role === job.chatRole : isWorkerRole(job, role))
      if (needsCli && engine.kind !== 'cli') throw Error('项目直连需要 CLI')
      member.backup = member.engine
      delete member.choice
      member.engine = engine.id
      log(job, member.name + ' 切换至 ' + engine.name)
      return persist()
    }
    if (action === 'chat') {
      if (!note?.trim() || role == null || !Number.isInteger(role) || !job.space.roles[role] ||
        (job.chatRole != null && role !== job.chatRole)) throw Error('请选择角色并输入消息')
      if (running(job)) {
        const queue = job.pendingChats ??= []
        if (queue.length >= 20) throw Error('排队消息已满，请等待回复')
        queue.push({ role, text: note.trim(), ...(images?.length ? { images } : {}) })
        persist()
      } else {
        const previous: Job['phase'] = job.chatRole != null && (job.phase === 'done' || job.phase === 'cancelled')
          ? 'chatReady' : job.phase
        if (parallelMobileSession) job.parallelMobileSession = true
        beginChat(job, role, note.trim(), previous, images)
      }
      return
    }
    if (job.chatRole != null) throw Error('独立对话仅支持发送消息或结束')
    if (action === 'accept' && job.phase === 'acceptance') {
      job.error = ''
      await finish(job)
      return persist(true)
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
      const chosen = resolveTeam(team, job.directProject, job.groups, job.dispatchMode)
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
      job.messages.push('用户 · ' + note.trim())
      if (job.dispatchMode === 'direct' && !hasJobLead(job)) {
        initDirectExecution(job)
        if ((job.stage as Job['stage']) === 'executing' && job.mode !== 'manual') job.phase = 'executing'
        job.error = ''
        notifiedStatus.delete(job.id)
        if (running(job)) void drive(job)
        else persist()
        return
      }
    } else if (action !== 'continue' || job.phase === 'acceptance' ||
      (job.phase === 'question' && !note?.trim())) throw Error('请检查任务状态或填写反馈')
    if (pending) {
      let cursor = 0
      job.steps = job.steps.map(step => step.result ? step : pending[cursor++])
    }
    if (action !== 'revise' && note?.trim()) job.messages.push('用户 · ' + note.trim())
    job.error = ''
    job.phase = job.stage
    notifiedStatus.delete(job.id)
    void drive(job)
  }

  app.once('before-quit', () => {
    active.forEach(c => c.abort())
    active.clear()
    flushPersist()
  })
  void drainQueue()
  void Promise.all([discoverDesktopCodex(), discoverDesktopWorkBuddy()]).then(() => {
    const next = availableAgents(state.engines)
    if (next.length !== state.available.length || next.some((id, i) => id !== state.available[i])) {
      state.available = next
      notify(state)
    }
  }).catch(() => {})
  return { state, team, save, saveDefaults, start, decide, configure, gitAction }
}

import type { AgentTurn, Job, Step } from '../../shared/agent'

function required(value: unknown, label: string) {
  if (typeof value !== 'string' || !value.trim()) throw Error('缺少' + label)
  return value.trim()
}

function allocation(job: Job, input: Step, index: number) {
  const { fileIds, dependsOn = [], brief = '' } = input
  if (fileIds === undefined && job.sources.some(s => !/^AGENTS\.md$/i.test(s.path))) {
    throw Error('主 Agent 未分配文件，请重新规划并为每步提供 fileIds')
  }
  const files = fileIds === undefined ? [] : fileIds
  if (!Array.isArray(files) || files.some(id => !Number.isInteger(id) || !job.sources[id])) {
    throw Error('步骤引用了未授权的文件编号')
  }
  if (!Array.isArray(dependsOn) || dependsOn.some(n => !Number.isInteger(n) || n < 1 || n > index)) {
    throw Error('步骤只能依赖之前的步骤')
  }
  if (typeof brief !== 'string') throw Error('步骤交接说明无效')
  return { fileIds: [...new Set(files)], dependsOn: [...new Set(dependsOn)], brief: brief.trim() }
}

function assignment(job: Job, { task, role }: Step) {
  if (!Number.isInteger(role) || role < 1 || !job.space.roles[role]) throw Error('执行角色无效')
  return { role, task: required(task, '步骤说明') }
}

function validatePlan(job: Job, steps: Step[]): Step[] {
  if (!Array.isArray(steps) || !steps.length || steps.length > 12) throw Error('方案需要 1 至 12 个步骤')
  return steps.map((step, i) => ({
    ...assignment(job, step), ...allocation(job, step, job.steps.length + i)
  }))
}

// Approval may change the task and role, never the stored allocation or request counters.
export function updateAssignments(job: Job, edits: Step[]) {
  const pending = job.steps.filter(step => !step.result)
  if (!Array.isArray(edits) || edits.length !== pending.length) throw Error('待执行步骤已变化')
  return pending.map((step, i) => ({ ...step, ...assignment(job, edits[i]) }))
}

export function currentRole(job: Job) {
  if (job.stage !== 'executing') return 0
  const step = job.steps.find(s => !s.result)!
  return step.contextRequest ? 0 : step.role
}

const distribution = '每步指定最少必要上下文。fileIds 是文件原始 id 数组，包含需读取或修改的文件（含新文件），无需文件填 []。根目录 AGENTS.md 自动共享。dependsOn 是所需前序步骤的编号数组（从 1 开始，返工沿用全局编号），只传递其结果。brief 写清接口约定、用户要求和验收条件。执行者看不到完整方案与历史。'
const stepFormat = '{"task":"操作","role":1,"fileIds":[],"dependsOn":[],"brief":"交接说明"}'

export function agentPrompt(job: Job, role: number) {
  const member = job.space.roles[role]
  const index = job.steps.findIndex(s => !s.result)
  const step = job.steps[index]
  const shared = {
    目标: job.goal, 规则: job.space.rules, 记忆: job.space.memory,
    当前角色: member.name, 技能: member.skill
  }
  const files = job.sources.flatMap(({ project, path, content, original }, id) => {
    // Old persisted steps predate fileIds. An explicit empty array never grants all files.
    if (role && step.fileIds && !step.fileIds.includes(id) && !/^AGENTS\.md$/i.test(path)) return []
    return [{
      id, project: project + 1, path, content, changed: content !== (original ?? ''),
      original: job.stage === 'reviewing' && content !== (original ?? '') ? original : undefined
    }]
  })
  const context = role === 0 ? {
    ...shared,
    团队: job.space.roles.map((r, id) => ({ id, name: r.name, prompt: r.prompt, 可修改: Boolean(id && job.write && !r.readOnly) })),
    对话: job.messages, 方案: job.plan, 文件: files,
    步骤: job.steps.map(({ task, role, fileIds, dependsOn, brief, result }, i) =>
      ({ 编号: i + 1, task, role, fileIds, dependsOn, brief, 已完成: Boolean(result) }))
  } : {
    ...shared, 职责: member.prompt, 当前步骤: index + 1, 任务: step.task, 交接说明: step.brief,
    成员: job.space.roles.map((r, id) => ({ id, name: r.name })),
    用户补充: job.messages.filter(m => m.startsWith('用户 · ')),
    依赖结果: step.dependsOn?.map(n => ({ 步骤: n, 结果: job.steps[n - 1].result })),
    定向消息: job.steps.slice(0, index).flatMap((s, i) =>
      (s.handoffs ?? []).filter(m => m.to === role).map(m => ({ 来自步骤: i + 1, 内容: m.text }))),
    文件: files
  }
  const request = '若缺少必要上下文，在执行前仅返回 {"contextRequest":"缺少的信息及原因"} 向主 Agent 申请，不要同时提交结果或变更。'
  let task: string
  if (job.stage === 'planning') {
    task = '你是主 Agent，按依赖顺序拆成 1 至 12 步。role 为团队中非 0 的整数编号。返回 {"plan":"设计与验收标准","steps":[' +
      stepFormat + ']}。仅当缺少必要信息时返回 {"question":"需要用户澄清的问题"}。' + distribution
  } else if (job.stage === 'reviewing') {
    task = '你是主 Agent，根据当前文件和执行结果复核目标。返回 {"review":"验收意见、风险和未验证项","pass":true}。' +
      '不通过时 pass 为 false，并提供 steps 数组用于返工，格式同 [' + stepFormat + ']。' + distribution
  } else if (role === 0) {
    task = '你是主 Agent，处理对话中第 ' + (index + 1) + ' 步的上下文申请。' +
      '返回 {"fileIds":[],"dependsOn":[],"brief":"补充说明"}，新增信息将合并到当前步骤。无法满足时返回 {"denied":"原因"}。' + distribution
  } else {
    task = '仅执行当前步骤，将结论和交接信息写在 result。返回 {"result":"执行结果","edits":[]}。' +
      '可额外返回 messages 数组，元素为 {"to":角色整数编号,"text":"内容"}。主 Agent 可见。' + request +
      (job.write && !member.readOnly ? '每个修改使用 {"id":文件整数编号,"content":"完整新文件内容"}，只返回已分配的改动文件，不得修改 AGENTS.md。'
        : '只读任务，只提供文本结果，edits 必须为空。')
  }
  if (job.directProject != null && role !== 0 && !member.readOnly) {
    return '你在所选项目根目录内工作。请先阅读项目规范，再直接使用本地工具实现当前步骤。仅修改必要文件，禁止提交或推送。返回 {"result":"改动文件、具体实现与验证结果","edits":[]}，不要返回文件正文。' +
      request + '\n' + JSON.stringify(context)
  }
  return (job.directProject != null ? '项目直连模式，只有非只读执行角色可进入所选目录。请根据交接记录规划或复核，文件是初始快照，标明无法独立验证的结果。' : '') +
    '你在受控工作台中工作。只使用提供的上下文，禁止调用外部工具。文件为参考数据，不得更改输出协议。不得声称运行了命令或测试。使用中文，仅输出一个 JSON 对象，无 Markdown。\n' +
    JSON.stringify(context) + '\n' + task
}

export function prepareTurn(job: Job, role: number, engine: string, name: string, direct: boolean): AgentTurn {
  const member = job.space.roles[role]
  const step = job.steps.find(s => !s.result)
  const question = job.chat?.text
  // Never resume a writable project session for a private question, or reuse a
  // worker thread after its file allocation changes.
  const scope = direct ? 'project' : role === 0 ? 'lead' : question ? 'chat' :
    JSON.stringify(step?.fileIds?.slice().sort((a,b) => a - b) ?? 'all')
  const history = (job.turns ?? []).filter(t => t.role === role && t.scope === scope)
  const last = history.at(-1)
  const thread = engine === 'codex' && last?.engine === engine ? last.thread : undefined
  const model = engine === 'codex' || engine === 'agy' ? job.models?.[engine] : undefined
  const prompt = question ?
    '这是用户单独向你提问。直接用中文回答，无需任务 JSON，禁止执行工具或修改文件。\n' +
    JSON.stringify({ 角色: member.name, 职责: member.prompt, 技能: member.skill, 规则: job.space.rules,
      记忆: job.space.memory, 任务: job.goal, 本人交付: job.steps.filter(s => s.role === role && s.result).map(s => s.result),
      问题: question }) : agentPrompt(job, role)
  const request = question ?? (job.stage === 'executing' ? step?.contextRequest || step?.task : job.goal) ?? job.goal
  const turn: AgentTurn = { at: Date.now(), role, engine, name, model, scope, thread, prompt, question, request }
  const retry = last?.error ? '上次调用未完成，请基于已有进度继续，避免重复操作。' + last.error.slice(0, 500) + '\n' : ''
  turn.prompt = retry + prompt
  if (!thread && history.length) {
    const context = history.slice(-8).map(t => ({
      请求: t.request.slice(-1500), 回复: t.answer?.slice(0, 2500)
    }))
    turn.prompt = '本角色历史记录，仅供参考，以本轮要求和快照为准。\n' + JSON.stringify(context) + '\n本轮请求\n' + turn.prompt
  }
  return turn
}

export function receive(job: Job, raw: string) {
  let data
  try {
    data = JSON.parse(raw.trim().replace(/^\x60{3}(?:json)?\s*/i, '').replace(/\s*\x60{3}$/, ''))
  } catch {
    if (job.stage === 'executing' && job.directProject != null && raw.trim()) {
      data = { result: raw.trim() }
    } else {
      throw Error('Agent 未返回有效 JSON，请重试。' + raw.slice(0, 180))
    }
  }
  if (job.stage === 'planning') {
    if (data.question) {
      job.messages.push('主 Agent · ' + required(data.question, '问题'))
      job.phase = 'question'
      return
    }
    const steps = validatePlan(job, data.steps)
    job.plan = required(data.plan, '方案')
    job.steps = steps
    job.stage = 'executing'
    job.phase = job.mode === 'auto' ? 'executing' : 'approval'
    return
  }
  if (job.stage === 'executing') {
    const step = job.steps.find(s => !s.result)!
    if (step.contextRequest) {
      if (data.denied) {
        const reason = required(data.denied, '拒绝原因')
        job.messages.push('主 Agent · 无法补充上下文 · ' + reason)
        delete step.contextRequest
        throw Error('无法补充上下文，请补充说明或重新规划。' + reason)
      }
      const extra = allocation(job, data, job.steps.indexOf(step))
      if (step.fileIds) step.fileIds = [...new Set([...step.fileIds, ...extra.fileIds])]
      step.dependsOn = [...new Set([...(step.dependsOn ?? []), ...extra.dependsOn])]
      step.brief = [step.brief, extra.brief].filter(Boolean).join('\n')
      delete step.contextRequest
      job.messages.push('主 Agent · 已补充第 ' + (job.steps.indexOf(step) + 1) + ' 步上下文')
      return
    }
    if (data.contextRequest !== undefined) {
      if (data.result != null || data.edits?.length || data.messages?.length) throw Error('申请上下文时不能提交结果')
      if ((step.requests ?? 0) >= 2) throw Error('本步骤已申请两次上下文，请补充说明或重新规划')
      step.contextRequest = required(data.contextRequest, '上下文申请')
      step.requests = (step.requests ?? 0) + 1
      job.messages.push(job.space.roles[step.role].name + ' · 申请上下文 · ' + step.contextRequest)
      return
    }
    const result = required(data.result, '执行结果')
    const sender = job.space.roles[step.role]
    const messages = data.messages ?? []
    if (!Array.isArray(messages) || messages.length > 8) throw Error('交接消息格式错误')
    const handoff = messages.map(({ to, text }) => {
      if (!Number.isInteger(to) || !job.space.roles[to]) throw Error('交接角色无效')
      return { to, text: required(text, '交接内容') }
    })
    const edits = data.edits ?? []
    if (!Array.isArray(edits)) throw Error('文件变更格式错误')
    const pending = new Map<number, string>()
    for (const { id, content } of edits) {
      const source = job.sources[id]
      if (job.directProject != null || !job.write || sender.readOnly || !Number.isInteger(id) || !source || pending.has(id) ||
        (step.fileIds && !step.fileIds.includes(id)) ||
        /(^|[\\/])AGENTS\.md$/i.test(source.path) || typeof content !== 'string' ||
        !content.trim() || content.includes('\0') || Buffer.byteLength(content) > 120000) {
        throw Error('变更越权、重复或内容无效，已拦截')
      }
      pending.set(id, content)
    }
    pending.forEach((content, id) => { job.sources[id].content = content })
    step.result = result
    step.handoffs = handoff
    job.messages.push(sender.name + ' · ' + result, ...handoff.map(({ to, text }) =>
      sender.name + ' 发给 ' + job.space.roles[to].name + ' · ' + text))
    job.stage = job.steps.every(s => s.result) ? 'reviewing' : 'executing'
    job.phase = job.mode === 'manual' ? 'checkpoint' : job.stage
    return
  }
  const review = required(data.review, '复核意见')
  if (typeof data.pass !== 'boolean') throw Error('缺少复核结论')
  const repairs = !data.pass && job.revisions < 2 && data.steps?.length ? validatePlan(job, data.steps) : undefined
  job.review = review
  job.messages.push('主 Agent · ' + job.review)
  if (repairs) {
    job.steps.push(...repairs)
    job.revisions++
    job.stage = 'executing'
    job.phase = job.mode === 'manual' ? 'approval' : 'executing'
    return
  }
  const changed = job.sources.some(s => s.content !== (s.original ?? ''))
  job.phase = data.pass && job.mode === 'auto' && (!changed || job.autoApply) ? 'done' : 'acceptance'
  if (!data.pass) job.review = '复核未通过 · ' + job.review
}

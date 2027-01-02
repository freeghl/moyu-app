export interface AgentEngine {
  id: string
  name: string
  kind: 'cli' | 'http' | 'api'
  command: string
  args: string[]
  input: 'stdin' | 'argument' | 'agy'
  env: string[]
  profile: string
  body: string
  output: 'text' | 'json' | 'stream'
  field: string
}

export interface EngineOption {
  id: string
  name: string
  cli: boolean
  available: boolean
}

export interface AgentModel {
  id: string
  name: string
  efforts: string[]
  default?: boolean
}

export interface ModelChoice {
  model: string
  effort?: string
}

export interface AgentRole {
  choice?: ModelChoice
  backup?: string
  name: string
  engine: string
  prompt: string
  readOnly?: boolean
}

export interface AgentTeam {
  id: string
  name: string
  hasLead?: boolean
  roles: AgentRole[]
}

export interface TeamOrder {
  id: string
  task?: string
}

export interface TeamGroup extends TeamOrder {
  name: string
  lead?: number
  workers: number[]
}

export type AccessMode = 'direct' | 'preview' | 'readonly'
export type DispatchMode = 'direct' | 'commander'

export interface AgentExecutionDefaults {
  mode: 'manual' | 'review' | 'auto'
  access: AccessMode
  dispatchMode: DispatchMode
  autoApply: boolean
  trustDirect: boolean
  commander: string
  commanderChoice?: ModelChoice
  difficulty: Difficulty | 'auto' | 'default'
}

export interface AgentGitDefaults {
  newBranch: boolean
  branchPrefix: string
  autoCommit: boolean
  commitTemplate: string
  excludeTests: boolean
}

export interface AgentDefaults {
  execution: AgentExecutionDefaults
  git: AgentGitDefaults
  defaultTeams: string[]
  globalRules: string
  quickChat?: {
    team?: string
    role?: number
    engine?: string
    difficulty?: Difficulty | 'auto' | 'default'
    direct?: boolean
  }
}

export interface WorkspaceOverrides {
  useCustomExecution?: boolean
  execution?: Partial<AgentExecutionDefaults>
  useCustomGit?: boolean
  git?: Partial<AgentGitDefaults>
}

export interface Workspace {
  id: string
  name: string
  projects: string[]
  roles: AgentRole[]
  rules: string
  memory: string
  overrides?: WorkspaceOverrides
}

export interface GitTask {
  project: number
  branch?: string
  baseBranch?: string
  autoSwitched?: boolean
  message?: string
  paths?: string[]
  excludeTests?: boolean
}

export interface GitInfo {
  branch: string
  head: string
  remote: string
  target: string
  upstream: boolean
  local: string[]
  tracking: string[]
  files: { path: string; status: string }[]
}

export interface GitRequest {
  action: 'inspect' | 'fetch' | 'pull' | 'push' | 'create' | 'switch' | 'track' | 'diff' | 'commit'
  spaceId: string
  path: string
  expected?: Pick<GitInfo, 'branch' | 'head' | 'remote' | 'target'>
  name?: string
  files?: string[]
  message?: string
}

export type Difficulty = 'simple' | 'normal' | 'complex'

export interface AgentImage {
  path: string
  mime: string
}

export interface Mission {
  images?: AgentImage[]
  dispatchMode?: DispatchMode
  commanderChoice?: ModelChoice
  commander?: string
  orders?: TeamOrder[]
  difficulty?: Difficulty
  models?: Partial<Record<SubscriptionProvider, string>>
  chatTeam?: string
  chatRole?: number
  chatEngine?: string
  chatChoice?: ModelChoice | null
  gitTask?: GitTask
  parallelMobileSession?: boolean
  directProject?: number
  space: Workspace
  goal: string
  mode: 'manual' | 'review' | 'auto'
  files: string[][]
  write: boolean
  autoApply: boolean
}

export interface Source {
  project: number
  path: string
  original: string | null
  content: string
}

export interface Step {
  task: string
  role: number
  fileIds?: number[]
  dependsOn?: number[]
  brief?: string
  handoffs?: { to: number; text: string }[]
  contextRequest?: string
  requests?: number
  result?: string
  status?: 'pending' | 'running' | 'done' | 'failed'
  error?: string
}

export type Phase = 'queued' | 'chatting' | 'chatReady' | 'planning' | 'question' | 'approval' | 'executing' | 'checkpoint' |
  'reviewing' | 'acceptance' | 'paused' | 'failed' | 'done' | 'cancelled'

export interface AgentCall {
  at: number
  spaceId: string
  jobId: string
  role: number
  name: string
  engine: string
  engineName: string
  input?: number
  output?: number
  total?: number
}

export interface ProjectGit {
  path: string
  error?: string
  branch?: string
  upstream?: string
  ahead?: number
  behind?: number
  added?: number
  changed?: number
  deleted?: number
  conflicts?: number
  head?: string
  commit?: string
}

export interface AgentTurn {
  role: number
  at: number
  engine: string
  name: string
  model?: string
  scope: string
  request: string
  thread?: string
  prompt: string
  question?: string
  answer?: string
  error?: string
  stepIndex?: number
}

export interface Job extends Mission {
  pendingChats?: { role: number; text: string; images?: AgentImage[] }[]
  groups?: TeamGroup[]
  dispatch?: (Step & { workers?: Step[] })[]
  turns?: AgentTurn[]
  chat?: { role: number; text: string; images?: AgentImage[]; previous: Phase; error: string }
  git?: ProjectGit[]
  engines?: AgentEngine[]
  output?: string
  activeSteps?: number[]
  stepOutputs?: Record<number, string>
  id: string
  version: number
  phase: Phase
  stage: 'planning' | 'executing' | 'reviewing'
  sources: Source[]
  steps: Step[]
  plan: string
  review: string
  messages: string[]
  logs: string[]
  error: string
  created: number
  revisions: number
}

export type Action = 'backup' | 'chat' | 'set-model' | 'continue' | 'cancel' | 'pause' | 'revise' | 'accept' | 'remove'
export interface Decision {
  parallelMobileSession?: boolean
  images?: AgentImage[]
  role?: number
  engine?: string
  choice?: ModelChoice | null
  engines?: string[]
  id: string
  version: number
  action: Action
  note?: string
  assignments?: Step[]
}

export interface AgentState {
  teams?: AgentTeam[]
  calls?: AgentCall[]
  defaults?: AgentDefaults
  engines: AgentEngine[]
  spaces: Workspace[]
  jobs: Job[]
  available: string[]
}

export type SubscriptionProvider = 'codex' | 'agy'
export interface SubscriptionItem {
  id: SubscriptionProvider
  name: string
  loading: boolean
  catalog?: AgentModel[]
  data?: AgentSubscription
  updated?: string
}

export interface AgentQuotaWindow {
  label: string
  remaining: number
  resetsAt?: number
  group?: string
  models?: string[]
}

export interface AgentSubscription {
  models?: string[]
  plan?: string
  windows: AgentQuotaWindow[]
  error?: string
}

export interface AgentCliStatus {
  version?: string
  loggedIn?: boolean
  models?: string[]
}

export type TaskNotifyStatus =
  | 'done'
  | 'failed'
  | 'acceptance'
  | 'approval'
  | 'checkpoint'
  | 'question'
  | 'chat'

export interface TaskNotifyPayload {
  title: string
  body: string
  taskId: string
  status: TaskNotifyStatus
  spaceId?: string
  isChat?: boolean
  at?: number
}

export interface AgentAPI {
  mobile(command: import('./agentMobile').MobileCommand): Promise<import('./agentMobile').MobileStatus>
  catalog(id: string): Promise<{ models: AgentModel[]; status?: AgentCliStatus; subscription?: AgentSubscription }>
  cliStatus(id: string): Promise<AgentCliStatus>
  subscription(provider: SubscriptionProvider): Promise<AgentSubscription>
  gitAction(input: GitRequest): Promise<{ info: GitInfo; diff?: string }>
  git(spaceId: string): Promise<ProjectGit[]>
  configure(action: 'save' | 'remove' | 'scan' | 'test' | 'export' | 'import', engine?: AgentEngine): Promise<string | AgentEngine>
  load(): Promise<AgentState>
  pick(kind: 'project' | 'files' | 'program', root?: string): Promise<string[]>
  team(action: 'save' | 'remove', team: AgentTeam): Promise<void>
  save(space: Workspace): Promise<void>
  saveDefaults(defaults: AgentDefaults): Promise<void>
  start(mission: Mission): Promise<string>
  decide(input: Decision): Promise<void>
  onChange(fn: (state: AgentState) => void): () => void
  onOutput(fn: (chunk: { id: string; output: string; stepIndex?: number; stepOutput?: string }) => void): () => void
  onTaskNotify(fn: (payload: TaskNotifyPayload) => void): () => void
}

export function createDefaultAgentDefaults(): AgentDefaults {
  return {
    execution: {
      mode: 'review',
      access: 'preview',
      dispatchMode: 'direct',
      autoApply: false,
      trustDirect: false,
      commander: '',
      difficulty: 'auto'
    },
    git: {
      newBranch: false,
      branchPrefix: 'agent/',
      autoCommit: false,
      commitTemplate: 'chore(agent): {goal}',
      excludeTests: true
    },
    defaultTeams: [],
    globalRules: ''
  }
}

export function normalizeAgentDefaults(input?: Partial<AgentDefaults>): AgentDefaults {
  const base = createDefaultAgentDefaults()
  if (!input) return base
  return {
    execution: {
      ...base.execution,
      ...input.execution,
      mode: ['manual', 'review', 'auto'].includes(input.execution?.mode ?? '')
        ? input.execution!.mode!
        : base.execution.mode,
      access: ['direct', 'preview', 'readonly'].includes(input.execution?.access ?? '')
        ? input.execution!.access!
        : base.execution.access,
      dispatchMode: input.execution?.dispatchMode === 'commander' || input.execution?.dispatchMode === 'direct'
        ? input.execution.dispatchMode
        : base.execution.dispatchMode,
      autoApply: Boolean(input.execution?.autoApply),
      trustDirect: Boolean(input.execution?.trustDirect),
      commander: typeof input.execution?.commander === 'string' ? input.execution.commander : '',
      commanderChoice: input.execution?.commanderChoice,
      difficulty: ['simple', 'normal', 'complex', 'auto', 'default'].includes(input.execution?.difficulty ?? '')
        ? input.execution!.difficulty!
        : base.execution.difficulty
    },
    git: {
      ...base.git,
      ...input.git,
      newBranch: Boolean(input.git?.newBranch),
      branchPrefix: normalizeBranchPrefix(input.git?.branchPrefix),
      autoCommit: Boolean(input.git?.autoCommit),
      commitTemplate: typeof input.git?.commitTemplate === 'string'
        ? input.git.commitTemplate
        : base.git.commitTemplate,
      excludeTests: input.git?.excludeTests !== false
    },
    defaultTeams: Array.isArray(input.defaultTeams)
      ? [...new Set(input.defaultTeams.filter((id): id is string => typeof id === 'string' && Boolean(id)))]
      : [],
    globalRules: typeof input.globalRules === 'string' ? input.globalRules : '',
    quickChat: input.quickChat ? { ...input.quickChat } : undefined
  }
}

export function resolveWorkspaceDefaults(
  defaults: AgentDefaults,
  space?: Workspace
): { execution: AgentExecutionDefaults; git: AgentGitDefaults } {
  const normalized = normalizeAgentDefaults(defaults)
  const overrides = space?.overrides
  return {
    execution: overrides?.useCustomExecution && overrides.execution
      ? { ...normalized.execution, ...overrides.execution }
      : { ...normalized.execution },
    git: overrides?.useCustomGit && overrides.git
      ? {
          ...normalized.git,
          ...overrides.git,
          branchPrefix: normalizeBranchPrefix(overrides.git.branchPrefix ?? normalized.git.branchPrefix),
          excludeTests: overrides.git.excludeTests !== undefined
            ? overrides.git.excludeTests !== false
            : normalized.git.excludeTests
        }
      : { ...normalized.git }
  }
}

export function normalizeBranchPrefix(prefix?: string): string {
  const cleaned = (prefix ?? '').replace(/\s+/g, '').trim()
  if (!cleaned) return 'agent/'
  return cleaned.endsWith('/') || cleaned.endsWith('-') ? cleaned : cleaned + '/'
}

export function formatCommitMessage(template: string | undefined, goal: string): string {
  const summary = goal.replace(/\s+/g, ' ').trim().slice(0, 50) || 'agent task'
  const tpl = (template ?? '').trim() || 'chore(agent): {goal}'
  if (tpl.includes('{goal}')) return tpl.replaceAll('{goal}', summary)
  return `${tpl} ${summary}`.trim()
}

export function hasTopCommander(job: Pick<Job, 'dispatchMode' | 'chatRole'>): boolean {
  if (job.chatRole != null) return false
  return job.dispatchMode !== 'direct'
}

export function hasJobLead(job: Pick<Job, 'dispatchMode' | 'groups' | 'chatRole'>): boolean {
  if (job.chatRole != null) return false
  if (job.dispatchMode !== 'direct') return true
  return Boolean(job.groups?.length === 1 && job.groups[0].lead === 0)
}

export function isWorkerRole(
  job: Pick<Job, 'dispatchMode' | 'groups' | 'chatRole' | 'space'>,
  role: number
): boolean {
  if (job.chatRole != null || !job.space.roles[role]) return false
  if (job.groups?.length) return job.groups.some(g => g.workers.includes(role))
  return hasJobLead(job) ? role > 0 : true
}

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
  name: string
  engine: string
  prompt: string
  skill: string
  readOnly?: boolean
}

export interface AgentTeam {
  id: string
  name: string
  roles: AgentRole[]
}

export interface TeamOrder {
  id: string
  task?: string
}

export interface TeamGroup extends TeamOrder {
  name: string
  lead: number
  workers: number[]
}

export interface Workspace {
  id: string
  name: string
  projects: string[]
  roles: AgentRole[]
  rules: string
  memory: string
}

export interface GitTask {
  project: number
  branch?: string
  message?: string
  paths?: string[]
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

export interface Mission {
  commanderChoice?: ModelChoice
  commander?: string
  orders?: TeamOrder[]
  gitTask?: GitTask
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
}

export type Phase = 'planning' | 'question' | 'approval' | 'executing' | 'checkpoint' |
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

export interface Job extends Mission {
  groups?: TeamGroup[]
  dispatch?: (Step & { workers?: Step[] })[]
  git?: ProjectGit[]
  engines?: AgentEngine[]
  output?: string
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

export type Action = 'continue' | 'cancel' | 'pause' | 'revise' | 'accept' | 'remove'
export interface Decision {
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
  engines: AgentEngine[]
  spaces: Workspace[]
  jobs: Job[]
  available: string[]
}

export type SubscriptionProvider = 'codex' | 'agy'
export interface AgentSubscription {
  models?: string[]
  plan?: string
  windows: { label: string; remaining: number; resetsAt?: number }[]
  error?: string
}

export interface AgentCliStatus {
  version?: string
  loggedIn?: boolean
  models?: string[]
}

export interface AgentAPI {
  catalog(id: string): Promise<{ models: AgentModel[]; status?: AgentCliStatus; subscription?: AgentSubscription }>
  cliStatus(id: string): Promise<AgentCliStatus>
  subscription(provider: SubscriptionProvider): Promise<AgentSubscription>
  gitAction(input: GitRequest): Promise<{ info: GitInfo; diff?: string }>
  git(spaceId: string): Promise<ProjectGit[]>
  configure(action: 'save' | 'remove' | 'scan' | 'test' | 'export' | 'import', engine?: AgentEngine): Promise<string | AgentEngine>
  load(): Promise<AgentState>
  pick(kind: 'project' | 'files' | 'skill' | 'program', root?: string): Promise<string[]>
  team(action: 'save' | 'remove', team: AgentTeam): Promise<void>
  save(space: Workspace): Promise<void>
  start(mission: Mission): Promise<string>
  decide(input: Decision): Promise<void>
  onChange(fn: (state: AgentState) => void): () => void
  onOutput(fn: (chunk: { id: string; output: string }) => void): () => void
}

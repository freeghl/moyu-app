export interface AgentRole {
  name: string
  engine: string
  prompt: string
  skill: string
  readOnly?: boolean
}

export interface Workspace {
  id: string
  name: string
  projects: string[]
  roles: AgentRole[]
  rules: string
  memory: string
}

export interface Mission {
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
  result?: string
}

export type Phase = 'planning' | 'question' | 'approval' | 'executing' | 'checkpoint' |
  'reviewing' | 'acceptance' | 'paused' | 'failed' | 'done' | 'cancelled'

export interface Job extends Mission {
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
  id: string
  version: number
  action: Action
  note?: string
  assignments?: Step[]
}

export interface AgentState {
  spaces: Workspace[]
  jobs: Job[]
  available: string[]
}

export interface AgentAPI {
  load(): Promise<AgentState>
  pick(kind: 'project' | 'files' | 'skill', root?: string): Promise<string[]>
  save(space: Workspace): Promise<void>
  start(mission: Mission): Promise<string>
  decide(input: Decision): Promise<void>
  onChange(fn: (state: AgentState) => void): () => void
}

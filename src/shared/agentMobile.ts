import type { AgentModel, AgentTurn, Job, ModelChoice, SubscriptionProvider } from './agent'

export type MobileTunnelProvider = 'none' | 'sakurafrp' | 'ngrok' | 'custom' | 'frp' | 'devtunnel' | 'cloudflare'
export type MobileTunnelPhase = 'idle' | 'installing' | 'starting' | 'running' | 'error'

export interface MobileTunnelLogin {
  url: string
  code: string
}

export interface MobileFrpConfig {
  serverAddr: string
  serverPort: number
  token: string
  remotePort: number
  publicUrl: string
}

export interface MobileTunnelCheckItem {
  key: 'local' | 'process' | 'public'
  label: string
  ok: boolean
  detail: string
  latencyMs?: number
}

export interface MobileTunnelCheckResult {
  ok: boolean
  checking: boolean
  checkedAt: number
  targetUrl: string
  latencyMs?: number
  summary: string
  hint?: string
  items: MobileTunnelCheckItem[]
}

export interface MobileTunnelStatus {
  provider: MobileTunnelProvider
  phase: MobileTunnelPhase
  publicUrl: string
  customUrl: string
  sakuraToken: string
  sakuraTunnelId: string
  ngrokToken: string
  ngrokDomain: string
  frp: MobileFrpConfig
  autoStart: boolean
  error: string
  note: string
  binaries: {
    sakurafrp: boolean
    ngrok: boolean
    frpc: boolean
    cloudflare: boolean
    devtunnel: boolean
  }
  devtunnelAccount: string
  login?: MobileTunnelLogin
  check?: MobileTunnelCheckResult
}

type Option = { id: string; name: string }
export interface MobileSpaceOption extends Option {
  projects: string[]
}
export interface MobileEngineOption extends Option {
  cli?: boolean
  supportsModel?: boolean
}
export interface MobileTeamOption extends Option {
  roles: string[]
  hasLead?: boolean
  roleEngines?: string[]
  roleChoices?: (ModelChoice | undefined)[]
  roleReadOnly?: boolean[]
}
export type MobileCommand =
  | { action: 'status' | 'stop' | 'refresh' }
  | { action: 'start'; host: string; spaces: string[]; engines: MobileEngineOption[] }
  | { action: 'approve' | 'revoke'; id: string }
  | { action: 'rename'; id: string; name: string }
  | { action: 'set-auto-start'; enabled: boolean }
  | {
      action: 'tunnel-set-config'
      provider: MobileTunnelProvider
      customUrl?: string
      sakuraToken?: string
      sakuraTunnelId?: string
      ngrokToken?: string
      ngrokDomain?: string
      frp?: Partial<MobileFrpConfig>
      autoStart?: boolean
    }
  | { action: 'tunnel-install'; provider: 'sakurafrp' | 'ngrok' | 'frpc' | 'cloudflare' | 'devtunnel' }
  | { action: 'tunnel-login-start' }
  | { action: 'tunnel-login-cancel' }
  | { action: 'tunnel-open-login' }
  | { action: 'tunnel-open-sakura' }
  | { action: 'tunnel-open-ngrok' }
  | {
      action: 'tunnel-start'
      provider?: MobileTunnelProvider
      customUrl?: string
      sakuraToken?: string
      sakuraTunnelId?: string
      ngrokToken?: string
      ngrokDomain?: string
      frp?: Partial<MobileFrpConfig>
    }
  | { action: 'tunnel-stop' }
  | { action: 'tunnel-check' }

export interface MobileDeviceInfo {
  id: string
  ip: string
  name: string
  platform: string
  pending: boolean
  online: boolean
  lastSeen: number
  pairedAt?: number
  customName?: boolean
}

export interface MobileStatus {
  hosts: Option[]
  hostId: string
  hostName: string
  url: string
  publicUrl: string
  pair: string
  pairCode: string
  expires: number
  spaces: string[]
  lastHost: string
  lastSpaces: string[]
  autoStart: boolean
  tunnel: MobileTunnelStatus
  devices: MobileDeviceInfo[]
}

export type MobileJob = Pick<Job, 'id' | 'phase' | 'chatRole' | 'goal' | 'created'> & {
  space: string
  directProject?: number
  projectPath?: string
  stepsTotal?: number
  stepsDone?: number
  stepsRunning?: number
  stepsFailed?: number
}
export interface MobileQuotaWindow {
  label: string
  remaining: number
  resetsAt?: number
  group?: string
  models?: string[]
}

export interface MobileSubscriptionQuota {
  id: SubscriptionProvider
  name: string
  plan?: string
  windows: MobileQuotaWindow[]
  error?: string
  loading?: boolean
  updatedAt?: number
}

export interface MobileState {
  spaces: MobileSpaceOption[]
  teams: MobileTeamOption[]
  engines: MobileEngineOption[]
  jobs: MobileJob[]
  subscriptions?: MobileSubscriptionQuota[]
  catalogs?: Record<string, AgentModel[]>
  catalogLoading?: Record<string, boolean>
}
export interface MobileStep {
  task: string
  role: number
  result?: string
  status?: 'pending' | 'running' | 'done' | 'failed'
  error?: string
  dependsOn?: number[]
}
export interface MobileDetail
  extends Pick<Job, 'id' | 'goal' | 'output' | 'error' | 'pendingChats' | 'messages' | 'plan' | 'review' | 'phase' | 'version' | 'stage' | 'chatRole' | 'activeSteps' | 'stepOutputs'> {
  roles: string[]
  roleEngines?: string[]
  roleChoices?: (ModelChoice | undefined)[]
  roleReadOnly?: boolean[]
  directProject?: number
  projectPath?: string
  steps: MobileStep[]
  turns: Pick<AgentTurn, 'role' | 'name' | 'engine' | 'model' | 'question' | 'answer' | 'error' | 'request' | 'at' | 'stepIndex'>[]
}
export interface MobileAttachment {
  id: string
  name: string
  size: number
  mime: string
  isText?: boolean
}
export interface MobileSend {
  parallelSession?: boolean
  type: 'send'
  job: string
  space: string
  team: string
  engine: string
  choice?: ModelChoice | null
  task: boolean
  role: number
  text: string
  directProject?: number
  mode?: 'review' | 'auto'
  attachments?: MobileAttachment[]
}
export interface MobileSetModel {
  type: 'model:set'
  job: string
  role: number
  engine?: string
  choice?: ModelChoice | null
}
export type MobileDecideAction = 'continue' | 'revise' | 'pause' | 'cancel' | 'accept'
export interface MobileDecide {
  type: 'decide'
  job: string
  version: number
  action: MobileDecideAction
  note?: string
}

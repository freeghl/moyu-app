import type { AgentTurn, Job } from './agent'

type Option = { id: string; name: string }
export type MobileCommand =
  | { action: 'status' | 'stop' | 'refresh' }
  | { action: 'start'; host: string; spaces: string[]; engines: Option[] }
  | { action: 'approve' | 'revoke'; id: string }
  | { action: 'rename'; id: string; name: string }
  | { action: 'set-auto-start'; enabled: boolean }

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
  pair: string
  pairCode: string
  expires: number
  spaces: string[]
  lastHost: string
  lastSpaces: string[]
  autoStart: boolean
  devices: MobileDeviceInfo[]
}

export type MobileJob = Pick<Job, 'id' | 'phase' | 'chatRole' | 'goal' | 'created'> & { space: string }
export interface MobileState {
  spaces: Option[]
  teams: (Option & { roles: string[] })[]
  engines: Option[]
  jobs: MobileJob[]
}
export interface MobileStep {
  task: string
  role: number
  result?: string
}
export interface MobileDetail
  extends Pick<Job, 'id' | 'goal' | 'output' | 'error' | 'pendingChats' | 'messages' | 'plan' | 'review' | 'phase' | 'version' | 'stage' | 'chatRole'> {
  roles: string[]
  steps: MobileStep[]
  turns: Pick<AgentTurn, 'role' | 'name' | 'question' | 'answer' | 'error' | 'request'>[]
}
export interface MobileSend {
  type: 'send'
  job: string
  space: string
  team: string
  engine: string
  task: boolean
  role: number
  text: string
}
export type MobileDecideAction = 'continue' | 'revise' | 'pause' | 'cancel' | 'accept'
export interface MobileDecide {
  type: 'decide'
  job: string
  version: number
  action: MobileDecideAction
  note?: string
}

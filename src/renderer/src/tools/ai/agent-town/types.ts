export type TownSelectionKind = 'building' | 'team'

export interface TownSelection {
  kind: TownSelectionKind
  id: string
}

export type TownBuildingHighlightKind = 'new' | 'upgraded'

export interface TownNotice {
  id: number
  kind: 'info' | 'success' | 'warning' | 'error'
  text: string
}

export interface TownStatusMeta {
  label: string
  fallbackActivity: string
  color: string
  bg: string
  border: string
  dotClass: string
  pulse: boolean
}

export interface TownStyleMeta {
  label: string
  bgGradient: string
  borderColor: string
  accentColor: string
  roofColor: string
}

export interface TownLogMeta {
  label: string
  icon: string
  color: string
}

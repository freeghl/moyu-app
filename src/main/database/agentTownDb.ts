import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { app } from 'electron'
import initSqlJs, { type Database, type SqlJsStatic } from 'sql.js'
import type { AgentState } from '../../shared/agent'
import {
  DEFAULT_TOWN_ECONOMY,
  DEFAULT_TOWN_GRID,
  DEFAULT_TOWN_SIMULATION,
  type TownBuilding,
  type TownChatRecord,
  type TownEconomyConfig,
  type TownExchangeCursor,
  type TownExchangeRecord,
  type TownGridSize,
  type TownLogEntry,
  type TownLogFilter,
  type TownLogListResult,
  type TownSimulationConfig,
  type TownTeam
} from '../../shared/agentTown'

export interface TownPersistedMeta {
  version: number
  grid: TownGridSize
  economy: TownEconomyConfig
  simulation: TownSimulationConfig
  cursor: TownExchangeCursor
  lastSyncAt: number
  lastTickAt?: number
  tickCount: number
  townDay: number
  ticksInCurrentDay: number
  updatedAt: number
}

export interface TownPersistedData {
  meta: TownPersistedMeta
  teams: TownTeam[]
  buildings: TownBuilding[]
  logs: TownLogEntry[]
  chats: TownChatRecord[]
  exchanges: TownExchangeRecord[]
}

const DEFAULT_CURSOR: TownExchangeCursor = {
  lastProcessedAt: 0,
  processedKeys: [],
  teamCarryoverTokens: {}
}

let sqlPromise: Promise<SqlJsStatic> | undefined

function getSql(): Promise<SqlJsStatic> {
  sqlPromise ??= initSqlJs({
    locateFile: (file) => join(dirname(require.resolve('sql.js')), file)
  })
  return sqlPromise
}

function safeJsonParse<T>(raw: unknown, fallback: T): T {
  if (typeof raw !== 'string') return fallback
  try {
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

export function createDefaultTownMeta(): TownPersistedMeta {
  return {
    version: 3,
    grid: { ...DEFAULT_TOWN_GRID },
    economy: { ...DEFAULT_TOWN_ECONOMY },
    simulation: { ...DEFAULT_TOWN_SIMULATION },
    cursor: {
      lastProcessedAt: 0,
      processedKeys: [],
      teamCarryoverTokens: {}
    },
    lastSyncAt: 0,
    tickCount: 0,
    townDay: 1,
    ticksInCurrentDay: 0,
    updatedAt: Date.now()
  }
}

/**
 * 以只读方式从磁盘读取 Agent 工作台最新状态。
 * 与 agent-workbench.sqlite 解耦，避免并发写冲突。
 */
export async function readWorkbenchStateFromDisk(): Promise<AgentState | null> {
  const workbenchPath = join(app.getPath('userData'), 'agent-workbench.sqlite')
  if (!existsSync(workbenchPath)) return null

  try {
    const SQL = await getSql()
    const buffer = readFileSync(workbenchPath)
    const db = new SQL.Database(buffer)
    try {
      const result = db.exec('SELECT payload FROM workspace_state WHERE id = 1')
      const raw = result[0]?.values[0]?.[0]
      if (!raw) return null
      return JSON.parse(String(raw)) as AgentState
    } finally {
      db.close()
    }
  } catch {
    return null
  }
}

export class AgentTownDb {
  private readonly dbPath: string
  private db: Database
  private persistTimer?: ReturnType<typeof setTimeout>
  private dirty = false
  private closed = false

  private constructor(dbPath: string, db: Database) {
    this.dbPath = dbPath
    this.db = db
    this.initSchema()
  }

  static async open(customPath?: string): Promise<AgentTownDb> {
    const dbPath = customPath ?? join(app.getPath('userData'), 'agent-town.sqlite')
    const dir = dirname(dbPath)
    if (!existsSync(dir)) {
      mkdirSync(dir, { recursive: true })
    }
    const SQL = await getSql()
    const db = new SQL.Database(existsSync(dbPath) ? readFileSync(dbPath) : undefined)
    return new AgentTownDb(dbPath, db)
  }

  private initSchema(): void {
    this.db.run(`
      CREATE TABLE IF NOT EXISTS town_meta (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS town_teams (
        id TEXT PRIMARY KEY,
        payload TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS town_buildings (
        id TEXT PRIMARY KEY,
        payload TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS town_exchanges (
        idempotency_key TEXT PRIMARY KEY,
        created_at INTEGER NOT NULL,
        payload TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS town_logs (
        id TEXT PRIMARY KEY,
        type TEXT NOT NULL,
        actor_team_id TEXT NOT NULL,
        building_id TEXT,
        timestamp INTEGER NOT NULL,
        payload TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_town_logs_ts ON town_logs(timestamp DESC);
      CREATE INDEX IF NOT EXISTS idx_town_logs_type ON town_logs(type);
      CREATE INDEX IF NOT EXISTS idx_town_logs_team ON town_logs(actor_team_id);
      CREATE TABLE IF NOT EXISTS town_chats (
        id TEXT PRIMARY KEY,
        from_team_id TEXT NOT NULL,
        timestamp INTEGER NOT NULL,
        payload TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_town_chats_ts ON town_chats(timestamp DESC);
    `)
  }

  private getMetaValue<T>(key: string, fallback: T): T {
    const stmt = this.db.prepare('SELECT value FROM town_meta WHERE key = ?')
    try {
      stmt.bind([key])
      if (stmt.step()) {
        const row = stmt.get()
        return safeJsonParse<T>(row[0], fallback)
      }
      return fallback
    } finally {
      stmt.free()
    }
  }

  private setMetaValue(key: string, value: unknown): void {
    this.db.run('INSERT OR REPLACE INTO town_meta (key, value) VALUES (?, ?)', [
      key,
      JSON.stringify(value)
    ])
  }

  loadAll(): TownPersistedData {
    const defaults = createDefaultTownMeta()
    const meta: TownPersistedMeta = {
      version: this.getMetaValue<number>('version', defaults.version),
      grid: { ...DEFAULT_TOWN_GRID, ...this.getMetaValue<Partial<TownGridSize>>('grid', {}) },
      economy: {
        ...DEFAULT_TOWN_ECONOMY,
        ...this.getMetaValue<Partial<TownEconomyConfig>>('economy', {})
      },
      simulation: {
        ...DEFAULT_TOWN_SIMULATION,
        ...this.getMetaValue<Partial<TownSimulationConfig>>('simulation', {})
      },
      cursor: {
        ...DEFAULT_CURSOR,
        ...this.getMetaValue<Partial<TownExchangeCursor>>('cursor', {})
      },
      lastSyncAt: this.getMetaValue<number>('lastSyncAt', 0),
      lastTickAt: this.getMetaValue<number | undefined>('lastTickAt', undefined),
      tickCount: this.getMetaValue<number>('tickCount', 0),
      townDay: this.getMetaValue<number>('townDay', 1),
      ticksInCurrentDay: this.getMetaValue<number>('ticksInCurrentDay', 0),
      updatedAt: this.getMetaValue<number>('updatedAt', Date.now())
    }

    const teams = this.readPayloadList<TownTeam>('SELECT payload FROM town_teams')
    const buildings = this.readPayloadList<TownBuilding>('SELECT payload FROM town_buildings')
    const logs = this.readPayloadList<TownLogEntry>(
      'SELECT payload FROM town_logs ORDER BY timestamp DESC LIMIT 200'
    )
    const chats = this.readPayloadList<TownChatRecord>(
      'SELECT payload FROM town_chats ORDER BY timestamp DESC LIMIT 120'
    )
    const exchanges = this.readPayloadList<TownExchangeRecord>(
      'SELECT payload FROM town_exchanges ORDER BY created_at DESC LIMIT 200'
    )

    return { meta, teams, buildings, logs, chats, exchanges }
  }

  private readPayloadList<T>(sql: string): T[] {
    const rows = this.db.exec(sql)[0]?.values ?? []
    const items: T[] = []
    for (const row of rows) {
      const parsed = safeJsonParse<T | null>(row[0], null)
      if (parsed) items.push(parsed)
    }
    return items
  }

  saveMeta(meta: TownPersistedMeta, immediate = false): void {
    this.setMetaValue('version', meta.version)
    this.setMetaValue('grid', meta.grid)
    this.setMetaValue('economy', meta.economy)
    this.setMetaValue('simulation', meta.simulation)
    this.setMetaValue('cursor', meta.cursor)
    this.setMetaValue('lastSyncAt', meta.lastSyncAt)
    this.setMetaValue('lastTickAt', meta.lastTickAt ?? null)
    this.setMetaValue('tickCount', meta.tickCount)
    this.setMetaValue('townDay', meta.townDay)
    this.setMetaValue('ticksInCurrentDay', meta.ticksInCurrentDay)
    this.setMetaValue('updatedAt', meta.updatedAt)
    this.scheduleFlush(immediate)
  }

  upsertTeam(team: TownTeam, immediate = false): void {
    this.db.run('INSERT OR REPLACE INTO town_teams (id, payload) VALUES (?, ?)', [
      team.id,
      JSON.stringify(team)
    ])
    this.scheduleFlush(immediate)
  }

  upsertTeams(teams: TownTeam[], immediate = false): void {
    for (const team of teams) {
      this.db.run('INSERT OR REPLACE INTO town_teams (id, payload) VALUES (?, ?)', [
        team.id,
        JSON.stringify(team)
      ])
    }
    this.scheduleFlush(immediate)
  }

  upsertBuilding(building: TownBuilding, immediate = true): void {
    this.db.run('INSERT OR REPLACE INTO town_buildings (id, payload) VALUES (?, ?)', [
      building.id,
      JSON.stringify(building)
    ])
    this.scheduleFlush(immediate)
  }

  /**
   * 写入兑换流水，若 idempotency_key 已存在则忽略并返回 false（幂等防重）。
   */
  insertExchangeIfAbsent(record: TownExchangeRecord, immediate = false): boolean {
    const check = this.db.prepare('SELECT 1 FROM town_exchanges WHERE idempotency_key = ?')
    let exists = false
    try {
      check.bind([record.idempotencyKey])
      exists = check.step()
    } finally {
      check.free()
    }
    if (exists) return false

    this.db.run(
      'INSERT INTO town_exchanges (idempotency_key, created_at, payload) VALUES (?, ?, ?)',
      [record.idempotencyKey, record.createdAt, JSON.stringify(record)]
    )
    this.scheduleFlush(immediate)
    return true
  }

  hasExchangeKey(idempotencyKey: string): boolean {
    const stmt = this.db.prepare('SELECT 1 FROM town_exchanges WHERE idempotency_key = ?')
    try {
      stmt.bind([idempotencyKey])
      return stmt.step()
    } finally {
      stmt.free()
    }
  }

  insertLog(entry: TownLogEntry, immediate = false): void {
    this.db.run(
      'INSERT OR REPLACE INTO town_logs (id, type, actor_team_id, building_id, timestamp, payload) VALUES (?, ?, ?, ?, ?, ?)',
      [
        entry.id,
        entry.type,
        entry.actorTeamId,
        entry.buildingId ?? null,
        entry.timestamp,
        JSON.stringify(entry)
      ]
    )
    this.scheduleFlush(immediate)
  }

  upsertChat(chat: TownChatRecord, immediate = false): void {
    this.db.run(
      'INSERT OR REPLACE INTO town_chats (id, from_team_id, timestamp, payload) VALUES (?, ?, ?, ?)',
      [chat.id, chat.fromTeamId, chat.timestamp, JSON.stringify(chat)]
    )
    this.scheduleFlush(immediate)
  }

  queryLogs(filter: TownLogFilter = {}): TownLogListResult {
    const clauses: string[] = []
    const params: (string | number)[] = []

    if (filter.type) {
      clauses.push('type = ?')
      params.push(filter.type)
    }
    if (filter.teamId) {
      clauses.push('actor_team_id = ?')
      params.push(filter.teamId)
    }
    if (filter.buildingId) {
      clauses.push('building_id = ?')
      params.push(filter.buildingId)
    }

    const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : ''
    const limit = Math.min(Math.max(1, Math.floor(filter.limit ?? 50)), 500)
    const offset = Math.max(0, Math.floor(filter.offset ?? 0))

    const countStmt = this.db.prepare(`SELECT COUNT(1) FROM town_logs ${where}`)
    let total = 0
    try {
      countStmt.bind(params)
      if (countStmt.step()) {
        total = Number(countStmt.get()[0] ?? 0)
      }
    } finally {
      countStmt.free()
    }

    const listStmt = this.db.prepare(
      `SELECT payload FROM town_logs ${where} ORDER BY timestamp DESC LIMIT ? OFFSET ?`
    )
    const items: TownLogEntry[] = []
    try {
      listStmt.bind([...params, limit, offset])
      while (listStmt.step()) {
        const parsed = safeJsonParse<TownLogEntry | null>(listStmt.get()[0], null)
        if (parsed) items.push(parsed)
      }
    } finally {
      listStmt.free()
    }

    return { items, total }
  }

  countRows(table: 'town_logs' | 'town_chats' | 'town_exchanges'): number {
    const raw = this.db.exec(`SELECT COUNT(1) FROM ${table}`)[0]?.values[0]?.[0]
    return Number(raw ?? 0)
  }

  clearAll(keepConfig = false): void {
    const prevEconomy = keepConfig ? this.getMetaValue<TownEconomyConfig>('economy', { ...DEFAULT_TOWN_ECONOMY }) : undefined
    const prevSimulation = keepConfig
      ? this.getMetaValue<TownSimulationConfig>('simulation', { ...DEFAULT_TOWN_SIMULATION })
      : undefined

    this.db.run(`
      DELETE FROM town_teams;
      DELETE FROM town_buildings;
      DELETE FROM town_exchanges;
      DELETE FROM town_logs;
      DELETE FROM town_chats;
      DELETE FROM town_meta;
    `)

    const meta = createDefaultTownMeta()
    if (prevEconomy) meta.economy = prevEconomy
    if (prevSimulation) meta.simulation = prevSimulation
    this.saveMeta(meta, true)
  }

  scheduleFlush(immediate = false): void {
    if (this.closed) return
    this.dirty = true
    if (immediate) {
      this.flush()
      return
    }
    if (this.persistTimer) clearTimeout(this.persistTimer)
    this.persistTimer = setTimeout(() => this.flush(), 300)
  }

  flush(): void {
    if (this.closed) return
    if (this.persistTimer) {
      clearTimeout(this.persistTimer)
      this.persistTimer = undefined
    }
    if (!this.dirty) return
    const tempPath = `${this.dbPath}.tmp`
    writeFileSync(tempPath, this.db.export(), { mode: 0o600 })
    renameSync(tempPath, this.dbPath)
    this.dirty = false
  }

  close(): void {
    if (this.closed) return
    this.flush()
    this.closed = true
    this.db.close()
  }
}

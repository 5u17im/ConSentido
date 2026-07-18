import Database from 'better-sqlite3'
import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { getConfig } from './config.js'

export interface UserRow {
  id: string
  email: string
  stripe_customer_id: string | null
  plan: string
  analysis_count: number
  created_at: number
}

export interface AnalysisRow {
  id: string
  user_id: string
  doc_type: string
  result_json: string | null
  paid: number
  verdict: string | null
  risk_amount: number | null
  deadline: number | null
  doc_title: string | null
  created_at: number
}

function dbPathFromUrl(url: string): string {
  const prefix = 'sqlite://'
  if (url.startsWith(prefix)) return url.slice(prefix.length)
  return ':memory:'
}

let _db: Database.Database | null = null

export function getDb(): Database.Database {
  if (_db) return _db
  const cfg = getConfig()
  const path = cfg.env === 'test' ? ':memory:' : dbPathFromUrl(cfg.dbUrl)
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true })
  const db = new Database(path)
  db.pragma('journal_mode = WAL')
  db.pragma('foreign_keys = ON')
  migrate(db)
  _db = db
  return db
}

export function migrate(db: Database.Database): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      stripe_customer_id TEXT,
      plan TEXT NOT NULL DEFAULT 'free',
      analysis_count INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS analyses (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      doc_type TEXT NOT NULL,
      result_json TEXT,
      paid INTEGER NOT NULL DEFAULT 0,
      verdict TEXT,
      risk_amount INTEGER,
      deadline INTEGER,
      doc_title TEXT,
      created_at INTEGER NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE INDEX IF NOT EXISTS idx_analyses_user ON analyses(user_id);
    CREATE INDEX IF NOT EXISTS idx_analyses_deadline ON analyses(deadline);
  `)
  ensureAnalysisColumns(db)
  ensureUserColumns(db)
}

function ensureAnalysisColumns(db: Database.Database): void {
  const cols = db.prepare('PRAGMA table_info(analyses)').all() as { name: string }[]
  const has = new Set(cols.map((c) => c.name))
  const add = (name: string, type: string) => {
    if (!has.has(name)) db.exec(`ALTER TABLE analyses ADD COLUMN ${name} ${type}`)
  }
  add('verdict', 'TEXT')
  add('risk_amount', 'INTEGER')
  add('deadline', 'INTEGER')
  add('doc_title', 'TEXT')
}

function ensureUserColumns(db: Database.Database): void {
  const cols = db.prepare('PRAGMA table_info(users)').all() as { name: string }[]
  const has = new Set(cols.map((c) => c.name))
  const add = (name: string, type: string) => {
    if (!has.has(name)) db.exec(`ALTER TABLE users ADD COLUMN ${name} ${type}`)
  }
  add('plan', "TEXT NOT NULL DEFAULT 'free'")
  add('analysis_count', 'INTEGER NOT NULL DEFAULT 0')
}

export function createUser(email: string): UserRow {
  const id = crypto.randomUUID()
  const db = getDb()
  db.prepare(
    'INSERT INTO users (id, email, plan, analysis_count, created_at) VALUES (?, ?, ?, 0, ?)',
  ).run(id, email, 'free', Date.now())
  return getUserByEmail(email)!
}

export function getUserByEmail(email: string): UserRow | undefined {
  return getDb().prepare('SELECT * FROM users WHERE email = ?').get(email) as
    | UserRow
    | undefined
}

export function getUserById(id: string): UserRow | undefined {
  return getDb().prepare('SELECT * FROM users WHERE id = ?').get(id) as
    | UserRow
    | undefined
}

export function incrementAnalysisCount(userId: string): void {
  getDb()
    .prepare('UPDATE users SET analysis_count = analysis_count + 1 WHERE id = ?')
    .run(userId)
}

export function setUserPlan(userId: string, plan: string): void {
  getDb().prepare('UPDATE users SET plan = ? WHERE id = ?').run(plan, userId)
}

export function getUserByStripeCustomer(stripeCustomerId: string): UserRow | undefined {
  return getDb()
    .prepare('SELECT * FROM users WHERE stripe_customer_id = ?')
    .get(stripeCustomerId) as UserRow | undefined
}

export function setStripeCustomer(userId: string, stripeCustomerId: string): void {
  getDb()
    .prepare('UPDATE users SET stripe_customer_id = ? WHERE id = ?')
    .run(stripeCustomerId, userId)
}

export function createAnalysis(userId: string, docType: string): AnalysisRow {
  const id = crypto.randomUUID()
  const db = getDb()
  db.prepare(
    'INSERT INTO analyses (id, user_id, doc_type, paid, created_at) VALUES (?, ?, ?, 0, ?)',
  ).run(id, userId, docType, Date.now())
  return getAnalysisById(id)!
}

export function getAnalysisById(id: string): AnalysisRow | undefined {
  return getDb().prepare('SELECT * FROM analyses WHERE id = ?').get(id) as
    | AnalysisRow
    | undefined
}

export function setAnalysisResult(id: string, resultJson: string): void {
  const db = getDb()
  let verdict: string | null = null
  let riskAmount: number | null = null
  let deadline: number | null = null
  try {
    const parsed = JSON.parse(resultJson) as {
      veredicto?: string
      monto_en_riesgo?: number | null
      fecha_limite?: string | null
    }
    verdict = parsed.veredicto ?? null
    if (typeof parsed.monto_en_riesgo === 'number') {
      riskAmount = Math.round(parsed.monto_en_riesgo)
    }
    if (parsed.fecha_limite) {
      const t = Date.parse(parsed.fecha_limite)
      if (!Number.isNaN(t)) deadline = t
    }
  } catch {
    // Si no se puede parsear, igual guardamos el JSON.
  }
  db.prepare(
    'UPDATE analyses SET result_json = ?, verdict = ?, risk_amount = ?, deadline = ? WHERE id = ?',
  ).run(resultJson, verdict, riskAmount, deadline, id)
}

export function markAnalysisPaid(id: string): void {
  getDb().prepare('UPDATE analyses SET paid = 1 WHERE id = ?').run(id)
}

export function listAnalysesForUser(userId: string): AnalysisRow[] {
  return getDb()
    .prepare('SELECT * FROM analyses WHERE user_id = ? ORDER BY created_at DESC')
    .all(userId) as AnalysisRow[]
}

import Database from 'better-sqlite3'
import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { getConfig } from './config.js'

export interface UserRow {
  id: string
  email: string
  stripe_customer_id: string | null
  created_at: number
}

export interface AnalysisRow {
  id: string
  user_id: string
  doc_type: string
  result_json: string | null
  paid: number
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
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS analyses (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      doc_type TEXT NOT NULL,
      result_json TEXT,
      paid INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE INDEX IF NOT EXISTS idx_analyses_user ON analyses(user_id);
  `)
}

export function createUser(email: string): UserRow {
  const id = crypto.randomUUID()
  const db = getDb()
  db.prepare(
    'INSERT INTO users (id, email, created_at) VALUES (?, ?, ?)',
  ).run(id, email, Date.now())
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
  getDb()
    .prepare('UPDATE analyses SET result_json = ? WHERE id = ?')
    .run(resultJson, id)
}

export function markAnalysisPaid(id: string): void {
  getDb().prepare('UPDATE analyses SET paid = 1 WHERE id = ?').run(id)
}

export function listAnalysesForUser(userId: string): AnalysisRow[] {
  return getDb()
    .prepare('SELECT * FROM analyses WHERE user_id = ? ORDER BY created_at DESC')
    .all(userId) as AnalysisRow[]
}

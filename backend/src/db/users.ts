import Database, { Database as DatabaseType } from 'better-sqlite3'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const dbPath = path.join(__dirname, '../../database.sqlite')

export const db: DatabaseType = new Database(dbPath)

// Initialize database schema
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    botpress_pat TEXT NOT NULL,
    webhook_id TEXT NOT NULL,
    bot_id TEXT,
    workspace_member_id TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`)

// Add bot_id column if it doesn't exist (migration for existing DBs)
try {
  db.exec(`ALTER TABLE users ADD COLUMN bot_id TEXT`)
} catch {
  // Column already exists
}

export interface User {
  id: number
  username: string
  password_hash: string
  botpress_pat: string
  webhook_id: string
  bot_id: string | null
  workspace_member_id: string | null
  created_at: string
}

export const findUserByUsername = (username: string): User | undefined => {
  return db.prepare('SELECT * FROM users WHERE username = ?').get(username) as User | undefined
}

export const findUserById = (id: number): User | undefined => {
  return db.prepare('SELECT * FROM users WHERE id = ?').get(id) as User | undefined
}

export const createUser = (user: {
  username: string
  password_hash: string
  botpress_pat: string
  webhook_id: string
  bot_id?: string
  workspace_member_id?: string
}): User => {
  const stmt = db.prepare(`
    INSERT INTO users (username, password_hash, botpress_pat, webhook_id, bot_id, workspace_member_id)
    VALUES (?, ?, ?, ?, ?, ?)
  `)
  const result = stmt.run(
    user.username,
    user.password_hash,
    user.botpress_pat,
    user.webhook_id,
    user.bot_id || null,
    user.workspace_member_id || null
  )
  return findUserById(result.lastInsertRowid as number)!
}

export const listUsers = (): User[] => {
  return db.prepare('SELECT * FROM users').all() as User[]
}

import { Database } from 'bun:sqlite';
import { mkdirSync } from 'fs';

const DATA_DIR = './data';
const DB_PATH = `${DATA_DIR}/qadashboard.db`;

let _db: Database | null = null;

export function getDb(): Database {
  if (_db) return _db;

  mkdirSync(DATA_DIR, { recursive: true });
  _db = new Database(DB_PATH);

  // Enable WAL mode for better performance
  _db.exec('PRAGMA journal_mode=WAL;');

  _db.exec(`
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS projects (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      app_repo TEXT NOT NULL,
      test_repo TEXT NOT NULL,
      jira_project_key TEXT NOT NULL,
      qtest_project_id TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS metrics_cache (
      project_id TEXT PRIMARY KEY,
      data TEXT NOT NULL,
      cached_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS jira_annotations (
      ticket_key TEXT PRIMARY KEY,
      is_automatable INTEGER NOT NULL DEFAULT 0,
      qtest_case_ids TEXT NOT NULL DEFAULT '[]'
    );
  `);

  return _db;
}

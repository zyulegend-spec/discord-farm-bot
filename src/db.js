import Database from 'better-sqlite3';

const db = new Database(process.env.DB_PATH || 'farm.db');
db.pragma('journal_mode = WAL');

db.exec(`
CREATE TABLE IF NOT EXISTS players (
  user_id    TEXT PRIMARY KEY,
  coins      INTEGER NOT NULL DEFAULT 100,
  xp         INTEGER NOT NULL DEFAULT 0,
  plots      INTEGER NOT NULL DEFAULT 2,
  last_daily INTEGER NOT NULL DEFAULT 0,
  last_steal INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS inventory (
  user_id TEXT NOT NULL,
  item    TEXT NOT NULL,           -- 'seed:wortel' atau 'crop:wortel'
  qty     INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, item)
);
CREATE TABLE IF NOT EXISTS plots (
  user_id    TEXT NOT NULL,
  slot       INTEGER NOT NULL,
  crop       TEXT NOT NULL,
  planted_at INTEGER NOT NULL,
  ready_at   INTEGER NOT NULL,
  PRIMARY KEY (user_id, slot)
);
`);

const playerColumns = db.prepare('PRAGMA table_info(players)').all().map((c) => c.name);
if (!playerColumns.includes('last_steal')) {
  db.exec('ALTER TABLE players ADD COLUMN last_steal INTEGER NOT NULL DEFAULT 0');
}
if (!playerColumns.includes('created_at')) {
  db.exec(`ALTER TABLE players ADD COLUMN created_at INTEGER NOT NULL DEFAULT 0`);
  db.prepare('UPDATE players SET created_at = ? WHERE created_at = 0').run(Date.now());
}

export default db;

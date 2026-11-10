import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';
import { seedDatabase } from './seed.js';

export const DATA_DIR = path.resolve(process.env.DATA_DIR || './data');
export const UPLOAD_DIR = path.join(DATA_DIR, 'uploads');
export const BACKUP_DIR = path.join(DATA_DIR, 'backups');

for (const dir of [DATA_DIR, UPLOAD_DIR, BACKUP_DIR]) fs.mkdirSync(dir, { recursive: true });

export const db = new Database(path.join(DATA_DIR, 'workout.db'));
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
	id INTEGER PRIMARY KEY,
	username TEXT NOT NULL UNIQUE COLLATE NOCASE,
	name TEXT NOT NULL,
	password_hash TEXT NOT NULL,
	settings TEXT NOT NULL DEFAULT '{}',
	created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS sessions (
	token TEXT PRIMARY KEY,
	user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
	expires_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS body_areas (
	id INTEGER PRIMARY KEY,
	name TEXT NOT NULL,
	sort INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS muscle_groups (
	id INTEGER PRIMARY KEY,
	area_id INTEGER NOT NULL REFERENCES body_areas(id) ON DELETE CASCADE,
	name TEXT NOT NULL,
	sort INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS equipment (
	id INTEGER PRIMARY KEY,
	name TEXT NOT NULL,
	at_home INTEGER NOT NULL DEFAULT 0,
	at_gym INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS exercises (
	id INTEGER PRIMARY KEY,
	name TEXT NOT NULL,
	description TEXT NOT NULL DEFAULT '',
	kind TEXT NOT NULL DEFAULT 'weight',       -- weight | bodyweight | time
	unilateral INTEGER NOT NULL DEFAULT 0,      -- 1 = váha jedné činky
	owner_id INTEGER REFERENCES users(id) ON DELETE CASCADE, -- NULL = pro oba
	video_url TEXT,
	video_file TEXT,
	images TEXT NOT NULL DEFAULT '[]',
	rest_seconds INTEGER,                        -- NULL = globální nastavení
	display_layout TEXT,                         -- NULL = globální nastavení
	created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS exercise_groups (
	exercise_id INTEGER NOT NULL REFERENCES exercises(id) ON DELETE CASCADE,
	group_id INTEGER NOT NULL REFERENCES muscle_groups(id) ON DELETE CASCADE,
	PRIMARY KEY (exercise_id, group_id)
);
CREATE TABLE IF NOT EXISTS exercise_equipment (
	exercise_id INTEGER NOT NULL REFERENCES exercises(id) ON DELETE CASCADE,
	equipment_id INTEGER NOT NULL REFERENCES equipment(id) ON DELETE CASCADE,
	PRIMARY KEY (exercise_id, equipment_id)
);
CREATE TABLE IF NOT EXISTS user_exercise (
	user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
	exercise_id INTEGER NOT NULL REFERENCES exercises(id) ON DELETE CASCADE,
	one_rm REAL,
	target_weight REAL,
	target_reps INTEGER,
	notes TEXT,
	PRIMARY KEY (user_id, exercise_id)
);
CREATE TABLE IF NOT EXISTS workouts (
	id INTEGER PRIMARY KEY,
	date TEXT NOT NULL,           -- YYYY-MM-DD
	time TEXT,                    -- HH:MM
	title TEXT NOT NULL DEFAULT '',
	notes TEXT NOT NULL DEFAULT '',
	series_id TEXT,               -- společné ID opakovaných tréninků
	created_by INTEGER REFERENCES users(id) ON DELETE SET NULL
);
CREATE INDEX IF NOT EXISTS idx_workouts_date ON workouts(date);
CREATE TABLE IF NOT EXISTS workout_users (
	workout_id INTEGER NOT NULL REFERENCES workouts(id) ON DELETE CASCADE,
	user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
	notified INTEGER NOT NULL DEFAULT 0,
	PRIMARY KEY (workout_id, user_id)
);
CREATE TABLE IF NOT EXISTS workout_groups (
	workout_id INTEGER NOT NULL REFERENCES workouts(id) ON DELETE CASCADE,
	group_id INTEGER NOT NULL REFERENCES muscle_groups(id) ON DELETE CASCADE,
	PRIMARY KEY (workout_id, group_id)
);
CREATE TABLE IF NOT EXISTS workout_exercises (
	id INTEGER PRIMARY KEY,
	workout_id INTEGER NOT NULL REFERENCES workouts(id) ON DELETE CASCADE,
	exercise_id INTEGER NOT NULL REFERENCES exercises(id) ON DELETE CASCADE,
	user_id INTEGER REFERENCES users(id) ON DELETE CASCADE, -- NULL = pro všechny účastníky
	sort INTEGER NOT NULL DEFAULT 0,
	sets INTEGER NOT NULL DEFAULT 3,
	reps_min INTEGER,
	reps_max INTEGER,
	duration INTEGER,             -- sekundy (cviky na čas)
	superset INTEGER              -- stejné číslo = supersérie
);
CREATE TABLE IF NOT EXISTS exercise_logs (
	id INTEGER PRIMARY KEY,
	workout_exercise_id INTEGER REFERENCES workout_exercises(id) ON DELETE CASCADE,
	exercise_id INTEGER NOT NULL REFERENCES exercises(id) ON DELETE CASCADE,
	user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
	date TEXT NOT NULL,
	sets INTEGER,
	reps INTEGER,
	weight REAL,
	duration INTEGER,
	done INTEGER NOT NULL DEFAULT 0,
	updated_at TEXT NOT NULL DEFAULT (datetime('now')),
	UNIQUE (workout_exercise_id, user_id)
);
CREATE INDEX IF NOT EXISTS idx_logs_ex ON exercise_logs(user_id, exercise_id, date);
CREATE TABLE IF NOT EXISTS templates (
	id INTEGER PRIMARY KEY,
	name TEXT NOT NULL,
	created_by INTEGER REFERENCES users(id) ON DELETE SET NULL
);
CREATE TABLE IF NOT EXISTS template_groups (
	template_id INTEGER NOT NULL REFERENCES templates(id) ON DELETE CASCADE,
	group_id INTEGER NOT NULL REFERENCES muscle_groups(id) ON DELETE CASCADE,
	PRIMARY KEY (template_id, group_id)
);
CREATE TABLE IF NOT EXISTS template_exercises (
	id INTEGER PRIMARY KEY,
	template_id INTEGER NOT NULL REFERENCES templates(id) ON DELETE CASCADE,
	exercise_id INTEGER NOT NULL REFERENCES exercises(id) ON DELETE CASCADE,
	sort INTEGER NOT NULL DEFAULT 0,
	sets INTEGER NOT NULL DEFAULT 3,
	reps_min INTEGER,
	reps_max INTEGER,
	duration INTEGER,
	superset INTEGER
);
CREATE TABLE IF NOT EXISTS body_metrics (
	id INTEGER PRIMARY KEY,
	user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
	date TEXT NOT NULL,
	weight REAL,
	waist REAL,
	hips REAL,
	chest REAL,
	arm REAL,
	thigh REAL,
	UNIQUE (user_id, date)
);
CREATE TABLE IF NOT EXISTS push_subscriptions (
	endpoint TEXT PRIMARY KEY,
	user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
	keys TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS weekly_plans (
	id INTEGER PRIMARY KEY,
	weekday INTEGER NOT NULL,      -- 0 = pondělí … 6 = neděle
	time TEXT,
	title TEXT NOT NULL DEFAULT '',
	notes TEXT NOT NULL DEFAULT '',
	user_ids TEXT NOT NULL DEFAULT '[]',
	group_ids TEXT NOT NULL DEFAULT '[]',
	exercises TEXT NOT NULL DEFAULT '[]',
	start_date TEXT NOT NULL,
	created_by INTEGER REFERENCES users(id) ON DELETE SET NULL
);
CREATE TABLE IF NOT EXISTS plan_skips (
	plan_id INTEGER NOT NULL REFERENCES weekly_plans(id) ON DELETE CASCADE,
	date TEXT NOT NULL,
	PRIMARY KEY (plan_id, date)
);
CREATE TABLE IF NOT EXISTS workout_feedback (
	workout_id INTEGER NOT NULL REFERENCES workouts(id) ON DELETE CASCADE,
	user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
	rating INTEGER,               -- 1 lehké, 2 akorát, 3 na doraz
	completed_at TEXT NOT NULL,
	PRIMARY KEY (workout_id, user_id)
);
CREATE TABLE IF NOT EXISTS reactions (
	id INTEGER PRIMARY KEY,
	workout_id INTEGER NOT NULL REFERENCES workouts(id) ON DELETE CASCADE,
	from_user INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
	to_user INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
	emoji TEXT NOT NULL,
	created_at TEXT NOT NULL,
	seen INTEGER NOT NULL DEFAULT 0,
	UNIQUE (workout_id, from_user, to_user, emoji)
);
CREATE TABLE IF NOT EXISTS kv (
	key TEXT PRIMARY KEY,
	value TEXT NOT NULL
);
`;

db.exec(SCHEMA);

// Jednoduché migrace pro starší databáze
function addColumn(table, column, def) {
	const cols = db.prepare(`PRAGMA table_info(${table})`).all().map((c) => c.name);
	if (!cols.includes(column)) db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${def}`);
}
addColumn('workouts', 'plan_id', 'INTEGER REFERENCES weekly_plans(id) ON DELETE SET NULL');
addColumn('users', 'email', 'TEXT');

const seeded = db.prepare(`SELECT value FROM kv WHERE key = 'seeded'`).get();
if (!seeded) {
	db.transaction(() => {
		seedDatabase(db);
		db.prepare(`INSERT INTO kv (key, value) VALUES ('seeded', '1')`).run();
	})();
}

export function kvGet(key) {
	const row = db.prepare('SELECT value FROM kv WHERE key = ?').get(key);
	return row ? JSON.parse(row.value) : undefined;
}

export function kvSet(key, value) {
	db.prepare('INSERT INTO kv (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value').run(
		key,
		JSON.stringify(value)
	);
}

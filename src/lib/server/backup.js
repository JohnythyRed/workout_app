import fs from 'node:fs';
import path from 'node:path';
import { db, BACKUP_DIR, kvGet, kvSet } from './db.js';

const KEEP = Number(process.env.BACKUP_KEEP || 12);
const WEEK = 7 * 864e5;

export async function createBackup() {
	const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-');
	const file = path.join(BACKUP_DIR, `workout-${stamp}.db`);
	await db.backup(file);
	kvSet('lastBackup', Date.now());
	const files = listBackups();
	for (const f of files.slice(KEEP)) fs.rmSync(path.join(BACKUP_DIR, f.name), { force: true });
	return file;
}

export function listBackups() {
	return fs
		.readdirSync(BACKUP_DIR)
		.filter((f) => f.endsWith('.db'))
		.map((name) => {
			const st = fs.statSync(path.join(BACKUP_DIR, name));
			return { name, size: st.size, mtime: st.mtimeMs };
		})
		.sort((a, b) => b.mtime - a.mtime);
}

/** Týdenní záloha – spustí se, pokud od poslední uběhl týden. */
export async function maybeBackup() {
	const last = kvGet('lastBackup') || 0;
	if (Date.now() - last >= WEEK) {
		try {
			const f = await createBackup();
			console.log('[backup] vytvořena', f);
		} catch (e) {
			console.error('[backup] chyba', e);
		}
	}
}

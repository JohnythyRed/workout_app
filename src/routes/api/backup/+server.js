import { json } from '@sveltejs/kit';
import fs from 'node:fs';
import path from 'node:path';
import { BACKUP_DIR } from '$lib/server/db.js';
import { createBackup, listBackups } from '$lib/server/backup.js';

export async function POST() {
	const file = await createBackup();
	return json({ file: path.basename(file) });
}

/** Stažení nejnovější zálohy (nebo konkrétní ?name=). */
export async function GET({ url }) {
	let name = url.searchParams.get('name');
	if (!name) {
		await createBackup();
		name = listBackups()[0]?.name;
	}
	name = path.basename(name || '');
	const file = path.join(BACKUP_DIR, name);
	if (!name || !fs.existsSync(file)) return new Response('Záloha nenalezena', { status: 404 });
	return new Response(fs.readFileSync(file), {
		headers: { 'content-type': 'application/octet-stream', 'content-disposition': `attachment; filename="${name}"` }
	});
}

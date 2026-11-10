import { json, error } from '@sveltejs/kit';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { UPLOAD_DIR } from '$lib/server/db.js';

const ALLOWED = /\.(mp4|webm|mov|m4v|ogg|jpg|jpeg|png|gif|webp|heic|avif)$/i;

export async function POST({ request, url }) {
	const original = url.searchParams.get('name') || 'soubor';
	const ext = path.extname(original).toLowerCase();
	if (!ALLOWED.test(ext)) throw error(400, 'Nepodporovaný typ souboru');
	if (!request.body) throw error(400, 'Prázdný soubor');
	const name = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}${ext}`;
	const target = path.join(UPLOAD_DIR, name);
	try {
		await pipeline(Readable.fromWeb(request.body), fs.createWriteStream(target));
	} catch (e) {
		fs.rmSync(target, { force: true });
		throw error(500, 'Nahrání selhalo');
	}
	return json({ file: name, url: `/uploads/${name}` });
}

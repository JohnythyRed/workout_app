import fs from 'node:fs';
import path from 'node:path';
import { Readable } from 'node:stream';
import { error } from '@sveltejs/kit';
import { UPLOAD_DIR } from '$lib/server/db.js';

const TYPES = {
	'.mp4': 'video/mp4', '.m4v': 'video/mp4', '.webm': 'video/webm', '.mov': 'video/quicktime', '.ogg': 'video/ogg',
	'.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.gif': 'image/gif', '.webp': 'image/webp',
	'.heic': 'image/heic', '.avif': 'image/avif'
};

/** Servíruje nahrané soubory s podporou Range (přetáčení videa). */
export function GET({ params, request }) {
	const name = path.basename(params.file);
	const file = path.join(UPLOAD_DIR, name);
	if (!fs.existsSync(file)) throw error(404, 'Soubor nenalezen');
	const size = fs.statSync(file).size;
	const type = TYPES[path.extname(name).toLowerCase()] || 'application/octet-stream';
	const headers = { 'content-type': type, 'accept-ranges': 'bytes', 'cache-control': 'private, max-age=31536000, immutable' };
	const range = request.headers.get('range');
	if (range) {
		const m = /bytes=(\d*)-(\d*)/.exec(range);
		let start = m[1] ? Number(m[1]) : 0;
		let end = m[2] ? Number(m[2]) : size - 1;
		if (!m[1] && m[2]) {
			start = size - Number(m[2]);
			end = size - 1;
		}
		end = Math.min(end, size - 1);
		if (start > end || start >= size) return new Response(null, { status: 416, headers: { 'content-range': `bytes */${size}` } });
		return new Response(Readable.toWeb(fs.createReadStream(file, { start, end })), {
			status: 206,
			headers: { ...headers, 'content-range': `bytes ${start}-${end}/${size}`, 'content-length': String(end - start + 1) }
		});
	}
	return new Response(Readable.toWeb(fs.createReadStream(file)), { headers: { ...headers, 'content-length': String(size) } });
}

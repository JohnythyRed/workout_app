import { json } from '@sveltejs/kit';
import { db } from '$lib/server/db.js';
import { saveMetrics } from '$lib/server/queries.js';

export async function POST({ request, locals }) {
	saveMetrics(locals.user.id, await request.json());
	return json({ ok: true });
}

export function DELETE({ url, locals }) {
	db.prepare('DELETE FROM body_metrics WHERE id = ? AND user_id = ?').run(Number(url.searchParams.get('id')), locals.user.id);
	return json({ ok: true });
}

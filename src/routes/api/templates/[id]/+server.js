import { json } from '@sveltejs/kit';
import { db } from '$lib/server/db.js';
import { saveTemplate } from '$lib/server/queries.js';

export async function PUT({ request, params }) {
	saveTemplate(await request.json(), Number(params.id));
	return json({ ok: true });
}

export function DELETE({ params }) {
	db.prepare('DELETE FROM templates WHERE id = ?').run(Number(params.id));
	return json({ ok: true });
}

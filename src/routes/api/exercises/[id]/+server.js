import { json } from '@sveltejs/kit';
import { db } from '$lib/server/db.js';
import { saveExercise } from '$lib/server/queries.js';

export async function PUT({ request, params }) {
	saveExercise(await request.json(), Number(params.id));
	return json({ ok: true });
}

export function DELETE({ params }) {
	db.prepare('DELETE FROM exercises WHERE id = ?').run(Number(params.id));
	return json({ ok: true });
}

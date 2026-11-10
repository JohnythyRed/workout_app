import { json } from '@sveltejs/kit';
import { saveExercise, deleteExercise } from '$lib/server/queries.js';

export async function PUT({ request, params }) {
	saveExercise(await request.json(), Number(params.id));
	return json({ ok: true });
}

export function DELETE({ params }) {
	deleteExercise(Number(params.id));
	return json({ ok: true });
}

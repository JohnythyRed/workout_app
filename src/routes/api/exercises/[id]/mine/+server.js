import { json } from '@sveltejs/kit';
import { saveUserExercise } from '$lib/server/queries.js';

export async function PUT({ request, params, locals }) {
	saveUserExercise(locals.user.id, Number(params.id), await request.json());
	return json({ ok: true });
}

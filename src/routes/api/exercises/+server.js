import { json } from '@sveltejs/kit';
import { saveExercise } from '$lib/server/queries.js';

export async function POST({ request }) {
	const id = saveExercise(await request.json());
	return json({ id });
}

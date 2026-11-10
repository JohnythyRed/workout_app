import { json } from '@sveltejs/kit';
import { copyWorkout } from '$lib/server/queries.js';

export async function POST({ request, params }) {
	const { date } = await request.json();
	return json({ id: copyWorkout(Number(params.id), date) });
}

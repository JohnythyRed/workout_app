import { json, error } from '@sveltejs/kit';
import { createWorkout } from '$lib/server/queries.js';

export async function POST({ request, locals }) {
	const b = await request.json();
	if (!b.date) throw error(400, 'Chybí datum');
	if (!b.user_ids?.length) throw error(400, 'Vyber, kdo cvičí');
	const ids = createWorkout(b, locals.user.id);
	return json({ ids });
}

import { json, error } from '@sveltejs/kit';
import { savePlan } from '$lib/server/queries.js';

export async function POST({ request, locals }) {
	const b = await request.json();
	if (!b.user_ids?.length) throw error(400, 'Vyber, kdo cvičí');
	return json({ id: savePlan(b, null, locals.user.id) });
}

import { json } from '@sveltejs/kit';
import { setSharedGoal } from '$lib/server/queries.js';

export async function PUT({ request }) {
	const { goal } = await request.json();
	setSharedGoal(goal);
	return json({ ok: true });
}

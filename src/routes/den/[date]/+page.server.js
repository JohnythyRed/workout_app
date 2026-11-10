import { error } from '@sveltejs/kit';
import { workoutsInRange, getWorkoutForUser } from '$lib/server/queries.js';

export function load({ params, locals }) {
	if (!/^\d{4}-\d{2}-\d{2}$/.test(params.date)) throw error(400, 'Neplatné datum');
	const all = workoutsInRange(params.date, params.date);
	const me = locals.user.id;
	return {
		date: params.date,
		mine: all.filter((w) => w.user_ids.includes(me)).map((w) => ({ ...getWorkoutForUser(w.id, me), groups: w.groups })),
		others: all.filter((w) => !w.user_ids.includes(me))
	};
}

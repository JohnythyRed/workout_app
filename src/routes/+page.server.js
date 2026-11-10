import { workoutsInRange, userStats } from '$lib/server/queries.js';
import { today, addDays } from '$lib/dates.js';

export function load({ locals }) {
	const t = today();
	const me = locals.user.id;
	const upcoming = workoutsInRange(t, addDays(t, 30));
	return {
		today: t,
		todays: upcoming.filter((w) => w.date === t),
		next: upcoming.filter((w) => w.date > t && w.user_ids.includes(me)).slice(0, 3),
		stats: userStats(me)
	};
}

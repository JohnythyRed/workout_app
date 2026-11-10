import { workoutsInRange, userStats } from '$lib/server/queries.js';
import { today, addDays, weekStart } from '$lib/dates.js';

export function load({ locals }) {
	const t = today();
	const me = locals.user.id;
	const ws = weekStart(t);
	const upcoming = workoutsInRange(ws, addDays(t, 30));
	return {
		today: t,
		weekStart: ws,
		week: upcoming.filter((w) => w.date <= addDays(ws, 6)),
		todays: upcoming.filter((w) => w.date === t),
		next: upcoming.filter((w) => w.date > t && w.user_ids.includes(me)).slice(0, 3),
		stats: userStats(me)
	};
}

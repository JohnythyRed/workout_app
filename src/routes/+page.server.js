import { workoutsInRange, userStats, partnerFeed, unseenReactions, sharedGoal, recentRatings } from '$lib/server/queries.js';
import { today, addDays, weekStart } from '$lib/dates.js';

export function load({ locals }) {
	const t = today();
	const me = locals.user.id;
	const ws = weekStart(t);
	const upcoming = workoutsInRange(ws, addDays(t, 30));
	const ratings = recentRatings(me, 3);
	return {
		today: t,
		weekStart: ws,
		week: upcoming.filter((w) => w.date <= addDays(ws, 6)),
		todays: upcoming.filter((w) => w.date === t),
		next: upcoming.filter((w) => w.date > t && w.user_ids.includes(me)).slice(0, 3),
		stats: userStats(me),
		feed: partnerFeed(me),
		reactions: unseenReactions(me),
		goal: sharedGoal(),
		// Tři tréninky po sobě „na doraz“ → návrh na odlehčovací týden
		suggestDeload: ratings.length === 3 && ratings.every((r) => r === 3)
	};
}

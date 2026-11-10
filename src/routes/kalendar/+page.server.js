import { workoutsInRange } from '$lib/server/queries.js';
import { today, weekStart, addDays, fromISO, toISO, monthGrid } from '$lib/dates.js';

export function load({ url }) {
	const view = url.searchParams.get('view') === 'week' ? 'week' : 'month';
	const d = url.searchParams.get('d') || today();
	let from, to, weeks;
	if (view === 'week') {
		from = weekStart(d);
		to = addDays(from, 6);
	} else {
		const dt = fromISO(d);
		weeks = monthGrid(dt.getFullYear(), dt.getMonth());
		from = weeks[0][0];
		to = weeks.at(-1)[6];
	}
	return { view, d, from, to, weeks, workouts: workoutsInRange(from, to) };
}

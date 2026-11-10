import { userStats, allRecords } from '$lib/server/queries.js';
import { listUsers } from '$lib/server/auth.js';

export function load({ locals }) {
	const users = listUsers();
	return {
		stats: userStats(locals.user.id),
		records: allRecords(locals.user.id),
		compare: users.map((u) => {
			const s = userStats(u.id);
			return { id: u.id, name: u.name, year: s.year, month: s.month, total: s.total, streak: s.streak };
		})
	};
}

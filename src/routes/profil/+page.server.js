import { listBackups } from '$lib/server/backup.js';
import { hasSubscription } from '$lib/server/push.js';
import { sharedGoal } from '$lib/server/queries.js';

export function load({ locals }) {
	return { backups: listBackups().slice(0, 5), pushOn: hasSubscription(locals.user.id), goal: sharedGoal().goal };
}

import { listPlans } from '$lib/server/queries.js';
export function load() {
	return { plans: listPlans() };
}

import { listMetrics, METRICS } from '$lib/server/queries.js';
export function load({ locals }) {
	return { metrics: listMetrics(locals.user.id), labels: METRICS };
}

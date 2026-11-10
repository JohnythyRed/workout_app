import { json } from '@sveltejs/kit';
import { saveMetrics, deleteMetric } from '$lib/server/queries.js';

export async function POST({ request, locals }) {
	saveMetrics(locals.user.id, await request.json());
	return json({ ok: true });
}

export function DELETE({ url, locals }) {
	deleteMetric(locals.user.id, Number(url.searchParams.get('id')));
	return json({ ok: true });
}

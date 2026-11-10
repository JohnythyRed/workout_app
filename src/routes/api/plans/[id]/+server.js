import { json } from '@sveltejs/kit';
import { savePlan, deletePlan } from '$lib/server/queries.js';

export async function PUT({ request, params }) {
	savePlan(await request.json(), Number(params.id));
	return json({ ok: true });
}

export function DELETE({ params }) {
	deletePlan(Number(params.id));
	return json({ ok: true });
}

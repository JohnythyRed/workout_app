import { json, error } from '@sveltejs/kit';
import { taxonomyOp } from '$lib/server/queries.js';

export async function POST({ request }) {
	if (!taxonomyOp(await request.json())) throw error(400, 'Neznámá operace');
	return json({ ok: true });
}

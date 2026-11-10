import { json, error } from '@sveltejs/kit';
import { saveLog } from '$lib/server/queries.js';

export async function PUT({ request, params, locals }) {
	const r = saveLog(Number(params.id), locals.user.id, await request.json());
	if (!r) throw error(404, 'Cvik v tréninku nenalezen');
	return json(r);
}

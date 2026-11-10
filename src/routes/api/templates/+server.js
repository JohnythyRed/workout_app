import { json } from '@sveltejs/kit';
import { saveTemplate } from '$lib/server/queries.js';

export async function POST({ request, locals }) {
	return json({ id: saveTemplate(await request.json(), null, locals.user.id) });
}

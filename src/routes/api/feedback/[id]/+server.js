import { json } from '@sveltejs/kit';
import { setRating } from '$lib/server/queries.js';

export async function PUT({ request, params, locals }) {
	const { rating } = await request.json();
	setRating(Number(params.id), locals.user.id, rating);
	return json({ ok: true });
}

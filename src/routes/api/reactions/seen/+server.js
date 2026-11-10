import { json } from '@sveltejs/kit';
import { markReactionsSeen } from '$lib/server/queries.js';

export function POST({ locals }) {
	markReactionsSeen(locals.user.id);
	return json({ ok: true });
}

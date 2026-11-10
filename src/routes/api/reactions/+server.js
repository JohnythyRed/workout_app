import { json, error } from '@sveltejs/kit';
import { toggleReaction, workoutTitle } from '$lib/server/queries.js';
import { sendToUser } from '$lib/server/push.js';
import { REACTIONS } from '$lib/settings.js';

export async function POST({ request, locals }) {
	const b = await request.json();
	if (!REACTIONS.includes(b.emoji)) throw error(400, 'Neznámá reakce');
	const me = locals.user;
	const added = toggleReaction(me.id, Number(b.workout_id), Number(b.to_user), b.emoji);
	if (added) {
		sendToUser(Number(b.to_user), { title: `${me.name} posílá ${b.emoji}`, body: workoutTitle(Number(b.workout_id)), url: '/' }).catch(() => {});
	}
	return json({ added });
}

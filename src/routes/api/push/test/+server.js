import { json } from '@sveltejs/kit';
import { sendToUser } from '$lib/server/push.js';

export async function POST({ locals }) {
	const sent = await sendToUser(locals.user.id, { title: 'Test upozornění 💪', body: 'Upozornění fungují!', url: '/' });
	return json({ sent });
}

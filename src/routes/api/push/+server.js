import { json } from '@sveltejs/kit';
import { vapidPublicKey, saveSubscription, removeSubscription } from '$lib/server/push.js';

export function GET() {
	return json({ key: vapidPublicKey });
}

export async function POST({ request, locals }) {
	saveSubscription(locals.user.id, await request.json());
	return json({ ok: true });
}

export async function DELETE({ request }) {
	const { endpoint } = await request.json();
	removeSubscription(endpoint);
	return json({ ok: true });
}

import { json } from '@sveltejs/kit';
import { deleteSession } from '$lib/server/auth.js';

export function POST({ cookies }) {
	const t = cookies.get('session');
	if (t) deleteSession(t);
	cookies.delete('session', { path: '/' });
	return json({ ok: true });
}

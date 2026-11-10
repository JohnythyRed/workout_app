import { json } from '@sveltejs/kit';
import { switchUser } from '$lib/mock/auth.js';
import { resetDemo } from '$lib/mock/store.js';

export async function POST({ request }) {
	const b = await request.json();
	if (b.reset) resetDemo();
	else switchUser(Number(b.id));
	return json({ ok: true });
}

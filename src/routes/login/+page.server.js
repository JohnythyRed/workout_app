import { fail, redirect } from '@sveltejs/kit';
import { db } from '$lib/server/db.js';
import { createSession, verifyPassword, userCount } from '$lib/server/auth.js';

export function load({ locals }) {
	const tailscaleLogin = locals.tailscaleLogin;
	if (locals.user) throw redirect(303, '/');
	if (userCount() === 0) throw redirect(303, '/setup');
	const users = db.prepare('SELECT username, name FROM users ORDER BY id').all();
	return { users, tailscaleLogin };
}

export const actions = {
	default: async ({ request, cookies }) => {
		const f = await request.formData();
		const username = String(f.get('username') || '');
		const password = String(f.get('password') || '');
		const row = db.prepare('SELECT * FROM users WHERE username = ?').get(username);
		if (!row || !verifyPassword(password, row.password_hash)) return fail(400, { error: 'Špatné jméno nebo heslo', username });
		const s = createSession(row.id);
		cookies.set('session', s.token, { path: '/', httpOnly: true, sameSite: 'lax', expires: s.expires, secure: false });
		throw redirect(303, '/');
	}
};

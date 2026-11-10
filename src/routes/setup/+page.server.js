import { fail, redirect } from '@sveltejs/kit';
import { createSession, createUser, userCount } from '$lib/server/auth.js';

export function load() {
	if (userCount() > 0) throw redirect(303, '/login');
}

export const actions = {
	default: async ({ request, cookies }) => {
		if (userCount() > 0) throw redirect(303, '/login');
		const f = await request.formData();
		const people = [1, 2]
			.map((i) => ({
				name: String(f.get(`name${i}`) || '').trim(),
				username: String(f.get(`name${i}`) || '').trim().toLowerCase(),
				password: String(f.get(`pw${i}`) || ''),
				color: String(f.get(`color${i}`) || '')
			}))
			.filter((p) => p.name);
		if (!people.length) return fail(400, { error: 'Vyplň aspoň jedno jméno' });
		if (people.some((p) => p.password.length < 4)) return fail(400, { error: 'Heslo musí mít aspoň 4 znaky' });
		if (people.length === 2 && people[0].username === people[1].username) return fail(400, { error: 'Jména musí být různá' });
		const ids = people.map((p) => createUser(p));
		const s = createSession(ids[0]);
		cookies.set('session', s.token, { path: '/', httpOnly: true, sameSite: 'lax', expires: s.expires, secure: false });
		throw redirect(303, '/');
	}
};

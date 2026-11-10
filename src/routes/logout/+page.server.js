import { redirect } from '@sveltejs/kit';
import { deleteSession } from '$lib/server/auth.js';

export const actions = {
	default: ({ cookies }) => {
		const t = cookies.get('session');
		if (t) deleteSession(t);
		cookies.delete('session', { path: '/' });
		throw redirect(303, '/login');
	}
};

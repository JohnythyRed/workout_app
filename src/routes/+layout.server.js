import { listUsers } from '$lib/server/auth.js';

export function load({ locals }) {
	const user = locals.user;
	const users = user ? listUsers().map((u) => ({ id: u.id, name: u.name, color: u.settings.color1 })) : [];
	return { user, users };
}

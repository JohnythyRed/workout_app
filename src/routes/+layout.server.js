import { listUsers } from '$lib/server/auth.js';
import { ensurePlans } from '$lib/server/queries.js';

export function load({ locals }) {
	const user = locals.user;
	if (user) ensurePlans();
	const users = user ? listUsers().map((u) => ({ id: u.id, name: u.name, color: u.settings.color1 })) : [];
	return { user, users, tailscaleLogin: locals.tailscaleLogin ?? null };
}

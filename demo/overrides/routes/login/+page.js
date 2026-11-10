import { listUsers } from '$lib/mock/auth.js';
export function load() {
	return { list: listUsers().map((u) => ({ id: u.id, name: u.name, color: u.settings.color1 })) };
}

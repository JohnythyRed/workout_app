import { json, error } from '@sveltejs/kit';
import { db } from '$lib/server/db.js';
import { hashPassword, verifyPassword, createUser } from '$lib/server/auth.js';
import { DEFAULT_SETTINGS } from '$lib/settings.js';

export async function PUT({ request, locals }) {
	const b = await request.json();
	const me = locals.user;
	if (b.settings) {
		const allowed = Object.keys(DEFAULT_SETTINGS).concat(['surface']);
		const merged = { ...me.settings };
		for (const k of allowed) if (k in b.settings) merged[k] = b.settings[k];
		db.prepare('UPDATE users SET settings = ? WHERE id = ?').run(JSON.stringify(merged), me.id);
	}
	if (b.name) db.prepare('UPDATE users SET name = ? WHERE id = ?').run(String(b.name).trim(), me.id);
	if (b.newPassword) {
		const row = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(me.id);
		if (!verifyPassword(b.oldPassword || '', row.password_hash)) throw error(400, 'Původní heslo nesouhlasí');
		if (b.newPassword.length < 4) throw error(400, 'Heslo musí mít aspoň 4 znaky');
		db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hashPassword(b.newPassword), me.id);
	}
	return json({ ok: true });
}

/** Přidání dalšího profilu. */
export async function POST({ request }) {
	const b = await request.json();
	if (!b.name || !b.password || b.password.length < 4) throw error(400, 'Vyplň jméno a heslo (min. 4 znaky)');
	try {
		createUser({ name: b.name, username: b.name.toLowerCase(), password: b.password, color: b.color });
	} catch {
		throw error(400, 'Profil s tímto jménem už existuje');
	}
	return json({ ok: true });
}

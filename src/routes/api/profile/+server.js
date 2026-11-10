import { json, error } from '@sveltejs/kit';
import { createUser, saveUserSettings, renameUser, changePassword, setEmail } from '$lib/server/auth.js';
import { DEFAULT_SETTINGS } from '$lib/settings.js';

export async function PUT({ request, locals }) {
	const b = await request.json();
	const me = locals.user;
	if (b.settings) {
		const allowed = Object.keys(DEFAULT_SETTINGS).concat(['surface']);
		const merged = { ...me.settings };
		for (const k of allowed) if (k in b.settings) merged[k] = b.settings[k];
		saveUserSettings(me.id, merged);
	}
	if (b.name) renameUser(me.id, b.name);
	if ('email' in b) setEmail(me.id, b.email);
	if (b.newPassword) {
		const err = changePassword(me.id, b.oldPassword, b.newPassword);
		if (err) throw error(400, err);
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

import { buildTheme, ensureContrast } from './theme.js';

/** Barvy uživatelů čitelné na povrchu aktuálního motivu. */
export function userColors(users, mySettings) {
	const surface = buildTheme(mySettings)['--surface'];
	return Object.fromEntries(users.map((u) => [u.id, ensureContrast(u.color || '#2563eb', surface, 3)]));
}

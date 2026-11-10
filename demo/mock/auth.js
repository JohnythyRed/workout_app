// Náhrada src/lib/server/auth.js – v ukázce se nepřihlašuje, jen přepíná uživatel.
import { S, insert, persist } from './store.js';
import { DEFAULT_SETTINGS } from '$lib/settings.js';

export function parseUser(row) {
	if (!row) return null;
	const { password_hash, settings, ...rest } = row;
	return { ...rest, settings: { ...DEFAULT_SETTINGS, ...JSON.parse(settings || '{}') } };
}

export function currentUser() {
	return parseUser(S.users.find((u) => u.id === S.current) || S.users[0]);
}

export function switchUser(id) {
	S.current = id;
	persist();
}

export const getUserBySession = () => currentUser();
export const deleteSession = () => {};
export const listUsers = () => S.users.map(parseUser);
export const userCount = () => S.users.length;

export function createUser({ name, color }) {
	if (S.users.some((u) => u.name.toLowerCase() === name.trim().toLowerCase())) throw new Error('exists');
	const settings = { ...DEFAULT_SETTINGS };
	if (color) settings.color1 = color;
	return insert('users', { username: name.trim().toLowerCase(), name: name.trim(), password_hash: '', settings: JSON.stringify(settings) }).id;
}

export function saveUserSettings(userId, settings) {
	S.users.find((u) => u.id === userId).settings = JSON.stringify(settings);
	persist();
}

export function renameUser(userId, name) {
	S.users.find((u) => u.id === userId).name = String(name).trim();
	persist();
}

export function changePassword() {
	return null;
}

export function setEmail(userId, email) {
	S.users.find((u) => u.id === userId).email = email || null;
	persist();
}

export const findUserByEmail = () => null;

import crypto from 'node:crypto';
import { db } from './db.js';
import { DEFAULT_SETTINGS } from '$lib/settings.js';

const SESSION_DAYS = 365;

export function hashPassword(password) {
	const salt = crypto.randomBytes(16).toString('hex');
	const hash = crypto.scryptSync(password, salt, 64).toString('hex');
	return `${salt}:${hash}`;
}

export function verifyPassword(password, stored) {
	const [salt, hash] = stored.split(':');
	const test = crypto.scryptSync(password, salt, 64);
	return crypto.timingSafeEqual(test, Buffer.from(hash, 'hex'));
}

export function createSession(userId) {
	const token = crypto.randomBytes(32).toString('hex');
	const expires = Date.now() + SESSION_DAYS * 864e5;
	db.prepare('INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)').run(token, userId, expires);
	return { token, expires: new Date(expires) };
}

export function deleteSession(token) {
	db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
}

export function parseUser(row) {
	if (!row) return null;
	const { password_hash, settings, ...rest } = row;
	return { ...rest, settings: { ...DEFAULT_SETTINGS, ...JSON.parse(settings || '{}') } };
}

export function getUserBySession(token) {
	if (!token) return null;
	const row = db
		.prepare(
			`SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token = ? AND s.expires_at > ?`
		)
		.get(token, Date.now());
	return parseUser(row);
}

export function listUsers() {
	return db.prepare('SELECT * FROM users ORDER BY id').all().map(parseUser);
}

export function userCount() {
	return db.prepare('SELECT COUNT(*) AS c FROM users').get().c;
}

export function createUser({ username, name, password, color }) {
	const settings = { ...DEFAULT_SETTINGS };
	if (color) settings.color1 = color;
	return db
		.prepare('INSERT INTO users (username, name, password_hash, settings) VALUES (?, ?, ?, ?)')
		.run(username.trim(), name.trim(), hashPassword(password), JSON.stringify(settings)).lastInsertRowid;
}

export function saveUserSettings(userId, settings) {
	db.prepare('UPDATE users SET settings = ? WHERE id = ?').run(JSON.stringify(settings), userId);
}

export function renameUser(userId, name) {
	db.prepare('UPDATE users SET name = ? WHERE id = ?').run(String(name).trim(), userId);
}

/** Změna hesla; vrací chybovou hlášku, nebo null. */
export function changePassword(userId, oldPassword, newPassword) {
	const row = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(userId);
	if (!verifyPassword(oldPassword || '', row.password_hash)) return 'Původní heslo nesouhlasí';
	if (!newPassword || newPassword.length < 4) return 'Heslo musí mít aspoň 4 znaky';
	db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hashPassword(newPassword), userId);
	return null;
}

export function setEmail(userId, email) {
	db.prepare('UPDATE users SET email = ? WHERE id = ?').run(email ? String(email).trim().toLowerCase() : null, userId);
}

export function findUserByEmail(email) {
	if (!email) return null;
	return parseUser(db.prepare('SELECT * FROM users WHERE lower(email) = lower(?)').get(String(email).trim()));
}

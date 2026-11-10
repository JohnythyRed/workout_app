import webpush from 'web-push';
import { db, kvGet, kvSet } from './db.js';
import { parseUser } from './auth.js';

let keys = kvGet('vapid');
if (!keys) {
	keys = webpush.generateVAPIDKeys();
	kvSet('vapid', keys);
}
webpush.setVapidDetails(process.env.VAPID_SUBJECT || 'mailto:admin@localhost', keys.publicKey, keys.privateKey);

export const vapidPublicKey = keys.publicKey;

export function saveSubscription(userId, sub) {
	db.prepare(
		`INSERT INTO push_subscriptions (endpoint, user_id, keys) VALUES (?, ?, ?)
		 ON CONFLICT(endpoint) DO UPDATE SET user_id = excluded.user_id, keys = excluded.keys`
	).run(sub.endpoint, userId, JSON.stringify(sub.keys));
}

export function removeSubscription(endpoint) {
	db.prepare('DELETE FROM push_subscriptions WHERE endpoint = ?').run(endpoint);
}

export function hasSubscription(userId) {
	return !!db.prepare('SELECT 1 FROM push_subscriptions WHERE user_id = ?').get(userId);
}

export async function sendToUser(userId, payload) {
	const subs = db.prepare('SELECT * FROM push_subscriptions WHERE user_id = ?').all(userId);
	let sent = 0;
	for (const s of subs) {
		try {
			await webpush.sendNotification({ endpoint: s.endpoint, keys: JSON.parse(s.keys) }, JSON.stringify(payload), { TTL: 3600 });
			sent++;
		} catch (err) {
			if (err.statusCode === 404 || err.statusCode === 410) removeSubscription(s.endpoint);
			else console.error('[push]', err.statusCode, err.body || err.message);
		}
	}
	return sent;
}

const pad = (n) => String(n).padStart(2, '0');

/** Kontroluje každou minutu tréninky, které začínají za X minut (dle profilu). */
export async function checkReminders(now = new Date()) {
	const rows = db
		.prepare(
			`SELECT w.*, wu.user_id, u.settings FROM workouts w
			 JOIN workout_users wu ON wu.workout_id = w.id JOIN users u ON u.id = wu.user_id
			 WHERE wu.notified = 0 AND w.time IS NOT NULL AND w.date BETWEEN ? AND ?`
		)
		.all(isoDate(now), isoDate(new Date(now.getTime() + 864e5)));

	for (const r of rows) {
		const user = parseUser({ ...r, id: r.user_id, password_hash: '' });
		const minutes = Number(user.settings.notifyMinutes ?? 30);
		if (minutes <= 0) continue;
		const [y, m, d] = r.date.split('-').map(Number);
		const [hh, mm] = r.time.split(':').map(Number);
		const start = new Date(y, m - 1, d, hh, mm);
		const diff = (start - now) / 60000;
		if (diff <= minutes && diff > -5) {
			db.prepare('UPDATE workout_users SET notified = 1 WHERE workout_id = ? AND user_id = ?').run(r.id, r.user_id);
			const equipment = db
				.prepare(
					`SELECT DISTINCT eq.name FROM workout_exercises we
					 JOIN exercise_equipment ee ON ee.exercise_id = we.exercise_id JOIN equipment eq ON eq.id = ee.equipment_id
					 WHERE we.workout_id = ? AND (we.user_id IS NULL OR we.user_id = ?) ORDER BY eq.name`
				)
				.all(r.id, r.user_id)
				.map((e) => e.name);
			const title = `${r.title || 'Trénink'} v ${r.time}`;
			const body = equipment.length ? `Připrav si: ${equipment.join(', ')}` : `Za ${Math.round(diff)} min začíná trénink.`;
			await sendToUser(r.user_id, { title, body, url: `/trenink/${r.id}` });
		}
	}
}

function isoDate(d) {
	return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

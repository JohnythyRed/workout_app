// Vytvoří ukázková data přes API běžícího serveru a uloží je jako demo/mock/seed.json.
// Použití: DATA_DIR=<prázdná složka> node build  (v jiném terminálu), pak
//          node demo/seed-demo.mjs http://localhost:3123 <DATA_DIR>
import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';

const [B, DATA_DIR] = process.argv.slice(2);
const db = new Database(path.join(DATA_DIR, 'workout.db'), { readonly: true });

const pad = (n) => String(n).padStart(2, '0');
const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const TODAY = iso(new Date());
const day = (n) => {
	const d = new Date();
	d.setDate(d.getDate() + n);
	return iso(d);
};
const weekday = (s) => (new Date(s + 'T12:00').getDay() + 6) % 7;

async function form(url, data, cookie) {
	const r = await fetch(B + url, {
		method: 'POST',
		redirect: 'manual',
		headers: { 'content-type': 'application/x-www-form-urlencoded', origin: B, ...(cookie ? { cookie } : {}) },
		body: new URLSearchParams(data)
	});
	return (r.headers.get('set-cookie') || '').split(';')[0];
}

function client(cookie) {
	return async (method, url, body) => {
		const r = await fetch(B + url, { method, headers: { 'content-type': 'application/json', cookie, origin: B }, body: body && JSON.stringify(body) });
		if (!r.ok) throw new Error(`${method} ${url} → ${r.status} ${await r.text()}`);
		return r.json();
	};
}

const J = client(await form('/setup', { name1: 'Jakub', pw1: 'ukazka', color1: '#2563eb', name2: 'Tereza', pw2: 'ukazka', color2: '#db2777' }));
const T = client(await form('/login', { username: 'tereza', password: 'ukazka' }));
const users = db.prepare('SELECT id, name FROM users').all();
const jid = users.find((u) => u.name === 'Jakub').id;
const tid = users.find((u) => u.name === 'Tereza').id;

await T('PUT', '/api/profile', { settings: { color1: '#db2777', color2: '#7c3aed', gradient: true, gradientDir: 'to bottom right', restSeconds: 60 } });

const ex = Object.fromEntries(db.prepare('SELECT id, name FROM exercises').all().map((e) => [e.name, e.id]));
const grp = Object.fromEntries(db.prepare('SELECT id, name FROM muscle_groups').all().map((g) => [g.name, g.id]));

// Odkazy na videa (vyhledávání na YouTube) a jeden cvik jen pro Terezu
const videoFor = ['Bench press', 'Dřep s velkou činkou', 'Rumunský mrtvý tah', 'Hip thrust', 'Přítahy horní kladky', 'Shyby nadhmatem'];
for (const name of videoFor) {
	const e = db.prepare('SELECT * FROM exercises WHERE id = ?').get(ex[name]);
	const g = db.prepare('SELECT group_id FROM exercise_groups WHERE exercise_id = ?').all(e.id).map((r) => r.group_id);
	const q = db.prepare('SELECT equipment_id FROM exercise_equipment WHERE exercise_id = ?').all(e.id).map((r) => r.equipment_id);
	await J('PUT', `/api/exercises/${e.id}`, {
		...e,
		images: [],
		group_ids: g,
		equipment_ids: q,
		video_url: `https://www.youtube.com/results?search_query=${encodeURIComponent(name + ' technika')}`
	});
}
{
	const e = db.prepare('SELECT * FROM exercises WHERE id = ?').get(ex['Odtahování s gumou']);
	await J('PUT', `/api/exercises/${e.id}`, { ...e, images: [], owner_id: tid, group_ids: [grp['Přitahovače / odtahovače'], grp['Hýždě']], equipment_ids: db.prepare('SELECT equipment_id FROM exercise_equipment WHERE exercise_id = ?').all(e.id).map((r) => r.equipment_id) });
}

// Cíle a maxima
await J('PUT', `/api/exercises/${ex['Bench press']}/mine`, { one_rm: 90, target_weight: 80, target_reps: 8 });
await J('PUT', `/api/exercises/${ex['Dřep s velkou činkou']}/mine`, { one_rm: 110, target_weight: 100, target_reps: 6 });
await T('PUT', `/api/exercises/${ex['Hip thrust']}/mine`, { one_rm: 100, target_weight: 90, target_reps: 8, notes: 'Podložka pod osu' });
await T('PUT', `/api/exercises/${ex['Goblet dřep']}/mine`, { target_weight: 20, target_reps: 12 });

const P = (name, sets, rmin, rmax, extra = {}) => ({ exercise_id: ex[name], sets, reps_min: rmin, reps_max: rmax, ...extra });
const PLANS = {
	legs: {
		title: 'Nohy a zadek',
		group_ids: [grp['Kvadricepsy'], grp['Hýždě'], grp['Hamstringy']],
		exercises: [P('Dřep s velkou činkou', 4, 6, 8, { user_id: jid }), P('Goblet dřep', 3, 10, 12, { user_id: tid }), P('Rumunský mrtvý tah', 3, 8, 10), P('Hip thrust', 3, 8, 12), P('Odtahování s gumou', 3, 15, 20, { user_id: tid }), P('Výpony na lýtka ve stoje', 3, 12, 15)]
	},
	push: {
		title: 'Hrudník a ramena',
		group_ids: [grp['Hrudník'], grp['Ramena – přední'], grp['Triceps']],
		exercises: [P('Bench press', 4, 6, 8), P('Tlaky s jednoručkami vsedě', 3, 8, 12), P('Upažování s jednoručkami', 3, 12, 15, { superset: 1 }), P('Tricepsové stahování kladky', 3, 10, 12, { superset: 1 })]
	},
	pull: {
		title: 'Záda a biceps',
		group_ids: [grp['Záda – široký sval zádový'], grp['Biceps']],
		exercises: [P('Shyby nadhmatem', 4, 5, 8), P('Přítahy jednoručky v předklonu', 3, 8, 12), P('Face pulls', 3, 12, 15), P('Bicepsový zdvih s jednoručkami', 3, 10, 12)]
	},
	home: {
		title: 'Doma – celé tělo',
		group_ids: [grp['Celé tělo'], grp['Přímý břišní sval']],
		exercises: [P('Goblet dřep', 3, 12, 15), P('Kliky', 3, 8, 12), P('Hýžďový most', 3, 15, 20), P('Prkno', 3, null, null, { duration: 45 })]
	}
};

// Výkony: [váha Jakub, váha Tereza, opakování] na začátku; každý týden mírný progres
const BASE = {
	'Dřep s velkou činkou': [80, null, 8], 'Goblet dřep': [null, 14, 12], 'Rumunský mrtvý tah': [70, 40, 10], 'Hip thrust': [80, 60, 10],
	'Odtahování s gumou': [null, 0, 15], 'Výpony na lýtka ve stoje': [60, 35, 15], 'Bench press': [70, 30, 8], 'Tlaky s jednoručkami vsedě': [20, 8, 10],
	'Upažování s jednoručkami': [8, 4, 12], 'Tricepsové stahování kladky': [25, 12.5, 12], 'Shyby nadhmatem': [0, null, 6], 'Přítahy jednoručky v předklonu': [26, 12, 10],
	'Face pulls': [20, 10, 15], 'Bicepsový zdvih s jednoručkami': [12, 6, 10], 'Kliky': [0, 0, 10], 'Hýžďový most': [0, 0, 20], 'Prkno': [null, null, null]
};

// Rozvrh: Po nohy (spolu), Út doma (Tereza), St pull (Jakub), Čt push (spolu)
const SCHEDULE = [
	[0, 'legs', [jid, tid], '18:00'],
	[1, 'home', [tid], '07:00'],
	[2, 'pull', [jid], '19:00'],
	[3, 'push', [jid, tid], '18:00']
];

// Týdenní rozvrh (od dneška dál ho appka doplňuje sama) + historie posledních 5 týdnů
const planIds = {};
for (const [wd, plan, who, time] of SCHEDULE) {
	const r = await J('POST', '/api/plans', { weekday: wd, time, ...PLANS[plan], user_ids: who, start_date: TODAY });
	planIds[wd] = r.id;
}
let created = [];
for (let d = -35; d < 0; d++) {
	const date = day(d);
	for (const [wd, plan, who, time] of SCHEDULE) {
		if (weekday(date) !== wd) continue;
		const r = await J('POST', '/api/workouts', { date, time, ...PLANS[plan], user_ids: who, plan_id: planIds[wd] });
		created.push({ id: r.ids[0], date, d, plan, who });
	}
}
// Dnešek – vždy ať je co cvičit (jednorázový trénink, pokud dnes rozvrh nic společného nemá)
const todayIdx = weekday(TODAY);
if (!SCHEDULE.some(([wd, , who]) => wd === todayIdx && who.length > 1)) {
	await J('POST', '/api/workouts', { date: TODAY, time: '18:00', ...PLANS.legs, title: 'Nohy (navíc)', user_ids: [jid, tid] });
}

// Záznamy výkonů pro minulé tréninky
const cl = { [jid]: J, [tid]: T };
for (const w of created.filter((c) => c.d < 0)) {
	const weeksAgo = Math.floor(-w.d / 7);
	const prog = 5 - weeksAgo; // 0..5
	const wes = db.prepare('SELECT we.*, e.name, e.kind FROM workout_exercises we JOIN exercises e ON e.id = we.exercise_id WHERE workout_id = ?').all(w.id);
	for (const uid of w.who) {
		// občas vynechaný trénink / nedokončený
		const skip = (w.d === -9 && uid === tid) || (w.d === -16 && uid === jid);
		if (skip) continue;
		const partial = w.d === -2 && uid === jid;
		for (const [i, we] of wes.entries()) {
			if (we.user_id && we.user_id !== uid) continue;
			if (partial && i >= 2) continue;
			const b = BASE[we.name] || [null, null, 10];
			const baseW = uid === jid ? b[0] : b[1];
			const step = baseW == null || baseW === 0 ? 0 : baseW >= 40 ? 2.5 : baseW >= 10 ? 1 : 0.5;
			const weight = baseW == null ? null : baseW === 0 ? null : baseW + step * prog;
			const reps = b[2] == null ? null : b[2] + (baseW === 0 ? prog : 0);
			const duration = we.kind === 'time' ? 30 + prog * 5 : null;
			await cl[uid]('PUT', `/api/logs/${we.id}`, { sets: we.sets, reps, weight, duration, done: true });
		}
	}
}

// Hodnocení náročnosti: Jakub poslední 3× „na doraz“ (ukázka návrhu odlehčení), Tereza různě
const fb = db.prepare('SELECT * FROM workout_feedback ORDER BY completed_at').all();
const jfb = fb.filter((f) => f.user_id === jid);
for (const [i, f] of jfb.entries()) await J('PUT', `/api/feedback/${f.workout_id}`, { rating: i >= jfb.length - 3 ? 3 : 1 + (i % 2) });
for (const [i, f] of fb.filter((f) => f.user_id === tid).entries()) await T('PUT', `/api/feedback/${f.workout_id}`, { rating: [2, 1, 2, 3][i % 4] });
// Povzbuzení
const lastJ = jfb.at(-1);
const lastT = fb.filter((f) => f.user_id === tid).at(-1);
if (lastJ) {
	await T('POST', '/api/reactions', { workout_id: lastJ.workout_id, to_user: jid, emoji: '🔥' });
	await T('POST', '/api/reactions', { workout_id: lastJ.workout_id, to_user: jid, emoji: '💪' });
}
if (lastT) await J('POST', '/api/reactions', { workout_id: lastT.workout_id, to_user: tid, emoji: '👏' });

// Tělesné míry
for (let k = 5; k >= 0; k--) {
	const date = day(-7 * k);
	await J('POST', '/api/metrics', { date, weight: 84.2 - (5 - k) * 0.3, waist: 88 - (5 - k) * 0.4, chest: 102, arm: 36 + (5 - k) * 0.1 });
	await T('POST', '/api/metrics', { date, weight: 63.5 - (5 - k) * 0.2, waist: 70 - (5 - k) * 0.3, hips: 98, thigh: 56 });
}

// Export
const TABLES = [
	'workout_feedback', 'reactions', 'weekly_plans', 'plan_skips', 'users', 'body_areas', 'muscle_groups', 'equipment', 'exercises', 'exercise_groups', 'exercise_equipment', 'user_exercise',
	'workouts', 'workout_users', 'workout_groups', 'workout_exercises', 'exercise_logs', 'templates', 'template_groups', 'template_exercises', 'body_metrics'
];
const out = { seedToday: TODAY };
for (const t of TABLES) out[t] = db.prepare(`SELECT * FROM ${t}`).all();
for (const u of out.users) u.password_hash = '';
out.current = jid;
out.kv = { sharedGoal: 12 };
const file = new URL('./mock/seed.json', import.meta.url);
fs.writeFileSync(file, JSON.stringify(out));
console.log('seed.json:', Object.fromEntries(TABLES.map((t) => [t, out[t].length])));

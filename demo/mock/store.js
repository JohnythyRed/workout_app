// Úložiště proklikatelné ukázky: tabulky jako pole objektů, uložené v localStorage telefonu.
import seed from './seed.json';
import { today, addDays, fromISO } from '$lib/dates.js';

const KEY = 'cviceni-demo-v3';

const TABLES = [
	'users', 'body_areas', 'muscle_groups', 'equipment', 'exercises', 'exercise_groups', 'exercise_equipment',
	'user_exercise', 'workouts', 'workout_users', 'workout_groups', 'workout_exercises', 'exercise_logs',
	'templates', 'template_groups', 'template_exercises', 'body_metrics', 'weekly_plans', 'plan_skips', 'workout_feedback', 'reactions'
];

/** Posune všechna data v ukázce tak, aby „dnes“ ze seedu odpovídalo skutečnému dnešku. */
function shiftDates(data) {
	const diff = Math.round((fromISO(today()) - fromISO(data.seedToday)) / 864e5);
	if (!diff) return data;
	const sh = (d) => (d ? addDays(d, diff) : d);
	for (const w of data.workouts) w.date = sh(w.date);
	for (const l of data.exercise_logs) l.date = sh(l.date);
	for (const m of data.body_metrics) m.date = sh(m.date);
	for (const p of data.weekly_plans || []) p.start_date = sh(p.start_date);
	for (const k of data.plan_skips || []) k.date = sh(k.date);
	for (const f of data.workout_feedback || []) f.completed_at = sh(f.completed_at.slice(0, 10)) + f.completed_at.slice(10);
	for (const r of data.reactions || []) r.created_at = sh(r.created_at.slice(0, 10)) + r.created_at.slice(10);
	data.seedToday = today();
	return data;
}

function load() {
	try {
		const raw = localStorage.getItem(KEY);
		if (raw) return JSON.parse(raw);
	} catch {}
	return shiftDates(structuredClone(seed));
}

export const S = load();
for (const t of TABLES) S[t] ??= [];
S.current ??= S.users[0]?.id ?? null;

let timer;
export function persist() {
	clearTimeout(timer);
	timer = setTimeout(() => {
		try {
			localStorage.setItem(KEY, JSON.stringify(S));
		} catch {
			// Plné úložiště (např. velké obrázky) – ukázka běží dál jen v paměti.
		}
	}, 100);
}

export function resetDemo() {
	try {
		localStorage.removeItem(KEY);
	} catch {}
	location.hash = '#/';
	location.reload();
}

export function nextId(table) {
	return S[table].reduce((m, r) => Math.max(m, r.id || 0), 0) + 1;
}

const NO_ID = new Set(['workout_feedback', 'plan_skips', 'exercise_groups', 'exercise_equipment', 'user_exercise', 'workout_users', 'workout_groups', 'template_groups']);

export function insert(table, row) {
	const r = !NO_ID.has(table) && row.id == null ? { ...row, id: nextId(table) } : row;
	S[table].push(r);
	persist();
	return r;
}

export function remove(table, pred) {
	S[table] = S[table].filter((r) => !pred(r));
	persist();
}

export const nocase = (a, b) => String(a).localeCompare(String(b), 'cs', { sensitivity: 'base' });

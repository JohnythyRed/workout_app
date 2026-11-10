import { db, kvGet, kvSet } from './db.js';
import { estimate1RM } from '$lib/calc.js';
import { addDays, today, weekStart, weekdayIndex } from '$lib/dates.js';

const num = (v) => (v === '' || v == null || Number.isNaN(Number(v)) ? null : Number(v));
const int = (v) => (num(v) == null ? null : Math.round(Number(v)));

/* ───────────── Taxonomie a vybavení ───────────── */

export function getTaxonomy() {
	const areas = db.prepare('SELECT * FROM body_areas ORDER BY sort, id').all();
	const groups = db.prepare('SELECT * FROM muscle_groups ORDER BY sort, id').all();
	return areas.map((a) => ({ ...a, groups: groups.filter((g) => g.area_id === a.id) }));
}

export function getEquipment() {
	return db.prepare('SELECT * FROM equipment ORDER BY name COLLATE NOCASE').all();
}

/* ───────────── Cviky ───────────── */

function attachExerciseRelations(rows) {
	if (!rows.length) return rows;
	const groups = db.prepare('SELECT * FROM exercise_groups').all();
	const eq = db.prepare('SELECT * FROM exercise_equipment').all();
	return rows.map((e) => ({
		...e,
		images: JSON.parse(e.images || '[]'),
		display_layout: e.display_layout ? JSON.parse(e.display_layout) : null,
		group_ids: groups.filter((g) => g.exercise_id === e.id).map((g) => g.group_id),
		equipment_ids: eq.filter((x) => x.exercise_id === e.id).map((x) => x.equipment_id)
	}));
}

export function listExercises() {
	return attachExerciseRelations(db.prepare('SELECT * FROM exercises ORDER BY name COLLATE NOCASE').all());
}

export function getExercise(id) {
	const row = db.prepare('SELECT * FROM exercises WHERE id = ?').get(id);
	return row ? attachExerciseRelations([row])[0] : null;
}

export function saveExercise(data, id = null) {
	const fields = {
		name: String(data.name || '').trim() || 'Bez názvu',
		description: data.description || '',
		kind: ['weight', 'bodyweight', 'time'].includes(data.kind) ? data.kind : 'weight',
		unilateral: data.unilateral ? 1 : 0,
		owner_id: data.owner_id ? Number(data.owner_id) : null,
		video_url: data.video_url?.trim() || null,
		video_file: data.video_file || null,
		images: JSON.stringify(data.images || []),
		rest_seconds: int(data.rest_seconds),
		display_layout: data.display_layout ? JSON.stringify(data.display_layout) : null
	};
	return db.transaction(() => {
		if (id) {
			db.prepare(
				`UPDATE exercises SET name=@name, description=@description, kind=@kind, unilateral=@unilateral, owner_id=@owner_id,
				 video_url=@video_url, video_file=@video_file, images=@images, rest_seconds=@rest_seconds, display_layout=@display_layout WHERE id=@id`
			).run({ ...fields, id });
		} else {
			id = db
				.prepare(
					`INSERT INTO exercises (name, description, kind, unilateral, owner_id, video_url, video_file, images, rest_seconds, display_layout)
					 VALUES (@name, @description, @kind, @unilateral, @owner_id, @video_url, @video_file, @images, @rest_seconds, @display_layout)`
				)
				.run(fields).lastInsertRowid;
		}
		db.prepare('DELETE FROM exercise_groups WHERE exercise_id = ?').run(id);
		db.prepare('DELETE FROM exercise_equipment WHERE exercise_id = ?').run(id);
		for (const g of data.group_ids || []) db.prepare('INSERT INTO exercise_groups VALUES (?, ?)').run(id, g);
		for (const e of data.equipment_ids || []) db.prepare('INSERT INTO exercise_equipment VALUES (?, ?)').run(id, e);
		return id;
	})();
}

export function getUserExercise(userId, exerciseId) {
	return db.prepare('SELECT * FROM user_exercise WHERE user_id = ? AND exercise_id = ?').get(userId, exerciseId) || null;
}

export function saveUserExercise(userId, exerciseId, data) {
	db.prepare(
		`INSERT INTO user_exercise (user_id, exercise_id, one_rm, target_weight, target_reps, notes) VALUES (?, ?, ?, ?, ?, ?)
		 ON CONFLICT(user_id, exercise_id) DO UPDATE SET one_rm=excluded.one_rm, target_weight=excluded.target_weight,
		 target_reps=excluded.target_reps, notes=excluded.notes`
	).run(userId, exerciseId, num(data.one_rm), num(data.target_weight), int(data.target_reps), data.notes || null);
}

export function exerciseHistory(userId, exerciseId) {
	return db
		.prepare(
			`SELECT * FROM exercise_logs WHERE user_id = ? AND exercise_id = ? AND done = 1 ORDER BY date, id`
		)
		.all(userId, exerciseId)
		.map((l) => ({ ...l, e1rm: estimate1RM(l.weight, l.reps) }));
}

export function lastPerformance(userId, exerciseId, beforeDate, excludeWeId = null) {
	return (
		db
			.prepare(
				`SELECT * FROM exercise_logs WHERE user_id = ? AND exercise_id = ? AND done = 1 AND date <= ?
				 AND (workout_exercise_id IS NULL OR workout_exercise_id != ?) ORDER BY date DESC, id DESC LIMIT 1`
			)
			.get(userId, exerciseId, beforeDate, excludeWeId ?? -1) || null
	);
}

export function personalRecords(userId, exerciseId) {
	const hist = exerciseHistory(userId, exerciseId);
	let maxWeight = null;
	let maxE1rm = null;
	let maxReps = null;
	let maxDuration = null;
	for (const h of hist) {
		if (h.weight != null && (maxWeight == null || h.weight > maxWeight.weight)) maxWeight = h;
		if (h.e1rm != null && (maxE1rm == null || h.e1rm > maxE1rm.e1rm)) maxE1rm = h;
		if (h.reps != null && (maxReps == null || h.reps > maxReps.reps)) maxReps = h;
		if (h.duration != null && (maxDuration == null || h.duration > maxDuration.duration)) maxDuration = h;
	}
	return { maxWeight, maxE1rm, maxReps, maxDuration };
}

/* ───────────── Tréninky ───────────── */

function participants(workoutId) {
	return db.prepare('SELECT user_id FROM workout_users WHERE workout_id = ?').all(workoutId).map((r) => r.user_id);
}

/** Pokrok uživatele v tréninku: { done, total }. */
export function workoutProgress(workoutId, userId) {
	const r = db
		.prepare(
			`SELECT COUNT(*) AS total, SUM(CASE WHEN l.done = 1 THEN 1 ELSE 0 END) AS done
			 FROM workout_exercises we
			 LEFT JOIN exercise_logs l ON l.workout_exercise_id = we.id AND l.user_id = ?
			 WHERE we.workout_id = ? AND (we.user_id IS NULL OR we.user_id = ?)`
		)
		.get(userId, workoutId, userId);
	return { done: r.done || 0, total: r.total || 0 };
}

export function workoutsInRange(from, to) {
	const rows = db.prepare('SELECT * FROM workouts WHERE date BETWEEN ? AND ? ORDER BY date, time').all(from, to);
	const groups = db.prepare(
		'SELECT wg.group_id, mg.name FROM workout_groups wg JOIN muscle_groups mg ON mg.id = wg.group_id WHERE wg.workout_id = ?'
	);
	return rows.map((w) => {
		const users = participants(w.id);
		return {
			...w,
			user_ids: users,
			groups: groups.all(w.id),
			progress: Object.fromEntries(users.map((u) => [u, workoutProgress(w.id, u)]))
		};
	});
}

export function getWorkout(id) {
	const w = db.prepare('SELECT * FROM workouts WHERE id = ?').get(id);
	if (!w) return null;
	return {
		...w,
		user_ids: participants(id),
		group_ids: db.prepare('SELECT group_id FROM workout_groups WHERE workout_id = ?').all(id).map((r) => r.group_id),
		exercises: db
			.prepare(
				`SELECT we.*, e.name, e.kind, e.unilateral FROM workout_exercises we JOIN exercises e ON e.id = we.exercise_id
				 WHERE we.workout_id = ? ORDER BY we.sort, we.id`
			)
			.all(id)
	};
}

/** Detail tréninku pro konkrétního uživatele – jen jeho cviky a záznamy. */
export function getWorkoutForUser(id, userId) {
	const w = getWorkout(id);
	if (!w) return null;
	const exercises = w.exercises
		.filter((we) => we.user_id == null || we.user_id === userId)
		.map((we) => {
			const ex = getExercise(we.exercise_id);
			const log =
				db.prepare('SELECT * FROM exercise_logs WHERE workout_exercise_id = ? AND user_id = ?').get(we.id, userId) || null;
			return {
				...we,
				exercise: ex,
				log,
				prev: lastPerformance(userId, we.exercise_id, w.date, we.id),
				mine: getUserExercise(userId, we.exercise_id)
			};
		});
	// Jak náročné bylo minule (podle hodnocení tréninku, ve kterém byl cvik naposledy)
	for (const e of exercises) {
		if (!e.prev?.workout_exercise_id) continue;
		const r = db
			.prepare('SELECT wf.rating FROM workout_feedback wf JOIN workout_exercises we ON we.workout_id = wf.workout_id WHERE we.id = ? AND wf.user_id = ?')
			.get(e.prev.workout_exercise_id, userId);
		e.prevRating = r?.rating ?? null;
	}
	return { ...w, exercises, progress: workoutProgress(id, userId), feedback: getFeedback(id, userId) };
}

function writeWorkoutChildren(id, data) {
	db.prepare('DELETE FROM workout_users WHERE workout_id = ?').run(id);
	db.prepare('DELETE FROM workout_groups WHERE workout_id = ?').run(id);
	for (const u of data.user_ids || []) db.prepare('INSERT INTO workout_users (workout_id, user_id) VALUES (?, ?)').run(id, u);
	for (const g of data.group_ids || []) db.prepare('INSERT INTO workout_groups VALUES (?, ?)').run(id, g);

	// Cviky: zachovat existující řádky (kvůli záznamům), nové vložit, chybějící smazat.
	const keep = new Set();
	(data.exercises || []).forEach((ex, i) => {
		const vals = [ex.exercise_id, ex.user_id || null, i, int(ex.sets) ?? 3, int(ex.reps_min), int(ex.reps_max), int(ex.duration), int(ex.superset)];
		if (ex.id) {
			db.prepare(
				`UPDATE workout_exercises SET exercise_id=?, user_id=?, sort=?, sets=?, reps_min=?, reps_max=?, duration=?, superset=? WHERE id=? AND workout_id=?`
			).run(...vals, ex.id, id);
			keep.add(Number(ex.id));
		} else {
			const nid = db
				.prepare(
					`INSERT INTO workout_exercises (exercise_id, user_id, sort, sets, reps_min, reps_max, duration, superset, workout_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
				)
				.run(...vals, id).lastInsertRowid;
			keep.add(Number(nid));
		}
	});
	for (const r of db.prepare('SELECT id FROM workout_exercises WHERE workout_id = ?').all(id)) {
		if (!keep.has(r.id)) db.prepare('DELETE FROM workout_exercises WHERE id = ?').run(r.id);
	}
}

/** Vytvoří trénink (data.plan_id = vygenerováno z týdenního rozvrhu). Vrací [id]. */
export function createWorkout(data, createdBy) {
	return db.transaction(() => {
		const id = db
			.prepare('INSERT INTO workouts (date, time, title, notes, plan_id, created_by) VALUES (?, ?, ?, ?, ?, ?)')
			.run(data.date, data.time || null, data.title || '', data.notes || '', data.plan_id ?? null, createdBy).lastInsertRowid;
		writeWorkoutChildren(id, { ...data, exercises: (data.exercises || []).map(({ id: _, ...e }) => e) });
		return [id];
	})();
}

export function updateWorkout(id, data) {
	db.transaction(() => {
		const old = db.prepare('SELECT * FROM workouts WHERE id = ?').get(id);
		db.prepare('UPDATE workouts SET date=?, time=?, title=?, notes=? WHERE id=?').run(
			data.date,
			data.time || null,
			data.title || '',
			data.notes || '',
			id
		);
		writeWorkoutChildren(id, data);
		if (old && (old.date !== data.date || old.time !== (data.time || null))) {
			db.prepare('UPDATE workout_users SET notified = 0 WHERE workout_id = ?').run(id);
		}
		// Přesunutý trénink z rozvrhu: původní den už znovu nevytvářet
		if (old?.plan_id && old.date !== data.date) skipPlanDate(old.plan_id, old.date);
		db.prepare('UPDATE exercise_logs SET date = ? WHERE workout_exercise_id IN (SELECT id FROM workout_exercises WHERE workout_id = ?)').run(
			data.date,
			id
		);
	})();
}

export function deleteWorkout(id, scope = 'one') {
	const w = db.prepare('SELECT * FROM workouts WHERE id = ?').get(id);
	if (!w) return;
	if (scope === 'future' && w.plan_id) {
		// Ukončit opakování: smazat rozvrh od tohoto dne dál
		db.transaction(() => {
			removeFuturePlanWorkouts(w.plan_id, w.date);
			db.prepare('DELETE FROM workouts WHERE id = ?').run(id);
			db.prepare('UPDATE workouts SET plan_id = NULL WHERE plan_id = ?').run(w.plan_id);
			db.prepare('DELETE FROM weekly_plans WHERE id = ?').run(w.plan_id);
		})();
		return;
	}
	if (w.plan_id) skipPlanDate(w.plan_id, w.date);
	db.prepare('DELETE FROM workouts WHERE id = ?').run(id);
}

export function copyWorkout(id, date) {
	const w = getWorkout(id);
	if (!w) return null;
	return createWorkout({ ...w, date, plan_id: null }, w.created_by)[0];
}

/* ───────────── Záznamy výkonu ───────────── */

export function saveLog(weId, userId, data) {
	const we = db
		.prepare('SELECT we.*, w.date FROM workout_exercises we JOIN workouts w ON w.id = we.workout_id WHERE we.id = ?')
		.get(weId);
	if (!we) return null;
	const before = personalRecords(userId, we.exercise_id);
	db.prepare(
		`INSERT INTO exercise_logs (workout_exercise_id, exercise_id, user_id, date, sets, reps, weight, duration, done, updated_at)
		 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
		 ON CONFLICT(workout_exercise_id, user_id) DO UPDATE SET sets=excluded.sets, reps=excluded.reps, weight=excluded.weight,
		 duration=excluded.duration, done=excluded.done, updated_at=excluded.updated_at`
	).run(weId, we.exercise_id, userId, we.date, int(data.sets), int(data.reps), num(data.weight), int(data.duration), data.done ? 1 : 0);

	// Nový osobní rekord?
	const records = [];
	if (data.done) {
		const w = num(data.weight);
		const r = int(data.reps);
		const e = estimate1RM(w, r);
		if (w != null && before.maxWeight && w > before.maxWeight.weight) records.push(`nejvyšší váha ${w} kg`);
		if (e != null && before.maxE1rm && e > before.maxE1rm.e1rm + 0.01) records.push(`odhad 1RM ${Math.round(e * 10) / 10} kg`);
		const d = int(data.duration);
		if (d != null && before.maxDuration && d > before.maxDuration.duration) records.push(`nejdelší čas ${d} s`);
		if (w == null && r != null && before.maxReps && r > before.maxReps.reps && (we.duration == null)) records.push(`nejvíc opakování ${r}`);
	}
	const progress = workoutProgress(we.workout_id, userId);
	const justCompleted = markCompleted(we.workout_id, userId, progress);
	return { records, progress, justCompleted, workoutId: we.workout_id, title: justCompleted ? workoutTitle(we.workout_id) : null };
}

/* ───────────── Dokončení, hodnocení, povzbuzení ───────────── */

const nowIso = () => {
	const d = new Date();
	const p = (n) => String(n).padStart(2, '0');
	return `${today()}T${p(d.getHours())}:${p(d.getMinutes())}`;
};

/** Zapíše dokončení tréninku (jen poprvé). Vrací true, pokud byl trénink právě dokončen. */
function markCompleted(workoutId, userId, progress) {
	if (!progress.total || progress.done < progress.total) return false;
	if (db.prepare('SELECT 1 FROM workout_feedback WHERE workout_id = ? AND user_id = ?').get(workoutId, userId)) return false;
	const w = db.prepare('SELECT date, time FROM workouts WHERE id = ?').get(workoutId);
	const at = w.date < today() ? `${w.date}T${w.time || '12:00'}` : nowIso();
	db.prepare('INSERT INTO workout_feedback (workout_id, user_id, completed_at) VALUES (?, ?, ?)').run(workoutId, userId, at);
	return true;
}

export function getFeedback(workoutId, userId) {
	return db.prepare('SELECT * FROM workout_feedback WHERE workout_id = ? AND user_id = ?').get(workoutId, userId) || null;
}

export function setRating(workoutId, userId, rating) {
	const r = [1, 2, 3].includes(Number(rating)) ? Number(rating) : null;
	if (getFeedback(workoutId, userId)) db.prepare('UPDATE workout_feedback SET rating = ? WHERE workout_id = ? AND user_id = ?').run(r, workoutId, userId);
	else db.prepare('INSERT INTO workout_feedback (workout_id, user_id, rating, completed_at) VALUES (?, ?, ?, ?)').run(workoutId, userId, r, nowIso());
}

/** Hodnocení posledních dokončených tréninků (nejnovější první). */
export function recentRatings(userId, n = 3) {
	return db
		.prepare('SELECT rating FROM workout_feedback WHERE user_id = ? AND rating IS NOT NULL ORDER BY completed_at DESC LIMIT ?')
		.all(userId, n)
		.map((r) => r.rating);
}

function groupLabel(workoutId) {
	return (
		db
			.prepare('SELECT mg.name FROM workout_groups wg JOIN muscle_groups mg ON mg.id = wg.group_id WHERE wg.workout_id = ?')
			.all(workoutId)
			.map((g) => g.name)
			.join(', ') || 'Trénink'
	);
}

export function workoutTitle(workoutId) {
	const w = db.prepare('SELECT title FROM workouts WHERE id = ?').get(workoutId);
	return w?.title || groupLabel(workoutId);
}

/** Dokončené tréninky ostatních za posledních 7 dní + moje reakce na ně. */
export function partnerFeed(userId) {
	return db
		.prepare(
			`SELECT wf.workout_id, wf.user_id, wf.completed_at, u.name FROM workout_feedback wf JOIN users u ON u.id = wf.user_id
			 WHERE wf.user_id != ? AND wf.completed_at >= ? ORDER BY wf.completed_at DESC LIMIT 6`
		)
		.all(userId, addDays(today(), -6))
		.map((r) => ({
			...r,
			title: workoutTitle(r.workout_id),
			mine: db.prepare('SELECT emoji FROM reactions WHERE workout_id = ? AND from_user = ? AND to_user = ?').all(r.workout_id, userId, r.user_id).map((x) => x.emoji)
		}));
}

/** Přidá / odebere reakci. Vrací true, pokud byla přidána. */
export function toggleReaction(fromUser, workoutId, toUser, emoji) {
	const ex = db.prepare('SELECT id FROM reactions WHERE workout_id = ? AND from_user = ? AND to_user = ? AND emoji = ?').get(workoutId, fromUser, toUser, emoji);
	if (ex) {
		db.prepare('DELETE FROM reactions WHERE id = ?').run(ex.id);
		return false;
	}
	db.prepare('INSERT INTO reactions (workout_id, from_user, to_user, emoji, created_at) VALUES (?, ?, ?, ?, ?)').run(workoutId, fromUser, toUser, emoji, nowIso());
	return true;
}

/** Nepřečtené reakce pro uživatele. */
export function unseenReactions(userId) {
	return db
		.prepare(`SELECT r.*, u.name FROM reactions r JOIN users u ON u.id = r.from_user WHERE r.to_user = ? AND r.seen = 0 ORDER BY r.created_at DESC`)
		.all(userId)
		.map((r) => ({ ...r, title: workoutTitle(r.workout_id) }));
}

export function markReactionsSeen(userId) {
	db.prepare('UPDATE reactions SET seen = 1 WHERE to_user = ?').run(userId);
}

/** Společný měsíční cíl: tréninky „spolu“, které dokončili všichni účastníci. */
export function sharedGoal() {
	const goal = kvGet('sharedGoal') ?? 12;
	const month = today().slice(0, 7);
	let done = 0;
	for (const w of db.prepare('SELECT id FROM workouts WHERE date LIKE ? AND date <= ?').all(`${month}%`, today())) {
		const users = db.prepare('SELECT user_id FROM workout_users WHERE workout_id = ?').all(w.id).map((r) => r.user_id);
		if (users.length >= 2 && users.every((u) => getFeedback(w.id, u))) done++;
	}
	return { goal, done };
}

export function setSharedGoal(n) {
	kvSet('sharedGoal', Math.max(1, Math.min(60, Math.round(Number(n) || 12))));
}

/* ───────────── Šablony ───────────── */

export function listTemplates() {
	const ts = db.prepare('SELECT * FROM templates ORDER BY name COLLATE NOCASE').all();
	return ts.map((t) => getTemplate(t.id));
}

export function getTemplate(id) {
	const t = db.prepare('SELECT * FROM templates WHERE id = ?').get(id);
	if (!t) return null;
	return {
		...t,
		group_ids: db.prepare('SELECT group_id FROM template_groups WHERE template_id = ?').all(id).map((r) => r.group_id),
		exercises: db
			.prepare(
				`SELECT te.*, e.name, e.kind FROM template_exercises te JOIN exercises e ON e.id = te.exercise_id WHERE template_id = ? ORDER BY sort, te.id`
			)
			.all(id)
	};
}

export function saveTemplate(data, id = null, userId = null) {
	return db.transaction(() => {
		if (id) db.prepare('UPDATE templates SET name = ? WHERE id = ?').run(data.name, id);
		else id = db.prepare('INSERT INTO templates (name, created_by) VALUES (?, ?)').run(data.name || 'Šablona', userId).lastInsertRowid;
		db.prepare('DELETE FROM template_groups WHERE template_id = ?').run(id);
		db.prepare('DELETE FROM template_exercises WHERE template_id = ?').run(id);
		for (const g of data.group_ids || []) db.prepare('INSERT INTO template_groups VALUES (?, ?)').run(id, g);
		(data.exercises || []).forEach((e, i) =>
			db
				.prepare(
					'INSERT INTO template_exercises (template_id, exercise_id, sort, sets, reps_min, reps_max, duration, superset) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
				)
				.run(id, e.exercise_id, i, int(e.sets) ?? 3, int(e.reps_min), int(e.reps_max), int(e.duration), int(e.superset))
		);
		return id;
	})();
}

/* ───────────── Tělesné míry ───────────── */

export const METRICS = { weight: 'Váha (kg)', waist: 'Pas (cm)', hips: 'Boky (cm)', chest: 'Hrudník (cm)', arm: 'Paže (cm)', thigh: 'Stehno (cm)' };

export function listMetrics(userId) {
	return db.prepare('SELECT * FROM body_metrics WHERE user_id = ? ORDER BY date').all(userId);
}

export function saveMetrics(userId, data) {
	const vals = Object.keys(METRICS).map((k) => num(data[k]));
	db.prepare(
		`INSERT INTO body_metrics (user_id, date, ${Object.keys(METRICS).join(', ')}) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
		 ON CONFLICT(user_id, date) DO UPDATE SET ${Object.keys(METRICS)
				.map((k) => `${k}=excluded.${k}`)
				.join(', ')}`
	).run(userId, data.date || today(), ...vals);
}

/* ───────────── Statistiky ───────────── */

/** Dokončené tréninky uživatele (všechny cviky odškrtnuté). */
export function completedWorkouts(userId, from = '0000-00-00', to = '9999-99-99') {
	const ws = db
		.prepare(
			`SELECT w.* FROM workouts w JOIN workout_users wu ON wu.workout_id = w.id WHERE wu.user_id = ? AND w.date BETWEEN ? AND ? ORDER BY w.date`
		)
		.all(userId, from, to);
	return ws.filter((w) => {
		const p = workoutProgress(w.id, userId);
		return p.total > 0 && p.done === p.total;
	});
}

export function userStats(userId) {
	const t = today();
	const done = completedWorkouts(userId, '0000-00-00', t);
	const year = t.slice(0, 4);
	const month = t.slice(0, 7);

	// Série týdnů v řadě s aspoň jedním dokončeným tréninkem
	const weeks = new Set(done.map((w) => weekStart(w.date)));
	let streak = 0;
	let wk = weekStart(t);
	if (!weeks.has(wk)) wk = addDays(wk, -7); // aktuální týden ještě může běžet
	while (weeks.has(wk)) {
		streak++;
		wk = addDays(wk, -7);
	}

	// Tento týden
	const ws = weekStart(t);
	const planned = db
		.prepare(
			`SELECT COUNT(*) AS c FROM workouts w JOIN workout_users wu ON wu.workout_id = w.id WHERE wu.user_id = ? AND w.date BETWEEN ? AND ?`
		)
		.get(userId, ws, addDays(ws, 6)).c;
	const doneWeek = done.filter((w) => w.date >= ws && w.date <= addDays(ws, 6)).length;

	// Oblasti: kdy naposledy trénované (podle odcvičených cviků)
	const areaRows = db
		.prepare(
			`SELECT ba.id, ba.name, mg.id AS gid, mg.name AS gname, MAX(l.date) AS last
			 FROM muscle_groups mg JOIN body_areas ba ON ba.id = mg.area_id
			 LEFT JOIN exercise_groups eg ON eg.group_id = mg.id
			 LEFT JOIN exercise_logs l ON l.exercise_id = eg.exercise_id AND l.user_id = ? AND l.done = 1
			 GROUP BY mg.id ORDER BY ba.sort, mg.sort`
		)
		.all(userId);

	const volumeWeeks = [];
	for (let i = 7; i >= 0; i--) {
		const from = addDays(ws, -7 * i);
		const to = addDays(from, 6);
		const r = db
			.prepare(
				`SELECT COALESCE(SUM(COALESCE(sets,1) * COALESCE(reps,0) * COALESCE(weight,0)),0) AS vol, COUNT(*) AS cnt
				 FROM exercise_logs WHERE user_id = ? AND done = 1 AND date BETWEEN ? AND ?`
			)
			.get(userId, from, to);
		volumeWeeks.push({ week: from, volume: r.vol, count: r.cnt, workouts: done.filter((w) => w.date >= from && w.date <= to).length });
	}

	return {
		total: done.length,
		year: done.filter((w) => w.date.startsWith(year)).length,
		month: done.filter((w) => w.date.startsWith(month)).length,
		streak,
		week: { planned, done: doneWeek },
		groups: areaRows,
		volumeWeeks
	};
}

/** Osobní rekordy uživatele přes všechny cviky. */
export function allRecords(userId) {
	const exs = db
		.prepare(
			`SELECT DISTINCT e.id, e.name, e.kind FROM exercise_logs l JOIN exercises e ON e.id = l.exercise_id WHERE l.user_id = ? AND l.done = 1 ORDER BY e.name`
		)
		.all(userId);
	return exs.map((e) => ({ ...e, ...personalRecords(userId, e.id) }));
}

/* ───────────── Úpravy volané z API ───────────── */

export function deleteExercise(id) {
	db.prepare('DELETE FROM exercises WHERE id = ?').run(id);
}

export function deleteTemplate(id) {
	db.prepare('DELETE FROM templates WHERE id = ?').run(id);
}

export function deleteMetric(userId, id) {
	db.prepare('DELETE FROM body_metrics WHERE id = ? AND user_id = ?').run(id, userId);
}

/** Správa oblastí, skupin svalů a vybavení. Vrací false u neznámé operace. */
export function taxonomyOp(b) {
	const name = String(b.name || '').trim();
	switch (b.op) {
		case 'addArea':
			db.prepare('INSERT INTO body_areas (name, sort) VALUES (?, (SELECT COALESCE(MAX(sort),0)+1 FROM body_areas))').run(name);
			break;
		case 'renameArea':
			db.prepare('UPDATE body_areas SET name = ? WHERE id = ?').run(name, b.id);
			break;
		case 'deleteArea':
			db.prepare('DELETE FROM body_areas WHERE id = ?').run(b.id);
			break;
		case 'addGroup':
			db.prepare('INSERT INTO muscle_groups (area_id, name, sort) VALUES (?, ?, (SELECT COALESCE(MAX(sort),0)+1 FROM muscle_groups))').run(b.area_id, name);
			break;
		case 'renameGroup':
			db.prepare('UPDATE muscle_groups SET name = ?, area_id = COALESCE(?, area_id) WHERE id = ?').run(name, b.area_id ?? null, b.id);
			break;
		case 'deleteGroup':
			db.prepare('DELETE FROM muscle_groups WHERE id = ?').run(b.id);
			break;
		case 'addEquipment':
			db.prepare('INSERT INTO equipment (name, at_home, at_gym) VALUES (?, ?, ?)').run(name, b.at_home ? 1 : 0, b.at_gym ? 1 : 0);
			break;
		case 'updateEquipment':
			db.prepare('UPDATE equipment SET name = ?, at_home = ?, at_gym = ? WHERE id = ?').run(name, b.at_home ? 1 : 0, b.at_gym ? 1 : 0, b.id);
			break;
		case 'deleteEquipment':
			db.prepare('DELETE FROM equipment WHERE id = ?').run(b.id);
			break;
		default:
			return false;
	}
	return true;
}

/* ───────────── Týdenní rozvrh ───────────── */

const PLAN_WEEKS = 8; // kolik týdnů dopředu se tréninky z rozvrhu vytváří

function parsePlan(p) {
	if (!p) return null;
	const exercises = JSON.parse(p.exercises || '[]').map((e) => {
		const ex = db.prepare('SELECT name, kind FROM exercises WHERE id = ?').get(e.exercise_id);
		return { ...e, name: ex?.name, kind: ex?.kind };
	}).filter((e) => e.name);
	return { ...p, user_ids: JSON.parse(p.user_ids || '[]'), group_ids: JSON.parse(p.group_ids || '[]'), exercises };
}

export function listPlans() {
	return db.prepare('SELECT * FROM weekly_plans ORDER BY weekday, time').all().map(parsePlan);
}

export function getPlan(id) {
	return parsePlan(db.prepare('SELECT * FROM weekly_plans WHERE id = ?').get(id));
}

function skipPlanDate(planId, date) {
	db.prepare('INSERT OR IGNORE INTO plan_skips (plan_id, date) VALUES (?, ?)').run(planId, date);
}

/** Smaže budoucí tréninky z rozvrhu, ve kterých ještě nikdo nic nezapsal. */
function removeFuturePlanWorkouts(planId, from) {
	const ws = db.prepare('SELECT id FROM workouts WHERE plan_id = ? AND date >= ?').all(planId, from);
	for (const w of ws) {
		const logged = db
			.prepare('SELECT 1 FROM exercise_logs l JOIN workout_exercises we ON we.id = l.workout_exercise_id WHERE we.workout_id = ? LIMIT 1')
			.get(w.id);
		if (!logged) db.prepare('DELETE FROM workouts WHERE id = ?').run(w.id);
	}
}

export function savePlan(data, id = null, userId = null) {
	const fields = {
		weekday: Math.max(0, Math.min(6, Number(data.weekday) || 0)),
		time: data.time || null,
		title: data.title || '',
		notes: data.notes || '',
		user_ids: JSON.stringify(data.user_ids || []),
		group_ids: JSON.stringify(data.group_ids || []),
		exercises: JSON.stringify(
			(data.exercises || []).map((e) => ({
				exercise_id: e.exercise_id, user_id: e.user_id || null, sets: int(e.sets) ?? 3, reps_min: int(e.reps_min),
				reps_max: int(e.reps_max), duration: int(e.duration), superset: int(e.superset)
			}))
		)
	};
	return db.transaction(() => {
		if (id) {
			db.prepare(
				'UPDATE weekly_plans SET weekday=@weekday, time=@time, title=@title, notes=@notes, user_ids=@user_ids, group_ids=@group_ids, exercises=@exercises WHERE id=@id'
			).run({ ...fields, id });
			removeFuturePlanWorkouts(id, today());
		} else {
			id = db
				.prepare(
					`INSERT INTO weekly_plans (weekday, time, title, notes, user_ids, group_ids, exercises, start_date, created_by)
					 VALUES (@weekday, @time, @title, @notes, @user_ids, @group_ids, @exercises, @start_date, @created_by)`
				)
				.run({ ...fields, start_date: data.start_date || today(), created_by: userId }).lastInsertRowid;
		}
		ensurePlans();
		return id;
	})();
}

export function deletePlan(id) {
	db.transaction(() => {
		removeFuturePlanWorkouts(id, today());
		db.prepare('UPDATE workouts SET plan_id = NULL WHERE plan_id = ?').run(id);
		db.prepare('DELETE FROM weekly_plans WHERE id = ?').run(id);
	})();
}

/** Doplní do kalendáře tréninky z rozvrhu na PLAN_WEEKS týdnů dopředu. */
export function ensurePlans() {
	const t = today();
	const horizon = addDays(t, PLAN_WEEKS * 7 - 1);
	const exists = db.prepare('SELECT 1 FROM workouts WHERE plan_id = ? AND date = ?');
	const skipped = db.prepare('SELECT 1 FROM plan_skips WHERE plan_id = ? AND date = ?');
	for (const p of listPlans()) {
		let d = p.start_date > t ? p.start_date : t;
		while (weekdayIndex(d) !== p.weekday) d = addDays(d, 1);
		for (; d <= horizon; d = addDays(d, 7)) {
			if (exists.get(p.id, d) || skipped.get(p.id, d)) continue;
			createWorkout({ ...p, date: d, plan_id: p.id }, p.created_by);
		}
	}
}

// Náhrada src/lib/server/queries.js pro ukázku – stejné funkce, data v paměti telefonu.
import { S, insert, remove, persist, nocase } from './store.js';
import { estimate1RM } from '$lib/calc.js';
import { addDays, today, weekStart, weekdayIndex } from '$lib/dates.js';

const num = (v) => (v === '' || v == null || Number.isNaN(Number(v)) ? null : Number(v));
const int = (v) => (num(v) == null ? null : Math.round(Number(v)));
const bySort = (a, b) => a.sort - b.sort || a.id - b.id;

/* ───────────── Taxonomie a vybavení ───────────── */

export function getTaxonomy() {
	const groups = [...S.muscle_groups].sort(bySort);
	return [...S.body_areas].sort(bySort).map((a) => ({ ...a, groups: groups.filter((g) => g.area_id === a.id) }));
}

export function getEquipment() {
	return [...S.equipment].sort((a, b) => nocase(a.name, b.name));
}

/* ───────────── Cviky ───────────── */

function withRelations(e) {
	return {
		...e,
		images: JSON.parse(e.images || '[]'),
		display_layout: e.display_layout ? JSON.parse(e.display_layout) : null,
		group_ids: S.exercise_groups.filter((g) => g.exercise_id === e.id).map((g) => g.group_id),
		equipment_ids: S.exercise_equipment.filter((x) => x.exercise_id === e.id).map((x) => x.equipment_id)
	};
}

export function listExercises() {
	return [...S.exercises].sort((a, b) => nocase(a.name, b.name)).map(withRelations);
}

export function getExercise(id) {
	const e = S.exercises.find((x) => x.id === id);
	return e ? withRelations(e) : null;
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
	if (id) Object.assign(S.exercises.find((e) => e.id === id), fields);
	else id = insert('exercises', { ...fields, created_at: new Date().toISOString() }).id;
	remove('exercise_groups', (r) => r.exercise_id === id);
	remove('exercise_equipment', (r) => r.exercise_id === id);
	for (const g of data.group_ids || []) insert('exercise_groups', { exercise_id: id, group_id: g });
	for (const e of data.equipment_ids || []) insert('exercise_equipment', { exercise_id: id, equipment_id: e });
	persist();
	return id;
}

export function deleteExercise(id) {
	const weIds = new Set(S.workout_exercises.filter((w) => w.exercise_id === id).map((w) => w.id));
	remove('exercises', (r) => r.id === id);
	remove('exercise_groups', (r) => r.exercise_id === id);
	remove('exercise_equipment', (r) => r.exercise_id === id);
	remove('user_exercise', (r) => r.exercise_id === id);
	remove('workout_exercises', (r) => r.exercise_id === id);
	remove('exercise_logs', (r) => r.exercise_id === id || weIds.has(r.workout_exercise_id));
	remove('template_exercises', (r) => r.exercise_id === id);
}

export function getUserExercise(userId, exerciseId) {
	return S.user_exercise.find((r) => r.user_id === userId && r.exercise_id === exerciseId) || null;
}

export function saveUserExercise(userId, exerciseId, data) {
	const vals = { one_rm: num(data.one_rm), target_weight: num(data.target_weight), target_reps: int(data.target_reps), notes: data.notes || null };
	const r = getUserExercise(userId, exerciseId);
	if (r) Object.assign(r, vals);
	else insert('user_exercise', { user_id: userId, exercise_id: exerciseId, ...vals });
	persist();
}

const byDateId = (a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.id - b.id);

export function exerciseHistory(userId, exerciseId) {
	return S.exercise_logs
		.filter((l) => l.user_id === userId && l.exercise_id === exerciseId && l.done)
		.sort(byDateId)
		.map((l) => ({ ...l, e1rm: estimate1RM(l.weight, l.reps) }));
}

export function lastPerformance(userId, exerciseId, beforeDate, excludeWeId = null) {
	const list = S.exercise_logs
		.filter((l) => l.user_id === userId && l.exercise_id === exerciseId && l.done && l.date <= beforeDate && (l.workout_exercise_id == null || l.workout_exercise_id !== (excludeWeId ?? -1)))
		.sort(byDateId);
	return list.at(-1) || null;
}

export function personalRecords(userId, exerciseId) {
	let maxWeight = null, maxE1rm = null, maxReps = null, maxDuration = null;
	for (const h of exerciseHistory(userId, exerciseId)) {
		if (h.weight != null && (maxWeight == null || h.weight > maxWeight.weight)) maxWeight = h;
		if (h.e1rm != null && (maxE1rm == null || h.e1rm > maxE1rm.e1rm)) maxE1rm = h;
		if (h.reps != null && (maxReps == null || h.reps > maxReps.reps)) maxReps = h;
		if (h.duration != null && (maxDuration == null || h.duration > maxDuration.duration)) maxDuration = h;
	}
	return { maxWeight, maxE1rm, maxReps, maxDuration };
}

/* ───────────── Tréninky ───────────── */

const participants = (wid) => S.workout_users.filter((r) => r.workout_id === wid).map((r) => r.user_id);
const groupName = (gid) => S.muscle_groups.find((g) => g.id === gid)?.name;

export function workoutProgress(workoutId, userId) {
	const wes = S.workout_exercises.filter((we) => we.workout_id === workoutId && (we.user_id == null || we.user_id === userId));
	const done = wes.filter((we) => S.exercise_logs.some((l) => l.workout_exercise_id === we.id && l.user_id === userId && l.done)).length;
	return { done, total: wes.length };
}

const byDateTime = (a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || ''));

export function workoutsInRange(from, to) {
	return S.workouts
		.filter((w) => w.date >= from && w.date <= to)
		.sort(byDateTime)
		.map((w) => {
			const users = participants(w.id);
			return {
				...w,
				user_ids: users,
				groups: S.workout_groups.filter((g) => g.workout_id === w.id).map((g) => ({ group_id: g.group_id, name: groupName(g.group_id) })),
				progress: Object.fromEntries(users.map((u) => [u, workoutProgress(w.id, u)]))
			};
		});
}

export function getWorkout(id) {
	const w = S.workouts.find((x) => x.id === id);
	if (!w) return null;
	return {
		...w,
		user_ids: participants(id),
		group_ids: S.workout_groups.filter((g) => g.workout_id === id).map((g) => g.group_id),
		exercises: S.workout_exercises
			.filter((we) => we.workout_id === id)
			.sort(bySort)
			.map((we) => {
				const e = S.exercises.find((x) => x.id === we.exercise_id);
				return { ...we, name: e?.name, kind: e?.kind, unilateral: e?.unilateral };
			})
	};
}

export function getWorkoutForUser(id, userId) {
	const w = getWorkout(id);
	if (!w) return null;
	const exercises = w.exercises
		.filter((we) => we.user_id == null || we.user_id === userId)
		.map((we) => ({
			...we,
			exercise: getExercise(we.exercise_id),
			log: S.exercise_logs.find((l) => l.workout_exercise_id === we.id && l.user_id === userId) || null,
			prev: lastPerformance(userId, we.exercise_id, w.date, we.id),
			mine: getUserExercise(userId, we.exercise_id)
		}));
	for (const e of exercises) {
		if (!e.prev?.workout_exercise_id) continue;
		const pwe = S.workout_exercises.find((x) => x.id === e.prev.workout_exercise_id);
		e.prevRating = pwe ? getFeedback(pwe.workout_id, userId)?.rating ?? null : null;
	}
	return { ...w, exercises, progress: workoutProgress(id, userId), feedback: getFeedback(id, userId) };
}

function writeWorkoutChildren(id, data) {
	remove('workout_users', (r) => r.workout_id === id);
	remove('workout_groups', (r) => r.workout_id === id);
	for (const u of data.user_ids || []) insert('workout_users', { workout_id: id, user_id: u, notified: 0 });
	for (const g of data.group_ids || []) insert('workout_groups', { workout_id: id, group_id: g });
	const keep = new Set();
	(data.exercises || []).forEach((ex, i) => {
		const vals = {
			exercise_id: ex.exercise_id, user_id: ex.user_id || null, sort: i, sets: int(ex.sets) ?? 3,
			reps_min: int(ex.reps_min), reps_max: int(ex.reps_max), duration: int(ex.duration), superset: int(ex.superset)
		};
		const existing = ex.id && S.workout_exercises.find((r) => r.id === Number(ex.id) && r.workout_id === id);
		if (existing) {
			Object.assign(existing, vals);
			keep.add(existing.id);
		} else keep.add(insert('workout_exercises', { ...vals, workout_id: id }).id);
	});
	const gone = new Set(S.workout_exercises.filter((r) => r.workout_id === id && !keep.has(r.id)).map((r) => r.id));
	remove('workout_exercises', (r) => gone.has(r.id));
	remove('exercise_logs', (r) => gone.has(r.workout_exercise_id));
}

export function createWorkout(data, createdBy) {
	const id = insert('workouts', { date: data.date, time: data.time || null, title: data.title || '', notes: data.notes || '', series_id: null, plan_id: data.plan_id ?? null, created_by: createdBy }).id;
	writeWorkoutChildren(id, { ...data, exercises: (data.exercises || []).map(({ id: _, ...e }) => e) });
	return [id];
}

export function updateWorkout(id, data) {
	const w = S.workouts.find((x) => x.id === id);
	if (w.plan_id && w.date !== data.date) skipPlanDate(w.plan_id, w.date);
	Object.assign(w, { date: data.date, time: data.time || null, title: data.title || '', notes: data.notes || '' });
	writeWorkoutChildren(id, data);
	const weIds = new Set(S.workout_exercises.filter((r) => r.workout_id === id).map((r) => r.id));
	for (const l of S.exercise_logs) if (weIds.has(l.workout_exercise_id)) l.date = data.date;
	persist();
}

function dropWorkouts(ids) {
	const weIds = new Set(S.workout_exercises.filter((r) => ids.has(r.workout_id)).map((r) => r.id));
	remove('workouts', (r) => ids.has(r.id));
	remove('workout_users', (r) => ids.has(r.workout_id));
	remove('workout_groups', (r) => ids.has(r.workout_id));
	remove('workout_exercises', (r) => ids.has(r.workout_id));
	remove('exercise_logs', (r) => weIds.has(r.workout_exercise_id));
	remove('workout_feedback', (r) => ids.has(r.workout_id));
	remove('reactions', (r) => ids.has(r.workout_id));
}

export function deleteWorkout(id, scope = 'one') {
	const w = S.workouts.find((x) => x.id === id);
	if (!w) return;
	if (scope === 'future' && w.plan_id) {
		removeFuturePlanWorkouts(w.plan_id, w.date);
		dropWorkouts(new Set([id]));
		for (const x of S.workouts) if (x.plan_id === w.plan_id) x.plan_id = null;
		remove('weekly_plans', (r) => r.id === w.plan_id);
		return;
	}
	if (w.plan_id) skipPlanDate(w.plan_id, w.date);
	dropWorkouts(new Set([id]));
}

export function copyWorkout(id, date) {
	const w = getWorkout(id);
	if (!w) return null;
	return createWorkout({ ...w, date, plan_id: null }, w.created_by)[0];
}

/* ───────────── Záznamy výkonu ───────────── */

export function saveLog(weId, userId, data) {
	const we = S.workout_exercises.find((r) => r.id === weId);
	if (!we) return null;
	const w = S.workouts.find((x) => x.id === we.workout_id);
	const before = personalRecords(userId, we.exercise_id);
	const vals = { sets: int(data.sets), reps: int(data.reps), weight: num(data.weight), duration: int(data.duration), done: data.done ? 1 : 0, updated_at: new Date().toISOString() };
	const log = S.exercise_logs.find((l) => l.workout_exercise_id === weId && l.user_id === userId);
	if (log) Object.assign(log, vals);
	else insert('exercise_logs', { workout_exercise_id: weId, exercise_id: we.exercise_id, user_id: userId, date: w.date, ...vals });
	persist();

	const records = [];
	if (data.done) {
		const wt = num(data.weight);
		const r = int(data.reps);
		const e = estimate1RM(wt, r);
		if (wt != null && before.maxWeight && wt > before.maxWeight.weight) records.push(`nejvyšší váha ${wt} kg`);
		if (e != null && before.maxE1rm && e > before.maxE1rm.e1rm + 0.01) records.push(`odhad 1RM ${Math.round(e * 10) / 10} kg`);
		const d = int(data.duration);
		if (d != null && before.maxDuration && d > before.maxDuration.duration) records.push(`nejdelší čas ${d} s`);
		if (wt == null && r != null && before.maxReps && r > before.maxReps.reps && we.duration == null) records.push(`nejvíc opakování ${r}`);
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

function markCompleted(workoutId, userId, progress) {
	if (!progress.total || progress.done < progress.total) return false;
	if (getFeedback(workoutId, userId)) return false;
	const w = S.workouts.find((x) => x.id === workoutId);
	const at = w.date < today() ? `${w.date}T${w.time || '12:00'}` : nowIso();
	insert('workout_feedback', { workout_id: workoutId, user_id: userId, rating: null, completed_at: at });
	return true;
}

export function getFeedback(workoutId, userId) {
	return S.workout_feedback.find((f) => f.workout_id === workoutId && f.user_id === userId) || null;
}

export function setRating(workoutId, userId, rating) {
	const r = [1, 2, 3].includes(Number(rating)) ? Number(rating) : null;
	const f = getFeedback(workoutId, userId);
	if (f) f.rating = r;
	else insert('workout_feedback', { workout_id: workoutId, user_id: userId, rating: r, completed_at: nowIso() });
	persist();
}

export function recentRatings(userId, n = 3) {
	return S.workout_feedback
		.filter((f) => f.user_id === userId && f.rating != null)
		.sort((a, b) => b.completed_at.localeCompare(a.completed_at))
		.slice(0, n)
		.map((f) => f.rating);
}

function groupLabel(workoutId) {
	return S.workout_groups.filter((g) => g.workout_id === workoutId).map((g) => groupName(g.group_id)).join(', ') || 'Trénink';
}

export function workoutTitle(workoutId) {
	return S.workouts.find((w) => w.id === workoutId)?.title || groupLabel(workoutId);
}

export function partnerFeed(userId) {
	const from = addDays(today(), -6);
	return S.workout_feedback
		.filter((f) => f.user_id !== userId && f.completed_at >= from && S.workouts.some((w) => w.id === f.workout_id))
		.sort((a, b) => b.completed_at.localeCompare(a.completed_at))
		.slice(0, 6)
		.map((f) => ({
			...f,
			name: S.users.find((u) => u.id === f.user_id)?.name,
			title: workoutTitle(f.workout_id),
			mine: S.reactions.filter((r) => r.workout_id === f.workout_id && r.from_user === userId && r.to_user === f.user_id).map((r) => r.emoji)
		}));
}

export function toggleReaction(fromUser, workoutId, toUser, emoji) {
	const ex = S.reactions.find((r) => r.workout_id === workoutId && r.from_user === fromUser && r.to_user === toUser && r.emoji === emoji);
	if (ex) {
		remove('reactions', (r) => r === ex);
		return false;
	}
	insert('reactions', { workout_id: workoutId, from_user: fromUser, to_user: toUser, emoji, created_at: nowIso(), seen: 0 });
	return true;
}

export function unseenReactions(userId) {
	return S.reactions
		.filter((r) => r.to_user === userId && !r.seen)
		.sort((a, b) => b.created_at.localeCompare(a.created_at))
		.map((r) => ({ ...r, name: S.users.find((u) => u.id === r.from_user)?.name, title: workoutTitle(r.workout_id) }));
}

export function markReactionsSeen(userId) {
	for (const r of S.reactions) if (r.to_user === userId) r.seen = 1;
	persist();
}

export function sharedGoal() {
	const goal = S.kv?.sharedGoal ?? 12;
	const month = today().slice(0, 7);
	let done = 0;
	for (const w of S.workouts.filter((w) => w.date.startsWith(month) && w.date <= today())) {
		const users = participants(w.id);
		if (users.length >= 2 && users.every((u) => getFeedback(w.id, u))) done++;
	}
	return { goal, done };
}

export function setSharedGoal(n) {
	S.kv = { ...(S.kv || {}), sharedGoal: Math.max(1, Math.min(60, Math.round(Number(n) || 12))) };
	persist();
}

/* ───────────── Šablony ───────────── */

export function getTemplate(id) {
	const t = S.templates.find((x) => x.id === id);
	if (!t) return null;
	return {
		...t,
		group_ids: S.template_groups.filter((g) => g.template_id === id).map((g) => g.group_id),
		exercises: S.template_exercises
			.filter((te) => te.template_id === id)
			.sort(bySort)
			.map((te) => {
				const e = S.exercises.find((x) => x.id === te.exercise_id);
				return { ...te, name: e?.name, kind: e?.kind };
			})
	};
}

export function listTemplates() {
	return [...S.templates].sort((a, b) => nocase(a.name, b.name)).map((t) => getTemplate(t.id));
}

export function saveTemplate(data, id = null, userId = null) {
	if (id) S.templates.find((t) => t.id === id).name = data.name;
	else id = insert('templates', { name: data.name || 'Šablona', created_by: userId }).id;
	remove('template_groups', (r) => r.template_id === id);
	remove('template_exercises', (r) => r.template_id === id);
	for (const g of data.group_ids || []) insert('template_groups', { template_id: id, group_id: g });
	(data.exercises || []).forEach((e, i) =>
		insert('template_exercises', {
			template_id: id, exercise_id: e.exercise_id, sort: i, sets: int(e.sets) ?? 3,
			reps_min: int(e.reps_min), reps_max: int(e.reps_max), duration: int(e.duration), superset: int(e.superset)
		})
	);
	persist();
	return id;
}

export function deleteTemplate(id) {
	remove('templates', (r) => r.id === id);
	remove('template_groups', (r) => r.template_id === id);
	remove('template_exercises', (r) => r.template_id === id);
}

/* ───────────── Tělesné míry ───────────── */

export const METRICS = { weight: 'Váha (kg)', waist: 'Pas (cm)', hips: 'Boky (cm)', chest: 'Hrudník (cm)', arm: 'Paže (cm)', thigh: 'Stehno (cm)' };

export function listMetrics(userId) {
	return S.body_metrics.filter((m) => m.user_id === userId).sort((a, b) => a.date.localeCompare(b.date));
}

export function saveMetrics(userId, data) {
	const date = data.date || today();
	const vals = Object.fromEntries(Object.keys(METRICS).map((k) => [k, num(data[k])]));
	const m = S.body_metrics.find((r) => r.user_id === userId && r.date === date);
	if (m) Object.assign(m, vals);
	else insert('body_metrics', { user_id: userId, date, ...vals });
	persist();
}

export function deleteMetric(userId, id) {
	remove('body_metrics', (r) => r.id === id && r.user_id === userId);
}

/* ───────────── Statistiky ───────────── */

export function completedWorkouts(userId, from = '0000-00-00', to = '9999-99-99') {
	return S.workouts
		.filter((w) => w.date >= from && w.date <= to && participants(w.id).includes(userId))
		.sort((a, b) => a.date.localeCompare(b.date))
		.filter((w) => {
			const p = workoutProgress(w.id, userId);
			return p.total > 0 && p.done === p.total;
		});
}

export function userStats(userId) {
	const t = today();
	const done = completedWorkouts(userId, '0000-00-00', t);
	const year = t.slice(0, 4);
	const month = t.slice(0, 7);

	const weeks = new Set(done.map((w) => weekStart(w.date)));
	let streak = 0;
	let wk = weekStart(t);
	if (!weeks.has(wk)) wk = addDays(wk, -7);
	while (weeks.has(wk)) {
		streak++;
		wk = addDays(wk, -7);
	}

	const ws = weekStart(t);
	const we = addDays(ws, 6);
	const planned = S.workouts.filter((w) => w.date >= ws && w.date <= we && participants(w.id).includes(userId)).length;
	const doneWeek = done.filter((w) => w.date >= ws && w.date <= we).length;

	const myLogs = S.exercise_logs.filter((l) => l.user_id === userId && l.done);
	const areas = [...S.body_areas].sort(bySort);
	const groups = [];
	for (const a of areas) {
		for (const g of S.muscle_groups.filter((x) => x.area_id === a.id).sort(bySort)) {
			const exIds = new Set(S.exercise_groups.filter((eg) => eg.group_id === g.id).map((eg) => eg.exercise_id));
			const last = myLogs.filter((l) => exIds.has(l.exercise_id)).reduce((m, l) => (m == null || l.date > m ? l.date : m), null);
			groups.push({ id: a.id, name: a.name, gid: g.id, gname: g.name, last });
		}
	}

	const volumeWeeks = [];
	for (let i = 7; i >= 0; i--) {
		const from = addDays(ws, -7 * i);
		const to = addDays(from, 6);
		const logs = myLogs.filter((l) => l.date >= from && l.date <= to);
		volumeWeeks.push({
			week: from,
			volume: logs.reduce((s, l) => s + (l.sets ?? 1) * (l.reps ?? 0) * (l.weight ?? 0), 0),
			count: logs.length,
			workouts: done.filter((w) => w.date >= from && w.date <= to).length
		});
	}

	return {
		total: done.length,
		year: done.filter((w) => w.date.startsWith(year)).length,
		month: done.filter((w) => w.date.startsWith(month)).length,
		streak,
		week: { planned, done: doneWeek },
		groups,
		volumeWeeks
	};
}

export function allRecords(userId) {
	const ids = [...new Set(S.exercise_logs.filter((l) => l.user_id === userId && l.done).map((l) => l.exercise_id))];
	return ids
		.map((id) => S.exercises.find((e) => e.id === id))
		.filter(Boolean)
		.sort((a, b) => nocase(a.name, b.name))
		.map((e) => ({ id: e.id, name: e.name, kind: e.kind, ...personalRecords(userId, e.id) }));
}

/* ───────────── Taxonomie – úpravy ───────────── */

const maxSort = (t) => S[t].reduce((m, r) => Math.max(m, r.sort || 0), 0) + 1;

function dropGroups(ids) {
	remove('muscle_groups', (r) => ids.has(r.id));
	remove('exercise_groups', (r) => ids.has(r.group_id));
	remove('workout_groups', (r) => ids.has(r.group_id));
	remove('template_groups', (r) => ids.has(r.group_id));
}

export function taxonomyOp(b) {
	const name = String(b.name || '').trim();
	switch (b.op) {
		case 'addArea':
			insert('body_areas', { name, sort: maxSort('body_areas') });
			break;
		case 'renameArea':
			S.body_areas.find((a) => a.id === b.id).name = name;
			break;
		case 'deleteArea':
			dropGroups(new Set(S.muscle_groups.filter((g) => g.area_id === b.id).map((g) => g.id)));
			remove('body_areas', (r) => r.id === b.id);
			break;
		case 'addGroup':
			insert('muscle_groups', { area_id: b.area_id, name, sort: maxSort('muscle_groups') });
			break;
		case 'renameGroup': {
			const g = S.muscle_groups.find((x) => x.id === b.id);
			g.name = name;
			if (b.area_id) g.area_id = b.area_id;
			break;
		}
		case 'deleteGroup':
			dropGroups(new Set([b.id]));
			break;
		case 'addEquipment':
			insert('equipment', { name, at_home: b.at_home ? 1 : 0, at_gym: b.at_gym ? 1 : 0 });
			break;
		case 'updateEquipment':
			Object.assign(S.equipment.find((e) => e.id === b.id), { name, at_home: b.at_home ? 1 : 0, at_gym: b.at_gym ? 1 : 0 });
			break;
		case 'deleteEquipment':
			remove('equipment', (r) => r.id === b.id);
			remove('exercise_equipment', (r) => r.equipment_id === b.id);
			break;
		default:
			return false;
	}
	persist();
	return true;
}

/* ───────────── Týdenní rozvrh ───────────── */

const PLAN_WEEKS = 8;

function parsePlan(p) {
	if (!p) return null;
	const exercises = JSON.parse(p.exercises || '[]')
		.map((e) => {
			const ex = S.exercises.find((x) => x.id === e.exercise_id);
			return { ...e, name: ex?.name, kind: ex?.kind };
		})
		.filter((e) => e.name);
	return { ...p, user_ids: JSON.parse(p.user_ids || '[]'), group_ids: JSON.parse(p.group_ids || '[]'), exercises };
}

export function listPlans() {
	return [...S.weekly_plans].sort((a, b) => a.weekday - b.weekday || (a.time || '').localeCompare(b.time || '')).map(parsePlan);
}

export function getPlan(id) {
	return parsePlan(S.weekly_plans.find((p) => p.id === id));
}

function skipPlanDate(planId, date) {
	if (!S.plan_skips.some((s) => s.plan_id === planId && s.date === date)) insert('plan_skips', { plan_id: planId, date });
}

function removeFuturePlanWorkouts(planId, from) {
	const ids = new Set();
	for (const w of S.workouts.filter((x) => x.plan_id === planId && x.date >= from)) {
		const weIds = new Set(S.workout_exercises.filter((we) => we.workout_id === w.id).map((we) => we.id));
		if (!S.exercise_logs.some((l) => weIds.has(l.workout_exercise_id))) ids.add(w.id);
	}
	if (ids.size) dropWorkouts(ids);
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
	if (id) {
		Object.assign(S.weekly_plans.find((p) => p.id === id), fields);
		removeFuturePlanWorkouts(id, today());
	} else {
		id = insert('weekly_plans', { ...fields, start_date: data.start_date || today(), created_by: userId }).id;
	}
	ensurePlans();
	persist();
	return id;
}

export function deletePlan(id) {
	removeFuturePlanWorkouts(id, today());
	for (const w of S.workouts) if (w.plan_id === id) w.plan_id = null;
	remove('weekly_plans', (r) => r.id === id);
	remove('plan_skips', (r) => r.plan_id === id);
}

export function ensurePlans() {
	const t = today();
	const horizon = addDays(t, PLAN_WEEKS * 7 - 1);
	for (const p of listPlans()) {
		let d = p.start_date > t ? p.start_date : t;
		while (weekdayIndex(d) !== p.weekday) d = addDays(d, 1);
		for (; d <= horizon; d = addDays(d, 7)) {
			const date = d;
			if (S.workouts.some((w) => w.plan_id === p.id && w.date === date) || S.plan_skips.some((s) => s.plan_id === p.id && s.date === date)) continue;
			createWorkout({ ...p, date, plan_id: p.id }, p.created_by);
		}
	}
}

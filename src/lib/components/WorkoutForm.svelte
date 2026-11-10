<script>
	import { goto } from '$app/navigation';
	import { api } from '$lib/api.js';
	import { toast, askText } from '$lib/ui.svelte.js';
	import { DAY_NAMES, addDays, weekdayIndex } from '$lib/dates.js';
	import ExercisePicker from './ExercisePicker.svelte';
	import Icon from './Icon.svelte';

	let { workout = null, date = null, data, template = null, mode = 'workout', initialTemplate = null } = $props();
	const isT = mode === 'template';
	const me = data.user.id;
	const partner = data.users.find((u) => u.id !== me);
	const exById = Object.fromEntries(data.exercises.map((e) => [e.id, e]));

	const toRows = (list) =>
		(list || []).map((x, i, arr) => ({
			id: x.id && workout ? x.id : undefined,
			exercise_id: x.exercise_id,
			name: x.name ?? exById[x.exercise_id]?.name,
			kind: x.kind ?? exById[x.exercise_id]?.kind,
			user_id: x.user_id ?? null,
			sets: x.sets ?? 3,
			reps_min: x.reps_min ?? '',
			reps_max: x.reps_max ?? '',
			duration: x.duration ?? '',
			linkPrev: i > 0 && x.superset != null && x.superset === arr[i - 1].superset
		}));

	let f = $state({
		name: template?.name ?? '',
		date: workout?.date ?? date,
		time: workout?.time ?? '18:00',
		title: workout?.title ?? '',
		notes: workout?.notes ?? '',
		user_ids: workout?.user_ids ?? (partner ? [me, partner.id] : [me]),
		group_ids: workout?.group_ids ?? template?.group_ids ?? [],
		exercises: toRows(workout?.exercises ?? template?.exercises)
	});
	let repeat = $state(false);
	let weekdays = $state(date ? [weekdayIndex(date)] : []);
	let until = $state(date ? addDays(date, 56) : '');
	let picking = $state(false);
	let saving = $state(false);

	const whoOptions = [
		...(partner ? [{ label: 'Spolu', ids: [me, partner.id] }] : []),
		{ label: 'Jen já', ids: [me] },
		...(partner ? [{ label: `Jen ${partner.name}`, ids: [partner.id] }] : [])
	];
	const sameIds = (a, b) => a.length === b.length && a.every((x) => b.includes(x));
	const toggleIn = (arr, id) => (arr.includes(id) ? arr.filter((x) => x !== id) : [...arr, id]);
	const nameOf = (id) => data.users.find((u) => u.id === id)?.name;

	function applyTemplate(id) {
		const t = data.templates.find((t) => t.id === Number(id));
		if (!t) return;
		if (!f.title) f.title = t.name;
		f.group_ids = [...new Set([...f.group_ids, ...t.group_ids])];
		f.exercises = [...f.exercises, ...toRows(t.exercises.map(({ id, ...x }) => x))];
	}
	if (initialTemplate) applyTemplate(initialTemplate);

	function addExercise(e) {
		const kindDefaults = e.kind === 'time' ? { duration: 45 } : { reps_min: 8, reps_max: 12 };
		f.exercises = [
			...f.exercises,
			{ exercise_id: e.id, name: e.name, kind: e.kind, user_id: e.owner_id ?? null, sets: 3, reps_min: '', reps_max: '', duration: '', linkPrev: false, ...kindDefaults }
		];
		picking = false;
		toast(`Přidáno: ${e.name}`, 1500);
	}

	function move(i, d) {
		const l = [...f.exercises];
		const j = i + d;
		if (j < 0 || j >= l.length) return;
		[l[i], l[j]] = [l[j], l[i]];
		l[0].linkPrev = false;
		f.exercises = l;
	}

	function payload() {
		let group = 0;
		const exercises = f.exercises.map((r, i, arr) => {
			let superset = null;
			const linkedNext = arr[i + 1]?.linkPrev;
			if (r.linkPrev && i > 0) superset = group;
			else if (linkedNext) superset = ++group;
			return { ...r, superset };
		});
		return { ...f, exercises };
	}

	async function save() {
		if (isT) {
			if (!f.name.trim()) return toast('Vyplň název šablony');
			saving = true;
			const p = payload();
			try {
				const body = { name: f.name, group_ids: p.group_ids, exercises: p.exercises };
				if (template?.id) await api('PUT', `/api/templates/${template.id}`, body, { reload: false });
				else await api('POST', '/api/templates', body, { reload: false });
				goto('/sablony', { invalidateAll: true });
			} finally {
				saving = false;
			}
			return;
		}
		if (!f.user_ids.length) return toast('Vyber, kdo cvičí');
		saving = true;
		try {
			if (workout) {
				await api('PUT', `/api/workouts/${workout.id}`, payload(), { reload: false });
				goto(`/den/${f.date}`, { invalidateAll: true });
			} else {
				const body = { ...payload(), repeat: repeat ? { weekdays, until } : null };
				const r = await api('POST', '/api/workouts', body, { reload: false });
				toast(r.ids.length > 1 ? `Naplánováno ${r.ids.length} tréninků ✓` : 'Naplánováno ✓');
				goto(`/den/${f.date}`);
			}
		} finally {
			saving = false;
		}
	}

	async function saveTemplate() {
		const name = await askText('Název šablony', f.title || 'Můj trénink');
		if (!name) return;
		const p = payload();
		await api('POST', '/api/templates', { name, group_ids: p.group_ids, exercises: p.exercises }, { reload: false });
		toast('Šablona uložena ✓');
	}
</script>

<div class="grid2">
	<div>
		{#if isT}
			<div class="card"><div class="field"><label for="tn">Název šablony</label><input id="tn" bind:value={f.name} /></div></div>
		{:else}
		<div class="card">
			<div class="row">
				<div class="grow field"><label for="d">Datum</label><input id="d" type="date" bind:value={f.date} /></div>
				<div class="grow field"><label for="t">Čas</label><input id="t" type="time" bind:value={f.time} /></div>
			</div>
			<div class="field">
				<span class="lbl">Kdo cvičí</span>
				<div class="chips">
					{#each whoOptions as o}
						<button type="button" class="chip" class:on={sameIds(f.user_ids, o.ids)} onclick={() => (f.user_ids = o.ids)}>{o.label}</button>
					{/each}
				</div>
			</div>
			<div class="field"><label for="ti">Název (nepovinné)</label><input id="ti" placeholder="např. Nohy + zadek" bind:value={f.title} /></div>
			<div class="field"><label for="no">Poznámka</label><input id="no" bind:value={f.notes} /></div>
			{#if !workout}
				<label class="check"><input type="checkbox" bind:checked={repeat} /> Opakovat každý týden</label>
				{#if repeat}
					<div class="chips" style="margin:6px 0">
						{#each DAY_NAMES as dn, i}
							<button type="button" class="chip" class:on={weekdays.includes(i)} onclick={() => (weekdays = toggleIn(weekdays, i))}>{dn}</button>
						{/each}
					</div>
					<div class="field"><label for="u">Do data</label><input id="u" type="date" bind:value={until} /></div>
				{/if}
			{/if}
		</div>
		{/if}

		<div class="card">
			<h2>Cílené skupiny svalů</h2>
			{#each data.taxonomy as a}
				<h3 class="muted small" style="margin:10px 0 6px">{a.name}</h3>
				<div class="chips">
					{#each a.groups as g}
						<button type="button" class="chip" class:on={f.group_ids.includes(g.id)} onclick={() => (f.group_ids = toggleIn(f.group_ids, g.id))}>{g.name}</button>
					{/each}
				</div>
			{/each}
		</div>
	</div>

	<div>
		<div class="card">
			<div class="row between">
				<h2 style="margin:0">Cviky</h2>
				{#if !isT && data.templates.length}
					<select style="width:auto" onchange={(e) => { applyTemplate(e.target.value); e.target.value = ''; }} aria-label="Načíst šablonu">
						<option value="">+ Ze šablony…</option>
						{#each data.templates as t}<option value={t.id}>{t.name}</option>{/each}
					</select>
				{/if}
			</div>
			<ul class="list">
				{#each f.exercises as r, i (r)}
					<li>
						{#if r.linkPrev}<div class="small superset">↕ supersérie s předchozím</div>{/if}
						<div class="row">
							<b class="grow">{i + 1}. {r.name}</b>
							<button type="button" class="small icon ghost" onclick={() => move(i, -1)} disabled={i === 0} aria-label="Nahoru"><Icon name="up" size={16} /></button>
							<button type="button" class="small icon ghost" onclick={() => move(i, 1)} disabled={i === f.exercises.length - 1} aria-label="Dolů"><Icon name="down" size={16} /></button>
							<button type="button" class="small icon ghost danger" onclick={() => (f.exercises = f.exercises.filter((x) => x !== r))} aria-label="Odebrat"><Icon name="x" size={16} /></button>
						</div>
						<div class="row nums">
							<label>Série<input type="number" inputmode="numeric" min="1" bind:value={r.sets} /></label>
							{#if r.kind === 'time'}
								<label>Čas (s)<input type="number" inputmode="numeric" bind:value={r.duration} /></label>
							{:else}
								<label>Opak. od<input type="number" inputmode="numeric" bind:value={r.reps_min} /></label>
								<label>do<input type="number" inputmode="numeric" bind:value={r.reps_max} /></label>
							{/if}
						</div>
						<div class="row">
							{#if !isT && f.user_ids.length > 1}
								<select class="small-sel" bind:value={r.user_id} aria-label="Pro koho">
									<option value={null}>Pro oba</option>
									{#each f.user_ids as uid}<option value={uid}>Jen {nameOf(uid)}</option>{/each}
								</select>
							{/if}
							{#if data.user.settings.supersets && i > 0}
								<label class="check small"><input type="checkbox" bind:checked={r.linkPrev} /> Supersérie s předchozím</label>
							{/if}
						</div>
					</li>
				{:else}
					<li class="empty">Zatím žádné cviky.</li>
				{/each}
			</ul>
			<button type="button" class="soft" style="width:100%" onclick={() => (picking = true)}><Icon name="plus" size={18} /> Přidat cvik</button>
		</div>

		<div class="row">
			<button class="primary grow" onclick={save} disabled={saving}>{isT ? 'Uložit šablonu' : workout ? 'Uložit změny' : 'Naplánovat'}</button>
			{#if !isT}<button onclick={saveTemplate} disabled={!f.exercises.length}>Uložit jako šablonu</button>{/if}
		</div>
	</div>
</div>

{#if picking}
	<ExercisePicker
		exercises={data.exercises}
		taxonomy={data.taxonomy}
		equipment={data.equipment}
		userId={me}
		groupIds={f.group_ids}
		onpick={addExercise}
		onclose={() => (picking = false)}
	/>
{/if}

<style>
	.lbl { display: block; font-weight: 600; font-size: .9rem; margin-bottom: 4px; }
	.nums { margin: 6px 0; flex-wrap: nowrap; }
	.nums label { flex: 1; font-size: .8rem; font-weight: 500; color: var(--muted); margin: 0; }
	.nums input { margin-top: 2px; }
	.small-sel { width: auto; min-height: 36px; padding: 4px 8px; font-size: .9rem; }
	.superset { color: var(--accent-soft-text); background: var(--accent-soft); border-radius: 8px; padding: 2px 8px; display: inline-block; margin-bottom: 4px; font-weight: 600; }
</style>

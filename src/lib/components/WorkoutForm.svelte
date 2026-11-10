<script>
	// Formulář pro: jednorázový trénink, týdenní rozvrh (plan) a šablonu (template).
	import { goto } from '$app/navigation';
	import { slide } from 'svelte/transition';
	import { flip } from 'svelte/animate';
	import { api } from '$lib/api.js';
	import { toast, askText, haptic } from '$lib/ui.svelte.js';
	import { DAY_NAMES, EVERY_DAY, weekdayIndex, today } from '$lib/dates.js';
	import ExercisePicker from './ExercisePicker.svelte';
	import Icon from './Icon.svelte';

	let { workout = null, date = null, data, template = null, plan = null, mode = 'workout', initialTemplate = null, initialWeekly = false } = $props();
	const me = data.user.id;
	const partner = data.users.find((u) => u.id !== me);
	const exById = Object.fromEntries(data.exercises.map((e) => [e.id, e]));
	const eqById = Object.fromEntries(data.equipment.map((e) => [e.id, e]));

	// Druh: 'once' | 'weekly' | 'template'
	let kind = $state(mode === 'template' ? 'template' : mode === 'plan' || initialWeekly ? 'weekly' : 'once');
	const isT = $derived(kind === 'template');
	const isPlan = $derived(kind === 'weekly');
	const canSwitch = mode === 'workout' && !workout;

	let uid = 0;
	const toRows = (list) =>
		(list || []).map((x, i, arr) => ({
			key: ++uid,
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

	const src = workout ?? plan ?? template;
	let f = $state({
		name: template?.name ?? '',
		date: workout?.date ?? date ?? today(),
		weekday: plan?.weekday ?? weekdayIndex(date ?? today()),
		time: src?.time ?? '18:00',
		title: src?.title ?? '',
		notes: src?.notes ?? '',
		user_ids: src?.user_ids ?? (partner ? [me, partner.id] : [me]),
		group_ids: src?.group_ids ?? [],
		exercises: toRows(src?.exercises)
	});
	let picking = $state(false);
	let saving = $state(false);
	let location = $state('all');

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

	const rowFor = (e) => ({
		key: ++uid, exercise_id: e.id, name: e.name, kind: e.kind, user_id: e.owner_id ?? null, sets: 3,
		reps_min: e.kind === 'time' ? '' : 8, reps_max: e.kind === 'time' ? '' : 12, duration: e.kind === 'time' ? 45 : '', linkPrev: false
	});

	function addExercise(e) {
		f.exercises = [...f.exercises, rowFor(e)];
		picking = false;
		toast(`Přidáno: ${e.name}`, 1500);
	}

	/** Doplní ke každé zvolené skupině 2 cviky, které v tréninku ještě nejsou (bez AI – podle knihovny). */
	function suggest() {
		const inList = new Set(f.exercises.map((r) => r.exercise_id));
		const fits = (e) => {
			if (e.owner_id && !f.user_ids.includes(e.owner_id)) return false;
			if (location === 'home') return e.equipment_ids.every((id) => eqById[id]?.at_home);
			if (location === 'gym') return e.equipment_ids.every((id) => eqById[id]?.at_gym);
			return true;
		};
		const shuffle = (a) => a.map((x) => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map((p) => p[1]);
		const added = [];
		for (const g of f.group_ids) {
			const already = f.exercises.filter((r) => exById[r.exercise_id]?.group_ids[0] === g).length + added.filter((e) => e.group_ids[0] === g).length;
			const need = Math.max(0, 2 - already);
			const pool = shuffle(data.exercises.filter((e) => fits(e) && !inList.has(e.id) && !added.includes(e)));
			const primary = pool.filter((e) => e.group_ids[0] === g);
			const secondary = pool.filter((e) => e.group_ids[0] !== g && e.group_ids.includes(g));
			for (const e of [...primary, ...secondary].slice(0, need)) added.push(e);
		}
		if (!added.length) return toast('Ke zvoleným skupinám už nic dalšího nemám');
		f.exercises = [...f.exercises, ...added.map(rowFor)];
		haptic(10);
		toast(`Doplněno ${added.length} cviků`, 1800);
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
			if (r.linkPrev && i > 0) superset = group;
			else if (arr[i + 1]?.linkPrev) superset = ++group;
			const { key, ...rest } = r;
			return { ...rest, superset };
		});
		return { ...f, exercises };
	}

	async function save() {
		if (isT && !f.name.trim()) return toast('Vyplň název šablony');
		if (!isT && !f.user_ids.length) return toast('Vyber, kdo cvičí');
		saving = true;
		const p = payload();
		try {
			if (isT) {
				const body = { name: f.name, group_ids: p.group_ids, exercises: p.exercises };
				if (template?.id) await api('PUT', `/api/templates/${template.id}`, body, { reload: false });
				else await api('POST', '/api/templates', body, { reload: false });
				goto('/sablony', { invalidateAll: true });
			} else if (isPlan) {
				if (plan?.id) await api('PUT', `/api/plans/${plan.id}`, p, { reload: false });
				else await api('POST', '/api/plans', { ...p, start_date: f.date }, { reload: false });
				toast(`Uloženo: ${EVERY_DAY[f.weekday].toLowerCase()} ✓`);
				goto('/rozvrh', { invalidateAll: true });
			} else if (workout) {
				await api('PUT', `/api/workouts/${workout.id}`, p, { reload: false });
				goto(`/den/${f.date}`, { invalidateAll: true });
			} else {
				await api('POST', '/api/workouts', p, { reload: false });
				toast('Naplánováno ✓');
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

{#if canSwitch}
	<div class="kind seg" role="tablist" aria-label="Druh tréninku">
		<button role="tab" aria-selected={kind === 'once'} class:on={kind === 'once'} onclick={() => (kind = 'once')}>Jednorázově</button>
		<button role="tab" aria-selected={kind === 'weekly'} class:on={kind === 'weekly'} onclick={() => { kind = 'weekly'; f.weekday = weekdayIndex(f.date); }}>
			<Icon name="repeat" size={16} /> Každý týden
		</button>
	</div>
{/if}

{#if workout?.plan_id}
	<div class="card tight note">
		<Icon name="repeat" size={18} />
		<span class="grow small">Trénink z týdenního rozvrhu. Změny tady platí <b>jen pro tento den</b>.</span>
		<a class="btn small soft" href="/rozvrh/{workout.plan_id}">Upravit rozvrh</a>
	</div>
{/if}

<div class="grid2">
	<div>
		{#if isT}
			<div class="card"><div class="field"><label for="tn">Název šablony</label><input id="tn" bind:value={f.name} placeholder="např. Push den" /></div></div>
		{:else}
			<div class="card">
				{#if isPlan}
					<span class="lbl">Den v týdnu</span>
					<div class="weekdays">
						{#each DAY_NAMES as dn, i}
							<button type="button" class="wd" class:on={f.weekday === i} onclick={() => (f.weekday = i)} aria-pressed={f.weekday === i}>{dn}</button>
						{/each}
					</div>
					<div class="fields">
						<div class="field"><label for="t">Čas</label><input id="t" type="time" bind:value={f.time} /></div>
						{#if !plan}<div class="field"><label for="sd">Začít od</label><input id="sd" type="date" bind:value={f.date} /></div>{/if}
					</div>
				{:else}
					<div class="fields">
						<div class="field"><label for="d">Datum</label><input id="d" type="date" bind:value={f.date} /></div>
						<div class="field"><label for="t">Čas</label><input id="t" type="time" bind:value={f.time} /></div>
					</div>
				{/if}
				<div class="field">
					<span class="lbl">Kdo cvičí</span>
					<div class="chips">
						{#each whoOptions as o}
							<button type="button" class="chip" class:on={sameIds(f.user_ids, o.ids)} onclick={() => (f.user_ids = o.ids)}>{o.label}</button>
						{/each}
					</div>
				</div>
				<div class="field"><label for="ti">Název (nepovinné)</label><input id="ti" placeholder="např. Nohy a zadek" bind:value={f.title} /></div>
				<div class="field" style="margin:0"><label for="no">Poznámka</label><input id="no" bind:value={f.notes} /></div>
			</div>
		{/if}

		<div class="card">
			<h2>Skupiny svalů</h2>
			{#each data.taxonomy as a}
				<div class="eyebrow area">{a.name}</div>
				<div class="chips">
					{#each a.groups as g}
						<button type="button" class="chip" class:on={f.group_ids.includes(g.id)} onclick={() => (f.group_ids = toggleIn(f.group_ids, g.id))}>{g.name}</button>
					{/each}
				</div>
			{/each}
			{#if f.group_ids.length}
				<div class="suggest" transition:slide={{ duration: 200 }}>
					<div class="seg small-seg">
						{#each [['all', 'Vše'], ['home', 'Doma'], ['gym', 'Posilovna']] as [v, l]}
							<button type="button" class:on={location === v} onclick={() => (location = v)}>{l}</button>
						{/each}
					</div>
					<button type="button" class="soft" onclick={suggest}><Icon name="sparkle" size={18} /> Doplnit cviky</button>
				</div>
			{/if}
		</div>
	</div>

	<div>
		<div class="card">
			<div class="row between">
				<h2 style="margin:0">Cviky <span class="muted num">{f.exercises.length || ''}</span></h2>
				{#if !isT && data.templates?.length}
					<select class="tpl" onchange={(e) => { applyTemplate(e.target.value); e.target.value = ''; }} aria-label="Načíst šablonu">
						<option value="">+ Ze šablony…</option>
						{#each data.templates as t}<option value={t.id}>{t.name}</option>{/each}
					</select>
				{/if}
			</div>
			<ul class="list">
				{#each f.exercises as r, i (r.key)}
					<li animate:flip={{ duration: 250 }} transition:slide={{ duration: 200 }}>
						{#if r.linkPrev}<div class="small superset">🔗 supersérie s předchozím</div>{/if}
						<div class="row">
							<span class="idx num">{i + 1}</span>
							<b class="grow">{r.name}</b>
							<button type="button" class="small icon ghost" onclick={() => move(i, -1)} disabled={i === 0} aria-label="Posunout nahoru"><Icon name="up" size={16} /></button>
							<button type="button" class="small icon ghost" onclick={() => move(i, 1)} disabled={i === f.exercises.length - 1} aria-label="Posunout dolů"><Icon name="down" size={16} /></button>
							<button type="button" class="small icon ghost danger" onclick={() => (f.exercises = f.exercises.filter((x) => x !== r))} aria-label="Odebrat"><Icon name="x" size={16} /></button>
						</div>
						<div class="fields nums">
							<div class="field"><label for="s{r.key}">Série</label><input id="s{r.key}" type="number" inputmode="numeric" min="1" bind:value={r.sets} /></div>
							{#if r.kind === 'time'}
								<div class="field"><label for="d{r.key}">Čas (s)</label><input id="d{r.key}" type="number" inputmode="numeric" bind:value={r.duration} /></div>
							{:else}
								<div class="field"><label for="a{r.key}">Opak. od</label><input id="a{r.key}" type="number" inputmode="numeric" bind:value={r.reps_min} /></div>
								<div class="field"><label for="b{r.key}">do</label><input id="b{r.key}" type="number" inputmode="numeric" bind:value={r.reps_max} /></div>
							{/if}
						</div>
						{#if (!isT && f.user_ids.length > 1) || (data.user.settings.supersets && i > 0)}
							<div class="row">
								{#if !isT && f.user_ids.length > 1}
									<select class="small-sel" bind:value={r.user_id} aria-label="Pro koho">
										<option value={null}>Pro oba</option>
										{#each f.user_ids as id}<option value={id}>Jen {nameOf(id)}</option>{/each}
									</select>
								{/if}
								{#if data.user.settings.supersets && i > 0}
									<label class="check small"><input type="checkbox" bind:checked={r.linkPrev} /> Supersérie s předchozím</label>
								{/if}
							</div>
						{/if}
					</li>
				{:else}
					<li class="empty">Zatím žádné cviky. Vyber skupiny svalů a klepni na „Doplnit cviky“, nebo přidej ručně.</li>
				{/each}
			</ul>
			<button type="button" class="soft block" onclick={() => (picking = true)}><Icon name="plus" size={18} /> Přidat cvik</button>
		</div>

		<div class="actions">
			<button class="primary big grow" onclick={save} disabled={saving}>
				{isT ? 'Uložit šablonu' : isPlan ? (plan ? 'Uložit rozvrh' : `Uložit: ${EVERY_DAY[f.weekday].toLowerCase()}`) : workout ? 'Uložit změny' : 'Naplánovat'}
			</button>
			{#if !isT}<button class="big" onclick={saveTemplate} disabled={!f.exercises.length} title="Uložit jako šablonu">Jako šablonu</button>{/if}
		</div>
		{#if isPlan}
			<p class="small on-bg" style="margin-top:8px">Tréninky se do kalendáře doplňují samy na 8 týdnů dopředu.</p>
		{/if}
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
	.kind { display: flex; width: 100%; margin-bottom: 14px; }
	.kind button { flex: 1; min-height: 44px; font-size: 1rem; }
	.note { display: flex; gap: 10px; align-items: center; }
	.lbl { display: block; font-weight: 600; font-size: .85rem; margin-bottom: 6px; color: var(--muted); }
	.weekdays { display: grid; grid-template-columns: repeat(7, 1fr); gap: 4px; margin-bottom: 14px; }
	.wd { padding: 0; min-height: 46px; border-radius: 14px; font-family: var(--font-display); font-weight: 800; font-size: 1.05rem; text-transform: uppercase; }
	.wd.on { background: var(--accent-grad); color: var(--accent-text); border-color: transparent; box-shadow: 0 4px 14px -4px var(--glow); }
	.area { margin: 12px 0 6px; }
	.suggest { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; margin-top: 16px; padding-top: 14px; border-top: 1px solid var(--border); }
	.small-seg button { min-height: 32px; padding: 2px 10px; font-size: .82rem; }
	.tpl { width: auto; min-height: 38px; padding: 4px 12px; font-size: .9rem; }
	.idx { width: 26px; height: 26px; border-radius: 8px; display: grid; place-items: center; background: var(--accent-soft); color: var(--accent-soft-text); font-size: .95rem; flex-shrink: 0; }
	.nums { margin: 8px 0 6px; grid-template-columns: repeat(3, 1fr); }
	.nums input { text-align: center; }
	.small-sel { width: auto; min-height: 36px; padding: 4px 10px; font-size: .9rem; }
	.superset { color: var(--accent-soft-text); background: var(--accent-soft); border-radius: 8px; padding: 2px 10px; display: inline-block; margin-bottom: 6px; font-weight: 650; }
	.actions { display: flex; gap: 8px; }
</style>

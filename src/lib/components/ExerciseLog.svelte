<script>
	import { api } from '$lib/api.js';
	import { toast, startTimer, unlockAudio } from '$lib/ui.svelte.js';
	import { resolveRest } from '$lib/settings.js';
	import { fmtKg, fmtDuration, roundTo, weightForReps, warmupSets, progressionHint, estimate1RM } from '$lib/calc.js';
	import ExerciseMedia from './ExerciseMedia.svelte';

	let { we, settings, equipmentNames, endsSuperset = true, inSuperset = false, onprogress } = $props();
	const ex = we.exercise;
	const kind = ex.kind;
	const plannedReps = we.reps_max || we.reps_min || null;

	// Doporučená váha z cíle / 1RM
	const suggestion = (() => {
		if (kind !== 'weight' || !plannedReps) return null;
		if (we.mine?.target_weight) return { weight: we.mine.target_weight, why: 'cílová váha' };
		if (we.mine?.one_rm) return { weight: roundTo(weightForReps(we.mine.one_rm, plannedReps), 0.5), why: `z 1RM pro ${plannedReps} opak.` };
		if (we.prev?.weight && we.prev?.reps) return { weight: roundTo(weightForReps(estimate1RM(we.prev.weight, we.prev.reps), plannedReps), 0.5), why: 'podle minula' };
		return null;
	})();

	let sets = $state(we.log?.sets ?? we.sets ?? 3);
	let reps = $state(we.log?.reps ?? we.prev?.reps ?? plannedReps ?? '');
	let weight = $state(we.log?.weight ?? we.prev?.weight ?? suggestion?.weight ?? '');
	let duration = $state(we.log?.duration ?? we.prev?.duration ?? we.duration ?? '');
	let done = $state(!!we.log?.done);
	let open = $state(false);
	let saving = $state(false);

	// Odškrtávání jednotlivých sérií (pomůcka pro časovač, uloženo lokálně)
	const key = `sets-${we.id}`;
	let setsDone = $state((() => {
		try {
			return JSON.parse(localStorage.getItem(key) || '[]');
		} catch {
			return [];
		}
	})());
	$effect(() => {
		try {
			localStorage.setItem(key, JSON.stringify(setsDone));
		} catch {}
	});
	const setCount = $derived(Math.max(1, Number(sets) || 1));

	async function save(markDone = done) {
		saving = true;
		try {
			const r = await api('PUT', `/api/logs/${we.id}`, { sets, reps, weight, duration, done: markDone }, { reload: false });
			done = markDone;
			onprogress?.(r.progress);
			if (r.records?.length) toast(`🎉 Nový rekord: ${r.records.join(', ')}!`, 5000);
		} finally {
			saving = false;
		}
	}

	function toggleSet(i) {
		unlockAudio();
		if (setsDone.includes(i)) {
			setsDone = setsDone.filter((x) => x !== i);
			return;
		}
		setsDone = [...setsDone, i];
		const all = setsDone.length >= setCount;
		if (all && !done) save(true);
		// Pauza po sérii (u supersérie až po posledním cviku skupiny; po poslední sérii ne)
		if (!all && endsSuperset) startTimer(resolveRest(settings, ex), ex.name, { sound: settings.sound, vibrate: settings.vibrate });
	}

	function sameAsLast() {
		if (!we.prev) return;
		sets = we.prev.sets ?? sets;
		reps = we.prev.reps ?? reps;
		weight = we.prev.weight ?? weight;
		duration = we.prev.duration ?? duration;
		if (done) save(true);
	}

	function bump(field, d) {
		if (field === 'weight') weight = Math.max(0, roundTo((Number(weight) || 0) + d, 0.5));
		if (field === 'reps') reps = Math.max(0, (Number(reps) || 0) + d);
		if (field === 'duration') duration = Math.max(0, (Number(duration) || 0) + d);
		if (done) save(true);
	}

	const hint = $derived(done ? progressionHint({ done, weight: Number(weight), reps: Number(reps), sets: Number(sets) }, we, 2.5) : null);
	const warm = $derived(settings.warmup && kind === 'weight' && !inSuperset ? warmupSets(Number(weight), 0.5) : []);
	const planText = $derived(
		kind === 'time'
			? `${we.sets}× ${fmtDuration(we.duration)}`
			: `${we.sets}× ${we.reps_min ?? ''}${we.reps_max && we.reps_max !== we.reps_min ? '–' + we.reps_max : ''}`
	);
	const prevText = $derived(
		we.prev
			? kind === 'time'
				? `${we.prev.sets ?? '?'}× ${fmtDuration(we.prev.duration)}`
				: `${we.prev.sets ?? '?'}× ${we.prev.reps ?? '?'}${we.prev.weight ? ' · ' + fmtKg(we.prev.weight) : ''}`
			: null
	);
</script>

<div class="ex" class:done>
	<div class="row head">
		<button class="checkbox" class:on={done} onclick={() => save(!done)} disabled={saving} aria-label={done ? 'Označit jako neodcvičené' : 'Označit jako odcvičené'}>
			{done ? '✓' : ''}
		</button>
		<div class="grow">
			<b class="name">{ex.name}</b>
			<div class="small muted">
				Plán: {planText}
				{#if ex.unilateral}· váha 1 činky{/if}
			</div>
		</div>
		<button class="small soft" onclick={() => (open = !open)}>{open ? 'Skrýt' : 'Jak na to'}</button>
	</div>

	{#if open}
		<div class="media">
			<ExerciseMedia exercise={ex} {settings} />
			{#if equipmentNames.length}<p class="small"><b>Vybavení:</b> {equipmentNames.join(', ')}</p>{/if}
			{#if we.mine?.notes}<p class="small"><b>Moje poznámka:</b> {we.mine.notes}</p>{/if}
		</div>
	{/if}

	{#if prevText || suggestion}
		<div class="row small info">
			{#if prevText}<span>Minule: <b>{prevText}</b></span>{/if}
			{#if suggestion}<span>Doporučeno: <b>{fmtKg(suggestion.weight)}</b> <span class="muted">({suggestion.why})</span></span>{/if}
			{#if we.prev}<button class="small" onclick={sameAsLast}>Stejně jako minule</button>{/if}
		</div>
	{/if}

	<div class="inputs">
		<label>Série<input type="number" inputmode="numeric" min="1" bind:value={sets} onchange={() => done && save(true)} /></label>
		{#if kind === 'time'}
			<label class="wide">Čas (s)
				<span class="stepper">
					<button class="small" onclick={() => bump('duration', -5)}>−</button>
					<input type="number" inputmode="numeric" bind:value={duration} onchange={() => done && save(true)} />
					<button class="small" onclick={() => bump('duration', 5)}>+</button>
				</span>
			</label>
		{:else}
			<label class="wide">Opakování
				<span class="stepper">
					<button class="small" onclick={() => bump('reps', -1)}>−</button>
					<input type="number" inputmode="numeric" bind:value={reps} onchange={() => done && save(true)} />
					<button class="small" onclick={() => bump('reps', 1)}>+</button>
				</span>
			</label>
			<label class="wide">{kind === 'bodyweight' ? 'Přidaná váha' : 'Váha'} (kg)
				<span class="stepper">
					<button class="small" onclick={() => bump('weight', -0.5)}>−</button>
					<input type="number" inputmode="decimal" step="0.5" bind:value={weight} onchange={() => done && save(true)} />
					<button class="small" onclick={() => bump('weight', 0.5)}>+</button>
				</span>
			</label>
		{/if}
	</div>

	{#if warm.length && !done}
		<details class="small">
			<summary>Rozcvičení k {fmtKg(weight)}</summary>
			{#each warm as w}<span class="tag" style="margin-right:6px">{w.reps}× {fmtKg(w.weight)}</span>{/each}
		</details>
	{/if}

	<div class="row sets">
		<span class="small muted">Série:</span>
		{#each Array.from({ length: setCount }, (_, i) => i) as i}
			<button class="setbtn" class:on={setsDone.includes(i) || done} onclick={() => toggleSet(i)} aria-label="Série {i + 1}">{i + 1}</button>
		{/each}
		{#if !inSuperset || endsSuperset}
			<button class="small ghost" onclick={() => startTimer(resolveRest(settings, ex), ex.name, { sound: settings.sound, vibrate: settings.vibrate })}>⏱ {resolveRest(settings, ex)} s</button>
		{/if}
	</div>

	{#if hint}<p class="small hint">📈 {hint.text}</p>{/if}
</div>

<style>
	.ex { padding: 12px 0; }
	.ex + :global(.ex) { border-top: 1px solid var(--border); }
	.head { flex-wrap: nowrap; align-items: flex-start; }
	.name { font-size: 1.05rem; }
	.ex.done .name { text-decoration: line-through; text-decoration-color: var(--ok); }
	.checkbox {
		width: 40px; height: 40px; min-height: 40px; padding: 0; flex-shrink: 0;
		border-radius: 12px; border: 2px solid var(--accent); background: var(--surface); color: var(--accent-text); font-size: 1.3rem;
	}
	.checkbox.on { background: var(--ok); border-color: var(--ok); color: #fff; }
	.media { margin: 8px 0; }
	.info { margin: 8px 0; gap: 4px 12px; }
	.inputs { display: flex; gap: 8px; margin: 8px 0; }
	.inputs label { font-size: .78rem; color: var(--muted); font-weight: 600; margin: 0; width: 64px; flex-shrink: 0; }
	.inputs label.wide { flex: 1; width: auto; min-width: 0; }
	.inputs input { text-align: center; padding: 6px 2px; font-size: 1.05rem; font-weight: 700; color: var(--text); }
	.stepper { display: flex; gap: 3px; }
	.stepper button { min-width: 34px; padding: 0; min-height: 44px; flex-shrink: 0; }
	.stepper input { min-width: 0; }
	.sets { gap: 6px; }
	.setbtn { width: 40px; height: 40px; min-height: 40px; padding: 0; border-radius: 50%; }
	.setbtn.on { background: var(--accent); color: var(--accent-text); border-color: var(--accent); }
	.hint { background: var(--accent-soft); color: var(--accent-soft-text); padding: 6px 10px; border-radius: 10px; font-weight: 600; }
</style>

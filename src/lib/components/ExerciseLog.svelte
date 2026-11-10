<script>
	import { slide } from 'svelte/transition';
	import { api } from '$lib/api.js';
	import { toast, startTimer, unlockAudio, haptic } from '$lib/ui.svelte.js';
	import { resolveRest, DELOAD_PCT } from '$lib/settings.js';
	import { fmtKg, fmtDuration, roundTo, weightForReps, warmupSets, progressionHint, estimate1RM } from '$lib/calc.js';
	import ExerciseMedia from './ExerciseMedia.svelte';

	let { we, index, userId, settings, equipmentNames, endsSuperset = true, inSuperset = false, onprogress, deload = false } = $props();
	const ex = we.exercise;
	const kind = ex.kind;
	const plannedReps = we.reps_max || we.reps_min || null;

	// Doporučená váha: odlehčovací týden → hodnocení minulého tréninku → cíl / 1RM / minulý výkon
	const step = (w) => (w >= 20 ? 2.5 : 1);
	const baseSuggestion = (() => {
		if (kind !== 'weight' || !plannedReps) return null;
		if (we.mine?.target_weight) return { weight: we.mine.target_weight, why: 'cílová váha' };
		if (we.mine?.one_rm) return { weight: roundTo(weightForReps(we.mine.one_rm, plannedReps), 0.5), why: `z 1RM na ${plannedReps} opak.` };
		if (we.prev?.weight && we.prev?.reps) return { weight: roundTo(weightForReps(estimate1RM(we.prev.weight, we.prev.reps), plannedReps), 0.5), why: 'podle minula' };
		return null;
	})();
	const suggestion = (() => {
		if (kind !== 'weight') return null;
		const last = we.prev?.weight;
		if (deload) {
			const base = last ?? baseSuggestion?.weight;
			return base ? { weight: roundTo(base * DELOAD_PCT, 0.5), why: 'odlehčovací týden', adaptive: true } : null;
		}
		if (last && we.prevRating === 1) return { weight: last + step(last), why: 'minule lehké → přidej', adaptive: true };
		if (last && we.prevRating === 3) return { weight: last, why: 'minule na doraz → drž váhu', adaptive: true };
		return baseSuggestion;
	})();

	let sets = $state(we.log?.sets ?? we.sets ?? 3);
	let reps = $state(we.log?.reps ?? we.prev?.reps ?? plannedReps ?? '');
	let weight = $state(we.log?.weight ?? (suggestion?.adaptive ? suggestion.weight : (we.prev?.weight ?? suggestion?.weight)) ?? '');
	let duration = $state(we.log?.duration ?? we.prev?.duration ?? we.duration ?? '');
	let done = $state(!!we.log?.done);
	let open = $state(false);
	let saving = $state(false);

	// Odškrtávání jednotlivých sérií (pomůcka pro časovač, uloženo v telefonu)
	const key = `sets-${userId}-${we.id}`;
	let setsDone = $state(
		(() => {
			try {
				return JSON.parse(localStorage.getItem(key) || '[]');
			} catch {
				return [];
			}
		})()
	);
	$effect(() => {
		try {
			localStorage.setItem(key, JSON.stringify(setsDone));
		} catch {}
	});
	const setCount = $derived(Math.max(1, Number(sets) || 1));
	const rest = resolveRest(settings, ex);
	const timer = () => startTimer(rest, ex.name, { sound: settings.sound, vibrate: settings.vibrate });

	async function save(markDone = done) {
		saving = true;
		try {
			const r = await api('PUT', `/api/logs/${we.id}`, { sets, reps, weight, duration, done: markDone }, { reload: false });
			if (markDone && !done) haptic([15, 30, 15]);
			done = markDone;
			if (!markDone) setsDone = [];
			onprogress?.(r.progress);
			if (r.records?.length) toast(`🏆 Nový rekord: ${r.records.join(', ')}!`, 5000);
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
		haptic(12);
		setsDone = [...setsDone, i];
		const all = setsDone.length >= setCount;
		if (all && !done) save(true);
		// Pauza po sérii (u supersérie až po posledním cviku skupiny; po poslední sérii ne)
		if (!all && endsSuperset) timer();
	}

	function sameAsLast() {
		if (!we.prev) return;
		sets = we.prev.sets ?? sets;
		reps = we.prev.reps ?? reps;
		weight = we.prev.weight ?? weight;
		duration = we.prev.duration ?? duration;
		haptic(8);
		if (done) save(true);
	}

	function bump(field, d) {
		haptic(6);
		if (field === 'weight') weight = Math.max(0, roundTo((Number(weight) || 0) + d, 0.5));
		if (field === 'reps') reps = Math.max(0, (Number(reps) || 0) + d);
		if (field === 'duration') duration = Math.max(0, (Number(duration) || 0) + d);
		if (done) save(true);
	}

	const hint = $derived(done ? progressionHint({ done, weight: Number(weight), reps: Number(reps), sets: Number(sets) }, we, 2.5) : null);
	const warm = $derived(settings.warmup && kind === 'weight' && !inSuperset ? warmupSets(Number(weight), 0.5) : []);
	const planText = $derived(
		kind === 'time'
			? `${we.sets} × ${fmtDuration(we.duration)}`
			: `${we.sets} × ${we.reps_min ?? ''}${we.reps_max && we.reps_max !== we.reps_min ? '–' + we.reps_max : ''}`
	);
	const prevText = $derived(
		we.prev
			? kind === 'time'
				? `${we.prev.sets ?? '?'} × ${fmtDuration(we.prev.duration)}`
				: `${we.prev.sets ?? '?'} × ${we.prev.reps ?? '?'}${we.prev.weight ? ' · ' + fmtKg(we.prev.weight) : ''}`
			: null
	);
</script>

<article class="ex" class:done>
	<header class="head">
		<span class="idx num" aria-hidden="true">{index}</span>
		<div class="grow">
			<h3 class="name">{ex.name}</h3>
			<div class="meta">
				<span class="num plan">{planText}</span>
				{#if ex.unilateral}<span class="tag">1 činka</span>{/if}
			</div>
		</div>
		<button class="checkbox" class:on={done} onclick={() => save(!done)} disabled={saving} aria-pressed={done} aria-label={done ? 'Odcvičeno – zrušit' : 'Označit jako odcvičené'}>
			<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
		</button>
	</header>

	{#if prevText || suggestion}
		<div class="hints">
			{#if prevText}
				<div class="hint-box">
					<span class="eyebrow">Minule</span>
					<b class="num">{prevText}</b>
				</div>
			{/if}
			{#if suggestion}
				<div class="hint-box">
					<span class="eyebrow">Doporučeno</span>
					<b class="num">{fmtKg(suggestion.weight)}</b>
					<span class="why">{suggestion.why}</span>
				</div>
			{/if}
			{#if we.prev}<button class="small soft same" onclick={sameAsLast}>↺ Jako minule</button>{/if}
		</div>
	{/if}

	<div class="inputs">
		<div class="in sets-in">
			<span class="lab">Série</span>
			<input type="number" inputmode="numeric" min="1" bind:value={sets} onchange={() => done && save(true)} aria-label="Počet sérií" />
		</div>
		{#if kind === 'time'}
			<div class="in">
				<span class="lab">Čas (s)</span>
				<div class="stepper">
					<button onclick={() => bump('duration', -5)} aria-label="Ubrat 5 s">−</button>
					<input type="number" inputmode="numeric" bind:value={duration} onchange={() => done && save(true)} aria-label="Čas v sekundách" />
					<button onclick={() => bump('duration', 5)} aria-label="Přidat 5 s">+</button>
				</div>
			</div>
		{:else}
			<div class="in">
				<span class="lab">Opakování</span>
				<div class="stepper">
					<button onclick={() => bump('reps', -1)} aria-label="Ubrat opakování">−</button>
					<input type="number" inputmode="numeric" bind:value={reps} onchange={() => done && save(true)} aria-label="Opakování" />
					<button onclick={() => bump('reps', 1)} aria-label="Přidat opakování">+</button>
				</div>
			</div>
			<div class="in">
				<span class="lab">{kind === 'bodyweight' ? '+ Váha (kg)' : 'Váha (kg)'}</span>
				<div class="stepper">
					<button onclick={() => bump('weight', -0.5)} aria-label="Ubrat 0,5 kg">−</button>
					<input type="number" inputmode="decimal" step="0.5" bind:value={weight} onchange={() => done && save(true)} aria-label="Váha v kg" />
					<button onclick={() => bump('weight', 0.5)} aria-label="Přidat 0,5 kg">+</button>
				</div>
			</div>
		{/if}
	</div>

	<div class="sets">
		{#each Array.from({ length: setCount }, (_, i) => i) as i}
			<button class="setbtn num" class:on={setsDone.includes(i) || done} onclick={() => toggleSet(i)} aria-pressed={setsDone.includes(i) || done} aria-label="Série {i + 1}">{i + 1}</button>
		{/each}
		<span class="grow"></span>
		{#if !inSuperset || endsSuperset}
			<button class="small ghost" onclick={timer} aria-label="Spustit pauzu {rest} sekund">⏱ {rest} s</button>
		{/if}
	</div>

	{#if hint}<p class="progress-hint" transition:slide>📈 {hint.text}</p>{/if}

	<button class="more" onclick={() => (open = !open)} aria-expanded={open}>
		<span>{open ? 'Skrýt' : 'Jak na to'}{warm.length && !done ? ' · rozcvička' : ''}</span>
		<span class="chev" class:up={open}>›</span>
	</button>
	{#if open}
		<div class="details" transition:slide={{ duration: 280 }}>
			{#if warm.length}
				<div class="warm">
					<span class="eyebrow">Rozcvička k {fmtKg(weight)}</span>
					<div class="chips">{#each warm as w}<span class="tag num">{w.reps} × {fmtKg(w.weight)}</span>{/each}</div>
				</div>
			{/if}
			<ExerciseMedia exercise={ex} {settings} />
			{#if equipmentNames.length}<p class="small"><b>Vybavení:</b> {equipmentNames.join(', ')}</p>{/if}
			{#if we.mine?.notes}<p class="small"><b>Moje poznámka:</b> {we.mine.notes}</p>{/if}
			<a class="small" href="/cviky/{ex.id}">Detail cviku a můj vývoj →</a>
		</div>
	{/if}
</article>

<style>
	.ex { display: flex; flex-direction: column; gap: 12px; }
	.head { display: flex; gap: 12px; align-items: center; }
	.idx {
		width: 36px; height: 36px; border-radius: 12px; flex-shrink: 0;
		display: grid; place-items: center; font-size: 1.2rem;
		background: var(--accent-soft); color: var(--accent-soft-text);
	}
	.name { margin: 0; font-size: 1.12rem; line-height: 1.2; transition: opacity .3s; }
	.meta { display: flex; gap: 6px; align-items: center; margin-top: 2px; }
	.plan { font-size: 1.05rem; color: var(--muted); }
	.ex.done .name { opacity: .7; }

	.checkbox {
		width: 52px; height: 52px; min-height: 52px; padding: 0; flex-shrink: 0;
		border-radius: 18px; border: 2px solid var(--accent); background: transparent;
	}
	.checkbox svg { fill: none; stroke: var(--accent-text); stroke-width: 3; stroke-linecap: round; stroke-linejoin: round; stroke-dasharray: 24; stroke-dashoffset: 24; transition: stroke-dashoffset .35s var(--ease) .05s; }
	.checkbox.on { background: var(--ok); border-color: var(--ok); animation: pop .4s var(--spring); box-shadow: 0 6px 18px -6px var(--ok); }
	.checkbox.on svg { stroke: #fff; stroke-dashoffset: 0; }

	.hints { display: flex; gap: 8px; flex-wrap: wrap; align-items: stretch; }
	.hint-box { display: flex; flex-direction: column; padding: 8px 12px; border-radius: var(--r-md); background: var(--glass-2); border: 1px solid var(--border); min-width: 0; }
	.hint-box b { font-size: 1.15rem; }
	.why { font-size: .75rem; color: var(--muted); }
	.same { align-self: center; }

	.inputs { display: flex; gap: 8px; }
	.in { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 4px; }
	.sets-in { flex: 0 0 62px; }
	.lab { font-size: .72rem; font-weight: 700; letter-spacing: .06em; text-transform: uppercase; color: var(--muted); }
	.in input { text-align: center; padding: 6px 2px; font-family: var(--font-display); font-weight: 800; font-size: 1.45rem; min-height: 52px; }
	.stepper { display: flex; gap: 4px; }
	.stepper button { min-width: 36px; width: 36px; padding: 0; min-height: 52px; flex-shrink: 0; border-radius: var(--r-md); font-size: 1.3rem; }
	.stepper input { min-width: 0; }

	.sets { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
	.setbtn { width: 46px; height: 46px; min-height: 46px; padding: 0; border-radius: 50%; font-size: 1.25rem; }
	.setbtn.on { background: var(--accent-grad); color: var(--accent-text); border-color: transparent; animation: pop .35s var(--spring); box-shadow: 0 4px 14px -4px var(--glow); }

	.progress-hint { margin: 0; background: var(--accent-soft); color: var(--accent-soft-text); padding: 8px 12px; border-radius: var(--r-md); font-weight: 650; font-size: .9rem; }

	.more { justify-content: space-between; min-height: 40px; background: transparent; border: 0; border-top: 1px solid var(--border); border-radius: 0; padding: 8px 2px 0; color: var(--accent); }
	.chev { font-size: 1.4rem; transition: transform .25s var(--ease); transform: rotate(90deg); }
	.chev.up { transform: rotate(-90deg); }
	.details { display: flex; flex-direction: column; gap: 8px; }
	.warm { display: flex; flex-direction: column; gap: 6px; }
</style>

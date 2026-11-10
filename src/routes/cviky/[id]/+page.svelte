<script>
	import { goto } from '$app/navigation';
	import { api } from '$lib/api.js';
	import { toast, askConfirm } from '$lib/ui.svelte.js';
	import { estimate1RM, weightForReps, roundTo, fmtKg, percentTable, warmupSets, fmtDuration } from '$lib/calc.js';
	import { KIND_LABEL } from '$lib/filter.js';
	import { fmtShort } from '$lib/dates.js';
	import ExerciseMedia from '$lib/components/ExerciseMedia.svelte';
	import LineChart from '$lib/components/LineChart.svelte';
	import Icon from '$lib/components/Icon.svelte';

	let { data } = $props();
	const ex = $derived(data.exercise);
	const step = 0.5;

	let one_rm = $state(data.mine?.one_rm ?? '');
	let target_weight = $state(data.mine?.target_weight ?? '');
	let target_reps = $state(data.mine?.target_reps ?? '');
	let notes = $state(data.mine?.notes ?? '');

	const groupName = $derived(Object.fromEntries(data.taxonomy.flatMap((a) => a.groups).map((g) => [g.id, g.name])));
	const eqName = $derived(Object.fromEntries(data.equipment.map((e) => [e.id, e.name])));
	const owner = $derived(data.users.find((u) => u.id === ex.owner_id));

	const bestE1rm = $derived(data.records.maxE1rm?.e1rm ?? null);
	const effective1rm = $derived(Number(one_rm) || bestE1rm);
	const suggested = $derived(target_reps && effective1rm ? roundTo(weightForReps(effective1rm, Number(target_reps)), step) : null);
	const bestWeight = $derived(data.records.maxWeight?.weight ?? null);
	const toTarget = $derived(target_weight && bestWeight != null ? Math.max(0, Number(target_weight) - bestWeight) : null);
	const targetPct = $derived(target_weight && bestWeight != null ? Math.min(100, Math.round((bestWeight / Number(target_weight)) * 100)) : 0);
	const neededReps1rm = $derived(target_weight && target_reps ? estimate1RM(Number(target_weight), Number(target_reps)) : null);

	async function saveMine() {
		await api('PUT', `/api/exercises/${ex.id}/mine`, { one_rm, target_weight, target_reps, notes });
		toast('Uloženo ✓');
	}
	async function remove() {
		if (!(await askConfirm(`Opravdu smazat cvik „${ex.name}“? Smaže se i jeho historie.`, { ok: 'Smazat', danger: true }))) return;
		await api('DELETE', `/api/exercises/${ex.id}`, undefined, { reload: false });
		goto('/cviky');
	}

	const chartSeries = $derived.by(() => {
		if (ex.kind === 'time') return [{ name: 'Čas (s)', color: 'var(--accent)', points: data.history.map((h) => ({ x: h.date, y: h.duration })) }];
		if (ex.kind === 'bodyweight' && !data.history.some((h) => h.weight))
			return [{ name: 'Opakování', color: 'var(--accent)', points: data.history.map((h) => ({ x: h.date, y: h.reps })) }];
		return [
			{ name: 'Váha', color: 'var(--accent)', points: data.history.map((h) => ({ x: h.date, y: h.weight })) },
			{ name: 'Odhad 1RM', color: 'var(--muted)', points: data.history.map((h) => ({ x: h.date, y: h.e1rm ? Math.round(h.e1rm * 10) / 10 : null })) }
		];
	});
</script>

<div class="page-head">
	<a class="btn icon small" href="/cviky" aria-label="Zpět"><Icon name="left" size={20} /></a>
	<h1 class="on-bg">{ex.name}</h1>
	<a class="btn small" href="/cviky/{ex.id}/upravit"><Icon name="edit" size={18} /> Upravit</a>
</div>

<div class="grid2">
	<div>
		<div class="card">
			<div class="chips" style="margin-bottom:8px">
				<span class="tag">{KIND_LABEL[ex.kind]}</span>
				{#if ex.unilateral}<span class="tag">váha 1 činky</span>{/if}
				{#if owner}<span class="tag">jen {owner.name}</span>{:else}<span class="tag">pro oba</span>{/if}
			</div>
			<ExerciseMedia exercise={ex} settings={data.user.settings} />
			<div class="hr"></div>
			<p class="small"><b>Svaly:</b> {ex.group_ids.map((g) => groupName[g]).join(', ') || '–'}</p>
			<p class="small"><b>Vybavení:</b> {ex.equipment_ids.map((e) => eqName[e]).join(', ') || 'žádné'}</p>
		</div>
	</div>

	<div>
		{#if ex.kind !== 'time'}
			<div class="card">
				<h2>Moje cíle a maxima</h2>
				<div class="fields">
					<div class="field"><label for="rm">Max na 1 opak. (kg)</label><input id="rm" type="number" inputmode="decimal" step="0.5" bind:value={one_rm} placeholder={bestE1rm ? `≈ ${roundTo(bestE1rm, step)}` : ''} /></div>
					<div class="field"><label for="tw">Cílová váha (kg)</label><input id="tw" type="number" inputmode="decimal" step="0.5" bind:value={target_weight} /></div>
					<div class="field"><label for="tr">Cílová opakování</label><input id="tr" type="number" inputmode="numeric" bind:value={target_reps} /></div>
				</div>
				<div class="field"><label for="nt">Moje poznámka</label><input id="nt" bind:value={notes} placeholder="např. nastavení sedačky 4" /></div>
				<button class="primary" onclick={saveMine}>Uložit</button>

				<div class="hr"></div>
				<ul class="calc">
					{#if bestE1rm}<li>Odhad 1RM z tvých záznamů: <b>{fmtKg(roundTo(bestE1rm, step))}</b></li>{/if}
					{#if suggested}<li>Pro <b>{target_reps}</b> opakování doporučená váha: <b>{fmtKg(suggested)}</b> <span class="muted small">(z {one_rm ? 'zadaného' : 'odhadovaného'} 1RM)</span></li>{/if}
					{#if neededReps1rm}<li>Na {target_reps}× {fmtKg(target_weight)} potřebuješ 1RM zhruba <b>{fmtKg(roundTo(neededReps1rm, step))}</b></li>{/if}
					{#if target_weight}
						<li>
							Nejvyšší odcvičená váha: <b>{fmtKg(bestWeight)}</b>
							{#if toTarget === 0}· <b>cíl splněn 🎉</b> Zkus si nastavit vyšší.{:else if toTarget != null}· do cíle zbývá <b>{fmtKg(toTarget)}</b>{/if}
							<div class="progress" style="margin-top:6px" class:done={targetPct >= 100}><div style="width:{targetPct}%"></div></div>
						</li>
					{/if}
				</ul>
				{#if effective1rm}
					<details>
						<summary>Tabulka vah podle 1RM ({fmtKg(roundTo(effective1rm, step))})</summary>
						<table>
							<thead><tr><th>Opakování</th><th>Váha</th><th>% 1RM</th></tr></thead>
							<tbody>{#each percentTable(effective1rm, step) as r}<tr><td>{r.reps}</td><td>{fmtKg(r.weight)}</td><td>{r.pct} %</td></tr>{/each}</tbody>
						</table>
					</details>
				{/if}
				{#if data.user.settings.warmup && (suggested || target_weight)}
					{@const ws = warmupSets(Number(target_weight) || suggested, step)}
					{#if ws.length}
						<details>
							<summary>Rozcvičkové série</summary>
							<ul>{#each ws as w}<li>{w.reps}× {fmtKg(w.weight)} <span class="muted small">({w.pct} %)</span></li>{/each}</ul>
						</details>
					{/if}
				{/if}
			</div>
		{/if}

		<div class="card">
			<h2>Můj vývoj</h2>
			<LineChart series={chartSeries} unit={ex.kind === 'time' ? 's' : ''} />
			{#if data.records.maxWeight || data.records.maxReps || data.records.maxDuration}
				<div class="chips" style="margin-top:8px">
					{#if data.records.maxWeight}<span class="tag">🏆 {fmtKg(data.records.maxWeight.weight)}</span>{/if}
					{#if data.records.maxE1rm}<span class="tag">🏆 1RM ≈ {fmtKg(roundTo(data.records.maxE1rm.e1rm, step))}</span>{/if}
					{#if ex.kind === 'bodyweight' && data.records.maxReps}<span class="tag">🏆 {data.records.maxReps.reps} opak.</span>{/if}
					{#if data.records.maxDuration}<span class="tag">🏆 {fmtDuration(data.records.maxDuration.duration)}</span>{/if}
				</div>
			{/if}
			{#if data.history.length}
				<details style="margin-top:8px">
					<summary>Historie ({data.history.length})</summary>
					<table>
						<thead><tr><th>Datum</th><th>Série × opak.</th><th>{ex.kind === 'time' ? 'Čas' : 'Váha'}</th></tr></thead>
						<tbody>
							{#each [...data.history].reverse() as h}
								<tr><td>{fmtShort(h.date)}</td><td>{h.sets ?? '–'} × {h.reps ?? '–'}</td><td>{ex.kind === 'time' ? fmtDuration(h.duration) : fmtKg(h.weight)}</td></tr>
							{/each}
						</tbody>
					</table>
				</details>
			{/if}
		</div>
		<button class="danger" onclick={remove}><Icon name="trash" size={18} /> Smazat cvik</button>
	</div>
</div>

<style>
	.calc { padding-left: 18px; margin: 0 0 8px; }
	.calc li { margin-bottom: 6px; }
</style>

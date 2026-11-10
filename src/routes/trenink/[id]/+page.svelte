<script>
	import { onMount } from 'svelte';
	import { fmtDate } from '$lib/dates.js';
	import ExerciseLog from '$lib/components/ExerciseLog.svelte';
	import Icon from '$lib/components/Icon.svelte';

	let { data } = $props();
	const w = $derived(data.workout);
	let progress = $state({ ...data.workout.progress });
	$effect(() => {
		progress = { ...data.workout.progress };
	});

	const eqById = $derived(Object.fromEntries(data.equipment.map((e) => [e.id, e])));

	// Souhrnný seznam vybavení
	const allEquipment = $derived.by(() => {
		const ids = new Set(w.exercises.flatMap((we) => we.exercise.equipment_ids));
		return [...ids].map((id) => eqById[id]).filter(Boolean).sort((a, b) => a.name.localeCompare(b.name, 'cs'));
	});
	const ckKey = `equip-${data.workout.id}`;
	let packed = $state([]);
	onMount(() => {
		try {
			packed = JSON.parse(localStorage.getItem(ckKey) || '[]');
		} catch {}
	});
	function togglePacked(id) {
		packed = packed.includes(id) ? packed.filter((x) => x !== id) : [...packed, id];
		try {
			localStorage.setItem(ckKey, JSON.stringify(packed));
		} catch {}
	}

	// Supersérie: seskupit po sobě jdoucí cviky se stejným číslem
	const blocks = $derived.by(() => {
		const out = [];
		for (const we of w.exercises) {
			const last = out.at(-1);
			if (we.superset != null && last && last.superset === we.superset) last.items.push(we);
			else out.push({ superset: we.superset, items: [we] });
		}
		return out;
	});

	// Displej nezhasne během tréninku
	onMount(() => {
		let lock;
		const req = async () => {
			try {
				lock = await navigator.wakeLock?.request('screen');
			} catch {}
		};
		req();
		const onVis = () => document.visibilityState === 'visible' && req();
		document.addEventListener('visibilitychange', onVis);
		return () => {
			document.removeEventListener('visibilitychange', onVis);
			lock?.release?.();
		};
	});

	const allDone = $derived(progress.total > 0 && progress.done === progress.total);
	const pct = $derived(progress.total ? (progress.done / progress.total) * 100 : 0);
</script>

<div class="page-head">
	<a class="btn small" href="/den/{w.date}"><Icon name="left" size={18} /></a>
	<div class="grow on-bg">
		<h1 style="margin:0">{w.title || 'Trénink'}</h1>
		<div class="small">{fmtDate(w.date)}{w.time ? ` · ${w.time}` : ''}</div>
	</div>
	<a class="btn small" href="/trenink/{w.id}/upravit"><Icon name="edit" size={18} /></a>
</div>

<div class="card tight sticky">
	<div class="row between small"><b>Odcvičeno {progress.done} / {progress.total}</b><span>{Math.round(pct)} %</span></div>
	<div class="progress" class:done={allDone} style="margin-top:6px"><div style="width:{pct}%"></div></div>
</div>

{#if allDone}
	<div class="card celebrate">
		<div style="font-size:2.5rem">🎉</div>
		<h2>Trénink hotový!</h2>
		<p class="muted">Skvělá práce. <a href="/statistiky">Podívej se na statistiky</a>.</p>
	</div>
{/if}

{#if w.notes}<div class="card tight small">📝 {w.notes}</div>{/if}

{#if allEquipment.length}
	<details class="card" open={packed.length < allEquipment.length && progress.done === 0}>
		<summary><Icon name="bag" size={20} />&nbsp; Připrav si vybavení ({packed.length}/{allEquipment.length})</summary>
		<ul class="list">
			{#each allEquipment as q (q.id)}
				<li><label class="check"><input type="checkbox" checked={packed.includes(q.id)} onchange={() => togglePacked(q.id)} /> {q.name}</label></li>
			{/each}
		</ul>
	</details>
{/if}

{#each blocks as b}
	<div class="card" class:superset={b.items.length > 1}>
		{#if b.items.length > 1}<div class="sstag small">🔗 Supersérie – cviky střídej bez pauzy, pauza až po posledním</div>{/if}
		{#each b.items as we, i (we.id)}
			<ExerciseLog
				{we}
				settings={data.user.settings}
				equipmentNames={we.exercise.equipment_ids.map((id) => eqById[id]?.name).filter(Boolean)}
				inSuperset={b.items.length > 1}
				endsSuperset={i === b.items.length - 1}
				onprogress={(p) => (progress = p)}
			/>
		{/each}
	</div>
{:else}
	<div class="card empty">
		V tréninku nemáš žádné cviky. <a href="/trenink/{w.id}/upravit">Přidat cviky</a>
	</div>
{/each}

<style>
	.sticky { position: sticky; top: 6px; z-index: 5; }
	.celebrate { text-align: center; border: 2px solid var(--ok); }
	.superset { border: 2px solid var(--accent); }
	.sstag { background: var(--accent-soft); color: var(--accent-soft-text); padding: 4px 10px; border-radius: 10px; font-weight: 600; }
	summary { gap: 4px; }
</style>

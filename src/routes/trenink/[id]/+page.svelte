<script>
	import { onMount } from 'svelte';
	import { slide, scale } from 'svelte/transition';
	import { fmtDate } from '$lib/dates.js';
	import { celebrate, haptic } from '$lib/ui.svelte.js';
	import { api } from '$lib/api.js';
	import { RATINGS } from '$lib/settings.js';
	import ExerciseLog from '$lib/components/ExerciseLog.svelte';
	import Ring from '$lib/components/Ring.svelte';
	import Icon from '$lib/components/Icon.svelte';

	let { data } = $props();
	const w = $derived(data.workout);
	let progress = $state({ ...data.workout.progress });
	let rating = $state(data.workout.feedback?.rating ?? null);
	async function rate(r) {
		haptic(10);
		rating = r;
		await api('PUT', `/api/feedback/${data.workout.id}`, { rating: r }, { reload: false });
	}
	const ratingText = {
		1: 'Příště přidáme. U cviků ti appka navrhne vyšší váhu.',
		2: 'Ideální. Pokračuj v tom, co děláš.',
		3: 'Makačka! Příště appka navrhne udržet stejnou váhu.'
	};
	const deload = $derived(!!data.user.settings.deloadUntil && data.user.settings.deloadUntil >= w.date);

	const eqById = $derived(Object.fromEntries(data.equipment.map((e) => [e.id, e])));
	const groupNames = $derived(
		data.taxonomy.flatMap((a) => a.groups).filter((g) => w.group_ids.includes(g.id)).map((g) => g.name)
	);

	// Souhrnný seznam vybavení
	const allEquipment = $derived.by(() => {
		const ids = new Set(w.exercises.flatMap((we) => we.exercise.equipment_ids));
		return [...ids].map((id) => eqById[id]).filter(Boolean).sort((a, b) => a.name.localeCompare(b.name, 'cs'));
	});
	const ckKey = `equip-${data.user.id}-${data.workout.id}`;
	let packed = $state([]);
	let showEquip = $state(false);
	onMount(() => {
		try {
			packed = JSON.parse(localStorage.getItem(ckKey) || '[]');
		} catch {}
		showEquip = packed.length < allEquipment.length && progress.done === 0;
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
		let n = 0;
		for (const we of w.exercises) {
			n++;
			const last = out.at(-1);
			if (we.superset != null && last && last.superset === we.superset) last.items.push({ we, n });
			else out.push({ superset: we.superset, items: [{ we, n }] });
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
	function onProgress(p) {
		const wasDone = progress.total > 0 && progress.done === progress.total;
		progress = p;
		if (!wasDone && p.total > 0 && p.done === p.total) {
			celebrate();
			window.scrollTo({ top: 0, behavior: 'smooth' });
		}
	}
</script>

<div class="page-head">
	<a class="btn icon small" href="/den/{w.date}" aria-label="Zpět na den"><Icon name="left" size={20} /></a>
	<span class="grow"></span>
	<a class="btn small" href="/trenink/{w.id}/upravit"><Icon name="edit" size={18} /> Upravit</a>
</div>

<section class="card hero">
	<Ring value={progress.done} max={progress.total} size={92} stroke={9}>
		<div>
			<div class="num big">{progress.done}<span class="of">/{progress.total}</span></div>
		</div>
	</Ring>
	<div class="grow">
		<div class="eyebrow">{fmtDate(w.date, { weekday: 'long', day: 'numeric', month: 'long' })}{w.time ? ` · ${w.time}` : ''}</div>
		<h1 class="title">{w.title || groupNames.join(', ') || 'Trénink'}</h1>
		{#if w.title && groupNames.length}<div class="small muted">{groupNames.join(' · ')}</div>{/if}
		{#if w.plan_id}<span class="tag" style="margin-top:6px"><Icon name="repeat" size={13} /> každý týden</span>{/if}
	</div>
</section>

{#if allDone}
	<section class="card done-card" in:scale={{ start: 0.9, duration: 400 }}>
		<div class="trophy">🏆</div>
		<div class="grow">
			<h2>Hotovo!</h2>
			<p class="small muted" style="margin:0 0 10px">Jak to šlo?</p>
			<div class="rates">
				{#each Object.entries(RATINGS) as [k, r]}
					<button class="rate" class:on={rating === Number(k)} onclick={() => rate(Number(k))} aria-pressed={rating === Number(k)}>
						<span class="re">{r.emoji}</span>{r.label}
					</button>
				{/each}
			</div>
			{#if rating}<p class="small" style="margin:10px 0 0">{ratingText[rating]} <a href="/statistiky">Statistiky →</a></p>{/if}
		</div>
	</section>
{/if}

{#if deload}<div class="card tight small">🌿 <b>Odlehčovací týden:</b> doporučené váhy jsou snížené, ať si tělo odpočine.</div>{/if}
{#if w.notes}<div class="card tight small">📝 {w.notes}</div>{/if}

{#if allEquipment.length}
	<section class="card equip">
		<button class="equip-head" onclick={() => (showEquip = !showEquip)} aria-expanded={showEquip}>
			<Icon name="bag" size={22} />
			<span class="grow">Připrav si vybavení</span>
			<span class="num count" class:full={packed.length >= allEquipment.length}>{packed.length}/{allEquipment.length}</span>
		</button>
		{#if showEquip}
			<div class="chips equip-list" transition:slide={{ duration: 250 }}>
				{#each allEquipment as q (q.id)}
					<button class="chip" class:on={packed.includes(q.id)} onclick={() => togglePacked(q.id)} aria-pressed={packed.includes(q.id)}>
						{packed.includes(q.id) ? '✓' : '+'} {q.name}
					</button>
				{/each}
			</div>
		{/if}
	</section>
{/if}

{#each blocks as b}
	<section class="card" class:superset={b.items.length > 1}>
		{#if b.items.length > 1}<div class="sstag small">🔗 Supersérie: cviky střídej bez pauzy, pauza až po posledním</div>{/if}
		{#each b.items as { we, n }, i (we.id)}
			{#if i > 0}<div class="hr"></div>{/if}
			<ExerciseLog
				{we}
				index={n}
				userId={data.user.id}
				settings={data.user.settings}
				equipmentNames={we.exercise.equipment_ids.map((id) => eqById[id]?.name).filter(Boolean)}
				inSuperset={b.items.length > 1}
				endsSuperset={i === b.items.length - 1}
				onprogress={onProgress}
				{deload}
			/>
		{/each}
	</section>
{:else}
	<div class="card empty">
		V tréninku nemáš žádné cviky. <a href="/trenink/{w.id}/upravit">Přidat cviky</a>
	</div>
{/each}

<style>
	.hero { display: flex; gap: 16px; align-items: center; }
	.title { margin: 2px 0; font-size: 1.9rem; }
	.big { font-size: 1.9rem; }
	.of { font-size: 1.05rem; color: var(--muted); }
	.done-card { display: flex; gap: 14px; align-items: flex-start; border: 2px solid var(--ok); }
	.rates { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; }
	.rate { flex-direction: column; gap: 2px; min-height: 64px; padding: 6px 4px; border-radius: var(--r-md); font-size: .82rem; }
	.rate .re { font-size: 1.5rem; line-height: 1; }
	.rate.on { background: var(--accent-grad); color: var(--accent-text); border-color: transparent; animation: pop .35s var(--spring); }
	.done-card h2 { margin: 0; }
	.trophy { font-size: 2.6rem; animation: pop .6s var(--spring); }
	.equip-head { width: 100%; background: transparent; border: 0; padding: 0; min-height: 40px; justify-content: flex-start; text-align: left; gap: 10px; font-size: 1.02rem; box-shadow: none; }
	.count { font-size: 1.2rem; color: var(--muted); }
	.count.full { color: var(--ok); }
	.equip-list { padding-top: 12px; }
	.superset { border: 2px solid var(--accent); }
	.sstag { background: var(--accent-soft); color: var(--accent-soft-text); padding: 6px 12px; border-radius: var(--r-md); font-weight: 650; margin-bottom: 12px; }
</style>

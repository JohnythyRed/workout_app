<script>
	import { api } from '$lib/api.js';
	import { askConfirm, toast } from '$lib/ui.svelte.js';
	import { DAY_NAMES_LONG, today, addDays, weekdayIndex } from '$lib/dates.js';
	import { userColors } from '$lib/markers.js';
	import Icon from '$lib/components/Icon.svelte';

	let { data } = $props();
	const colors = $derived(userColors(data.users, data.user.settings));
	const nameOf = (id) => data.users.find((u) => u.id === id)?.name;
	const groupName = (p) => p.title || '';
	const todayIdx = weekdayIndex(today());

	// Datum nejbližšího dne v týdnu (pro start nového rozvrhu)
	const nextDate = (wd) => addDays(today(), (wd - todayIdx + 7) % 7);

	async function remove(p) {
		if (!(await askConfirm(`Zrušit opakování „${p.title || DAY_NAMES_LONG[p.weekday]}“? Odcvičené tréninky v historii zůstanou.`, { ok: 'Zrušit opakování', danger: true }))) return;
		await api('DELETE', `/api/plans/${p.id}`);
		toast('Opakování zrušeno');
	}
	const who = (p) => (p.user_ids.length > 1 ? 'Spolu' : p.user_ids[0] === data.user.id ? 'Jen já' : `Jen ${nameOf(p.user_ids[0])}`);
	const markerBg = (p) => {
		const cs = p.user_ids.map((u) => colors[u]).filter(Boolean);
		return cs.length > 1 ? `linear-gradient(180deg, ${cs[0]} 50%, ${cs[1]} 50%)` : cs[0] || 'var(--muted)';
	};
</script>

<div class="page-head">
	<a class="btn icon small" href="/kalendar" aria-label="Zpět"><Icon name="left" size={20} /></a>
	<div class="grow on-bg">
		<div class="eyebrow on-bg">Opakuje se každý týden</div>
		<h1>Týdenní rozvrh</h1>
	</div>
</div>

<div class="days">
	{#each DAY_NAMES_LONG as dn, wd}
		{@const ps = data.plans.filter((p) => p.weekday === wd)}
		<section class="card day" class:today={wd === todayIdx} class:empty-day={!ps.length}>
			<div class="dh">
				<h2>{dn}</h2>
				{#if wd === todayIdx}<span class="tag">dnes</span>{/if}
				<span class="grow"></span>
				<a class="btn icon small ghost" href="/rozvrh/novy?weekday={wd}&date={nextDate(wd)}" aria-label="Přidat trénink na {dn}"><Icon name="plus" size={20} /></a>
			</div>
			{#each ps as p (p.id)}
				<div class="plan">
					<span class="bar" style="background:{markerBg(p)}"></span>
					<a class="grow body" href="/rozvrh/{p.id}">
						<div class="row">
							<b class="num time">{p.time || '—'}</b>
							<b class="grow">{p.title || p.exercises.map((e) => e.name).slice(0, 2).join(', ') || 'Trénink'}</b>
						</div>
						<div class="small muted">{who(p)} · {p.exercises.length} cviků</div>
					</a>
					<button class="icon small ghost danger" onclick={() => remove(p)} aria-label="Zrušit opakování"><Icon name="trash" size={18} /></button>
				</div>
			{:else}
				<p class="small muted rest">Volno</p>
			{/each}
		</section>
	{/each}
</div>

<style>
	.days { display: grid; gap: 0 14px; grid-template-columns: 1fr; }
	@media (min-width: 760px) { .days { grid-template-columns: 1fr 1fr; } }
	.day.today { border: 1px solid var(--glow); box-shadow: var(--shadow), 0 0 0 3px var(--accent-soft); }
	.day.empty-day { padding-block: 10px; }
	.dh { display: flex; align-items: center; gap: 8px; }
	.dh h2 { margin: 0; font-size: 1.3rem; }
	.plan { display: flex; gap: 12px; align-items: center; margin-top: 10px; padding: 10px; border-radius: var(--r-md); background: var(--glass-2); border: 1px solid var(--border); }
	.bar { width: 6px; align-self: stretch; border-radius: 6px; flex-shrink: 0; }
	.body { color: var(--text); text-decoration: none; }
	.time { font-size: 1.2rem; }
	.rest { margin: 4px 0 0; }
</style>

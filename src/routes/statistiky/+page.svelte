<script>
	import { fmtKg, roundTo, fmtDuration } from '$lib/calc.js';
	import { fmtShort, today } from '$lib/dates.js';
	import { userColors } from '$lib/markers.js';
	import BarChart from '$lib/components/BarChart.svelte';
	import Icon from '$lib/components/Icon.svelte';
	import CountUp from '$lib/components/CountUp.svelte';

	let { data } = $props();
	const s = $derived(data.stats);
	const colors = $derived(userColors(data.users, data.user.settings));
	const daysAgo = (d) => (d ? Math.round((new Date(today()) - new Date(d)) / 864e5) : null);

	const areas = $derived.by(() => {
		const m = new Map();
		for (const g of s.groups) {
			if (!m.has(g.id)) m.set(g.id, { name: g.name, groups: [] });
			m.get(g.id).groups.push({ name: g.gname, last: g.last, ago: daysAgo(g.last) });
		}
		return [...m.values()];
	});
	const neglected = $derived(s.groups.filter((g) => g.last && daysAgo(g.last) > 14).map((g) => g.gname));
	const maxYear = $derived(Math.max(1, ...data.compare.map((c) => c.year)));
</script>

<div class="page-head">
	<h1 class="on-bg">Statistiky</h1>
	<a class="btn small" href="/telo"><Icon name="chart" size={18} /> Váha a míry</a>
</div>

<div class="stats">
	<div class="card tight stat"><div class="big">🔥<CountUp value={s.streak} /></div><div class="eyebrow">týdnů v řadě</div></div>
	<div class="card tight stat"><div class="big"><CountUp value={s.month} /></div><div class="eyebrow">tréninků v měsíci</div></div>
	<div class="card tight stat"><div class="big"><CountUp value={s.year} /></div><div class="eyebrow">tréninků v roce</div></div>
	<div class="card tight stat"><div class="big"><CountUp value={s.total} /></div><div class="eyebrow">celkem</div></div>
</div>

<div class="grid2">
	<div>
		<div class="card">
			<h2>Tréninky po týdnech</h2>
			<BarChart bars={s.volumeWeeks.map((w) => ({ label: fmtShort(w.week), value: w.workouts }))} />
		</div>
		<div class="card">
			<h2>Objem (kg × opak. × série)</h2>
			<BarChart bars={s.volumeWeeks.map((w) => ({ label: fmtShort(w.week), value: Math.round(w.volume) }))} />
		</div>
		{#if data.compare.length > 1}
			<div class="card">
				<h2>Kdo letos odcvičil víc? 🏁</h2>
				{#each [...data.compare].sort((a, b) => b.year - a.year) as c, i}
					<div class="cmp">
						<div class="row between"><b>{i === 0 && c.year > 0 ? '🥇 ' : ''}{c.name}</b><span>{c.year} tréninků · 🔥 {c.streak}</span></div>
						<div class="progress"><div style="width:{(c.year / maxYear) * 100}%;background:{colors[c.id]}"></div></div>
					</div>
				{/each}
			</div>
		{/if}
	</div>
	<div>
		<div class="card">
			<h2>Kdy jsem naposledy trénoval/a</h2>
			{#if neglected.length}<p class="small warn">⚠️ Déle než 2 týdny: {neglected.join(', ')}</p>{/if}
			{#each areas as a}
				<h3 class="muted small" style="margin:10px 0 4px">{a.name}</h3>
				{#each a.groups as g}
					<div class="row between small grp">
						<span>{g.name}</span>
						<span class:muted={g.ago == null} class:old={g.ago > 14}>{g.ago == null ? 'zatím nikdy' : g.ago === 0 ? 'dnes' : `před ${g.ago} dny`}</span>
					</div>
				{/each}
			{/each}
		</div>
		<div class="card">
			<h2>🏆 Osobní rekordy</h2>
			{#if data.records.length}
				<div class="table-wrap"><table>
					<thead><tr><th>Cvik</th><th>Max</th><th>1RM ≈</th></tr></thead>
					<tbody>
						{#each data.records as r}
							<tr>
								<td><a href="/cviky/{r.id}">{r.name}</a></td>
								<td>
									{#if r.kind === 'time'}{fmtDuration(r.maxDuration?.duration)}
									{:else if r.maxWeight}{fmtKg(r.maxWeight.weight)}
									{:else}{r.maxReps?.reps ?? '–'} opak.{/if}
								</td>
								<td>{r.maxE1rm ? fmtKg(roundTo(r.maxE1rm.e1rm, 0.5)) : '–'}</td>
							</tr>
						{/each}
					</tbody>
				</table></div>
			{:else}
				<p class="muted">Rekordy se objeví po prvních odcvičených cvicích.</p>
			{/if}
		</div>
	</div>
</div>

<style>
	.stats { display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px; }
	@media (min-width: 700px) { .stats { grid-template-columns: repeat(4, 1fr); } }
	.stat { text-align: center; }
	.big { font-family: var(--font-display); font-size: 2.2rem; font-weight: 800; line-height: 1.1; }
	.cmp { margin-bottom: 10px; }
	.grp { padding: 3px 0; }
	.old { color: var(--danger); font-weight: 600; }
	.warn { background: var(--accent-soft); color: var(--accent-soft-text); padding: 6px 10px; border-radius: 10px; font-weight: 600; }
</style>

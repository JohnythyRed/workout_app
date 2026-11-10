<script>
	import { goto } from '$app/navigation';
	import { DAY_NAMES, DAY_NAMES_LONG, MONTH_NAMES, addDays, fromISO, today, toISO, fmtShort } from '$lib/dates.js';
	import { userColors } from '$lib/markers.js';
	import Icon from '$lib/components/Icon.svelte';

	let { data } = $props();
	const me = $derived(data.user.id);
	const colors = $derived(userColors(data.users, data.user.settings));
	const t = today();

	const byDate = $derived.by(() => {
		const m = {};
		for (const w of data.workouts) (m[w.date] ??= []).push(w);
		return m;
	});

	function dayProgress(date) {
		const ws = (byDate[date] || []).filter((w) => w.user_ids.includes(me));
		const done = ws.reduce((s, w) => s + (w.progress[me]?.done || 0), 0);
		const total = ws.reduce((s, w) => s + (w.progress[me]?.total || 0), 0);
		return ws.length ? { done, total } : null;
	}

	function nav(delta) {
		const d = fromISO(data.d);
		if (data.view === 'week') d.setDate(d.getDate() + 7 * delta);
		else d.setMonth(d.getMonth() + delta, 1);
		goto(`?view=${data.view}&d=${toISO(d)}`, { keepFocus: true, noScroll: true });
	}
	const title = $derived.by(() => {
		if (data.view === 'week') return `${fmtShort(data.from)} – ${fmtShort(data.to)}`;
		const d = fromISO(data.d);
		return `${MONTH_NAMES[d.getMonth()]} ${d.getFullYear()}`;
	});
	const curMonth = $derived(fromISO(data.d).getMonth());
	const markerBg = (w) => {
		const cs = w.user_ids.map((u) => colors[u]).filter(Boolean);
		if (cs.length <= 1) return cs[0] || 'var(--muted)';
		return `linear-gradient(90deg, ${cs.map((c, i) => `${c} ${(i / cs.length) * 100}% ${((i + 1) / cs.length) * 100}%`).join(', ')})`;
	};

	// Swipe mezi měsíci/týdny
	let sx = null;
</script>

<div class="page-head">
	<h1 class="on-bg">Kalendář</h1>
	<a class="btn small" href="/rozvrh"><Icon name="week" size={18} /> Rozvrh</a>
	<a class="btn small primary" href="/trenink/novy?date={data.view === 'week' && data.from > t ? data.from : t}"><Icon name="plus" size={18} /> Trénink</a>
</div>

<div class="seg viewseg">
	<button class:on={data.view === 'month'} onclick={() => goto(`?view=month&d=${data.d}`)}>Měsíc</button>
	<button class:on={data.view === 'week'} onclick={() => goto(`?view=week&d=${data.d}`)}>Týden</button>
</div>

<div class="card tight" role="region" aria-label="Kalendář" ontouchstart={(e) => (sx = e.touches[0].clientX)} ontouchend={(e) => { if (sx != null) { const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 60) nav(dx < 0 ? 1 : -1); sx = null; } }}>
	<div class="row between" style="margin-bottom:8px">
		<button class="icon ghost" onclick={() => nav(-1)} aria-label="Předchozí"><Icon name="left" /></button>
		<div style="text-align:center">
			<h2 class="mtitle">{title}</h2>
			<button class="small ghost" onclick={() => goto(`?view=${data.view}&d=${t}`)}>Dnes</button>
		</div>
		<button class="icon ghost" onclick={() => nav(1)} aria-label="Další"><Icon name="right" /></button>
	</div>

	{#if data.view === 'month'}
		<div class="month">
			{#each DAY_NAMES as dn}<div class="dn small muted">{dn}</div>{/each}
			{#each data.weeks as week}
				{#each week as date}
					{@const ws = byDate[date] || []}
					{@const p = dayProgress(date)}
					<a class="cell" class:other={fromISO(date).getMonth() !== curMonth} class:today={date === t} href="/den/{date}">
						<span class="num">{Number(date.slice(8))}</span>
						<span class="marks">
							{#each ws.slice(0, 3) as w}<span class="mark" style="background:{markerBg(w)}" title={w.title}></span>{/each}
						</span>
						{#if p}
							<span class="dayprog" class:done={p.total && p.done === p.total}><span style="width:{p.total ? (p.done / p.total) * 100 : 0}%"></span></span>
						{/if}
					</a>
				{/each}
			{/each}
		</div>
	{:else}
		<div class="week">
			{#each Array.from({ length: 7 }, (_, i) => addDays(data.from, i)) as date, i}
				{@const ws = byDate[date] || []}
				<a class="wday" class:today={date === t} href="/den/{date}">
					<div class="wdate">
						<b>{DAY_NAMES_LONG[i]}</b>
						<span class="small muted">{fmtShort(date)}</span>
					</div>
					<div class="grow">
						{#each ws as w}
							{@const mine = w.user_ids.includes(me)}
							<div class="wo">
								<div class="row">
									<span class="mark big" style="background:{markerBg(w)}"></span>
									<b>{w.time || ''}</b>
									<span class="grow">{w.title || w.groups.map((g) => g.name).join(', ') || 'Trénink'}</span>
								</div>
								{#if w.title && w.groups.length}<div class="small muted">{w.groups.map((g) => g.name).join(', ')}</div>{/if}
								{#if mine && w.progress[me]?.total}
									{@const pr = w.progress[me]}
									<div class="progress" class:done={pr.done === pr.total}><div style="width:{(pr.done / pr.total) * 100}%"></div></div>
								{/if}
							</div>
						{:else}
							<span class="small muted">—</span>
						{/each}
					</div>
				</a>
			{/each}
		</div>
	{/if}

	<div class="legend small">
		{#each data.users as u}<span><span class="mark" style="background:{colors[u.id]}"></span> {u.name}</span>{/each}
		{#if data.users.length > 1}<span><span class="mark" style="background:{markerBg({ user_ids: data.users.map((u) => u.id) })}"></span> spolu</span>{/if}
	</div>
</div>

<style>
	.viewseg { display: flex; margin-bottom: 14px; }
	.viewseg button { flex: 1; }
	.mtitle { margin: 0; font-size: 1.5rem; }
	.month { display: grid; grid-template-columns: repeat(7, 1fr); gap: 4px; }
	.dn { text-align: center; font-weight: 700; padding-bottom: 4px; font-size: .72rem; letter-spacing: .08em; text-transform: uppercase; }
	.cell {
		min-height: 66px; border-radius: 14px; padding: 5px; background: var(--glass-2);
		display: flex; flex-direction: column; gap: 3px; color: var(--text); text-decoration: none;
		border: 2px solid transparent; transition: transform .15s var(--ease), border-color .2s;
	}
	.cell:active { transform: scale(.94); }
	@media (min-width: 700px) { .cell { min-height: 92px; } }
	.cell.other { opacity: .4; }
	.cell.today { border-color: var(--accent); box-shadow: 0 0 0 3px var(--accent-soft); }
	.num { font-family: var(--font-display); font-weight: 800; font-size: 1.05rem; line-height: 1; }
	.marks { display: flex; flex-direction: column; gap: 3px; flex: 1; }
	.mark { display: inline-block; height: 6px; border-radius: 4px; width: 100%; }
	.legend .mark, .mark.big { width: 18px; height: 10px; }
	.dayprog { height: 4px; background: var(--border); border-radius: 4px; overflow: hidden; display: block; }
	.dayprog span { display: block; height: 100%; background: var(--accent-grad); }
	.dayprog.done span { background: var(--ok); }
	.week { display: flex; flex-direction: column; gap: 6px; }
	.wday { display: flex; gap: 12px; padding: 12px; border-radius: 16px; background: var(--glass-2); color: var(--text); text-decoration: none; border: 2px solid transparent; }
	.wday.today { border-color: var(--accent); }
	.wdate { width: 80px; flex-shrink: 0; display: flex; flex-direction: column; }
	.wdate b { font-family: var(--font-display); font-weight: 800; text-transform: uppercase; font-size: 1.1rem; letter-spacing: .02em; }
	.wo + .wo { margin-top: 8px; }
	.wo .progress { margin-top: 5px; height: 6px; }
	.legend { display: flex; gap: 14px; flex-wrap: wrap; margin-top: 12px; color: var(--muted); }
	.legend > span { display: inline-flex; align-items: center; gap: 6px; }
</style>

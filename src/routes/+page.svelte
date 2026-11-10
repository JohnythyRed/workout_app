<script>
	import { fmtDate, addDays, DAY_NAMES } from '$lib/dates.js';
	import { userColors } from '$lib/markers.js';
	import Icon from '$lib/components/Icon.svelte';
	import Ring from '$lib/components/Ring.svelte';
	import CountUp from '$lib/components/CountUp.svelte';
	import PartnerCard from '$lib/components/PartnerCard.svelte';
	import { api } from '$lib/api.js';
	import { toast } from '$lib/ui.svelte.js';
	import { DELOAD_PCT } from '$lib/settings.js';
	import { fly } from 'svelte/transition';

	let { data } = $props();
	const me = $derived(data.user.id);
	const colors = $derived(userColors(data.users, data.user.settings));
	const nameOf = (id) => data.users.find((u) => u.id === id)?.name;
	const mineToday = $derived(data.todays.filter((w) => w.user_ids.includes(me)));
	const othersToday = $derived(data.todays.filter((w) => !w.user_ids.includes(me)));
	const label = (w) => w.title || w.groups.map((g) => g.name).join(', ') || 'Trénink';
	const hour = new Date().getHours();
	const greet = hour < 10 ? 'Dobré ráno' : hour < 18 ? 'Ahoj' : 'Dobrý večer';

	// Odlehčovací týden
	const weekEnd = $derived(addDays(data.weekStart, 6));
	const deloadActive = $derived(!!data.user.settings.deloadUntil && data.user.settings.deloadUntil >= data.today);
	const showDeload = $derived(data.suggestDeload && !deloadActive && data.user.settings.deloadDismissed !== data.weekStart);
	async function startDeload() {
		await api('PUT', '/api/profile', { settings: { deloadUntil: weekEnd } });
		toast('Odlehčovací týden zapnutý 🌿');
	}
	async function dismissDeload() {
		await api('PUT', '/api/profile', { settings: { deloadDismissed: data.weekStart } });
	}
	async function endDeload() {
		await api('PUT', '/api/profile', { settings: { deloadUntil: null } });
	}
	async function thanks() {
		await api('POST', '/api/reactions/seen', {});
	}

	const days = $derived(
		Array.from({ length: 7 }, (_, i) => {
			const date = addDays(data.weekStart, i);
			const ws = data.week.filter((w) => w.date === date && w.user_ids.includes(me));
			const done = ws.reduce((s, w) => s + (w.progress[me]?.done || 0), 0);
			const total = ws.reduce((s, w) => s + (w.progress[me]?.total || 0), 0);
			return { date, i, has: ws.length > 0, done, total };
		})
	);
</script>

<header class="hello on-bg">
	<div class="eyebrow on-bg">{fmtDate(data.today, { weekday: 'long', day: 'numeric', month: 'long' })}</div>
	<h1>{greet}, {data.user.name}</h1>
</header>

{#if data.reactions.length}
	<section class="card cheers" out:fly={{ y: -20, duration: 250 }}>
		<div class="burst" aria-hidden="true">{data.reactions.map((r) => r.emoji).slice(0, 3).join('')}</div>
		<div class="grow">
			{#each data.reactions.slice(0, 3) as r}
				<div><b>{r.name}</b> posílá {r.emoji} <span class="small muted">· {r.title}</span></div>
			{/each}
			{#if data.reactions.length > 3}<div class="small muted">a další ({data.reactions.length - 3})</div>{/if}
		</div>
		<button class="small soft" onclick={thanks}>Díky ❤️</button>
	</section>
{/if}

{#if showDeload}
	<section class="card deload" transition:fly={{ y: -10, duration: 250 }}>
		<div class="row">
			<span class="big-emoji">🌿</span>
			<div class="grow">
				<h3 style="margin:0">Dát si odlehčovací týden?</h3>
				<p class="small muted" style="margin:2px 0 0">Poslední 3 tréninky byly na doraz. Týden s lehčími váhami ({Math.round(DELOAD_PCT * 100)} %) pomůže tělu zregenerovat a pak půjdeš zase nahoru.</p>
			</div>
		</div>
		<div class="row" style="margin-top:10px">
			<button class="primary small" onclick={startDeload}>Odlehčit do neděle</button>
			<button class="small ghost" onclick={dismissDeload}>Teď ne</button>
		</div>
	</section>
{:else if deloadActive}
	<section class="card tight deload row">
		<span class="big-emoji">🌿</span>
		<span class="grow small"><b>Odlehčovací týden</b> do {fmtDate(data.user.settings.deloadUntil, { weekday: 'long' })}: doporučené váhy jsou na {Math.round(DELOAD_PCT * 100)} %.</span>
		<button class="small ghost" onclick={endDeload}>Ukončit</button>
	</section>
{/if}

<section class="card week" aria-label="Tento týden">
	{#each days as d}
		<a class="day" class:today={d.date === data.today} class:past={d.date < data.today} href="/den/{d.date}">
			<span class="dn">{DAY_NAMES[d.i]}</span>
			{#if d.has}
				<Ring value={d.done} max={d.total} size={38} stroke={4}>
					<span class="num dnum">{Number(d.date.slice(8))}</span>
				</Ring>
			{:else}
				<span class="free num">{Number(d.date.slice(8))}</span>
			{/if}
		</a>
	{/each}
</section>

{#each mineToday as w (w.id)}
	{@const p = w.progress[me] || { done: 0, total: 0 }}
	<a class="card today-card" href="/trenink/{w.id}">
		<div class="tc-top">
			<Ring value={p.done} max={p.total} size={78} stroke={8}>
				<span class="num pct">{p.total ? Math.round((p.done / p.total) * 100) : 0}<small>%</small></span>
			</Ring>
			<div class="grow">
				<div class="eyebrow">Dnes{w.time ? ` v ${w.time}` : ''}{w.user_ids.length > 1 ? ' · spolu' : ''}</div>
				<h2 class="tc-title">{label(w)}</h2>
				{#if w.title && w.groups.length}<div class="small muted">{w.groups.map((g) => g.name).join(' · ')}</div>{/if}
			</div>
		</div>
		<span class="btn primary big block">
			<Icon name="play" size={20} />
			{p.done === 0 ? 'Začít trénink' : p.done === p.total ? 'Hotovo, zobrazit' : `Pokračovat (${p.done}/${p.total})`}
		</span>
	</a>
{:else}
	<section class="card rest">
		<div class="rest-emoji">🧘</div>
		<div class="grow">
			<h2>Dnes volno</h2>
			<p class="muted small" style="margin:0 0 10px">Regenerace je taky trénink. Nebo si dej něco navíc:</p>
			<a class="btn soft small" href="/trenink/novy?date={data.today}"><Icon name="plus" size={16} /> Jednorázový trénink</a>
		</div>
	</section>
{/each}

{#each othersToday as w}
	<div class="card tight partner small">
		<span class="dot" style="background:{colors[w.user_ids[0]]}"></span>
		<span><b>{w.user_ids.map(nameOf).join(' + ')}</b> dnes cvičí {w.time ? `v ${w.time}` : ''} · {label(w)}</span>
	</div>
{/each}

<PartnerCard feed={data.feed} {colors} />

{#if data.users.length > 1}
	<a class="card goal" href="/profil#cil">
		<Ring value={data.goal.done} max={data.goal.goal} size={64} stroke={7}>
			<span class="num">{data.goal.done}</span>
		</Ring>
		<div class="grow">
			<div class="eyebrow">Společný cíl · {fmtDate(data.today, { month: 'long' })}</div>
			<div class="goal-t"><b class="num">{data.goal.done} / {data.goal.goal}</b> tréninků spolu</div>
			<div class="small muted">
				{data.goal.done >= data.goal.goal ? 'Splněno! 🎉 Jste skvělý tým.' : `Zbývá ${data.goal.goal - data.goal.done}. Do toho!`}
			</div>
		</div>
	</a>
{/if}

<section class="stats">
	<div class="card tight stat">
		<div class="big"><span class="flame">🔥</span><CountUp value={data.stats.streak} /></div>
		<div class="eyebrow">týdnů v řadě</div>
	</div>
	<div class="card tight stat">
		<div class="big"><CountUp value={data.stats.week.done} /><span class="of">/{data.stats.week.planned}</span></div>
		<div class="eyebrow">tento týden</div>
	</div>
	<div class="card tight stat">
		<div class="big"><CountUp value={data.stats.month} /></div>
		<div class="eyebrow">tento měsíc</div>
	</div>
</section>

{#if data.next.length}
	<section class="card">
		<h2>Další tréninky</h2>
		<ul class="list">
			{#each data.next as w}
				<li>
					<a class="next" href="/den/{w.date}">
						<span class="date-badge">
							<span class="eyebrow">{fmtDate(w.date, { weekday: 'short' })}</span>
							<span class="num">{Number(w.date.slice(8))}.</span>
						</span>
						<span class="grow">
							<b>{label(w)}</b><br />
							<span class="small muted">{w.time || ''}{w.user_ids.length > 1 ? ' · spolu' : ''}{w.plan_id ? ' · každý týden' : ''}</span>
						</span>
						<Icon name="right" size={18} />
					</a>
				</li>
			{/each}
		</ul>
	</section>
{/if}

<nav class="quick" aria-label="Rychlé odkazy">
	<a class="card tight" href="/rozvrh"><Icon name="week" /> <span>Týdenní rozvrh</span></a>
	<a class="card tight" href="/sablony"><Icon name="list" /> <span>Šablony</span></a>
	<a class="card tight" href="/telo"><Icon name="chart" /> <span>Váha a míry</span></a>
</nav>

<style>
	.hello { margin: 8px 2px 16px; }
	.hello h1 { font-size: 2.5rem; margin: 2px 0 0; }
	.week { display: grid; grid-template-columns: repeat(7, 1fr); gap: 2px; padding: 10px 6px; }
	.day { display: flex; flex-direction: column; align-items: center; gap: 4px; color: var(--text); text-decoration: none; padding: 4px 0; border-radius: 14px; }
	.day.today { background: var(--accent-soft); }
	.day.today .dn { color: var(--accent-soft-text); }
	.day.past .free { opacity: .5; }
	.dn { font-size: .7rem; font-weight: 700; letter-spacing: .06em; text-transform: uppercase; color: var(--muted); }
	.dnum { font-size: 1rem; }
	.free { width: 38px; height: 38px; display: grid; place-items: center; font-size: 1rem; color: var(--muted); }

	.today-card { display: flex; flex-direction: column; gap: 16px; color: var(--text); text-decoration: none; border: 1px solid var(--glow); transition: transform .2s var(--ease); }
	.today-card:active { transform: scale(.985); }
	.tc-top { display: flex; gap: 16px; align-items: center; }
	.tc-title { margin: 2px 0; font-size: 1.7rem; }
	.pct { font-size: 1.5rem; }
	.pct small { font-size: .8rem; }

	.rest { display: flex; gap: 14px; align-items: flex-start; }
	.rest-emoji { font-size: 2.4rem; line-height: 1; }
	.rest h2 { margin-bottom: 4px; }
	.partner { display: flex; gap: 10px; align-items: center; }

	.stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
	.stat { text-align: center; margin-bottom: 14px; }
	.big { font-family: var(--font-display); font-weight: 800; font-size: 2.2rem; line-height: 1; }
	.big .of { font-size: 1.2rem; color: var(--muted); }
	.flame { font-size: 1.4rem; vertical-align: 4px; margin-right: 2px; }

	.next { display: flex; gap: 12px; align-items: center; color: var(--text); text-decoration: none; }
	.date-badge { width: 48px; display: flex; flex-direction: column; align-items: center; padding: 4px 0; border-radius: 12px; background: var(--accent-soft); color: var(--accent-soft-text); }
	.date-badge .eyebrow { color: inherit; font-size: .62rem; }
	.date-badge .num { font-size: 1.3rem; line-height: 1; }

	.cheers { display: flex; gap: 12px; align-items: center; border: 1px solid var(--glow); }
	.burst { font-size: 2rem; animation: pop .6s var(--spring); }
	.deload { border: 1px solid var(--ok); }
	.deload.row { display: flex; }
	.big-emoji { font-size: 1.8rem; }
	.goal { display: flex; gap: 14px; align-items: center; color: var(--text); text-decoration: none; }
	.goal-t { font-size: 1.05rem; }
	.goal-t .num { font-size: 1.35rem; }
	.quick { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
	.quick a { display: flex; flex-direction: column; align-items: center; gap: 6px; text-align: center; color: var(--text); text-decoration: none; font-weight: 650; font-size: .85rem; margin: 0; }
	.quick a :global(svg) { color: var(--accent); }
</style>

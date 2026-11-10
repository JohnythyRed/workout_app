<script>
	import { fmtDate } from '$lib/dates.js';
	import { userColors } from '$lib/markers.js';
	import Icon from '$lib/components/Icon.svelte';
	import Progress from '$lib/components/Progress.svelte';

	let { data } = $props();
	const me = $derived(data.user.id);
	const colors = $derived(userColors(data.users, data.user.settings));
	const nameOf = (id) => data.users.find((u) => u.id === id)?.name;
	const mineToday = $derived(data.todays.filter((w) => w.user_ids.includes(me)));
	const othersToday = $derived(data.todays.filter((w) => !w.user_ids.includes(me)));
	const label = (w) => w.title || w.groups.map((g) => g.name).join(', ') || 'Trénink';
	const hour = new Date().getHours();
	const greet = hour < 10 ? 'Dobré ráno' : hour < 18 ? 'Ahoj' : 'Dobrý večer';
</script>

<div class="page-head"><h1 class="on-bg">{greet}, {data.user.name} 👋</h1></div>

<div class="stats">
	<div class="card tight stat"><div class="big">🔥 {data.stats.streak}</div><div class="small muted">týdnů v řadě</div></div>
	<div class="card tight stat"><div class="big">{data.stats.week.done}/{data.stats.week.planned}</div><div class="small muted">tento týden</div></div>
	<div class="card tight stat"><div class="big">{data.stats.month}</div><div class="small muted">tento měsíc</div></div>
</div>

<h2 class="on-bg">Dnes · {fmtDate(data.today, { day: 'numeric', month: 'long' })}</h2>
{#each mineToday as w (w.id)}
	<a class="card wo" href="/trenink/{w.id}">
		<div class="row">
			<b>{w.time || ''}</b>
			<span class="grow"><b>{label(w)}</b></span>
			{#if w.user_ids.length > 1}<span class="tag">spolu</span>{/if}
		</div>
		{#if w.title && w.groups.length}<div class="small muted">{w.groups.map((g) => g.name).join(', ')}</div>{/if}
		<div style="margin:8px 0"><Progress done={w.progress[me]?.done} total={w.progress[me]?.total} label /></div>
		<span class="btn primary" style="width:100%"><Icon name="play" size={18} /> {w.progress[me]?.done ? 'Pokračovat' : 'Začít trénink'}</span>
	</a>
{:else}
	<div class="card empty">
		Dnes máš volno 😌
		<div style="margin-top:10px"><a class="btn soft" href="/trenink/novy?date={data.today}"><Icon name="plus" size={18} /> Naplánovat trénink na dnes</a></div>
	</div>
{/each}

{#each othersToday as w}
	<div class="card tight small"><span class="dot" style="background:{colors[w.user_ids[0]]}"></span> {w.user_ids.map(nameOf).join(' + ')} dnes cvičí {w.time ? `v ${w.time}` : ''} – {label(w)}</div>
{/each}

{#if data.next.length}
	<h2 class="on-bg" style="margin-top:16px">Další tréninky</h2>
	<div class="card">
		<ul class="list">
			{#each data.next as w}
				<li>
					<a class="row nolink" href="/den/{w.date}">
						<span class="grow"><b>{fmtDate(w.date, { weekday: 'short', day: 'numeric', month: 'numeric' })}</b> {w.time || ''} · {label(w)}</span>
						{#if w.user_ids.length > 1}<span class="tag">spolu</span>{/if}
						<Icon name="right" size={18} />
					</a>
				</li>
			{/each}
		</ul>
	</div>
{/if}

<div class="quick">
	<a class="card tight nolink" href="/sablony"><Icon name="list" /> Šablony tréninků</a>
	<a class="card tight nolink" href="/telo"><Icon name="chart" /> Váha a míry</a>
</div>

<style>
	.stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
	.stat { text-align: center; margin-bottom: 12px; }
	.big { font-size: 1.5rem; font-weight: 800; }
	.wo { display: block; color: var(--text); text-decoration: none; }
	.nolink { color: var(--text); text-decoration: none; }
	.quick { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-top: 8px; }
	.quick a { display: flex; align-items: center; gap: 8px; font-weight: 600; }
</style>

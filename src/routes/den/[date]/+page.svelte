<script>
	import { goto } from '$app/navigation';
	import { api } from '$lib/api.js';
	import { toast, askText } from '$lib/ui.svelte.js';
	import { fmtDate, addDays, today } from '$lib/dates.js';
	import { userColors } from '$lib/markers.js';
	import Icon from '$lib/components/Icon.svelte';
	import Progress from '$lib/components/Progress.svelte';

	let { data } = $props();
	const colors = $derived(userColors(data.users, data.user.settings));
	const nameOf = (id) => data.users.find((u) => u.id === id)?.name;
	const who = (w) => (w.user_ids.length > 1 ? 'Spolu' : w.user_ids[0] === data.user.id ? 'Jen já' : `Jen ${nameOf(w.user_ids[0])}`);

	async function copy(w) {
		const date = await askText('Zkopírovat trénink na datum', addDays(w.date, 7), { ok: 'Zkopírovat', type: 'date' });
		if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return;
		await api('POST', `/api/workouts/${w.id}/copy`, { date }, { reload: false });
		toast('Zkopírováno ✓');
		goto(`/den/${date}`);
	}
	let deleting = $state(null);
	async function remove(w, scope) {
		deleting = null;
		await api('DELETE', `/api/workouts/${w.id}?scope=${scope}`);
		toast('Smazáno');
	}
</script>

<div class="page-head">
	<button class="small icon" onclick={() => goto(`/den/${addDays(data.date, -1)}`)} aria-label="Předchozí den"><Icon name="left" size={18} /></button>
	<h1 class="on-bg" style="text-align:center;font-size:1.6rem">{fmtDate(data.date)}</h1>
	<button class="small icon" onclick={() => goto(`/den/${addDays(data.date, 1)}`)} aria-label="Další den"><Icon name="right" size={18} /></button>
</div>

{#each data.mine as w (w.id)}
	<div class="card">
		<div class="row">
			<span class="dot" style="background:{w.user_ids.length > 1 ? 'var(--accent)' : colors[w.user_ids[0]]}"></span>
			<b>{w.time || 'Bez času'}</b>
			<span class="tag">{who(w)}</span>
			{#if w.plan_id}<span class="tag"><Icon name="repeat" size={13} /> každý týden</span>{/if}
		</div>
		<h2 class="wtitle">{w.title || w.groups.map((g) => g.name).join(', ') || 'Trénink'}</h2>
		{#if w.title && w.groups.length}<p class="muted small">{w.groups.map((g) => g.name).join(', ')}</p>{/if}
		{#if w.notes}<p class="small">{w.notes}</p>{/if}
		<Progress done={w.progress.done} total={w.progress.total} label />
		<ul class="list small" style="margin:8px 0">
			{#each w.exercises as we}
				<li class="row"><span>{we.log?.done ? '✅' : '⬜'}</span> <span class="grow">{we.name}</span> <span class="muted">{we.sets}× {we.duration ? `${we.duration} s` : we.reps_min ? (we.reps_max && we.reps_max !== we.reps_min ? `${we.reps_min}–${we.reps_max}` : we.reps_min) : ''}</span></li>
			{/each}
		</ul>
		<div class="row">
			<a class="btn primary grow" href="/trenink/{w.id}"><Icon name="play" size={18} /> {w.progress.done ? 'Pokračovat' : 'Začít trénink'}</a>
			<a class="btn icon" href="/trenink/{w.id}/upravit" aria-label="Upravit"><Icon name="edit" size={18} /></a>
			<button class="icon" onclick={() => copy(w)} aria-label="Kopírovat"><Icon name="copy" size={18} /></button>
			<button class="icon danger" onclick={() => (deleting = deleting === w.id ? null : w.id)} aria-label="Smazat"><Icon name="trash" size={18} /></button>
		</div>
		{#if deleting === w.id}
			<div class="row" style="margin-top:8px">
				<span class="grow small">Smazat trénink?</span>
				<button class="small danger" onclick={() => remove(w, 'one')}>{w.plan_id ? 'Jen tento' : 'Smazat'}</button>
				{#if w.plan_id}<button class="small danger" onclick={() => remove(w, 'future')}>Ukončit opakování</button>{/if}
				<button class="small" onclick={() => (deleting = null)}>Zpět</button>
			</div>
		{/if}
	</div>
{:else}
	<div class="card empty">Na tento den nemáš naplánovaný trénink.</div>
{/each}

{#if data.others.length}
	<div class="card tight small">
		{#each data.others as w}
			<div class="row"><span class="dot" style="background:{colors[w.user_ids[0]]}"></span> {w.user_ids.map(nameOf).join(' + ')} cvičí {w.time ? `v ${w.time}` : ''} – {w.title || w.groups.map((g) => g.name).join(', ')}</div>
		{/each}
	</div>
{/if}

<a class="btn primary block big" href="/trenink/novy?date={data.date}"><Icon name="plus" size={18} /> Přidat trénink na tento den</a>

<style>
	.wtitle { margin: 8px 0 4px; font-size: 1.6rem; }
</style>

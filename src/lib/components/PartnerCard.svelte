<script>
	// Aktivita partnera: dokončené tréninky + rychlé reakce
	import { api } from '$lib/api.js';
	import { haptic, toast } from '$lib/ui.svelte.js';
	import { REACTIONS } from '$lib/settings.js';
	import { fmtDate, today, addDays } from '$lib/dates.js';
	let { feed, colors } = $props();

	const when = (iso) => {
		const d = iso.slice(0, 10);
		if (d === today()) return `dnes ${iso.slice(11, 16)}`;
		if (d === addDays(today(), -1)) return 'včera';
		return fmtDate(d, { weekday: 'long' });
	};
	async function react(item, emoji) {
		haptic(10);
		const r = await api('POST', '/api/reactions', { workout_id: item.workout_id, to_user: item.user_id, emoji });
		if (r.added) toast(`Posláno ${emoji}`, 1400);
	}
</script>

{#if feed.length}
	<section class="card">
		<h2>Co je u vás nového</h2>
		<ul class="list">
			{#each feed as f (f.workout_id + '-' + f.user_id)}
				<li class="item">
					<span class="avatar num" style="background:{colors[f.user_id]}">{f.name.slice(0, 1)}</span>
					<div class="grow">
						<div><b>{f.name}</b> má hotovo</div>
						<div class="small muted">{f.title} · {when(f.completed_at)}</div>
					</div>
					<div class="reacts">
						{#each REACTIONS as e}
							<button class="react" class:on={f.mine.includes(e)} onclick={() => react(f, e)} aria-pressed={f.mine.includes(e)} aria-label="Poslat {e}">{e}</button>
						{/each}
					</div>
				</li>
			{/each}
		</ul>
	</section>
{/if}

<style>
	.item { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; }
	.avatar { width: 38px; height: 38px; border-radius: 50%; display: grid; place-items: center; color: #fff; font-size: 1.2rem; flex-shrink: 0; text-shadow: 0 1px 2px rgba(0,0,0,.4); }
	.reacts { display: flex; gap: 4px; }
	.react { width: 42px; height: 42px; min-height: 42px; padding: 0; font-size: 1.25rem; border-radius: 50%; filter: grayscale(.7); opacity: .75; }
	.react.on { filter: none; opacity: 1; background: var(--accent-soft); border-color: var(--accent); animation: pop .35s var(--spring); }
</style>

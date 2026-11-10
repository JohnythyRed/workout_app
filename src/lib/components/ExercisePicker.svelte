<script>
	import { filterExercises, KIND_LABEL } from '$lib/filter.js';
	import ExerciseFilters from './ExerciseFilters.svelte';
	let { exercises, taxonomy, equipment, userId, groupIds = [], onpick, onclose } = $props();

	let f = $state({ q: '', areaId: null, groupId: null, location: 'all', owner: 'visible', userId });
	let onlyGroups = $state(groupIds.length > 0);
	const list = $derived(
		filterExercises(exercises, taxonomy, equipment, f).filter((e) => !onlyGroups || e.group_ids.some((g) => groupIds.includes(g)))
	);
	const groupName = Object.fromEntries(taxonomy.flatMap((a) => a.groups).map((g) => [g.id, g.name]));
</script>

<div class="overlay" role="dialog" aria-modal="true" aria-label="Výběr cviku">
	<div class="sheet card">
		<div class="row between">
			<h2 style="margin:0">Přidat cvik</h2>
			<button class="ghost icon" onclick={onclose} aria-label="Zavřít">✕</button>
		</div>
		<ExerciseFilters bind:f {taxonomy} />
		{#if groupIds.length}
			<label class="check"><input type="checkbox" bind:checked={onlyGroups} /> Jen cviky pro zvolené skupiny svalů</label>
		{/if}
		<ul class="list scroll">
			{#each list as e (e.id)}
				<li>
					<button class="pick" onclick={() => onpick(e)}>
						<span class="grow">
							<b>{e.name}</b><br />
							<span class="small muted">{KIND_LABEL[e.kind]} · {e.group_ids.map((g) => groupName[g]).join(', ')}</span>
						</span>
						<span class="tag">+</span>
					</button>
				</li>
			{:else}
				<li class="empty">Nic nenalezeno</li>
			{/each}
		</ul>
	</div>
</div>

<style>
	.overlay { position: fixed; inset: 0; background: rgba(0,0,0,.5); z-index: 40; display: flex; align-items: flex-end; justify-content: center; }
	.sheet { width: 100%; max-width: 640px; max-height: 92dvh; display: flex; flex-direction: column; gap: 10px; margin: 0; border-radius: 18px 18px 0 0; }
	.scroll { overflow-y: auto; flex: 1; min-height: 200px; }
	.pick { width: 100%; justify-content: flex-start; text-align: left; background: transparent; border: 0; padding: 4px; font-weight: 400; }
	@media (min-width: 700px) { .overlay { align-items: center; } .sheet { border-radius: 18px; } }
</style>

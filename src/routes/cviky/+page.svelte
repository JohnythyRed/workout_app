<script>
	import { filterExercises, KIND_LABEL } from '$lib/filter.js';
	import ExerciseFilters from '$lib/components/ExerciseFilters.svelte';
	import Icon from '$lib/components/Icon.svelte';

	let { data } = $props();
	let f = $state({ q: '', areaId: null, groupId: null, location: 'all', owner: 'visible', userId: data.user.id });
	try {
		const saved = JSON.parse(localStorage.getItem('cviky-filter') || 'null');
		if (saved) f = { ...f, ...saved, userId: data.user.id };
	} catch {}
	$effect(() => {
		try {
			localStorage.setItem('cviky-filter', JSON.stringify(f));
		} catch {}
	});

	const list = $derived(filterExercises(data.exercises, data.taxonomy, data.equipment, f));
	const groupName = $derived(Object.fromEntries(data.taxonomy.flatMap((a) => a.groups).map((g) => [g.id, g.name])));
	const userName = $derived(Object.fromEntries(data.users.map((u) => [u.id, u.name])));

	// Seskupení podle oblasti → skupiny
	const grouped = $derived(
		data.taxonomy
			.map((a) => ({
				...a,
				groups: a.groups
					.map((g) => ({ ...g, items: list.filter((e) => e.group_ids[0] === g.id) }))
					.filter((g) => g.items.length)
			}))
			.filter((a) => a.groups.length)
	);
	const ungrouped = $derived(list.filter((e) => !e.group_ids.length));
</script>

<div class="page-head">
	<h1 class="on-bg">Cviky</h1>
	<a class="btn small" href="/cviky/skupiny">Skupiny a vybavení</a>
	<a class="btn small primary" href="/cviky/novy"><Icon name="plus" size={18} /> Nový</a>
</div>

<div class="card"><ExerciseFilters bind:f taxonomy={data.taxonomy} /></div>

<p class="on-bg small">{list.length} cviků</p>

{#each grouped as a}
	<div class="card">
		<h2>{a.name}</h2>
		{#each a.groups as g}
			<h3 class="muted" style="margin-top:10px">{g.name}</h3>
			<ul class="list">
				{#each g.items as e (e.id)}
					<li>
						<a href="/cviky/{e.id}" class="item">
							<span class="grow">
								<b>{e.name}</b>
								{#if e.video_url || e.video_file}<span title="Má video">🎬</span>{/if}
								<br />
								<span class="small muted">
									{KIND_LABEL[e.kind]}
									{#if e.group_ids.length > 1}· také {e.group_ids.slice(1).map((id) => groupName[id]).join(', ')}{/if}
								</span>
							</span>
							{#if e.owner_id}<span class="tag">jen {userName[e.owner_id]}</span>{/if}
						</a>
					</li>
				{/each}
			</ul>
		{/each}
	</div>
{/each}
{#if ungrouped.length}
	<div class="card">
		<h2>Bez skupiny</h2>
		<ul class="list">
			{#each ungrouped as e}<li><a href="/cviky/{e.id}" class="item"><b>{e.name}</b></a></li>{/each}
		</ul>
	</div>
{/if}
{#if !list.length}<div class="card empty">Žádné cviky neodpovídají filtru.</div>{/if}

<style>
	.item { display: flex; gap: 8px; align-items: center; color: inherit; text-decoration: none; }
</style>

<script>
	let { f = $bindable(), taxonomy, showOwner = true } = $props();
	const area = $derived(taxonomy.find((a) => a.id === f.areaId));
</script>

<div class="stack">
	<input type="search" placeholder="Hledat cvik…" bind:value={f.q} />
	<div class="row">
		<select class="grow" bind:value={f.areaId} onchange={() => (f.groupId = null)} aria-label="Oblast těla">
			<option value={null}>Všechny oblasti</option>
			{#each taxonomy as a}<option value={a.id}>{a.name}</option>{/each}
		</select>
		<select class="grow" bind:value={f.groupId} aria-label="Skupina svalů">
			<option value={null}>Všechny skupiny</option>
			{#each area ? area.groups : taxonomy.flatMap((a) => a.groups) as g}<option value={g.id}>{g.name}</option>{/each}
		</select>
	</div>
	<div class="row">
		<div class="seg">
			{#each [['all', 'Vše'], ['home', '🏠 Doma'], ['gym', '🏋️ Posilovna']] as [v, l]}
				<button type="button" class:on={f.location === v} onclick={() => (f.location = v)}>{l}</button>
			{/each}
		</div>
		{#if showOwner}
			<select style="width:auto" bind:value={f.owner} aria-label="Pro koho">
				<option value="visible">Moje + společné</option>
				<option value="mine">Jen moje</option>
				<option value="shared">Jen společné</option>
				<option value="all">Všechny</option>
			</select>
		{/if}
	</div>
</div>

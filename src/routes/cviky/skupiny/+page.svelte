<script>
	import { api } from '$lib/api.js';
	import { askConfirm, askText } from '$lib/ui.svelte.js';
	import Icon from '$lib/components/Icon.svelte';
	let { data } = $props();

	const op = (body) => api('POST', '/api/taxonomy', body);
	let newArea = $state('');
	let newGroup = $state({});
	let newEq = $state({ name: '', at_home: false, at_gym: true });

	async function rename(kind, item) {
		const name = await askText('Nový název', item.name);
		if (name && name.trim()) await op({ op: kind, id: item.id, name });
	}
	async function del(kind, item, msg) {
		if (await askConfirm(msg, { ok: 'Smazat', danger: true })) await op({ op: kind, id: item.id });
	}
</script>

<div class="page-head">
	<a class="btn small" href="/cviky"><Icon name="left" size={18} /></a>
	<h1 class="on-bg">Skupiny a vybavení</h1>
</div>

<div class="grid2">
	<div>
		<div class="card">
			<h2>Oblasti těla a skupiny svalů</h2>
			{#each data.taxonomy as a (a.id)}
				<div class="area">
					<div class="row">
						<h3 class="grow" style="margin:0">{a.name}</h3>
						<button class="small icon" onclick={() => rename('renameArea', a)} aria-label="Přejmenovat"><Icon name="edit" size={16} /></button>
						<button class="small icon danger" onclick={() => del('deleteArea', a, `Smazat oblast „${a.name}“ včetně jejích skupin?`)} aria-label="Smazat"><Icon name="trash" size={16} /></button>
					</div>
					<ul class="list">
						{#each a.groups as g (g.id)}
							<li class="row">
								<span class="grow">{g.name}</span>
								<button class="small icon ghost" onclick={() => rename('renameGroup', g)} aria-label="Přejmenovat"><Icon name="edit" size={16} /></button>
								<button class="small icon ghost danger" onclick={() => del('deleteGroup', g, `Smazat skupinu „${g.name}“?`)} aria-label="Smazat"><Icon name="trash" size={16} /></button>
							</li>
						{/each}
					</ul>
					<form class="row" onsubmit={(e) => { e.preventDefault(); if (newGroup[a.id]?.trim()) op({ op: 'addGroup', area_id: a.id, name: newGroup[a.id] }).then(() => (newGroup[a.id] = '')); }}>
						<input class="grow" placeholder="Nová skupina svalů" bind:value={newGroup[a.id]} />
						<button class="small"><Icon name="plus" size={16} /></button>
					</form>
				</div>
			{/each}
			<form class="row" onsubmit={(e) => { e.preventDefault(); if (newArea.trim()) op({ op: 'addArea', name: newArea }).then(() => (newArea = '')); }}>
				<input class="grow" placeholder="Nová oblast těla" bind:value={newArea} />
				<button class="primary small"><Icon name="plus" size={16} /> Oblast</button>
			</form>
		</div>
	</div>
	<div>
		<div class="card">
			<h2>Vybavení</h2>
			<p class="small muted">Podle „doma / posilovna“ funguje filtr cviků.</p>
			<ul class="list">
				{#each data.equipment as q (q.id)}
					<li class="row">
						<span class="grow">{q.name}</span>
						<button class="chip" class:on={q.at_home} onclick={() => op({ op: 'updateEquipment', ...q, at_home: !q.at_home })}>🏠</button>
						<button class="chip" class:on={q.at_gym} onclick={() => op({ op: 'updateEquipment', ...q, at_gym: !q.at_gym })}>🏋️</button>
						<button class="small icon ghost" onclick={async () => { const n = await askText('Název', q.name); if (n?.trim()) op({ op: 'updateEquipment', ...q, name: n }); }} aria-label="Přejmenovat"><Icon name="edit" size={16} /></button>
						<button class="small icon ghost danger" onclick={() => del('deleteEquipment', q, `Smazat „${q.name}“?`)} aria-label="Smazat"><Icon name="trash" size={16} /></button>
					</li>
				{/each}
			</ul>
			<form class="stack" onsubmit={(e) => { e.preventDefault(); if (newEq.name.trim()) op({ op: 'addEquipment', ...newEq }).then(() => (newEq = { name: '', at_home: false, at_gym: true })); }}>
				<input placeholder="Nové vybavení" bind:value={newEq.name} />
				<div class="row">
					<label class="check"><input type="checkbox" bind:checked={newEq.at_home} /> Doma</label>
					<label class="check"><input type="checkbox" bind:checked={newEq.at_gym} /> Posilovna</label>
					<button class="primary small"><Icon name="plus" size={16} /> Přidat</button>
				</div>
			</form>
		</div>
	</div>
</div>

<style>
	.area { padding-bottom: 12px; margin-bottom: 12px; border-bottom: 1px solid var(--border); }
</style>

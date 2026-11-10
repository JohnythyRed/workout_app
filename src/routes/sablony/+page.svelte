<script>
	import { api } from '$lib/api.js';
	import { askConfirm } from '$lib/ui.svelte.js';
	import { today } from '$lib/dates.js';
	import Icon from '$lib/components/Icon.svelte';
	let { data } = $props();
	async function del(t) {
		if (await askConfirm(`Smazat šablonu „${t.name}“?`, { ok: 'Smazat', danger: true })) await api('DELETE', `/api/templates/${t.id}`);
	}
</script>

<div class="page-head">
	<a class="btn small" href="/"><Icon name="left" size={18} /></a>
	<h1 class="on-bg">Šablony tréninků</h1>
	<a class="btn small primary" href="/sablony/novy"><Icon name="plus" size={18} /> Nová</a>
</div>

{#each data.templates as t (t.id)}
	<div class="card">
		<div class="row">
			<h2 class="grow" style="margin:0">{t.name}</h2>
			<a class="btn small icon" href="/sablony/{t.id}" aria-label="Upravit"><Icon name="edit" size={16} /></a>
			<button class="small icon danger" onclick={() => del(t)} aria-label="Smazat"><Icon name="trash" size={16} /></button>
		</div>
		<p class="small muted">{t.exercises.map((e) => e.name).join(' · ') || 'bez cviků'}</p>
		<a class="btn soft" href="/trenink/novy?date={today()}&template={t.id}"><Icon name="calendar" size={18} /> Naplánovat podle šablony</a>
	</div>
{:else}
	<div class="card empty">Zatím žádné šablony. Ulož si trénink jako šablonu při jeho plánování.</div>
{/each}

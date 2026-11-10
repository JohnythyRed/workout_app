<script>
	import { goto, invalidateAll } from '$app/navigation';
	let { data } = $props();
	async function pick(id) {
		await fetch('/api/demo/switch', { method: 'POST', body: JSON.stringify({ id }) });
		await invalidateAll();
		goto('#/');
	}
</script>

<div class="wrap">
	<h1 class="on-bg">💪 Cvičení</h1>
	<div class="card">
		<h2>Kdo cvičí?</h2>
		<p class="small muted">Ve skutečné appce se tady zadává heslo. Telefon si přihlášení pamatuje, takže se tahle obrazovka skoro neukazuje.</p>
		<div class="stack">
			{#each data.list as u}
				<button class="who" onclick={() => pick(u.id)}><span class="dot" style="background:{u.color}"></span> {u.name}</button>
			{/each}
		</div>
	</div>
</div>

<style>
	.wrap { max-width: 420px; margin: 10vh auto 0; }
	.who { width: 100%; justify-content: flex-start; font-size: 1.1rem; }
	.who .dot { width: 16px; height: 16px; }
</style>

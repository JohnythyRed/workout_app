<script>
	import '../app.css';
	import { page } from '$app/state';
	import { themeStyle } from '$lib/theme.js';
	import { DEFAULT_SETTINGS } from '$lib/settings.js';
	import { ui } from '$lib/ui.svelte.js';
	import Icon from '$lib/components/Icon.svelte';
	import RestTimer from '$lib/components/RestTimer.svelte';
	import Dialog from '$lib/components/Dialog.svelte';
	import { DEMO } from '$lib/demo-flag.js';
	import { invalidateAll, goto } from '$app/navigation';
	import { askConfirm } from '$lib/ui.svelte.js';
	import { onMount } from 'svelte';

	let { data, children } = $props();
	const settings = $derived(data.user?.settings ?? DEFAULT_SETTINGS);
	const style = $derived(themeStyle(settings));

	const NAV = [
		['/', 'home', 'Dnes'],
		['/kalendar', 'calendar', 'Kalendář'],
		['/cviky', 'dumbbell', 'Cviky'],
		['/statistiky', 'chart', 'Statistiky'],
		['/profil', 'user', 'Profil']
	];
	const active = (href) => (href === '/' ? page.url.pathname === '/' : page.url.pathname.startsWith(href));

	$effect(() => {
		document.documentElement.setAttribute('style', style);
		document.querySelector('meta[name=theme-color]')?.setAttribute('content', settings.color1);
	});

	// Ukázka: rychlé přepnutí mezi profily a obnovení dat
	async function demoSwitch(id) {
		await fetch('/api/demo/switch', { method: 'POST', body: JSON.stringify({ id }) });
		await invalidateAll();
	}
	async function demoReset() {
		if (await askConfirm('Vrátit ukázku do původního stavu? Tvoje změny se smažou.', { ok: 'Obnovit', danger: true }))
			await fetch('/api/demo/switch', { method: 'POST', body: JSON.stringify({ reset: true }) });
	}

	onMount(() => {
		if (DEMO) return;
		if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
	});
</script>

<svelte:head>
	{@html `<style>:root{${style}}</style>`}
</svelte:head>

<div class="app-bg"></div>
<div class="app">
	{#if DEMO && data.user}
		<div class="demo-bar">
			<span class="small">Ukázka · cvičí:</span>
			{#each data.users as u}
				<button class="chip" class:on={u.id === data.user.id} onclick={() => demoSwitch(u.id)}>{u.name}</button>
			{/each}
			<button class="small ghost" onclick={demoReset}>Obnovit data</button>
		</div>
	{/if}
	<main>
		<!-- Při změně uživatele stránku znovu vytvořit (formuláře drží vlastní stav) -->
		{#key data.user?.id}
			{@render children()}
		{/key}
	</main>
	{#if data.user}
		<nav class="nav">
			{#each NAV as [href, icon, label]}
				<a {href} class:on={active(href)}><Icon name={icon} />{label}</a>
			{/each}
		</nav>
	{/if}
	<RestTimer />
	<Dialog />
	{#if ui.toast}<div class="toast" role="status">{ui.toast}</div>{/if}
</div>

<style>
	.demo-bar {
		display: flex; align-items: center; gap: 6px; flex-wrap: wrap;
		padding: 6px max(12px, env(safe-area-inset-left, 0px)) 6px max(12px, env(safe-area-inset-right, 0px));
		background: var(--surface); color: var(--text); border-bottom: 1px solid var(--border);
	}
	.demo-bar .ghost { margin-left: auto; min-height: 32px; }
</style>

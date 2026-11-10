<script>
	import '../app.css';
	import { page } from '$app/state';
	import { themeStyle } from '$lib/theme.js';
	import { DEFAULT_SETTINGS } from '$lib/settings.js';
	import { ui } from '$lib/ui.svelte.js';
	import Icon from '$lib/components/Icon.svelte';
	import RestTimer from '$lib/components/RestTimer.svelte';
	import Dialog from '$lib/components/Dialog.svelte';
	import Confetti from '$lib/components/Confetti.svelte';
	import { DEMO } from '$lib/demo-flag.js';
	import { invalidateAll, goto } from '$app/navigation';
	import { askConfirm } from '$lib/ui.svelte.js';
	import { onMount } from 'svelte';
	import { crossfade, fly } from 'svelte/transition';
	import { cubicOut } from 'svelte/easing';

	const [send, receive] = crossfade({ duration: 350, easing: cubicOut });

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
<div class="app" class:has-timer={!!ui.timer}>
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
		{#key `${data.user?.id}|${page.url.pathname}`}
			<div class="enter">
				{@render children()}
			</div>
		{/key}
	</main>
	{#if data.user}
		<nav class="nav">
			{#each NAV as [href, icon, label]}
				<a {href} class:on={active(href)} aria-current={active(href) ? 'page' : undefined}>
					{#if active(href)}<span class="pill" in:receive={{ key: 'pill' }} out:send={{ key: 'pill' }}></span>{/if}
					<Icon name={icon} />{label}
				</a>
			{/each}
		</nav>
	{/if}
	<RestTimer />
	<Dialog />
	<div class="toast-wrap" aria-live="polite">
		{#if ui.toast}<div class="toast" role="status" transition:fly={{ y: -30, duration: 300 }}>{ui.toast}</div>{/if}
	</div>
	<Confetti />
</div>

<style>
	.demo-bar {
		display: flex; align-items: center; gap: 6px; flex-wrap: wrap;
		padding: 6px max(12px, env(safe-area-inset-left, 0px)) 6px max(12px, env(safe-area-inset-right, 0px));
		background: var(--glass); color: var(--text); border-bottom: 1px solid var(--border);
		-webkit-backdrop-filter: blur(16px); backdrop-filter: blur(16px);
	}
	.demo-bar .ghost { margin-left: auto; min-height: 32px; }
</style>

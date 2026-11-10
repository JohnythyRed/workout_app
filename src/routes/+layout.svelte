<script>
	import '../app.css';
	import { page } from '$app/state';
	import { themeStyle } from '$lib/theme.js';
	import { DEFAULT_SETTINGS } from '$lib/settings.js';
	import { ui } from '$lib/ui.svelte.js';
	import Icon from '$lib/components/Icon.svelte';
	import RestTimer from '$lib/components/RestTimer.svelte';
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

	onMount(() => {
		if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
	});
</script>

<svelte:head>
	{@html `<style>:root{${style}}</style>`}
</svelte:head>

<div class="app-bg"></div>
<div class="app">
	<main>
		{@render children()}
	</main>
	{#if data.user}
		<nav class="nav">
			{#each NAV as [href, icon, label]}
				<a {href} class:on={active(href)}><Icon name={icon} />{label}</a>
			{/each}
		</nav>
	{/if}
	<RestTimer />
	{#if ui.toast}<div class="toast" role="status">{ui.toast}</div>{/if}
</div>

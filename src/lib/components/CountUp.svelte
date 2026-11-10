<script>
	import { Tween } from 'svelte/motion';
	import { cubicOut } from 'svelte/easing';
	let { value = 0, decimals = 0 } = $props();
	const t = new Tween(0, { duration: 900, easing: cubicOut });
	$effect(() => {
		t.target = Number(value) || 0;
	});
</script>

<span class="num">{t.current.toLocaleString('cs-CZ', { maximumFractionDigits: decimals, minimumFractionDigits: decimals })}</span>

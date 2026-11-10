<script>
	// Kruhový ukazatel postupu
	import { Tween } from 'svelte/motion';
	import { cubicOut } from 'svelte/easing';
	let { value = 0, max = 1, size = 64, stroke = 7, children = null, done = null } = $props();
	const pct = new Tween(0, { duration: 900, easing: cubicOut });
	$effect(() => {
		pct.target = max ? Math.min(1, value / max) : 0;
	});
	const r = $derived((size - stroke) / 2);
	const c = $derived(2 * Math.PI * r);
	const isDone = $derived(done ?? (max > 0 && value >= max));
	const gid = `rg${Math.random().toString(36).slice(2, 8)}`;
</script>

<div class="ring" style="width:{size}px;height:{size}px">
	<svg width={size} height={size} viewBox="0 0 {size} {size}" aria-hidden="true">
		<defs>
			<linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
				<stop offset="0" stop-color="var(--accent-btn)" />
				<stop offset="1" stop-color="var(--accent-2)" />
			</linearGradient>
		</defs>
		<circle cx={size / 2} cy={size / 2} {r} fill="none" stroke="var(--surface-2)" stroke-width={stroke} />
		<circle
			cx={size / 2} cy={size / 2} {r} fill="none"
			stroke={isDone ? 'var(--ok)' : `url(#${gid})`}
			stroke-width={stroke} stroke-linecap="round"
			stroke-dasharray={c} stroke-dashoffset={c * (1 - pct.current)}
			transform="rotate(-90 {size / 2} {size / 2})"
		/>
	</svg>
	<div class="inner">{@render children?.()}</div>
</div>

<style>
	.ring { position: relative; flex-shrink: 0; }
	svg { display: block; }
	.inner { position: absolute; inset: 0; display: grid; place-items: center; text-align: center; line-height: 1; }
</style>

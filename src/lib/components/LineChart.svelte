<script>
	// Jednoduchý SVG spojnicový graf. series: [{ name, color, points: [{x: label, y: number}] }]
	let { series = [], height = 180, unit = '' } = $props();
	const W = 600;
	const pad = { l: 40, r: 12, t: 12, b: 26 };
	const labels = $derived([...new Set(series.flatMap((s) => s.points.map((p) => p.x)))].sort());
	const ys = $derived(series.flatMap((s) => s.points.map((p) => p.y)).filter((v) => v != null));
	const min = $derived(ys.length ? Math.min(...ys) : 0);
	const max = $derived(ys.length ? Math.max(...ys) : 1);
	const lo = $derived(min === max ? min - 1 : min - (max - min) * 0.1);
	const hi = $derived(min === max ? max + 1 : max + (max - min) * 0.1);
	const x = (lab) => pad.l + (labels.length <= 1 ? (W - pad.l - pad.r) / 2 : (labels.indexOf(lab) / (labels.length - 1)) * (W - pad.l - pad.r));
	const y = (v) => pad.t + (1 - (v - lo) / (hi - lo)) * (height - pad.t - pad.b);
	const ticks = $derived([lo, (lo + hi) / 2, hi]);
	const fmtX = (s) => (/^\d{4}-\d{2}-\d{2}$/.test(s) ? `${Number(s.slice(8))}.${Number(s.slice(5, 7))}.` : s);
	const xTicks = $derived(labels.length <= 6 ? labels : [labels[0], labels[Math.floor(labels.length / 2)], labels[labels.length - 1]]);
	let hover = $state(null);
</script>

{#if ys.length}
	<svg viewBox="0 0 {W} {height}" role="img" aria-label="Graf">
		{#each ticks as t}
			<line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} stroke="var(--border)" />
			<text x={pad.l - 6} y={y(t) + 4} text-anchor="end" font-size="12" fill="var(--muted)">{Math.round(t * 10) / 10}</text>
		{/each}
		{#each xTicks as l}
			<text x={x(l)} y={height - 6} text-anchor="middle" font-size="12" fill="var(--muted)">{fmtX(l)}</text>
		{/each}
		{#each series as s}
			{@const pts = s.points.filter((p) => p.y != null)}
			<polyline fill="none" stroke={s.color} stroke-width="2.5" stroke-linejoin="round" points={pts.map((p) => `${x(p.x)},${y(p.y)}`).join(' ')} />
			{#each pts as p}
				<!-- svelte-ignore a11y_no_static_element_interactions -->
				<circle role="presentation" cx={x(p.x)} cy={y(p.y)} r="5" fill={s.color} stroke="var(--surface)" stroke-width="2"
					onmouseenter={() => (hover = { ...p, s })} onclick={() => (hover = { ...p, s })} onmouseleave={() => (hover = null)} />
			{/each}
		{/each}
	</svg>
	<div class="legend small">
		{#if hover}
			<b>{fmtX(hover.x)}</b> · {hover.s.name}: <b>{Math.round(hover.y * 10) / 10} {unit}</b>
		{:else}
			{#each series as s}<span><span class="dot" style="background:{s.color}"></span> {s.name}</span>{/each}
		{/if}
	</div>
{:else}
	<p class="muted small">Zatím žádná data pro graf.</p>
{/if}

<style>
	svg { width: 100%; height: auto; display: block; }
	.legend { display: flex; gap: 12px; flex-wrap: wrap; color: var(--muted); min-height: 1.4em; }
</style>

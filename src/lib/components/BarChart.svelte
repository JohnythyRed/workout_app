<script>
	let { bars = [], height = 140, color = 'var(--accent)' } = $props(); // [{label, value}]
	const max = $derived(Math.max(1, ...bars.map((b) => b.value)));
</script>

<div class="bars" style="height:{height}px">
	{#each bars as b}
		<div class="col">
			<div class="val small">{b.value || ''}</div>
			<div class="bar" style="height:{(b.value / max) * (height - 40)}px;background:{color}"></div>
			<div class="lab small">{b.label}</div>
		</div>
	{/each}
</div>

<style>
	.bars { display: flex; align-items: flex-end; gap: 4px; }
	.col { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: flex-end; height: 100%; min-width: 0; }
	.bar { width: 70%; border-radius: 6px 6px 0 0; min-height: 2px; }
	.val { color: var(--muted); font-weight: 600; }
	.lab { color: var(--muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%; }
</style>

<script>
	let { done = 0, total = 0, label = false } = $props();
	const pct = $derived(total ? Math.round((done / total) * 100) : 0);
</script>

<div class="progress" class:done={total > 0 && done === total} title="{done} / {total}">
	<div style="width:{pct}%"></div>
</div>
{#if label}<div class="small muted">{done} / {total} cviků</div>{/if}

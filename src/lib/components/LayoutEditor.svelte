<script>
	import { LAYOUT_PARTS } from '$lib/settings.js';
	import Icon from './Icon.svelte';
	let { layout = $bindable() } = $props();

	function move(i, d) {
		const l = [...layout];
		const j = i + d;
		if (j < 0 || j >= l.length) return;
		[l[i], l[j]] = [l[j], l[i]];
		layout = l;
	}
	function toggle(i) {
		layout = layout.map((p, k) => (k === i ? { ...p, on: !p.on } : p));
	}
</script>

<ul class="list">
	{#each layout as p, i (p.key)}
		<li class="row">
			<label class="check grow"><input type="checkbox" checked={p.on} onchange={() => toggle(i)} /> {i + 1}. {LAYOUT_PARTS[p.key]}</label>
			<button type="button" class="small icon" onclick={() => move(i, -1)} disabled={i === 0} aria-label="Nahoru"><Icon name="up" size={18} /></button>
			<button type="button" class="small icon" onclick={() => move(i, 1)} disabled={i === layout.length - 1} aria-label="Dolů"><Icon name="down" size={18} /></button>
		</li>
	{/each}
</ul>

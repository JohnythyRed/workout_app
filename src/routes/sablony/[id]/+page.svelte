<script>
	import WorkoutForm from '$lib/components/WorkoutForm.svelte';
	import Icon from '$lib/components/Icon.svelte';
	let { data } = $props();
</script>

<div class="page-head">
	<a class="btn icon small" href="/sablony" aria-label="Zpět"><Icon name="left" size={20} /></a>
	<h1 class="on-bg">{data.template ? 'Upravit šablonu' : 'Nová šablona'}</h1>
</div>
{#key data.template?.id}<WorkoutForm mode="template" template={data.template} {data} />{/key}

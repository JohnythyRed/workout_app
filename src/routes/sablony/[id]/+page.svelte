<script>
	import WorkoutForm from '$lib/components/WorkoutForm.svelte';
	let { data } = $props();
</script>

<div class="page-head"><a class="btn small" href="/sablony">←</a><h1 class="on-bg">{data.template ? 'Upravit šablonu' : 'Nová šablona'}</h1></div>
{#key data.template?.id}<WorkoutForm mode="template" template={data.template} {data} />{/key}

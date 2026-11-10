<script>
	import WorkoutForm from '$lib/components/WorkoutForm.svelte';
	let { data } = $props();
</script>

<div class="page-head"><a class="btn small" href="/den/{data.date}">←</a><h1 class="on-bg">Naplánovat trénink</h1></div>
{#key data.date}<WorkoutForm date={data.date} {data} initialTemplate={data.templateId} />{/key}

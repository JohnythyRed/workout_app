<script>
	import WorkoutForm from '$lib/components/WorkoutForm.svelte';
	import Icon from '$lib/components/Icon.svelte';
	let { data } = $props();
</script>

<div class="page-head">
	<a class="btn icon small" href="/den/{data.date}" aria-label="Zpět"><Icon name="left" size={20} /></a>
	<h1 class="on-bg">Nový trénink</h1>
</div>
{#key data.date}<WorkoutForm date={data.date} {data} initialTemplate={data.templateId} initialWeekly={data.weekly} />{/key}

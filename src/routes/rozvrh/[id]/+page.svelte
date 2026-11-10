<script>
	import WorkoutForm from '$lib/components/WorkoutForm.svelte';
	import Icon from '$lib/components/Icon.svelte';
	let { data } = $props();
</script>

<div class="page-head">
	<a class="btn icon small" href="/rozvrh" aria-label="Zpět"><Icon name="left" size={20} /></a>
	<div class="grow on-bg">
		<div class="eyebrow on-bg">Týdenní rozvrh</div>
		<h1>{data.plan ? 'Upravit trénink' : 'Nový pravidelný trénink'}</h1>
	</div>
</div>
{#if data.plan}<p class="small on-bg" style="margin-top:-8px">Změny se projeví ve všech budoucích trénincích z rozvrhu, ve kterých ještě nic nemáte zapsané.</p>{/if}
{#key `${data.plan?.id}|${data.date}`}<WorkoutForm mode="plan" plan={data.plan} date={data.date} {data} />{/key}

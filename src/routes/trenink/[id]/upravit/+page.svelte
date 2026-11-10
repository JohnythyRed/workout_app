<script>
	import WorkoutForm from '$lib/components/WorkoutForm.svelte';
	import Icon from '$lib/components/Icon.svelte';
	let { data } = $props();
</script>

<div class="page-head">
	<a class="btn icon small" href="/trenink/{data.workout.id}" aria-label="Zpět"><Icon name="left" size={20} /></a>
	<h1 class="on-bg">Upravit trénink</h1>
</div>
{#key data.workout.id}<WorkoutForm workout={data.workout} date={data.workout.date} {data} />{/key}

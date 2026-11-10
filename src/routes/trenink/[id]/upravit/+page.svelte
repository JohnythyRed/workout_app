<script>
	import WorkoutForm from '$lib/components/WorkoutForm.svelte';
	let { data } = $props();
</script>

<div class="page-head"><a class="btn small" href="/trenink/{data.workout.id}">←</a><h1 class="on-bg">Upravit trénink</h1></div>
{#key data.workout.id}<WorkoutForm workout={data.workout} date={data.workout.date} {data} />{/key}

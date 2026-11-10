<script>
	import ExerciseForm from '$lib/components/ExerciseForm.svelte';
	let { data } = $props();
</script>

<div class="page-head"><a class="btn small" href="/cviky/{data.exercise.id}">←</a><h1 class="on-bg">Upravit: {data.exercise.name}</h1></div>
{#key data.exercise.id}
	<ExerciseForm exercise={data.exercise} taxonomy={data.taxonomy} equipment={data.equipment} users={data.users} settings={data.user.settings} />
{/key}

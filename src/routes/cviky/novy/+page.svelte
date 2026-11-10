<script>
	import ExerciseForm from '$lib/components/ExerciseForm.svelte';
	let { data } = $props();
</script>

<div class="page-head"><a class="btn small" href="/cviky">←</a><h1 class="on-bg">Nový cvik</h1></div>
<ExerciseForm taxonomy={data.taxonomy} equipment={data.equipment} users={data.users} settings={data.user.settings} />

<script>
	let { form } = $props();
</script>

<div class="wrap">
	<h1 class="on-bg">Vítejte! 👋</h1>
	<form method="POST" class="card">
		<p>Vytvořte si dva profily. Hesla si pak můžete změnit v profilu. Na tomto zařízení se přihlásí první osoba.</p>
		{#each [1, 2] as i}
			<h3>Osoba {i}</h3>
			<div class="row">
				<div class="grow field"><label for="n{i}">Jméno</label><input id="n{i}" name="name{i}" required={i === 1} /></div>
				<div class="field"><label for="c{i}">Barva</label><input id="c{i}" type="color" name="color{i}" value={i === 1 ? '#2563eb' : '#db2777'} /></div>
			</div>
			<div class="field"><label for="p{i}">Heslo</label><input id="p{i}" name="pw{i}" type="password" autocomplete="new-password" /></div>
		{/each}
		{#if form?.error}<p class="error">{form.error}</p>{/if}
		<button class="primary" style="width:100%">Začít</button>
	</form>
</div>

<style>
	.wrap { max-width: 460px; margin: 6vh auto 0; }
</style>

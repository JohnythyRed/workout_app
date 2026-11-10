<script>
	let { data, form } = $props();
	let username = $state(form?.username ?? data.users[0]?.username ?? '');
</script>

<div class="wrap">
	<h1 class="on-bg">💪 Cvičení</h1>
	<form method="POST" class="card">
		<h2>Kdo cvičí?</h2>
		<div class="chips" style="margin-bottom:12px">
			{#each data.users as u}
				<button type="button" class="chip" class:on={username === u.username} onclick={() => (username = u.username)}>{u.name}</button>
			{/each}
		</div>
		<input type="hidden" name="username" value={username} />
		<div class="field">
			<label for="pw">Heslo</label>
			<input id="pw" name="password" type="password" autocomplete="current-password" required />
		</div>
		{#if data.tailscaleLogin}
			<p class="small muted">Tvůj Tailscale účet <b>{data.tailscaleLogin}</b> zatím není přiřazený k profilu. Přihlas se heslem a v Profilu ho přiřaď, příště tě appka pustí sama.</p>
		{/if}
		{#if form?.error}<p class="error">{form.error}</p>{/if}
		<button class="primary" style="width:100%">Přihlásit</button>
		<p class="muted small">Přihlášení si telefon zapamatuje na rok.</p>
	</form>
</div>

<style>
	.wrap { max-width: 420px; margin: 10vh auto 0; }
</style>

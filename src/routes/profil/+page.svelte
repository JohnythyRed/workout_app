<script>
	import { api } from '$lib/api.js';
	import { toast, startTimer } from '$lib/ui.svelte.js';
	import { GRADIENT_DIRS } from '$lib/settings.js';
	import { buildTheme, contrast } from '$lib/theme.js';
	import LayoutEditor from '$lib/components/LayoutEditor.svelte';
	import Icon from '$lib/components/Icon.svelte';
	import { DEMO } from '$lib/demo-flag.js';
	import { goto } from '$app/navigation';

	let { data } = $props();
	let s = $state(structuredClone(data.user.settings));
	let name = $state(data.user.name);
	let email = $state(data.user.email ?? '');
	async function saveEmail(v = email) {
		email = v;
		await api('PUT', '/api/profile', { email: v || null });
		toast(v ? 'Tailscale účet přiřazen ✓' : 'Přiřazení zrušeno');
	}

	// Automatické ukládání nastavení
	let t;
	let first = true;
	$effect(() => {
		const snapshot = JSON.stringify(s);
		if (first) {
			first = false;
			return;
		}
		clearTimeout(t);
		t = setTimeout(() => api('PUT', '/api/profile', { settings: JSON.parse(snapshot) }), 350);
	});

	const theme = $derived(buildTheme(s));
	const presets = ['#2563eb', '#7c3aed', '#db2777', '#dc2626', '#ea580c', '#ca8a04', '#16a34a', '#0d9488', '#0f172a', '#f1f5f9'];

	let goal = $state(data.goal);
	async function saveGoal() {
		await api('PUT', '/api/goal', { goal });
		toast('Společný cíl uložen ✓');
	}
	async function saveName() {
		await api('PUT', '/api/profile', { name });
		toast('Jméno uloženo ✓');
	}

	let pw = $state({ old: '', new1: '', new2: '' });
	async function changePw() {
		if (pw.new1 !== pw.new2) return toast('Nová hesla se neshodují');
		await api('PUT', '/api/profile', { oldPassword: pw.old, newPassword: pw.new1 }, { reload: false });
		pw = { old: '', new1: '', new2: '' };
		toast('Heslo změněno ✓');
	}

	let newUser = $state({ name: '', password: '', color: '#db2777' });
	async function addUser() {
		await api('POST', '/api/profile', newUser);
		newUser = { name: '', password: '', color: '#db2777' };
		toast('Profil přidán ✓');
	}

	// Notifikace
	let pushOn = $state(data.pushOn);
	const pushSupported = typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window;
	const b64 = (str) => {
		const pad = '='.repeat((4 - (str.length % 4)) % 4);
		const raw = atob((str + pad).replace(/-/g, '+').replace(/_/g, '/'));
		return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)));
	};
	async function enablePush() {
		try {
			const perm = await Notification.requestPermission();
			if (perm !== 'granted') return toast('Upozornění nejsou povolena v prohlížeči');
			const reg = await navigator.serviceWorker.ready;
			const { key } = await (await fetch('/api/push')).json();
			const sub = (await reg.pushManager.getSubscription()) || (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(key) }));
			await api('POST', '/api/push', sub.toJSON(), { reload: false });
			pushOn = true;
			toast('Upozornění zapnuta ✓');
		} catch (e) {
			toast('Nepodařilo se zapnout upozornění (je appka na HTTPS?)');
		}
	}
	async function disablePush() {
		const reg = await navigator.serviceWorker.ready;
		const sub = await reg.pushManager.getSubscription();
		if (sub) {
			await api('DELETE', '/api/push', { endpoint: sub.endpoint }, { reload: false });
			await sub.unsubscribe();
		}
		pushOn = false;
	}
	async function testPush() {
		const r = await api('POST', '/api/push/test', {}, { reload: false });
		toast(r.sent ? 'Odesláno – mělo by dorazit ✓' : 'Žádné zařízení není přihlášené k upozorněním');
	}
	async function backupNow() {
		await api('POST', '/api/backup', {});
		toast('Záloha vytvořena ✓');
	}
	async function logout() {
		await api('POST', '/api/logout', {}, { reload: false });
		goto('/login', { invalidateAll: true });
	}
	const fmtSize = (b) => (b > 1e6 ? `${(b / 1e6).toFixed(1)} MB` : `${Math.round(b / 1e3)} kB`);
</script>

<div class="page-head"><h1 class="on-bg">Profil</h1></div>

<div class="grid2">
	<div>
		<div class="card">
			<h2>Jméno</h2>
			<div class="row"><input class="grow" bind:value={name} aria-label="Jméno" /><button onclick={saveName}>Uložit</button></div>
			{#if !DEMO}
				<div class="hr"></div>
				<h3>Automatické přihlášení (Tailscale)</h3>
				<p class="small muted" style="margin-top:0">E-mail účtu, kterým je tvůj telefon přihlášený v Tailscale. Appka tě pak pozná a přihlásí sama.</p>
				{#if data.tailscaleLogin && data.tailscaleLogin.toLowerCase() !== (data.user.email || '').toLowerCase()}
					<button class="soft block" style="margin-bottom:8px" onclick={() => saveEmail(data.tailscaleLogin)}>Použít {data.tailscaleLogin}</button>
				{/if}
				<div class="row">
					<input class="grow" type="email" placeholder="např. jmeno@gmail.com" bind:value={email} aria-label="E-mail Tailscale účtu" />
					<button onclick={() => saveEmail()}>Uložit</button>
				</div>
			{/if}
		</div>

		<div class="card">
			<h2>Vzhled</h2>
			<label for="c1">Hlavní barva</label>
			<div class="row" style="margin-bottom:8px">
				<input id="c1" type="color" bind:value={s.color1} />
				<div class="chips">
					{#each presets as p}<button class="swatch" style="background:{p}" onclick={() => (s.color1 = p)} aria-label="Barva {p}"></button>{/each}
				</div>
			</div>
			<label class="check"><input type="checkbox" bind:checked={s.gradient} /> Barevný přechod</label>
			{#if s.gradient}
				<div class="row">
					<div class="field"><label for="c2">Druhá barva</label><input id="c2" type="color" bind:value={s.color2} /></div>
					<div class="field grow">
						<label for="gd">Směr přechodu</label>
						<select id="gd" bind:value={s.gradientDir}>
							{#each Object.entries(GRADIENT_DIRS) as [v, l]}<option value={v}>{l}</option>{/each}
						</select>
					</div>
				</div>
			{/if}
			<div class="field">
				<label for="sf">Karty</label>
				<select id="sf" bind:value={s.surface}>
					<option value={undefined}>Automaticky podle barvy</option>
					<option value="light">Světlé</option>
					<option value="dark">Tmavé</option>
				</select>
			</div>
			<div class="preview" style="background:{theme['--bg']}">
				<div class="pv-title" style="color:{theme['--on-bg']};text-shadow:0 1px 3px {theme['--on-bg-shadow']}">Nadpis na pozadí</div>
				<div class="pv-card" style="background:{theme['--surface']};color:{theme['--text']};border-color:{theme['--border']}">
					Text na kartě <span style="color:{theme['--muted']}">· vedlejší text</span>
					<div class="row" style="margin-top:8px">
						<span class="pv-btn" style="background:{theme['--accent']};color:{theme['--accent-text']}">Tlačítko</span>
						<span class="pv-btn" style="background:{theme['--accent-soft']};color:{theme['--accent-soft-text']}">Jemné</span>
					</div>
				</div>
			</div>
			<p class="small muted">Barvy textu a tlačítek se dopočítají automaticky tak, aby byl text vždy čitelný (kontrast {contrast(theme['--text'], theme['--surface']).toFixed(1)}:1).</p>
		</div>

		<div class="card">
			<h2>Zobrazení cviků</h2>
			<div class="seg" style="margin-bottom:8px">
				<button class:on={s.layoutMode === 'global'} onclick={() => (s.layoutMode = 'global')}>Stejně pro všechny</button>
				<button class:on={s.layoutMode === 'exercise'} onclick={() => (s.layoutMode = 'exercise')}>Podle cviku</button>
			</div>
			<p class="small muted">
				{s.layoutMode === 'global' ? 'Všechny cviky se zobrazí takto:' : 'Cviky s vlastním nastavením ho použijí, ostatní toto výchozí:'}
			</p>
			<LayoutEditor bind:layout={s.layout} />
		</div>
	</div>

	<div>
		{#if data.users.length > 1}
			<div class="card" id="cil">
				<h2>Společný cíl</h2>
				<p class="small muted" style="margin-top:0">Kolik tréninků spolu chcete každý měsíc odcvičit. Platí pro oba.</p>
				<div class="row">
					<input class="grow" type="number" inputmode="numeric" min="1" max="60" bind:value={goal} aria-label="Tréninků spolu za měsíc" />
					<button onclick={saveGoal}>Uložit</button>
				</div>
			</div>
		{/if}

		<div class="card">
			<h2>Trénink</h2>
			<div class="seg" style="margin-bottom:8px">
				<button class:on={s.restMode === 'global'} onclick={() => (s.restMode = 'global')}>Pauza stejná</button>
				<button class:on={s.restMode === 'exercise'} onclick={() => (s.restMode = 'exercise')}>Podle cviku</button>
			</div>
			<div class="field">
				<label for="rs">{s.restMode === 'global' ? 'Pauza mezi sériemi (s)' : 'Výchozí pauza, když ji cvik nemá nastavenou (s)'}</label>
				<div class="row">
					<input id="rs" class="grow" type="number" inputmode="numeric" min="5" step="5" bind:value={s.restSeconds} />
					<button onclick={() => startTimer(5, 'test', { sound: s.sound, vibrate: s.vibrate })}>Vyzkoušet</button>
				</div>
			</div>
			<label class="check"><input type="checkbox" bind:checked={s.sound} /> Zvuk na konci pauzy</label>
			<label class="check"><input type="checkbox" bind:checked={s.vibrate} /> Vibrace na konci pauzy</label>
			<label class="check"><input type="checkbox" bind:checked={s.supersets} /> Povolit supersérie</label>
			<label class="check"><input type="checkbox" bind:checked={s.warmup} /> Zobrazovat rozcvičkové série</label>
		</div>

		<div class="card">
			<h2>Upozornění</h2>
			{#if DEMO}
				<p class="small muted">V ukázce upozornění nechodí, ve skutečné appce ano.</p>
			{:else if !pushSupported}
				<p class="small muted">Tento prohlížeč upozornění nepodporuje, nebo appka neběží přes HTTPS.</p>
			{:else if pushOn}
				<p class="small">✅ Upozornění jsou na tomto zařízení zapnutá.</p>
				<div class="row"><button onclick={testPush}><Icon name="bell" size={18} /> Poslat test</button><button onclick={disablePush}>Vypnout</button></div>
			{:else}
				<button class="primary" onclick={enablePush}><Icon name="bell" size={18} /> Zapnout upozornění</button>
			{/if}
			<div class="field" style="margin-top:10px">
				<label for="nm">Kolik minut před tréninkem</label>
				<input id="nm" type="number" inputmode="numeric" min="0" bind:value={s.notifyMinutes} />
			</div>
		</div>

		{#if !DEMO}
		<div class="card">
			<h2>Změna hesla</h2>
			<div class="field"><input type="password" placeholder="Současné heslo" autocomplete="current-password" bind:value={pw.old} /></div>
			<div class="field"><input type="password" placeholder="Nové heslo" autocomplete="new-password" bind:value={pw.new1} /></div>
			<div class="field"><input type="password" placeholder="Nové heslo znovu" autocomplete="new-password" bind:value={pw.new2} /></div>
			<button onclick={changePw} disabled={!pw.old || !pw.new1}>Změnit heslo</button>
		</div>
		{/if}

		{#if !DEMO}
		<div class="card">
			<h2>Zálohy</h2>
			<p class="small muted">Databáze se zálohuje automaticky každý týden na server (složka <code>data/backups</code>).</p>
			<div class="row">
				<button onclick={backupNow}>Zálohovat teď</button>
				<a class="btn" href="/api/backup" download>Stáhnout zálohu</a>
			</div>
			{#if data.backups.length}
				<ul class="list small" style="margin-top:8px">
					{#each data.backups as b}<li class="row between"><span>{new Date(b.mtime).toLocaleString('cs-CZ')}</span><span class="muted">{fmtSize(b.size)}</span></li>{/each}
				</ul>
			{/if}
		</div>
		{/if}

		{#if data.users.length < 4}
			<details class="card">
				<summary>Přidat další profil</summary>
				<div class="field"><input placeholder="Jméno" bind:value={newUser.name} /></div>
				<div class="row">
					<input class="grow" type="password" placeholder="Heslo" bind:value={newUser.password} />
					<input type="color" bind:value={newUser.color} />
				</div>
				<button style="margin-top:8px" onclick={addUser} disabled={!newUser.name || !newUser.password}>Přidat</button>
			</details>
		{/if}

		<button style="width:100%" onclick={logout}>{DEMO ? 'Přepnout uživatele' : 'Odhlásit se'}</button>
	</div>
</div>

<style>
	.swatch { width: 32px; height: 32px; min-height: 0; padding: 0; border-radius: 50%; border: 2px solid var(--border); }
	.preview { border-radius: 14px; padding: 14px; margin: 8px 0; }
	.pv-title { font-weight: 800; font-size: 1.1rem; margin-bottom: 8px; }
	.pv-card { border: 1px solid; border-radius: 12px; padding: 10px; }
	.pv-btn { padding: 6px 12px; border-radius: 10px; font-weight: 700; font-size: .9rem; }
</style>

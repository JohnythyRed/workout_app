<script>
	import { api } from '$lib/api.js';
	import { toast, askConfirm } from '$lib/ui.svelte.js';
	import { today, fmtShort } from '$lib/dates.js';
	import LineChart from '$lib/components/LineChart.svelte';
	import Icon from '$lib/components/Icon.svelte';

	let { data } = $props();
	const keys = Object.keys(data.labels);
	const last = data.metrics.at(-1) || {};
	let form = $state({ date: today(), ...Object.fromEntries(keys.map((k) => [k, ''])) });
	let shown = $state('weight');

	async function save() {
		await api('POST', '/api/metrics', form);
		toast('Uloženo ✓');
	}
	async function del(m) {
		if (await askConfirm(`Smazat záznam z ${fmtShort(m.date)}?`, { ok: 'Smazat', danger: true })) await api('DELETE', `/api/metrics?id=${m.id}`);
	}
	const first = $derived(data.metrics.find((m) => m[shown] != null));
	const latest = $derived([...data.metrics].reverse().find((m) => m[shown] != null));
	const diff = $derived(first && latest ? Math.round((latest[shown] - first[shown]) * 10) / 10 : null);
</script>

<div class="page-head">
	<a class="btn small" href="/statistiky"><Icon name="left" size={18} /></a>
	<h1 class="on-bg">Váha a míry</h1>
</div>

<div class="grid2">
	<div class="card">
		<h2>Nový záznam</h2>
		<div class="field"><label for="dt">Datum</label><input id="dt" type="date" bind:value={form.date} /></div>
		<div class="mgrid">
			{#each keys as k}
				<div class="field">
					<label for={k}>{data.labels[k]}</label>
					<input id={k} type="number" inputmode="decimal" step="0.1" placeholder={last[k] ?? ''} bind:value={form[k]} />
				</div>
			{/each}
		</div>
		<button class="primary" onclick={save}>Uložit</button>
	</div>
	<div class="card">
		<div class="chips" style="margin-bottom:8px">
			{#each keys as k}<button class="chip" class:on={shown === k} onclick={() => (shown = k)}>{data.labels[k].split(' ')[0]}</button>{/each}
		</div>
		<LineChart series={[{ name: data.labels[shown], color: 'var(--accent)', points: data.metrics.map((m) => ({ x: m.date, y: m[shown] })) }]} />
		{#if diff != null}<p class="small">Změna od začátku: <b>{diff > 0 ? '+' : ''}{diff}</b></p>{/if}
		{#if data.metrics.length}
			<details>
				<summary>Všechny záznamy</summary>
				<table>
					<thead><tr><th>Datum</th>{#each keys as k}<th>{data.labels[k].split(' ')[0]}</th>{/each}<th></th></tr></thead>
					<tbody>
						{#each [...data.metrics].reverse() as m}
							<tr>
								<td>{fmtShort(m.date)}</td>
								{#each keys as k}<td>{m[k] ?? ''}</td>{/each}
								<td><button class="small icon ghost danger" onclick={() => del(m)} aria-label="Smazat"><Icon name="trash" size={14} /></button></td>
							</tr>
						{/each}
					</tbody>
				</table>
			</details>
		{/if}
	</div>
</div>

<style>
	.mgrid { display: grid; grid-template-columns: 1fr 1fr; gap: 0 10px; }
	table { font-size: .8rem; }
</style>

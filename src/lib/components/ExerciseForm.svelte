<script>
	import { goto } from '$app/navigation';
	import { api, upload } from '$lib/api.js';
	import { DEFAULT_LAYOUT } from '$lib/settings.js';
	import { toast } from '$lib/ui.svelte.js';
	import { fileUrl } from '$lib/files.js';
	import LayoutEditor from './LayoutEditor.svelte';
	import ExerciseMedia from './ExerciseMedia.svelte';

	let { exercise = null, taxonomy, equipment, users, settings } = $props();

	let e = $state({
		name: exercise?.name ?? '',
		description: exercise?.description ?? '',
		kind: exercise?.kind ?? 'weight',
		unilateral: !!exercise?.unilateral,
		owner_id: exercise?.owner_id ?? null,
		video_url: exercise?.video_url ?? '',
		video_file: exercise?.video_file ?? null,
		images: exercise?.images ?? [],
		rest_seconds: exercise?.rest_seconds ?? '',
		display_layout: exercise?.display_layout ?? null,
		group_ids: exercise?.group_ids ?? [],
		equipment_ids: exercise?.equipment_ids ?? []
	});
	let customLayout = $state(!!exercise?.display_layout);
	let layout = $state(exercise?.display_layout ?? settings.layout ?? DEFAULT_LAYOUT);
	let uploading = $state(null);
	let saving = $state(false);
	let eqFilter = $state('');

	const toggleIn = (arr, id) => (arr.includes(id) ? arr.filter((x) => x !== id) : [...arr, id]);

	async function onVideo(ev) {
		const file = ev.target.files?.[0];
		if (!file) return;
		try {
			uploading = 0;
			const r = await upload(file, (p) => (uploading = p));
			e.video_file = r.file;
		} catch (err) {
			toast('Nahrání videa selhalo');
		} finally {
			uploading = null;
			ev.target.value = '';
		}
	}
	async function onImages(ev) {
		const files = [...(ev.target.files || [])];
		for (const [i, file] of files.entries()) {
			try {
				uploading = i / files.length;
				const r = await upload(file);
				e.images = [...e.images, r.file];
			} catch {
				toast('Nahrání obrázku selhalo');
			}
		}
		uploading = null;
		ev.target.value = '';
	}

	async function save() {
		if (!e.name.trim()) return toast('Vyplň název');
		saving = true;
		const body = { ...e, display_layout: customLayout ? layout : null };
		try {
			if (exercise) {
				await api('PUT', `/api/exercises/${exercise.id}`, body, { reload: false });
				goto(`/cviky/${exercise.id}`, { invalidateAll: true });
			} else {
				const r = await api('POST', '/api/exercises', body, { reload: false });
				goto(`/cviky/${r.id}`);
			}
		} finally {
			saving = false;
		}
	}
	const preview = $derived({ ...e, display_layout: customLayout ? layout : null });
</script>

<div class="grid2">
	<div>
		<div class="card">
			<div class="field"><label for="n">Název</label><input id="n" bind:value={e.name} /></div>
			<div class="field">
				<label for="k">Typ cviku</label>
				<select id="k" bind:value={e.kind}>
					<option value="weight">S váhou (kg × opakování)</option>
					<option value="bodyweight">S vlastní vahou (opakování, volitelně přidaná váha)</option>
					<option value="time">Na čas (sekundy)</option>
				</select>
			</div>
			{#if e.kind === 'weight'}
				<label class="check"><input type="checkbox" bind:checked={e.unilateral} /> Jednoruční – zapisuje se váha jedné činky</label>
			{/if}
			<div class="field">
				<label for="o">Pro koho</label>
				<select id="o" bind:value={e.owner_id}>
					<option value={null}>Pro oba</option>
					{#each users as u}<option value={u.id}>Jen {u.name}</option>{/each}
				</select>
			</div>
			<div class="field"><label for="d">Popis / technika</label><textarea id="d" rows="5" bind:value={e.description}></textarea></div>
		</div>

		<div class="card">
			<h2>Skupiny svalů</h2>
			<p class="small muted">První vybraná je hlavní (podle ní se cvik řadí v knihovně).</p>
			{#each taxonomy as a}
				<h3 class="muted small" style="margin:10px 0 6px">{a.name}</h3>
				<div class="chips">
					{#each a.groups as g}
						<button type="button" class="chip" class:on={e.group_ids.includes(g.id)} onclick={() => (e.group_ids = toggleIn(e.group_ids, g.id))}>
							{#if e.group_ids[0] === g.id}★{/if} {g.name}
						</button>
					{/each}
				</div>
			{/each}
		</div>

		<div class="card">
			<h2>Vybavení</h2>
			<input type="search" placeholder="Filtrovat…" bind:value={eqFilter} style="margin-bottom:8px" />
			<div class="chips">
				{#each equipment.filter((q) => q.name.toLowerCase().includes(eqFilter.toLowerCase())) as q}
					<button type="button" class="chip" class:on={e.equipment_ids.includes(q.id)} onclick={() => (e.equipment_ids = toggleIn(e.equipment_ids, q.id))}>{q.name}</button>
				{/each}
			</div>
			<p class="small muted">Nové vybavení přidáš v sekci „Skupiny a vybavení“.</p>
		</div>
	</div>

	<div>
		<div class="card">
			<h2>Video</h2>
			<div class="field"><label for="v">Odkaz (YouTube nebo jiný)</label><input id="v" type="url" placeholder="https://youtu.be/…" bind:value={e.video_url} /></div>
			<label for="vf">…nebo nahraj soubor (má přednost před odkazem)</label>
			<div class="row">
				<input id="vf" type="file" accept="video/*" onchange={onVideo} class="grow" />
				{#if e.video_file}<button type="button" class="small danger" onclick={() => (e.video_file = null)}>Odebrat soubor</button>{/if}
			</div>
			{#if uploading != null}<div class="progress" style="margin-top:8px"><div style="width:{uploading * 100}%"></div></div><p class="small">Nahrávám… {Math.round(uploading * 100)} %</p>{/if}
		</div>

		<div class="card">
			<h2>Obrázky</h2>
			<input type="file" accept="image/*" multiple onchange={onImages} />
			<div class="row" style="margin-top:8px">
				{#each e.images as img, i}
					<div class="thumb">
						<img src={fileUrl(img)} alt="" />
						<button type="button" class="small" onclick={() => (e.images = e.images.filter((_, k) => k !== i))} aria-label="Odebrat">✕</button>
					</div>
				{/each}
			</div>
		</div>

		<div class="card">
			<h2>Pauza a zobrazení</h2>
			<div class="field">
				<label for="r">Pauza mezi sériemi (s)</label>
				<input id="r" type="number" inputmode="numeric" placeholder="globální ({settings.restSeconds} s)" bind:value={e.rest_seconds} />
				<p class="small muted">Použije se, pokud máš v profilu zvolené „pauza podle cviku“.</p>
			</div>
			<label class="check"><input type="checkbox" bind:checked={customLayout} /> Vlastní zobrazení pro tento cvik</label>
			{#if customLayout}
				<LayoutEditor bind:layout />
				<p class="small muted">Platí, pokud máš v profilu zvolené „zobrazení podle cviku“.</p>
			{/if}
		</div>

		<div class="card">
			<h2>Náhled</h2>
			<ExerciseMedia exercise={preview} settings={{ ...settings, layoutMode: customLayout ? 'exercise' : settings.layoutMode }} />
		</div>
	</div>
</div>

<div class="savebar">
	<button class="primary" onclick={save} disabled={saving || uploading != null}>{exercise ? 'Uložit změny' : 'Vytvořit cvik'}</button>
</div>

<style>
	.thumb { position: relative; }
	.thumb img { height: 90px; border-radius: 10px; display: block; }
	.thumb button { position: absolute; top: 4px; right: 4px; min-height: 28px; padding: 0 8px; }
	.savebar { position: sticky; bottom: calc(80px + env(safe-area-inset-bottom)); display: flex; justify-content: flex-end; }
	.savebar button { box-shadow: 0 6px 18px rgba(0,0,0,.25); }
</style>

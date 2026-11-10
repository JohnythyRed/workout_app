<script>
	// Zobrazení videa / textu / obrázků v pořadí podle nastavení.
	import { resolveLayout } from '$lib/settings.js';
	import { fileUrl } from '$lib/files.js';
	import { DEMO } from '$lib/demo-flag.js';
	let { exercise, settings } = $props();
	const layout = $derived(resolveLayout(settings, exercise).filter((p) => p.on));

	function youtubeId(url) {
		if (!url) return null;
		const m = url.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([\w-]{11})/);
		return m ? m[1] : null;
	}
	const yt = $derived(youtubeId(exercise.video_url));
	const start = $derived.by(() => {
		const m = exercise.video_url?.match(/[?&]t=(\d+)/);
		return m ? `&start=${m[1]}` : '';
	});
	let lightbox = $state(null);
</script>

{#each layout as part (part.key)}
	{#if part.key === 'video' && (exercise.video_file || exercise.video_url)}
		<div class="media">
			{#if exercise.video_file}
				<!-- svelte-ignore a11y_media_has_caption -->
				<video src={fileUrl(exercise.video_file)} controls playsinline preload="metadata"></video>
			{:else if yt && !DEMO}
				<div class="yt">
					<iframe
						src="https://www.youtube-nocookie.com/embed/{yt}?rel=0&playsinline=1{start}"
						title={exercise.name}
						allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen"
						allowfullscreen
					></iframe>
				</div>
			{:else}
				<a class="btn soft" href={exercise.video_url} target="_blank" rel="noopener">▶ Otevřít video</a>
			{/if}
		</div>
	{:else if part.key === 'text' && exercise.description}
		<p class="desc">{exercise.description}</p>
	{:else if part.key === 'images' && exercise.images?.length}
		<div class="imgs">
			{#each exercise.images as img}
				<button class="ghost imgbtn" onclick={() => (lightbox = img)}><img src={fileUrl(img)} alt={exercise.name} loading="lazy" /></button>
			{/each}
		</div>
	{/if}
{/each}

{#if lightbox}
	<button class="lightbox" onclick={() => (lightbox = null)} aria-label="Zavřít"><img src={fileUrl(lightbox)} alt="" /></button>
{/if}

<style>
	.media { margin: 8px 0; }
	video { width: 100%; max-height: 60vh; border-radius: 12px; background: #000; }
	.yt { position: relative; padding-top: 56.25%; border-radius: 12px; overflow: hidden; background: #000; }
	.yt iframe { position: absolute; inset: 0; width: 100%; height: 100%; border: 0; }
	.desc { white-space: pre-line; margin: 8px 0; }
	.imgs { display: flex; gap: 8px; overflow-x: auto; margin: 8px 0; }
	.imgbtn { padding: 0; min-height: 0; border-radius: 10px; overflow: hidden; flex: 0 0 auto; }
	.imgs img { height: 140px; display: block; border-radius: 10px; }
	.lightbox { position: fixed; inset: 0; background: rgba(0,0,0,.9); z-index: 60; border: 0; border-radius: 0; padding: 12px; }
	.lightbox img { max-width: 100%; max-height: 100%; object-fit: contain; }
</style>

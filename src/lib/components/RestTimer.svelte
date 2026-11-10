<script>
	import { fly } from 'svelte/transition';
	import { ui, addTime, stopTimer } from '$lib/ui.svelte.js';
	const fmt = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
	const SIZE = 84;
	const R = 36;
	const C = 2 * Math.PI * R;
</script>

{#if ui.timer}
	{@const t = ui.timer}
	<div class="timer" class:finished={t.finished} role="timer" aria-live="polite" transition:fly={{ y: 80, duration: 350 }}>
		<div class="dial">
			<svg width={SIZE} height={SIZE} viewBox="0 0 {SIZE} {SIZE}" aria-hidden="true">
				<circle cx={SIZE / 2} cy={SIZE / 2} r={R} fill="none" stroke="var(--surface-2)" stroke-width="7" />
				<circle cx={SIZE / 2} cy={SIZE / 2} r={R} fill="none" stroke={t.finished ? 'var(--ok)' : 'var(--accent)'} stroke-width="7" stroke-linecap="round"
					stroke-dasharray={C} stroke-dashoffset={C * (1 - t.left / t.total)} transform="rotate(-90 {SIZE / 2} {SIZE / 2})" class="arc" />
			</svg>
			<span class="time num">{t.finished ? '✓' : fmt(t.left)}</span>
		</div>
		<div class="grow">
			<div class="eyebrow">{t.finished ? 'Pauza skončila' : 'Pauza'}</div>
			<div class="label">{t.finished ? 'Další série, jdeme na to! 💪' : t.label}</div>
			<div class="row" style="margin-top:6px">
				{#if !t.finished}
					<button class="small" onclick={() => addTime(-15)}>−15</button>
					<button class="small" onclick={() => addTime(15)}>+15</button>
				{/if}
				<button class="small primary" onclick={stopTimer}>{t.finished ? 'OK' : 'Přeskočit'}</button>
			</div>
		</div>
	</div>
{/if}

<style>
	.timer {
		position: fixed; z-index: 30;
		left: max(10px, env(safe-area-inset-left, 0px)); right: max(10px, env(safe-area-inset-right, 0px));
		bottom: calc(92px + env(safe-area-inset-bottom, 0px));
		max-width: 520px; margin: 0 auto;
		display: flex; gap: 14px; align-items: center;
		background: var(--glass); color: var(--text);
		-webkit-backdrop-filter: blur(22px) saturate(160%); backdrop-filter: blur(22px) saturate(160%);
		border: 1px solid var(--border); border-radius: 24px; padding: 12px 14px;
		box-shadow: 0 16px 40px rgba(0,0,0,.35), 0 0 0 1px var(--glow);
	}
	.timer.finished { animation: pulse 1.1s ease-in-out infinite; }
	@keyframes pulse { 50% { box-shadow: 0 16px 40px rgba(0,0,0,.35), 0 0 0 8px var(--accent-soft); } }
	.dial { position: relative; width: 84px; height: 84px; flex-shrink: 0; }
	.dial svg { display: block; }
	.arc { transition: stroke-dashoffset .3s linear; }
	.time { position: absolute; inset: 0; display: grid; place-items: center; font-size: 1.6rem; }
	.label { font-weight: 700; line-height: 1.2; overflow: hidden; text-overflow: ellipsis; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }
</style>

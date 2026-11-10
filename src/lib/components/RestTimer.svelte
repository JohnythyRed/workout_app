<script>
	import { ui, addTime, stopTimer } from '$lib/ui.svelte.js';
	const fmt = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
</script>

{#if ui.timer}
	{@const t = ui.timer}
	<div class="timer" class:finished={t.finished} role="timer" aria-live="polite">
		<div class="bar"><div style="width:{(1 - t.left / t.total) * 100}%"></div></div>
		<div class="row">
			<div class="grow">
				<div class="small">{t.finished ? 'Pauza skončila – jdeme na to! 💪' : `Pauza${t.label ? ' · ' + t.label : ''}`}</div>
				<div class="time">{fmt(t.left)}</div>
			</div>
			<button class="small" onclick={() => addTime(-15)}>−15 s</button>
			<button class="small" onclick={() => addTime(15)}>+15 s</button>
			<button class="small primary" onclick={stopTimer}>{t.finished ? 'OK' : 'Přeskočit'}</button>
		</div>
	</div>
{/if}

<style>
	.timer {
		position: fixed; left: 8px; right: 8px; z-index: 30;
		bottom: calc(76px + env(safe-area-inset-bottom));
		max-width: 600px; margin: 0 auto;
		background: var(--surface); color: var(--text);
		border: 2px solid var(--accent); border-radius: 16px; padding: 10px 12px;
		box-shadow: 0 8px 28px rgba(0,0,0,.3);
	}
	.timer.finished { animation: pulse 1s infinite; }
	@keyframes pulse { 50% { box-shadow: 0 0 0 6px var(--accent-soft); } }
	.time { font-size: 2rem; font-weight: 800; font-variant-numeric: tabular-nums; line-height: 1.1; }
	.bar { height: 4px; background: var(--surface-2); border-radius: 4px; overflow: hidden; margin-bottom: 8px; }
	.bar div { height: 100%; background: var(--accent); }
</style>

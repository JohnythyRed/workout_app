<script>
	import { dialog, closeDialog } from '$lib/ui.svelte.js';
	let value = $state('');
	let input = $state();
	$effect(() => {
		if (dialog.current?.kind === 'text') {
			value = dialog.current.value ?? '';
			queueMicrotask(() => input?.focus());
		}
	});
	function submit(e) {
		e.preventDefault();
		const d = dialog.current;
		if (!d) return;
		closeDialog(d.kind === 'text' ? (value.trim() ? value : null) : true);
	}
	const cancel = () => closeDialog(dialog.current?.kind === 'text' ? null : false);
</script>

<svelte:window onkeydown={(e) => e.key === 'Escape' && dialog.current && cancel()} />

{#if dialog.current}
	{@const d = dialog.current}
	<div class="overlay" role="presentation" onclick={(e) => e.target === e.currentTarget && cancel()}>
		<div role="dialog" aria-modal="true" aria-label={d.message} class="wrapd">
		<form class="card box" onsubmit={submit}>
			<p class="msg">{d.message}</p>
			{#if d.kind === 'text'}
				<input bind:this={input} type={d.type} bind:value />
			{/if}
			<div class="row actions">
				<button type="button" onclick={cancel}>Zrušit</button>
				<button type="submit" class={d.danger ? 'danger-fill' : 'primary'}>{d.ok}</button>
			</div>
		</form>
		</div>
	</div>
{/if}

<style>
	.overlay { position: fixed; inset: 0; background: rgba(0,0,0,.5); z-index: 70; display: flex; align-items: center; justify-content: center; padding: 16px; }
	.wrapd { width: 100%; max-width: 420px; }
	.box { width: 100%; max-width: 420px; margin: 0; display: flex; flex-direction: column; gap: 12px; }
	.msg { margin: 0; font-weight: 600; font-size: 1.05rem; }
	.actions { justify-content: flex-end; }
	.danger-fill { background: var(--danger); color: #fff; border-color: var(--danger); }
</style>

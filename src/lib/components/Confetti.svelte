<script>
	// Krátký výbuch konfet (canvas), spouští se přes celebrate() z ui.svelte.js
	import { party } from '$lib/ui.svelte.js';
	let canvas = $state();
	let last = 0;

	$effect(() => {
		const n = party.n;
		if (!n || n === last || !canvas) return;
		last = n;
		if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		burst();
	});

	function burst() {
		const ctx = canvas.getContext('2d');
		const dpr = devicePixelRatio || 1;
		canvas.width = innerWidth * dpr;
		canvas.height = innerHeight * dpr;
		ctx.scale(dpr, dpr);
		const css = getComputedStyle(document.documentElement);
		const colors = [css.getPropertyValue('--accent'), css.getPropertyValue('--accent-2'), '#facc15', '#22c55e', '#ffffff'].map((c) => c.trim());
		const parts = Array.from({ length: 140 }, () => ({
			x: innerWidth / 2 + (Math.random() - 0.5) * 80,
			y: innerHeight * 0.35,
			vx: (Math.random() - 0.5) * 16,
			vy: -Math.random() * 14 - 4,
			r: Math.random() * 6 + 4,
			rot: Math.random() * 6,
			vr: (Math.random() - 0.5) * 0.4,
			c: colors[Math.floor(Math.random() * colors.length)]
		}));
		const start = performance.now();
		const frame = (t) => {
			const age = t - start;
			ctx.clearRect(0, 0, innerWidth, innerHeight);
			for (const p of parts) {
				p.vy += 0.38;
				p.vx *= 0.99;
				p.x += p.vx;
				p.y += p.vy;
				p.rot += p.vr;
				ctx.save();
				ctx.globalAlpha = Math.max(0, 1 - age / 2600);
				ctx.translate(p.x, p.y);
				ctx.rotate(p.rot);
				ctx.fillStyle = p.c;
				ctx.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2);
				ctx.restore();
			}
			if (age < 2600) requestAnimationFrame(frame);
			else ctx.clearRect(0, 0, innerWidth, innerHeight);
		};
		requestAnimationFrame(frame);
	}
</script>

<canvas bind:this={canvas} aria-hidden="true"></canvas>

<style>
	canvas { position: fixed; inset: 0; width: 100vw; height: 100vh; pointer-events: none; z-index: 90; }
</style>

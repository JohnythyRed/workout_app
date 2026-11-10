// Globální stav UI: toast a časovač pauzy.

export const ui = $state({ toast: null, timer: null });

let toastT;
export function toast(msg, ms = 3000) {
	ui.toast = msg;
	clearTimeout(toastT);
	toastT = setTimeout(() => (ui.toast = null), ms);
}

let tick;
let audioCtx;

function beep(times = 3) {
	try {
		audioCtx ??= new (window.AudioContext || window.webkitAudioContext)();
		for (let i = 0; i < times; i++) {
			const o = audioCtx.createOscillator();
			const g = audioCtx.createGain();
			o.frequency.value = 880;
			o.connect(g);
			g.connect(audioCtx.destination);
			const t = audioCtx.currentTime + i * 0.35;
			g.gain.setValueAtTime(0.0001, t);
			g.gain.exponentialRampToValueAtTime(0.4, t + 0.02);
			g.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
			o.start(t);
			o.stop(t + 0.3);
		}
	} catch {}
}

/** Odemkne zvuk (musí proběhnout po interakci uživatele). */
export function unlockAudio() {
	try {
		audioCtx ??= new (window.AudioContext || window.webkitAudioContext)();
		if (audioCtx.state === 'suspended') audioCtx.resume();
	} catch {}
}

export function startTimer(seconds, label = '', { sound = true, vibrate = true } = {}) {
	unlockAudio();
	clearInterval(tick);
	const end = Date.now() + seconds * 1000;
	ui.timer = { end, total: seconds, left: seconds, label, sound, vibrate, finished: false };
	tick = setInterval(() => {
		if (!ui.timer) return clearInterval(tick);
		const left = Math.max(0, Math.round((ui.timer.end - Date.now()) / 1000));
		ui.timer.left = left;
		if (left <= 0 && !ui.timer.finished) {
			ui.timer.finished = true;
			clearInterval(tick);
			if (ui.timer.sound) beep();
			if (ui.timer.vibrate && navigator.vibrate) navigator.vibrate([400, 150, 400, 150, 400]);
			setTimeout(() => {
				if (ui.timer?.finished) ui.timer = null;
			}, 6000);
		}
	}, 250);
}

export function addTime(sec) {
	if (!ui.timer) return;
	ui.timer.end += sec * 1000;
	ui.timer.total += sec;
	ui.timer.left = Math.max(0, Math.round((ui.timer.end - Date.now()) / 1000));
}

export function stopTimer() {
	clearInterval(tick);
	ui.timer = null;
}

// Vlastní dialogy (místo confirm/prompt, které v nainstalované appce vypadají cize).
export const dialog = $state({ current: null });

/** Potvrzení. Vrací Promise<boolean>. */
export function askConfirm(message, { ok = 'Potvrdit', danger = false } = {}) {
	return new Promise((resolve) => {
		dialog.current = { kind: 'confirm', message, ok, danger, resolve };
	});
}

/** Zadání textu. Vrací Promise<string|null>. */
export function askText(message, value = '', { ok = 'Uložit', type = 'text' } = {}) {
	return new Promise((resolve) => {
		dialog.current = { kind: 'text', message, value, ok, type, resolve };
	});
}

export function closeDialog(result) {
	const d = dialog.current;
	dialog.current = null;
	d?.resolve(result);
}

// Oslava (konfety) a hmatová odezva
export const party = $state({ n: 0 });
export function celebrate() {
	party.n++;
	haptic([30, 40, 60]);
}
export function haptic(pattern = 12) {
	try {
		navigator.vibrate?.(pattern);
	} catch {}
}

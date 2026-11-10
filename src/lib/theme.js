// Odvození celé barevné palety z jedné (případně dvou) barev.
// Pravidlo: text musí mít vždy dostatečný kontrast (WCAG ≥ 4.5 pro text, ≥ 3 pro tlačítka).

export function hexToRgb(hex) {
	let h = (hex || '#000000').replace('#', '');
	if (h.length === 3) h = h.split('').map((c) => c + c).join('');
	const n = parseInt(h, 16);
	return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function rgbToHex([r, g, b]) {
	return '#' + [r, g, b].map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
}

export function luminance(hex) {
	const [r, g, b] = hexToRgb(hex).map((v) => {
		v /= 255;
		return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
	});
	return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a, b) {
	const la = luminance(a);
	const lb = luminance(b);
	return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

export function rgbToHsl([r, g, b]) {
	r /= 255;
	g /= 255;
	b /= 255;
	const max = Math.max(r, g, b);
	const min = Math.min(r, g, b);
	let h = 0;
	let s = 0;
	const l = (max + min) / 2;
	if (max !== min) {
		const d = max - min;
		s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
		if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
		else if (max === g) h = (b - r) / d + 2;
		else h = (r - g) / d + 4;
		h *= 60;
	}
	return [h, s * 100, l * 100];
}

export function hslToHex(h, s, l) {
	s /= 100;
	l /= 100;
	const k = (n) => (n + h / 30) % 12;
	const a = s * Math.min(l, 1 - l);
	const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
	return rgbToHex([f(0) * 255, f(8) * 255, f(4) * 255]);
}

/** Černá nebo bílá – podle toho, co má lepší (minimální) kontrast vůči všem barvám. */
export function bestText(...bgs) {
	const minC = (fg) => Math.min(...bgs.map((bg) => contrast(fg, bg)));
	return minC('#ffffff') >= minC('#111111') ? '#ffffff' : '#111111';
}

/** Posouvá světlost barvy, dokud nemá požadovaný kontrast vůči pozadí. */
export function ensureContrast(color, bg, min) {
	if (contrast(color, bg) >= min) return color;
	const [h, s, l] = rgbToHsl(hexToRgb(color));
	const darker = luminance(bg) > 0.4;
	for (let i = 1; i <= 100; i++) {
		const nl = darker ? l - i : l + i;
		if (nl < 0 || nl > 100) break;
		const c = hslToHex(h, s, nl);
		if (contrast(c, bg) >= min) return c;
	}
	return darker ? '#000000' : '#ffffff';
}

function mix(a, b, t) {
	const ra = hexToRgb(a);
	const rb = hexToRgb(b);
	return rgbToHex(ra.map((v, i) => v + (rb[i] - v) * t));
}

/**
 * Vrátí sadu CSS proměnných pro daný profil.
 * settings: { color1, color2, gradient, gradientDir, surface? }
 */
export function buildTheme(settings) {
	const c1 = settings.color1 || '#2563eb';
	const c2 = settings.gradient ? settings.color2 || c1 : c1;
	const [h] = rgbToHsl(hexToRgb(c1));

	const bgLum = (luminance(c1) + luminance(c2)) / 2;
	const dark = settings.surface === 'dark' ? true : settings.surface === 'light' ? false : bgLum < 0.35;

	const surface = dark ? hslToHex(h, 24, 11) : hslToHex(h, 40, 98);
	const surface2 = dark ? hslToHex(h, 20, 17) : hslToHex(h, 32, 93);
	const text = dark ? hslToHex(h, 15, 96) : hslToHex(h, 28, 11);
	const muted = ensureContrast(dark ? hslToHex(h, 12, 70) : hslToHex(h, 12, 38), surface, 4.6);
	const accent = ensureContrast(c1, surface, 3.2);
	// Druhá barva pro přechody na tlačítkách: z gradientu, jinak posunutý odstín
	const [ah, as, al] = rgbToHsl(hexToRgb(accent));
	const accent2 = ensureContrast(settings.gradient ? settings.color2 || accent : hslToHex((ah + 28) % 360, Math.min(100, as + 5), al), surface, 3.2);
	const accentText = bestText(accent, accent2);
	// Text na tlačítku musí být čitelný na obou koncích přechodu
	const accentFixed = ensureContrast(accent, accentText, 4.5);
	const accent2Fixed = ensureContrast(accent2, accentText, 4.5);
	const accentSoft = mix(accent, surface, dark ? 0.78 : 0.86);
	const accentSoftText = ensureContrast(accent, accentSoft, 4.6);
	const border = mix(text, surface, dark ? 0.86 : 0.84);
	const onBg = bestText(c1, c2);
	const [r, g, b] = hexToRgb(accent);
	const background = settings.gradient
		? `linear-gradient(${settings.gradientDir || 'to bottom'}, ${c1}, ${c2})`
		: `linear-gradient(160deg, ${c1}, ${mix(c1, dark ? '#000000' : '#ffffff', 0.35)})`;
	const [sr, sg, sb] = hexToRgb(surface);
	const [s2r, s2g, s2b] = hexToRgb(surface2);

	return {
		'--bg': background,
		'--bg-solid': c1,
		'--on-bg': onBg,
		'--on-bg-shadow': onBg === '#ffffff' ? 'rgba(0,0,0,.45)' : 'rgba(255,255,255,.55)',
		'--surface': surface,
		'--surface-2': surface2,
		'--text': text,
		'--muted': muted,
		'--accent': accent,
		'--accent-2': accent2,
		'--accent-grad': `linear-gradient(135deg, ${accentFixed}, ${accent2Fixed})`,
		'--accent-btn': accentFixed,
		'--glow': `rgba(${r},${g},${b},.38)`,
		'--glass': `rgba(${sr},${sg},${sb},${dark ? 0.8 : 0.84})`,
		'--glass-2': `rgba(${s2r},${s2g},${s2b},${dark ? 0.72 : 0.8})`,
		'--blob-a': settings.gradient ? settings.color2 || c1 : mix(c1, '#ffffff', 0.35),
		'--blob-b': mix(c1, dark ? '#000000' : '#ffffff', 0.5),
		'--accent-text': accentText,
		'--accent-soft': accentSoft,
		'--accent-soft-text': accentSoftText,
		'--border': border,
		'--ok': ensureContrast('#16a34a', surface, 3.2),
		'--danger': ensureContrast('#dc2626', surface, 4.5),
		'--color-scheme': dark ? 'dark' : 'light'
	};
}

export function themeStyle(settings) {
	return Object.entries(buildTheme(settings))
		.map(([k, v]) => `${k}:${v}`)
		.join(';');
}

/** Barva identifikující uživatele v kalendáři (čitelná na kartě). */
export function userMarker(settings, surfaceSettings) {
	const surface = buildTheme(surfaceSettings)['--surface'];
	return ensureContrast(settings.color1 || '#2563eb', surface, 3);
}

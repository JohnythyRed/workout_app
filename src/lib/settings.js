export const LAYOUT_PARTS = {
	video: 'Video',
	text: 'Text',
	images: 'Obrázky'
};

export const DEFAULT_LAYOUT = [
	{ key: 'video', on: true },
	{ key: 'text', on: true },
	{ key: 'images', on: true }
];

export const GRADIENT_DIRS = {
	'to bottom': 'Shora',
	'to right': 'Zleva',
	'to bottom right': 'Z levého horního rohu',
	'to bottom left': 'Z pravého horního rohu',
	'to top right': 'Z levého dolního rohu',
	'to top left': 'Z pravého dolního rohu'
};

export const DEFAULT_SETTINGS = {
	color1: '#2563eb',
	color2: '#7c3aed',
	gradient: false,
	gradientDir: 'to bottom',
	restSeconds: 90,
	restMode: 'global', // global | exercise
	layout: DEFAULT_LAYOUT,
	layoutMode: 'global', // global | exercise
	supersets: true,
	warmup: true,
	notifyMinutes: 30,
	sound: true,
	vibrate: true
};

/** Rozvržení zobrazení cviku pro daného uživatele. */
export function resolveLayout(settings, exercise) {
	if (settings.layoutMode === 'exercise' && exercise?.display_layout) {
		try {
			const l = typeof exercise.display_layout === 'string' ? JSON.parse(exercise.display_layout) : exercise.display_layout;
			if (Array.isArray(l) && l.length) return l;
		} catch {}
	}
	return settings.layout?.length ? settings.layout : DEFAULT_LAYOUT;
}

/** Délka pauzy pro daný cvik. */
export function resolveRest(settings, exercise) {
	if (settings.restMode === 'exercise' && exercise?.rest_seconds) return exercise.rest_seconds;
	return settings.restSeconds || 90;
}

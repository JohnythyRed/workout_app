export const DAY_NAMES = ['Po', 'Út', 'St', 'Čt', 'Pá', 'So', 'Ne'];
export const DAY_NAMES_LONG = ['Pondělí', 'Úterý', 'Středa', 'Čtvrtek', 'Pátek', 'Sobota', 'Neděle'];
/** „Každé pondělí“, „Každou středu“… */
export const EVERY_DAY = ['Každé pondělí', 'Každé úterý', 'Každou středu', 'Každý čtvrtek', 'Každý pátek', 'Každou sobotu', 'Každou neděli'];
export const MONTH_NAMES = ['Leden', 'Únor', 'Březen', 'Duben', 'Květen', 'Červen', 'Červenec', 'Srpen', 'Září', 'Říjen', 'Listopad', 'Prosinec'];

const pad = (n) => String(n).padStart(2, '0');

export function toISO(d) {
	return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function fromISO(s) {
	const [y, m, d] = s.split('-').map(Number);
	return new Date(y, m - 1, d);
}

export function today() {
	return toISO(new Date());
}

export function addDays(iso, n) {
	const d = fromISO(iso);
	d.setDate(d.getDate() + n);
	return toISO(d);
}

/** Pondělí týdne, ve kterém leží datum. */
export function weekStart(iso) {
	const d = fromISO(iso);
	const wd = (d.getDay() + 6) % 7;
	d.setDate(d.getDate() - wd);
	return toISO(d);
}

export function weekdayIndex(iso) {
	return (fromISO(iso).getDay() + 6) % 7;
}

export function fmtDate(iso, opts = { weekday: 'long', day: 'numeric', month: 'long' }) {
	return fromISO(iso).toLocaleDateString('cs-CZ', opts);
}

export function fmtShort(iso) {
	return fromISO(iso).toLocaleDateString('cs-CZ', { day: 'numeric', month: 'numeric' });
}

/** Mřížka měsíce: pole týdnů, každý 7 ISO dat (začíná pondělím). */
export function monthGrid(year, month) {
	const first = toISO(new Date(year, month, 1));
	let cur = weekStart(first);
	const weeks = [];
	for (let w = 0; w < 6; w++) {
		const days = [];
		for (let i = 0; i < 7; i++) {
			days.push(cur);
			cur = addDays(cur, 1);
		}
		weeks.push(days);
		if (fromISO(cur).getMonth() !== month) break;
	}
	return weeks;
}

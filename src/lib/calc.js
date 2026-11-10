// Výpočty bez AI – standardní vzorce silového tréninku.

/** Odhad 1RM (Epley). */
export function estimate1RM(weight, reps) {
	if (!weight || !reps) return null;
	if (reps === 1) return weight;
	return weight * (1 + reps / 30);
}

/** Pracovní váha pro daný počet opakování z 1RM (obrácený Epley). */
export function weightForReps(oneRm, reps) {
	if (!oneRm || !reps) return null;
	if (reps === 1) return oneRm;
	return oneRm / (1 + reps / 30);
}

/** Kolik opakování zvládnu s danou váhou při daném 1RM. */
export function repsForWeight(oneRm, weight) {
	if (!oneRm || !weight || weight > oneRm) return null;
	return Math.max(1, Math.floor(30 * (oneRm / weight - 1)));
}

export function roundTo(value, step = 0.5) {
	if (value == null) return null;
	return Math.round(value / step) * step;
}

export function fmtKg(v) {
	if (v == null || v === '') return '–';
	return `${Number(v).toLocaleString('cs-CZ', { maximumFractionDigits: 1 })} kg`;
}

/** Rozcvičkové série k pracovní váze. */
export function warmupSets(workWeight, step = 0.5) {
	if (!workWeight || workWeight < 10) return [];
	return [
		{ pct: 50, reps: 10 },
		{ pct: 70, reps: 5 },
		{ pct: 85, reps: 2 }
	].map((s) => ({ ...s, weight: roundTo((workWeight * s.pct) / 100, step) }));
}

/** Procentuální tabulka z 1RM. */
export function percentTable(oneRm, step = 0.5) {
	if (!oneRm) return [];
	return [1, 2, 3, 4, 5, 6, 8, 10, 12, 15].map((reps) => ({
		reps,
		weight: roundTo(weightForReps(oneRm, reps), step),
		pct: Math.round((weightForReps(oneRm, reps) / oneRm) * 100)
	}));
}

/** Doporučení na zvýšení váhy (dvojitá progrese). */
export function progressionHint(log, plan, step = 2.5) {
	if (!log?.done || !log.weight || !plan?.reps_max) return null;
	if (log.reps >= plan.reps_max && (log.sets ?? 0) >= (plan.sets ?? 0)) {
		return { next: log.weight + step, text: `Zvládnuto na horní hranici opakování, příště zkus ${fmtKg(log.weight + step)}.` };
	}
	return null;
}

export function fmtDuration(sec) {
	if (sec == null) return '–';
	const m = Math.floor(sec / 60);
	const s = sec % 60;
	return m ? `${m}:${String(s).padStart(2, '0')} min` : `${s} s`;
}

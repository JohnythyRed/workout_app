import { error } from '@sveltejs/kit';
import { getExercise, getTaxonomy, getEquipment, getUserExercise, exerciseHistory, personalRecords } from '$lib/server/queries.js';

export function load({ params, locals }) {
	const ex = getExercise(Number(params.id));
	if (!ex) throw error(404, 'Cvik nenalezen');
	return {
		exercise: ex,
		taxonomy: getTaxonomy(),
		equipment: getEquipment(),
		mine: getUserExercise(locals.user.id, ex.id),
		history: exerciseHistory(locals.user.id, ex.id),
		records: personalRecords(locals.user.id, ex.id)
	};
}

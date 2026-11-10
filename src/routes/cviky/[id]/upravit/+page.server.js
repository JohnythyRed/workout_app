import { error } from '@sveltejs/kit';
import { getExercise, getTaxonomy, getEquipment } from '$lib/server/queries.js';
export function load({ params }) {
	const exercise = getExercise(Number(params.id));
	if (!exercise) throw error(404, 'Cvik nenalezen');
	return { exercise, taxonomy: getTaxonomy(), equipment: getEquipment() };
}

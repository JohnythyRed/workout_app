import { error } from '@sveltejs/kit';
import { getWorkout, listExercises, getTaxonomy, getEquipment, listTemplates } from '$lib/server/queries.js';

export function load({ params }) {
	const workout = getWorkout(Number(params.id));
	if (!workout) throw error(404, 'Trénink nenalezen');
	return { workout, exercises: listExercises(), taxonomy: getTaxonomy(), equipment: getEquipment(), templates: listTemplates() };
}

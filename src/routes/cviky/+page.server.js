import { listExercises, getTaxonomy, getEquipment } from '$lib/server/queries.js';

export function load() {
	return { exercises: listExercises(), taxonomy: getTaxonomy(), equipment: getEquipment() };
}

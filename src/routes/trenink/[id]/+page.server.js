import { error } from '@sveltejs/kit';
import { getWorkoutForUser, getEquipment, getTaxonomy } from '$lib/server/queries.js';

export function load({ params, locals }) {
	const w = getWorkoutForUser(Number(params.id), locals.user.id);
	if (!w) throw error(404, 'Trénink nenalezen');
	return { workout: w, equipment: getEquipment(), taxonomy: getTaxonomy() };
}

import { error } from '@sveltejs/kit';
import { getTemplate, listExercises, getTaxonomy, getEquipment } from '$lib/server/queries.js';

export function load({ params }) {
	const template = params.id === 'novy' ? null : getTemplate(Number(params.id));
	if (params.id !== 'novy' && !template) throw error(404, 'Šablona nenalezena');
	return { template, exercises: listExercises(), taxonomy: getTaxonomy(), equipment: getEquipment(), templates: [] };
}

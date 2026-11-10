import { error } from '@sveltejs/kit';
import { getPlan, listExercises, getTaxonomy, getEquipment, listTemplates } from '$lib/server/queries.js';

export function load({ params, url }) {
	const plan = params.id === 'novy' ? null : getPlan(Number(params.id));
	if (params.id !== 'novy' && !plan) throw error(404, 'Rozvrh nenalezen');
	return {
		plan,
		date: url.searchParams.get('date'),
		exercises: listExercises(),
		taxonomy: getTaxonomy(),
		equipment: getEquipment(),
		templates: listTemplates()
	};
}

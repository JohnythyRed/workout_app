import { listExercises, getTaxonomy, getEquipment, listTemplates } from '$lib/server/queries.js';
import { today } from '$lib/dates.js';

export function load({ url }) {
	return {
		date: url.searchParams.get('date') || today(),
		templateId: url.searchParams.get('template'),
		weekly: url.searchParams.get('weekly') === '1',
		exercises: listExercises(),
		taxonomy: getTaxonomy(),
		equipment: getEquipment(),
		templates: listTemplates()
	};
}

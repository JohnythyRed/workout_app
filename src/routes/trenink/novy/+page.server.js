import { listExercises, getTaxonomy, getEquipment, listTemplates } from '$lib/server/queries.js';
import { today } from '$lib/dates.js';

export function load({ url }) {
	return {
		date: url.searchParams.get('date') || today(),
		templateId: url.searchParams.get('template'),
		exercises: listExercises(),
		taxonomy: getTaxonomy(),
		equipment: getEquipment(),
		templates: listTemplates()
	};
}

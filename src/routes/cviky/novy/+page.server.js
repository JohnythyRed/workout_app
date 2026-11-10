import { getTaxonomy, getEquipment } from '$lib/server/queries.js';
export function load() {
	return { taxonomy: getTaxonomy(), equipment: getEquipment() };
}

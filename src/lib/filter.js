/**
 * Filtrování cviků.
 * f = { q, areaId, groupId, location: 'all'|'home'|'gym', owner: 'visible'|'mine'|'shared'|'all', userId }
 */
export function filterExercises(exercises, taxonomy, equipment, f) {
	const eqById = Object.fromEntries(equipment.map((e) => [e.id, e]));
	const areaGroups = f.areaId ? new Set(taxonomy.find((a) => a.id === f.areaId)?.groups.map((g) => g.id) || []) : null;
	const q = (f.q || '').trim().toLowerCase();
	return exercises.filter((e) => {
		if (q && !e.name.toLowerCase().includes(q)) return false;
		if (f.groupId && !e.group_ids.includes(f.groupId)) return false;
		if (areaGroups && !e.group_ids.some((g) => areaGroups.has(g))) return false;
		if (f.location === 'home' && !e.equipment_ids.every((id) => eqById[id]?.at_home)) return false;
		if (f.location === 'gym' && !e.equipment_ids.every((id) => eqById[id]?.at_gym)) return false;
		const owner = f.owner || 'visible';
		if (owner === 'visible' && e.owner_id && e.owner_id !== f.userId) return false;
		if (owner === 'mine' && e.owner_id !== f.userId) return false;
		if (owner === 'shared' && e.owner_id) return false;
		return true;
	});
}

export const KIND_LABEL = { weight: 'S váhou', bodyweight: 'Vlastní váha', time: 'Na čas' };

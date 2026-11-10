import { json, error } from '@sveltejs/kit';
import { db } from '$lib/server/db.js';

export async function POST({ request }) {
	const b = await request.json();
	const name = String(b.name || '').trim();
	switch (b.op) {
		case 'addArea':
			db.prepare('INSERT INTO body_areas (name, sort) VALUES (?, (SELECT COALESCE(MAX(sort),0)+1 FROM body_areas))').run(name);
			break;
		case 'renameArea':
			db.prepare('UPDATE body_areas SET name = ? WHERE id = ?').run(name, b.id);
			break;
		case 'deleteArea':
			db.prepare('DELETE FROM body_areas WHERE id = ?').run(b.id);
			break;
		case 'addGroup':
			db.prepare('INSERT INTO muscle_groups (area_id, name, sort) VALUES (?, ?, (SELECT COALESCE(MAX(sort),0)+1 FROM muscle_groups))').run(b.area_id, name);
			break;
		case 'renameGroup':
			db.prepare('UPDATE muscle_groups SET name = ?, area_id = COALESCE(?, area_id) WHERE id = ?').run(name, b.area_id ?? null, b.id);
			break;
		case 'deleteGroup':
			db.prepare('DELETE FROM muscle_groups WHERE id = ?').run(b.id);
			break;
		case 'addEquipment':
			db.prepare('INSERT INTO equipment (name, at_home, at_gym) VALUES (?, ?, ?)').run(name, b.at_home ? 1 : 0, b.at_gym ? 1 : 0);
			break;
		case 'updateEquipment':
			db.prepare('UPDATE equipment SET name = ?, at_home = ?, at_gym = ? WHERE id = ?').run(name, b.at_home ? 1 : 0, b.at_gym ? 1 : 0, b.id);
			break;
		case 'deleteEquipment':
			db.prepare('DELETE FROM equipment WHERE id = ?').run(b.id);
			break;
		default:
			throw error(400, 'Neznámá operace');
	}
	return json({ ok: true });
}

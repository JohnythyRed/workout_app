import { json } from '@sveltejs/kit';
import { updateWorkout, deleteWorkout } from '$lib/server/queries.js';

export async function PUT({ request, params }) {
	updateWorkout(Number(params.id), await request.json());
	return json({ ok: true });
}

export function DELETE({ params, url }) {
	deleteWorkout(Number(params.id), url.searchParams.get('scope') || 'one');
	return json({ ok: true });
}

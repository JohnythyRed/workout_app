import { json } from '@sveltejs/kit';
import { saveTemplate, deleteTemplate } from '$lib/server/queries.js';

export async function PUT({ request, params }) {
	saveTemplate(await request.json(), Number(params.id));
	return json({ ok: true });
}

export function DELETE({ params }) {
	deleteTemplate(Number(params.id));
	return json({ ok: true });
}

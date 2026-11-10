import { json, error } from '@sveltejs/kit';
import { saveLog } from '$lib/server/queries.js';
import { listUsers } from '$lib/server/auth.js';
import { sendToUser } from '$lib/server/push.js';

export async function PUT({ request, params, locals }) {
	const me = locals.user;
	const r = saveLog(Number(params.id), me.id, await request.json());
	if (!r) throw error(404, 'Cvik v tréninku nenalezen');
	if (r.justCompleted) {
		// Dát vědět partnerovi, ať může poslat povzbuzení
		for (const u of listUsers().filter((u) => u.id !== me.id)) {
			sendToUser(u.id, { title: `${me.name} má hotovo 💪`, body: `${r.title} · pošli povzbuzení`, url: '/' }).catch(() => {});
		}
	}
	return json(r);
}

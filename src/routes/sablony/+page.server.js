import { listTemplates } from '$lib/server/queries.js';
export function load() {
	return { templates: listTemplates() };
}

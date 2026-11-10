import { redirect } from '@sveltejs/kit';
import { getUserBySession, userCount } from '$lib/server/auth.js';
import { startScheduler } from '$lib/server/scheduler.js';

startScheduler();

const PUBLIC = ['/login', '/setup', '/manifest.webmanifest', '/sw.js', '/icon'];

export async function handle({ event, resolve }) {
	const token = event.cookies.get('session');
	event.locals.user = getUserBySession(token);
	const p = event.url.pathname;

	if (!event.locals.user && !PUBLIC.some((x) => p.startsWith(x))) {
		if (p.startsWith('/api/')) return new Response('Nepřihlášen', { status: 401 });
		if (userCount() === 0) throw redirect(303, '/setup');
		throw redirect(303, '/login');
	}
	return resolve(event);
}

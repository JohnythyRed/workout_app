import { redirect } from '@sveltejs/kit';
import { getUserBySession, userCount, findUserByEmail, createSession } from '$lib/server/auth.js';
import { startScheduler } from '$lib/server/scheduler.js';

startScheduler();

// Tailscale Serve posílá identitu přihlášeného účtu v hlavičce. Věříme jí jen tehdy,
// když je appka dostupná výhradně přes Tailscale (port navázaný na 127.0.0.1).
const TRUST_TS = process.env.TRUST_TAILSCALE_HEADERS === '1';

const PUBLIC = ['/login', '/setup', '/manifest.webmanifest', '/sw.js', '/icon'];

export async function handle({ event, resolve }) {
	const token = event.cookies.get('session');
	event.locals.user = getUserBySession(token);
	event.locals.tailscaleLogin = TRUST_TS ? event.request.headers.get('tailscale-user-login') : null;

	// Automatické přihlášení podle Tailscale účtu
	if (!event.locals.user && event.locals.tailscaleLogin) {
		const u = findUserByEmail(event.locals.tailscaleLogin);
		if (u) {
			const s = createSession(u.id);
			event.cookies.set('session', s.token, { path: '/', httpOnly: true, sameSite: 'lax', expires: s.expires, secure: false });
			event.locals.user = u;
		}
	}

	const p = event.url.pathname;
	if (!event.locals.user && !PUBLIC.some((x) => p.startsWith(x))) {
		if (p.startsWith('/api/')) return new Response('Nepřihlášen', { status: 401 });
		if (userCount() === 0) throw redirect(303, '/setup');
		throw redirect(303, '/login');
	}
	return resolve(event);
}

// Přesměruje volání /api/… na skutečné API handlery appky, které místo serveru používají data v telefonu.
import { currentUser } from './auth.js';
import { invalidate } from '$app/navigation';

/** V hash režimu SvelteKit nepředává ?parametry – sestavíme URL z hashe sami. */
export function hashUrl() {
	return new URL(location.hash.slice(1) || '/', location.origin);
}
// SvelteKit mění adresu přes pushState (bez události hashchange) a při změně jen ?parametrů
// load znovu nespustí – po každé změně hashe proto data obnovíme sami.
let lastHash = location.hash;
const onUrl = () => {
	if (location.hash === lastHash) return;
	lastHash = location.hash;
	setTimeout(() => invalidate('demo:hash'));
};
for (const fn of ['pushState', 'replaceState']) {
	const orig = history[fn].bind(history);
	history[fn] = (...args) => {
		const r = orig(...args);
		onUrl();
		return r;
	};
}
addEventListener('popstate', onUrl);
addEventListener('hashchange', onUrl);

const modules = import.meta.glob('/src/lib/mock/api/**/+server.js', { eager: true });

const routes = Object.entries(modules).map(([file, mod]) => {
	const path = file.replace('/src/lib/mock', '').replace('/+server.js', '');
	const names = [];
	const re = new RegExp(
		'^' +
			path.replace(/\[(\.\.\.)?(\w+)\]/g, (_, rest, n) => {
				names.push(n);
				return rest ? '(.+)' : '([^/]+)';
			}) +
			'$'
	);
	return { re, names, mod };
});

const realFetch = window.fetch.bind(window);

window.fetch = async (input, init = {}) => {
	const url = new URL(typeof input === 'string' ? input : input.url, location.origin);
	if (url.origin !== location.origin || !url.pathname.startsWith('/api/')) return realFetch(input, init);
	const route = routes.find((r) => r.re.test(url.pathname));
	const method = (init.method || 'GET').toUpperCase();
	const handler = route?.mod[method];
	if (!handler) return new Response(JSON.stringify({ message: 'V ukázce nedostupné' }), { status: 404 });
	const m = url.pathname.match(route.re);
	const params = Object.fromEntries(route.names.map((n, i) => [n, decodeURIComponent(m[i + 1])]));
	const request = new Request(url, { method, headers: init.headers, body: init.body });
	const cookies = { get: () => 'demo', set() {}, delete() {} };
	try {
		return await handler({ request, params, url, locals: { user: currentUser() }, cookies });
	} catch (e) {
		const status = e?.status || 500;
		const message = e?.body?.message || e?.message || 'Chyba';
		if (status >= 500) console.error(e);
		return new Response(JSON.stringify({ message }), { status, headers: { 'content-type': 'application/json' } });
	}
};

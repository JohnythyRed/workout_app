// Sestaví proklikatelnou ukázku bez serveru: stejný kód appky, data v telefonu,
// výstup je jediný HTML soubor demo/dist/cviceni-ukazka.html.
// Použití: node demo/build-demo.mjs
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const OUT = path.join(ROOT, 'demo/.build');
const DEMO = path.join(ROOT, 'demo');

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
fs.cpSync(path.join(ROOT, 'src'), path.join(OUT, 'src'), { recursive: true });
fs.copyFileSync(path.join(ROOT, 'package.json'), path.join(OUT, 'package.json'));
// Písma a obrázky vložit přímo do HTML (Artifact nesmí načítat soubory odjinud)
fs.writeFileSync(
	path.join(OUT, 'vite.config.js'),
	`import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';
export default defineConfig({ plugins: [sveltekit()], build: { assetsInlineLimit: () => true } });
`
);
fs.symlinkSync(path.join(ROOT, 'node_modules'), path.join(OUT, 'node_modules'));

fs.writeFileSync(
	path.join(OUT, 'svelte.config.js'),
	`import adapter from '@sveltejs/adapter-static';
export default {
	compilerOptions: { warningFilter: () => false },
	kit: {
		adapter: adapter({ fallback: 'index.html', strict: false }),
		router: { type: 'hash' },
		output: { bundleStrategy: 'inline' }
	}
};
`
);

const S = (p) => path.join(OUT, 'src', p);
const rm = (p) => fs.rmSync(S(p), { recursive: true, force: true });

// Serverové části pryč, místo nich náhrady z demo/mock
rm('lib/server');
rm('hooks.server.js');
rm('routes/uploads');
rm('routes/setup');
rm('routes/api/backup');
rm('routes/login');
fs.mkdirSync(S('lib/mock'), { recursive: true });
for (const f of fs.readdirSync(path.join(DEMO, 'mock'))) {
	if (!f.endsWith('.server.js')) fs.copyFileSync(path.join(DEMO, 'mock', f), S(`lib/mock/${f}`));
}
const put = (dest, src) => {
	fs.mkdirSync(path.dirname(S(dest)), { recursive: true });
	fs.copyFileSync(path.join(DEMO, src), S(dest));
};
put('routes/api/upload/+server.js', 'mock/upload.server.js');
put('routes/api/logout/+server.js', 'mock/logout.server.js');
put('routes/api/demo/switch/+server.js', 'mock/switch.server.js');
fs.cpSync(path.join(DEMO, 'overrides/routes'), S('routes'), { recursive: true });
// API handlery nesmí být v routes (hash router) – přesunout k náhradám, volá je mock/fetch.js
fs.renameSync(S('routes/api'), S('lib/mock/api'));
fs.writeFileSync(S('lib/demo-flag.js'), 'export const DEMO = true;\n');
fs.writeFileSync(
	S('app.html'),
	`<!doctype html>
<html lang="cs">
	<head>
		<meta charset="utf-8" />
		<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
		%sveltekit.head%
	</head>
	<body>
		<div style="display: contents">%sveltekit.body%</div>
	</body>
</html>
`
);

function walk(dir, fn) {
	for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
		const p = path.join(dir, e.name);
		if (e.isDirectory()) walk(p, fn);
		else fn(p);
	}
}

// Serverové load funkce → klientské, s přihlášeným uživatelem z ukázky
walk(S('routes'), (p) => {
	const base = path.basename(p);
	if (base !== '+page.server.js' && base !== '+layout.server.js') return;
	let code = fs.readFileSync(p, 'utf8');
	code = code.replace(/export (async )?function load\(/, (m, a) => `export function load(__ev) { __ev.depends('demo:hash'); return __load({ ...__ev, url: hashUrl(), locals: { user: currentUser() } }); }\n${a || ''}function __load(`);
	code = `import { currentUser } from '$lib/mock/auth.js';\nimport { hashUrl } from '$lib/mock/fetch.js';\n` + code;
	fs.writeFileSync(p.replace('.server.js', '.js'), code);
	fs.rmSync(p);
});

// Kořenový layout: jen v prohlížeči + napojení /api na data v telefonu
const rootLayout = S('routes/+layout.js');
fs.writeFileSync(rootLayout, `import '$lib/mock/fetch.js';\n` + fs.readFileSync(rootLayout, 'utf8'));

// Importy a odkazy
walk(S(''), (p) => {
	if (!/\.(js|svelte)$/.test(p)) return;
	let code = fs.readFileSync(p, 'utf8');
	const before = code;
	code = code.replaceAll('$lib/server/', '$lib/mock/');
	if (p.endsWith('.svelte')) {
		code = code
			.replace(/href="\/(?!\/)/g, 'href="#/')
			.replace(/href=\{`\/(?!\/)/g, 'href={`#/')
			.replace(/goto\((['`])\//g, 'goto($1#/')
			.replace(/goto\(`\?/g, 'goto(`#/kalendar?')
			.replace(/\['\/(\w*)', '(\w+)', '/g, "['#/$1', '$2', '");
	}
	if (code !== before) fs.writeFileSync(p, code);
});

// Aktivní položka navigace v hash režimu
const lay = S('routes/+layout.svelte');
fs.writeFileSync(
	lay,
	fs
		.readFileSync(lay, 'utf8')
		.replace("const active = (href) => (href === '/' ? page.url.pathname === '/' : page.url.pathname.startsWith(href));", "const active = (href) => { const h = href.slice(1); return h === '/' ? page.url.pathname === '/' : page.url.pathname.startsWith(h); };")
);

execSync('npx vite build', { cwd: OUT, stdio: 'inherit' });

// Jeden soubor pro Artifact: obsah <head> a <body> bez obalu dokumentu
const html = fs.readFileSync(path.join(OUT, 'build/index.html'), 'utf8');
// Pozor: inline bundle obsahuje šablonu chybové stránky s vlastními <head>/<body>, proto přesné hranice.
const headStart = html.indexOf('<head>') + 6;
const headEnd = html.indexOf('</head>');
const bodyStart = html.indexOf('<body>', headEnd) + 6;
const bodyEnd = html.lastIndexOf('</body>');
const head = html.slice(headStart, headEnd).replace(/<meta charset[^>]*>|<meta name="viewport"[^>]*>/g, '');
const body = html.slice(bodyStart, bodyEnd);
const page = `<title>Cvičení ve dvou</title>
<meta name="theme-color" content="#2563eb">
${head}
${body}`;
fs.mkdirSync(path.join(DEMO, 'dist'), { recursive: true });
fs.writeFileSync(path.join(DEMO, 'dist/cviceni-ukazka.html'), page);
console.log('Hotovo:', path.join(DEMO, 'dist/cviceni-ukazka.html'), Math.round(page.length / 1024), 'kB');

import { invalidateAll } from '$app/navigation';
import { toast } from './ui.svelte.js';
import { DEMO } from './demo-flag.js';

/** Volání JSON API; po úspěchu znovu načte data stránky. */
export async function api(method, url, body, { reload = true } = {}) {
	const res = await fetch(url, {
		method,
		headers: body !== undefined ? { 'content-type': 'application/json' } : {},
		body: body !== undefined ? JSON.stringify(body) : undefined
	});
	let data = null;
	try {
		data = await res.json();
	} catch {}
	if (!res.ok) {
		const msg = data?.message || data?.error || `Chyba ${res.status}`;
		toast(msg);
		throw new Error(msg);
	}
	if (reload) await invalidateAll();
	return data;
}

/** Nahrání souboru (stream, bez limitu velikosti v paměti). */
export async function upload(file, onProgress) {
	if (DEMO) {
		const r = await fetch(`/api/upload?name=${encodeURIComponent(file.name)}`, { method: 'POST', body: file });
		if (!r.ok) throw new Error('Nahrání selhalo');
		return r.json();
	}
	return new Promise((resolve, reject) => {
		const xhr = new XMLHttpRequest();
		xhr.open('POST', `/api/upload?name=${encodeURIComponent(file.name)}`);
		xhr.setRequestHeader('content-type', file.type || 'application/octet-stream');
		xhr.upload.onprogress = (e) => e.lengthComputable && onProgress?.(e.loaded / e.total);
		xhr.onload = () => (xhr.status < 300 ? resolve(JSON.parse(xhr.responseText)) : reject(new Error(xhr.responseText)));
		xhr.onerror = () => reject(new Error('Nahrání selhalo'));
		xhr.send(file);
	});
}

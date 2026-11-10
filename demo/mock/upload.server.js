// Ukázka: obrázky se zmenší a uloží do telefonu, videa zůstanou jen do zavření stránky.
import { json } from '@sveltejs/kit';

async function shrinkImage(blob) {
	const bmp = await createImageBitmap(blob);
	const scale = Math.min(1, 900 / Math.max(bmp.width, bmp.height));
	const c = document.createElement('canvas');
	c.width = Math.round(bmp.width * scale);
	c.height = Math.round(bmp.height * scale);
	c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
	return c.toDataURL('image/jpeg', 0.8);
}

export async function POST({ request }) {
	const blob = await request.blob();
	const isVideo = (request.headers.get('content-type') || blob.type || '').startsWith('video') || /\.(mp4|webm|mov|m4v)$/i.test(new URL(request.url).searchParams.get('name') || '');
	const file = isVideo ? URL.createObjectURL(blob) : await shrinkImage(blob);
	return json({ file, url: file });
}

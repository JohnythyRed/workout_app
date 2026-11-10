/** URL nahraného souboru (na serveru /uploads/…, v ukázce data:/blob: URL). */
export function fileUrl(name) {
	if (!name) return '';
	return /^(blob:|data:|https?:)/.test(name) ? name : `/uploads/${name}`;
}

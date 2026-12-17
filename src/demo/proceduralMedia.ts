export interface ProceduralMediaSpec {
	aspectRatio: number;
	label: string;
	seed: number;
	placeholderColor: string;
}

const PALETTES = [
	['#0f172a', '#38bdf8', '#f0abfc'],
	['#1e1b4b', '#a78bfa', '#fbbf24'],
	['#052e2b', '#34d399', '#f472b6'],
	['#3f1d2e', '#fb7185', '#fde68a'],
	['#172554', '#60a5fa', '#a3e635'],
	['#422006', '#f59e0b', '#67e8f9']
] as const;

const RATIO_LABELS = new Map<number, string>([
	[0.68, '3:4'],
	[1, '1:1'],
	[1.33, '4:3'],
	[1.75, '16:9']
]);

export function createProceduralMediaSvg({
	aspectRatio,
	label,
	seed,
	placeholderColor
}: ProceduralMediaSpec): string {
	if (!Number.isFinite(aspectRatio) || aspectRatio <= 0) {
		throw new RangeError('aspectRatio debe ser finito y positivo');
	}
	if (!Number.isInteger(seed) || seed < 0) {
		throw new RangeError('seed debe ser un entero no negativo');
	}

	const height = 1000;
	const width = Math.round(height * aspectRatio);
	const [background, primary, accent] = PALETTES[seed % PALETTES.length];
	const ratioLabel = RATIO_LABELS.get(aspectRatio) ?? `${aspectRatio}:1`;
	const escapedLabel = label
		.replaceAll('&', '&amp;')
		.replaceAll('<', '&lt;')
		.replaceAll('>', '&gt;')
		.replaceAll('"', '&quot;')
		.replaceAll("'", '&apos;');
	const centerX = Math.round(width * (0.32 + (seed % 4) * 0.12));
	const centerY = Math.round(height * (0.3 + (seed % 3) * 0.13));
	const radius = Math.round(Math.min(width, height) * (0.17 + (seed % 3) * 0.035));
	const shape = seed % 4 === 0
		? `<path d="M0 ${height * 0.72} Q${width * 0.35} ${height * 0.42} ${width} ${height * 0.67} V${height} H0Z" fill="${accent}" opacity=".72"/>`
		: seed % 4 === 1
		? `<rect x="${Math.round(width * 0.12)}" y="${Math.round(height * 0.18)}" width="${Math.round(width * 0.76)}" height="${Math.round(height * 0.54)}" rx="${Math.round(radius * 0.35)}" fill="${accent}" opacity=".72" transform="rotate(${(seed % 5 - 2) * 6} ${centerX} ${centerY})"/>`
		: seed % 4 === 2
		? `<polygon points="${centerX},${Math.round(height * 0.1)} ${Math.round(width * 0.9)},${Math.round(height * 0.82)} ${Math.round(width * 0.12)},${Math.round(height * 0.68)}" fill="${accent}" opacity=".72"/>`
		: `<circle cx="${Math.round(width * 0.72)}" cy="${Math.round(height * 0.72)}" r="${radius}" fill="${accent}" opacity=".72"/>`;
	const lines = Array.from({ length: 5 }, (_, index) => {
		const y = Math.round(height * (0.12 + index * 0.15));
		return `<path d="M0 ${y} Q${Math.round(width * 0.5)} ${y - (seed % 2 ? 40 : -40)} ${width} ${y}" fill="none" stroke="${primary}" stroke-opacity=".38" stroke-width="${Math.max(3, Math.round(width * 0.006))}"/>`;
	}).join('');
	const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${background}"/><stop offset="1" stop-color="${primary}"/></linearGradient></defs><rect width="${width}" height="${height}" fill="${placeholderColor}"/><rect width="${width}" height="${height}" fill="url(#g)"/>${lines}<circle cx="${centerX}" cy="${centerY}" r="${radius}" fill="${primary}" opacity=".82"/>${shape}<rect x="28" y="${height - 116}" width="${Math.min(width - 56, 410)}" height="82" rx="18" fill="#020617" opacity=".58"/><text x="52" y="${height - 79}" fill="#f8fafc" font-family="system-ui,sans-serif" font-size="30" font-weight="700">${ratioLabel}</text><text x="52" y="${height - 47}" fill="#cbd5e1" font-family="system-ui,sans-serif" font-size="20">${escapedLabel}</text></svg>`;

	return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

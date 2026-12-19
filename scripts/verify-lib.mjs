import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import {
	calculateLayout,
	calculateLayoutMetrics,
	calculateMeanCenterDisplacement,
	createTextCardElement,
	getResponsiveTextCardPadding,
	isLayoutMode,
	layoutPreparedText,
	prepareText,
	resolveBlockHeight,
	validateLayoutResult
} from '../dist-lib/index.js';

assert.equal(typeof globalThis.window, 'undefined', 'no debe existir window en este chequeo de Node');
assert.equal(typeof globalThis.document, 'undefined', 'no debe existir document en este chequeo de Node');

const modes = [
	'masonry',
	'flex-wrap',
	'justified-row',
	'bento',
	'intrinsic-grid',
	'switcher',
	'asymmetric-split',
	'cluster'
];

for (const mode of modes) {
	assert.equal(isLayoutMode(mode), true, `modo inválido: ${mode}`);
}
assert.equal(isLayoutMode('unknown-mode'), false);

const textCard = createTextCardElement({
id: 2,
name: 'Tarjeta de texto',
color: '#1e293b',
title: 'Core puro en Node',
body: 'Texto preparado y reflujo determinista ejecutados fuera del navegador.',
meta: 're-form',
minWidth: 160
});
assert.ok(textCard.textCard);

const responsivePadding = getResponsiveTextCardPadding(textCard.textCard, 120);
assert.ok(responsivePadding.paddingX >= 0 && responsivePadding.paddingY >= 0);

const prepared = prepareText('Hola mundo desde Node.js', { fontSize: 14 });
const textLayout = layoutPreparedText(prepared, 120);
assert.ok(textLayout.lineCount >= 1 && textLayout.height > 0);

const elements = [
	{ id: 1, name: 'Bloque A', minWidth: 180, areaMin: 24000, color: '#0f172a' },
	textCard,
	{ id: 3, name: 'Bloque C', minWidth: 150, areaMin: 18000, color: '#334155' }
];

for (const mode of modes) {
	const options = { mode, gap: 8, padding: 12 };
	const validated = calculateLayout(620, elements, { ...options, validate: true });
	const unvalidated = calculateLayout(620, elements, { ...options, validate: false });

	assert.deepEqual(unvalidated, validated, `diferencia entre validate true/false en ${mode}`);
	assert.doesNotThrow(() => validateLayoutResult(620, elements, options, validated));

	const metrics = calculateLayoutMetrics(
620,
validated.blocks,
validated.contentHeight,
options.padding
);
	assert.ok(Number.isFinite(metrics.contentHeight));
	assert.ok(Number.isFinite(metrics.fillRatio));
	assert.ok(Number.isFinite(metrics.stretchOverhead));

	const desktop = calculateLayout(1000, elements, options);
	const displacement = calculateMeanCenterDisplacement(desktop.blocks, validated.blocks);
	assert.ok(displacement !== null && Number.isFinite(displacement));
}

// --- resolveBlockHeight checks ---
const elMeasure = {
	id: 1,
	name: 'Test',
	minWidth: 50,
	color: '#000',
	measureHeight: (width) => width * 2
};
assert.strictEqual(resolveBlockHeight(elMeasure, 100), 200, 'resolveBlockHeight usa measureHeight');

const elFixed = {
	id: 2,
	name: 'Test',
	minWidth: 50,
	color: '#000',
	fixedHeight: 30,
	aspectRatio: 1.5,
	areaMin: 1000
};
assert.strictEqual(resolveBlockHeight(elFixed, 100), 30, 'resolveBlockHeight usa fixedHeight por sobre aspectRatio/areaMin');

const elAspect = {
	id: 3,
	name: 'Test',
	minWidth: 50,
	color: '#000',
	aspectRatio: 1.5,
	areaMin: 1000
};
assert.ok(Math.abs(resolveBlockHeight(elAspect, 100) - 100 / 1.5) < 0.01, 'resolveBlockHeight usa aspectRatio');

const elArea = {
	id: 4,
	name: 'Test',
	minWidth: 50,
	color: '#000',
	areaMin: 500
};
assert.strictEqual(resolveBlockHeight(elArea, 100), 5, 'resolveBlockHeight usa areaMin / width');

const elNone = {
	id: 5,
	name: 'Test',
	minWidth: 50,
	color: '#000'
};
assert.strictEqual(resolveBlockHeight(elNone, 100), 100, 'resolveBlockHeight fallback a safeWidth');

const elFallback = {
	id: 6,
	name: 'Test',
	minWidth: 50,
	color: '#000',
	measureHeight: () => -5,
	fixedHeight: -10
};
assert.strictEqual(resolveBlockHeight(elFallback, 100), 1, 'resolveBlockHeight acotado con Math.max(1, ...)');

const elZero = {
	id: 7,
	name: 'Test',
	minWidth: 50,
	color: '#000'
};
assert.strictEqual(resolveBlockHeight(elZero, 0), 1, 'safeWidth = 1 cuando width = 0');
assert.strictEqual(resolveBlockHeight(elZero, -50), 1, 'safeWidth = 1 cuando width < 0');

const bundlePath = resolve(import.meta.dirname, '../dist-lib/index.js');
const dtsPath = resolve(import.meta.dirname, '../dist-lib/index.d.ts');
const [bundleSource, dtsSource] = await Promise.all([
readFile(bundlePath, 'utf8'),
readFile(dtsPath, 'utf8')
]);

const forbiddenPatterns = [
	/\bwindow\b/,
	/\bdocument\b/,
	/LayoutLab/,
	/LayoutCanvasRenderer/,
	/LayoutDomRenderer/,
	/demoElements/,
	/proceduralMedia/,
	/data:image\/svg\+xml/
];

for (const pattern of forbiddenPatterns) {
	assert.equal(
pattern.test(bundleSource),
false,
`el bundle dist-lib/index.js contiene referencia prohibida: ${pattern}`
);
}
assert.ok(dtsSource.includes('calculateLayout'), 'dist-lib/index.d.ts debe exportar calculateLayout');
assert.ok(dtsSource.includes('resolveBlockHeight'), 'dist-lib/index.d.ts debe exportar resolveBlockHeight');

console.log(`Bundle verificado en Node.js (${modes.length} estrategias, sin DOM/UI/demos/renderizadores, + resolveBlockHeight).`);

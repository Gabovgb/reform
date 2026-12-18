import { performance } from 'node:perf_hooks';
import { calculateLayout } from '../src/layout/calculateLayout';
import type { LayoutElement, LayoutMode, LayoutOptions } from '../src/layout/types';

const WIDTH = 1000;
const GAP = 4;
const PADDING = 12;
const SIZES = [100, 500, 1000, 2500] as const;

const MODES: LayoutMode[] = [
	'masonry',
	'flex-wrap',
	'justified-row',
	'bento',
	'intrinsic-grid',
	'switcher',
	'asymmetric-split',
	'cluster'
];

interface StressRow {
	n: number;
	strategy: LayoutMode;
	pureSolverMs: number;
	withSweepLineMs: number;
	validationOverheadMs: number;
	geometryValid: string;
}

function round(value: number): number {
	return Number(value.toFixed(3));
}

function createStressElements(count: number): LayoutElement[] {
	const elements: LayoutElement[] = [];
	for (let index = 0; index < count; index++) {
		const minWidth = 120 + ((index * 53) % 181);
		const color = `#${((index * 2654435761) >>> 0).toString(16).padStart(8, '0').slice(0, 6)}`;

		if (index % 3 === 0) {
			const aspectRatio = 0.8 + ((index % 7) * 0.25);
			const minHeight = 60 + ((index % 4) * 20);
			elements.push({
				id: index + 1,
				name: `Stress ${index + 1}`,
				minWidth,
				minHeight,
				color,
				measureHeight: (width) => Math.round(width / aspectRatio)
			});
		} else {
			const areaMin = 16000 + ((index * 997) % 28000);
			elements.push({
				id: index + 1,
				name: `Stress ${index + 1}`,
				minWidth,
				areaMin,
				color,
				isList: index % 11 === 0
			});
		}
	}
	return elements;
}

function measureRun(
	elements: LayoutElement[],
	options: LayoutOptions,
	warmupIterations: number,
	iterations: number
): { avgMs: number; contentHeight: number; blockCount: number } {
	for (let i = 0; i < warmupIterations; i++) {
		calculateLayout(WIDTH, elements, options);
	}

	const start = performance.now();
	let result = calculateLayout(WIDTH, elements, options);
	for (let i = 1; i < iterations; i++) {
		result = calculateLayout(WIDTH, elements, options);
	}
	const avgMs = (performance.now() - start) / iterations;

	return {
		avgMs,
		contentHeight: result.contentHeight,
		blockCount: result.blocks.length
	};
}

const rows: StressRow[] = [];
let hasFailure = false;

for (const n of SIZES) {
	const elements = createStressElements(n);
	const warmupIterations = 10;
	const iterations = n <= 1000 ? 30 : 15;

	for (const mode of MODES) {
		const pure = measureRun(
			elements,
			{ mode, gap: GAP, padding: PADDING, validate: false },
			warmupIterations,
			iterations
		);

		let validLabel = 'OK';
		let validatedAvgMs = 0;

		try {
			const validated = measureRun(
				elements,
				{ mode, gap: GAP, padding: PADDING, validate: true },
				warmupIterations,
				iterations
			);
			validatedAvgMs = validated.avgMs;

			if (
				validated.contentHeight !== pure.contentHeight ||
				validated.blockCount !== pure.blockCount
			) {
				validLabel = 'MISMATCH';
				hasFailure = true;
			}
		} catch (error) {
			validLabel = error instanceof Error ? `FAIL: ${error.message}` : 'FAIL';
			hasFailure = true;
		}

		rows.push({
			n,
			strategy: mode,
			pureSolverMs: round(pure.avgMs),
			withSweepLineMs: round(validatedAvgMs),
			validationOverheadMs: round(validatedAvgMs - pure.avgMs),
			geometryValid: validLabel
		});
	}
}

console.table(rows);

if (hasFailure) {
	console.error('Se detectaron errores geométricos durante la prueba de estrés.');
	process.exitCode = 1;
} else {
	console.log(`Prueba de estrés completada: ${rows.length} combinaciones válidas (width=${WIDTH}, gap=${GAP}, padding=${PADDING}).`);
}

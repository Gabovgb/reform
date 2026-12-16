import { mkdir, writeFile } from 'node:fs/promises';
import { performance } from 'node:perf_hooks';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { layoutPresets } from '../src/demo/demoElements';
import { calculateLayout } from '../src/layout/calculateLayout';
import {
	calculateLayoutMetrics,
	calculateMeanCenterDisplacement
} from '../src/layout/metrics';
import type {
	LayoutMode,
	LayoutResult
} from '../src/layout/types';

const GAP = 3;
const PADDING = 12;
const ITERATIONS = 100;
const WARMUP_ITERATIONS = 20;

const VIEWPORTS = [
	{ id: 'desktop', width: 1000 },
	{ id: 'tablet', width: 620 },
	{ id: 'mobile', width: 360 }
] as const;

const STRATEGIES = {
	masonry: 'masonry',
	'flex-wrap': 'flex-wrap',
	'justified-row': 'justified-row',
	bento: 'bento',
	'intrinsic-grid': 'intrinsic-grid',
	switcher: 'switcher',
	'asymmetric-split': 'asymmetric-split',
	cluster: 'cluster'
} satisfies Record<LayoutMode, LayoutMode>;

const strategyModes = Object.values(STRATEGIES);
const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const baselinePath = resolve(repositoryRoot, 'benchmarks/baseline.json');

function parseOutputArgument(args: string[]): string | undefined {
	let outputArgument: string | undefined;
	for (let index = 0; index < args.length; index++) {
		const argument = args[index];
		if (argument === '--' && index === 0) {
			continue;
		}
		if (argument !== '--out') {
			throw new RangeError(`argumento de benchmark desconocido: ${argument}`);
		}
		if (outputArgument !== undefined) {
			throw new RangeError('el argumento --out solo puede especificarse una vez');
		}

		const value = args[index + 1];
		if (!value || value.startsWith('--')) {
			throw new RangeError('el argumento --out requiere una ruta');
		}
		outputArgument = value;
		index++;
	}
	return outputArgument;
}

const outputArgument = parseOutputArgument(process.argv.slice(2));
const outputPath = outputArgument === undefined
	? baselinePath
	: resolve(repositoryRoot, outputArgument);
if (outputArgument !== undefined && outputPath === baselinePath) {
	throw new RangeError('--out no puede apuntar a benchmarks/baseline.json');
}
const benchmarkPresets = layoutPresets.filter((preset) =>
	outputArgument !== undefined || !preset.experimental
);

interface BenchmarkResult {
	preset: string;
	viewport: string;
	viewportWidth: number;
	strategy: LayoutMode;
	contentHeight: number;
	fillRatio: number;
	stretchOverhead: number;
	meanCenterDisplacement: number | null;
	displacementTransition: string | null;
	executionTimeMs: number;
}

interface MeasuredLayout {
	result: LayoutResult;
	metrics: Omit<
		BenchmarkResult,
		'preset' | 'viewport' | 'meanCenterDisplacement' | 'displacementTransition'
	>;
}

function round(value: number): number {
	return Number(value.toFixed(3));
}

function measureLayout(
	width: number,
	elements: ReturnType<(typeof layoutPresets)[number]['createElements']>,
	mode: LayoutMode
): MeasuredLayout {
	const options = { mode, gap: GAP, padding: PADDING };

	for (let iteration = 0; iteration < WARMUP_ITERATIONS; iteration++) {
		calculateLayout(width, elements, options);
	}

	const start = performance.now();
	let result: LayoutResult | undefined;
	for (let iteration = 0; iteration < ITERATIONS; iteration++) {
		result = calculateLayout(width, elements, options);
	}
	const executionTimeMs = (performance.now() - start) / ITERATIONS;

	if (!result) {
		throw new Error('el benchmark no produjo un resultado de layout');
	}

	const metrics = calculateLayoutMetrics(
		width,
		result.blocks,
		result.contentHeight,
		PADDING
	);

	return {
		result,
		metrics: {
			viewportWidth: width,
			strategy: mode,
			contentHeight: round(metrics.contentHeight),
			fillRatio: round(metrics.fillRatio),
			stretchOverhead: round(metrics.stretchOverhead),
			executionTimeMs: round(executionTimeMs)
		}
	};
}

const results: BenchmarkResult[] = [];

for (const preset of benchmarkPresets) {
	const elements = preset.createElements();

	for (const strategy of strategyModes) {
		const measuredLayouts = VIEWPORTS.map((viewport) => ({
			viewport,
			...measureLayout(viewport.width, elements, strategy)
		}));

		for (let index = 0; index < measuredLayouts.length; index++) {
			const { viewport, result, metrics } = measuredLayouts[index];
			const previous = measuredLayouts[index - 1];
			const transition = previous
				? `${previous.viewport.id}->${viewport.id}`
				: null;
			const displacement = previous
				? calculateMeanCenterDisplacement(previous.result.blocks, result.blocks)
				: null;

			results.push({
				...metrics,
				preset: preset.id,
				viewport: viewport.id,
				meanCenterDisplacement: displacement === null ? null : round(displacement),
				displacementTransition: transition
			});
		}
	}
}

const report = {
	generatedAt: new Date().toISOString(),
	environment: {
		nodeVersion: process.version,
		platform: process.platform,
		architecture: process.arch
	},
	config: {
		gap: GAP,
		padding: PADDING,
		viewports: VIEWPORTS,
		iterations: ITERATIONS,
		warmupIterations: WARMUP_ITERATIONS
	},
	results
};

await mkdir(dirname(outputPath), { recursive: true });
await writeFile(outputPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8');

console.table(results.map((result) => ({
	preset: result.preset,
	viewport: result.viewport,
	strategy: result.strategy,
	contentHeight: result.contentHeight,
	fillRatio: result.fillRatio,
	stretchOverhead: result.stretchOverhead,
	displacement: result.meanCenterDisplacement,
	transition: result.displacementTransition,
	executionTimeMs: result.executionTimeMs
})));
console.log(`Benchmark guardado en ${outputPath}`);

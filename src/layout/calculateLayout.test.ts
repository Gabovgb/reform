import { describe, expect, it } from 'vitest';
import { calculateLayout, validateLayoutResult } from './calculateLayout';
import { calculateLayoutMetrics } from './metrics';
import type { LayoutElement, LayoutMode } from './types';
import { resolveBlockHeight } from './sizing';
import { layoutPresets } from '../demo/demoElements';

const element = (id: number, overrides: Partial<LayoutElement> = {}): LayoutElement => ({
	id,
	name: `Elemento ${id}`,
	minWidth: 100,
	areaMin: 10000,
	color: '#000',
	...overrides
});

describe('calculateLayout with aspectRatio / fixedHeight / measureHeight', () => {
	const sizingModes: LayoutMode[] = [
		'masonry',
		'flex-wrap',
		'justified-row',
		'bento',
		'intrinsic-grid',
		'switcher',
		'asymmetric-split',
		'cluster'
	];

	it('honora aspectRatio: height = ceil(width / aspectRatio)', () => {
		const options = { mode: 'masonry' as const, gap: 10, padding: 12 };
		const aspectElement = element(1, { aspectRatio: 16 / 9 });
		const result = calculateLayout(600, [aspectElement], options);
		const block = result.blocks[0];

		expect(block.height).toBe(Math.ceil(block.width / (16 / 9)));
		expect(() => validateLayoutResult(600, [aspectElement], options, result)).not.toThrow();
	});

	it('honora fixedHeight como altura fija', () => {
		const options = { mode: 'flex-wrap' as const, gap: 10, padding: 12 };
		const fixedElement = element(2, { fixedHeight: 80 });
		const result = calculateLayout(600, [fixedElement], options);

		expect(result.blocks[0].height).toBe(80);
	});

	it('honora measureHeight callback puro', () => {
		const options = { mode: 'flex-wrap' as const, gap: 10, padding: 12 };
		const measureElement = element(3, { measureHeight: (w) => Math.ceil(w / 2) });
		const result = calculateLayout(600, [measureElement], options);
		const block = result.blocks[0];

		expect(block.height).toBe(Math.ceil(block.width / 2));
	});

	it('mantiene geometría válida en todas las estrategias con las nuevas opciones', () => {
		const elements = [
			element(1, { aspectRatio: 16 / 9 }),
			element(2, { fixedHeight: 80 }),
			element(3, { measureHeight: (w) => w * 0.5 })
		];

		for (const mode of sizingModes) {
			const options = { mode, gap: 10, padding: 12 };
			const result = calculateLayout(620, elements, options);

			expect(() => validateLayoutResult(620, elements, options, result)).not.toThrow();
		}
	});

	it('respeta la prioridad measureHeight > fixedHeight > aspectRatio > areaMin', () => {
		const options = { mode: 'flex-wrap' as const, gap: 10, padding: 12 };
		const full = element(4, {
			measureHeight: () => 111,
			fixedHeight: 222,
			aspectRatio: 2,
			areaMin: 60000
		});
		const result = calculateLayout(600, [full], options);

		expect(result.blocks[0].height).toBe(111);
	});
});

describe('resolveBlockHeight', () => {
	it('usa measureHeight si está definido', () => {
		const el: LayoutElement = {
			id: 1,
			name: 'Test',
			minWidth: 50,
			color: '#000',
			measureHeight: (width) => width * 2
		};
		expect(resolveBlockHeight(el, 100)).toBe(200);
	});

	it('usa fixedHeight si está definido (preferente a aspectRatio y areaMin)', () => {
		const el: LayoutElement = {
			id: 2,
			name: 'Test',
			minWidth: 50,
			color: '#000',
			fixedHeight: 30,
			aspectRatio: 1.5,
			areaMin: 1000
		};
		expect(resolveBlockHeight(el, 100)).toBe(30);
	});

	it('usa aspectRatio si no hay measureHeight ni fixedHeight', () => {
		const el: LayoutElement = {
			id: 3,
			name: 'Test',
			minWidth: 50,
			color: '#000',
			aspectRatio: 1.5,
			areaMin: 1000
		};
		expect(resolveBlockHeight(el, 100)).toBeCloseTo(100 / 1.5, 8);
	});

	it('usa areaMin / width si no hay measureHeight/fixedHeight/aspectRatio', () => {
		const el: LayoutElement = {
			id: 4,
			name: 'Test',
			minWidth: 50,
			color: '#000',
			areaMin: 500
		};
		expect(resolveBlockHeight(el, 100)).toBe(5);
	});

	it('usa safeWidth como fallback cuando no hay opciones de sizing', () => {
		const el: LayoutElement = {
			id: 5,
			name: 'Test',
			minWidth: 50,
			color: '#000'
		};
		expect(resolveBlockHeight(el, 100)).toBe(100);
	});

	it('devuelve al menos 1 con Math.max(1, ...)', () => {
		const measureEl: LayoutElement = {
			id: 6,
			name: 'Test',
			minWidth: 50,
			color: '#000',
			measureHeight: () => -5
		};
		expect(resolveBlockHeight(measureEl, 100)).toBe(1);

		const fixedEl: LayoutElement = {
			id: 7,
			name: 'Test',
			minWidth: 50,
			color: '#000',
			fixedHeight: -10
		};
		expect(resolveBlockHeight(fixedEl, 100)).toBe(1);
	});

	it('usa safeWidth cuando el ancho es 0 o negativo', () => {
		const el: LayoutElement = {
			id: 8,
			name: 'Test',
			minWidth: 50,
			color: '#000',
			areaMin: 500
		};
		expect(resolveBlockHeight(el, 0)).toBe(500);
		expect(resolveBlockHeight(el, -50)).toBe(500);
	});

	it('measureHeight tiene prioridad sobre areaMin', () => {
		const el: LayoutElement = {
			id: 9,
			name: 'Test',
			minWidth: 50,
			color: '#000',
			measureHeight: () => 100,
			areaMin: 500
		};
		expect(resolveBlockHeight(el, 100)).toBe(100);
	});
});

const modes: LayoutMode[] = [
	'masonry',
	'flex-wrap',
	'justified-row',
	'bento',
	'intrinsic-grid',
	'switcher',
	'asymmetric-split',
	'cluster'
];

describe('calculateLayout global invariants', () => {
	it.each(modes)('handles an empty container with %s', (mode) => {
		const result = calculateLayout(600, [], { mode, gap: 10, padding: 12 });

		expect(result.blocks).toEqual([]);
		expect(result.contentHeight).toBe(24);
		expect(() => validateLayoutResult(
			600,
			[],
			{ mode, gap: 10, padding: 12 },
			result
		)).not.toThrow();
	});

	it.each(modes)('clamps an element wider than the usable width with %s', (mode) => {
		const wideElement = element(1, { minWidth: 400 });
		const options = { mode, gap: 10, padding: 12 };
		const result = calculateLayout(200, [wideElement], options);

		expect(result.blocks).toHaveLength(1);
		expect(result.blocks[0].width).toBe(176);
		expect(result.blocks[0].x).toBe(12);
		expect(result.blocks[0].x + result.blocks[0].width).toBeLessThanOrEqual(188);
		expect(() => validateLayoutResult(
			200,
			[wideElement],
			options,
			result
		)).not.toThrow();
	});

	it.each([
		['Escritorio', 1000],
		['Tablet', 620],
		['Móvil', 360]
	] as const)('Bento keeps its invariant at %s (%i px)', (_name, width) => {
		const elements = [
			element(1, { minWidth: 210, areaMin: 26000 }),
			element(2, { minWidth: 210, areaMin: 26000 }),
			element(3, { minWidth: 280, areaMin: 75000 }),
			element(4, {
				minWidth: 340,
				minHeight: 180,
				measureHeight: (blockWidth) => Math.round(blockWidth / 1.8)
			})
		];
		const options = { mode: 'bento' as const, gap: 10, padding: 12 };
		const result = calculateLayout(width, elements, options);

		expect(() => validateLayoutResult(width, elements, options, result)).not.toThrow();
		expect(result.blocks).toHaveLength(elements.length);
	});

	it.each([
		['Escritorio', 1000],
		['Tablet', 620]
	] as const)('keeps Masonry elements in one column at %s (%i px)', (_name, width) => {
		const elements = [
			element(1, { minWidth: 150 }),
			element(2, { minWidth: 150 }),
			element(3, { minWidth: 420 }),
			element(4, { minWidth: 150 })
		];
		const gap = 10;
		const padding = 12;
		const usableWidth = width - padding * 2;
		const minColumnWidth = Math.min(...elements.map(({ minWidth }) => minWidth));
		const columnCount = Math.max(
			1,
			Math.floor((usableWidth + gap) / (minColumnWidth + gap))
		);
		const columnWidth = (
			usableWidth - gap * (columnCount - 1)
		) / columnCount;
		const result = calculateLayout(width, elements, {
			mode: 'masonry',
			gap,
			padding
		});

		for (const block of result.blocks) {
			if (block.element.minWidth > columnWidth) {
				expect(block.width).toBe(usableWidth);
				continue;
			}

			expect(block.width).toBeCloseTo(columnWidth, 8);
			const column = Math.round((block.x - padding) / (columnWidth + gap));
			expect(block.x).toBeCloseTo(
				padding + column * (columnWidth + gap),
				8
			);
		}
		expect(calculateLayoutMetrics(
			width,
			result.blocks,
			result.contentHeight,
			padding
		).stretchOverhead).toBe(0);
	});

	it('justifies rows proportionally to intrinsic aspect ratio', () => {
		const elements = [
			element(1, { minWidth: 100, measureHeight: (width) => width }),
			element(2, { minWidth: 200, measureHeight: (width) => width / 2 }),
			element(3, { minWidth: 150, measureHeight: (width) => width / 1.5 })
		];
		const gap = 10;
		const padding = 12;
		const width = 1000;
		const usableWidth = width - padding * 2;
		const justified = calculateLayout(width, elements, {
			mode: 'justified-row',
			gap,
			padding
		});
		const flexWrap = calculateLayout(width, elements, {
			mode: 'flex-wrap',
			gap,
			padding
		});

		expect(justified.blocks).toHaveLength(3);
		expect(justified.blocks[1].width / justified.blocks[0].width).toBeCloseTo(2, 8);
		expect(justified.blocks[2].width / justified.blocks[0].width).toBeCloseTo(1.5, 8);
		expect(flexWrap.blocks[1].width / flexWrap.blocks[0].width).not.toBeCloseTo(2, 2);
		expect(
			justified.blocks[2].x + justified.blocks[2].width
		).toBeCloseTo(padding + usableWidth, 8);
		expect(justified.blocks.every((block) =>
			block.height === block.measuredHeight
		)).toBe(true);
		expect(calculateLayoutMetrics(
			width,
			justified.blocks,
			justified.contentHeight,
			padding
		).stretchOverhead).toBe(0);
		expect(usableWidth).toBeGreaterThan(0);
	});

	it.each([
		[1000, 4],
		[620, 3],
		[360, 1],
		[250, 1]
	])('aligns Bento block edges to the %i px grid with %i tracks', (
		containerWidth,
		expectedColumnCount
	) => {
		const gap = 10;
		const padding = 12;
		const usableWidth = Math.max(0, containerWidth - padding * 2);
		const columnCount = expectedColumnCount;
		const colWidth = (
			usableWidth - (columnCount - 1) * gap
		) / columnCount;
		const trackStride = colWidth + gap;
		const elements = [
			element(1, { minWidth: 140 }),
			element(2, { minWidth: 240 }),
			element(3, { minWidth: 430 })
		];
		const result = calculateLayout(containerWidth, elements, {
			mode: 'bento',
			gap,
			padding
		});

		for (const block of result.blocks) {
			const startColumn = Math.round((block.x - padding) / trackStride);
			const colSpan = Math.round((block.width + gap) / trackStride);

			expect(block.x).toBeCloseTo(
				padding + startColumn * trackStride,
				8
			);
			expect(block.x + block.width).toBeCloseTo(
				padding + (startColumn + colSpan) * trackStride - gap,
				8
			);
			expect(startColumn + colSpan).toBeLessThanOrEqual(columnCount);
		}
	});

	it('keeps all strategies geometrically valid across landing-page widths', () => {
		const landingPage = layoutPresets.find((preset) => preset.id === 'landing-page');
		if (!landingPage) {
			throw new Error('falta el preset landing-page');
		}

		for (const gap of [0, 3, 10]) {
			for (let width = 320; width <= 1300; width++) {
				for (const mode of modes) {
					const result = calculateLayout(
						width,
						landingPage.createElements(),
						{ mode, gap, padding: 12 }
					);

					for (const block of result.blocks) {
						expect(block.x + block.width).toBeLessThanOrEqual(
							width - 12 + 0.0001
						);
						if (mode === 'bento') {
							expect(block.height).toBe(block.measuredHeight);
						}
					}

					if (mode === 'bento') {
						expect(calculateLayoutMetrics(
							width,
							result.blocks,
							result.contentHeight,
							12
						).stretchOverhead).toBe(0);
					}
				}
			}
		}
	}, 15_000);

	it.each(layoutPresets)(
		'$nombre stays within bounds at narrow widths for every strategy',
		(preset) => {
			const widths = [24, 80, 120, 160, 200, 240, 280, 319];
			const paddings = [0, 16, 24, 32];
			const elements = preset.createElements();

			for (const width of widths) {
				for (const padding of paddings) {
					const effectivePadding = Math.min(
						padding,
						Math.max(0, (width - 1) / 2)
					);
					for (const mode of modes) {
						const options = { mode, gap: 10, padding };
						const result = calculateLayout(width, elements, options);

						expect(() => validateLayoutResult(
							width,
							elements,
							options,
							result
						)).not.toThrow();
						for (const block of result.blocks) {
							expect(block.x).toBeGreaterThanOrEqual(
								effectivePadding - 0.0001
							);
							expect(block.x + block.width).toBeLessThanOrEqual(
								width - effectivePadding + 0.0001
							);
						}
					}
				}
			}
		}
	);

	it('matches one-column stacking in mobile width', () => {
		const elements = [
			element(1, { minWidth: 210, areaMin: 26000 }),
			element(2, { minWidth: 210, areaMin: 26000 }),
			element(3, { minWidth: 210, areaMin: 26000 }),
			element(4, {
				minWidth: 340,
				minHeight: 180,
				measureHeight: (blockWidth) => Math.round(blockWidth / 1.8)
			}),
			element(5, { minWidth: 280, areaMin: 75000, isList: true })
		];
		const options = { gap: 10, padding: 12 };
		const bento = calculateLayout(360, elements, { ...options, mode: 'bento' });
		const rows = calculateLayout(360, elements, { ...options, mode: 'flex-wrap' });

		expect(bento.contentHeight).toBe(rows.contentHeight);
		expect(bento.blocks).toHaveLength(elements.length);
		for (const block of bento.blocks) {
			expect(block.x).toBe(12);
			expect(block.width).toBe(336);
		}
	});

	it.each(modes)('produces a deterministic %s layout', (mode) => {
		const elements = [
			element(1, { minWidth: 200 }),
			element(2, { measureHeight: (width) => width / 2, minHeight: 20 }),
			element(3, { minWidth: 150, areaMin: 30000 })
		];
		const options = { mode, gap: 10, padding: 12 };

		const first = calculateLayout(620, elements, options);
		const second = calculateLayout(620, elements, options);

		expect(first).toEqual(second);
		expect(() => validateLayoutResult(620, elements, options, first)).not.toThrow();
	});

	it.each(modes)('preserves original element order in %s', (mode) => {
		const elements = [
			element(7, { minWidth: 210 }),
			element(3, { minWidth: 150 }),
			element(9, { minWidth: 280 })
		];
		const result = calculateLayout(620, elements, { mode, gap: 10, padding: 12 });

		expect(result.blocks.map((block) => block.id)).toEqual([7, 3, 9]);
	});

	it('switches between a proportional row and full-width stacking', () => {
		const elements = [
			element(1, { minWidth: 200 }),
			element(2, { minWidth: 200 }),
			element(3, { minWidth: 200 })
		];

		const row = calculateLayout(1000, elements, {
			mode: 'switcher',
			gap: 10,
			padding: 12
		});
		expect(row.blocks).toHaveLength(3);
		expect(row.blocks.every((block) => block.y === 12)).toBe(true);

		const stack = calculateLayout(360, elements, {
			mode: 'switcher',
			gap: 10,
			padding: 12
		});
		expect(stack.blocks).toHaveLength(3);
		expect(stack.blocks.every((block) => block.width === 336)).toBe(true);
		expect(stack.blocks.map((block) => block.id)).toEqual([1, 2, 3]);
	});

	it('uses equal columns for intrinsic-grid', () => {
		const elements = [
			element(1, { minWidth: 200 }),
			element(2, { minWidth: 150 }),
			element(3, { minWidth: 220 })
		];
		const result = calculateLayout(620, elements, {
			mode: 'intrinsic-grid',
			gap: 10,
			padding: 12
		});

		expect(result.blocks).toHaveLength(3);
		expect(new Set(result.blocks.map((block) => block.width)).size).toBe(1);
		expect(result.blocks.map((block) => block.id)).toEqual([1, 2, 3]);
	});

	it('splits the first two elements asymmetrically at 65 percent', () => {
		const result = calculateLayout(1000, [
			element(1, { minWidth: 300 }),
			element(2, { minWidth: 200 }),
			element(3, { minWidth: 150 })
		], {
			mode: 'asymmetric-split',
			gap: 10,
			padding: 12
		});

		expect(result.blocks).toHaveLength(3);
		expect(result.blocks[0].width).toBeCloseTo(634.4);
		expect(result.blocks[1].x).toBeCloseTo(656.4);
		expect(result.blocks[0].height).toBe(result.blocks[1].height);
		expect(result.blocks.map((block) => block.id)).toEqual([1, 2, 3]);
	});

	it('stacks an asymmetric split on mobile', () => {
		const result = calculateLayout(360, [
			element(1, { minWidth: 210 }),
			element(2, { minWidth: 210 })
		], {
			mode: 'asymmetric-split',
			gap: 10,
			padding: 12
		});

		expect(result.blocks.every((block) => block.x === 12)).toBe(true);
		expect(result.blocks.every((block) => block.width === 336)).toBe(true);
		expect(result.blocks.map((block) => block.id)).toEqual([1, 2]);
	});

	it('clusters elements by exact minWidth and wraps when needed', () => {
		const result = calculateLayout(360, [
			element(1, { minWidth: 150, areaMin: 15000 }),
			element(2, { minWidth: 150, areaMin: 15000 }),
			element(3, { minWidth: 150, areaMin: 15000 })
		], {
			mode: 'cluster',
			gap: 10,
			padding: 12
		});

		expect(result.blocks).toHaveLength(3);
		expect(result.blocks.map((block) => block.width)).toEqual([150, 150, 150]);
		expect(result.blocks[0].y).toBe(12);
		expect(result.blocks[1].y).toBe(12);
		expect(result.blocks[2].y).toBeGreaterThan(12);
		expect(result.blocks.map((block) => block.id)).toEqual([1, 2, 3]);
	});

	it.each(modes)('keeps every %s block inside its container', (mode) => {
		const elements = [element(1), element(2, { minWidth: 150 }), element(3)];
		const result = calculateLayout(360, elements, { mode, gap: 10, padding: 12 });

		for (const block of result.blocks) {
			expect(block.x).toBeGreaterThanOrEqual(12 - 0.0001);
			expect(block.y).toBeGreaterThanOrEqual(12 - 0.0001);
			expect(block.x + block.width).toBeLessThanOrEqual(348 + 0.0001);
			expect(block.y + block.height).toBeLessThanOrEqual(result.contentHeight + 0.0001);
			expect(block.height).toBeGreaterThanOrEqual(block.measuredHeight - 0.0001);
		}
	});

	it('throws for invalid container dimensions', () => {
		expect(() => calculateLayout(0, [element(1)], {
			mode: 'masonry',
			gap: 10,
			padding: 12
		})).toThrow(RangeError);
	});

	it('throws for invalid gap and padding', () => {
		expect(() => calculateLayout(600, [element(1)], {
			mode: 'masonry',
			gap: -1,
			padding: 12
		})).toThrow(RangeError);
		expect(() => calculateLayout(600, [element(1)], {
			mode: 'masonry',
			gap: 10,
			padding: -1
		})).toThrow(RangeError);
	});

	it('accepts elements without optional weight', () => {
		const elementWithoutWeight = element(1);
		expect(() => calculateLayout(600, [elementWithoutWeight], {
			mode: 'flex-wrap',
			gap: 10,
			padding: 12
		})).not.toThrow();
		expect(() => calculateLayout(600, [elementWithoutWeight], {
			mode: 'bento',
			gap: 10,
			padding: 12
		})).not.toThrow();
	});

	it('validates missing areaMin and measureHeight', () => {
		const invalid = element(1, { areaMin: undefined, measureHeight: undefined });
		expect(() => calculateLayout(600, [invalid], {
			mode: 'masonry',
			gap: 10,
			padding: 12
		})).toThrow(RangeError);
	});

	it('rejects layouts with overlapping blocks', () => {
		const options = { mode: 'masonry' as const, gap: 10, padding: 12 };
		const invalidResult = {
			contentHeight: 200,
			blocks: [
				{ ...calculateLayout(600, [element(1)], options).blocks[0], id: 1 },
				{ ...calculateLayout(600, [element(2)], options).blocks[0], id: 2 }
			]
		};
		expect(() => validateLayoutResult(
			600,
			[element(1), element(2)],
			options,
			invalidResult
		)).toThrow(/solapan|más de una vez/);
	});

	it('rejects layouts whose neighboring blocks violate the configured gap', () => {
		const first = element(1);
		const second = element(2);
		const options = { mode: 'flex-wrap' as const, gap: 10, padding: 12 };

		const horizontalNeighborResult = {
			contentHeight: 124,
			blocks: [
				{
					id: first.id,
					element: first,
					x: 12,
					y: 12,
					width: 100,
					height: 100,
					measuredHeight: 100
				},
				{
					id: second.id,
					element: second,
					x: 121,
					y: 12,
					width: 100,
					height: 100,
					measuredHeight: 100
				}
			]
		};
		expect(() => validateLayoutResult(
			400,
			[first, second],
			options,
			horizontalNeighborResult
		)).toThrow(/gap horizontal/);

		expect(() => validateLayoutResult(400, [first, second], options, {
			contentHeight: 233,
			blocks: [
				{
					id: first.id,
					element: first,
					x: 12,
					y: 12,
					width: 100,
					height: 100,
					measuredHeight: 100
				},
				{
					id: second.id,
					element: second,
					x: 12,
					y: 121,
					width: 100,
					height: 100,
					measuredHeight: 100
				}
			]
		})).toThrow(/gap vertical/);
	});

	it.each(modes)('returns identical geometry with validate: false and validate: true for %s', (mode) => {
		const elements = [
			element(1, { minWidth: 140, areaMin: 20000 }),
			element(2, { minWidth: 220, measureHeight: (width) => Math.round(width * 0.75) }),
			element(3, { minWidth: 160, areaMin: 24000 }),
			element(4, { minWidth: 120, areaMin: 16000 })
		];

		const defaultResult = calculateLayout(620, elements, {
			mode,
			gap: 10,
			padding: 12
		});
		const validatedResult = calculateLayout(620, elements, {
			mode,
			gap: 10,
			padding: 12,
			validate: true
		});
		const unvalidatedResult = calculateLayout(620, elements, {
			mode,
			gap: 10,
			padding: 12,
			validate: false
		});

		expect(unvalidatedResult).toEqual(validatedResult);
		expect(validatedResult).toEqual(defaultResult);
	});

	it('skips validateLayoutResult when validate is false', () => {
		const duplicateIds = [element(1), element(1)];
		expect(() => calculateLayout(620, duplicateIds, {
			mode: 'masonry',
			gap: 10,
			padding: 12,
			validate: true
		})).toThrow(/aparece más de una vez/);

		const unvalidated = calculateLayout(620, duplicateIds, {
			mode: 'masonry',
			gap: 10,
			padding: 12,
			validate: false
		});
		expect(unvalidated.blocks).toHaveLength(2);
	});

	it('detects overlaps and gap violations with sweep line regardless of block order', () => {
		const a = element(1, { minWidth: 100 });
		const b = element(2, { minWidth: 100 });
		const c = element(3, { minWidth: 100 });
		const d = element(4, { minWidth: 100 });
		const options = { mode: 'masonry' as const, gap: 10, padding: 12 };

		// Unsorted blocks: tall block `a` on left, `c` far below, `b` overlaps `a` on the right
		const unsortedBlocks = [
			{ id: c.id, element: c, x: 12, y: 400, width: 100, height: 100, measuredHeight: 100 },
			{ id: b.id, element: b, x: 80, y: 120, width: 100, height: 100, measuredHeight: 100 },
			{ id: a.id, element: a, x: 12, y: 12, width: 100, height: 200, measuredHeight: 200 }
		];
		expect(() => validateLayoutResult(400, [a, b, c], options, {
			contentHeight: 512,
			blocks: unsortedBlocks
		})).toThrow(/se solapan/);
		// Ensures sweep line sort did not mutate caller's array order
		expect(unsortedBlocks.map((block) => block.id)).toEqual([3, 2, 1]);

		// Horizontal gap violation between tall `a` (y=12..212) and lower `b` (y=150..250)
		expect(() => validateLayoutResult(400, [a, b, c], options, {
			contentHeight: 512,
			blocks: [
				{ id: c.id, element: c, x: 12, y: 400, width: 100, height: 100, measuredHeight: 100 },
				{ id: b.id, element: b, x: 121.5, y: 150, width: 100, height: 100, measuredHeight: 100 },
				{ id: a.id, element: a, x: 12, y: 12, width: 100, height: 200, measuredHeight: 200 }
			]
		})).toThrow(/gap horizontal/);

		// Vertical gap violation right below the gap - EPSILON threshold across unsorted blocks
		expect(() => validateLayoutResult(400, [a, b, c, d], options, {
			contentHeight: 512,
			blocks: [
				{ id: d.id, element: d, x: 12, y: 400, width: 100, height: 100, measuredHeight: 100 },
				{ id: c.id, element: c, x: 12, y: 121.999, width: 100, height: 100, measuredHeight: 100 },
				{ id: b.id, element: b, x: 150, y: 12, width: 100, height: 100, measuredHeight: 100 },
				{ id: a.id, element: a, x: 12, y: 12, width: 100, height: 100, measuredHeight: 100 }
			]
		})).toThrow(/gap vertical/);

		// Valid layout at exact gap boundary and with gap = 0
		expect(() => validateLayoutResult(400, [a, b, c], options, {
			contentHeight: 334,
			blocks: [
				{ id: c.id, element: c, x: 12, y: 222, width: 100, height: 100, measuredHeight: 100 },
				{ id: b.id, element: b, x: 122, y: 12, width: 100, height: 100, measuredHeight: 100 },
				{ id: a.id, element: a, x: 12, y: 12, width: 100, height: 100, measuredHeight: 100 }
			]
		})).not.toThrow();

		expect(() => validateLayoutResult(400, [a, b], { mode: 'masonry', gap: 0, padding: 12 }, {
			contentHeight: 224,
			blocks: [
				{ id: b.id, element: b, x: 12, y: 112, width: 100, height: 100, measuredHeight: 100 },
				{ id: a.id, element: a, x: 12, y: 12, width: 100, height: 100, measuredHeight: 100 }
			]
		})).not.toThrow();
	});
});

describe('calculateLayoutMetrics', () => {
	it('returns safe metrics for an empty layout', () => {
		for (const mode of modes) {
			const result = calculateLayout(600, [], { mode, gap: 10, padding: 12 });
			const metrics = calculateLayoutMetrics(
				600,
				result.blocks,
				result.contentHeight,
				12
			);

			expect(metrics.fillRatio).toBe(0);
			expect(metrics.stretchOverhead).toBe(0);
			expect(metrics.contentHeight).toBe(24);
		}
	});

	describe('layout presets', () => {
		it.each(layoutPresets)('$nombre creates independent element data', (preset) => {
			const first = preset.createElements();
			const second = preset.createElements();

			expect(first).not.toBe(second);
			expect(first).not.toEqual([]);
			expect(first[0]).not.toBe(second[0]);
		});

		it.each(layoutPresets)('$nombre satisfies every strategy and viewport', (preset) => {
			const viewports = [1000, 620, 360];

			for (const width of viewports) {
				for (const mode of modes) {
					const elements = preset.createElements();
					const result = calculateLayout(width, elements, {
						mode,
						gap: 10,
						padding: 12
					});

					expect(() => validateLayoutResult(
						width,
						elements,
						{ mode, gap: 10, padding: 12 },
						result
					)).not.toThrow();
				}
			}
		});
	});

	it('returns finite, bounded metrics for valid geometry', () => {
		const result = calculateLayout(620, [element(1), element(2)], {
			mode: 'flex-wrap',
			gap: 10,
			padding: 12
		});
		const metrics = calculateLayoutMetrics(
			620,
			result.blocks,
			result.contentHeight,
			12
		);

		expect(Number.isFinite(metrics.contentHeight)).toBe(true);
		expect(Number.isFinite(metrics.fillRatio)).toBe(true);
		expect(Number.isFinite(metrics.stretchOverhead)).toBe(true);
		expect(metrics.fillRatio).toBeGreaterThanOrEqual(0);
		expect(metrics.stretchOverhead).toBeGreaterThanOrEqual(0);
	});

	it('rejects invalid metric inputs', () => {
		expect(() => calculateLayoutMetrics(0, [], 100, 12)).toThrow(RangeError);
		expect(() => calculateLayoutMetrics(600, [], -1, 12)).toThrow(RangeError);
		expect(() => calculateLayoutMetrics(600, [], 100, -1)).toThrow(RangeError);
	});
});

import { describe, expect, it } from 'vitest';
import { calculateLayout, validateLayoutResult } from './calculateLayout';
import { calculateLayoutMetrics } from './metrics';
import type { LayoutElement, LayoutMode } from './types';

const element = (id: number, overrides: Partial<LayoutElement> = {}): LayoutElement => ({
	id,
	name: `Elemento ${id}`,
	minWidth: 100,
	areaMin: 10000,
	color: '#000',
	...overrides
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

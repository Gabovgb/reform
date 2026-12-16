import { describe, expect, it } from 'vitest';
import { layoutPresets } from '../demo/demoElements';
import { calculateLayout, validateLayoutResult } from './calculateLayout';
import {
	buildCanvasFontString,
	createTextCardElement,
	getResponsiveTextCardPadding,
	layoutPreparedText,
	prepareText
} from './textMeasure';
import type { LayoutElement, LayoutMode } from './types';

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

describe('pure text measurement', () => {
	it('prepares immutable segments and lays out identical lines on repeated calls', () => {
		const prepared = prepareText(
			'Wide WWW text-with-hyphen\nCJK 漢字 and emoji 😀',
			{ fontSize: 14, fontWeight: 600, lineHeight: 20 }
		);
		const first = layoutPreparedText(prepared, 92);
		const second = layoutPreparedText(prepared, 92);

		expect(prepared).toEqual(prepareText(
			'Wide WWW text-with-hyphen\nCJK 漢字 and emoji 😀',
			{ fontSize: 14, fontWeight: 600, lineHeight: 20 }
		));
		expect(Object.isFrozen(prepared)).toBe(true);
		expect(Object.isFrozen(prepared.segments)).toBe(true);
		expect(prepared.segments.every((segment) =>
			Object.isFrozen(segment) && Object.isFrozen(segment.glyphs)
		)).toBe(true);
		expect(first).toEqual(second);
		expect(first.lines.join('\n')).toContain('\n');
		expect(first.height).toBe(first.lineCount * prepared.lineHeight);
	});

	it('preserves explicit newline boundaries', () => {
		const prepared = prepareText('Primera linea\nSegunda linea', {
			fontSize: 14
		});

		expect(layoutPreparedText(prepared, 400).lines).toEqual([
			'Primera linea',
			'Segunda linea'
		]);
	});

	it('uses injected font metrics for segments and explicit newline layouts', () => {
		const calls: Array<{ text: string; font: string }> = [];
		const measureTextWidth = (text: string, font: string): number => {
			calls.push({ text, font });
			return text.length * 5;
		};
		const prepared = prepareText('AB\nC D', {
			fontSize: 10,
			fontWeight: 500,
			fontFamily: 'Arial',
			lineHeight: 11,
			measureTextWidth
		});

		expect(buildCanvasFontString({
			fontSize: 10,
			fontWeight: 500,
			fontFamily: 'Arial'
		})).toBe('500 10px Arial');
		expect(prepared.segments.map((segment) => ({
			text: segment.text,
			width: segment.width,
			hardBreak: segment.hardBreak
		}))).toEqual([
			{ text: 'AB', width: 10, hardBreak: false },
			{ text: '', width: 0, hardBreak: true },
			{ text: 'C', width: 5, hardBreak: false },
			{ text: 'D', width: 5, hardBreak: false }
		]);
		expect(prepared.minSegmentWidth).toBe(10);
		expect(calls.length).toBeGreaterThan(0);
		expect(calls.every((call) => call.font === '500 10px Arial')).toBe(true);

		const first = layoutPreparedText(prepared, 15);
		const second = layoutPreparedText(prepared, 15);
		expect(first).toEqual({
			lineCount: 2,
			lines: ['AB', 'C D'],
			height: 22
		});
		expect(second).toEqual(first);
	});

	it('preserves the deterministic estimated-width baseline without a callback', () => {
		const prepared = prepareText(
			'Wide WWW text-with-hyphen\nCJK 漢字 and emoji 😀',
			{ fontSize: 14, fontWeight: 600, lineHeight: 20 }
		);
		const layouts = [92, 48, 30].map((width) =>
			layoutPreparedText(prepared, width)
		);

		expect(prepared.minSegmentWidth).toBe(48.54528);
		expect(prepared.segments.map((segment) => segment.width)).toEqual([
			33.51936,
			39.0096,
			40.4544,
			36.697919999999996,
			48.54528,
			0,
			24.272640000000003,
			28.896,
			24.272640000000003,
			36.69792,
			14.448
		]);
		expect(layouts).toEqual([
			{
				lineCount: 5,
				lines: ['Wide WWW', 'text-with-', 'hyphen', 'CJK 漢字 and', 'emoji 😀'],
				height: 100
			},
			{
				lineCount: 11,
				lines: ['Wide', 'WWW', 'text-', 'with-', 'hyphe', 'n', 'CJK', '漢字', 'and', 'emoji', '😀'],
				height: 220
			},
			{
				lineCount: 16,
				lines: ['Wid', 'e', 'WW', 'W', 'tex', 't-', 'with', '-', 'hyp', 'hen', 'CJK', '漢字', 'and', 'emo', 'ji', '😀'],
				height: 320
			}
		]);
	});

	it('increases line count monotonically as available width shrinks', () => {
		const prepared = prepareText(
			'Comprender el contexto ayuda a ordenar las ideas sin perder detalles importantes. ' +
			'Cada palabra conserva su orden y los guiones ofrecen cortes adicionales.',
			{ fontSize: 15, lineHeight: 22 }
		);
		const widths = [420, 300, 210, 140, 80, 36];
		const layouts = widths.map((width) => layoutPreparedText(prepared, width));

		for (let index = 1; index < layouts.length; index++) {
			expect(layouts[index].lineCount).toBeGreaterThanOrEqual(
				layouts[index - 1].lineCount
			);
			expect(layouts[index].height).toBeGreaterThanOrEqual(
				layouts[index - 1].height
			);
		}
	});

	it('breaks long tokens at grapheme boundaries within the available width', () => {
		const prepared = prepareText('ABCDEFGHIJ cafe\u0301XYZ', {
			fontSize: 10,
			lineHeight: 12,
			measureTextWidth: (text) =>
				Array.from(new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(text))
					.length * 5
		});
		const layout = layoutPreparedText(prepared, 15);

		expect(layout.lines).toEqual(['ABC', 'DEF', 'GHI', 'J', 'caf', 'e\u0301XY', 'Z']);
		expect(layout.lines.every((line) =>
			Array.from(new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(line))
				.length * 5 <= 15
		)).toBe(true);
		expect(layout.lines.join('')).toContain('cafe\u0301XYZ');
	});

	it('derives a safe card minimum width and respects minHeight', () => {
		const card = createCard();
		expect(card.minWidth).toBeGreaterThanOrEqual(
			Math.max(
				card.textCard?.title.minSegmentWidth ?? 0,
				card.textCard?.body.minSegmentWidth ?? 0
			) + (card.textCard?.paddingX ?? 0) * 2
		);
		expect(card.measureHeight?.(400) ?? 0).toBeGreaterThanOrEqual(180);
	});

	it('keeps editorial-feed text measurable and wrapped at 50px', () => {
		const preset = layoutPresets.find((candidate) => candidate.id === 'editorial-feed');
		if (!preset) {
			throw new Error('falta el preset editorial-feed');
		}

		for (const element of preset.createElements()) {
			const card = element.textCard;
			if (!card || !element.measureHeight) {
				throw new Error(`la tarjeta textual ${element.name} no está preparada`);
			}
			const padding = getResponsiveTextCardPadding(card, 50);
			const innerWidth = Math.max(1, 50 - padding.paddingX * 2);
			const measuredHeight = element.measureHeight(50);
			const bodyLayout = layoutPreparedText(card.body, innerWidth);

			expect(Number.isFinite(measuredHeight)).toBe(true);
			expect(measuredHeight).toBeGreaterThan(0);
			expect(padding.paddingX).toBeLessThan(card.paddingX);
			expect(bodyLayout.lineCount).toBeGreaterThan(1);
			expect(bodyLayout.lines.join('').replace(/\s/gu, '')).toContain(
				card.body.segments[0]?.text ?? ''
			);
		}
	});

	it('keeps editorial-feed geometrically valid in every strategy and viewport', () => {
		const preset = layoutPresets.find((candidate) => candidate.id === 'editorial-feed');
		if (!preset) {
			throw new Error('falta el preset editorial-feed');
		}
		const viewports = [1000, 620, 360];

		for (const width of viewports) {
			for (const mode of modes) {
				const elements = preset.createElements();
				const options = { mode, gap: 3, padding: 12 };
				const result = calculateLayout(width, elements, options);
				expect(() => validateLayoutResult(width, elements, options, result)).not.toThrow();
			}
		}
	});

	it('keeps editorial-feed inside narrow viewports in every strategy', () => {
		const preset = layoutPresets.find((candidate) => candidate.id === 'editorial-feed');
		if (!preset) {
			throw new Error('falta el preset editorial-feed');
		}

		for (const width of [220, 260]) {
			for (const mode of modes) {
				const elements = preset.createElements();
				const options = { mode, gap: 3, padding: 12 };
				const result = calculateLayout(width, elements, options);

				expect(() => validateLayoutResult(width, elements, options, result)).not.toThrow();
				for (const block of result.blocks) {
					expect(block.x + block.width).toBeLessThanOrEqual(width - options.padding + 0.0001);
				}
			}
		}
	});

	it('measures a single undersized column at its exact usable width', () => {
		const usableWidth = 196;
		for (const mode of modes) {
			const measuredWidths: number[] = [];
			const element: LayoutElement = {
				id: 1,
				name: 'Bloque ancho',
				minWidth: 400,
				color: '#000',
				measureHeight: (width) => {
					measuredWidths.push(width);
					return 100;
				}
			};
			const result = calculateLayout(220, [element], {
				mode,
				gap: 3,
				padding: 12
			});

			expect(result.blocks[0].width).toBe(usableWidth);
			expect(measuredWidths).toContain(usableWidth);
		}
	});

	it('keeps editorial-feed valid across the full width and gap sweep', () => {
		const preset = layoutPresets.find((candidate) => candidate.id === 'editorial-feed');
		if (!preset) {
			throw new Error('falta el preset editorial-feed');
		}
		const elements = preset.createElements();

		for (const gap of [0, 3, 10]) {
			for (let width = 320; width <= 1300; width++) {
				for (const mode of modes) {
					const options = { mode, gap, padding: 12 };
					const result = calculateLayout(width, elements, options);
					expect(() => validateLayoutResult(
						width,
						elements,
						options,
						result
					)).not.toThrow();
				}
			}
		}
	}, 60_000);
});

function createCard(): LayoutElement {
	return createTextCardElement({
		id: 1,
		name: 'Card de prueba',
		color: '#000',
		title: 'Titulo',
		body: 'Contenido con palabras de distintas longitudes.',
		minHeight: 180,
		paddingX: 16
	});
}

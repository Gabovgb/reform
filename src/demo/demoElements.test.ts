import { describe, expect, it } from 'vitest';
import { layoutPresets } from './demoElements';
import { createProceduralMediaSvg } from './proceduralMedia';
import { calculateLayout, validateLayoutResult } from '../layout/calculateLayout';
import {
	getResponsiveTextCardPadding,
	layoutPreparedText
} from '../layout/textMeasure';
import type { LayoutMode } from '../layout/types';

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

describe('visual-masonry preset', () => {
	it('creates distinct deterministic SVG data URIs with intrinsic dimensions', () => {
		const preset = layoutPresets.find((candidate) => candidate.id === 'visual-masonry');
		if (!preset) {
			throw new Error('falta el preset visual-masonry');
		}

		const elements = preset.createElements();
		expect(elements).toHaveLength(16);
		expect(new Set(elements.map(({ media }) => media?.src)).size).toBe(16);

		for (const element of elements) {
			const media = element.media;
			if (!media) {
				throw new Error(`falta media en ${element.name}`);
			}
			const svg = decodeURIComponent(
				media.src.replace('data:image/svg+xml;utf8,', '')
			);
			const height = 1000;
			const width = Math.round(height * media.aspectRatio);

			expect(media.src.startsWith('data:image/svg+xml;utf8,')).toBe(true);
			expect(svg).toContain(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"`);
			expect(svg).toContain(media.alt.replace('Ilustracion procedural: ', ''));
			expect(media.aspectRatio).toBeGreaterThan(0);
		}

		expect(createProceduralMediaSvg({
			aspectRatio: 1,
			label: 'repetible',
			seed: 2,
			placeholderColor: '#123456'
		})).toBe(createProceduralMediaSvg({
			aspectRatio: 1,
			label: 'repetible',
			seed: 2,
			placeholderColor: '#123456'
		}));
	});

	it('keeps geometry valid in every strategy from 50px through 1300px', () => {
		const preset = layoutPresets.find((candidate) => candidate.id === 'visual-masonry');
		if (!preset) {
			throw new Error('falta el preset visual-masonry');
		}
		const elements = preset.createElements();

		for (let width = 50; width <= 1300; width++) {
			for (const mode of modes) {
				const options = { mode, gap: 3, padding: 12 };
				const result = calculateLayout(width, elements, options);

				expect(() => validateLayoutResult(
					width,
					elements,
					options,
					result
				)).not.toThrow();
			}
		}
	}, 60_000);

	it('uses aspect-ratio image heights in masonry and justified-row', () => {
		const preset = layoutPresets.find((candidate) => candidate.id === 'visual-masonry');
		if (!preset) {
			throw new Error('falta el preset visual-masonry');
		}
		const elements = preset.createElements();

		for (const mode of ['masonry', 'justified-row'] as const) {
			const result = calculateLayout(1000, elements, {
				mode,
				gap: 3,
				padding: 12
			});

			for (const block of result.blocks) {
				const media = block.element.media;
				if (!media) {
					throw new Error(`falta media en ${block.element.name}`);
				}
				const imageHeight = Math.round(block.width / media.aspectRatio);
				const textCard = block.element.textCard;
				let captionHeight = 0;

				if (textCard) {
					const responsivePadding = getResponsiveTextCardPadding(
						textCard,
						block.width
					);
					const innerWidth = Math.max(
						1,
						block.width - responsivePadding.paddingX * 2
					);
					const textBlocks = [
						textCard.title,
						textCard.body,
						...(textCard.meta ? [textCard.meta] : [])
					];
					captionHeight = responsivePadding.paddingY * 2 +
						textBlocks.reduce(
							(sum, text) => sum + layoutPreparedText(text, innerWidth).height,
							0
						) +
						textCard.blockGap * Math.max(0, textBlocks.length - 1);
				}

				expect(block.height).toBe(Math.ceil(imageHeight + captionHeight));
			}
		}
	});
});

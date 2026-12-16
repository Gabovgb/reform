import type { LayoutElement } from './types';

export type TextWidthMeasurer = (text: string, font: string) => number;

export interface TextMeasureOptions {
	fontSize: number;
	fontWeight?: number;
	fontFamily?: string;
	lineHeight?: number;
	measureTextWidth?: TextWidthMeasurer;
}

export interface PreparedTextGlyph {
	readonly text: string;
	readonly width: number;
}

export interface PreparedTextSegment {
	readonly text: string;
	readonly width: number;
	readonly separatorBefore: string;
	readonly separatorWidth: number;
	readonly glyphs: readonly PreparedTextGlyph[];
	readonly hardBreak: boolean;
}

export interface PreparedText {
	readonly fontSize: number;
	readonly fontWeight: number;
	readonly fontFamily: string;
	readonly lineHeight: number;
	readonly minSegmentWidth: number;
	readonly segments: readonly PreparedTextSegment[];
}

export interface PreparedTextLayout {
	lineCount: number;
	lines: string[];
	height: number;
}

export interface PreparedTextCard {
	title: PreparedText;
	body: PreparedText;
	meta?: PreparedText;
	paddingX: number;
	paddingY: number;
	blockGap: number;
}

export interface ResponsiveTextCardPadding {
	paddingX: number;
	paddingY: number;
}

export interface TextCardSpec {
	id: number;
	name: string;
	color: string;
	title: string;
	body: string;
	meta?: string;
	minWidth?: number;
	minHeight?: number;
	measureTextWidth?: TextWidthMeasurer;
	paddingX?: number;
	paddingY?: number;
	blockGap?: number;
	titleOptions?: TextMeasureOptions;
	bodyOptions?: TextMeasureOptions;
	metaOptions?: TextMeasureOptions;
}

export function getResponsiveTextCardPadding(
	textCard: Pick<PreparedTextCard, 'paddingX' | 'paddingY'>,
	width: number
): ResponsiveTextCardPadding {
	if (!Number.isFinite(width) || width < 0) {
		throw new RangeError('el ancho de la tarjeta debe ser finito y no negativo');
	}

	const scale = Math.min(1, width / 200);
	const scalePadding = (padding: number): number =>
		padding === 0
			? 0
			: Math.max(Math.min(2, padding), padding * scale);

	return {
		paddingX: scalePadding(textCard.paddingX),
		paddingY: scalePadding(textCard.paddingY)
	};
}

const NARROW_GLYPHS = new Set(['i', 'l', '1', '!', '|', '.', ',', ':', ';', '\'']);
const WIDE_GLYPHS = new Set(['W', 'M', '@', '%']);
const MARKS: readonly [number, number][] = [
	[0x0300, 0x036f],
	[0x1ab0, 0x1aff],
	[0x1dc0, 0x1dff],
	[0x20d0, 0x20ff],
	[0xfe20, 0xfe2f]
];

function splitGraphemes(text: string): string[] {
	return Array.from(
		new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(text),
		({ segment }) => segment
	);
}

function isInRanges(codePoint: number, ranges: readonly [number, number][]): boolean {
	return ranges.some(([start, end]) => codePoint >= start && codePoint <= end);
}

function glyphWidth(text: string, fontSize: number, fontWeight: number): number {
	const codePoint = text.codePointAt(0);
	if (
		codePoint === undefined ||
		isInRanges(codePoint, MARKS) ||
		codePoint === 0x200d ||
		(codePoint >= 0xfe00 && codePoint <= 0xfe0f) ||
		(codePoint >= 0x1f3fb && codePoint <= 0x1f3ff)
	) {
		return 0;
	}

	let emWidth: number;
	if (codePoint === 0x3000) {
		emWidth = 1;
	} else if (/\s/u.test(text)) {
		emWidth = text === '\t' ? 1.28 : 0.32;
	} else if (NARROW_GLYPHS.has(text)) {
		emWidth = 0.3;
	} else if (WIDE_GLYPHS.has(text)) {
		emWidth = 0.9;
	} else if (
		(codePoint >= 0x2e80 && codePoint <= 0x9fff) ||
		(codePoint >= 0xf900 && codePoint <= 0xfaff) ||
		(codePoint >= 0x20000 && codePoint <= 0x3ffff) ||
		(codePoint >= 0x1f000 && codePoint <= 0x1faff) ||
		(codePoint >= 0x2600 && codePoint <= 0x27bf)
	) {
		emWidth = 1;
	} else {
		emWidth = 0.56;
	}

	const weightFactor = 1 + ((fontWeight - 400) / 500) * 0.08;
	return fontSize * emWidth * weightFactor;
}

export function buildCanvasFontString(
	options: Pick<TextMeasureOptions, 'fontSize' | 'fontWeight' | 'fontFamily'>
): string {
	const fontWeight = options.fontWeight ?? 400;
	const fontFamily = options.fontFamily?.trim() || 'system-ui';
	if (!Number.isFinite(options.fontSize) || options.fontSize <= 0) {
		throw new RangeError('fontSize debe ser finito y positivo');
	}
	if (!Number.isInteger(fontWeight) || fontWeight < 100 || fontWeight > 900) {
		throw new RangeError('fontWeight debe ser un entero entre 100 y 900');
	}

	return `${fontWeight} ${options.fontSize}px ${fontFamily}`;
}

function validateOptions(options: TextMeasureOptions): {
	fontSize: number;
	fontWeight: number;
	fontFamily: string;
	lineHeight: number;
} {
	const fontSize = options.fontSize;
	const fontWeight = options.fontWeight ?? 400;
	const fontFamily = options.fontFamily?.trim() || 'system-ui';
	const lineHeight = options.lineHeight ?? fontSize * 1.4;

	if (!Number.isFinite(fontSize) || fontSize <= 0) {
		throw new RangeError('fontSize debe ser finito y positivo');
	}
	if (!Number.isInteger(fontWeight) || fontWeight < 100 || fontWeight > 900) {
		throw new RangeError('fontWeight debe ser un entero entre 100 y 900');
	}
	if (!Number.isFinite(lineHeight) || lineHeight <= 0) {
		throw new RangeError('lineHeight debe ser finito y positivo');
	}
	if (
		options.measureTextWidth !== undefined &&
		typeof options.measureTextWidth !== 'function'
	) {
		throw new TypeError('measureTextWidth debe ser una función');
	}

	return { fontSize, fontWeight, fontFamily, lineHeight };
}

export function prepareText(
	text: string,
	options: TextMeasureOptions
): PreparedText {
	const { fontSize, fontWeight, fontFamily, lineHeight } = validateOptions(options);
	const font = buildCanvasFontString({ fontSize, fontWeight, fontFamily });
	const measureWidth = (value: string): number => {
		const width = options.measureTextWidth
			? options.measureTextWidth(value, font)
			: glyphWidth(value, fontSize, fontWeight);
		if (!Number.isFinite(width) || width < 0) {
			throw new RangeError('measureTextWidth debe devolver un ancho finito no negativo');
		}
		return width;
	};
	const segments: PreparedTextSegment[] = [];
	let glyphs: PreparedTextGlyph[] = [];
	let separatorBefore = '';
	let separatorWidth = 0;
	let minSegmentWidth = 0;

	const flushSegment = (): void => {
		if (glyphs.length === 0) {
			return;
		}

		const segmentGlyphs = Object.freeze([...glyphs]);
		const segmentText = segmentGlyphs.map((glyph) => glyph.text).join('');
		const width = options.measureTextWidth
			? measureWidth(segmentText)
			: segmentGlyphs.reduce((sum, glyph) => sum + glyph.width, 0);
		segments.push(Object.freeze({
			text: segmentText,
			width,
			separatorBefore,
			separatorWidth,
			glyphs: segmentGlyphs,
			hardBreak: false
		}));
		minSegmentWidth = Math.max(minSegmentWidth, width);
		glyphs = [];
		separatorBefore = '';
		separatorWidth = 0;
	};

	const normalizedText = text.replace(/\r\n?/gu, '\n');
	for (const character of splitGraphemes(normalizedText)) {
		if (character === '\n') {
			flushSegment();
			segments.push(Object.freeze({
				text: '',
				width: 0,
				separatorBefore: '',
				separatorWidth: 0,
				glyphs: Object.freeze([]),
				hardBreak: true
			}));
			separatorBefore = '';
			separatorWidth = 0;
			continue;
		}

		if (/\s/u.test(character)) {
			flushSegment();
			separatorBefore += character;
			separatorWidth = options.measureTextWidth
				? measureWidth(separatorBefore)
				: separatorWidth + measureWidth(character);
			continue;
		}

		glyphs.push(Object.freeze({
			text: character,
			width: measureWidth(character)
		}));
		if (character === '-') {
			flushSegment();
		}
	}
	flushSegment();

	return Object.freeze({
		fontSize,
		fontWeight,
		fontFamily,
		lineHeight,
		minSegmentWidth,
		segments: Object.freeze(segments)
	});
}

export function layoutPreparedText(
	prepared: PreparedText,
	availableWidth: number
): PreparedTextLayout {
	if (!Number.isFinite(availableWidth) || availableWidth <= 0) {
		throw new RangeError('availableWidth debe ser finito y positivo');
	}

	const lines: string[] = [];
	let currentLine = '';
	let currentWidth = 0;

	for (const segment of prepared.segments) {
		if (segment.hardBreak) {
			lines.push(currentLine);
			currentLine = '';
			currentWidth = 0;
			continue;
		}

		const separator = currentLine.length > 0 ? segment.separatorBefore : '';
		const separatorWidth = currentLine.length > 0 ? segment.separatorWidth : 0;
		if (
			currentLine.length > 0 &&
			currentWidth + separatorWidth + segment.width > availableWidth
		) {
			lines.push(currentLine);
			currentLine = '';
			currentWidth = 0;
		} else if (separator.length > 0) {
			currentLine += separator;
			currentWidth += separatorWidth;
		}

		for (const glyph of segment.glyphs) {
			if (currentLine.length > 0 && currentWidth + glyph.width > availableWidth) {
				lines.push(currentLine);
				currentLine = '';
				currentWidth = 0;
			}
			currentLine += glyph.text;
			currentWidth += glyph.width;
		}
	}

	lines.push(currentLine);
	return {
		lineCount: lines.length,
		lines,
		height: Math.max(1, lines.length) * prepared.lineHeight
	};
}

function validateNonNegative(name: string, value: number): void {
	if (!Number.isFinite(value) || value < 0) {
		throw new RangeError(`${name} debe ser finito y no negativo`);
	}
}

function contentHeight(prepared: PreparedText, innerWidth: number): number {
	return layoutPreparedText(prepared, innerWidth).height;
}

export function createTextCardElement(spec: TextCardSpec): LayoutElement {
	const paddingX = spec.paddingX ?? 16;
	const paddingY = spec.paddingY ?? 14;
	const blockGap = spec.blockGap ?? 8;
	validateNonNegative('paddingX', paddingX);
	validateNonNegative('paddingY', paddingY);
	validateNonNegative('blockGap', blockGap);
	if (spec.minWidth !== undefined) {
		if (!Number.isFinite(spec.minWidth) || spec.minWidth <= 0) {
			throw new RangeError('minWidth debe ser finito y positivo');
		}
	}
	if (spec.minHeight !== undefined) {
		validateNonNegative('minHeight', spec.minHeight);
	}

	const title = prepareText(spec.title, {
		fontSize: 18,
		fontWeight: 700,
		lineHeight: 24,
		...spec.titleOptions,
		measureTextWidth: spec.titleOptions?.measureTextWidth ?? spec.measureTextWidth
	});
	const body = prepareText(spec.body, {
		fontSize: 14,
		fontWeight: 400,
		lineHeight: 20,
		...spec.bodyOptions,
		measureTextWidth: spec.bodyOptions?.measureTextWidth ?? spec.measureTextWidth
	});
	const meta = spec.meta === undefined
		? undefined
		: prepareText(spec.meta, {
			fontSize: 11,
			fontWeight: 500,
			lineHeight: 15,
			...spec.metaOptions,
			measureTextWidth: spec.metaOptions?.measureTextWidth ?? spec.measureTextWidth
		});
	const textCard: PreparedTextCard = Object.freeze({
		title,
		body,
		...(meta ? { meta } : {}),
		paddingX,
		paddingY,
		blockGap
	});
	const preparedBlocks = [title, body, ...(meta ? [meta] : [])];
	const minSegmentWidth = Math.max(
		0,
		...preparedBlocks.map((prepared) => prepared.minSegmentWidth)
	);
	const minWidth = Math.max(
		spec.minWidth ?? 0,
		minSegmentWidth + paddingX * 2,
		32 + paddingX * 2
	);
	const minHeight = spec.minHeight ?? 0;

	return {
		id: spec.id,
		name: spec.name,
		color: spec.color,
		minWidth,
		minHeight,
		textCard,
		measureHeight: (width: number): number => {
			const responsivePadding = getResponsiveTextCardPadding(textCard, width);
			const innerWidth = Math.max(1, width - responsivePadding.paddingX * 2);
			const blocksHeight = preparedBlocks.reduce(
				(sum, prepared) => sum + contentHeight(prepared, innerWidth),
				0
			);
			const gapsHeight = blockGap * Math.max(0, preparedBlocks.length - 1);
			return Math.max(
				minHeight,
				responsivePadding.paddingY * 2 + blocksHeight + gapsHeight
			);
		}
	};
}

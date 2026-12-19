import type { PreparedTextCard } from './textMeasure';

export type LayoutMode =
	| 'masonry'
	| 'flex-wrap'
	| 'justified-row'
	| 'bento'
	| 'intrinsic-grid'
	| 'switcher'
	| 'asymmetric-split'
	| 'cluster';

interface LayoutElementBase {
	id: string | number;
	name: string;
	minWidth: number;
	color: string;
	isList?: boolean;
	minHeight?: number;
	textCard?: PreparedTextCard;
	media?: {
		aspectRatio: number;
		src: string;
		alt: string;
		placeholderColor: string;
	};
}

export type LayoutElement = LayoutElementBase & {
	aspectRatio?: number;
	fixedHeight?: number;
	measureHeight?: (width: number) => number;
	areaMin?: number;
};

export interface LayoutBlock {
	id: LayoutElement['id'];
	element: LayoutElement;
	x: number;
	y: number;
	width: number;
	height: number;
	measuredHeight: number;
}

export interface LayoutResult {
	blocks: LayoutBlock[];
	contentHeight: number;
}

export interface LayoutOptions {
	mode: LayoutMode;
	gap: number;
	padding: number;
	validate?: boolean;
}

export interface LayoutMetrics {
	contentHeight: number;
	fillRatio: number;
	stretchOverhead: number;
	meanCenterDisplacement: number | null;
}

export function isLayoutMode(value: string): value is LayoutMode {
	return value === 'masonry' ||
		value === 'flex-wrap' ||
		value === 'justified-row' ||
		value === 'bento' ||
		value === 'intrinsic-grid' ||
		value === 'switcher' ||
		value === 'asymmetric-split' ||
		value === 'cluster';
}

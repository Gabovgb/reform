export type LayoutMode = 'masonry' | 'rows-intrinsic' | 'rows-stretch';

interface LayoutElementBase {
	id: number;
	name: string;
	minWidth: number;
	weight: number;
	color: string;
	isList?: boolean;
	minHeight?: number;
}

export type LayoutElement = LayoutElementBase & (
	| { measureHeight: (width: number) => number; areaMin?: number }
	| { measureHeight?: undefined; areaMin: number }
);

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
}

export interface LayoutMetrics {
	contentHeight: number;
	fillRatio: number;
	stretchOverhead: number;
	meanCenterDisplacement: number | null;
}

export function isLayoutMode(value: string): value is LayoutMode {
	return value === 'masonry' || value === 'rows-intrinsic' || value === 'rows-stretch';
}

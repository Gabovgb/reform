import type { LayoutElement, LayoutResult } from '../types';

interface MasonryOptions {
	gap: number;
	padding: number;
}

type MeasureHeight = (element: LayoutElement, width: number) => number;

export function calculateMasonryLayout(
	containerWidth: number,
	elements: LayoutElement[],
	{ gap, padding }: MasonryOptions,
	measureHeight: MeasureHeight
): LayoutResult {
	if (elements.length === 0) {
		return { blocks: [], contentHeight: padding * 2 };
	}

	const usableWidth = Math.max(1, containerWidth - padding * 2);
	const minColumnWidth = Math.min(...elements.map((element) => element.minWidth));
	const columnCount = Math.max(1, Math.floor((usableWidth + gap) / (minColumnWidth + gap)));
	const columnWidth = (usableWidth - gap * (columnCount - 1)) / columnCount;
	const columnBottoms = Array<number>(columnCount).fill(padding);
	const blocks = [];

	for (const element of elements) {
		const span = Math.min(
			columnCount,
			Math.max(1, Math.ceil((element.minWidth + gap) / (columnWidth + gap)))
		);
		const width = span * columnWidth + gap * (span - 1);
		let startColumn = 0;
		let y = Infinity;

		for (let start = 0; start <= columnCount - span; start++) {
			const candidateY = Math.max(...columnBottoms.slice(start, start + span));
			if (candidateY < y) {
				y = candidateY;
				startColumn = start;
			}
		}

		const height = measureHeight(element, width);
		blocks.push({
			id: element.id,
			element,
			x: padding + startColumn * (columnWidth + gap),
			y,
			width,
			height,
			measuredHeight: height
		});

		const nextBottom = y + height + gap;
		for (let column = startColumn; column < startColumn + span; column++) {
			columnBottoms[column] = nextBottom;
		}
	}

	const contentBottom = Math.max(...columnBottoms);
	return {
		blocks,
		contentHeight: contentBottom - gap + padding
	};
}

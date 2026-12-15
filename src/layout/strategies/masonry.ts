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
		const requiresFullRow = element.minWidth > columnWidth;
		const width = requiresFullRow ? usableWidth : columnWidth;
		let startColumn = 0;
		let y = Infinity;

		if (requiresFullRow) {
			y = Math.max(...columnBottoms);
		} else {
			for (let column = 0; column < columnCount; column++) {
				if (columnBottoms[column] < y) {
					y = columnBottoms[column];
					startColumn = column;
				}
			}
		}

		const height = measureHeight(element, width);
		blocks.push({
			id: element.id,
			element,
			x: requiresFullRow
				? padding
				: padding + startColumn * (columnWidth + gap),
			y,
			width,
			height,
			measuredHeight: height
		});

		const nextBottom = y + height + gap;
		if (requiresFullRow) {
			columnBottoms.fill(nextBottom);
		} else {
			columnBottoms[startColumn] = nextBottom;
		}
	}

	const contentBottom = blocks.reduce(
		(max, block) => Math.max(max, block.y + block.height),
		padding
	);
	return {
		blocks,
		contentHeight: contentBottom + padding
	};
}

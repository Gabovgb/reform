import type { LayoutBlock, LayoutElement, LayoutResult } from '../types';

interface ClusterOptions {
	gap: number;
	padding: number;
}

type MeasureHeight = (element: LayoutElement, width: number) => number;

export function calculateClusterLayout(
	containerWidth: number,
	elements: LayoutElement[],
	{ gap, padding }: ClusterOptions,
	measureHeight: MeasureHeight
): LayoutResult {
	if (elements.length === 0) {
		return { blocks: [], contentHeight: padding * 2 };
	}

	const usableWidth = Math.max(1, containerWidth - padding * 2);
	const usableRight = padding + usableWidth;
	const blocks: LayoutBlock[] = [];
	let cursorX = padding;
	let cursorY = padding;
	let rowHeight = 0;

	for (const element of elements) {
		const width = Math.min(element.minWidth, usableWidth);

		if (cursorX > padding && cursorX + width > usableRight) {
			cursorY += rowHeight + gap;
			cursorX = padding;
			rowHeight = 0;
		}

		const height = measureHeight(element, width);
		blocks.push({
			id: element.id,
			element,
			x: cursorX,
			y: cursorY,
			width,
			height,
			measuredHeight: height
		});

		rowHeight = Math.max(rowHeight, height);
		cursorX += width + gap;
	}

	const contentHeight = cursorY + rowHeight + padding;
	return { blocks, contentHeight };
}

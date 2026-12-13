import type { LayoutBlock, LayoutElement, LayoutResult } from '../types';

interface IntrinsicGridOptions {
	gap: number;
	padding: number;
}

type MeasureHeight = (element: LayoutElement, width: number) => number;

export function calculateIntrinsicGridLayout(
	containerWidth: number,
	elements: LayoutElement[],
	{ gap, padding }: IntrinsicGridOptions,
	measureHeight: MeasureHeight
): LayoutResult {
	if (elements.length === 0) {
		return { blocks: [], contentHeight: padding * 2 };
	}

	const usableWidth = Math.max(1, containerWidth - padding * 2);
	const mostDemandingWidth = Math.max(
		1,
		...elements.map((element) => Math.min(element.minWidth, usableWidth))
	);
	const columnCount = Math.max(
		1,
		Math.min(
			elements.length,
			Math.floor((usableWidth + gap) / (mostDemandingWidth + gap))
		)
	);
	const columnWidth = (usableWidth - gap * (columnCount - 1)) / columnCount;
	const blocks: LayoutBlock[] = [];
	let cursorY = padding;

	for (let start = 0; start < elements.length; start += columnCount) {
		const row = elements.slice(start, start + columnCount);
		const measuredElements = row.map((element) => {
			const width = columnWidth;
			return {
				element,
				width,
				measuredHeight: measureHeight(element, width)
			};
		});
		const rowHeight = Math.max(
			...measuredElements.map(({ measuredHeight }) => measuredHeight)
		);

		measuredElements.forEach(({ element, width, measuredHeight }, column) => {
			blocks.push({
				id: element.id,
				element,
				x: padding + column * (columnWidth + gap),
				y: cursorY,
				width,
				height: rowHeight,
				measuredHeight
			});
		});

		cursorY += rowHeight + gap;
	}

	const contentHeight = cursorY - gap + padding;
	return { blocks, contentHeight };
}

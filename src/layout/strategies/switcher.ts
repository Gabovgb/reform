import type { LayoutElement, LayoutResult } from '../types';

interface SwitcherOptions {
	gap: number;
	padding: number;
}

type MeasureHeight = (element: LayoutElement, width: number) => number;

export function calculateSwitcherLayout(
	containerWidth: number,
	elements: LayoutElement[],
	{ gap, padding }: SwitcherOptions,
	measureHeight: MeasureHeight
): LayoutResult {
	if (elements.length === 0) {
		return { blocks: [], contentHeight: padding * 2 };
	}

	const usableWidth = Math.max(1, containerWidth - padding * 2);
	const clampedMinWidths = elements.map((element) =>
		Math.min(element.minWidth, usableWidth)
	);
	const requiredWidth = clampedMinWidths.reduce(
		(sum, width) => sum + width,
		0
	) + gap * (elements.length - 1);

	if (requiredWidth <= usableWidth) {
		const totalMinWidth = clampedMinWidths.reduce(
			(sum, width) => sum + width,
			0
		);
		const extraWidth = usableWidth - totalMinWidth - gap * (elements.length - 1);
		const widths = clampedMinWidths.map((minWidth) =>
			minWidth + (totalMinWidth > 0
				? (extraWidth * minWidth) / totalMinWidth
				: extraWidth / elements.length)
		);
		const measuredElements = elements.map((element, index) => ({
			element,
			width: widths[index],
			measuredHeight: measureHeight(element, widths[index])
		}));
		const rowHeight = Math.max(
			...measuredElements.map(({ measuredHeight }) => measuredHeight)
		);
		let cursorX = padding;
		const blocks = measuredElements.map(({ element, width, measuredHeight }) => {
			const block = {
				id: element.id,
				element,
				x: cursorX,
				y: padding,
				width,
				height: rowHeight,
				measuredHeight
			};
			cursorX += width + gap;
			return block;
		});

		return {
			blocks,
			contentHeight: rowHeight + padding * 2
		};
	}

	let cursorY = padding;
	const blocks = elements.map((element) => {
		const height = measureHeight(element, usableWidth);
		const block = {
			id: element.id,
			element,
			x: padding,
			y: cursorY,
			width: usableWidth,
			height,
			measuredHeight: height
		};
		cursorY += height + gap;
		return block;
	});

	return {
		blocks,
		contentHeight: cursorY - gap + padding
	};
}

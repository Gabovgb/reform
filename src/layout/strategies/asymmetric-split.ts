import type { LayoutBlock, LayoutElement, LayoutResult } from '../types';

interface AsymmetricSplitOptions {
	gap: number;
	padding: number;
}

type MeasureHeight = (element: LayoutElement, width: number) => number;

export function calculateAsymmetricSplitLayout(
	containerWidth: number,
	elements: LayoutElement[],
	{ gap, padding }: AsymmetricSplitOptions,
	measureHeight: MeasureHeight
): LayoutResult {
	if (elements.length === 0) {
		return { blocks: [], contentHeight: padding * 2 };
	}

	const usableWidth = Math.max(1, containerWidth - padding * 2);

	if (elements.length === 1) {
		const element = elements[0];
		const width = usableWidth;
		const height = measureHeight(element, width);
		return {
			blocks: [{
				id: element.id,
				element,
				x: padding,
				y: padding,
				width,
				height,
				measuredHeight: height
			}],
			contentHeight: height + padding * 2
		};
	}

	const primary = elements[0];
	const secondary = elements[1];
	const primaryMinimum = Math.min(primary.minWidth, usableWidth);
	const secondaryMinimum = Math.min(secondary.minWidth, usableWidth);
	const primaryWidth = usableWidth * 0.65;
	const secondaryWidth = usableWidth - primaryWidth - gap;
	const canSplit = primaryWidth >= primaryMinimum &&
		secondaryWidth >= secondaryMinimum &&
		primaryMinimum + gap + secondaryMinimum <= usableWidth;

	const blocks: LayoutBlock[] = [];
	let cursorY = padding;

	if (canSplit) {
		const primaryHeight = measureHeight(primary, primaryWidth);
		const secondaryHeight = measureHeight(secondary, secondaryWidth);
		const rowHeight = Math.max(primaryHeight, secondaryHeight);

		blocks.push({
			id: primary.id,
			element: primary,
			x: padding,
			y: padding,
			width: primaryWidth,
			height: rowHeight,
			measuredHeight: primaryHeight
		});
		blocks.push({
			id: secondary.id,
			element: secondary,
			x: padding + primaryWidth + gap,
			y: padding,
			width: secondaryWidth,
			height: rowHeight,
			measuredHeight: secondaryHeight
		});
		cursorY = padding + rowHeight + gap;
	} else {
		for (const element of elements.slice(0, 2)) {
			const height = measureHeight(element, usableWidth);
			blocks.push({
				id: element.id,
				element,
				x: padding,
				y: cursorY,
				width: usableWidth,
				height,
				measuredHeight: height
			});
			cursorY += height + gap;
		}
	}

	for (const element of elements.slice(canSplit ? 2 : 2)) {
		const height = measureHeight(element, usableWidth);
		blocks.push({
			id: element.id,
			element,
			x: padding,
			y: cursorY,
			width: usableWidth,
			height,
			measuredHeight: height
		});
		cursorY += height + gap;
	}

	const contentHeight = blocks.length === 0
		? padding * 2
		: cursorY - gap + padding;
	return { blocks, contentHeight };
}

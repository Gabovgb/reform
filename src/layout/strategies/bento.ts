import type { LayoutElement, LayoutResult } from '../types';

interface BentoOptions {
	gap: number;
	padding: number;
}

type MeasureHeight = (element: LayoutElement, width: number) => number;

const MAX_COLUMNS = 4;
const MIN_TRACK_WIDTH = 180;

export function calculateBentoLayout(
	containerWidth: number,
	elements: LayoutElement[],
	{ gap, padding }: BentoOptions,
	measureHeight: MeasureHeight
): LayoutResult {
	if (elements.length === 0) {
		return { blocks: [], contentHeight: padding * 2 };
	}

	const usableWidth = Math.max(0, containerWidth - padding * 2);
	if (usableWidth === 0) {
		throw new RangeError('Bento requiere ancho útil positivo para colocar bloques');
	}

	let columnCount = 1;
	for (let candidate = MAX_COLUMNS; candidate > 1; candidate--) {
		const candidateWidth = (
			usableWidth - (candidate - 1) * gap
		) / candidate;
		if (candidateWidth >= MIN_TRACK_WIDTH) {
			columnCount = candidate;
			break;
		}
	}

	const colWidth = (
		usableWidth - (columnCount - 1) * gap
	) / columnCount;
	const trackStride = colWidth + gap;
	const trackBottoms = Array<number>(columnCount).fill(padding);
	const blocks = [];

	for (const element of elements) {
		const colSpan = Math.min(
			columnCount,
			Math.max(
				1,
				Math.ceil((element.minWidth + gap) / trackStride)
			)
		);
		let startColumn = 0;
		let startY = Infinity;

		for (let column = 0; column <= columnCount - colSpan; column++) {
			const candidateY = Math.max(
				...trackBottoms.slice(column, column + colSpan)
			);
			if (candidateY < startY) {
				startColumn = column;
				startY = candidateY;
			}
		}

		const width = colSpan * colWidth + (colSpan - 1) * gap;
		const height = measureHeight(element, width);
		const x = padding + startColumn * trackStride;
		blocks.push({
			id: element.id,
			element,
			x,
			y: startY,
			width,
			height,
			measuredHeight: height
		});

		const nextBottom = startY + height + gap;
		for (
			let column = startColumn;
			column < startColumn + colSpan;
			column++
		) {
			trackBottoms[column] = nextBottom;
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

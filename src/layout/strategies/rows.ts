import type { LayoutBlock, LayoutElement, LayoutMode, LayoutResult } from '../types';

interface RowsOptions {
	mode: Extract<LayoutMode, 'flex-wrap' | 'justified-row'>;
	gap: number;
	padding: number;
}

type MeasureHeight = (element: LayoutElement, width: number) => number;

function distributeIntegers(total: number, shares: number[]): number[] {
	if (total <= 0 || shares.length === 0) {
		return shares.map(() => 0);
	}

	const totalShares = shares.reduce((sum, share) => sum + share, 0);
	if (!Number.isFinite(totalShares) || totalShares <= 0) {
		throw new RangeError('la suma de repartos de la fila debe ser finita y positiva');
	}

	const exactShares = shares.map((share) => (share / totalShares) * total);
	const integers = exactShares.map(Math.floor);
	const remainder = total - integers.reduce((sum, integer) => sum + integer, 0);
	const remainderOrder = exactShares
		.map((share, index) => ({ index, fraction: share - integers[index] }))
		.sort((a, b) => (b.fraction - a.fraction) || (a.index - b.index));

	for (let index = 0; index < remainder; index++) {
		integers[remainderOrder[index].index] += 1;
	}

	return integers;
}

interface JustifiedElement {
	element: LayoutElement;
	aspectRatio: number;
	baseHeight: number;
}

function calculateFlexWrapLayout(
	containerWidth: number,
	elements: LayoutElement[],
	{ gap, padding }: RowsOptions,
	measureHeight: MeasureHeight
): LayoutResult {
	const usableWidth = Math.max(1, containerWidth - padding * 2);
	const rows: LayoutElement[][] = [];
	let currentRow: LayoutElement[] = [];
	let currentMinWidth = 0;

	for (const element of elements) {
		const requiredGap = currentRow.length > 0 ? gap : 0;
		if (currentRow.length > 0 &&
			currentMinWidth + requiredGap + element.minWidth > usableWidth) {
			rows.push(currentRow);
			currentRow = [element];
			currentMinWidth = element.minWidth;
		} else {
			currentRow.push(element);
			currentMinWidth += requiredGap + element.minWidth;
		}
	}

	if (currentRow.length > 0) {
		rows.push(currentRow);
	}

	const blocks: LayoutBlock[] = [];
	let cursorY = padding;

	for (const row of rows) {
		const rowGaps = gap * (row.length - 1);
		const distributableWidth = usableWidth - rowGaps;
		const minWidths = row.map((element) => Math.min(element.minWidth, distributableWidth));
		const minWidthTotal = minWidths.reduce((sum, width) => sum + width, 0);
		const extraWidth = Math.max(0, distributableWidth - minWidthTotal);
		const extraWidths = Number.isInteger(extraWidth)
			? distributeIntegers(extraWidth, row.map(() => 1))
			: row.map(() => extraWidth / row.length);
		let assignedWidth = 0;
		let cursorX = padding;

		const measuredElements = row.map((element, index) => {
			const width = index === row.length - 1
				? distributableWidth - assignedWidth
				: minWidths[index] + extraWidths[index];
			assignedWidth += width;
			return { element, width, measuredHeight: measureHeight(element, width) };
		});
		const rowHeight = Math.max(...measuredElements.map(({ measuredHeight }) => measuredHeight));

		for (const { element, width, measuredHeight } of measuredElements) {
			blocks.push({
				id: element.id,
				element,
				x: cursorX,
				y: cursorY,
				width,
				height: measuredHeight,
				measuredHeight
			});
			cursorX += width + gap;
		}

		cursorY += rowHeight + gap;
	}

	const contentHeight = rows.length === 0
		? padding * 2
		: cursorY - gap + padding;

	return { blocks, contentHeight };
}

function median(values: number[]): number {
	const middle = Math.floor(values.length / 2);
	const sorted = [...values].sort((a, b) => a - b);
	return sorted.length % 2 === 0
		? (sorted[middle - 1] + sorted[middle]) / 2
		: sorted[middle];
}

function calculateJustifiedRowLayout(
	containerWidth: number,
	elements: LayoutElement[],
	{ gap, padding }: RowsOptions,
	measureHeight: MeasureHeight
): LayoutResult {
	if (elements.length === 0) {
		return { blocks: [], contentHeight: padding * 2 };
	}

	const usableWidth = Math.max(1, containerWidth - padding * 2);
	const justifiedElements: JustifiedElement[] = elements.map((element) => {
		const baseHeight = measureHeight(element, Math.min(element.minWidth, usableWidth));
		return {
			element,
			baseHeight,
			aspectRatio: element.minWidth / Math.max(1, baseHeight)
		};
	});
	const targetHeight = median(justifiedElements.map(({ baseHeight }) => baseHeight));
	const blocks: LayoutBlock[] = [];
	let cursorY = padding;
	let elementIndex = 0;

	while (elementIndex < justifiedElements.length) {
		const row: JustifiedElement[] = [];
		let aspectRatioTotal = 0;
		let rowHeight = 0;

		while (elementIndex < justifiedElements.length) {
			const next = justifiedElements[elementIndex];
			const candidateRow = [...row, next];
			const candidateAspectRatioTotal = aspectRatioTotal + next.aspectRatio;
			const candidateWidth = usableWidth - gap * (candidateRow.length - 1);
			const candidateHeight = candidateWidth / candidateAspectRatioTotal;
			const respectsMinimums = candidateRow.every(({ element, aspectRatio }) =>
				candidateHeight * aspectRatio >=
					Math.min(element.minWidth, usableWidth) - 0.0001
			);

			if (!respectsMinimums && row.length > 0) {
				break;
			}

			if (row.length === 0) {
				row.push(next);
				aspectRatioTotal = candidateAspectRatioTotal;
				rowHeight = candidateHeight;
				elementIndex++;
				if (rowHeight <= targetHeight) {
					break;
				}
				continue;
			}

			if (candidateHeight <= targetHeight) {
				if (Math.abs(candidateHeight - targetHeight) <=
					Math.abs(rowHeight - targetHeight)) {
					row.push(next);
					aspectRatioTotal = candidateAspectRatioTotal;
					rowHeight = candidateHeight;
					elementIndex++;
				}
				break;
			}

			row.push(next);
			aspectRatioTotal = candidateAspectRatioTotal;
			rowHeight = candidateHeight;
			elementIndex++;
		}

		const distributableWidth = usableWidth - gap * (row.length - 1);
		rowHeight = distributableWidth / aspectRatioTotal;
		let assignedWidth = 0;
		let cursorX = padding;
		let rowMeasuredHeight = 0;

		row.forEach(({ element, aspectRatio }, index) => {
			const width = index === row.length - 1
				? distributableWidth - assignedWidth
				: rowHeight * aspectRatio;
			const measuredHeight = measureHeight(element, width);
			blocks.push({
				id: element.id,
				element,
				x: cursorX,
				y: cursorY,
				width,
				height: measuredHeight,
				measuredHeight
			});
			assignedWidth += width;
			cursorX += width + gap;
			rowMeasuredHeight = Math.max(rowMeasuredHeight, measuredHeight);
		});

		cursorY += rowMeasuredHeight + gap;
	}

	return {
		blocks,
		contentHeight: cursorY - gap + padding
	};
}

export function calculateRowsLayout(
	containerWidth: number,
	elements: LayoutElement[],
	options: RowsOptions,
	measureHeight: MeasureHeight
): LayoutResult {
	return options.mode === 'justified-row'
		? calculateJustifiedRowLayout(containerWidth, elements, options, measureHeight)
		: calculateFlexWrapLayout(containerWidth, elements, options, measureHeight);
}

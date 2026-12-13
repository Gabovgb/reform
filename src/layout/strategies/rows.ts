import type { LayoutElement, LayoutMode, LayoutResult } from '../types';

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

export function calculateRowsLayout(
	containerWidth: number,
	elements: LayoutElement[],
	{ mode, gap, padding }: RowsOptions,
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

	const blocks = [];
	let cursorY = padding;

	for (const row of rows) {
		const rowGaps = gap * (row.length - 1);
		const distributableWidth = usableWidth - rowGaps;
		const minWidths = row.map((element) => Math.min(element.minWidth, distributableWidth));
		const minWidthTotal = minWidths.reduce((sum, width) => sum + width, 0);
		const extraWidth = Math.max(0, distributableWidth - minWidthTotal);
		const extraWidths = distributeIntegers(
			extraWidth,
			row.map(() => 1)
		);
		let cursorX = padding;

		const measuredElements = row.map((element, index) => {
			const width = minWidths[index] + extraWidths[index];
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
				height: mode === 'justified-row' ? rowHeight : measuredHeight,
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

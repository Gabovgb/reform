import type { LayoutElement, LayoutMode, LayoutResult } from '../types';

interface RowsOptions {
	mode: Extract<LayoutMode, 'rows-intrinsic' | 'rows-stretch'>;
	gap: number;
	padding: number;
}

type MeasureHeight = (element: LayoutElement, width: number) => number;

function distributeIntegers(total: number, weights: number[]): number[] {
	if (total <= 0 || weights.length === 0) {
		return weights.map(() => 0);
	}

	const totalWeight = weights.reduce((sum, weight) => sum + weight, 0);
	if (!Number.isFinite(totalWeight) || totalWeight <= 0) {
		throw new RangeError('la suma de pesos de la fila debe ser finita y positiva');
	}

	const exactShares = weights.map((weight) => (weight / totalWeight) * total);
	const shares = exactShares.map(Math.floor);
	const remainder = total - shares.reduce((sum, share) => sum + share, 0);
	const remainderOrder = exactShares
		.map((share, index) => ({ index, fraction: share - shares[index] }))
		.sort((a, b) => (b.fraction - a.fraction) || (a.index - b.index));

	for (let index = 0; index < remainder; index++) {
		shares[remainderOrder[index].index] += 1;
	}

	return shares;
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
		const extraWidths = distributeIntegers(extraWidth, row.map((element) => element.weight));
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
				height: mode === 'rows-stretch' ? rowHeight : measuredHeight,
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

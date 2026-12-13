import type { LayoutElement, LayoutResult } from '../types';

interface BentoOptions {
	gap: number;
	padding: number;
}

interface FreeRect {
	x: number;
	y: number;
	width: number;
	height: number;
}

type MeasureHeight = (element: LayoutElement, width: number) => number;

function estimateContainerHeight(
	elements: LayoutElement[],
	usableWidth: number,
	gap: number,
	padding: number,
	measureHeight: MeasureHeight
): number {
	const measured = elements.reduce((sum, element) => {
		const width = Math.min(Math.max(element.minWidth, 200), usableWidth);
		return sum + measureHeight(element, width);
	}, 0);
	return Math.max(
		padding * 2,
		Math.ceil(measured + gap * Math.max(0, elements.length - 1) + padding * 2)
	);
}

function pruneFreeRects(freeRects: FreeRect[]): FreeRect[] {
	return freeRects.filter((rect, index, rects) => {
		if (rect.width <= 0 || rect.height <= 0) {
			return false;
		}
		return !rects.some((other, otherIndex) => {
			if (index === otherIndex) {
				return false;
			}
			return other.width > rect.width &&
				other.height > rect.height &&
				other.x <= rect.x &&
				other.y <= rect.y &&
				other.x + other.width >= rect.x + rect.width &&
				other.y + other.height >= rect.y + rect.height;
		});
	});
}

export function calculateBentoLayout(
	containerWidth: number,
	elements: LayoutElement[],
	{ gap, padding }: BentoOptions,
	measureHeight: MeasureHeight
): LayoutResult {
	if (elements.length === 0) {
		return { blocks: [], contentHeight: padding * 2 };
	}

	const usableWidth = Math.max(1, containerWidth - padding * 2);
	const usableRight = padding + usableWidth;
	const ordered = elements.map((element) => ({ element }));

	const smallestMinWidths = [...elements]
		.map((element) => Math.min(element.minWidth, usableWidth))
		.sort((a, b) => a - b);
	const canFitTwoColumns = smallestMinWidths.length >= 2 &&
		smallestMinWidths[0] + gap + smallestMinWidths[1] <= usableWidth;

	if (!canFitTwoColumns) {
		let cursorY = padding;
		const blocks = [];

		for (const { element } of ordered) {
			const width = usableWidth;
			const height = measureHeight(element, width);
			blocks.push({
				id: element.id,
				element,
				x: padding,
				y: cursorY,
				width,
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

	const estimatedHeight = estimateContainerHeight(
		ordered.map(({ element }) => element),
		usableWidth,
		gap,
		padding,
		measureHeight
	);
	let freeRects: FreeRect[] = [{
		x: padding,
		y: padding,
		width: usableWidth,
		height: estimatedHeight - padding
	}];
	const blocks = [];
	let remaining = ordered.length;
	let cursorBottom = padding;

	for (const { element } of ordered) {
		const clampedMinWidth = Math.min(element.minWidth, usableWidth);
		const equalWidth = usableWidth / remaining;
		const desiredWidth = Math.min(
			usableWidth,
			Math.max(clampedMinWidth, equalWidth)
		);

		let candidateRect: FreeRect | null = null;
		let candidateWidth = 0;
		let candidateHeight = 0;

		for (const rect of freeRects) {
			if (rect.width < clampedMinWidth) {
				continue;
			}

			const width = Math.min(desiredWidth, rect.width);
			const height = measureHeight(element, width);
			if (rect.height < height) {
				continue;
			}

			if (!candidateRect ||
				rect.y < candidateRect.y ||
				(rect.y === candidateRect.y && rect.x < candidateRect.x) ||
				(rect.y === candidateRect.y &&
					rect.x === candidateRect.x &&
					rect.width < candidateRect.width)) {
				candidateRect = rect;
				candidateWidth = width;
				candidateHeight = height;
			}
		}

		if (!candidateRect) {
			const width = Math.min(desiredWidth, usableWidth);
			const height = measureHeight(element, width);
			candidateRect = {
				x: padding,
				y: cursorBottom,
				width,
				height
			};
			candidateWidth = width;
			candidateHeight = height;
		}

		const block = {
			id: element.id,
			element,
			x: candidateRect.x,
			y: candidateRect.y,
			width: candidateWidth,
			height: candidateHeight,
			measuredHeight: candidateHeight
		};
		blocks.push(block);

		cursorBottom = Math.max(cursorBottom, block.y + block.height + gap);
		remaining -= 1;

		const nextFreeRects: FreeRect[] = [];
		for (const rect of freeRects) {
			const left = block.x;
			const right = block.x + block.width;
			const top = block.y;
			const bottom = block.y + block.height;
			if (right <= rect.x || left >= rect.x + rect.width ||
				bottom <= rect.y || top >= rect.y + rect.height) {
				nextFreeRects.push(rect);
				continue;
			}

			const rightWidth = rect.x + rect.width - (right + gap);
			if (rightWidth > 0 &&
				right < rect.x + rect.width &&
				top < rect.y + rect.height) {
				nextFreeRects.push({
					x: right + gap,
					y: top,
					width: rightWidth,
					height: Math.max(0, bottom - top)
				});
			}

			const bottomHeight = rect.y + rect.height - (bottom + gap);
			if (bottomHeight > 0 &&
				bottom < rect.y + rect.height &&
				left < rect.x + rect.width) {
				nextFreeRects.push({
					x: rect.x,
					y: bottom + gap,
					width: rect.width,
					height: bottomHeight
				});
			}
		}

		freeRects = pruneFreeRects(nextFreeRects);
	}

	const rows = new Map<number, typeof blocks>();
	for (const block of blocks) {
		const row = Array.from(rows.entries())
			.find(([y]) => Math.abs(y - block.y) <= 0.0001);
		if (row) {
			row[1].push(block);
		} else {
			rows.set(block.y, [block]);
		}
	}

	for (const row of rows.values()) {
		row.sort((a, b) => a.x - b.x);
		const last = row[row.length - 1];
		const occupiedRight = last.x + last.width;
		if (occupiedRight < usableRight - 0.0001) {
			const extra = usableRight - occupiedRight;
			const rowWeight = row.length;
			let assignedExtra = 0;
			let cursorX = row[0].x;

			for (let index = 0; index < row.length; index++) {
				const block = row[index];
				const share = index === row.length - 1
					? extra - assignedExtra
					: Math.floor(
						extra * (1 / rowWeight)
					);
				block.x = cursorX;
				block.width += share;
				assignedExtra += share;
				cursorX += block.width + gap;
			}
		} else if (occupiedRight > usableRight + 0.0001) {
			let cursorX = row[0].x;
			for (const block of row) {
				block.x = cursorX;
				cursorX += block.width + gap;
			}
		}
	}

	const placed = [...blocks].sort((a, b) =>
		a.y - b.y || a.x - b.x || a.id - b.id
	);

	for (let index = 0; index < placed.length; index++) {
		const block = placed[index];

		for (let pass = 0; pass < placed.length * 2; pass++) {
			const blocker = placed
				.slice(0, index)
				.find((other) => (
					block.x < other.x + other.width &&
					other.x < block.x + block.width &&
					block.y < other.y + other.height &&
					other.y < block.y + block.height
				));

			if (!blocker) {
				break;
			}

			const rightCandidate = blocker.x + blocker.width + gap;
			if (rightCandidate + block.width <= usableRight) {
				block.x = rightCandidate;
				continue;
			}

			block.x = padding;
			block.y = Math.max(
				block.y,
				blocker.y + blocker.height + gap
			);
		}

		const availableWidth = usableRight - block.x;
		if (availableWidth < block.width) {
			block.width = Math.max(
				Math.min(block.element.minWidth, usableWidth),
				availableWidth
			);
		}
	}

	const bands = new Map<number, typeof blocks>();
	for (const block of blocks) {
		const band = Array.from(bands.entries())
			.find(([y]) => Math.abs(y - block.y) <= 0.0001);
		if (band) {
			band[1].push(block);
		} else {
			bands.set(block.y, [block]);
		}
	}

	for (const band of bands.values()) {
		const neighboringBlocks = band.filter((block) =>
			band.some((neighbor) =>
				neighbor.id !== block.id &&
				block.x < neighbor.x + neighbor.width &&
				neighbor.x < block.x + block.width &&
				Math.abs(block.y - neighbor.y) <= 0.0001
			)
		);
		if (neighboringBlocks.length === 0) {
			continue;
		}

		const bandBottom = Math.max(
			...band.map((block) => block.y + block.height)
		);
		for (const block of band) {
			block.height = Math.max(block.height, bandBottom - block.y);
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

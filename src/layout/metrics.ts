import type { LayoutBlock, LayoutMetrics } from './types';

export function calculateLayoutMetrics(
	containerWidth: number,
	blocks: LayoutBlock[],
	contentHeight: number,
	padding: number
): LayoutMetrics {
	if (!Number.isFinite(containerWidth) || containerWidth <= 0) {
		throw new RangeError('el ancho del contenedor debe ser finito y positivo');
	}
	if (!Number.isFinite(contentHeight) || contentHeight < 0) {
		throw new RangeError('contentHeight debe ser finita y no negativa');
	}
	if (!Number.isFinite(padding) || padding < 0) {
		throw new RangeError('padding debe ser finito y no negativo');
	}

	const effectivePadding = Math.min(
		padding,
		Math.max(0, (containerWidth - 1) / 2)
	);
	const usableWidth = Math.max(1, containerWidth - effectivePadding * 2);
	const usableHeight = Math.max(0, contentHeight - effectivePadding * 2);
	const blockArea = blocks.reduce(
		(sum, block) => sum + block.width * block.height,
		0
	);
	const measuredHeightTotal = blocks.reduce(
		(sum, block) => sum + block.measuredHeight,
		0
	);
	const extraHeight = blocks.reduce(
		(sum, block) => sum + (block.height - block.measuredHeight),
		0
	);
	const availableArea = usableWidth * usableHeight;

	return {
		contentHeight,
		fillRatio: availableArea > 0 ? blockArea / availableArea : 0,
		stretchOverhead: measuredHeightTotal > 0
			? Math.max(0, extraHeight / measuredHeightTotal)
			: 0,
		meanCenterDisplacement: null
	};
}

export function calculateMeanCenterDisplacement(
	previousBlocks: LayoutBlock[],
	currentBlocks: LayoutBlock[]
): number | null {
	const previousById = new Map(previousBlocks.map((block) => [block.id, block]));
	let totalDistance = 0;
	let matches = 0;

	for (const current of currentBlocks) {
		const previous = previousById.get(current.id);
		if (!previous) {
			continue;
		}

		const deltaX = (current.x + current.width / 2) - (previous.x + previous.width / 2);
		const deltaY = (current.y + current.height / 2) - (previous.y + previous.height / 2);
		totalDistance += Math.hypot(deltaX, deltaY);
		matches++;
	}

	return matches > 0 ? totalDistance / matches : null;
}

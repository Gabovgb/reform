import { calculateMasonryLayout } from './strategies/masonry';
import { calculateRowsLayout } from './strategies/rows';
import { calculateBentoLayout } from './strategies/bento';
import { calculateIntrinsicGridLayout } from './strategies/intrinsic-grid';
import { calculateSwitcherLayout } from './strategies/switcher';
import { calculateAsymmetricSplitLayout } from './strategies/asymmetric-split';
import { calculateClusterLayout } from './strategies/cluster';
import { resolveBlockHeight } from './sizing';
import type { LayoutBlock, LayoutElement, LayoutOptions, LayoutResult } from './types';

const EPSILON = 1e-4;

function getEffectivePadding(containerWidth: number, padding: number): number {
	return Math.min(padding, Math.max(0, (containerWidth - 1) / 2));
}

export function calculateLayout(
	containerWidth: number,
	elements: LayoutElement[],
	options: LayoutOptions
): LayoutResult {
	validateInput(containerWidth, elements, options);
	const effectiveOptions = {
		...options,
		padding: getEffectivePadding(containerWidth, options.padding)
	};

	const measureHeight = (element: LayoutElement, width: number): number => {
		const preferredHeight = resolveBlockHeight(element, width);
		const minHeight = element.minHeight ?? 0;

		if (!Number.isFinite(preferredHeight) || preferredHeight < 0 ||
			!Number.isFinite(minHeight) || minHeight < 0) {
			throw new RangeError(`altura medida inválida para el elemento ${element.id}`);
		}

		return Math.ceil(Math.max(minHeight, preferredHeight));
	};

	const result = effectiveOptions.mode === 'masonry'
		? calculateMasonryLayout(
			containerWidth,
			elements,
			effectiveOptions,
			measureHeight
		)
		: effectiveOptions.mode === 'bento'
			? calculateBentoLayout(
				containerWidth,
				elements,
				effectiveOptions,
				measureHeight
			)
			: effectiveOptions.mode === 'intrinsic-grid'
				? calculateIntrinsicGridLayout(
					containerWidth,
					elements,
					effectiveOptions,
					measureHeight
				)
				: effectiveOptions.mode === 'switcher'
					? calculateSwitcherLayout(
						containerWidth,
						elements,
						effectiveOptions,
						measureHeight
					)
					: effectiveOptions.mode === 'asymmetric-split'
						? calculateAsymmetricSplitLayout(
							containerWidth,
							elements,
							effectiveOptions,
							measureHeight
						)
						: effectiveOptions.mode === 'cluster'
							? calculateClusterLayout(
								containerWidth,
								elements,
								effectiveOptions,
								measureHeight
							)
							: calculateRowsLayout(
								containerWidth,
								elements,
								{
									mode: effectiveOptions.mode,
									gap: effectiveOptions.gap,
									padding: effectiveOptions.padding
								},
								measureHeight
							);

	if (options.validate !== false) {
		validateLayoutResult(containerWidth, elements, options, result);
	}
	return result;
}

function validateInput(
	containerWidth: number,
	elements: LayoutElement[],
	{ gap, padding, mode }: LayoutOptions
): void {
	if (!Number.isFinite(containerWidth) || containerWidth <= 0) {
		throw new RangeError('el ancho del contenedor debe ser finito y positivo');
	}
	if (!Number.isFinite(gap) || gap < 0) {
		throw new RangeError('gap debe ser un número finito no negativo');
	}
	if (!Number.isFinite(padding) || padding < 0) {
		throw new RangeError('padding debe ser un número finito no negativo');
	}
	if (mode !== 'masonry' &&
		mode !== 'flex-wrap' &&
		mode !== 'justified-row' &&
		mode !== 'bento' &&
		mode !== 'intrinsic-grid' &&
		mode !== 'switcher' &&
		mode !== 'asymmetric-split' &&
		mode !== 'cluster') {
		throw new RangeError(`estrategia de layout desconocida: ${mode}`);
	}

	for (const element of elements) {
		if (!Number.isFinite(element.minWidth) || element.minWidth <= 0) {
			throw new RangeError(`minWidth inválido para el elemento ${element.id}`);
		}
		if (element.minHeight !== undefined &&
			(!Number.isFinite(element.minHeight) || element.minHeight < 0)) {
			throw new RangeError(`minHeight inválido para el elemento ${element.id}`);
		}
		if (element.media !== undefined && (
			!Number.isFinite(element.media.aspectRatio) ||
			element.media.aspectRatio <= 0 ||
			typeof element.media.src !== 'string' ||
			typeof element.media.alt !== 'string' ||
			typeof element.media.placeholderColor !== 'string'
		)) {
			throw new RangeError(`media inválido para el elemento ${element.id}`);
		}
		const hasMeasureHeight = typeof element.measureHeight === 'function';
		const hasAreaMin = typeof element.areaMin === 'number' && Number.isFinite(element.areaMin) && element.areaMin > 0;
		const hasFixedHeight = typeof element.fixedHeight === 'number' && Number.isFinite(element.fixedHeight) && element.fixedHeight >= 0;
		const hasAspectRatio = typeof element.aspectRatio === 'number' && Number.isFinite(element.aspectRatio) && element.aspectRatio > 0;

		if (!hasMeasureHeight && !hasAreaMin && !hasFixedHeight && !hasAspectRatio) {
			throw new RangeError(`se requiere al menos uno de: measureHeight, areaMin, fixedHeight o aspectRatio para el elemento ${element.id}`);
		}

		if (element.measureHeight !== undefined && typeof element.measureHeight !== 'function') {
			throw new TypeError(`measureHeight debe ser una función para el elemento ${element.id}`);
		}
	}
}

export function validateLayoutResult(
	containerWidth: number,
	elements: LayoutElement[],
	{ gap, padding, mode }: LayoutOptions,
	result: LayoutResult
): void {
	const effectivePadding = getEffectivePadding(containerWidth, padding);
	if (!Number.isFinite(result.contentHeight) ||
		result.contentHeight < effectivePadding * 2) {
		throw new RangeError('contentHeight inválida');
	}
	if (result.blocks.length !== elements.length) {
		throw new RangeError('el layout debe contener exactamente un bloque por elemento');
	}

	const blockById = new Map<LayoutElement['id'], LayoutBlock>();
	const usableRight = containerWidth - effectivePadding;

	for (const block of result.blocks) {
		if (blockById.has(block.id)) {
			throw new RangeError(`el elemento ${block.id} aparece más de una vez`);
		}
		blockById.set(block.id, block);

		if (!Number.isFinite(block.x) || !Number.isFinite(block.y) ||
			!Number.isFinite(block.width) || !Number.isFinite(block.height) ||
			!Number.isFinite(block.measuredHeight)) {
			throw new RangeError(`geometría inválida para el elemento ${block.id}`);
		}
		if (block.x < effectivePadding - EPSILON ||
			block.y < effectivePadding - EPSILON ||
			block.width <= 0 || block.height < 0 || block.measuredHeight < 0) {
			throw new RangeError(`bloque fuera de las reglas básicas: ${block.id}`);
		}
		if (block.x + block.width > usableRight + EPSILON) {
			throw new RangeError(`bloque excede el ancho del contenedor: ${block.id}`);
		}
		if (block.y + block.height > result.contentHeight + EPSILON) {
			throw new RangeError(`bloque excede contentHeight: ${block.id}`);
		}
		if (block.height + EPSILON < block.measuredHeight) {
			throw new RangeError(`el bloque ${block.id} es más bajo que su altura medida`);
		}
		if (block.width + EPSILON < block.element.minWidth &&
			containerWidth - effectivePadding * 2 >= block.element.minWidth) {
			throw new RangeError(`el bloque ${block.id} viola su minWidth`);
		}
	}

	for (const element of elements) {
		if (!blockById.has(element.id)) {
			throw new RangeError(`falta el bloque del elemento ${element.id}`);
		}
	}

	const sortedBlocks = [...result.blocks].sort((a, b) => a.y - b.y);
	for (let i = 0; i < sortedBlocks.length; i++) {
		const a = sortedBlocks[i];
		for (let j = i + 1; j < sortedBlocks.length; j++) {
			const b = sortedBlocks[j];
			if (b.y >= a.y + a.height + gap - EPSILON) {
				break;
			}
			const overlapX = Math.min(a.x + a.width, b.x + b.width) -
				Math.max(a.x, b.x);
			const overlapY = Math.min(a.y + a.height, b.y + b.height) -
				Math.max(a.y, b.y);
			if (overlapX > EPSILON && overlapY > EPSILON) {
				throw new RangeError(`los bloques ${a.id} y ${b.id} se solapan`);
			}
			if (overlapY > EPSILON) {
				const horizontalGap = Math.max(
					a.x - (b.x + b.width),
					b.x - (a.x + a.width),
					0
				);
				if (horizontalGap < gap - EPSILON) {
					throw new RangeError(
						`el gap horizontal entre ${a.id} y ${b.id} es insuficiente`
					);
				}
			}
			if (overlapX > EPSILON) {
				const verticalGap = Math.max(
					a.y - (b.y + b.height),
					b.y - (a.y + a.height),
					0
				);
				if (verticalGap < gap - EPSILON) {
					throw new RangeError(
						`el gap vertical entre ${a.id} y ${b.id} es insuficiente`
					);
				}
			}
		}
	}

	if (gap < 0 || mode === undefined) {
		throw new RangeError('opciones de layout inválidas');
	}
}

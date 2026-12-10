import { calculateMasonryLayout } from './strategies/masonry';
import { calculateRowsLayout } from './strategies/rows';
import type { LayoutElement, LayoutOptions, LayoutResult } from './types';

export function calculateLayout(
	containerWidth: number,
	elements: LayoutElement[],
	options: LayoutOptions
): LayoutResult {
	validateInput(containerWidth, elements, options);

	const measureHeight = (element: LayoutElement, width: number): number => {
		const preferredHeight = element.measureHeight !== undefined
			? element.measureHeight(width)
			: element.areaMin / width;
		const minHeight = element.minHeight ?? 0;

		if (!Number.isFinite(preferredHeight) || preferredHeight < 0 ||
			!Number.isFinite(minHeight) || minHeight < 0) {
			throw new RangeError(`altura medida inválida para el elemento ${element.id}`);
		}

		return Math.ceil(Math.max(minHeight, preferredHeight));
	};

	if (options.mode === 'masonry') {
		return calculateMasonryLayout(
			containerWidth,
			elements,
			options,
			measureHeight
		);
	}

	return calculateRowsLayout(
		containerWidth,
		elements,
		{
			mode: options.mode,
			gap: options.gap,
			padding: options.padding
		},
		measureHeight
	);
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
	if (mode !== 'masonry' && mode !== 'rows-intrinsic' && mode !== 'rows-stretch') {
		throw new RangeError(`estrategia de layout desconocida: ${mode}`);
	}

	for (const element of elements) {
		if (!Number.isFinite(element.minWidth) || element.minWidth <= 0) {
			throw new RangeError(`minWidth inválido para el elemento ${element.id}`);
		}
		if (!Number.isFinite(element.weight) || element.weight <= 0) {
			throw new RangeError(`weight inválido para el elemento ${element.id}`);
		}
		if (element.minHeight !== undefined &&
			(!Number.isFinite(element.minHeight) || element.minHeight < 0)) {
			throw new RangeError(`minHeight inválido para el elemento ${element.id}`);
		}
		const measureHeight: unknown = element.measureHeight;
		if (measureHeight !== undefined) {
			if (typeof measureHeight !== 'function') {
				throw new TypeError(`measureHeight debe ser una función para el elemento ${element.id}`);
			}
		} else if (
			typeof element.areaMin !== 'number' ||
			!Number.isFinite(element.areaMin) ||
			element.areaMin <= 0
		) {
			throw new RangeError(`areaMin inválido o faltante para el elemento ${element.id}`);
		}
	}
}

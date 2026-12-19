import type { LayoutElement } from './types';

/**
 * Resuelve la altura de un elemento para un ancho dado, en orden de prioridad:
 * 1. `element.measureHeight(safeWidth)` si existe
 * 2. `element.fixedHeight` si está definido
 * 3. `safeWidth / element.aspectRatio` si `aspectRatio > 0`
 * 4. `element.areaMin / safeWidth` si `areaMin > 0`
 * 5. Fallback seguro: `safeWidth`
 *
 * Siempre acotado con `Math.max(1, ...)` y usando `safeWidth = Math.max(1, width)`.
 */
export function resolveBlockHeight(element: LayoutElement, width: number): number {
	const safeWidth = Math.max(1, width);

	if (element.measureHeight !== undefined) {
		return Math.max(1, element.measureHeight(safeWidth));
	}

	if (element.fixedHeight !== undefined) {
		return Math.max(1, element.fixedHeight);
	}

	if (element.aspectRatio !== undefined && element.aspectRatio > 0) {
		return Math.max(1, safeWidth / element.aspectRatio);
	}

	if (element.areaMin !== undefined && element.areaMin > 0) {
		return Math.max(1, element.areaMin / safeWidth);
	}

	return safeWidth;
}

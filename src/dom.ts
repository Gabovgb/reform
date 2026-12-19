import {
	calculateLayout,
	type LayoutElement,
	type LayoutOptions,
	type LayoutResult
} from './index';

type ObserveLayoutReturn = {
	update: (nextElements?: LayoutElement[], nextOptions?: LayoutOptions) => void;
	destroy: () => void;
};

/**
 * Observa cambios de tamaño en `container` con ResizeObserver y aplica
 * automáticamente el layout calculado por ReForm.
 *
 * - Guarda `lastWidth` para evitar re-renders innecesarios.
 * - Si `onUpdate` se pasa, se invoca con el `LayoutResult`.
 * - Si no, aplica `container.style.height` y posiciona hijos con
 *   `data-reform-id="${id}"` usando `width`, `height` y `transform`.
 *
 * Devuelve `{ update, destroy }` para actualizar elementos/opciones o limpiar el observer.
 */
export function observeLayout(
	container: HTMLElement,
	elements: LayoutElement[],
	options: LayoutOptions,
	onUpdate?: (result: LayoutResult) => void
): ObserveLayoutReturn {
	let lastWidth = -1;
	let currentElements = elements;
	let currentOptions = options;
	let observer: ResizeObserver | null = null;

	const applyLayout = (width: number): void => {
		const safeWidth = Math.floor(width);
		if (!Number.isFinite(safeWidth) || safeWidth <= 0) {
			return;
		}
		if (safeWidth === lastWidth) {
			return;
		}
		lastWidth = safeWidth;

		const result = calculateLayout(safeWidth, currentElements, currentOptions);

		if (onUpdate) {
			onUpdate(result);
			return;
		}

		container.style.height = `${result.contentHeight}px`;

		for (const block of result.blocks) {
			const child = container.querySelector(
				`[data-reform-id="${block.id}"]`
			) as HTMLElement | null;
			if (!child) {
				continue;
			}
			child.style.position = 'absolute';
			child.style.width = `${block.width}px`;
			child.style.height = `${block.height}px`;
			child.style.transform = `translate(${block.x}px, ${block.y}px)`;
			child.style.transformOrigin = '0 0';
		}
	};

	const start = (): void => {
		if (observer) {
			observer.disconnect();
		}
		observer = new ResizeObserver((entries) => {
			for (const entry of entries) {
				const width = Math.floor(entry.contentRect.width);
				applyLayout(width);
			}
		});
		observer.observe(container);
		// Medición inicial
		applyLayout(container.clientWidth);
	};

	start();

	return {
		update: (nextElements?, nextOptions?) => {
			if (nextElements) {
				currentElements = nextElements;
			}
			if (nextOptions) {
				currentOptions = nextOptions;
			}
			lastWidth = -1;
			applyLayout(container.clientWidth);
		},
		destroy: () => {
			if (observer) {
				observer.disconnect();
				observer = null;
			}
		}
	};
}

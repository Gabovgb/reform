import {
	calculateLayout,
	type LayoutElement,
	type LayoutOptions,
	type LayoutResult
} from './index';

export type ObserveLayoutOptions = LayoutOptions & {
	/**
	 * Si es `true`, mide automáticamente la altura real en el DOM (`scrollHeight`)
	 * de cualquier elemento que no defina `fixedHeight`, `aspectRatio` ni `measureHeight`.
	 */
	autoHeight?: boolean;
};

export type ObserveLayoutReturn = {
	update: (nextElements?: LayoutElement[], nextOptions?: ObserveLayoutOptions) => void;
	destroy: () => void;
};

function measureNodeHeight(node: HTMLElement, width: number): number {
	const prevWidth = node.style.width;
	const prevHeight = node.style.height;
	node.style.width = `${width}px`;
	node.style.height = 'auto';
	const measured = Math.ceil(node.scrollHeight);
	node.style.width = prevWidth;
	node.style.height = prevHeight;
	return measured;
}

/**
 * Observa cambios de tamaño en `container` con ResizeObserver y aplica
 * automáticamente el layout calculado por ReForm.
 *
 * - Guarda `lastWidth` para evitar re-renders innecesarios.
 * - Con `autoHeight: true`, inyecta `measureHeight` desde el DOM para los hijos
 *   `[data-reform-id="${id}"]` que no traigan `fixedHeight`, `aspectRatio` ni `measureHeight`.
 * - Si `onUpdate` se pasa, se invoca con el `LayoutResult`.
 * - Si no, aplica `container.style.height` y posiciona hijos con
 *   `data-reform-id="${id}"` usando `width`, `height` y `transform`.
 *
 * Devuelve `{ update, destroy }` para actualizar elementos/opciones o limpiar el observer.
 */
export function observeLayout(
	container: HTMLElement,
	elements: LayoutElement[],
	options: ObserveLayoutOptions,
	onUpdate?: (result: LayoutResult) => void
): ObserveLayoutReturn {
	let lastWidth = -1;
	let currentElements = elements;
	let currentOptions = options;
	let observer: ResizeObserver | null = null;

	const findChild = (id: LayoutElement['id']): HTMLElement | null =>
		container.querySelector(`[data-reform-id="${id}"]`) as HTMLElement | null;

	const resolveElements = (): LayoutElement[] => {
		const { autoHeight } = currentOptions;
		if (!autoHeight) {
			return currentElements;
		}

		return currentElements.map((el) => {
			if (
				el.measureHeight ||
				el.fixedHeight !== undefined ||
				el.aspectRatio !== undefined
			) {
				return el;
			}

			const child = findChild(el.id);
			if (!child) {
				return el;
			}

			return {
				...el,
				measureHeight: (width: number) => measureNodeHeight(child, width)
			};
		});
	};

	const applyLayout = (width: number): void => {
		const safeWidth = Math.floor(width);
		if (!Number.isFinite(safeWidth) || safeWidth <= 0) {
			return;
		}
		if (safeWidth === lastWidth) {
			return;
		}
		lastWidth = safeWidth;

		const { autoHeight: _autoHeight, ...layoutOptions } = currentOptions;
		const resolvedElements = resolveElements();
		const result = calculateLayout(safeWidth, resolvedElements, layoutOptions);

		if (onUpdate) {
			onUpdate(result);
			return;
		}

		container.style.height = `${result.contentHeight}px`;

		for (const block of result.blocks) {
			const child = findChild(block.id);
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
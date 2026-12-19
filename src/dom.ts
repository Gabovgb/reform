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

function escapeSelectorId(id: LayoutElement['id']): string {
	const raw = String(id);
	return typeof CSS !== 'undefined' && typeof CSS.escape === 'function'
		? CSS.escape(raw)
		: raw.replace(/"/g, '\\"');
}

/**
 * Observa cambios de tamaño en `container` con ResizeObserver (agrupados con
 * `requestAnimationFrame`), así como cambios de contenido e imágenes internas
 * cuando `autoHeight` está activo.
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
	let resizeObserver: ResizeObserver | null = null;
	let mutationObserver: MutationObserver | null = null;
	let rafId: number | null = null;
	let pendingWidth: number | null = null;

	const findChild = (id: LayoutElement['id']): HTMLElement | null =>
		container.querySelector(`[data-reform-id="${escapeSelectorId(id)}"]`) as HTMLElement | null;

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

	const scheduleLayout = (width: number, force = false): void => {
		if (force) {
			lastWidth = -1;
		}
		pendingWidth = width;
		if (rafId !== null) {
			return;
		}
		rafId = requestAnimationFrame(() => {
			rafId = null;
			if (pendingWidth !== null) {
				const w = pendingWidth;
				pendingWidth = null;
				applyLayout(w);
			}
		});
	};

	const handleChildLoad = (event: Event): void => {
		if (!currentOptions.autoHeight) return;
		const target = event.target as HTMLElement | null;
		if (target && (target.tagName === 'IMG' || target.tagName === 'VIDEO')) {
			scheduleLayout(container.clientWidth, true);
		}
	};

	const start = (): void => {
		if (resizeObserver) {
			resizeObserver.disconnect();
		}
		resizeObserver = new ResizeObserver((entries) => {
			const lastEntry = entries[entries.length - 1];
			if (!lastEntry) return;
			scheduleLayout(Math.floor(lastEntry.contentRect.width));
		});
		resizeObserver.observe(container);

		if (typeof MutationObserver !== 'undefined') {
			mutationObserver = new MutationObserver(() => {
				if (!currentOptions.autoHeight) return;
				scheduleLayout(container.clientWidth, true);
			});
			mutationObserver.observe(container, {
				childList: true,
				subtree: true,
				characterData: true
			});
		}

		container.addEventListener('load', handleChildLoad, true);

		// Medición inicial síncrona para evitar FOUC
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
			scheduleLayout(container.clientWidth, true);
		},
		destroy: () => {
			if (rafId !== null) {
				cancelAnimationFrame(rafId);
				rafId = null;
			}
			pendingWidth = null;
			if (resizeObserver) {
				resizeObserver.disconnect();
				resizeObserver = null;
			}
			if (mutationObserver) {
				mutationObserver.disconnect();
				mutationObserver = null;
			}
			container.removeEventListener('load', handleChildLoad, true);
		}
	};
}
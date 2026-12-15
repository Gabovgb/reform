import {
	createExtraElement,
	getLayoutPreset
} from '../demo/demoElements';
import { calculateLayout } from '../layout/calculateLayout';
import {
	calculateLayoutMetrics,
	calculateMeanCenterDisplacement
} from '../layout/metrics';
import { isLayoutMode } from '../layout/types';
import type {
	LayoutElement,
	LayoutMetrics,
	LayoutMode,
	LayoutResult
} from '../layout/types';
import { LayoutCanvasRenderer } from '../renderer/LayoutCanvasRenderer';

const CANVAS_PADDING = 12;
const ANIMATION_RATE = 15;
const LAYOUT_MODES: LayoutMode[] = [
	'masonry',
	'flex-wrap',
	'justified-row',
	'bento',
	'intrinsic-grid',
	'switcher',
	'asymmetric-split',
	'cluster'
];

type ResizeDirection = 'right' | 'bottom' | 'corner';

function requiredElement<T extends HTMLElement>(selector: string): T {
	const element = document.querySelector<T>(selector);
	if (!element) {
		throw new Error(`No se encontró el elemento requerido: ${selector}`);
	}
	return element;
}

function requiredChildElement<T extends HTMLElement>(parent: Element, selector: string): T {
	const element = parent.querySelector<T>(selector);
	if (!element) {
		throw new Error(`No se encontró el elemento requerido: ${selector}`);
	}
	return element;
}

function readLayoutMode(value: string): LayoutMode {
	if (!isLayoutMode(value)) {
		throw new RangeError(`estrategia de layout desconocida: ${value}`);
	}
	return value;
}

export function mountLayoutLab(): void {
	const canvas = requiredElement<HTMLCanvasElement>('#lienzo');
	const context = canvas.getContext('2d');
	if (!context) {
		throw new Error('No fue posible obtener el contexto 2D del canvas');
	}

	const strategySelector = requiredElement<HTMLSelectElement>('#layout-mode');
	const presetSelector = requiredElement<HTMLSelectElement>('#preset-mode');
	const layoutStatus = requiredElement<HTMLElement>('#layout-status');
	const presetDescription = requiredElement<HTMLElement>('#preset-description');
	const gapControl = requiredElement<HTMLInputElement>('#gap-control');
	const gapValue = requiredElement<HTMLOutputElement>('#gap-value');
	const renderer = new LayoutCanvasRenderer(context);

	let containerWidth = 1000;
	let containerHeight = 560;
	let gap = gapControl.valueAsNumber;
	let scrollY = 0;
	let maxScrollY = 0;
	let selectedMode = readLayoutMode(strategySelector.value);
	let dragging: ResizeDirection | null = null;
	let dragStartPointerX = 0;
	let dragStartPointerY = 0;
	let dragStartWidth = 0;
	let dragStartHeight = 0;
	let dragScaleX = 1;
	let dragScaleY = 1;
	let elements: LayoutElement[] = getLayoutPreset(presetSelector.value).createElements();
	let nextElementId = getNextElementId(elements);
	let layoutRevision = 0;
	let cachedSignature = '';
	let currentLayouts = new Map<LayoutMode, LayoutResult>();
	let currentMetrics = new Map<LayoutMode, LayoutMetrics>();
	let lastStatus = '';
	let previousFrameTime: number | null = null;

	function getNextElementId(currentElements: LayoutElement[]): number {
		return currentElements.reduce(
			(maximum, element) => Math.max(maximum, element.id),
			0
		);
	}

	function invalidateLayoutCache(): void {
		layoutRevision++;
	}

	function updateMetricsUI(): void {
		for (const mode of LAYOUT_MODES) {
			const card = requiredElement<HTMLElement>(`[data-layout-metrics="${mode}"]`);
			const metrics = currentMetrics.get(mode);
			if (!metrics) {
				continue;
			}

			card.classList.toggle('seleccionada', mode === selectedMode);
			requiredChildElement<HTMLElement>(card, '[data-metric="contentHeight"]').textContent =
				`${Math.round(metrics.contentHeight)} px`;
			requiredChildElement<HTMLElement>(card, '[data-metric="fillRatio"]').textContent =
				`${Math.round(metrics.fillRatio * 100)}%`;
			requiredChildElement<HTMLElement>(card, '[data-metric="stretchOverhead"]').textContent =
				`${Math.round(metrics.stretchOverhead * 100)}%`;
			requiredChildElement<HTMLElement>(card, '[data-metric="displacement"]').textContent =
				metrics.meanCenterDisplacement === null
					? '—'
					: `${Math.round(metrics.meanCenterDisplacement)} px`;
		}
	}

	function recalculateLayoutsIfNeeded(): void {
		const signature = `${containerWidth}:${gap}:${layoutRevision}`;
		if (signature === cachedSignature) {
			return;
		}

		const nextLayouts = new Map<LayoutMode, LayoutResult>();
		const nextMetrics = new Map<LayoutMode, LayoutMetrics>();

		for (const mode of LAYOUT_MODES) {
			const layout = calculateLayout(containerWidth, elements, {
				gap,
				padding: CANVAS_PADDING,
				mode
			});
			const metrics = calculateLayoutMetrics(
				containerWidth,
				layout.blocks,
				layout.contentHeight,
				CANVAS_PADDING
			);
			const previousLayout = currentLayouts.get(mode);
			metrics.meanCenterDisplacement = previousLayout
				? calculateMeanCenterDisplacement(previousLayout.blocks, layout.blocks)
				: null;

			nextLayouts.set(mode, layout);
			nextMetrics.set(mode, metrics);
		}

		currentLayouts = nextLayouts;
		currentMetrics = nextMetrics;
		cachedSignature = signature;
		updateMetricsUI();
	}

	function updateStatus(): void {
		const status = `${containerWidth}x${containerHeight} | ${
			maxScrollY > 0
				? `scroll ${Math.round(scrollY)}/${Math.round(maxScrollY)}`
				: 'sin scroll'
		}`;
		if (status !== lastStatus) {
			layoutStatus.textContent = status;
			lastStatus = status;
		}
	}

	function renderFrame(timestamp: number): void {
		if (canvas.width !== containerWidth) canvas.width = containerWidth;
		if (canvas.height !== containerHeight) canvas.height = containerHeight;

		recalculateLayoutsIfNeeded();
		const layout = currentLayouts.get(selectedMode);
		if (!layout) {
			throw new Error(`No se calculó el layout seleccionado: ${selectedMode}`);
		}

		maxScrollY = Math.max(0, layout.contentHeight - containerHeight);
		scrollY = Math.min(Math.max(0, scrollY), maxScrollY);
		updateStatus();

		const deltaTime = previousFrameTime === null
			? 0
			: Math.min((timestamp - previousFrameTime) / 1000, 0.1);
		previousFrameTime = timestamp;
		const blend = 1 - Math.exp(-ANIMATION_RATE * deltaTime);

		renderer.draw(layout.blocks, {
			width: containerWidth,
			height: containerHeight,
			contentHeight: layout.contentHeight,
			scrollY,
			gap,
			blend
		});

		requestAnimationFrame(renderFrame);
	}

	function canvasCoordinates(event: PointerEvent | WheelEvent): { x: number; y: number } {
		const bounds = canvas.getBoundingClientRect();
		return {
			x: (event.clientX - bounds.left) * (canvas.width / bounds.width),
			y: (event.clientY - bounds.top) * (canvas.height / bounds.height)
		};
	}

	strategySelector.addEventListener('change', () => {
		selectedMode = readLayoutMode(strategySelector.value);
		updateMetricsUI();
	});

	presetSelector.addEventListener('change', () => {
		const preset = getLayoutPreset(presetSelector.value);
		elements = preset.createElements();
		nextElementId = getNextElementId(elements);
		presetDescription.textContent = preset.descripcion;
		renderer.resetVisualState();
		currentLayouts.clear();
		currentMetrics.clear();
		scrollY = 0;
		invalidateLayoutCache();
	});

	gapControl.addEventListener('input', () => {
		const newGap = gapControl.valueAsNumber;
		if (!Number.isFinite(newGap) || newGap < 0) {
			throw new RangeError('gap debe ser un número finito no negativo');
		}
		gap = newGap;
		gapValue.textContent = `${gap} px`;
	});

	requiredElement<HTMLButtonElement>('#btn-desktop').addEventListener('click', () => {
		containerWidth = 1000;
		containerHeight = 560;
	});
	requiredElement<HTMLButtonElement>('#btn-tablet').addEventListener('click', () => {
		containerWidth = 620;
		containerHeight = 520;
	});
	requiredElement<HTMLButtonElement>('#btn-mobile').addEventListener('click', () => {
		containerWidth = 360;
		containerHeight = 520;
	});
	requiredElement<HTMLButtonElement>('#btn-add').addEventListener('click', () => {
		nextElementId++;
		elements.push(createExtraElement(nextElementId));
		invalidateLayoutCache();
	});
	requiredElement<HTMLButtonElement>('#btn-remove').addEventListener('click', () => {
		if (elements.length > 1) {
			const removedElement = elements.pop();
			if (removedElement) {
				renderer.removeVisualBlock(removedElement.id);
				invalidateLayoutCache();
			}
		}
	});

	window.addEventListener('pointermove', (event) => {
		if (dragging) {
			const deltaX = (event.clientX - dragStartPointerX) * dragScaleX;
			const deltaY = (event.clientY - dragStartPointerY) * dragScaleY;
			if (dragging === 'right' || dragging === 'corner') {
				containerWidth = Math.min(
					1200,
					Math.max(260, Math.round(dragStartWidth + deltaX * 2))
				);
			}
			if (dragging === 'bottom' || dragging === 'corner') {
				containerHeight = Math.min(
					800,
					Math.max(220, Math.round(dragStartHeight + deltaY))
				);
			}
			return;
		}

		const { x, y } = canvasCoordinates(event);
		const insideX = x >= 0 && x <= containerWidth;
		const insideY = y >= 0 && y <= containerHeight;
		const nearRight = insideY && x >= containerWidth - 16 && x <= containerWidth + 4;
		const nearBottom = insideX && y >= containerHeight - 16 && y <= containerHeight + 4;

		if (nearRight && nearBottom) canvas.style.cursor = 'nwse-resize';
		else if (nearRight) canvas.style.cursor = 'ew-resize';
		else if (nearBottom) canvas.style.cursor = 'ns-resize';
		else canvas.style.cursor = 'default';
	});

	canvas.addEventListener('pointerdown', (event) => {
		const { x, y } = canvasCoordinates(event);
		const nearRight = x >= containerWidth - 16;
		const nearBottom = y >= containerHeight - 16;

		if (nearRight && nearBottom) dragging = 'corner';
		else if (nearRight) dragging = 'right';
		else if (nearBottom) dragging = 'bottom';

		if (dragging) {
			const bounds = canvas.getBoundingClientRect();
			dragStartPointerX = event.clientX;
			dragStartPointerY = event.clientY;
			dragStartWidth = containerWidth;
			dragStartHeight = containerHeight;
			dragScaleX = containerWidth / bounds.width;
			dragScaleY = containerHeight / bounds.height;
			canvas.setPointerCapture(event.pointerId);
			event.preventDefault();
		}
	});

	canvas.addEventListener('pointerup', () => {
		dragging = null;
	});
	canvas.addEventListener('pointercancel', () => {
		dragging = null;
	});

	canvas.addEventListener('wheel', (event) => {
		if (maxScrollY > 0) {
			event.preventDefault();
			scrollY += event.deltaY * 0.6;
		}
	}, { passive: false });

	requestAnimationFrame(renderFrame);
}

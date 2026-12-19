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
import type { TextWidthMeasurer } from '../layout/textMeasure';
import { LayoutCanvasRenderer } from '../renderer/LayoutCanvasRenderer';
import { LayoutDomRenderer } from '../renderer/LayoutDomRenderer';
import { createBrowserTextMeasurer } from '../renderer/canvasTextMeasurer';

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

type LiveMetrics = LayoutMetrics & { executionTimeMs: number };
type RenderBackend = 'canvas' | 'dom';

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

function readRenderBackend(value: string): RenderBackend {
	if (value !== 'canvas' && value !== 'dom') {
		throw new RangeError(`renderizador desconocido: ${value}`);
	}
	return value;
}

function getSafeLayoutWidth(width: number): number {
	return Number.isFinite(width) ? Math.max(1, Math.round(width)) : 1;
}

export function mountLayoutLab(): void {
	const stage = requiredElement<HTMLElement>('#stage-wrapper');
	const canvas = requiredElement<HTMLCanvasElement>('#lienzo');
	const domContainer = requiredElement<HTMLElement>('#dom-renderer');
	const context = canvas.getContext('2d');
	if (!context) {
		throw new Error('No fue posible obtener el contexto 2D del canvas');
	}
	const drawingContext = context;

	const strategySelector = requiredElement<HTMLSelectElement>('#layout-mode');
	const presetSelector = requiredElement<HTMLSelectElement>('#preset-mode');
	const layoutStatus = requiredElement<HTMLElement>('#layout-status');
	const presetDescription = requiredElement<HTMLElement>('#preset-description');
	const textMeasurementControl = requiredElement<HTMLElement>('#text-measurement-control');
	const textMeasurementSelector =
		requiredElement<HTMLSelectElement>('#text-measurement-mode');
	const rendererSelector = requiredElement<HTMLSelectElement>('#render-backend');
	const windowWidthControl = requiredElement<HTMLInputElement>('#window-width-control');
	const widthControl = requiredElement<HTMLInputElement>('#width-control');
	const widthValue = requiredElement<HTMLOutputElement>('#width-value');
	const gapControl = requiredElement<HTMLInputElement>('#gap-control');
	const gapValue = requiredElement<HTMLOutputElement>('#gap-value');
	const paddingControl = requiredElement<HTMLInputElement>('#padding-control');
	const paddingValue = requiredElement<HTMLOutputElement>('#padding-value');
	const toolbarToggle = requiredElement<HTMLButtonElement>('#toolbar-toggle');
	const inspector = requiredElement<HTMLElement>('#debug-inspector');
	const toolbarSummary = requiredElement<HTMLElement>('#toolbar-summary');
	const renderer = new LayoutCanvasRenderer(drawingContext);
	const domRenderer = new LayoutDomRenderer(domContainer);
	let browserTextMeasurer: TextWidthMeasurer | null = null;

	function getTextWidthMeasurer(): TextWidthMeasurer | undefined {
		if (textMeasurementSelector.value !== 'canvas-real') {
			return undefined;
		}
		browserTextMeasurer ??= createBrowserTextMeasurer();
		return browserTextMeasurer;
	}

	let viewportWidth = 0;
	let containerWidth = widthControl.valueAsNumber;
	let containerHeight = 0;
	let offsetX = 0;
	let gap = gapControl.valueAsNumber;
	let padding = paddingControl.valueAsNumber;
	let scrollY = 0;
	let maxScrollY = 0;
	let selectedMode = readLayoutMode(strategySelector.value);
	let selectedBackend = readRenderBackend(rendererSelector.value);
	let inspectorOpen = false;
	const initialPreset = getLayoutPreset(presetSelector.value);
	let elements: LayoutElement[] =
		initialPreset.createElements(getTextWidthMeasurer());
	let nextElementId = getNextElementId(elements);
	let layoutRevision = 0;
	let cachedSignature = '';
	let currentLayouts = new Map<LayoutMode, LayoutResult>();
	let currentMetrics = new Map<LayoutMode, LiveMetrics>();
	let lastStatus = '';
	let previousFrameTime: number | null = null;

	function getNextElementId(currentElements: LayoutElement[]): number {
		return currentElements.reduce(
			(maximum, element) =>
				typeof element.id === 'number'
					? Math.max(maximum, element.id)
					: maximum,
			0
		);
	}

	function updateWidthFromStage(width: number, height: number): void {
		viewportWidth = Number.isFinite(width) ? Math.max(0, Math.round(width)) : 0;
		containerHeight = Number.isFinite(height) ? Math.max(0, Math.round(height)) : 0;
		containerWidth = windowWidthControl.checked
			? getSafeLayoutWidth(viewportWidth)
			: getSafeLayoutWidth(widthControl.valueAsNumber);
		offsetX = Math.round((viewportWidth - containerWidth) / 2);
		widthValue.textContent = `${containerWidth} px`;
	}

	function updateWidthMode(): void {
		widthControl.disabled = windowWidthControl.checked;
		containerWidth = windowWidthControl.checked
			? getSafeLayoutWidth(viewportWidth)
			: getSafeLayoutWidth(widthControl.valueAsNumber);
		offsetX = Math.round((viewportWidth - containerWidth) / 2);
		widthValue.textContent = `${containerWidth} px`;
	}

	function updateSummary(): void {
		const metrics = currentMetrics.get(selectedMode);
		const fillRatio = metrics
			? `${(metrics.fillRatio * 100).toFixed(1)}%`
			: '—';
		toolbarSummary.textContent =
			`${selectedMode} · ${presetSelector.value}  |  ${containerWidth}px · ${fillRatio}`;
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
				`${(metrics.fillRatio * 100).toFixed(1)}%`;
			requiredChildElement<HTMLElement>(card, '[data-metric="stretchOverhead"]').textContent =
				`${(metrics.stretchOverhead * 100).toFixed(1)}%`;
			requiredChildElement<HTMLElement>(card, '[data-metric="displacement"]').textContent =
				metrics.meanCenterDisplacement === null
					? '—'
					: `${Math.round(metrics.meanCenterDisplacement)} px`;
			requiredChildElement<HTMLElement>(card, '[data-metric="executionTimeMs"]').textContent =
				`${metrics.executionTimeMs.toFixed(2)} ms`;
		}

		const selectedMetrics = currentMetrics.get(selectedMode);
		if (selectedMetrics) {
			requiredElement<HTMLElement>('#metric-content-height').textContent =
				`${Math.round(selectedMetrics.contentHeight)} px`;
			requiredElement<HTMLElement>('#metric-fill-ratio').textContent =
				`${(selectedMetrics.fillRatio * 100).toFixed(1)}%`;
			requiredElement<HTMLElement>('#metric-stretch-overhead').textContent =
				`${(selectedMetrics.stretchOverhead * 100).toFixed(1)}%`;
			requiredElement<HTMLElement>('#metric-displacement').textContent =
				selectedMetrics.meanCenterDisplacement === null
					? '—'
					: `${Math.round(selectedMetrics.meanCenterDisplacement)} px`;
			requiredElement<HTMLElement>('#metric-execution-time').textContent =
				`${selectedMetrics.executionTimeMs.toFixed(2)} ms`;
		}
		updateSummary();
	}

	function invalidateLayoutCache(): void {
		layoutRevision++;
	}

	function resetCurrentPreset(): void {
		const preset = getLayoutPreset(presetSelector.value);
		elements = preset.createElements(getTextWidthMeasurer());
		nextElementId = getNextElementId(elements);
		presetDescription.textContent = preset.descripcion;
		textMeasurementControl.hidden = preset.id !== 'editorial-feed';
		renderer.resetVisualState();
		domRenderer.reset();
		currentLayouts.clear();
		currentMetrics.clear();
		scrollY = 0;
		invalidateLayoutCache();
		updateSummary();
	}

	function updateRenderBackend(): void {
		const useDom = selectedBackend === 'dom';
		canvas.hidden = useDom;
		stage.classList.toggle('dom-renderer-active', useDom);
		stage.scrollTop = 0;
		scrollY = 0;
	}

	function recalculateLayoutsIfNeeded(): void {
		const signature = `${containerWidth}:${gap}:${padding}:${layoutRevision}`;
		if (signature === cachedSignature) {
			return;
		}

		const nextLayouts = new Map<LayoutMode, LayoutResult>();
		const nextMetrics = new Map<LayoutMode, LiveMetrics>();

		for (const mode of LAYOUT_MODES) {
			const startTime = performance.now();
			const layout = calculateLayout(containerWidth, elements, {
				gap,
				padding,
				mode
			});
			const executionTimeMs = performance.now() - startTime;
			const metrics = calculateLayoutMetrics(
				containerWidth,
				layout.blocks,
				layout.contentHeight,
				padding
			);
			const previousLayout = currentLayouts.get(mode);
			metrics.meanCenterDisplacement = previousLayout
				? calculateMeanCenterDisplacement(previousLayout.blocks, layout.blocks)
				: null;

			nextLayouts.set(mode, layout);
			nextMetrics.set(mode, { ...metrics, executionTimeMs });
		}

		currentLayouts = nextLayouts;
		currentMetrics = nextMetrics;
		cachedSignature = signature;
		updateMetricsUI();
	}

	function updateStatus(): void {
		const status = `${containerWidth}×${containerHeight} | ${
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
		try {
			if (viewportWidth <= 0 || containerHeight <= 0) {
				return;
			}

			recalculateLayoutsIfNeeded();
			const layout = currentLayouts.get(selectedMode);
			if (!layout) {
				throw new Error(`No se calculó el layout seleccionado: ${selectedMode}`);
			}

			maxScrollY = Math.max(0, layout.contentHeight - containerHeight);
			scrollY = Math.min(Math.max(0, scrollY), maxScrollY);
			domRenderer.render(layout, containerWidth, selectedBackend === 'dom');
			updateStatus();

			if (selectedBackend === 'canvas') {
				const pixelRatio = window.devicePixelRatio || 1;
				const backingWidth = Math.max(1, Math.round(viewportWidth * pixelRatio));
				const backingHeight = Math.max(1, Math.round(containerHeight * pixelRatio));
				if (canvas.width !== backingWidth || canvas.height !== backingHeight) {
					canvas.width = backingWidth;
					canvas.height = backingHeight;
					drawingContext.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
				}

				const deltaTime = previousFrameTime === null
					? 0
					: Math.min((timestamp - previousFrameTime) / 1000, 0.1);
				previousFrameTime = timestamp;
				const blend = 1 - Math.exp(-ANIMATION_RATE * deltaTime);
				renderer.draw(layout.blocks, {
					width: viewportWidth,
					height: containerHeight,
					layoutWidth: containerWidth,
					offsetX,
					contentHeight: layout.contentHeight,
					scrollY,
					gap,
					blend,
					showViewportBounds: !windowWidthControl.checked
				});
			}
		} catch (error) {
			const message = error instanceof Error ? error.message : String(error);
			const status = `Error de layout: ${message}`;
			layoutStatus.textContent = status;
			lastStatus = status;
		} finally {
			requestAnimationFrame(renderFrame);
		}
	}

	function setInspectorOpen(open: boolean): void {
		inspectorOpen = open;
		inspector.hidden = !open;
		toolbarToggle.setAttribute('aria-expanded', String(open));
		if (!open) {
			toolbarToggle.focus();
		}
	}

	const resizeObserver = new ResizeObserver((entries) => {
		const entry = entries[0];
		if (!entry) {
			return;
		}
		updateWidthFromStage(entry.contentRect.width, entry.contentRect.height);
	});
	resizeObserver.observe(stage);
	updateWidthFromStage(
		stage.getBoundingClientRect().width,
		stage.getBoundingClientRect().height
	);
	widthControl.disabled = windowWidthControl.checked;
	gapValue.textContent = `${gap} px`;
	paddingValue.textContent = `${padding} px`;
	presetDescription.textContent = initialPreset.descripcion;
	textMeasurementControl.hidden = initialPreset.id !== 'editorial-feed';

	toolbarToggle.addEventListener('click', () => {
		setInspectorOpen(!inspectorOpen);
	});
	requiredElement<HTMLButtonElement>('#close-inspector').addEventListener('click', () => {
		setInspectorOpen(false);
	});
	window.addEventListener('keydown', (event) => {
		if (event.altKey && event.key.toLowerCase() === 'd') {
			event.preventDefault();
			setInspectorOpen(!inspectorOpen);
		} else if (event.key === 'Escape' && inspectorOpen) {
			setInspectorOpen(false);
		}
	});

	strategySelector.addEventListener('change', () => {
		selectedMode = readLayoutMode(strategySelector.value);
		updateMetricsUI();
	});

	presetSelector.addEventListener('change', () => {
		resetCurrentPreset();
	});

	textMeasurementSelector.addEventListener('change', () => {
		if (presetSelector.value === 'editorial-feed') {
			resetCurrentPreset();
		}
	});

	rendererSelector.addEventListener('change', () => {
		selectedBackend = readRenderBackend(rendererSelector.value);
		if (
			selectedBackend === 'dom' &&
			presetSelector.value === 'editorial-feed' &&
			textMeasurementSelector.value !== 'canvas-real'
		) {
			textMeasurementSelector.value = 'canvas-real';
			resetCurrentPreset();
		}
		updateRenderBackend();
	});

	windowWidthControl.addEventListener('change', updateWidthMode);
	widthControl.addEventListener('input', () => {
		updateWidthMode();
	});

	gapControl.addEventListener('input', () => {
		const newGap = gapControl.valueAsNumber;
		if (!Number.isFinite(newGap) || newGap < 0) {
			throw new RangeError('gap debe ser un número finito no negativo');
		}
		gap = newGap;
		gapValue.textContent = `${gap} px`;
	});

	paddingControl.addEventListener('input', () => {
		const newPadding = paddingControl.valueAsNumber;
		if (!Number.isFinite(newPadding) || newPadding < 0) {
			throw new RangeError('padding debe ser un número finito no negativo');
		}
		padding = newPadding;
		paddingValue.textContent = `${padding} px`;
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

	canvas.addEventListener('wheel', (event) => {
		if (maxScrollY > 0) {
			event.preventDefault();
			scrollY += event.deltaY * 0.6;
		}
	}, { passive: false });

	stage.addEventListener('scroll', () => {
		if (selectedBackend === 'dom') {
			scrollY = stage.scrollTop;
			updateStatus();
		}
	}, { passive: true });

	updateRenderBackend();
	requestAnimationFrame(renderFrame);
}

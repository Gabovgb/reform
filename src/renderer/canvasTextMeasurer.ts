export type BrowserTextMeasurer = (text: string, font: string) => number;

type TextMeasurementContext =
	| CanvasRenderingContext2D
	| OffscreenCanvasRenderingContext2D;

function createTextMeasurementContext(): TextMeasurementContext {
	if (typeof OffscreenCanvas !== 'undefined') {
		const context = new OffscreenCanvas(1, 1).getContext('2d');
		if (context) {
			return context;
		}
	}

	if (typeof document !== 'undefined') {
		const context = document.createElement('canvas').getContext('2d');
		if (context) {
			return context;
		}
	}

	throw new Error('No fue posible crear un contexto Canvas 2D para medir texto');
}

export function createBrowserTextMeasurer(): BrowserTextMeasurer {
	const context = createTextMeasurementContext();
	const cache = new Map<string, Map<string, number>>();

	return (text, font) => {
		if (font.trim().length === 0) {
			throw new RangeError('font debe ser una cadena no vacía');
		}

		let fontCache = cache.get(font);
		const cachedWidth = fontCache?.get(text);
		if (cachedWidth !== undefined) {
			return cachedWidth;
		}

		context.font = font;
		const width = context.measureText(text).width;
		if (!Number.isFinite(width) || width < 0) {
			throw new RangeError('Canvas devolvió un ancho de texto inválido');
		}

		if (!fontCache) {
			fontCache = new Map<string, number>();
			cache.set(font, fontCache);
		}
		fontCache.set(text, width);
		return width;
	};
}

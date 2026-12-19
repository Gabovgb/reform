import {
	buildCanvasFontString,
	getResponsiveTextCardPadding,
	layoutPreparedText
} from '../layout/textMeasure';
import type { PreparedText } from '../layout/textMeasure';
import type { LayoutBlock, LayoutResult } from '../layout/types';

interface TextLineNode {
	element: HTMLSpanElement;
	text: string;
}

interface TextSectionNodes {
	element: HTMLDivElement;
	prepared: PreparedText;
	width: number | null;
	lines: TextLineNode[];
}

interface CardGeometryState {
	transform: string;
	width: string;
	height: string;
	color: string;
	backgroundColor: string;
	name: string;
	dimensions: string;
	badge: string;
	textPadding: string;
	mediaHeight: string;
	captionTop: string;
}

interface DomCardNodes {
	article: HTMLElement;
	badge: HTMLSpanElement;
	content: HTMLDivElement | null;
	mediaFrame: HTMLDivElement | null;
	image: HTMLImageElement | null;
	sections: TextSectionNodes[];
	nameLabel?: HTMLSpanElement;
	dimensionsLabel?: HTMLSpanElement;
	geometry: CardGeometryState;
}

export class LayoutDomRenderer {
	private readonly container: HTMLElement;
	private readonly cards = new Map<string | number, DomCardNodes>();
	private visible = false;
	private initialized = false;
	private lastResult: LayoutResult | null = null;
	private lastViewportWidth = -1;

	constructor(container: HTMLElement) {
		this.container = container;
	}

	reset(): void {
		this.container.replaceChildren();
		this.container.hidden = true;
		this.container.classList.remove('dom-renderer--initializing');
		this.container.style.width = '';
		this.container.style.height = '';
		this.cards.clear();
		this.visible = false;
		this.initialized = false;
		this.lastResult = null;
		this.lastViewportWidth = -1;
	}

	render(result: LayoutResult, viewportWidth: number, visible: boolean): void {
		if (!visible) {
			if (this.visible) {
				this.container.hidden = true;
				this.visible = false;
			}
			return;
		}

		if (!Number.isFinite(viewportWidth) || viewportWidth <= 0) {
			return;
		}

		if (!this.visible) {
			this.container.hidden = false;
			this.visible = true;
		}

		if (!this.initialized) {
			this.initialized = true;
			this.container.classList.add('dom-renderer--initializing');
			requestAnimationFrame(() => {
				this.container.classList.remove('dom-renderer--initializing');
			});
		}

		if (result === this.lastResult && viewportWidth === this.lastViewportWidth) {
			return;
		}

		this.container.style.width = `${viewportWidth}px`;
		this.container.style.height = `${result.contentHeight}px`;
		this.removeMissingCards(result);

		for (const block of result.blocks) {
			const card = this.cards.get(block.id) ?? this.createCard(block);
			this.updateCard(card, block);
		}

		this.lastResult = result;
		this.lastViewportWidth = viewportWidth;
	}

	private createCard(block: LayoutBlock): DomCardNodes {
		const article = document.createElement('article');
		article.className = 'dom-card';
		article.style.position = 'absolute';
		article.style.left = '0';
		article.style.top = '0';
		article.style.boxSizing = 'border-box';

		const badge = document.createElement('span');
		badge.className = 'dom-card-badge';
		article.append(badge);

		const sections: TextSectionNodes[] = [];
		let mediaFrame: HTMLDivElement | null = null;
		let image: HTMLImageElement | null = null;
		if (block.element.media) {
			mediaFrame = document.createElement('div');
			mediaFrame.className = 'dom-media';
			mediaFrame.style.backgroundColor = block.element.media.placeholderColor;
			image = document.createElement('img');
			image.alt = block.element.media.alt;
			image.src = block.element.media.src;
			image.draggable = false;
			mediaFrame.append(image);
			article.append(mediaFrame);
		}

		const textCard = block.element.textCard;
		let content: HTMLDivElement | null = null;
		if (textCard) {
			article.classList.add('dom-card--text');
			content = document.createElement('div');
			content.className = 'dom-text-content';
			content.style.padding = `${textCard.paddingY}px ${textCard.paddingX}px`;
			content.style.gap = `${textCard.blockGap}px`;
			article.append(content);

			const preparedBlocks = [
				textCard.title,
				textCard.body,
				...(textCard.meta ? [textCard.meta] : [])
			];
			for (const prepared of preparedBlocks) {
				const section = document.createElement('div');
				section.className = 'dom-text-section';
				section.style.font = buildCanvasFontString(prepared);
				section.style.lineHeight = `${prepared.lineHeight}px`;
				content.append(section);
				sections.push({
					element: section,
					prepared,
					width: null,
					lines: []
				});
			}
		} else if (!block.element.media) {
			const nameLabel = document.createElement('span');
			nameLabel.className = 'dom-card-name';
			article.append(nameLabel);

			const dimensionsLabel = document.createElement('span');
			dimensionsLabel.className = 'dom-card-dimensions';
			article.append(dimensionsLabel);

			const card: DomCardNodes = {
				article,
				badge,
				content: null,
				mediaFrame,
				image,
				sections,
				nameLabel,
				dimensionsLabel,
				geometry: {
					transform: '',
					width: '',
					height: '',
					color: '',
					backgroundColor: '',
					name: '',
					dimensions: '',
					badge: '',
					textPadding: '',
					mediaHeight: '',
					captionTop: ''
				}
			};
			this.cards.set(block.id, card);
			this.container.append(article);
			return card;
		}

		const card: DomCardNodes = {
			article,
			badge,
			content,
			mediaFrame,
			image,
			sections,
			geometry: {
				transform: '',
				width: '',
				height: '',
				color: '',
				backgroundColor: '',
				name: '',
				dimensions: '',
				badge: '',
				textPadding: '',
				mediaHeight: '',
				captionTop: ''
			}
		};
		this.cards.set(block.id, card);
		this.container.append(article);
		return card;
	}

	private updateCard(card: DomCardNodes, block: LayoutBlock): void {
		const transform = `translate3d(${block.x}px, ${block.y}px, 0)`;
		const width = `${block.width}px`;
		const height = `${block.height}px`;
		const backgroundColor = `${block.element.color}26`;
		const dimensions = `${Math.round(block.width)}×${Math.round(block.height)}`;
		const badge = block.element.textCard
			? `${block.element.name} · ${dimensions}`
			: block.element.name;
		const geometry = card.geometry;

		if (geometry.transform !== transform) {
			card.article.style.transform = transform;
			geometry.transform = transform;
		}
		if (geometry.width !== width) {
			card.article.style.width = width;
			geometry.width = width;
		}
		if (geometry.height !== height) {
			card.article.style.height = height;
			geometry.height = height;
		}
		if (geometry.color !== block.element.color) {
			card.article.style.setProperty('--dom-card-color', block.element.color);
			geometry.color = block.element.color;
		}
		if (geometry.backgroundColor !== backgroundColor) {
			card.article.style.backgroundColor = backgroundColor;
			geometry.backgroundColor = backgroundColor;
		}
		if (geometry.name !== block.element.name) {
			card.article.setAttribute('aria-label', block.element.name);
			if (card.nameLabel) {
				card.nameLabel.textContent = block.element.name;
			}
			geometry.name = block.element.name;
		}
		if (geometry.dimensions !== dimensions) {
			if (card.dimensionsLabel) {
				card.dimensionsLabel.textContent = dimensions;
			}
			geometry.dimensions = dimensions;
		}
		if (geometry.badge !== badge) {
			card.badge.textContent = badge;
			geometry.badge = badge;
		}

		if (block.element.media) {
			const mediaHeight = `${Math.min(
				Math.round(block.width / block.element.media.aspectRatio),
				block.height
			)}px`;
			if (card.mediaFrame && geometry.mediaHeight !== mediaHeight) {
				card.mediaFrame.style.height = mediaHeight;
				geometry.mediaHeight = mediaHeight;
			}
			if (card.content && geometry.captionTop !== mediaHeight) {
				card.content.style.top = mediaHeight;
				card.content.style.bottom = '0';
				geometry.captionTop = mediaHeight;
			}
		} else if (card.content && geometry.captionTop !== '0px') {
			card.content.style.top = '0';
			card.content.style.bottom = '0';
			geometry.captionTop = '0px';
		}

		if (block.element.textCard) {
			const responsivePadding = getResponsiveTextCardPadding(
				block.element.textCard,
				block.width
			);
			const textPadding =
				`${responsivePadding.paddingY}px ${responsivePadding.paddingX}px`;
			if (card.content && geometry.textPadding !== textPadding) {
				card.content.style.padding = textPadding;
				geometry.textPadding = textPadding;
			}
			card.badge.hidden = block.width < 60 || Boolean(block.element.media);
			const innerWidth = Math.max(
				1,
				block.width - responsivePadding.paddingX * 2
			);
			for (const section of card.sections) {
				this.updateTextSection(section, innerWidth);
			}
		}
	}

	private updateTextSection(section: TextSectionNodes, width: number): void {
		if (section.width === width) {
			return;
		}

		const lines = layoutPreparedText(section.prepared, width).lines;
		for (let index = 0; index < lines.length; index++) {
			const text = lines[index];
			let line = section.lines[index];
			if (!line) {
				const element = document.createElement('span');
				element.className = 'dom-text-line';
				line = { element, text: '' };
				section.lines.push(line);
				section.element.append(element);
			}
			if (line.text !== text) {
				line.element.textContent = text;
				line.text = text;
			}
		}

		while (section.lines.length > lines.length) {
			section.lines.pop()?.element.remove();
		}
		section.width = width;
	}

	private removeMissingCards(result: LayoutResult): void {
		const nextIds = new Set(result.blocks.map((block) => block.id));
		for (const [id, card] of this.cards) {
			if (!nextIds.has(id)) {
				card.article.remove();
				this.cards.delete(id);
			}
		}
	}
}

import type { LayoutBlock } from '../layout/types';
import {
	buildCanvasFontString,
	getResponsiveTextCardPadding,
	layoutPreparedText
} from '../layout/textMeasure';
import type { PreparedText } from '../layout/textMeasure';

interface CanvasFrame {
	width: number;
	height: number;
	layoutWidth: number;
	offsetX: number;
	contentHeight: number;
	scrollY: number;
	gap: number;
	blend: number;
	showViewportBounds: boolean;
}

interface VisualBlock {
	x: number;
	y: number;
	width: number;
	height: number;
}

export class LayoutCanvasRenderer {
	private readonly context: CanvasRenderingContext2D;
	private readonly visualBlocks = new Map<string | number, VisualBlock>();
	private readonly mediaImages = new Map<string, HTMLImageElement>();
	private lastDrawRequest: { blocks: LayoutBlock[]; frame: CanvasFrame } | null = null;

	constructor(context: CanvasRenderingContext2D) {
		this.context = context;
	}

	removeVisualBlock(id: string | number): void {
		this.visualBlocks.delete(id);
	}

	resetVisualState(): void {
		this.visualBlocks.clear();
	}

	draw(blocks: LayoutBlock[], frame: CanvasFrame): void {
		if (
			!Number.isFinite(frame.width) ||
			!Number.isFinite(frame.height) ||
			!Number.isFinite(frame.layoutWidth) ||
			frame.width <= 0 ||
			frame.height <= 0 ||
			frame.layoutWidth <= 0
		) {
			return;
		}

		this.lastDrawRequest = { blocks, frame };
		const { context } = this;
		context.clearRect(0, 0, frame.width, frame.height);
		context.save();
		context.translate(0, -frame.scrollY);

		for (const block of blocks) {
			const visual = this.getVisualBlock(block);
			this.interpolate(visual, block, frame.blend);
			this.drawBlock(block, visual, frame.gap);
		}

		context.restore();

		if (frame.showViewportBounds) {
			context.strokeStyle = 'rgba(125, 211, 252, 0.3)';
			context.lineWidth = 1;
			context.setLineDash([5, 6]);
			context.strokeRect(
				frame.offsetX + 0.5,
				0.5,
				Math.max(0, frame.layoutWidth - 1),
				Math.max(0, frame.height - 1)
			);
			context.setLineDash([]);
		}

		if (frame.contentHeight > frame.height) {
			this.drawScrollbar(frame);
		}
	}

	private getVisualBlock(block: LayoutBlock): VisualBlock {
		let visual = this.visualBlocks.get(block.id);
		if (!visual) {
			visual = {
				x: block.x,
				y: block.y,
				width: block.width,
				height: block.height
			};
			this.visualBlocks.set(block.id, visual);
		}
		return visual;
	}

	private interpolate(visual: VisualBlock, target: LayoutBlock, blend: number): void {
		visual.x += (target.x - visual.x) * blend;
		visual.y += (target.y - visual.y) * blend;
		visual.width += (target.width - visual.width) * blend;
		visual.height += (target.height - visual.height) * blend;

		if (Math.abs(target.x - visual.x) < 0.2) visual.x = target.x;
		if (Math.abs(target.y - visual.y) < 0.2) visual.y = target.y;
		if (Math.abs(target.width - visual.width) < 0.2) visual.width = target.width;
		if (Math.abs(target.height - visual.height) < 0.2) visual.height = target.height;
	}

	private drawBlock(block: LayoutBlock, visual: VisualBlock, gap: number): void {
		const { context } = this;
		const { element } = block;

		context.fillStyle = `${element.color}26`;
		context.strokeStyle = element.color;
		context.lineWidth = 1.5;
		this.roundRect(visual.x, visual.y, visual.width, visual.height, 6);
		context.fill();
		context.stroke();

		if (element.media) {
			const mediaHeight = this.drawMedia(block, visual);
			if (element.textCard) {
				this.drawTextCard(block, visual, mediaHeight);
			}
			context.strokeStyle = element.color;
			context.lineWidth = 1.5;
			this.roundRect(visual.x, visual.y, visual.width, visual.height, 6);
			context.stroke();
			return;
		}

		if (element.textCard) {
			this.drawTextCard(block, visual);
			return;
		}

		context.fillStyle = '#f8fafc';
		context.font = 'bold 13px system-ui';
		context.fillText(element.name, visual.x + 12, visual.y + 24);

		context.fillStyle = '#94a3b8';
		context.font = '11px monospace';
		const area = Math.round(visual.width * visual.height);
		context.fillText(
			`${Math.round(visual.width)}x${Math.round(visual.height)}px | Área: ${area}`,
			visual.x + 12,
			visual.y + 42
		);
		context.fillText(
			`minW: ${element.minWidth}px | gap: ${gap}px`,
			visual.x + 12,
			visual.y + 58
		);

		if (element.isList && visual.height > 85) {
			context.fillStyle = `${element.color}33`;
			for (let y = visual.y + 70; y < visual.y + visual.height - 14; y += 18) {
				context.fillRect(visual.x + 12, y, visual.width - 24, 12);
			}
		}
	}

	private drawTextCard(
		block: LayoutBlock,
		visual: VisualBlock,
		topOffset = 0
	): void {
		const { context } = this;
		const textCard = block.element.textCard;
		if (!textCard) {
			return;
		}

		const captionWidth = visual.width;
		const padding = getResponsiveTextCardPadding(textCard, captionWidth);
		const innerWidth = Math.max(1, visual.width - padding.paddingX * 2);
		const innerX = visual.x + padding.paddingX;
		let cursorY = visual.y + topOffset + padding.paddingY;
		const innerHeight = Math.max(
			0,
			visual.height - topOffset - padding.paddingY * 2
		);

		context.save();
		context.beginPath();
		context.rect(innerX, cursorY, innerWidth, innerHeight);
		context.clip();
		context.textBaseline = 'top';

		const drawPrepared = (
			prepared: PreparedText,
			color: string
		): void => {
			context.fillStyle = color;
			context.font = buildCanvasFontString(prepared);
			const layout = layoutPreparedText(prepared, innerWidth);
			for (const line of layout.lines) {
				context.fillText(line, innerX, cursorY);
				cursorY += prepared.lineHeight;
			}
			cursorY += textCard.blockGap;
		};

		drawPrepared(textCard.title, '#f8fafc');
		drawPrepared(textCard.body, '#cbd5e1');
		if (textCard.meta) {
			drawPrepared(textCard.meta, '#94a3b8');
		}
		context.restore();
	}

	private drawMedia(block: LayoutBlock, visual: VisualBlock): number {
		const media = block.element.media;
		if (!media) {
			return 0;
		}

		const { context } = this;
		const mediaHeight = Math.min(
			Math.round(visual.width / media.aspectRatio),
			visual.height
		);
		context.save();
		this.roundRect(visual.x, visual.y, visual.width, visual.height, 6);
		context.clip();
		context.fillStyle = media.placeholderColor;
		context.fillRect(visual.x, visual.y, visual.width, mediaHeight);

		let image = this.mediaImages.get(media.src);
		if (!image) {
			image = new Image();
			this.mediaImages.set(media.src, image);
			image.onload = () => {
				requestAnimationFrame(() => {
					const latest = this.lastDrawRequest;
					if (latest) {
						this.draw(latest.blocks, latest.frame);
					}
				});
			};
			image.src = media.src;
		}

		if (image.complete && image.naturalWidth > 0) {
			const sourceRatio = image.naturalWidth / image.naturalHeight;
			const targetRatio = visual.width / Math.max(1, mediaHeight);
			let sourceX = 0;
			let sourceY = 0;
			let sourceWidth = image.naturalWidth;
			let sourceHeight = image.naturalHeight;

			if (sourceRatio > targetRatio) {
				sourceWidth = image.naturalHeight * targetRatio;
				sourceX = (image.naturalWidth - sourceWidth) / 2;
			} else if (sourceRatio < targetRatio) {
				sourceHeight = image.naturalWidth / targetRatio;
				sourceY = (image.naturalHeight - sourceHeight) / 2;
			}

			context.drawImage(
				image,
				sourceX,
				sourceY,
				sourceWidth,
				sourceHeight,
				visual.x,
				visual.y,
				visual.width,
				mediaHeight
			);
		}

		context.restore();
		return mediaHeight;
	}

	private drawScrollbar(frame: CanvasFrame): void {
		const barHeight = Math.max(
			30,
			(frame.height / frame.contentHeight) * frame.height
		);
		const maxScrollY = frame.contentHeight - frame.height;
		const barY = (frame.scrollY / maxScrollY) * (frame.height - barHeight);
		this.context.fillStyle = 'rgba(56, 189, 248, 0.7)';
		this.roundRect(
			frame.offsetX + frame.layoutWidth - 8,
			barY + 2,
			5,
			barHeight - 4,
			3
		);
		this.context.fill();
	}

	private roundRect(x: number, y: number, width: number, height: number, radius: number): void {
		const { context } = this;
		context.beginPath();
		context.moveTo(x + radius, y);
		context.lineTo(x + width - radius, y);
		context.quadraticCurveTo(x + width, y, x + width, y + radius);
		context.lineTo(x + width, y + height - radius);
		context.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
		context.lineTo(x + radius, y + height);
		context.quadraticCurveTo(x, y + height, x, y + height - radius);
		context.lineTo(x, y + radius);
		context.quadraticCurveTo(x, y, x + radius, y);
		context.closePath();
	}
}

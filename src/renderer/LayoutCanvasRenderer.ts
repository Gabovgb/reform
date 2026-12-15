import type { LayoutBlock } from '../layout/types';

interface CanvasFrame {
	width: number;
	height: number;
	contentHeight: number;
	scrollY: number;
	gap: number;
	blend: number;
}

interface VisualBlock {
	x: number;
	y: number;
	width: number;
	height: number;
}

export class LayoutCanvasRenderer {
	private readonly context: CanvasRenderingContext2D;
	private readonly visualBlocks = new Map<number, VisualBlock>();

	constructor(context: CanvasRenderingContext2D) {
		this.context = context;
	}

	removeVisualBlock(id: number): void {
		this.visualBlocks.delete(id);
	}

	resetVisualState(): void {
		this.visualBlocks.clear();
	}

	draw(blocks: LayoutBlock[], frame: CanvasFrame): void {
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

		if (frame.contentHeight > frame.height) {
			this.drawScrollbar(frame);
		}

		context.fillStyle = '#38bdf8';
		context.fillRect(frame.width - 14, frame.height - 14, 14, 14);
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

	private drawScrollbar(frame: CanvasFrame): void {
		const barHeight = Math.max(
			30,
			(frame.height / frame.contentHeight) * frame.height
		);
		const maxScrollY = frame.contentHeight - frame.height;
		const barY = (frame.scrollY / maxScrollY) * (frame.height - barHeight);
		this.context.fillStyle = 'rgba(56, 189, 248, 0.7)';
		this.roundRect(frame.width - 8, barY + 2, 5, barHeight - 4, 3);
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

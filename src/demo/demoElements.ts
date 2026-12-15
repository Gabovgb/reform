import type { LayoutElement } from '../layout/types';

export interface LayoutPreset {
	id: string;
	nombre: string;
	descripcion: string;
	createElements: () => LayoutElement[];
}

function createDashboardElements(): LayoutElement[] {
	return [
		{
			id: 1,
			name: 'KPI Ventas',
			minWidth: 210,
			areaMin: 26000,
			color: '#0ea5e9'
		},
		{
			id: 2,
			name: 'KPI Usuarios',
			minWidth: 210,
			areaMin: 26000,
			color: '#6366f1'
		},
		{
			id: 3,
			name: 'KPI Conversion',
			minWidth: 210,
			areaMin: 26000,
			color: '#8b5cf6'
		},
		{
			id: 4,
			name: 'Grafica Flujo',
			minWidth: 340,
			minHeight: 180,
			measureHeight: (width) => Math.round(width / 1.8),
			color: '#10b981'
		},
		{
			id: 5,
			name: 'Tabla Registros',
			minWidth: 280,
			areaMin: 75000,
			color: '#f59e0b',
			isList: true
		}
	];
}

function createPinterestGalleryElements(): LayoutElement[] {
	const cards = [
		{ name: 'Retrato editorial', minWidth: 180, heightRatio: 4 / 3, color: '#f472b6' },
		{ name: 'Detalle de producto', minWidth: 190, heightRatio: 1, color: '#a78bfa' },
		{ name: 'Paisaje panoramico', minWidth: 300, heightRatio: 9 / 16, color: '#38bdf8' },
		{ name: 'Arquitectura', minWidth: 200, heightRatio: 4 / 3, color: '#fb7185' },
		{ name: 'Coleccion destacada', minWidth: 320, heightRatio: 0.72, color: '#fbbf24' },
		{ name: 'Objeto cotidiano', minWidth: 170, heightRatio: 1, color: '#34d399' },
		{ name: 'Fotografia urbana', minWidth: 210, heightRatio: 9 / 16, color: '#818cf8' },
		{ name: 'Composicion', minWidth: 190, heightRatio: 4 / 3, color: '#fb923c' },
		{ name: 'Inspiracion de viaje', minWidth: 240, heightRatio: 1, color: '#2dd4bf' },
		{ name: 'Espacio interior', minWidth: 220, heightRatio: 9 / 16, color: '#c084fc' },
		{ name: 'Ilustracion', minWidth: 180, heightRatio: 4 / 3, color: '#f87171' },
		{ name: 'Historia visual', minWidth: 300, heightRatio: 0.62, color: '#60a5fa' },
		{ name: 'Producto artesanal', minWidth: 200, heightRatio: 1, color: '#4ade80' },
		{ name: 'Naturaleza', minWidth: 190, heightRatio: 4 / 3, color: '#a3e635' }
	];

	return cards.map((card, index) => ({
		id: index + 1,
		name: card.name,
		minWidth: card.minWidth,
		measureHeight: (width: number) => Math.round(width * card.heightRatio),
		color: card.color
	}));
}

function createLandingPageElements(): LayoutElement[] {
	return [
		{
			id: 1,
			name: 'Hero de lanzamiento',
			minWidth: 620,
			minHeight: 260,
			measureHeight: (width) => Math.round(width * 0.48),
			color: '#0ea5e9'
		},
		{
			id: 2,
			name: 'Logo Aurora',
			minWidth: 120,
			areaMin: 14000,
			color: '#a78bfa'
		},
		{
			id: 3,
			name: 'Logo Nube',
			minWidth: 120,
			areaMin: 14000,
			color: '#f472b6'
		},
		{
			id: 4,
			name: 'Logo Norte',
			minWidth: 120,
			areaMin: 14000,
			color: '#34d399'
		},
		{
			id: 5,
			name: 'Logo Prisma',
			minWidth: 120,
			areaMin: 14000,
			color: '#fbbf24'
		},
		{
			id: 6,
			name: 'Caracteristica: automatiza',
			minWidth: 340,
			minHeight: 220,
			measureHeight: (width) => Math.round(width * 0.72),
			color: '#8b5cf6'
		},
		{
			id: 7,
			name: 'Caracteristica: mide',
			minWidth: 340,
			minHeight: 220,
			measureHeight: (width) => Math.round(width * 0.68),
			color: '#10b981'
		},
		{
			id: 8,
			name: 'Testimonio: diseno',
			minWidth: 260,
			areaMin: 52000,
			color: '#fb7185'
		},
		{
			id: 9,
			name: 'Testimonio: producto',
			minWidth: 260,
			areaMin: 48000,
			color: '#f97316'
		},
		{
			id: 10,
			name: 'CTA: empieza hoy',
			minWidth: 520,
			minHeight: 150,
			measureHeight: (width) => Math.max(150, Math.round(width * 0.24)),
			color: '#38bdf8'
		}
	];
}

export const layoutPresets: LayoutPreset[] = [
	{
		id: 'dashboard',
		nombre: 'Dashboard analitico',
		descripcion: 'KPIs, una grafica y una tabla de registros.',
		createElements: createDashboardElements
	},
	{
		id: 'pinterest-gallery',
		nombre: 'Galeria tipo Pinterest',
		descripcion: 'Catorce tarjetas con relaciones de aspecto y anchos variados.',
		createElements: createPinterestGalleryElements
	},
	{
		id: 'landing-page',
		nombre: 'Landing promocional',
		descripcion: 'Hero, logos, caracteristicas, testimonios y una llamada a la accion.',
		createElements: createLandingPageElements
	}
];

export function getLayoutPreset(id: string): LayoutPreset {
	const preset = layoutPresets.find((candidate) => candidate.id === id);
	if (!preset) {
		throw new RangeError(`preset de layout desconocido: ${id}`);
	}
	return preset;
}

export function createDemoElements(): LayoutElement[] {
	return getLayoutPreset('dashboard').createElements();
}

export function createExtraElement(id: number): LayoutElement {
	const colors = ['#ec4899', '#14b8a6', '#f97316', '#a855f7', '#06b6d4'];

	return {
		id,
		name: `Modulo Extra #${id}`,
		minWidth: 220,
		areaMin: 32000,
		color: colors[id % colors.length]
	};
}

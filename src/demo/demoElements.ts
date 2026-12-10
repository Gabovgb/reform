import type { LayoutElement } from '../layout/types';

export function createDemoElements(): LayoutElement[] {
	return [
		{
			id: 1,
			name: 'KPI Ventas',
			minWidth: 210,
			areaMin: 26000,
			weight: 1,
			color: '#0ea5e9'
		},
		{
			id: 2,
			name: 'KPI Usuarios',
			minWidth: 210,
			areaMin: 26000,
			weight: 1,
			color: '#6366f1'
		},
		{
			id: 3,
			name: 'KPI Conversion',
			minWidth: 210,
			areaMin: 26000,
			weight: 1,
			color: '#8b5cf6'
		},
		{
			id: 4,
			name: 'Grafica Flujo',
			minWidth: 340,
			minHeight: 180,
			measureHeight: (width) => Math.round(width / 1.8),
			weight: 2,
			color: '#10b981'
		},
		{
			id: 5,
			name: 'Tabla Registros',
			minWidth: 280,
			areaMin: 75000,
			weight: 1,
			color: '#f59e0b',
			isList: true
		}
	];
}

export function createExtraElement(id: number): LayoutElement {
	const colors = ['#ec4899', '#14b8a6', '#f97316', '#a855f7', '#06b6d4'];

	return {
		id,
		name: `Modulo Extra #${id}`,
		minWidth: 220,
		areaMin: 32000,
		weight: 1,
		color: colors[id % colors.length]
	};
}

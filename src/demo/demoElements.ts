import type { LayoutElement } from '../layout/types';
import { createTextCardElement } from '../layout/textMeasure';
import type {
	TextCardSpec,
	TextWidthMeasurer
} from '../layout/textMeasure';

export interface LayoutPreset {
	id: string;
	nombre: string;
	descripcion: string;
	createElements: (measureTextWidth?: TextWidthMeasurer) => LayoutElement[];
	experimental?: boolean;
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

function createEditorialFeedElements(
	measureTextWidth?: TextWidthMeasurer
): LayoutElement[] {
	const createCard = (spec: TextCardSpec): LayoutElement =>
		createTextCardElement({ ...spec, measureTextWidth });

	return [
		createCard({
			id: 1,
			name: 'Indicador semanal',
			title: 'Ventas de la semana',
			body: 'Las ventas crecieron un 12% respecto al periodo anterior.',
			meta: 'RESUMEN · 2 MIN',
			minHeight: 120,
			color: '#0ea5e9'
		}),
		createCard({
			id: 2,
			name: 'Cita editorial',
			title: 'Una idea para hoy',
			body: '“La claridad aparece cuando dejamos espacio para pensar.”',
			meta: 'CUADERNO DE NOTAS',
			color: '#a78bfa'
		}),
		createCard({
			id: 3,
			name: 'Resumen de producto',
			title: 'Disenar con calma',
			body: 'Un equipo pequeno replanteo su panel de trabajo. En lugar de sumar controles, organizo la informacion alrededor de las preguntas que las personas necesitaban responder.',
			meta: 'PRODUCTO · 5 MIN',
			color: '#34d399'
		}),
		createCard({
			id: 4,
			name: 'Cronica extensa',
			title: 'La ciudad despues de la lluvia',
			body: 'La manana comenzo con calles vacias y ventanas encendidas. En el mercado, los puestos abrieron poco a poco mientras el agua corria entre las piedras.\n\nAl mediodia, el barrio habia recuperado su ritmo. Una panaderia saco las primeras bandejas y la gente se detuvo a conversar bajo los toldos todavia humedos.\n\nPor la tarde, el cielo se despejo. Quedaron reflejos en las aceras y una sensacion compartida de que el dia habia empezado de nuevo.',
			meta: 'CRONICA · 8 MIN · 3 PARRAFOS',
			minHeight: 260,
			color: '#f472b6'
		}),
		createCard({
			id: 5,
			name: 'Nota breve',
			title: 'Pequenos cambios',
			body: 'Reducir una decision innecesaria puede hacer que una herramienta se sienta mucho mas ligera.',
			color: '#f59e0b'
		}),
		createCard({
			id: 6,
			name: 'Analisis de datos',
			title: 'Lo que cuentan las tendencias',
			body: 'El promedio mensual parecia estable, pero ocultaba una diferencia importante entre dias laborables y fines de semana. Al separar las series, el equipo encontro una oportunidad para ajustar horarios y reducir tiempos de espera.',
			meta: 'DATOS · 6 MIN',
			minHeight: 200,
			color: '#6366f1'
		}),
		createCard({
			id: 7,
			name: 'Testimonio',
			title: '“Ahora entiendo que esta pasando”',
			body: 'La nueva vista no tiene mas informacion; tiene la informacion en el orden que necesitaba.',
			meta: 'MARTA · DISENO DE SERVICIOS',
			color: '#fb7185'
		}),
		createCard({
			id: 8,
			name: 'Articulo de investigacion',
			title: 'Leer antes de medir',
			body: 'Durante varias semanas observamos como las personas recorrían la misma pantalla de formas distintas. Algunas buscaban primero cifras, otras leian los comentarios y muchas alternaban entre ambos.\n\nEl hallazgo no fue que existiera un recorrido ideal. Fue que el contexto cambiaba lo que cada quien consideraba importante. Por eso el siguiente prototipo permite comparar vistas sin ocultar las diferencias entre ellas.',
			meta: 'INVESTIGACION · 7 MIN',
			color: '#10b981'
		}),
		createCard({
			id: 9,
			name: 'Cierre del boletin',
			title: 'Para seguir explorando',
			body: 'Prueba una estrategia distinta y observa que contenido gana espacio, cual se desplaza y que decisiones de diseno aparecen.',
			meta: 'BOLETIN REFORM · NUMERO 09',
			minHeight: 150,
			color: '#38bdf8'
		})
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
	},
	{
		id: 'editorial-feed',
		nombre: 'Feed editorial',
		descripcion: 'Tarjetas de texto breves, medianas y extensas para observar el reflujo.',
		createElements: createEditorialFeedElements,
		experimental: true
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

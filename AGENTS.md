# AGENTS.md — ReForm

Guía operativa para agentes y colaboradores que trabajen en este repositorio. Lee este archivo antes de modificar solvers, contratos de layout, pruebas o benchmarks.

---

## 1. Arquitectura y rutas del repositorio

- `src/layout/types.ts`: Contrato de entrada (`LayoutElement`, `LayoutOptions`, `LayoutMode`) y salida (`LayoutBlock`, `LayoutResult`).
- `src/layout/calculateLayout.ts`: Punto de entrada único (`calculateLayout`), resolución de alturas (`measureHeight` / `areaMin`) y validador geométrico global (`validateLayoutResult`).
- `src/layout/textMeasure.ts`: Adaptador puro de texto en dos etapas (`prepareText` y `layoutPreparedText`) y fábrica de tarjetas textuales (`createTextCardElement`).
- `src/layout/strategies/`: Implementación de las 8 estrategias (`masonry.ts`, `rows.ts` para `flex-wrap` y `justified-row`, `bento.ts`, `intrinsic-grid.ts`, `switcher.ts`, `asymmetric-split.ts`, `cluster.ts`).
- `src/layout/metrics.ts`: Cálculo de métricas comparativas (`contentHeight`, `fillRatio`, `stretchOverhead`, `meanCenterDisplacement`).
- `src/demo/demoElements.ts`: Presets base (`dashboard`, `landing-page`) y presets experimentales (`editorial-feed`, `visual-masonry`).
- `src/app/LayoutLab.ts` y `src/renderer/LayoutCanvasRenderer.ts`: UI interactiva y renderizado interpolado en `<canvas>`.
- `scripts/benchmark.ts` y `benchmarks/baseline.json`: El benchmark actual genera 48 combinaciones (`2 presets × 3 viewports × 8 estrategias`); el baseline guardado conserva 72 casos de una ejecución anterior. Los reportes alternativos incluyen también los presets experimentales.

---

## 2. Principios e invariantes no negociables

1. **Determinismo y reversibilidad sin estado:**
   - `calculateLayout(width, elements, options)` debe operar sin estado mutable entre llamadas. Redimensionar de `A → B → A` debe producir exactamente las mismas coordenadas, sin histéresis.
   - Esta garantía requiere que el callback `element.measureHeight(width)` provisto en cada elemento (cuando esté definido) también sea puro y determinista.
   - El adaptador de texto prepara glifos y segmentos una vez por tarjeta; `layoutPreparedText` debe ser puro y compartir la misma política de saltos de línea entre medición y renderizado.
2. **Cero acceso al DOM en el solver:**
   - Ningún archivo dentro de `src/layout/` puede leer `window`, `document`, estilos computados ni nodos del DOM. Las dimensiones provienen exclusivamente del contrato (`minWidth`, `minHeight`, `areaMin`) y del callback determinista `measureHeight(width)` (cuando no se provee `measureHeight`, `calculateLayout` deriva la altura de forma determinista mediante `areaMin / width`, respetando `minHeight`).
3. **Modelar la estructura, no el síntoma:**
   - Prohibido introducir excepciones, ramas o heurísticas acopladas a un preset específico (ej. detectar un "Hero" en `landing-page` o ajustar reglas según títulos de elementos).
   - Prohibido agregar pasadas post-hoc de reparación de colisiones que empujen bloques después de colocarlos; las estrategias deben producir geometría válida por construcción.
4. **Identidad y diferenciación de las 8 estrategias:**
   - Cada estrategia representa un modelo determinista propio dentro del laboratorio y debe conservar mecanismos distintivos frente al resto:
   - **`masonry`**: Estricto de **1 columna por elemento** (*shortest-column-first*), sin `colSpan` multicolumna y sin estiramiento vertical (`stretchOverhead === 0`). Si un elemento tiene `minWidth` mayor al ancho del track, ocupa una fila propia a ancho completo.
   - **`bento`**: Retícula discreta de `1..4` tracks (usa `MIN_TRACK_WIDTH = 180px` como mínimo para habilitar columnas adicionales, cayendo a 1 track cuando el ancho útil es menor) con `colSpan` enteros y colocación monotónica por perfil `trackBottoms`. Conserva `measureHeight(width)` sin estiramiento vertical (`stretchOverhead === 0`).
   - **`flex-wrap`**: Agrupación secuencial por `minWidth`, reparto equitativo del ancho sobrante en la fila y alturas medidas sin estiramiento (`stretchOverhead === 0`).
   - **`justified-row`**: Agrupación hacia una altura objetivo (mediana de alturas base de referencia) con anchos proporcionales a la relación de aspecto intrínseca de cada bloque, cerrando `usableWidth`.
   - **`intrinsic-grid`**: Calcula columnas iguales a partir del `minWidth` máximo de los elementos, llena filas en orden e iguala la altura de cada fila al máximo de sus bloques.
   - **`switcher`**: Umbral binario todo-o-nada: si la suma de `minWidth` y gaps cabe en `usableWidth`, distribuye todos los elementos en una sola fila horizontal igualando alturas; de lo contrario, los apila en una columna a ancho completo.
   - **`asymmetric-split`**: Divide los dos primeros elementos en proporción fija `65/35` si ambos mínimos caben en `usableWidth` (igualando su altura de fila); si no caben o para los elementos restantes, los apila a ancho completo.
   - **`cluster`**: Flujo compacto en orden que conserva el ancho intrínseco `minWidth` de cada elemento (acotado a `usableWidth`) y salta de renglón cuando el siguiente no cabe, sin estirar bloques para llenar la fila.
5. **Alcance real del validador global (`validateLayoutResult`):**
   - Verifica que todos los bloques queden dentro de `[padding, width - padding]`, que `width >= minWidth` (cuando `minWidth <= usableWidth`), que `height >= measuredHeight`, que no existan solapamientos (`ox > 1e-4 && oy > 1e-4`) y que la separación entre bloques vecinos sea `>= gap - 1e-4`.
   - La imposición de `minHeight` ocurre en la capa de medición (`measureHeight`) dentro de `calculateLayout`; `validateLayoutResult` comprueba `height >= measuredHeight` sin recalcular `minHeight` por separado.

---

## 3. Reglas de implementación y estilo

- **TypeScript estricto:** Prohibido usar `any`. Mantener tipado explícito y separación limpia entre solvers (`src/layout/`), estado de UI (`src/app/`) y renderizado (`src/renderer/`).
- **Hot path limpio:** En `calculateLayout` y las estrategias, evitar asignaciones innecesarias, mutaciones sobre los elementos de entrada o dependencias de animación (la interpolación visual vive exclusivamente en `LayoutCanvasRenderer.ts`).
- **Commits:** Seguir Conventional Commits (`tipo(área): descripción`).
- **Documentación:** Actualizar `README.md` en el mismo cambio si se modifica una estrategia pública, una métrica o un script.

---

## 4. Validación y benchmarks

- Usar siempre **`pnpm`** para todos los comandos del repositorio:
  - `pnpm test` — Ejecuta la suite de Vitest, incluidos los barridos geométricos de `320–1300 px` sobre `landing-page` y `editorial-feed` con `gap` `0`, `3` y `10` px.
  - `pnpm exec tsc --noEmit` — Verifica tipado estricto sin emitir archivos.
  - `pnpm run build` — Compila la aplicación de producción.
  - `pnpm benchmark` — Ejecuta `scripts/benchmark.ts` con los presets base y sobrescribe directamente `benchmarks/baseline.json` (48 combinaciones).
  - `pnpm benchmark -- --out benchmarks/text-content.json` — Incluye los presets experimentales, escribe la matriz completa en la ruta indicada y protege `benchmarks/baseline.json`.
- **Política del baseline:**
  - `pnpm benchmark` escribe directamente sobre `benchmarks/baseline.json`; ejecútalo únicamente cuando se apruebe actualizar la línea base oficial. Para experimentos comparativos, usa `--out <path>`; `editorial-feed` y `visual-masonry` solo se incluyen al escribir en una ruta alternativa.
  - Las métricas geométricas (`contentHeight`, `fillRatio`, `stretchOverhead`, `meanCenterDisplacement`) son deterministas y reproducibles; `executionTimeMs` depende del entorno y de la validación $O(n^2)$ incluida en `calculateLayout`.
- **Criterio de aceptación:** Pasar `pnpm test` no basta si una corrección viola la identidad del algoritmo o introduce deformación no deseada (`stretchOverhead > 0` en estrategias que deben preservar altura intrínseca).

---

## 5. Registro de decisiones y descartes (Decisions Log)

- **Bento por retícula discreta vs. *greedy free-rectangle packing*:** Se descartó el empaquetado voraz de rectángulos libres con reparación post-hoc porque generaba desalineaciones de grilla y colisiones en ciertos anchos, además de un bucle infinito por precisión flotante a `1243 px` (`gap: 10`). Se reemplazó por tracks discretos con `colSpan` enteros y `MIN_TRACK_WIDTH = 180 px` como mínimo para habilitar columnas adicionales (4 columnas en escritorio, 3 en tablet, 1 en móvil a `360 px`).
- **Separación de `Masonry` y `Bento`:** `Masonry` se restringió a 1 columna por elemento para no duplicar el comportamiento de spans multicolumna de `Bento`. Los elementos más anchos que un track ocupan una fila completa.
- **Separación de `Flex Wrap` y `Justified Row`:** `Justified Row` dejó de compartir el reparto equitativo de ancho de `Flex Wrap` y pasó a escalar anchos proporcionalmente según la relación de aspecto base hacia la mediana de alturas.
- **Descarte de `maxWidth` opcional en `ElementSpec`:** Se probó acotar el ancho máximo por elemento (`[minWidth, maxWidth]`) para evitar compresión prematura al reducir el viewport, pero se descartó porque rompía el ritmo visual y dejaba huecos irregulares dentro de las filas/celdas. Se mantiene el contrato `[minWidth, ∞)` con altura derivada de `measureHeight(width)` o `areaMin / width`.
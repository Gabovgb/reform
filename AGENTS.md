# AGENTS.md — ReForm

Guía operativa para agentes y colaboradores que trabajen en este repositorio. Lee este archivo antes de modificar solvers, contratos de layout, el adaptador DOM, pruebas o benchmarks.

---

## 1. Arquitectura y rutas del repositorio

- `src/layout/types.ts`: Contrato plano de entrada (`LayoutElement`, `LayoutOptions`, `LayoutMode`) y salida (`LayoutBlock`, `LayoutResult`). `id` acepta `string | number`; `LayoutOptions` admite `validate?: boolean` (`true` por defecto). Los elementos pueden incluir texto preparado, un descriptor visual `media` y datos de altura (`measureHeight`, `fixedHeight`, `aspectRatio` o `areaMin`); no hay composición jerárquica de grupos.
- `src/layout/calculateLayout.ts`: Punto de entrada del solver, validación de entradas (`validateInput`), resolución de alturas y validador geométrico global (`validateLayoutResult`), omitible en salida cuando `options.validate === false`.
- `src/layout/sizing.ts`: Helper público `resolveBlockHeight` que resuelve altura con prioridad `measureHeight` > `fixedHeight` > `aspectRatio` del elemento > `areaMin / width`, usando un ancho seguro y un fallback de altura. `calculateLayout` lo utiliza después de validar que el elemento tenga al menos una fuente de altura válida.
- `src/layout/textMeasure.ts`: Medición estimada y determinista por defecto, callback opcional para medir anchos, preparación de texto (`prepareText`), envoltura pura (`layoutPreparedText`) y fábrica de tarjetas (`createTextCardElement`). Los tokens largos se parten por grafemas; Canvas y DOM comparten el helper de padding y `layoutPreparedText` para las líneas. DOM añade `overflow-wrap: anywhere` como protección adicional.
- `src/layout/strategies/`: Implementación de las 8 estrategias (`masonry.ts`, `rows.ts` para `flex-wrap` y `justified-row`, `bento.ts`, `intrinsic-grid.ts`, `switcher.ts`, `asymmetric-split.ts`, `cluster.ts`).
- `src/layout/metrics.ts`: Cálculo de métricas comparativas (`contentHeight`, `fillRatio`, `stretchOverhead`, `meanCenterDisplacement`).
- `src/dom.ts`: Adaptador DOM opcional expuesto como subpath `reform/dom` (`observeLayout`). Gestiona `ResizeObserver` agrupado con `requestAnimationFrame` y busca nodos por `[data-reform-id]` con `CSS.escape`. Actualiza la altura del contenedor y posiciona sus hijos, o entrega el resultado mediante `onUpdate`. Con `autoHeight: true`, para elementos sin `measureHeight`, `fixedHeight` ni `aspectRatio` propios, activa `MutationObserver` y escucha eventos `load` en fase de captura para imágenes/video internos; mide `scrollHeight` fuera del core puro. `destroy()` desconecta observers y listeners.
- `src/demo/demoElements.ts` y `src/demo/proceduralMedia.ts`: Presets base (`dashboard`, `landing-page`), presets experimentales (`editorial-feed`, `visual-masonry`) y generador determinista de SVG Data URI. `visual-masonry` demuestra medios y captions; el descriptor `media` también puede usarse con otros elementos.
- `src/app/LayoutLab.ts`: UI, selección de preset/estrategia/backend, observación del ancho del escenario y medición tipográfica opcional. El loop de frames informa errores en `#layout-status` y sigue solicitando frames. `src/renderer/canvasTextMeasurer.ts` usa `OffscreenCanvas` cuando está disponible y un `<canvas>` como alternativa.
- `src/renderer/LayoutCanvasRenderer.ts` y `src/renderer/LayoutDomRenderer.ts`: Renderizadores que consumen la geometría del solver (indexados por `id: string | number`). Canvas interpola visualmente y cachea imágenes; DOM real reutiliza nodos posicionados por coordenadas, sin medirlos para retroalimentar el layout. Sus transiciones visuales no garantizan equivalencia píxel a píxel.
- `src/index.ts`, `src/dom.ts`, `vite.lib.config.ts`, `tsconfig.lib.json` y `tsconfig.dom.json`: API empaquetada como `dist-lib/index.js` (core sin DOM) y `dist-lib/dom.js` (adaptador DOM opcional), con declaraciones TypeScript y subpath `reform/dom`.
- `scripts/verify-lib.mjs`: Verifica en Node.js que el bundle `dist-lib/index.js` exporte la API del core, soporte las 8 estrategias y no arrastre dependencias de DOM, UI, demos ni renderizadores. Ejecutarlo después de `pnpm run build:lib`.
- `scripts/benchmark.ts` y `benchmarks/baseline.json`: El benchmark actual genera 48 combinaciones (`2 presets base × 3 viewports × 8 estrategias`); el baseline guardado conserva 72 casos de una ejecución anterior. Los reportes alternativos incluyen los 4 presets actuales. `scripts/stress-test.ts` es un script aislado para medir rendimiento y validez geométrica en `n = [100, 500, 1000, 2500]`.

---

## 2. Principios e invariantes no negociables

1. **Determinismo y reversibilidad:**
   - El solver no mantiene estado mutable entre llamadas. Con los mismos anchos, elementos, opciones y callbacks deterministas, `A → B → A` debe devolver las mismas coordenadas.
   - La altura base se resuelve en este orden: `measureHeight(width)` > `fixedHeight` > `width / aspectRatio` del elemento > `areaMin / width`; `resolveBlockHeight` protege el ancho con `max(1, width)`. `calculateLayout` exige que al menos una de esas fuentes sea válida y aplica después `ceil(max(minHeight, alturaBase))`.
   - Cada `element.measureHeight(width)` debe ser puro y determinista para que se garantice la reversibilidad. El adaptador DOM `autoHeight` es una integración externa que mide contenido vivo y puede cambiar de resultado cuando cambia el DOM.
   - `prepareText` prepara glifos y segmentos al crear la tarjeta; `layoutPreparedText` calcula líneas y altura sin estado. El callback opcional de medición tipográfica se inyecta desde fuera del solver.
2. **Frontera del DOM:**
   - Ningún archivo de `src/layout/` puede acceder a `window`, `document`, nodos ni estilos computados. El solver consume dimensiones y callbacks numéricos; no mide tarjetas en el navegador.
   - Toda interacción con el DOM vive fuera de `src/layout/`: en `src/dom.ts` (adaptador opcional `reform/dom` con `autoHeight`), en `src/app/` o en `src/renderer/`. La medición tipográfica Canvas es opcional y se realiza fuera de `src/layout/`; sus resultados se entregan como datos al crear elementos.
   - El adaptador opcional `reform/dom` sí mide `scrollHeight` cuando `autoHeight` está habilitado; mantiene esta lectura fuera del solver y debe desconectarse con `destroy()`.
3. **Anchos estrechos y padding efectivo:**
   - `calculateLayout` exige un ancho de contenedor finito y positivo. No impone un mínimo artificial de 320 px.
   - La UI redondea y limita el ancho del escenario a un mínimo de 1 px. En esos anchos enteros, el padding efectivo se limita para conservar al menos 1 px de ancho útil. Si un elemento tiene `minWidth` mayor que ese ancho útil, cada estrategia debe limitar su bloque al ancho útil y medir la altura con ese ancho.
   - No producir anchos negativos, bloques fuera del contenedor ni colisiones, incluso cuando el viewport sea menor que los mínimos de los elementos.
4. **Modelar reglas generales, no presets:**
   - No añadir excepciones acopladas a un preset, nombre o título de elemento.
   - No reparar colisiones desplazando bloques en pasadas posteriores; cada estrategia debe producir geometría válida por construcción.
5. **Identidad de las 8 estrategias:**
   - **`masonry`**: *Shortest-column-first*, estrictamente una columna por elemento; sin spans ni estiramiento (`stretchOverhead === 0`). Si `minWidth` supera el ancho del track, el elemento ocupa una fila completa.
   - **`bento`**: De 1 a 4 tracks discretos; `MIN_TRACK_WIDTH = 180px` habilita tracks adicionales. Usa `colSpan` enteros y el perfil `trackBottoms`; conserva alturas medidas sin estirar.
   - **`flex-wrap`**: Agrupa secuencialmente por `minWidth`, reparte equitativamente el ancho sobrante de cada fila y conserva las alturas medidas.
   - **`justified-row`**: Agrupa hacia una altura objetivo basada en la mediana de alturas de referencia. La relación de aspecto usa `minWidth / altura medida` (la altura se mide con `minWidth` o el ancho útil, si es menor). Reparte el ancho proporcionalmente a esas relaciones y cierra el ancho útil; vuelve a medir cada elemento a su ancho final, sin igualar forzosamente las alturas de la fila.
   - **`intrinsic-grid`**: Usa columnas de igual ancho, calculadas a partir del mayor `minWidth` (acotado al ancho útil), llena filas en orden y da a cada fila la altura de su elemento más alto.
   - **`switcher`**: Si la suma de mínimos (acotados al ancho útil) y gaps cabe, coloca todos los elementos en una fila, reparte el sobrante proporcionalmente a esos mínimos e iguala la altura de la fila. Si no, apila a ancho completo.
   - **`asymmetric-split`**: Divide los dos primeros elementos en una proporción 65/35, descontando el gap, solo si ambos mínimos caben; iguala la altura de esa fila. Si no caben, apila todos los elementos a ancho completo.
   - **`cluster`**: Flujo compacto y ordenado que conserva `minWidth` acotado al ancho útil; inicia otra fila cuando el siguiente elemento no cabe y no estira para llenar filas.
6. **Medios visuales:**
   - `media.aspectRatio` debe ser finito y positivo. El solver no deriva automáticamente la altura a partir de `media`; `measureHeight(width)` debe incluir la altura de imagen (por ejemplo, `round(width / aspectRatio)`) y cualquier caption.
   - La carga y el dibujo de imágenes pertenecen a los renderizadores. Canvas muestra un placeholder mientras carga y recorta la imagen con comportamiento equivalente a `object-fit: cover`; el DOM del lab usa una imagen dentro de un marco de altura derivada de `aspectRatio` sin medir el DOM para recalcular el layout. En el adaptador opcional `reform/dom`, `autoHeight` sí re-mide ante eventos `load` en fase de captura.
   - El preset actual usa SVG Data URI deterministas para funcionar sin descargas de red.
7. **Validador global (`validateLayoutResult`):**
   - Comprueba geometría finita, un bloque por elemento, límites horizontales y verticales, altura suficiente, `minWidth` cuando cabe en el ancho útil, solapamiento par a par y gap mínimo cuando dos bloques comparten proyección en el otro eje.
   - Para la comprobación par a par ordena una copia superficial de `result.blocks` por `y` ascendente (*Sweep Line*) con corte temprano cuando `b.y >= a.y + a.height + gap - 1e-4`, sin mutar `result.blocks`.
   - `options.validate === false` omite únicamente `validateLayoutResult` (mantiene `validateInput`).
   - El límite horizontal se evalúa con el padding efectivo, no necesariamente con el padding solicitado. La validación no recalcula `minHeight`: este ya forma parte de `measuredHeight`.

---

## 3. Reglas de implementación y estilo

- **TypeScript estricto:** Prohibido usar `any`. Mantener tipado explícito y separación limpia entre solvers (`src/layout/`), adaptador DOM (`src/dom.ts`), estado de UI (`src/app/`) y renderizado (`src/renderer/`).
- **Hot path limpio:** En `calculateLayout` y las estrategias, evitar asignaciones innecesarias, mutaciones sobre los elementos de entrada o dependencias de animación. Canvas interpola en `LayoutCanvasRenderer.ts`; DOM usa transiciones CSS. Ninguno de esos efectos debe cambiar la geometría calculada.
- **Commits:** Seguir Conventional Commits (`tipo(área): descripción`).
- **Documentación:** Actualizar `README.md` en el mismo cambio si se modifica el contrato público, una estrategia, una métrica, un preset o el comportamiento de los benchmarks.

---

## 4. Validación y benchmarks

- Usar siempre **`pnpm`** para todos los comandos del repositorio:
  - `pnpm test` — Suite Vitest. Incluye los presets y las 8 estrategias en viewports estándar (`1000`, `620`, `360`), un barrido de `landing-page` entre `320–1300 px` con gaps `0`, `3`, `10`, casos estrechos para todos los presets (anchos `24`, `80`, `120`, `160`, `200`, `240`, `280`, `319`; padding `0`, `16`, `24`, `32`; gap `10`) y un barrido de `visual-masonry` entre `50–1300 px` (gap `3`, padding `12`).
  - `pnpm exec tsc --noEmit` — Verifica el código de `src/` y `scripts/` sin emitir archivos.
  - `pnpm run build` — Ejecuta TypeScript y compila la aplicación de producción.
  - `pnpm run build:lib` — Compila los bundles de librería (`dist-lib/index.js`, `dist-lib/dom.js`) y genera sus declaraciones de tipos (`tsconfig.lib.json`, `tsconfig.dom.json`).
  - `pnpm exec node scripts/verify-lib.mjs` — Verifica en Node.js que el bundle de librería funcione sin DOM y mantenga separadas las fronteras del core.
  - `pnpm benchmark` — Ejecuta `scripts/benchmark.ts` con los dos presets base y sobrescribe `benchmarks/baseline.json` con 48 casos.
  - `pnpm benchmark -- --out benchmarks/experimental-content.json` — Incluye los cuatro presets actuales (96 casos), escribe en la ruta indicada y protege `benchmarks/baseline.json`.
  - `pnpm exec tsx scripts/stress-test.ts` — Ejecuta la prueba de estrés aislada (`n = [100, 500, 1000, 2500]`, 8 estrategias) comparando solver puro (`validate: false`) frente a validación *Sweep Line* (`validate: true`), sin tocar `benchmarks/baseline.json`.
- **Política del baseline:**
  - `pnpm benchmark` escribe directamente sobre `benchmarks/baseline.json`; ejecútalo únicamente cuando se apruebe actualizar la línea base oficial. El archivo guardado aún conserva 72 casos de cuando `pinterest-gallery` era un preset base; no lo regeneres como parte de una tarea no relacionada con benchmarks.
  - Para experimentos comparativos, usa `--out <path>`; `editorial-feed` y `visual-masonry` solo se incluyen al escribir en una ruta alternativa. Esa ruta se sobrescribe si ya existe.
  - Las métricas geométricas (`contentHeight`, `fillRatio`, `stretchOverhead`, `meanCenterDisplacement`) son deterministas y reproducibles; `executionTimeMs` depende del entorno y de la validación geométrica incluida por defecto en `calculateLayout` (*Sweep Line* sobre `y`, típico $O(n \log n)$ y peor caso $O(n^2)$, desactivable con `validate: false`).
- **Criterio de aceptación:** Pasar `pnpm test` no basta si una corrección cambia la identidad de una estrategia, rompe los límites geométricos o introduce estiramiento en estrategias que deben conservar altura medida (`masonry`, `bento`, `flex-wrap`, `justified-row`, `cluster`).

---

## 5. Registro de decisiones y descartes (Decisions Log)

- **Bento por retícula discreta vs. *greedy free-rectangle packing*:** Se descartó el empaquetado voraz de rectángulos libres con reparación post-hoc porque generaba desalineaciones de grilla y colisiones en ciertos anchos, además de un bucle infinito por precisión flotante a `1243 px` (`gap: 10`). Se reemplazó por tracks discretos con `colSpan` enteros y `MIN_TRACK_WIDTH = 180 px` como mínimo para habilitar columnas adicionales (4 columnas en escritorio, 3 en tablet, 1 en móvil a `360 px`).
- **Separación de `Masonry` y `Bento`:** `Masonry` se restringió a 1 columna por elemento para no duplicar el comportamiento de spans multicolumna de `Bento`. Los elementos más anchos que un track ocupan una fila completa.
- **Separación de `Flex Wrap` y `Justified Row`:** `Justified Row` dejó de compartir el reparto equitativo de ancho de `Flex Wrap` y pasó a escalar anchos proporcionalmente según la relación de aspecto base hacia la mediana de alturas.
- **Descarte de `maxWidth` opcional en `LayoutElement`:** Se probó acotar el ancho máximo por elemento (`[minWidth, maxWidth]`) para evitar compresión prematura al reducir el viewport, pero se descartó porque rompía el ritmo visual y dejaba huecos irregulares dentro de las filas/celdas. Se mantiene el contrato `[minWidth, ∞)` con altura derivada de `measureHeight(width)` o `areaMin / width`.
- **Contrato de `id: string | number`:** Se amplió para soportar identificadores de dominio reales (UUIDs, slugs, claves string) sin obligar al consumidor a mapear a enteros.
- **Adaptador `reform/dom` separado del core:** El motor puro en `src/layout/` permanece libre de DOM; `observeLayout` con `autoHeight` reactivo (`MutationObserver` + `load` en fase de captura + `rAF` + `CSS.escape`) vive en un subpath opcional para no acoplar la geometría al navegador.
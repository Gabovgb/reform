# ReForm

> Este repositorio no es una librería ni un framework (¿todavía?). Es un laboratorio en progreso para experimentar con motores de layout y descubrir qué enfoques resuelven mejor el problema.

---

## Manifiesto

Llevamos décadas construyendo interfaces con la misma metáfora: cajas dentro de cajas, reglas sobre reglas. CSS no está roto, hace exactamente lo que fue diseñado para hacer. El problema es que fue diseñado para un mundo donde las pantallas no cambiaban de tamaño.

Hoy el desarrollador tiene que imaginar cada contexto, escribir cada caso, y rezar para que nada colisione. Es un trabajo de predicción disfrazado de diseño.

Es un sistema frágil porque su modelo mental es el de **cajas con reglas fijas**. Alteras un elemento y desalineas tres componentes abajo. Agregas un breakpoint y introduces un conflicto nuevo. El sistema no sabe **ceder**, solo sabe **obedecer**, y cuando dos reglas se contradicen, falla. No es un problema de sintaxis, es más bien un problema de arquitectura.

CSS ha intentado resolver esto. Flexbox, Grid y Container Queries permiten que los elementos cedan y se adapten sin breakpoints explícitos. Pero lo hacen dentro de la jerarquía del DOM: un padre controla a sus hijos. ¿Se puede explorar otra forma de distribuir el espacio, donde los elementos negocien directamente entre sí sin depender exclusivamente de esa jerarquía?

Mientras pensaba en posibles soluciones, me vino a la mente la naturaleza. El agua no tiene `width`, `height` ni `flex` y, sin embargo, encuentra la forma de ocupar el espacio disponible. ¿Hay algo en esa idea que pueda inspirar otra manera de acomodar objetos dentro de un contenedor?

Empecé investigando mecánica de fluidos y terminé en otro lugar: soft body physics. A veces investigas una cosa y encuentras otra. Esa fue una primera dirección para el prototipo, no necesariamente la respuesta.

---

## La hipótesis

> *¿Es posible encontrar formas de distribuir elementos que se adapten mejor a espacios y restricciones cambiantes? ¿Qué modelos resuelven ese problema de manera más estable, predecible y útil?*

ReForm explora distintas respuestas a esas preguntas. No parte de que un modelo sea el correcto: el objetivo es probar enfoques y aprender qué funciona, en qué condiciones y con qué limitaciones.

---

## Qué es ReForm

Un **laboratorio experimental para motores de layout 2D adaptativos**.

No es una librería ni un framework. Es un espacio para prototipar y comparar maneras de resolver la distribución de elementos. La física de cuerpos blandos fue el primer enfoque, no un compromiso con la arquitectura final; ahora la exploración se orienta hacia motores deterministas.

En ese primer experimento, cada elemento se representaba como un cuerpo con propiedades físicas:

```json
{
  "id": "banner",
  "mass": 90,
  "stiffness": 0.9,
  "magnetism": 15
}
```

Estas propiedades pertenecen a ese experimento. Otros enfoques podrían necesitar datos, reglas o algoritmos distintos.

---

## Primer experimento: soft body physics

El primer prototipo probó **soft body dynamics simplificado en 2D**. Los elementos podían deformarse al colisionar; cuánto cedían dependía de su `stiffness`. Un elemento con rigidez alta resistía la deformación y uno con rigidez baja se adaptaba con mayor facilidad.

Las propiedades probadas hasta ahora son:

| Propiedad | Descripción |
|-----------|-------------|
| `mass` | A mayor masa, menor desplazamiento ante una fuerza |
| `stiffness` | Resistencia a la deformación |
| `magnetism` | Fuerza de repulsión entre objetos en colisión |

Esto no descarta que la física sea útil en otros problemas. La conclusión actual es más acotada: con los requisitos de ReForm, no se justifica que este modelo sea el motor principal.

## Antecedentes

Este no es el primer intento de resolver el problema. Revisar propuestas anteriores ayuda a entender sus objetivos, decisiones y limitaciones, y ofrece puntos de comparación para los experimentos de ReForm:

**CCSS — Constraint CSS (Greg Badros, 1999)**
Propuso un sistema de constraints para layout web. Demostró layouts responsivos que los desarrolladores de hoy todavía no reproducen fácilmente.  La propuesta permaneció ignorada fuera del ámbito académico durante [más de una década](https://gss.github.io/guides/ccss), hasta que Apple rescató el algoritmo Cassowary para su motor AutoLayout.

**Apple AutoLayout (OS X Lion)**
Tomó ideas de CCSS e implementó el algoritmo Cassowary. Se usa en el ecosistema de Apple y resuelve conflictos mediante prioridades numéricas. Esto ofrece control explícito, aunque requiere que el desarrollador decida qué restricciones deben ceder.

**Grid Style Sheets (GSS)**
Intentó llevar constraints a la web usando posicionamiento absoluto. Esa estrategia permitía resolver layouts fuera del flujo habitual del DOM, con compromisos en integración y en la forma de construir interfaces.

**Lo que ReForm puede aprender**
Estos enfoques hacen distintos compromisos entre control, flexibilidad, integración y complejidad. No se trata de asumir que uno de ellos es inherentemente mejor, sino de entender qué problema resuelve cada uno y contrastar sus resultados con los experimentos de ReForm. La experiencia de React Native con Cassowary, por ejemplo, dejó preguntas sobre cómo representar contenido dinámico —como el texto— con restricciones lineales rígidas ([contexto](https://news.ycombinator.com/item?id=13125093)).

---

## Inspiración directa

**[Pretext — Cheng Lou](https://github.com/chenglou/pretext)**

La idea nació viendo un video de **Midudev** donde presentaba el trabajo de Cheng Lou con Pretext. Pretext resuelve el layout de texto sin tocar el DOM y me quedé pensando: ¿por qué nadie ha hecho lo mismo para los objetos en el espacio? De ahí nació la idea de ReForm. (Aunque honestamente de solo investigar ya vi por qué.)

Pretext resuelve el layout y medición de texto sin tocar el DOM, usando matemáticas puras. Es muchísimas veces más rápido que los métodos tradicionales.

Pretext resuelve lo que hay **dentro** de los objetos y cómo fluye el texto. ReForm explora cómo distribuir los objetos **en el espacio**.

---

## Fuera del alcance (por ahora y quien sabe si para siempre)

- Semántica y jerarquía visual humana
- Cómo se consume el motor (API, componentes, CLI)
- Integración con frameworks existentes

ReForm explora la distribución espacial, no pretende resolver por sí solo la intención, la jerarquía visual ni la semántica de una interfaz. Una solución geométricamente válida no necesariamente será usable para una persona.

Un criterio importante para evaluar los enfoques será su previsibilidad: mismos inputs, mismo resultado. En los modelos de simulación, un paso fijo puede ayudar a que el resultado no dependa de la tasa de refresco, pero habrá que comprobarlo.

**Pregunta de expansión futura:** ¿Cómo podrían incorporarse la intención y la semántica como señales para un motor de layout? Por ejemplo, ¿debería una acción destructiva influir en la posición de un elemento?

---

## Preguntas y límites

Esto sería deshonesto si no admitiera los problemas que veo en el planteamiento y en los enfoques que pruebe.

**¿Qué aporta cada enfoque frente a ajustar reglas y prioridades?**
En un modelo físico se podrían asignar masa, rigidez y magnetismo; en un sistema de restricciones, prioridades numéricas. ¿Cuál resulta más fácil de controlar y produce mejores layouts? No lo sé todavía. El experimento debería ayudar a responderlo.

**Una solución válida no siempre es usable.**
Dos objetos pueden quedar en una posición matemáticamente correcta pero visualmente inútil. El motor resuelve la distribución, no necesariamente el diseño. Hasta dónde puede llegar sin intervención humana es algo que los prototipos deben ayudar a descubrir.

**La estabilidad.**
Algunos enfoques dinámicos podrían oscilar o tardar en asentarse cuando varios elementos compiten por el mismo espacio. Habrá que medir cuándo ocurre y qué estrategias pueden evitarlo.

**El determinismo.**
Para que los resultados sean comparables y reproducibles, los mismos inputs deberían producir el mismo layout. Si un enfoque depende del tiempo o de una simulación, habrá que comprobar si un paso fijo basta para garantizarlo.

---

## Pensamientos

No sé si esto es el camino correcto.

No soy investigador, ni científico, ni experto en motores de layout. Solo soy alguien que tuvo una idea y quiere ponerla a prueba. Y soy muy consciente de que el planteamiento puede estar completamente equivocado.

Me pregunto si el problema no es CSS en sí, sino la naturaleza misma del diseño visual, que necesita ser rígido, controlable y orquestado para ser útil. Si la intención humana no se puede delegar a un sistema. Si el layout siempre va a requerir predicción porque el diseño es, por definición, un acto de control. Más que un defecto del sistema, parece ser parte del oficio.

¿Y si el camino correcto no es un motor nuevo sino extender lo que ya existe? ¿Cómo quitarle al programador el trabajo de predecir sin cambiar el modelo completo?

Pero otras veces pienso... ¿y si no fuese así? ¿Y si el layout pudiera ser más fácil? ¿Y si pudiéramos quitarnos de encima parte del trabajo de predecir cómo se comportará cada elemento en cada pantalla?

Tal vez solo estoy divagando mucho.

---

## Stack

**Fase 1 — Exploración**
- TypeScript
- Canvas API
- Vite

Prototipos pequeños para explorar enfoques sin frameworks ni dependencias innecesarias. El comportamiento del layout es el protagonista. (Y yo, por ahora, solo quiero ver qué funciona.)

**Fase 2 — Optimización (si hace falta)**
- Evaluar alternativas según los resultados y los cuellos de botella

Rust y WebAssembly podrían ser opciones si las mediciones justifican optimizar el rendimiento. No son un paso decidido de antemano.

## Benchmark

Ejecuta `pnpm benchmark` para medir las estrategias con los tres presets base en desktop (1000 px), tablet (620 px) y móvil (360 px). El reporte JSON de 72 combinaciones se genera en `benchmarks/baseline.json`; incluye altura, ocupación, estiramiento, desplazamiento entre viewports y tiempo promedio por cálculo. El preset editorial experimental se excluye de esta línea base.

Para incluirlo sin alterar el baseline, ejecuta `pnpm benchmark -- --out benchmarks/text-content.json`. Una ruta relativa se resuelve desde la raíz del repositorio y no se permite apuntar `--out` al archivo oficial.

El benchmark realiza 20 iteraciones de calentamiento y promedia 100 cálculos por combinación. Las métricas geométricas son reproducibles; el tiempo depende del entorno y se acompaña con la versión de Node y la plataforma para contextualizarlo. El script está incluido en el chequeo habitual con `pnpm exec tsc --noEmit`.

La aplicación presenta el layout a pantalla completa. La Debug Toolbar flotante se abre o cierra con `Alt+D` y permite elegir preset y estrategia, alternar entre el ancho real de la ventana y uno simulado, ajustar `gap` y `padding`, y consultar métricas en vivo. El selector de renderizado permite comparar el canvas con tarjetas DOM reales, posicionadas exclusivamente con las coordenadas del solver y sin retroalimentar mediciones del DOM al layout.

El solver admite viewports CSS menores a 320 px. Si un elemento no cabe en el ancho útil de una sola columna, se ajusta a ese ancho y su altura se vuelve a medir; el texto largo se distribuye por grafemas para evitar que las tarjetas se salgan horizontalmente. En tarjetas textuales, el padding interior se reduce proporcionalmente y ese mismo ancho útil se comparte entre la medición, Canvas y el renderizador DOM. Si el `padding` solicitado no deja al menos 1 px de ancho útil, se reduce al máximo compatible con el viewport.

---

## Bitácora de investigación

*Las entradas se ordenan de la más reciente a la más antigua. El proceso es el producto (creo que eso es liberador).*
---

## 2026-12-15 — Geometría base y contenido tipográfico

Además de la línea base geométrica de `benchmarks/baseline.json` (72 combinaciones), evalué `editorial-feed`, un preset experimental con tarjetas de texto de longitudes distintas. En este preset, las alturas se calculan con el adaptador determinista de `src/layout/textMeasure.ts`, en lugar de derivarse de `areaMin / width`. El reporte experimental, `benchmarks/text-content.json`, incluye 24 combinaciones adicionales.

### Comparativa en `editorial-feed`

Valores para desktop (1000 px), tablet (620 px) y móvil (360 px). El desplazamiento medio compara los centros de las tarjetas entre los dos viewports indicados.

| Estrategia | `contentHeight` (D / T / M) | `fillRatio` (D / T / M) | `stretchOverhead` (D / T / M) | Desplazamiento medio (D→T / T→M) |
| :--- | :--- | :--- | :--- | :--- |
| **Bento** | **716 / 1118 / 1816 px** | 0.795 / 0.813 / **0.987** | **0 / 0 / 0** | 241.7 / 511.2 px |
| **Asymmetric Split** | 1267 / 1387 / 1849 px | **0.983 / 0.984 / 0.987** | 0.002 / 0.014 / 0.071 | 206.9 / 300.0 px |
| **Switcher** | 1370 / 1470 / 1816 px | 0.982 / 0.983 / **0.987** | **0 / 0 / 0** | **196.1** / 215.6 px |
| **Masonry** | 1597 / 1697 / 1873 px | 0.795 / 0.820 / 0.924 | **0 / 0 / 0** | **175.1 / 171.2 px** |
| **Flex Wrap** | 1322 / 1974 / 2350 px | 0.530 / 0.482 / 0.710 | **0 / 0 / 0** | 406.4 / 259.9 px |
| **Intrinsic Grid** | 1815 / 2040 / 2289 px | 0.642 / 0.864 / 0.924 | **1.000 / 0.864 / 0.289** | 451.2 / 312.8 px |
| **Justified Row** | 2304 / 2077 / 1892 px | **0.287** / 0.505 / 0.894 | **0 / 0 / 0** | 433.5 / 237.0 px |
| **Cluster** | 1642 / 2322 / 3389 px | 0.363 / 0.418 / 0.507 | **0 / 0 / 0** | 496.9 / 481.6 px |

### Hallazgos de este preset

1. **El tipo de contenido cambia el resultado de cada modelo.** En `pinterest-gallery`, con medios de relación de aspecto fija, Justified Row alcanza `fillRatio = 0.986` en desktop (`contentHeight = 1569 px`). En `editorial-feed`, baja a `0.287` y `2304 px` de altura. Al estimar las proporciones desde el tamaño base, las tarjetas breves reciben más ancho (hasta unos 563 px) y los artículos extensos menos (hasta unos 113 px), lo que aumenta sus líneas y su altura.
2. **Bento resulta más compacto que Masonry en este feed, sin spans grandes.** Los `minWidth` de las tarjetas rondan los 91–133 px. Masonry calcula hasta 10 tracks de unos 95 px a partir del mínimo menor; las tarjetas que no caben en un track ocupan una fila completa. Bento usa cuatro tracks de 241.75 px y todas las tarjetas tienen `colSpan = 1`; las distribuye mediante `trackBottoms` y conserva sus alturas medidas. En desktop da `716 px` de altura y `stretchOverhead = 0`.
3. **Igualar alturas de fila puede añadir bastante altura.** En Intrinsic Grid, `stretchOverhead = 1.000` en desktop significa que la altura añadida por igualación equivale a la suma de las alturas medidas; no es una medición directa de área vacía. En tablet el valor es `0.864`.
4. **Compacidad y desplazamiento de centros son métricas distintas.** En estos viewports, Masonry tiene el menor desplazamiento medio de centros entre estrategias: `175.1 px` de desktop a tablet y `171.2 px` de tablet a móvil. Bento es más compacto en desktop y tablet, pero registra `511.2 px` al pasar de tablet a móvil. Esto describe el cambio geométrico entre esos tamaños, no una medida universal de continuidad perceptual.
5. **El cálculo fue sub-milisegundo en esta ejecución.** El benchmark registró entre `0.135 ms` y `0.454 ms` por cálculo en Node.js; incluye el solver, la validación geométrica global y la medición de texto, sin acceso al DOM. El tiempo depende del entorno. El solver y Canvas comparten la política determinista aproximada de saltos de línea, no las métricas exactas de una fuente del navegador.

En este experimento, los resultados reflejan las hipótesis de cada estrategia: las proporciones estimadas de Justified Row y las filas uniformes de Intrinsic Grid penalizan este contenido tipográfico variable; la retícula discreta de Bento aprovecha sus tracks y alturas intrínsecas para compactar el feed. Son hallazgos de este preset, no una clasificación general de algoritmos.

---

## 2026-12-13 — ¿Traductor de intenciones?

Originalmente planeé 3 estrategias, pero mientras divagaba y desarrollaba me fui dando cuenta de que tal vez este proyecto no está llevando el rumbo que esperaba. Me volví a preguntar: *¿el diseño es una intención humana por naturaleza?*

Siguiendo este hilo de pensamiento y con mis 3 estrategias base, decidí investigar acerca de otras técnicas utilizadas comúnmente. Así fue como terminé con 8 estrategias bajo un mismo contrato determinista, con pruebas geométricas para validar sus reglas:

- **Masonry**
- **Flex Wrap**
- **Justified Row**
- **Bento**
- **Intrinsic Grid**
- **Switcher**
- **Asymmetric Split**
- **Cluster**

En la implementación actual, **Masonry** asigna cada elemento a una sola columna corta; si su `minWidth` no cabe, ocupa una fila completa. **Bento** es la estrategia con spans: coloca rectángulos sobre tracks discretos usando el perfil de altura. **Flex Wrap** conserva alturas medidas y reparte por igual el ancho sobrante; **Justified Row** agrupa según una altura objetivo basada en las alturas intrínsecas de referencia y calcula anchos proporcionales a la relación de aspecto. Son modelos deterministas del laboratorio, no implementaciones universales de cada patrón.

El preset experimental **Feed editorial** prepara el texto una vez y comparte la misma función de reflujo entre la altura del solver y las líneas dibujadas en Canvas. El modo predeterminado usa anchos aproximados por categoría, de forma determinista y sin DOM; el inspector permite compararlo con métricas reales de Canvas (`OffscreenCanvas`, con fallback a un canvas del documento). El solver sigue recibiendo solo anchos numéricos precalculados y no accede al DOM.

Como conclusión por hoy, ReForm empieza a parecer una especie de biblioteca de motores de layout que permite combinar intenciones de diseño en una misma pantalla. Todavía no existe esa funcionalidad, y anticiparla ahora sería apresurado: falta probar cómo reaccionan las estrategias con objetos distintos.

---
## 2026-12-10 — De simulador a motor determinista

Al principio quise que los elementos se comportaran como cuerpos blandos: que se repelieran, cedieran y encontraran un equilibrio. No quería solo un efecto visual. Esperaba que la simulación encontrara la distribución y que ese mismo movimiento sirviera para animarla. Intentaba resolver el layout y animarlo con un solo proceso.

Pasé tardes tratando de entender cómo modelarlo. Me faltaba un ancla física: no encontraba un fenómeno que me ayudara a decidir qué debían significar masa, rigidez y magnetismo para reglas como respetar anchos mínimos, apilar cuando falta espacio o generar scroll cuando falta alto. Las propiedades físicas no expresaban esas intenciones de forma directa, cada comportamiento nuevo parecía pedir otra regla o ajuste.

El rendimiento también daba pistas. El solver compara los cuerpos por pares, así que el número de interacciones crece como O(n²). Eso no demuestra por sí solo que la física sea una mala solución, pero, junto con la dificultad de controlar el resultado, me hizo preguntarme si valía la pena pagar ese costo. Me preocupa terminar reconstruyendo con un simulador caro el mismo tipo de excepciones que quería evitar: CSS con parches sobre parches.

Admitirlo me da algo de derrota. Hace meses sí pensé que podía ser una solución, aunque cara y complicada. No quiero fingir que esa hipótesis quedó refutada para cualquier problema, lo que descubrí es que no logré justificarla ni hacerla funcionar de manera fiable para ReForm. Quitar la velocidad tampoco bastaría: el resultado aún podría depender del estado inicial, del orden de las colisiones o de cuántos pasos se simularon.

Al experimentar con un cálculo determinista encontré otra dirección: obtener primero posiciones y tamaños a partir de las entradas y la estrategia elegida. Así puedo probar reflujo, mínimos, scroll y distintas formas de distribuir los elementos sin pedirle a una simulación que descubra esas reglas por interacción.

**Decisión provisional:** dejar de tratar soft body physics como la solución principal y explorar motores deterministas. “Reversible” significaría que volver al mismo viewport produce la misma geometría, sin importar la secuencia de redimensionamientos. La animación todavía podría existir, incluso tener una sensación física, pero sería una capa separada que sigue los destinos calculados. Si la física vuelve a tener sentido, tendrá que demostrarlo frente a esos requisitos, no ser una decisión tomada de antemano.

El determinismo no es una conclusión nueva, sino un requisito que estaba desde el inicio. La duda ahora es si la simulación física es una forma viable de cumplirlo y si ReForm puede aportar algo realmente distinto a las herramientas que ya existen (si me preguntas a mi, espero que si).

---

## 2026-12-09 — Estudihambre

Han pasado unos buenos meses. Estuve ocupado con el proyecto terminal de la universidad, afortunadamente todo salió bien y ahora soy egresado de Ingeniería de Datos. Esa fue la razón de mi ausencia, no tenía cabeza para pensar en el proyecto. Pero ahora he regresado yey.

Estos meses no fueron una pérdida. Cuando tenía tiempo, pensaba en cómo debería funcionar ReForm. Como uso EndeavourOS, descubrí KWin, el gestor de ventanas de KDE. Me pareció increíble la idea de dividir el espacio y asignar lugares. Mientras divagaba sobre eso, volví a pensar en el agua y, finalmente, en los contenedores de agua.

Ahora que reviso el repositorio, me da algo de ñañaras. También me di cuenta de que planteé mal el proyecto, mi intención no es casarme con una sola idea, sino experimentar para descubrir qué funciona y resuelve mejor el problema del layout. Así que modifiqué el README para reflejar ese cambio.

---
## 2026-07-05 — Dominios sin ser dominios

He estado ocupado con muchas tareas en la universidad, ya que estamos a punto de acabar las clases de verano, por lo que no he podido experimentar mucho. Sin embargo hace ya varios días, intenté llevar el motor a un escenario más ambicioso: 20 tarjetas estilo Pinterest en masonry. No funcionó como esperaba.

El jitter persistía. Los objetos peleaban por el mismo espacio vertical aunque hubiera scroll disponible justo abajo. Intenté parches en la pared inferior, cálculo de altura por volumen, desempate por ID en el Solver. 

Cada fix revelaba la misma raíz disfrazada de síntoma distinto.

La raíz: **el motor no tiene noción de espacio vacío disponible para reclamar, solo sabe reaccionar a presión de contacto directo.** Un objeto no sabe que hay un hueco libre más abajo en su columna, solo sabe que algo lo está empujando desde arriba y que la pared lo frena desde abajo.

Lo que falta no es un parche. Es una pieza conceptual que postergué varias veces: alguna forma de que los objetos sepan con quién están relacionados espacialmente, para negociar como grupo antes de competir individualmente contra el mundo exterior.

Pensando en cómo resolverlo sin imponer grupos desde el código, tuve una especie de epifanía y con mucha lucidez se me ocurrió algo a las 3:00 am: ¿y si el magnetismo no solo actuara al contacto, sino a distancia? Un objeto que "siente" a sus vecinos de lejos tendería naturalmente a agruparse con ellos y ese agrupamiento emergería de la física, no de una lista de IDs que yo declare en el código.

Básicamente estaría creando dominios, pero sin declararlos. Grupos que emergen de afinidad física entre cuerpos, no de una jerarquía impuesta.

*"Dominios sin ser dominios"* o bueno, *"Dominios implícitos"*

Eso es coherente con la hipótesis central del proyecto: el layout no debería requerir que el desarrollador organice nada, debería organizarse solo, a partir de las propiedades de cada objeto.

Queda pendiente explorar magnetismo de largo alcance como mecanismo de agrupamiento emergente, así como una forma más inteligente de calcular la altura del contenedor cuando hay muchos objetos. Por ahora, el motor vuelve a su configuración estable de 3 objetos.

---
## 2026-06-27 — Las paredes ahora respetan el stiffness

El 2026-06-22, mientras estaba en mi clase de diseño de juegos, se me ocurrio ver los gifs de las entradas anteriores y encontré la pieza que le daba al motor un comportamiento extraño: las paredes del contenedor ignoraban la personalidad de los objetos. Un objeto rígido (stiffness 0.9) se aplastaba contra el borde, y uno blando (0.3) parecía más duro de mover (como si los valores estuvieran invertidos)

El problema estaba en `applyContainerConstraints`. Las paredes forzaban la deformación siempre, sin repartir la fuerza entre deformación y movimiento como sí hace el `Solver` entre objetos. Modifiqué las cuatro paredes para que usen la misma lógica:
- `deformRatio = 1 - stiffness` - la parte que se convierte en deformación
- `moveRatio = stiffness` - la parte que se convierte en desplazamiento

Ahora un objeto rígido defiende su forma moviéndose, uno blando cede deformándose. El comportamiento es coherente en colisiones y en contacto con los bordes (Al menos mejor que antes).

Además, ajusté el magnetismo de los cuerpos a valores entre 10 y 20. Con este rango, la fuerza de repulsión basta para evitar solapamientos sin depender de constantes globales en el Engine o el Solver. El magnetismo ahora es una propiedad expresiva: un valor alto dice "no me gusta que me toquen wakala", uno bajo dice "soy tolerante al contacto".

El motor respira, los objetos negocian, se deforman, se apartan y se expanden cuando el espacio vuelve. Todavía quedan cosas por  (por), pero el núcleo de la hipótesis, que un sistema de energía puede resolver el layout mejor que las reglas, está más cerca de probarse.

**Pendiente:** Un detalle teórico a considerar, es que en pantallas extremadamente bajas, un cuerpo podría recibir compresión de altura desde dos paredes a la vez. No lo he visto ocurrir (creo), pero queda anotado como caso de prueba.

**Observado:**
Lo que si he notado, es que los objetos se acomodan mientras se cambia el tamaño de la pantalla dinamicamente, pero se pueden a llegar a acomodar diferente dependiendo de que tan rapido se mueva el cambio, propiedades de los objetos y el tamaño de pantalla inicial (Este ultimo es un problema, bueno, ya veremos).
![](./src/assets/demo4.gif)

---
## 2026-06-19 — Stiffness, mass, y aprender a leer el comportamiento del motor

Pasé buena parte del día persiguiendo algo que pensé que era un bug y terminó siendo una mezcla de confusión conceptual y valores mal escalados.

**Lo que vi primero:**

| Propiedad alta | Comportamiento observado |
|-----------------|---------------------------|
| `mass` alta | Defiende su posición — cuesta moverlo. |
| `stiffness` alta (0.9) | Se queda en su lugar, pero se deja aplastar y queda solapado debajo de otros objetos. Casi como hule. |
| `stiffness` baja (0.1) | No se deja aplastar fácil, pero sí es fácil moverlo. |

Esto parecía contradecir el nombre de la propiedad, "rigidez alta" debería significar que resiste deformarse, no que se deja aplastar. Sospeché del Solver, cambié fórmulas, las revertí.

También probé subir las iteraciones del solver (`repulsionIterations`, `constraintIterations` a 18-20). El solapamiento residual bajó, pero no es una solución real, solo le da al sistema más oportunidades de converger asintóticamente, a un costo de rendimiento que ya había anticipado en la entrada del O(n²). Lo dejo de lado por ahora.

**Lo que realmente pasaba:**

Tenía `mass` en 2, 3 y 1 para los tres objetos, valores demasiado parecidos entre sí. La diferencia relativa de `invMass` (lo que realmente determina cuánto se mueve un cuerpo en `applyForce`) era casi nula, así que el efecto de la masa no se notaba y todo el comportamiento raro parecía venir de `stiffness`.

Subí las masas a 20, 30 y 10. El solapamiento se redujo notablemente sin tocar una sola línea de código.

**El aprendizaje real del día:**

`stiffness` y `mass` son dos propiedades independientes, una decide cuánto cedes en forma, la otra cuánto cedes en posición. Pero además, son sensibles a la escala: con valores muy cercanos entre objetos, el motor no logra expresar diferencias de comportamiento claras. No basta con que las propiedades existan, los rangos numéricos también importan.

No fue un bug como tal, sino una mezcla de no entender bien el modelo y no darle a las propiedades suficiente rango para expresarse.

**Pendiente:** Sigo sin estar seguro de si hay algo invertido en el Solver o si todo el comportamiento extraño se explicaba solo por la escala. Habrá que probar con masas similares otra vez, ahora con más cuidado, para confirmar.
![](./src/assets/demo3.gif)

---
## 2026-06-19 — Scroll funcional

Hace un tiempo pensé que para resolver el solapamiento primero tenía que hacer que los objetos se muevan hacia abajo cuando no hay espacio suficiente.

Ahora el scroll ya se activa correctamente al achicar el viewport. Los cuerpos que alcanzan su altura mínima son empujados fuera del viewport y el canvas se expande para mostrar scroll real.

El problema es que sigue habiendo algo de solapamiento residual. Todavía no sé de dónde viene exactamente, puede ser el orden de las iteraciones, puede ser que el clamp de la pared inferior y el empuje hacia abajo compiten entre sí en algún punto. Hay que investigarlo.

![](./src/assets/demo2.gif)

---
## 2026-06-14 — La física no basta

Hoy corrí el prototipo por primera vez. Tres cuerpos: sidebar, content, card.

Esperaba que negociaran espacio según su masa y rigidez. Que el más rígido defendiera su tamaño, que el más flexible cediera, que encontraran equilibrio sin romperse.

Lo que vi:

- Los objetos se solapan cuando el espacio falta.
- Se traspasan cuando intentan expandirse.
- Subir magnetismo e iteraciones ayuda, pero no resuelve el problema de fondo.

La pista:

Las propiedades físicas no bastan para expresar intención de diseño. Un sidebar no es solo un objeto rígido: es un objeto que **no debe moverse ni deformarse bajo ninguna circunstancia**. Los demás deben fluir a su alrededor. La masa y la rigidez no alcanzan para decir eso.

Nueva hipótesis dentro de la hipótesis:

Quizás necesito dos tipos de objetos: estructurales (no ceden, son paredes internas) y flotantes (negocian entre sí en el espacio restante). Quizás el layout no es solo física: es física con restricciones de orden.

Probare añadir un flag `isStructural` a `Body` y modificar el `Solver` para respetarlo. Si funciona, el motor empezará a producir layouts reconocibles. Si no, aprenderé algo más.

![](./src/assets/demo.gif)
---
## 2026-06-13 — El problema de rendimiento como pista arquitectónica

Mientras pensaba en optimización y que los dispositivos no exploten intentando hacer cálculos, me di cuenta de algo que no esperaba.

El problema de O(n²), tener que calcular interacciones entre todos los objetos simultáneamente no es solo un problema de rendimiento. Es una señal de que el motor no debería operar globalmente sobre todos los objetos a la vez.

Y eso me dio una pista sobre la arquitectura correcta y es que sí: **necesitas niveles**.

- **Nivel micro** — física local dentro de un dominio. Pocos objetos, O(n²) manejable.
- **Nivel macro** — dominios que negocian entre sí. También pocos, también manejable.

Nunca calculas todo contra todo globalmente. La jerarquía no es solo una decisión de diseño, es la solución natural al problema de rendimiento.

O bueno... por ahora lo veo así.

---
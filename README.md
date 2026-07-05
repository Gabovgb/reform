# ReForm

> Este repositorio no es una librería, ni tampoco es un framework (todavía?). Es una investigación en progreso, una hipótesis sobre cómo debería funcionar el layout en la web, y el proceso de intentar demostrarla.

---

## Manifiesto

Llevamos décadas construyendo interfaces con la misma metáfora: cajas dentro de cajas, reglas sobre reglas. CSS no está roto, hace exactamente lo que fue diseñado para hacer. El problema es que fue diseñado para un mundo donde las pantallas no cambiaban de tamaño.

Hoy el desarrollador tiene que imaginar cada contexto, escribir cada caso, y rezar para que nada colisione. Es un trabajo de predicción disfrazado de diseño.

Es un sistema frágil porque su modelo mental es el de **cajas con reglas fijas**. Alteras un elemento y desalineas tres componentes abajo. Agregas un breakpoint y introduces un conflicto nuevo. El sistema no sabe **ceder**, solo sabe **obedecer**, y cuando dos reglas se contradicen, falla. No es un problema de sintaxis, es más bien un problema de arquitectura.

CSS ha intentado resolver esto. Flexbox, Grid y Container Queries permiten que los elementos cedan y se adapten sin breakpoints explícitos. Pero lo hacen dentro de la jerarquía del DOM: un padre controla a sus hijos. Lo que CSS no puede hacer es que dos elementos sin relación jerárquica negocien directamente su espacio en función de sus propias restricciones físicas.

Mientras pensaba en una solución, me vino a la mente la naturaleza. El agua no tiene `width`, `height` ni `flex` y sin embargo siempre encuentra la forma de ocupar el espacio disponible. ¿Existe alguna fuerza natural que explique cómo acomodar objetos dentro de un contenedor?

Empecé investigando mecánica de fluidos y terminé en otro lugar: soft body physics. A veces investigas una cosa y encuentras otra. (Aunque a veces me pregunto si esto no será una aberración innecesaria.)

---

## La hipótesis

> *Los sistemas de layout basados en reglas fallan en pantallas variables porque modelan el espacio como un problema de lógica. Un sistema basado en física modela el espacio como un problema de energía y los problemas de energía siempre tienen solución (o eso parece).*

ReForm investiga si ese principio puede aplicarse al layout de interfaces.

---

## Qué es ReForm

Un **motor de simulación física aplicado a layout 2D**.

No es una librería, y tampoco es un framework, es infraestructura. Lo que se construya encima queda fuera de su alcance.

La idea es tratar cada componente de interfaz como un cuerpo blando con propiedades físicas:

```json
{
  "id": "banner",
  "masa": 90,
  "rigidez": 0.9,
  "magnetismo": 15
}
```
> *Esto en realidad es solo una idea, ya veremos mas adelante cual serian las propiedades a tomar en cuenta.*

En CSS, cuando dos reglas colisionan, una se impone y la otra se descarta. En ReForm, la idea es que, cuando dos objetos colisionan, negocian el espacio, ambos pueden ceder, aunque no en la misma medida.

En teoría, si el motor simula las fuerzas entre objetos y encuentra el estado de menor energía, obtendremos una distribución espacial equilibrada para el espacio disponible.

---

## El modelo físico

ReForm utiliza **soft body dynamics simplificado en 2D**.

O al menos esa es la idea. A diferencia de los cuerpos rígidos, los objetos en ReForm estan pensados para que puedan deformarse al colisionar. Cuánto ceden depende de su `rigidez`. Un objeto con rigidez alta defiende su espacio. Un objeto con rigidez baja se adapta a lo que queda disponible.

Esto de funcionar, resolveria el problema de los sistemas de constraints: no hay conflicto porque los objetos más rígidos dominan el espacio y los más flexibles se acomodan alrededor. La jerarquía emerge de las propiedades, no de reglas impuestas.

**Propiedades del modelo:**

| Propiedad | Descripción |
|-----------|-------------|
| `masa` | Cuánto espacio defiende el objeto |
| `rigidez` | Resistencia a la deformación |
| `magnetismo` | Fuerza de repulsión hacia otros objetos |

---

> *Si me preguntas hoy, estas tres propiedades son suficientes para modelar lo que necesito. Pero no lo sé con certeza, lo descubriré en el prototipo, tal vez incluso puede que reformule el significado de las propiedades.*

## Antecedentes

Este no es el primer intento de resolver el problema, y creo que vale la pena entender por qué los anteriores no lograron resolverlo para la web dinámica y multiplataforma:

**CCSS — Constraint CSS (Greg Badros, 1999)**
Propuso un sistema de constraints para layout web. Demostró layouts responsivos que los desarrolladores de hoy todavía no reproducen fácilmente.  La propuesta permaneció ignorada fuera del ámbito académico durante [más de una década](https://gss.github.io/guides/ccss), hasta que Apple rescató el algoritmo Cassowary para su motor AutoLayout.

**Apple AutoLayout (OS X Lion)**
Tomó las mismas ideas de CCSS e implementó el algoritmo Cassowary. Funciona muy bien en el ecosistema de Apple, pero nunca llegó a la web. Su limitación: resuelve conflictos mediante prioridades numéricas, lo que traslada la responsabilidad al desarrollador de predecir qué restricción debe ceder. En la práctica, sigues modelando el espacio como un problema de lógica.

**Grid Style Sheets (GSS)**
Intentó traer constraints a la web reemplazando el motor de layout del navegador mediante un hack de posicionamiento absoluto. Mismo modelo mental de prioridades, rendimiento limitado y nula integración con el flujo natural del DOM.

**El patrón**
Todos los intentos anteriores trataron el espacio como un problema de lógica e inecuaciones matemáticas rígidas. Aunque Cassowary es ingenioso y funciona en entornos controlados, históricamente ha demostrado ser una experiencia hostil para el desarrollador cuando se aplica a interfaces dinámicas y multiplataforma: en los inicios de React Native, el equipo intentó usar Cassowary y descubrió que definir flujos dinámicos (como texto) con ecuaciones lineales rígidas era [insostenible](https://news.ycombinator.com/item?id=13125093). ReForm propone modelarlo como un problema de energía, donde la solución emerge de la negociación entre fuerzas, no de la imposición de una regla sobre otra.

---

## Inspiración directa

**[Pretext — Cheng Lou](https://github.com/chenglou/pretext)**

La idea nació viendo un video de **Midudev** donde presentaba el trabajo de Cheng Lou con Pretext. Pretext resuelve el layout de texto sin tocar el DOM y me quedé pensando: ¿por qué nadie ha hecho lo mismo para los objetos en el espacio? De ahí nació la idea de ReForm. (Aunque honestamente de solo investigar ya vi por qué.)

Pretext resuelve el layout y medición de texto sin tocar el DOM, usando matemáticas puras. Es muchísimas veces más rápido que los métodos tradicionales.

Pretext resuelve lo que hay **dentro** de los objetos y cómo fluye el texto. El trabajo con ReForm resolveria dónde van los objetos **en el espacio**.

---

## Fuera del alcance (por ahora y quien sabe si para siempre)

- Semántica y jerarquía visual humana
- Cómo se consume el motor (API, componentes, CLI)
- Integración con frameworks existentes

El motor encuentra la configuración de menor energía física, no necesariamente la más usable para un humano. La intención, la jerarquía visual y la semántica son capas superiores que este "motor" no resuelve (por ahora).

El motor debe ser determinista: mismos inputs, mismo layout. Esto se puede garantizar usando un paso de simulación fijo, independiente de la tasa de refresco del dispositivo.

**Pregunta de expansión futura:** ¿Puede el motor incorporar semántica como propiedad física? ¿Puede `semantica: "destructivo"` traducirse en una fuerza de repulsión?

---

## Las grietas en la hipótesis

Esto sería deshonesto si no admitiera los problemas que veo en mi propia idea.

**¿Es realmente diferente a ajustar prioridades?**
En Cassowary, el desarrollador asigna prioridades numéricas para resolver conflictos. En ReForm, se asignaria masa, rigidez y magnetismo (por ejemplo). La pregunta incómoda es: ¿cuál es la diferencia real? ¿Es más intuitivo pensar en "masa 90" que en "prioridad 750"? No lo sé todavía. Esto es como las matrioskas, una hipótesis dentro de la hipótesis, y el experimento debería responderla.

**La física no tiene sentido estético.**
El estado de menor energía no es necesariamente un layout usable. Dos objetos en equilibrio físico pueden quedar en una posición matemáticamente correcta pero visualmente inútil. El motor resuelve el espacio, no el diseño. Hasta dónde puede llegar sin intervención humana es algo que solo el prototipo puede responder.

**El jittering.**
Si dos objetos tienen propiedades similares y compiten por el mismo espacio, podrían nunca llegar a un equilibrio estable, oscilando indefinidamente. Es un problema conocido en motores de física y necesita una solución explícita en el motor.

**El determinismo.**
Un motor de física en tiempo real puede producir resultados ligeramente distintos dependiendo del dispositivo o la tasa de refresco. Para que ReForm sea útil, el layout debe ser reproducible: mismos inputs, mismo output. La solución propuesta es usar un paso de simulación fijo, pero queda por demostrar que funciona en la práctica.

---

## Pensamientos

No sé si esto es el camino correcto.

No soy investigador, ni científico, ni experto en motores de física. Solo soy alguien que tuvo una idea y quiere ponerla a prueba. Y soy muy consciente de que esta hipótesis puede estar completamente equivocada.

Me pregunto si el problema no es CSS en sí, sino la naturaleza misma del diseño visual que necesita ser rígido, controlable y orquestado para ser útil. Que la intención humana no se puede delegar a un sistema físico. Que el layout siempre va a requerir predicción porque el diseño es, por definición, un acto de control. Más que un defecto del sistema parece ser parte del oficio.

¿Y si el camino correcto no es un motor nuevo sino extender lo que ya existe? ¿Como quitarle al programador el trabajo de predecir sin cambiar el modelo completo?

Pero otras veces pienso... ¿y si no fuese así? ¿Y si el layout pudiera ser más fácil? ¿Y si pudiéramos quitarnos de encima parte del trabajo de predecir cómo se comportará cada elemento en cada pantalla?

Tal vez solo estoy divagando mucho.

No tengo las respuestas. Solo tengo la incomodidad de las preguntas y un canvas en blanco.

---

## Stack

**Fase 1 — Validación de hipótesis**
- TypeScript
- Canvas API
- Vite

Primero validamos que el modelo funciona. Sin frameworks, sin dependencias innecesarias. El motor es el protagonista.(Y yo, por ahora, solo quiero ver si funciona.)

**Fase 2 — Optimización**
- Rust → WebAssembly

Cuando la hipótesis esté demostrada, el núcleo migra a Rust para rendimiento real en el navegador.

---

## Bitácora de investigación

*Las entradas se ordenan de la más reciente a la más antigua. El proceso es el producto (creo que eso es liberador).*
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
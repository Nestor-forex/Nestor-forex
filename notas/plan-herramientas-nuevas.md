# Plan de las herramientas nuevas (2026-11-16)

Néstor pegó una conversación con otra IA (análisis de competencia, precios y
mejoras) y pidió: *«todas y cada una de las recomendaciones, sugerencias y
aportes las quiero sí o sí en mis apps»*. Este archivo es la lista, con lo que ya
existe, lo que falta, y lo que hay que decidir antes. **Es la fuente para retomar
el trabajo en cualquier sesión**: se actualiza al terminar cada pieza.

Estado: ⬜ por hacer · 🟨 en obra · ✅ hecho · ❓ falta una decisión de Néstor

## Lo que hay que construir

| # | qué | app | estado | depende de |
|---|---|---|---|---|
| 1 | **Arranque guiado con «Mis pares»**: al entrar la primera vez, preguntar qué opera y proponer pares con un toque, sin pantalla vacía | las dos | ✅ (PR, 2026-11-16) | nada |
| 2 | **Avisos inteligentes por contexto**: noticia de impacto alto para una divisa de tus pares en los próximos ~15-30 min; dos pares de tu lista muy correlacionados (Swing); spread de un par tuyo muy por encima de lo normal | las dos (la correlación solo Swing) | ✅ (PR, 2026-11-16) | nada |
| 3 | **Planes por app** (Swing, Intradía, plataforma completa) y **7 días gratis** (eran 14) | las dos | ✅ construido el 2026-12-15 (falta el cobro: la pasarela) | ver «Precios DECIDIDOS» abajo |
| 4 | **Insignias de disciplina y aprendizaje** (gamificación ética): premiar usar el stop, respetar el freno del día, completar lecciones; **nunca** premiar ganancias | las dos | ✅ (PR, 2026-11-16; las de lecciones y práctica, cuando existan) | nada (las de lecciones, del curso) |
| 5 | **Modo práctica** (paper trading ligero): anotar operaciones de práctica que la app sigue con precios reales y resuelve sola, separadas del Diario real | las dos | ✅ (PR, 2026-11-16; hay que publicar las reglas de Firestore) | nada |
| 6 | **«Qué es y qué no es» obligatorio antes del primer uso de la IA** | las dos | ⬜ | Qwen (fase 5) |
| 7 | **Página web de presentación + tutorial básico** con capturas reales | aparte | ⬜ | precios (3) para la sección de planes |
| 8 | **Curso detallado** para principiantes: teoría, ejemplos, fórmulas y ejercicios en demo, enlazado con las insignias y el modo práctica | las dos (y la web enlaza) | 🟨 módulos 0 y 2 hechos (2026-11-18) | 4 y 5 para los ejercicios |
| 9 | **Muro de análisis de la comunidad** (moderado) | las dos | ❓ | decidir quién modera y las reglas; ver abajo |
| 10 | **Diario: revisar cierres parciales y moneda de la cuenta** en la importación | las dos | ⬜ | un informe real con cierres parciales |
| 11 | **Vista ancha a voluntad** en PC, laptop y tableta (y el celular en horizontal): hoy la app es una columna de 430 px centrada aunque la pantalla sea ancha. Un botón para elegir vista estrecha o ancha | las dos | ✅ 2026-11-17 | nada |
| 12 | **Laboratorio: prueba tu propia regla** con años de mercado real y la misma vara honesta (y, después, que el vigía la anote hacia adelante) | las dos | ⬜ idea de Néstor (2026-11-18); ver `notas/curso-y-web.md` §6 | nada técnico; decidir cuándo |

## Lo que se me quedó fuera al hacer esta lista (Néstor lo señaló el 2026-11-17)

Releída entera la conversación original. Estas recomendaciones estaban y no
entraron en la tabla:

| qué | dónde lo dice | estado |
|---|---|---|
| **Riesgo en dólares en el modo práctica** («la app le muestra el riesgo en dólares, usando su calculadora») | rec. 3 | ✅ 2026-11-17 |
| **Gráfica de cada operación de práctica** (lo pidió Néstor con una foto; la otra IA dice «hacer un seguimiento de cómo habría evolucionado») | rec. 3 | ✅ 2026-11-17 |
| **Ejercicios del curso conectados con la práctica** («con los datos actuales del par X, ¿dónde colocarías tu stop basado en el ATR? Ingrésalo aquí») | rec. 3 | ✅ 2026-12-16 (cuatro lecciones; ver CLAUDE.md) |
| **Insignia «Analista constante»** (revisar el tablero 5 días seguidos) | rec. 5 | ✅ 2026-11-17 |
| **Insignias ligadas a módulos del curso** («Maestro de la correlación») | rec. 5 | ⬜ va con el curso (8) |
| **Exportar los análisis y los resultados de la práctica** | razonamiento de la otra IA | ✅ 2026-11-17 |
| **Arranque por tipo de trading** (tendencias, rangos, noticias), además de por divisas | rec. 1 | ✅ 2026-11-17 («¿Cómo operas?», siempre a la vista desde el 2026-11-18) |

Y lo que Néstor pidió además el mismo día: **cambiar «Mis pares» desde el mismo
Barrido** (✅ 2026-11-17).

## Lo que la otra conversación dio por hecho y NO existe todavía

- **La IA (Qwen)**: está diseñada (`puente-qwen/worker.js`) pero no instalada. Falta
  la cuenta nueva de Alibaba (cierre hasta el 2026-11-20).
- **La página web, el tutorial y el curso**: no existen. Hay material de base en
  `notas/guia-herramientas-suscriptores.md` y las explicaciones para suscriptores de
  `CLAUDE.md`.

## ⚠️ Lo que hay que decirle a Néstor antes de construir

1. **Dos instrucciones de la IA contradicen lo que se le dijo a la otra IA** («nunca
   da veredictos ni sugiere»): el Prompt 3 pide una «puntuación de convicción del 1
   al 10» y el Prompt 4 un veredicto «APROBADO / RECHAZADO». Se dejaron así a
   propósito para MEDIRLOS mientras las apps no sean públicas
   (`notas/qwen-conversacion.md`). Antes de abrir al público hay que decidir si se
   quedan, porque son justo lo que un regulador leería como recomendación.
2. **La medición diaria de Qwen** (analiza todos los pares por su cuenta, a la vista)
   choca con «jamás hace análisis por sí sola». Es un experimento, rotulado como
   tal, pero conviene decirlo igual de claro en la página web.
3. **Los números de la otra conversación son de blogs, no verificados**: retención 3×
   con watchlist, eToro 2×, −41 % desinstalaciones, conversión 30-50 %. Sirven para
   orientarse; **no se publican en la página web como hechos**.
4. **Su dato de conversión no aplica tal cual al pago anticipado**: el 30-50 % es de
   pruebas GRATIS con tarjeta guardada que se cobra al final. Pagar por adelantado
   con 2 semanas de regalo es otra cosa (un descuento en el primer pago). La idea
   sigue siendo buena; lo que no se puede es prometer ese porcentaje.
5. **Planes por app cambian el candado**: hoy UN solo `venceEl` abre las dos apps
   (comparten la colección `users`). Planes separados piden un vencimiento por app
   (`venceEl_swing`, `venceEl_intradia`), las reglas de Firestore, el robot de
   vencimientos y la pestaña Miembros. Y el cobro automático cada mes solo existe
   con tarjeta (Mercado Pago); Venezuela sigue siendo manual.
6. **El muro de la comunidad es el de más riesgo**: una publicación con «compra
   EUR/USD aquí» es una señal en tu app aunque la escriba otro. Hace falta decidir
   quién modera y qué se permite antes de construirlo; por eso va el último.
7. **Avisos de spread**: el puente de MT5 publica cada 15 min y solo con el PC
   encendido, así que «subió un 50 % en 5 minutos» no se puede; sí «está muy por
   encima de lo normal en la última lectura».

## ✅ Precios DECIDIDOS (Néstor, 2026-12-14)

Eligió por `AskUserQuestion`, con los costos y la competencia delante:

| plan | al mes | fundador (100 primeros, precio para siempre) |
|---|---:|---:|
| **Plataforma completa** (Swing + Intradía + curso + Asistente 8/día) | **24,99 USD** | **18,99 USD** |
| **Una sola app** (Swing o Intradía, con curso y Asistente 5/día) | **16,99 USD** | **12,99 USD** |

- **Prueba: ~~14~~ 7 días gratis** (Néstor, 2026-12-15), 2 preguntas al Asistente y sin internet; después paga o se cierra solo.
- **Fundadores:** precio promocional para siempre **y una semana más de uso**, una sola vez.
- **No eligió** precio por país (Venezuela, Argentina…) ni pago anual con
  descuento. No se construyen. Si cambia de idea, se añaden después.
- Lo que queda por suscriptor (aprox., con Paddle 5 % + 0,50 y ~2,10 de costos):
  ~21 USD la completa, ~13,50 una app; ~15,50 y ~10 a precio fundador.
- Por qué la completa sale más barata que dos sueltas (33,98): es la que se
  destaca.

**✅ Construido el 2026-12-15** (detalle en `CLAUDE.md`, «Los planes»). Lo que se
hizo, punto por punto:
1. Marcar en la ficha de cada miembro **a qué app tiene acceso** (hoy un solo
   `venceEl` y un solo `aprobado` abren las dos): reglas de Firestore, el
   robot de vencimientos, la pestaña Miembros y la entrada de cada app.
2. **8 consultas al Asistente** para la completa (hoy el puente tiene un solo
   `LIMITE_DIARIO = 5`), y el puente tiene que saber el plan de cada uno.
3. **Los 14 días** se pueden dar con el mismo `venceEl` (aprobar con
   vencimiento a 14 días). ⚠️ Antes de prometerlos en la web: confirmar cómo
   hace Paddle las pruebas gratis (si pide tarjeta) cuando conteste la carta.
4. **El precio fundador** necesita contar quiénes son los 100 primeros y
   cobrarles su precio cada mes (en Paddle, un precio aparte o un descuento
   que no caduca). Se cierra a los 100.

## Precios: lo que propuso la otra conversación (SIN decidir)

| plan | mes | año |
|---|---:|---:|
| Intradía | 19,99 USD | 159 USD |
| Swing | 24,99 USD | 199 USD |
| Combo | 34,99 USD (o 39) | 299 USD (o 349) |

Más «paga 1 mes, recibe 6 semanas». Antes estaba escrito 15 USD/mes con 1 mes gratis
(2026-09) y una opinión externa de 10-20 USD hoy y 30-40 con más historial
(2026-09-15). Sigue pendiente el precio por región (Venezuela, Argentina). **Lo
decide Néstor.**

## Precios: la recomendación actualizada (2026-12-12, SIN decidir)

Documento entero: https://claude.ai/artifact/F6nS6fKu17vpCuhDrJByZk

| plan | mes | año |
|---|---:|---:|
| Gratis | 0 | — |
| Swing | 16,99 USD | 169 USD |
| Intradía | 16,99 USD | 169 USD |
| Plataforma completa | 24,99 USD | 249 USD |

- Fundadores (100 primeros, precio congelado): 12,99 y 18,99. Región (Venezuela,
  Argentina…): 9,99 y 14,99. Prueba de 14 días. Extras: seguimiento 3 USD/mes y
  paquetes de consultas del Asistente pagados por adelantado.
- Néstor quiere separar Swing e Intradía y la recomendación es que sí, con lo
  común (curso, comunidad, Asistente, perfil) en los tres planes y la completa
  destacada. **Decidido (Néstor, 2026-12-12): la completa trae 8 consultas
  diarias al Asistente en vez de 5.** Se programa junto con los planes (hoy el
  puente tiene un solo `LIMITE_DIARIO = 5`).
- Néstor dice que estos precios están «muy por debajo de sus expectativas»,
  aunque le parece lógico el razonamiento. Pendiente de decidir.
- Motivo de no lanzar a 19,99/24,99/34,99: KairosBias bajó de 29 a 15 USD con
  plan gratis, y TradingView Essential cuesta 14,95.
- Costo por suscriptor: ~2,10 USD al mes normal, ~4,20 en el peor caso
  (Asistente, Firebase y la comisión de Paddle de 5 % + 0,50).
- Separar planes exige marcar en la ficha de cada miembro a qué app tiene acceso
  (hoy solo existe «aprobado»).
- Nombre propuesto para dejar de decir «apps»: **Nestor Forex Desk** (Desk Swing
  y Desk Intradía); alternativas Terminal, 360 y Lab. Evitar Signals/Señales,
  Pro, Profit, AI y Pulse (existe FX Pulse). Falta comprobar marca y dominio.

## Orden acordado con Néstor (2026-11-16)

**Primero, en este orden: 1 → 2 → 4 → 5 → 6 → 9 → 10.** Después, una por una:
**3, 7 y 8**, que para él van casi juntas (planes, página web y curso).

La 11 (vista ancha) la pidió en el mismo mensaje; va junto a la 1, porque las dos
tocan cómo se ve la app al abrirla.

⚠️ La 6 depende de Qwen (cuenta nueva de Alibaba, desde el 2026-11-20) y la 9 de
que Néstor decida quién modera y qué se permite: si se llega a ellas antes, se
salta a la siguiente y se vuelve después.

---

## Dos herramientas futuras (anotado el 2026-12-30, SIN construir)

Néstor las pidió desde otra conversación con la indicación expresa de **anotarlas,
no construirlas**. Tiene recordatorios cada tres días en Google Calendar.

### 1. Diario de operaciones con estadísticas — después del lanzamiento del 25 de enero

Lo pedido: primero manual (el suscriptor anota y la app calcula % de acierto, R:R
promedio, mejores pares y horarios); importar desde MT5 después.

⚠️ **Buena parte YA EXISTE, en las dos apps**, y conviene decirlo antes de
empezar para no rehacerlo:

| lo pedido | estado |
|---|---|
| anotar a mano | ✅ el Diario, desde la fase 1 |
| % de acierto | ✅ con su margen ± (`diagnostico.js`, «Tus números por grupos») |
| mejores pares | ✅ por par desde 8 operaciones, ordenado por cantidad (a propósito, no por acierto) |
| importar del bróker | ✅ **ya está**: MT4 (.htm), MT5 (.html) y CSV, desde el 2026-09-04 (lección m12-1) |
| **R:R promedio** | ✅ **hecho el 2026-12-30** en las dos apps (el realizado: ganancia media ÷ pérdida media; ver `CLAUDE.md`) |
| **horarios** | ❌ falta, y pide un dato nuevo: el Diario guarda el DÍA (`fecha`) y, desde el 2026-11-12, la hora de cierre (`cerradaEnMs`), pero no la hora de APERTURA |

O sea que lo que queda es: la hora de apertura y el corte por horario (Néstor
lo dejó para después, 2026-12-30), más lo que falta del importador (cierres parciales y la moneda de la
cuenta, anotado el 2026-11-17).

⚠️ Mismas reglas que lo que ya hay: cada número con su ±, sin color en el
acierto, y ningún consejo («opera a tal hora»). Un horario «mejor» con 10
operaciones es ruido.

### 2. Simulador vela a vela (replay) — cuando ya haya suscriptores pagando

Play, pausa, velocidad, órdenes, Stop-loss/Take-profit y saldo.

Lo que ya existe y se puede reusar: el modo práctica (`practica.js`) resuelve
operaciones con las mismas reglas que el Historial, y la gráfica de velas reales
(`GraficoPractica.jsx`). Las velas guardadas (`estado/historia.json`) son ~680
diarias en Swing y 700 de una hora en Intradía.

⚠️ **Antes de construir: revisar la licencia de los datos.** Las velas salen de
Twelve Data y sus condiciones pueden no permitir redistribuir el histórico en
una app de pago. Ojo, que es la misma pregunta que ya aplica a lo que la app
enseña hoy, y nunca se ha leído esa licencia: conviene leerla igual.

### La regla de precios de las dos (Néstor)

- Se avisa a los suscriptores de que están en desarrollo, **sin costo adicional**.
- Lo que se desarrolle sin costos se incluye **al mismo precio**.
- Lo que genere costos (por ejemplo, datos con licencia de pago para el
  simulador) se da **solo a quien lo pida por escrito**.

Es la misma regla de las mejoras del 2026-12-24 (`CLAUDE.md`, «Opinar con
regalo, votaciones de mejoras…»): nada le sube la mensualidad a quien no lo pide.

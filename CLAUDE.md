# Nestor Forex Swing — memoria del proyecto

> ⚠️⚠️ **ANTES DE PUBLICAR NADA, Y AL TERMINAR CADA TAREA GRANDE: recordarle a
> Néstor la lista de `notas/pendientes-antes-de-publicar.md`.** Lo pidió así
> (2026-11-19): **las apps no salen al público sin la «caja fuerte»
> activada**, y al activarla hay que recordarle las opciones A (proteger el
> curso) y B (proteger todo). Hoy está en la opción C: sin hacer.

App móvil de trading Forex para Néstor (administrador) y miembros invitados.
Barrido diario del mercado, diario de operaciones y calculadora de riesgo.
Ver `README.md` para el handoff de diseño original y `app/README.md` para
el README genérico de Vite.

**Renombrada de "Nestor Forex" a "Nestor Forex Swing" (2026-07-26)** para
distinguirla de su app hermana **Nestor Forex Intradía**
(`nestor-forex/nestor-forex-intradia`, repositorio separado): esta es la
de trading de posición (horas a días, velas diarias), la otra es para
intradía (velas de 1 hora, precio en vivo). Mismo cambio de
nombre en `App.jsx` (`NOMBRE_APP`), `index.html` y `vite.config.js`
(manifest de la PWA). La portada (`Splash.jsx`) ahora usa la imagen real
`app/public/trading_app_ui_v2.png` (globo + velas 3D) que subió el usuario,
recortada para mostrar solo el arte del medio — el título y el botón
"Entrar" son código real (no parte de la imagen) para que funcionen de
verdad, con paleta cian/blanco/verde a juego con esa imagen.

## Estado actual: fases 1–3 completas y publicadas

- **Fase 1** — Scaffold React + Vite + PWA, datos falsos, 6 pantallas + tablero
  completo del barrido. (PR #1, fusionado)
- **Fase 2** — Cálculos reales del barrido (fuerza relativa, EMA20/50, RSI
  Wilder, ATR%, setups) portados del prototipo a `app/src/lib/marketCalc.js`,
  con datos en vivo (entonces Frankfurter; hoy velas de Twelve Data).
  (mismo PR #1)
- **Fase 3** — Firebase Auth + Firestore reales, en el PR #2 (fusionado).
  Reemplazó el login local y el PIN de admin de prueba.

**App publicada:** https://nestor-forex.github.io/Nestor-forex/
(GitHub Pages, se republica solo con cada push a `main` vía
`.github/workflows/preview-pages.yml` — ver sección "Cómo se publica" abajo).

**Proyecto de Firebase:** `nestor-forex` (consola: console.firebase.google.com).
Config real ya está commiteada en `app/.env.production` (no es secreta: es
config de app web de Firebase, documentado como seguro de publicar).

**Administrador:** identificado por correo, no por PIN. Correo actual:
`nesdian2204@gmail.com` (constante `ADMIN_EMAIL` en `app/src/lib/firebase.js`
y hardcodeado también en `firestore.rules` — si cambia, hay que actualizar
AMBOS lugares y volver a publicar las reglas en la consola de Firebase).
Quien se registre con ese correo queda auto-aprobado (ver `useAuthUser.js`).

## Arquitectura

```
app/                          # la app real (React 19 + Vite 8)
  src/
    App.jsx                   # estado raíz: splash/auth/pendiente/app, tabs
    components/                # una pantalla o pieza de UI por archivo
      SetupDetalle.jsx         # detalle de un setup: gráfico + niveles + R/B (ver idea 5)
      SelectorIdioma.jsx       # botón de idioma (ver idea 7)
    lib/
      i18n/                    # idiomas: textos/<codigo>.js, crearT.js, index.jsx, idiomas.js
      firebase.js              # init de Firebase desde import.meta.env
      useAuthUser.js           # sesión + perfil Firestore en vivo, registrar/ingresar/salir
      useMembers.js            # listado en vivo de users/ para el admin
      useTrades.js             # diario de operaciones en users/{uid}/trades
      useMarketData.js         # lee el barrido que publica el vigía (no pide precios)
      marketCalc.js            # los cálculos puros (EMA/RSI/ATR/fuerza/setups)
      calc.js                  # calculadora de lote/riesgo
      reporte.js                # genera el .md descargable del tablero completo
      display.js, format.js, pairs.js, authErrors.js  # helpers de UI/formato
  .env.production              # config real de Firebase (SÍ va al repo)
  .env.example                 # plantilla para .env.local (dev local)
firestore.rules                # reglas de seguridad (ver abajo)
firebase.json                  # solo referencia a firestore.rules (sin Hosting configurado)
.github/workflows/preview-pages.yml   # build + deploy a GitHub Pages en cada push
```

### Reglas de Firestore (`firestore.rules`)
- `users/{uid}`: cada quien lee/crea solo su propio doc (`estado` forzado a
  `'pendiente'` al crear). Solo el admin puede `list` (ver todos), `update`
  el `estado` de otros, o `delete` (retirar).
- `users/{uid}/trades/{id}`: solo el dueño, y solo si su doc padre tiene
  `estado == 'aprobado'`.
- El admin se identifica en las reglas por `request.auth.token.email`, no
  por UID (evita el problema de "quién aprueba al primer admin").

### Cómo se publica
`preview-pages.yml` corre en cada push a `main` (y a la rama de trabajo
`claude/forex-barrido-diario-app-ws3bbu` mientras hay un PR abierto):
compila `app/` con Vite (`--base=/Nestor-forex/`) y publica a GitHub Pages.
**Importante:** el "environment" `github-pages` de GitHub solo permite
desplegar desde `main` — un push a cualquier otra rama compila bien pero el
job `deploy` falla al instante (sin logs) por política de GitHub, no por un
bug. Eso es normal y esperado; se resuelve fusionando a `main`.

Como la rama de trabajo actual **no** está en esa lista de `branches`, un
push a ella no dispara ningún workflow: en los PR salen **cero
verificaciones**, y eso es lo normal aquí, no una falla. La verificación
hay que hacerla a mano (compilar, y si el cambio es visual, abrirlo en un
navegador y mirar capturas).

No pude crear "Variables"/"Secrets" del repo desde este entorno (el proxy de
red de la sesión bloquea esos endpoints de la API de GitHub Actions) — por
eso la config de Firebase quedó commiteada directo en `.env.production` en
vez de inyectarse por CI.

## Limitaciones conocidas (a propósito, documentadas en la UI)
- Datos del barrido: **velas diarias reales** de Twelve Data (máximo, mínimo
  y cierre), una vela por día. Desde el 2026-08-09; antes eran los cierres
  del BCE vía Frankfurter — ver "Cambio de fuente de datos" más abajo. No hay
  intradía (para eso está la app hermana) ni spread/volumen real de bróker.
- El PIN de admin de las fases 1–2 ya NO existe; no confundir con nada de
  lo que quede en el historial de commits de esas fases.
- El ícono/manifest de la PWA (`app/public/pwa-*.png`) es un placeholder
  generado por `app/scripts/make-icons.mjs`, no un diseño de marca real.

## Ideas para seguir puliendo
El usuario pidió (2026-07-22) seguir mejorando la app "hasta dejarla
perfecta para ayuda de inversión en trading" y confirmó que quiere las 4
ideas propuestas ese día, empezando por la del gráfico. Estado:

1. ✅ **Hecho (2026-07-22):** gráfico/sparkline de precio por par + sus
   números (precio actual y % de cambio en 20 días) en el tablero completo.
   `Sparkline.jsx` (SVG puro, sin librería), datos vía `serie20`/`cambio20`
   agregados en `marketCalc.js` (`computarBarrido` y `derivarVista`). Verde
   si el cierre subió en esos 20 días, rojo si bajó. Solo en el tablero
   completo, no en la pestaña Barrido compacta (a propósito, para no
   saturar esa vista rápida).
   ⚠️ El usuario probó la app publicada y dijo "no vi muchos cambios" —
   ya se publicó bien (verificado por captura de pantalla contra un build
   real antes de fusionar), así que lo más probable es que: (a) haya
   mirado la pestaña Barrido compacta en vez de entrar a "Ver tablero
   completo →", donde SÍ está el gráfico, o (b) el service worker de la
   PWA le haya servido una versión en caché. Si en la próxima sesión
   sigue sin verlo, confirmar primero con captura de pantalla del usuario
   antes de asumir que el código está mal.
   📌 **Lección confirmada (2026-07-30):** el mismo "no aparece nada
   nuevo" volvió a pasar con la pantalla de detalle, y la captura que
   mandó Néstor lo resolvió en un minuto: estaba en el tablero completo
   correcto, pero **en la app de Swing buscando algo que solo existía en
   Intradía**. No era caché ni un bug. Moraleja doble: (a) pedir captura
   antes de teorizar, y (b) al terminar un cambio, decir explícitamente
   **en cuál de las dos apps** quedó — son casi idénticas por dentro y
   Néstor las usa las dos.
2. ✅ **Hecho (2026-07-24):** aviso de riesgo correlacionado en el Diario.
   Cada operación ahora se guarda como "abierta" o "cerrada" (checkbox
   "Sigue abierta" en el formulario; las abiertas no piden resultado USD
   todavía). Las operaciones abiertas muestran un botón "Cerrar" que pide
   el resultado final y las pasa a cerradas (`useTrades.cerrar`, usa
   `updateDoc`, ya cubierto por las reglas de Firestore existentes — no
   hubo que tocar `firestore.rules`). Si 2+ operaciones abiertas comparten
   una divisa (ej. EUR/USD y EUR/CHF comparten EUR), aparece una tarjeta
   de aviso arriba de la lista explicando que es "una sola apuesta más
   grande". Estadísticas (% ganadas, P/L) solo cuentan cerradas.
   `monedasDe()` en `pairs.js`, lógica en `DiarioTab.jsx`.
3. ✅ **Hecho (2026-07-24):** glosario in-app. Tarjeta colapsable
   "¿Qué significan estos términos?" (`Glosario.jsx`) al inicio del
   tablero completo, con definiciones simples de fuerza relativa, sesgo,
   tendencia, RSI, ATR%, EMA20/50, R/B, soporte/resistencia, stop-loss,
   take-profit e invalidación. Cerrada por defecto para no estorbar.
4. ✅ **Hecho (2026-07-24):** pulir apariencia de app instalada.
   - Ícono real: `make-icons.mjs` ahora dibuja 3 barras ascendientes en
     el verde de la app (motivo de tendencia alcista/velas) en vez del
     cuadrado sólido de antes. Se le preguntó al usuario si quería pasar
     su propio logo pero no respondió esa parte del mensaje, así que se
     hizo este diseño simple por defecto — si más adelante Néstor quiere
     un logo propio, se reemplaza regenerando `app/public/pwa-*.png` (o
     encargándole el diseño a alguien y pegando los PNG directo).
   - Pantalla de carga con marca: `CargandoApp.jsx` (eyebrow + nombre de
     la app + 3 barritas animadas) reemplaza el texto plano "Cargando…"
     tanto al abrir la app (mientras Firebase Auth resuelve la sesión)
     como mientras se carga el perfil de Firestore justo después de
     iniciar sesión. `Pendiente.jsx` (con su tarjeta ámbar) quedó solo
     para el estado real de "solicitud pendiente de aprobación".
   - Barrido visible sin internet: `useMarketData.js` ahora guarda en
     caché (localStorage) la última descarga exitosa sin importar el
     día, y si el fetch falla (sin conexión) la reutiliza mostrando un
     aviso ámbar "Sin conexión — mostrando el barrido guardado del
     [fecha]" en la pestaña Barrido y en el tablero completo. Antes solo
     se usaba la caché si era del mismo día; si cambiaba el día sin
     internet, la app mostraba error en vez de datos.

5. ✅ **Hecho (2026-07-30):** pantalla de detalle de la señal
   (`SetupDetalle.jsx`). Cada setup del tablero completo tiene un botón
   "Ver la señal en detalle →" que abre una pantalla propia con el gráfico
   de los últimos 20 cierres y los niveles dibujados encima: stop, precio
   actual y objetivo como pastillas a la derecha; soporte y resistencia
   como líneas de contexto. El color va por **lo que significa en plata**
   (rojo el stop, verde el objetivo), no por dirección del precio. Trae la
   relación riesgo/beneficio como barra proporcional con las distancias en
   pips (ámbar y con aviso si baja de 1:1.5), el escenario en texto, la
   tabla de niveles, el porqué (fuerza, RSI, ATR) y la invalidación.
   "Anotar en el Diario" precarga par, dirección y una nota con los
   niveles, y la deja como operación abierta (el lote no, porque depende
   de cuánto se quiera arriesgar).
   - Se hizo **primero en Intradía** (PR #5 de ese repo) y después se
     portó aquí (PR #14). Aquí **no lleva la línea del pivote** porque el
     barrido diario no lo calcula, usa EMA20 en vez de EMA9, y el pie del
     gráfico habla de días en vez de horas.
   - `mkSetup` en `marketCalc.js` adjunta un objeto `crudo` con los datos
     sin formatear. Los campos de texto que ya existían quedan intactos,
     así que el tablero y el reporte `.md` siguen igual — cambio aditivo.
   - El setup abierto se guarda por **nombre + lado**, no por objeto, para
     que la pantalla siga los datos si el barrido se recarga.
   - A propósito **no dibuja velas** (la fuente da un cierre por día, sin
     máximo ni mínimo: serían inventadas) y **no tiene botones de
     comprar/vender** (la app no está conectada a ningún bróker).
   - Revisar esta pantalla en un navegador de verdad valió la pena: en
     Intradía sacó a la luz dos errores que el build no ve (etiquetas de
     soporte/resistencia tachadas por las líneas que se pintan después, y
     un `id` de degradado fijo que hacía que dos gráficos en la misma
     página compartieran color — ahora `useId()`). Si se toca esta
     pantalla, volver a revisarla con capturas, no solo compilar.
6. ✅ **Hecho (2026-07-30):** arreglada la dirección de arranque del ícono
   instalable. El manifest tenía `start_url` y `scope` fijos en `'/'`, pero
   la app se sirve en `/Nestor-forex/`, así que el ícono de la pantalla de
   inicio abría la raíz del dominio (donde no hay nada) en vez de la app.
   **La app hermana tenía el mismo error** y se corrigió igual. Ahora
   ambos campos se **omiten** en `vite.config.js` para que
   `vite-plugin-pwa` los derive del `base` de Vite (su comportamiento por
   defecto), que el workflow pasa como `--base=/<nombre-del-repo>/`. Así
   queda bien en producción y en dev local (donde el base es `/`), sin
   una ruta escrita a mano que alguien tenga que recordar actualizar.
   ⚠️ Un ícono ya instalado guarda el `start_url` viejo: hay que
   **desinstalar y volver a instalar** la app, recargar no basta.
7. ✅ **Hecho (2026-07-30):** botón de idioma con **13 idiomas** (español,
   inglés, alemán, francés, portugués, italiano, chino, japonés, ruso,
   árabe, turco, hindi y coreano). Néstor pidió primero 3 idiomas, luego
   "muchos más", y se cerró en 13 incluyendo el árabe con su diseño
   volteado. Va en la cabecera, la portada, el ingreso y la pantalla de
   pendiente. Se hizo primero en Intradía (PR #7 de ese repo) y se portó
   aquí (PR #15).
   - `lib/i18n/textos/<codigo>.js`: un diccionario por idioma, 199 claves.
     `lib/i18n/crearT.js`: el motor, **sin React**, para que
     `scripts/reporte-diario.mjs` (que corre en Node) traduzca igual.
     `lib/i18n/index.jsx`: idioma actual, guardado en el dispositivo.
     `lib/i18n/idiomas.js`: lista de idiomas, cuáles son RTL y el `locale`
     de cada uno. `components/SelectorIdioma.jsx`: el botón.
   - El español es la fuente de verdad **y el respaldo, clave por clave**:
     un idioma incompleto muestra en español solo lo que le falte.
   - **Los términos de trading no se traducen** (RSI, ATR, EMA, Stop-loss,
     Take-profit, Pip, Spread, R/B, Forex) y la dirección va BUY/SELL en
     todos los idiomas menos español, que conserva COMPRA/VENTA.
   - ⚠️ **Lo que se guarda en Firestore NO se traduce**: `dir` sigue siendo
     `'Compra'`/`'Venta'` y `estado` sigue siendo `'abierta'`/`'cerrada'`.
     Solo cambia cómo se muestran. Si se tradujeran, las operaciones ya
     guardadas dejarían de coincidir. Lo mismo con los valores internos de
     `clasificar()` (COMPRA/VENTA/VIGILAR) y de `tend`.
   - Las frases que llevan números dentro son **funciones** en el
     diccionario, no concatenaciones: cada idioma ordena la frase distinto.
   - Las fechas usan el `locale` del idioma (`format.js` lo recibe): no
     basta traducir las palabras, cambia el orden de día y mes.
   - `sesionActiva()` pasó a llamarse `claveSesionActiva()` y devuelve la
     **clave**, no el texto: así sigue sirviendo desde Node y desde la app.
   - Errores que salieron al revisarlo en navegador, ya corregidos: el
     gráfico heredaba `dir="rtl"` en árabe y el texto de las etiquetas se
     dibujaba al revés (ahora el SVG se fija en `ltr`); en `DiarioTab` la
     letra `t` ya era cada operación y chocaba con la de traducir (pasó a
     `tr`); y `marketCalc.js` importaba sin extensión `.js`, que Vite
     resuelve pero **Node no** — habría roto el reporte diario.
   - Hay un script que compara los 13 diccionarios entre sí (mismas claves,
     mismos tipos, y ningún idioma con texto de otro alfabeto colado). No
     es paranoia: al escribirlos se coló una palabra rusa en el japonés y
     un carácter chino en el ruso.
   - Lo verificado es que **el sistema** funciona en los 13 idiomas, no que
     cada frase le suene natural a un nativo. Si alguien señala algo raro,
     se cambia una línea del archivo de ese idioma.
   - Para agregar un idioma: copiar `textos/es.js`, traducirlo, importarlo
     en `crearT.js` y añadir su entrada en `idiomas.js`. Nada más.

Otras ideas mencionadas pero no elegidas todavía (no implementar sin
confirmar primero):
- Historial/backtest de los setups sugeridos.
- Notificación por correo al admin ante solicitudes nuevas (necesitaría
  Cloud Functions — costo/infra nueva a evaluar).
- Dominio propio en vez de `nestor-forex.github.io`.
- (Explicaciones inline de términos para quien no sabe de trading quedó
  cubierta en buena parte por el glosario de la idea 3; si se retoma,
  sería para tooltips por término dentro de las tablas.)

## Landing page de venta / suscripción (2026-07-27, en curso)

El usuario pidió una **página web de presentación/venta de las señales**
(no las señales en sí — esas solo se ven dentro de las apps), publicada
como un **Artifact** (página HTML autónoma, no parte del repo/deploy de
GitHub Pages). Esto es un encargo aparte de las apps Swing/Intradía.

### Requisitos del usuario, tal cual los dio

**Mensaje 1 (el pedido original, en sus palabras):** quiere que la página
explique el beneficio de las dos apps para señales (swing e intradía) que
llegan "a las 08:00 am y 05:00 pm respectivamente", para que el suscriptor
copie y entre en la operación. Debe explicar los pasos para pagar la
mensualidad vía Binance, y que el usuario entienda que **se le retira el
acceso si no renueva el pago a tiempo**. Presentación profesional, vistosa
e interesante, con información detallada de qué hacen para dar las mejores
señales. Por ahora cubren swing e intradía; más adelante ampliarán a otros
activos y estrategias.

**Mensaje 2 (recomendación "de industria" que el usuario pegó y pidió
guardar tal cual):** el usuario compartió un análisis (aparentemente de
otra IA/fuente) recomendando estructura y estilo para la página, y pidió
explícitamente recordarlo tal cual quedó. Resumen fiel de esos puntos:

- **Estilo visual:** modo oscuro tipo "institucional-tech" (azul marino/negro),
  acentos vibrantes controlados para CTAs, tipografía sans limpia, gráficos
  de velas/redes abstractas en vez de fotos de stock.
- **Estructura de landing:** Hero (titular orientado a beneficio + CTA) →
  Problema vs. Solución → Beneficios clave (claridad de señales con
  entrada/SL/TP, doble estrategia, gestión de riesgo con R:B mínimo 1:2) →
  Explicación detallada de cada app → Precios (plan Intradía, plan Swing,
  plan Completo con descuento) → Flujo de pago Binance paso a paso →
  Política de renovación/cancelación como FAQ → Señales de confianza
  (disclaimer legal de riesgo, aviso de privacidad, contacto visible,
  transparencia del equipo).
- **Pago Binance sugerido:** elegir plan → abrir Binance, ir a "Pay" →
  escanear QR / ingresar ID del merchant → enviar comprobante/hash por
  WhatsApp/Telegram/correo → activación en menos de 1 hora con credenciales
  y enlaces de descarga.
- **Renovación:** ciclo de 30 días desde la confirmación del pago, sin cobro
  automático; si no se renueva antes del vencimiento el acceso se desactiva
  solo; recordatorio 3 días antes del vencimiento.
- **Disclaimer sugerido:** el trading en Forex conlleva alto riesgo, puede
  no ser adecuado para todos, los análisis son informativos/educativos, y
  resultados pasados no garantizan resultados futuros.

✅ **Horarios confirmados por el usuario (2026-07-27):** Intradía = 08:00 am,
Swing = 05:00 pm. Coincide con el mapeo del mensaje 2, que es el que ya
quedó usado en la primera versión del Artifact — no hubo que corregir nada.

El usuario también pidió (2026-07-27) agregar que **la app Intradía
también tiene el barrido/screener diario de mercado** (la misma idea que
en Swing — fuerza relativa entre divisas — pero adaptada a velas de 1
hora en vez de cierres diarios). Se agregó como viñeta en la tarjeta de
Intradía del Artifact.

⚠️ **Cambio de horario (2026-07-27, el mismo día):** el usuario pidió mover
el horario de **Swing de 5:00 pm a 10:30 am** (Intradía se queda igual, a
las 8:00 am). Ya se actualizó en el Artifact: el arco de 24h (posición del
marcador teal, gradiente), la tarjeta de la app Swing, el mock de señal,
los tres planes de precio y la leyenda del arco. También se ajustó el
texto "con el cierre diario ya confirmado" a "con el cierre del día
anterior ya confirmado", porque a las 10:30 am el día de trading todavía
no ha cerrado — ya no tiene sentido decir que el barrido llega después
del cierre del día. Si en el futuro se vuelve a mover el horario de
Swing, revisar ese mismo texto por la misma razón.

**Comportamiento real de datos en ambas apps (2026-07-27, aclarado por el
usuario):** cada app busca sus propios datos solo cuando alguien la abre
(no hay push ni backend empujando datos solo). Además, **Intradía se
sigue actualizando cada 15 minutos mientras la tienes abierta**, lo que
la acerca a señales en tiempo real y permite operar a cualquier hora del
día. Con esto el usuario pidió agregar dos aclaraciones a la landing:
- Recomendación: cerrar las operaciones antes de que cierre el mercado,
  aproximadamente a las 3:00 pm.
- La entrada de las 8:00 am sigue siendo la ideal para abrir operaciones,
  por el empalme entre las sesiones de Londres y Nueva York — así se
  aprovecha el arranque/inicio del mercado con las primeras señales de
  Nestor Forex del día.
Se agregó como nota destacada en la tarjeta de la app Intradía del
Artifact, más una línea general aclarando que ambas apps solo buscan
datos al abrirlas.

**Corrección (2026-07-27): Intradía ya está publicada, no es "Próximamente".**
El usuario aclaró que la app Intradía ya está construida y funcionando
(la creó en otra sesión de Claude Code, en el repo separado
`nestor-forex/nestor-forex-intradia`), con este detalle técnico real
que dio tal cual y que ya quedó reflejado en las tarjetas del Artifact:

| | Nestor Forex Swing | Nestor Forex Intradía |
|---|---|---|
| Para qué sirve | Operaciones de horas a días | Abrir y cerrar el mismo día |
| Fuente de precios | Twelve Data, 1 vela diaria (máximo, mínimo y cierre) | Twelve Data, velas de 1 hora |
| Tendencia | EMA20 / EMA50 | EMA9 / EMA21 (más rápidas) |
| RSI / ATR | ATR de Wilder sobre velas diarias; RSI sobre cierres | Sobre velas de 1 hora |
| Fuerza relativa | Ventanas de 1, 5 y 20 días | Ventanas de 1, 4 y 24 horas |
| Extra | — | Puntos pivote de sesión |

Confirmó por `AskUserQuestion` que la app Intradía está publicada en
GitHub Pages con el mismo patrón que Swing:
`https://nestor-forex.github.io/nestor-forex-intradia/` — ya se usó ese
enlace real en la tarjeta "Abrir la app Intradía →" del Artifact, se
quitó la insignia "Próximamente" y el texto "App en preparación", y se
actualizaron las viñetas de ambas tarjetas con estos datos técnicos
reales en vez de descripciones genéricas.

### Datos que el usuario NO confirmó (se usaron valores por defecto)
Se preguntó dos veces (precio de los planes, cómo mostrar el pago Binance,
canal de contacto, si ya existe link de la app Intradía) y no hubo
respuesta ninguna de las dos veces, así que se avanzó con valores por
defecto marcados para editar después:
- **Precios:** placeholders de ejemplo, claramente editables en el código.
- **Pago Binance:** flujo seguro sin exponer ID/QR real públicamente (se
  pide escribir por correo/WhatsApp para recibirlo) — evita que se clone
  un QR falso.
- **Contacto:** correo `nesdian2204@gmail.com` (el único dato de contacto
  real disponible).

Estos valores por defecto quedan pendientes de que Néstor los confirme o
corrija en una próxima sesión.

### ⚠️ Al desempolvar esto (nota del 2026-08-24)

Este bloque se escribió el 2026-07-27 y quedó sin fusionar casi un mes. Se
fusiona ahora porque es el ÚNICO sitio donde están escritos los requisitos
que dio Néstor para la landing; sin él se perderían. Pero la app cambió
debajo mientras tanto, así que antes de construir nada con esto hay que
comprobar contra el estado de hoy. Lo que ya se sabe que cambió:

- **La fuente de datos de Swing.** El 2026-08-09 pasó del BCE (un cierre
  por día, sin máximo ni mínimo) a velas diarias reales de Twelve Data. La
  tabla comparativa de arriba ya está corregida; cualquier texto de venta
  que hable de "tasas de referencia del BCE" para Swing es falso.
- **Los horarios de envío.** Aquí quedaron en Intradía 8:00 am y Swing
  10:30 am. Hoy quien manda avisos es el vigía de cada app, y el de Swing
  corre a las 15:50 UTC. Confirmar con Néstor antes de prometer una hora.
- **Los precios y el flujo de pago** siguen siendo valores de ejemplo. No
  publicar la landing sin que él los confirme.
- **Lo que la landing NO puede prometer todavía:** no hay ningún número de
  acierto verificado. Sobre 3 años, Intradía no tiene ventaja después de
  costes en ninguna de sus reglas, y en Swing lo único que mide positivo
  corre en la sombra sin enseñarse. Vender "señales con resultados
  positivos" antes de tener ese número sería vender algo que no existe.

## Convenciones de trabajo en este repo
- Rama de trabajo: **`claude/nestor-forex-review-pnue7l`** (la anterior,
  `claude/forex-barrido-diario-app-ws3bbu`, es la que sigue nombrada en
  `preview-pages.yml`). Si ya se fusionó su PR, reiniciarla desde `main`
  antes de seguir (no apilar commits nuevos sobre historial ya fusionado):
  `git fetch origin main && git checkout -B <rama> origin/main`.
  Ojo: los PR se fusionan con **squash**, así que el commit viejo de la
  rama NO queda como ancestro de `main` y el siguiente push necesita
  `--force-with-lease`. Antes de forzar, comprobar que la rama remota solo
  tenga historial ya fusionado (`git diff <tip-remoto> origin/main` sobre
  los archivos que tocó debe salir vacío).
- El usuario (Néstor) **no sabe programar** — cada explicación debe ser en
  términos simples, sin jerga, y cada paso que requiera clics en GitHub o
  Firebase debe darse número por número, indicando exactamente dónde hacer
  clic. Confirmar antes de fusionar PRs o tocar configuración compartida.
- Antes de cada fase/tarea grande, avisar qué se va a hacer y esperar
  confirmación (así se ha trabajado hasta ahora).

---

# Lo que se hizo el 2026-08-09

Tres cosas grandes, en este orden y por esta razón: primero arreglar de dónde
salen los datos, después medir si acierta. Al revés habría sido medir señales
calculadas con datos incompletos.

## 1. Avisos push al celular

Portado de la app hermana (`nestor-forex/nestor-forex-intradia`), que lo tenía
desde el día anterior. Néstor eligió avisos **de la propia app** (Web Push) en
vez de Telegram o correo, sabiendo que tomaba más días, porque es lo único que
permite que **cualquier miembro aprobado** active los suyos — no solo él.

Swing no tenía vigía, así que hubo que construírselo: sin algo que detecte
señales nuevas, no hay nada que avisar. Corre **una vez al día** (15:50 UTC),
no cada hora como el de intradía: las velas diarias cambian una vez al día.

```
app/src/sw.js                      # service worker propio: recibe el aviso
app/src/lib/push/vapid.js          # clave pública, compartida app+vigía
app/src/lib/push/soporte.js        # ¿puede este aparato?, y si no, por qué
app/src/lib/push/index.js          # activar/desactivar + guardar en Firestore
app/src/components/AvisosCard.jsx  # el interruptor, en la pestaña Barrido
app/scripts/vigia.mjs              # el vigía diario
app/scripts/lib/push-envio.mjs     # armar el mensaje y mandarlo
app/scripts/prueba-aviso-real.mjs  # mandar un aviso de prueba a mano
.github/workflows/vigia.yml
.github/workflows/prueba-avisos.yml
```

- Las suscripciones se guardan con `app: 'swing'` en la colección `pushSubs`.
  Los dos repos comparten proyecto de Firebase, así que **cada vigía solo debe
  escribirle a los aparatos de su app**. La prueba de avisos toma ese nombre
  del propio código (`APP`) en vez de tenerlo escrito, para que valga igual en
  las dos y nadie tenga que acordarse de cambiarlo al portarla.
- **Las mismas claves VAPID que intradía**, y el mismo JSON de cuenta de
  servicio. Néstor los pegó como secretos de ESTE repositorio también: los
  secretos son por repositorio, no por cuenta.
- ⚠️ **Los tres reportes por bolsa (Asia/Londres/NY) NO se portaron a
  propósito.** Aquí el precio se actualiza una vez al día, así que los tres
  llegarían con el texto idéntico. El reporte diario ya cubre eso.
- `idDe` tolera setups sin `tipo`: swing no tiene modo rango, y sin eso el
  identificador quedaría con la palabra "undefined" dentro para siempre.
- **Verificado con un aviso real que le sonó en el celular** (2 de 2
  entregados). Para volver a probarlo: Actions → "Probar los avisos al
  celular" → Run workflow. **NO** sirve lanzar el vigía para eso.

## 2. Cambio de fuente de datos: velas diarias reales

El más importante del día, y el que más cerca estuvo de salir mal.

**El problema.** El BCE publica solo el cierre de cada día. Con eso el ATR se
calculaba de cierre a cierre y los soportes salían de los extremos de los
CIERRES. Como **el stop se calcula desde el ATR**, salía demasiado estrecho.

**Lo medido** (`app/scripts/comparar-fuente.mjs`, Actions → "Comparar fuente
de datos"): el movimiento real es un **96% mayor** —mediana, rango +59% a
+171%—. Casi el doble.

| Par | Stop antes | Stop real | R/B que mostraba | R/B real |
|---|---|---|---|---|
| USD/CAD | **12 pips** | 40 | **14.99** | 4.70 |
| EUR/CAD | **12 pips** | 72 | **8.27** | 1.86 |
| GBP/CAD | **14 pips** | 92 | **8.01** | 1.59 |

Un stop de 12 pips en USD/CAD —que se mueve 40 en un día tranquilo— está
dentro del ruido normal. Y el denominador ficticio inflaba la relación
riesgo/beneficio hasta números que no existen en el mercado.

El filtro de R/B **no hubo que tocarlo**: pasan 8 con el método viejo y 7 con
el nuevo.

### ⚠️ El error que la medición destapó (no repetirlo)

La primera versión derivaba los cruces (EUR/CHF…) a partir de las divisas
contra el dólar. Para el máximo hay que combinar el máximo de una con el
mínimo de la otra, o sea **suponer que ambos extremos pasaron en el mismo
instante**. En velas de una hora (intradía) el error es pequeño; en velas de
un DÍA se dispara: daba ATR un **400% mayor del real** en los 7 cruces, que
habría puesto stops disparatados. Peor que lo que había.

Por eso `app/scripts/lib/velas.mjs` **pide los 14 pares DIRECTAMENTE**. Cuesta
14 créditos al día de los 800 gratis, y van en **dos tandas de 7 con una pausa
de 65 s**: el plan gratuito da 8 créditos por minuto y pedirlos de golpe daría
429 siempre.

### La app ya NO pide los precios

Frankfurter era gratis e ilimitado; Twelve Data da 8 consultas por minuto y
800 al día. Si cada miembro que abre la app pidiera los 14 pares, con un
puñado de personas se acabaría la cuota y con dos a la vez fallaría.

Ahora **el vigía consulta una vez al día y publica el barrido ya calculado**
en `estado/barrido.json` de la rama `datos`; `useMarketData.js` lee ese
archivo. Igual de fresco y aguanta los miembros que hagan falta.
`derivarVista` se sigue ejecutando en el navegador porque necesita el idioma.

⚠️ **`barrido.json` descarta `highs` y `lows` COMPLETOS al publicarse.** Son 300
números por par y solo los necesita el resolver, que corre en el propio vigía.

📌 **CORRECCIÓN DEL 2026-09-22 — aquí decía «de 9 KB a más de medio mega» y era
falso por un factor de DIEZ.** Medido sobre el archivo real de producción:
**11,3 KB hoy · 14,4 con 20 días de máx/mín · 15,7 con 30 · 52,6 con los 300**.

El número inflado **bloqueó una decisión durante mes y medio**: con medio mega
ni se discute, con 41 KB la pregunta es si aporta algo. Y de paso yo se lo
repetí a Néstor en el chat como si estuviera medido, sin haberlo medido — la
lección de siempre, otra vez.

Desde el 2026-09-22 **sí se publican `altos20` y `bajos20`** (+3,1 KB), para que
la pantalla de detalle dibuje velas reales. Los 300 completos siguen fuera,
pero **el motivo ya no es el tamaño**: solo los necesita «comprar la caída», que
corre en la sombra y no se enseña hasta pasar su listón — y el vigía no los
necesita publicados para anotarla, los tiene en la mano cuando corre.

⚠️ **Publicarlos NO gasta créditos de Twelve Data.** El vigía ya se baja los 300
extremos cada día para juzgar el historial; lo único que cambiaba es que los
tiraba antes de escribir el archivo. Los KB son datos móviles del suscriptor,
no llamadas a la API. Conviene tenerlo claro porque las dos cosas se confunden
solas.

### Otras cosas del cambio

- `computarBarrido(fechas, rates, rangosPar)`: `rangosPar` es **opcional**.
  Sin él se cae al método viejo **idéntico a antes**, y hay una prueba que lo
  comprueba (`prueba-marketcalc.mjs`) para que el cambio sea aditivo.
- ⚠️ `serie20` estuvo a punto de quedarse con los MÁXIMOS al reutilizar una
  variable: el gráfico dibuja **cierres**, no máximos. Tiene prueba propia.
- Los textos que decían "tasas de referencia BCE" eran falsos tras el cambio:
  corregidos en los 13 idiomas.
- Efecto práctico para Néstor: **con stops del doble de ancho, el lote baja a
  la mitad para arriesgar lo mismo.** La calculadora lo hace sola, pero los
  tamaños se ven distintos y no es un error.

## 3. Pantalla de historial: ¿acierta la app?

```
app/scripts/lib/resolver.mjs      # decide ganada/perdida mirando los días siguientes
app/src/lib/historialCalc.js      # las cuentas (compartido: Node y la app)
app/src/lib/useHistorial.js       # baja los datos de la rama `datos`
app/src/components/HistorialTab.jsx  # la pantalla (4ª pestaña)
app/scripts/prueba-resolver.mjs   # 22 comprobaciones, sin internet
```

**Aquí el cálculo es EXACTO en los 14 pares**, porque se piden todos directos.
En intradía los cruces se derivan y su pantalla tiene que separar cuentas
fiables de aproximadas; aquí esa advertencia sobra y se quitó. Un solo
porcentaje, y de fiar.

### Decisiones que NO hay que ablandar

- **Si un mismo día toca el stop y el objetivo, cuenta como PERDIDA.** El día
  solo guarda máximo y mínimo, no el orden. Se elige el peor caso a propósito:
  un historial que se equivoca a favor propio no sirve para decidir si
  arriesgar dinero.
- **El día en que aparece la señal no cuenta**, solo los posteriores: la
  entrada es a su cierre.
- Señales identificadas por `id@vistoEl`, no por `id`: la misma combinación
  par/lado reaparece y cada aparición es una operación distinta.
- Una señal cuyo día ya no está entre los 300 descargados se marca `caducada`
  en vez de reintentarse cada día para siempre.

## Estado y qué mirar la próxima vez

Todo verificado y publicado. El vigía corrió por primera vez el 2026-08-09 y
dejó 6 señales registradas.

⚠️ **Las 6 tenían R/B entre 0.58 y 0.85, o sea por debajo del filtro de 1.5,
así que ninguna despertó el celular.** Con los datos viejos varias habrían
mostrado R/B de 6, 8 o 15 —falsos, por el stop estrecho—. Es el filtro
haciendo su trabajo, pero **hay que vigilarlo**: si se repite que la app
encuentra señales y ninguna llega a 1.5, nunca sonará el celular. Puede
significar que el mercado está feo o que la fórmula del objetivo se queda
corta. El historial lo dirá.

Las tres preguntas abiertas, para revisar con una semana de datos:

1. **¿Acierta?** Ya está acumulando. Es el número que hace falta para vender.
2. **¿El filtro de 1.5 deja algo o deja seco?** Ver arriba.
3. **El reloj de GitHub se salta horas.** Medido en la app hermana: 3 corridas
   donde tocaban 13, con un hueco de 7,6 horas seguidas. Para un vigía diario
   importa menos que para uno por hora, pero si un día no corre, no corrió.

---

# El filtro del RSI en Swing (2026-08-25): NO funciona aquí

Medido de frente sobre 1.436 días (2021-06-09 a 2026-08-25), solo señales de
la app, vara neutra 1:1, spread descontado. Las mitades parten en 2024-05-07.

| Umbral | Ops | Acierto | Por 1R | 1ª mitad | 2ª mitad |
|---|---:|---:|---:|---:|---:|
| **Sin filtro (hoy)** | 1.785 | 48% | **−0,06** | −0,10 | −0,02 |
| Rechaza si RSI ≥ 80 | 1.828 | 47% | −0,07 | −0,11 | −0,03 |
| Rechaza si RSI ≥ 75 | 1.929 | 47% | −0,08 | −0,12 | −0,05 |
| Rechaza si RSI ≥ 70 | 2.108 | 47% | −0,08 | −0,10 | −0,05 |
| Rechaza si RSI ≥ 65 | 2.246 | 48% | −0,06 | −0,09 | −0,04 |
| Rechaza si RSI ≥ 60 | 1.859 | 47% | −0,08 | −0,06 | −0,09 |

**Ningún umbral mejora nada.** Sin filtro da −0,06 y con filtro va de −0,06 a
−0,08. Con la geometría real de la app, igual: −0,03 sin filtro contra −0,03 y
−0,04 con él.

`RSI_MAX` se queda en `null`. **Apagado.**

## Por qué esto era importante medirlo aparte

En intradía el mismo filtro sí mejora algo (−0,12 → −0,10) y se encendió en
70. Era tentador copiar el número. **Habría sido un error**: aquí son velas
diarias, otras medias y otro horizonte, y el RSI de un día no significa lo
mismo que el de una hora.

⚠️ **Regla para la próxima vez: lo que se mide en una app no vale para la
otra.** Son casi idénticas por dentro y por eso es tan fácil colar un número
prestado.

## El detalle que hay que entender antes de leer esta tabla

**Con el filtro salen MÁS operaciones, no menos** (1.785 → 2.108). Suena
imposible para un filtro, y no lo es: la app se queda con los 5 mejores por
lado. Cuando el filtro rechaza un par extendido, el siguiente de la lista SUBE
a ese hueco, y como entra y sale en fechas distintas, cuenta como operación
nueva.

O sea que el filtro **no quita señales: las cambia por otras**. La medición no
es "la app menos las malas" sino "la app con otras señales", y aquí las otras
no son mejores.

Esto se destapó al portar la prueba desde intradía, donde una comprobación
afirmaba "solo quita, nunca añade" y pasaba solo porque el mercado sintético
dejaba una sola señal. Está corregido en los dos repos.

## Lo que sigue siendo lo mejor medido en Swing

La regla de **reversión** (comprar lo débil, vender lo fuerte, con el RSI
estirado), que corre en la sombra:

| | Ops | Acierto | Por 1R con spread | 1ª mitad | 2ª mitad |
|---|---:|---:|---:|---:|---:|
| M2. Reversión con RSI estirado | 870 | 55% | **+0,09** | +0,14 | +0,05 |
| Las compras de la app | 917 | 49% | −0,03 | — | — |

Y el barrido de umbrales vecinos sale positivo en los seis (de +0,15 a +0,01),
que es la firma de un efecto real y no de una curva ajustada.

⚠️ **Pero en el historial REAL va 0 de 5.** Cinco operaciones no son nada, y
van en dirección contraria a lo medido. Por eso sigue en la sombra: hasta que
acumule 150-200 operaciones reales, el backtest y la realidad no se han puesto
de acuerdo.

---

# El objetivo, el stop, y el espejismo que NO era (2026-08-25)

Néstor vio su Historial en 89% de acierto con +252 pips sobre 9 operaciones y
pidió que se midiera con objetividad. Salieron dos respuestas, y una de ellas
desmiente lo que yo había predicho.

## 1. La pantalla de Historial NO engaña. Mi hipótesis era falsa

Yo dije que el número estaría inflado por una razón mecánica: como el objetivo
está más cerca que el stop, las ganadas se resolverían rápido y las perdidas se
quedarían colgadas en "en curso", así que la pantalla siempre enseñaría de más
las ganadoras.

**Medido sobre 1.768 operaciones en 5 años, eso no pasa:**

| | Ops | Mediana | Media |
|---|---:|---:|---:|
| Ganadas | 971 | 12 días | 19,0 |
| Perdidas | 797 | 13 días | 17,6 |

Tardan prácticamente lo mismo. Y simulando la pantalla en **216 fechas**
repartidas por los 5 años:

| | |
|---|---|
| Lo que habría MOSTRADO el Historial | 54,3% |
| Lo que esas señales acabaron dando | 54,5% |
| **El espejismo** | **−0,2 puntos** |

Cero. La pantalla dice la verdad.

⚠️ **Esto queda escrito porque yo presenté la hipótesis con seguridad antes de
medirla.** El razonamiento sonaba impecable —objetivo cerca, stop lejos, luego
sesgo— y era falso. La lección es la misma de siempre y sigue costando: un
mecanismo que suena convincente no es un resultado hasta que se mide.

**Consecuencia práctica:** el 89% de Néstor no es un artefacto de la pantalla.
Es simplemente una muestra de 9. Con 9 operaciones, un 89% real y un 55% real
no se distinguen — sacar 8 o 9 aciertos de 9 con una moneda al 55% tiene un 3,9%
de probabilidad, una de cada 26.

## 2. Mover el stop y el objetivo NO salva a la app

Doce combinaciones, mismas señales, mismos días, mismos pares. Con spread.

| Stop | Objetivo | Ops | Acierto | Por 1R | Hace falta |
|---|---|---:|---:|---:|---:|
| 1× ATR | 0,75× riesgo | 1.790 | 55% | −0,07 | 57% |
| 1× ATR | 1× | 1.789 | 47% | −0,08 | 50% |
| 1× ATR | 1,5× | 1.787 | 38% | −0,07 | 40% |
| 1× ATR | 2× | 1.787 | 31% | −0,09 | 33% |
| 1,5× ATR | 0,75× | 1.788 | 54% | −0,06 | 57% |
| 1,5× ATR | 1× | 1.785 | 48% | −0,06 | 50% |
| 1,5× ATR | 1,5× | 1.783 | 38% | −0,07 | 40% |
| 1,5× ATR | 2× | 1.773 | 31% | −0,07 | 33% |
| **2× ATR** | **0,75×** | 1.784 | **55%** | **−0,04** | 57% |
| 2× ATR | 1× | 1.778 | 48% | −0,05 | 50% |
| 2× ATR | 1,5× | 1.763 | 38% | −0,05 | 40% |
| 2× ATR | 2× | 1.751 | 30% | −0,12 | 33% |

**Las doce pierden, y las doce se quedan por debajo de su acierto de
equilibrio.** La mejor (−0,04) es peor que la geometría que la app ya usa
(−0,03).

La columna "hace falta" es la que evita el autoengaño: con el objetivo al 0,75
del riesgo hay que acertar el **57%** solo para empatar. Un acierto del 55% con
el objetivo cerca no es ganar dinero, y sin esa columna al lado es facilísimo
confundir las dos cosas.

## Lo que esto cierra

**El problema de Swing no es dónde se ponen los niveles.** No hay colocación
que rescate un sistema que acierta el 48% con la vara neutra. Mover el stop y el
objetivo reparte el resultado entre acierto y tamaño, pero no crea ventaja donde
no la hay.

⚠️ **No volver a proponer "ajustar el stop" o "alargar el objetivo" para Swing.**
Está medido en rejilla completa. Lo que falta no es geometría: es acertar la
dirección más del 50% con una vara honesta, y eso solo lo tiene, por ahora, la
regla de reversión que corre en la sombra.

---

# Fase 2 (2026-09-02): contar lo que cuesta operar de verdad

Hecha en **las dos apps**. Swing en el PR #32, Intradía en el #32 de su repo.

Hasta ahora el banco de pruebas descontaba **1 pip de spread, igual para todos
los pares, y nada de swap**. Las dos cosas empujaban en la misma dirección:
hacían que las reglas parecieran mejores de lo que son.

## El spread ahora va por par

EUR/USD cuesta menos de 1 pip; NZD/CHF o EUR/NZD cuestan 3 o 4. Con un número
único los cruces salían baratos, y son la mitad de la lista. Están en
`app/scripts/lib/costes.mjs`, **a propósito en el lado alto de lo normal**: si
el número final sale bien con costes generosos, sale bien de verdad.

Para afinarlos: abrir la plataforma con el mercado abierto y cambiar el número.
Es el único sitio donde hay que tocarlo.

## El swap: la diferencia grande entre las dos apps

En **Swing** cada vela ES un día, así que las noches salen de `diasTardados`.

En **Intradía** no, y ahí estaba la sorpresa. Parecía razonable ignorar el swap
—la app se llama Intradía— pero eso es la INTENCIÓN, no lo que pasa. Medido
sobre las 42 operaciones reales ya resueltas:

| | |
|---|---:|
| duración mediana | 9 horas |
| duración media | 17,9 horas |
| la más larga | 102 horas |
| **cruzaron al menos una noche** | **22 de 42 (52%)** |

Y **no se cuenta por duración sino por los cortes reales de las 22:00 UTC**:
una operación de 6 horas abierta a las 20:00 cruza uno, y una de 20 horas
abierta a las 23:00 no cruza ninguno. Depende de la hora de entrada. Eso es
`nochesEntre()` en el `costes.mjs` de Intradía.

⚠️ No se elige un número de swap: depende del diferencial de tipos de cada
momento y del margen de cada bróker, cambia mes a mes y no hay histórico. Se
barren cinco niveles y se enseña **a partir de cuál cambia la conclusión**.

## Lo que más valió: sacar `medir()` del script

`medir()` y el barrido de swap vivían dentro de `backtest.mjs`, que necesita
descargar miles de velas para arrancar. De ellos salen TODOS los números con
los que se decide encender o apagar una regla, y eran lo único sin comprobar.
Ahora están en `lib/backtest-nucleo.mjs` con `prueba-costes.mjs` (47
comprobaciones, un segundo, sin gastar créditos).

**No es teórico:** al sacar el barrido de swap del script apareció que llamaba
a `generarSenales` con los argumentos cambiados. El linter no lo veía —los dos
nombres existían— y el fallo no habría salido hasta después de gastar los
créditos del día.

⚠️ **Lección para portar pruebas entre las dos apps:** la de costes se copió de
Swing y fallaron 5 comprobaciones. No era un error del código: los datos de
mentira de Swing traen `diasTardados`, que en Intradía no se mira. **Una prueba
portada que falla suele estar diciendo que las dos apps son distintas ahí, no
que el código nuevo esté mal.** Mirar eso primero.

---

# La app ya no le pide los precios a Twelve Data (2026-09-02, Intradía)

Swing ya funcionaba así desde el 2026-08-09. Esto lo trae a **Intradía**
(PR #33 de su repo). Ya fusionado, publicado y comprobado con datos reales.

## Los dos problemas que cierra

1. **La llave viajaba dentro de la app.** Cualquiera que abriera la página
   podía sacarla del JavaScript descargado. Mismo agujero que el de
   Capital.com, mismo camino. Comprobado sobre el build: la llave ya no
   aparece en `dist/`, ni la palabra «twelvedata».

2. **El techo de suscriptores era peor de lo que yo dije.** No eran ~20: cada
   apertura costaba 7 créditos **y se repetía cada 15 minutos con la app
   abierta**. Ocho horas abierta = 224 créditos. **Tres personas agotaban los
   800 del día.** Y al agotarse la app no avisa: deja de traer precios.

## Cómo quedó, y por qué así

El vigía sigue **exactamente igual, una vez por hora**. No se tocó a propósito:
anota las señales, las juzga y manda los avisos, y el historial es lo único de
este proyecto que no se puede recuperar si se estropea.

Aparte va `app/scripts/publicar-barrido.mjs`, que **solo** baja, calcula y
escribe `estado/barrido.json` en la rama `datos`. Corre **cada 30 minutos**
(`.github/workflows/publicar-barrido.yml`, minuto 50):

| cadencia | créditos/día | por qué no |
|---|---:|---|
| solo el vigía, cada hora | 168 | el reloj de GitHub se salta horas (medidos huecos de 7,6 h): un salto dejaría la app con datos de la mañana por la tarde |
| cada 15 min | 672 | cabe en 800, pero sin sitio para el reporte diario ni el banco de pruebas |
| **cada 30 min** | **336** | menos de la mitad, y **cada hora tiene dos oportunidades** de publicarse |

Total del día: 168 (vigía) + 168 (publicador) + 7 (reporte) = **343 de 800**.

⚠️ Lo que se pierde es **nada de señales**: la app calcula sobre velas de una
hora YA CERRADAS, y esas no se mueven. Solo el precio de la hora en curso pasa
de refrescarse cada 15 min a cada 30.

## La llave YA NO está en ninguno de los dos repositorios (2026-09-03)

Cerrado en **Intradía** (su PR #35) y en **Swing** (PR #35 de aquí). Néstor creó
el secreto `TWELVEDATA_KEY` **en cada repositorio** —los secretos son por
repositorio, no por cuenta— y solo entonces se borró la línea de
`.env.production`. Al revés se habrían quedado sin precios el vigía y el
reporte diario.

Era **la misma llave en los dos**, y comparten los 800 créditos del día. Por eso
no bastaba con sacarla de uno: mientras siguiera publicada en el otro, seguía a
la vista de cualquiera.

### Cómo se comprobó, antes y después

**Antes de borrar nada:** en el log del workflow sale `TWELVEDATA_KEY: ***`
—GitHub solo enmascara así un secreto que **existe y no está vacío**— y el
reporte salió con precios reales. Como `leerLlave` usa **primero** el secreto,
la llave que funcionó fue la del secreto, no la del archivo.

**Después de borrarla:** se lanzó el reporte otra vez sobre el commit que ya no
tiene la llave, y salió completo con precios reales en 65 segundos. Lo mismo se
hizo en Intradía con el publicador del barrido.

⚠️ **SI SE AÑADE UN WORKFLOW NUEVO** que llame a estos guiones, hay que pasarle
el secreto o fallará:

```yaml
    env:
      TWELVEDATA_KEY: ${{ secrets.TWELVEDATA_KEY }}
```

📌 **Esto no es hipotético.** Al hacer el cambio en Intradía apareció que
`comparar-reglas.yml` llamaba a estos guiones y **se había quedado sin el
`env`**. Habría fallado la próxima vez que alguien lo lanzara, y con la llave ya
borrada, sin explicación. **Revisar TODOS los workflows antes de borrar una
llave, no solo los que uno recuerda.**

### Dos cosas más que salieron de aquí, sin arreglar todavía

⚠️ **Los workflows de Swing no tienen `timeout-minutes`.** Sin él GitHub deja
correr un trabajo hasta **6 horas**. Los de Intradía sí lo tienen (el vigía, 10
minutos). Si un día uno se cuelga, bloquea la cola media jornada.

⚠️ **TODA la API de GitHub Actions va con retraso, no solo el estado.**

El estado dijo `in_progress` durante 10 minutos de un trabajo que había
terminado en 65 segundos. Ya había pasado el 2026-08-28.

📌 **Y aquí me equivoqué en el momento, así que queda escrito:** al ver que los
logs daban 404 mientras el estado decía `in_progress`, concluí que *los logs sí
eran fiables* —404 mientras corre, disponibles al terminar— y lo di por bueno.
**Es falso.** En la corrida siguiente los logs dieron 404 durante **13 minutos**
de un trabajo que también había terminado en 65 segundos. El 404 no distingue
«sigue corriendo» de «el log todavía no está publicado».

**Lo que hay que hacer, entonces:** no deducir nada de que algo tarde en
aparecer. Esperar, reintentar, y **fijarse en las marcas de tiempo DENTRO del
log** cuando por fin llegue — ahí sí está la verdad de cuándo empezó y cuándo
terminó. Un reporte de Swing tarda ~65 s (dos tandas con una pausa de 65 s en
medio); si el log dice más, entonces sí pasó algo.

## Comprobaciones nuevas

`app/scripts/prueba-barrido-publicado.mjs`: corre el barrido sobre un mercado
inventado, lo publica, lo relee **pasando por JSON como el navegador** y exige
que `derivarVista` saque la vista idéntica. Vigila los dos fallos invisibles:
que **falte un campo** (la app se ve rara, no da error) y que **se cuele una
serie larga** (18 KB → más de 400).

⚠️ **El mercado inventado costó varios intentos y la razón importa:** el
primero era una tendencia limpia, daba ADX 100 y **cero setups**, porque una
tendencia sin retrocesos deja el RSI clavado arriba y el filtro los rechaza
todos. La prueba pasaba comparando dos listas vacías. Ahora cada divisa lleva
una onda de periodo medio **con su propia fase**. Si se toca ese mercado, mirar
que la comprobación de "más de cero setups" siga pasando.

## Textos que habían quedado falsos

El pie decía «precio en vivo (se actualiza cada 15 min)», verdad cuando la app
llamaba a la API ella misma. Corregido en los **13 idiomas**, junto con
«Descargando velas H1 en vivo…». Comprobado que los 254 textos siguen
coincidiendo en clave y tipo en los 13.

⚠️ Intradía **no tiene** el comparador de diccionarios que sí tiene Swing. Se
comprobó a mano esta vez. Si se vuelven a tocar los idiomas ahí, conviene
portarlo.

## Cómo se verificó de verdad

No solo compilando. Con **Chromium**, sirviendo la app compilada y
alimentándola con el `barrido.json` **real de producción**: la pestaña Barrido
y el tablero completo pintaron enteros, en español, con precios reales
(EUR/USD 1.1585, una señal de venta en USD/JPY con sus niveles) y **cero
errores de consola**. Ninguna llamada a Twelve Data.

⚠️ GitHub Pages está **bloqueado** desde el entorno de estas sesiones, así que
la app publicada no se puede abrir desde aquí; `raw.githubusercontent.com` sí
se puede. Chromium tampoco sale a internet solo: hay que pasarle el proxy
(`proxy: { server: process.env.HTTPS_PROXY }`), y aun así falla contra algunos
destinos. Lo que sí funciona siempre es bajar el archivo con `curl` e
interceptar la petición en Playwright con ese contenido.


---

# Fase 3 (2026-09-03): que las dos apps no se separen en silencio

Hecha en **las dos apps** a la vez, que es justo de lo que trata.

## El problema, con nombres y apellidos

Swing e Intradía viven en repositorios separados y son casi idénticas por
dentro. Cada arreglo hay que hacerlo **dos veces**, y cuando se olvida una, no
falla nada: las dos siguen compilando, las dos siguen publicándose, y la
diferencia queda ahí meses hasta que alguien la busca.

Ya había pasado cuatro veces documentadas:

- el `start_url` del ícono instalable apuntaba a la raíz del dominio en las dos;
- la pantalla de detalle de la señal se hizo en Intradía y hubo que portarla;
- la llave de Twelve Data se sacó de un repositorio y siguió publicada en el
  otro — y era **la misma llave**, así que no sirvió hasta hacerlo en los dos;
- y un cierre de etiqueta que quedó en otra línea sin ninguna razón, solo
  porque alguien editó una app y no la otra.

## Lo medido antes de tocar nada

De los 82 archivos de código, **76 existen con el mismo nombre en las dos
apps**. Comparándolos uno a uno salieron tres grupos:

| grupo | cuántos | qué son |
|---|---:|---|
| idénticos | 23 | el armazón: sesión, miembros, idioma, avisos, calculadora |
| casi idénticos (1-15%) | 13 | difieren por la identidad de la app… o por nada |
| genuinamente distintos | el resto | las apps de verdad |

## Lo que se hizo

**1. `src/lib/identidad.js`** — el único archivo de `src/` que sabe si esto es
Swing o Intradía: `APP`, `NOMBRE_APP` y `PREFIJO` (`nfs`/`nfi`). Tres líneas
distintas, el resto igual. Con eso, tres archivos más pasaron a ser idénticos.

**2. Se borró el ruido.** Cuatro archivos (`Auth`, `Pendiente`, `MiembrosTab`,
`CalculadoraTab`) diferían SOLO en dónde iba el cierre de una etiqueta. Se
comprobó por máquina que la diferencia era únicamente espacios antes de tocar
nada.

**3. `scripts/gemelos.mjs`** — el manifiesto: qué archivos DEBEN ser idénticos
(30 hoy) y, aparte, la lista de **PRIMOS** con el motivo escrito de por qué
cada uno difiere. Esa segunda lista es documentación pura y vale tanto como la
primera: evita que alguien "arregle" una diferencia que existe por una buena
razón.

**4. `scripts/prueba-gemelos.mjs` + `.github/workflows/gemelos.yml`** — compara
contra el otro repositorio (que es público, se clona sin credenciales) en cada
push, en cada PR y una vez al día. Lo del día suelto no sobra: **la divergencia
puede nacer de un cambio en el OTRO repositorio**, y eso no dispara nada aquí.

## Las dos decisiones que no hay que ablandar

⚠️ **La lista de gemelos va ESCRITA A MANO.** Sería más cómodo calcularla
("todos los que hoy son iguales") y sería inútil: en cuanto dos archivos se
separaran, saldrían solos de la lista y la prueba seguiría en verde. Una prueba
que se adapta a lo que encuentra no comprueba nada.

⚠️ **NO se unifica nada de trading.** Pares, umbrales, medias, geometría del
stop: distintos en cada app por buenas razones y medidos por separado. Está
comprobado que el filtro de RSI mejora Intradía y empeora Swing. `identidad.js`
lleva un aviso para que nadie meta ahí un número de esos.

## Dos fallos que salieron al probar la propia prueba

📌 **La prueba ignoraba la ruta que se le pasaba a mano.** La trataba como una
candidata más y, si no le cuadraba, seguía buscando por su cuenta — o sea que
un robot con la ruta mal escrita habría acabado comparando contra otra cosa y
pasando en verde. Corregido: si se le da una ruta, se usa **esa y ninguna
otra**, y si no vale, falla.

📌 **Y al comprobar que la prueba "muerde" me equivoqué yo:** el comando con el
que rompí un archivo a propósito no cambió nada (insertaba texto antes de un
`import` y ese archivo no tenía ninguno), así que interpreté un falso "no
detecta" como fallo de la prueba. Al romperlo de verdad, sí falló. **Antes de
concluir que una comprobación no muerde, comprobar que el daño se hizo.**

## Cómo se verificó

Lint, build y **todas** las pruebas sin internet en los dos repos. Y en
**Chromium**, las dos apps compiladas: arrancan en español, y al cambiar de
idioma cada una guarda con **su** prefijo (`nfs_idioma` / `nfi_idioma`) — que
era exactamente lo que podía romperse al extraer la identidad — con cero
errores de consola.


---

# Fase 4 (2026-09-03): la reversión SÍ aguanta el swap. Me equivoqué otra vez

## Lo primero: un error mío, dicho antes que el resultado

Antes de medir escribí, con seguridad, que el swap probablemente se comería la
ventaja de la regla de reversión. El razonamiento parecía sólido: «las
operaciones de Swing duran 12-13 días de mediana, o sea doce noches pagando; a
0,5 pips por noche son 6 pips, y sobre un riesgo de 60 eso es 0,10 — más que de
sobra para borrar un +0,08».

**Era falso, y el fallo estaba en el dato de partida.** Esos 12-13 días son con
la geometría REAL de la app. Con la vara neutra 1:1, que es con la que se mide,
las operaciones duran **5 días de mediana**. La mitad de noches, la mitad de
coste.

⚠️ **Es la SEGUNDA vez que presento un mecanismo convincente y resulta falso**
(la primera fue el espejismo de la pantalla de Historial, el 2026-08-25). Las
dos veces el razonamiento sonaba impecable. La lección, otra vez: **un
mecanismo que suena bien no es un resultado hasta que se mide** — y conviene
comprobar de dónde sale cada número que se mete en la estimación.

## El número

Medido sobre 1.436 días (2021-06-22 a 2026-09-03), vara neutra 1:1, spread por
par de la Fase 2, y el swap barrido a cinco niveles.

**M2 — reversión con el RSI estirado, 872 ops, duran 5 días de mediana:**

| swap/noche | acierto | por 1R | coste medio |
|---|---:|---:|---:|
| sin costes | 55% | **+0,103** | — |
| solo spread | 55% | **+0,085** | 1,9 pips |
| + 0,25 | 55% | **+0,068** | 3,8 pips |
| + 0,50 | 55% | **+0,051** | 5,7 pips |
| + 1,00 | 55% | **+0,016** | 9,5 pips |
| + 2,00 | 55% | −0,052 | 17,1 pips |

**→ Deja de ganar por encima de 1 pip de swap por noche.**

Y las otras tres, para comparar — **ninguna aguanta**:

| regla | aguanta hasta |
|---|---|
| M1. Comprar lo débil, vender lo fuerte | 0 pips (se cae con cualquier swap) |
| M3. …y lejos de la media de 20 | 0 pips |
| M4. CONTROL: la inversión de antes | 0,25 pips |
| **M2. …y solo con el RSI estirado** | **1 pip** |

**La única que aguanta es la que lleva el filtro de RSI.** Eso refuerza que ese
filtro aporta algo real y no es un adorno.

Para situarlo: el swap típico de un par mayor está entre 0,2 y 1 pip por noche
según el par y la dirección, y en una de las dos direcciones a veces se COBRA
en vez de pagarse. O sea que 1 pip es el lado caro de lo normal. M2 llega justo
hasta ahí.

## Lo que esto NO autoriza a hacer

⚠️ **Sigue siendo un backtest.** Tres cosas frenan cualquier entusiasmo:

1. **Se debilita en la segunda mitad**: +0,13 en la primera y +0,04 en la
   segunda (con spread, sin swap). Positivo en las dos, pero decreciente.
2. **En el historial REAL va 0 de 5.** Cinco operaciones no son nada, pero van
   en dirección contraria a lo medido.
3. **A 0,5 pips de swap queda en +0,051.** Es positivo y es poco. No es un
   sistema del que se pueda decir «esto gana dinero» sin más.

Lo que sí cambia: **hay algo real que perseguir**, y ya no es una corazonada
sino un número que ha sobrevivido al spread por par, al swap, al barrido de
umbrales vecinos (positivo en los seis) y al troceo en dos mitades.

## Y la app tal cual, para no perder la perspectiva

| swap/noche | acierto | por 1R |
|---|---:|---:|
| sin costes | 48% | −0,050 |
| solo spread | 48% | −0,069 |
| + 0,50 | 48% | −0,101 |
| + 2,00 | 48% | −0,198 |

Lo que la app le enseña hoy a Néstor pierde en todos los niveles, y el swap
solo lo empeora. **La distancia entre lo que la app da y lo que la reversión
mide es la Fase 4 entera.**

---

# La confluencia de marcos temporales NO ayuda en Swing (2026-09-04)

Néstor vio una app de escritorio (TradePulse AI, en la Microsoft Store) que
anuncia «confluencia ponderada de 15m, 1h, 4h y 1D» y pidió probar ese método.
De toda su lista de funciones era **lo único que esta app no había medido
nunca**: RSI, ATR, stop y objetivo automáticos, calculadora de lote y alertas
ya estaban todos medidos aquí.

Aquí las velas son diarias, así que los marcos equivalentes son **diario,
semanal y mensual**. Se reagrupa la serie de verdad (`reagrupar` en
`marketCalc.js`), no se aproxima con una media diaria más larga: una EMA100
diaria NO es una EMA20 semanal.

Medido sobre 1.436 días (2021-06-23 a 2026-09-04), vara neutra 1:1, spread
por par, calentamiento 140 días para todas las filas.

| exigencia | ops | señ/mes | acierto | por 1R | 1ª mitad | 2ª mitad |
|---|---:|---:|---:|---:|---:|---:|
| **Sin filtro (hoy)** | 1.706 | 27,6 | 48% | **−0,06** | −0,08 | −0,04 |
| Al menos 1 marco largo | 1.516 | 24,6 | 47% | −0,07 | −0,10 | −0,05 |
| Los 2 marcos largos | 1.418 | 23,0 | 47% | −0,08 | −0,08 | −0,08 |
| CONTROL: ninguno acompaña | 427 | 6,9 | 52% | **+0,01** | −0,01 | +0,03 |

Con la geometría real de la app: sin filtro −0,03, con 1 marco −0,05, con 2
marcos −0,05, y el CONTROL **+0,03** (+823 pips sobre 422 operaciones).

**El filtro empeora, y empeora más cuanto más se exige.** `CONFLUENCIA_MIN` se
queda en `null`. **Apagado.**

## El control salió mejor que todo lo demás, y qué hacer con eso

Ir **en contra** de los marcos largos es lo único positivo de la tabla. No es
casualidad: apunta en la misma dirección que la reversión, que es la única
regla que ha medido positivo en todo el proyecto. Swing gana cuando compra lo
que se cayó, no cuando persigue lo que sube — y la confluencia es perseguir
con más pasos.

⚠️ **Pero NO se asciende el control a candidato.** Se diseñó como control, se
miró DESPUÉS de ver la tabla, y eso es exactamente el troceo a posteriori que
este proyecto lleva meses evitando. Además: +0,01 con la vara neutra es
prácticamente cero, va −0,01 en la primera mitad y +0,03 en la segunda (no es
estable), y deja **6,9 señales al mes contra 27,6**. Es una pista que confirma
la reversión, no un hallazgo propio.

## Un dato que conviene tener escrito

**El semanal coincide con el diario en el 78% de los pares, y el mensual
también.** O sea que el filtro casi siempre solo quita señales sin aportar
información nueva. Eso explica el resultado mejor que cualquier teoría: si un
marco repite lo que dice el otro, exigir que coincidan no es exigir nada.

📌 Y la trampa de siempre volvió a aparecer: **el filtro cambia las señales por
otras, no las quita.** La app se queda con los 5 mejores por lado, así que al
rechazar un par el siguiente sube al hueco y entra en otra fecha.

---

# Lo que se hizo con las apps que Néstor encontró (2026-09-04)

Mandó capturas de dos productos y pidió opinión, investigación, y que sus apps
tuvieran «lo que me falta que tienen las otras».

## Las dos apps, y qué se sacó de cada una

**TradePulse AI** (Microsoft Store, escritorio): su lista de funciones —RSI,
ATR%, stop y objetivo automáticos, confluencia multi-temporal, calculadora de
posición, alertas— es **casi exactamente la de estas apps**, y encima es de
cripto (Binance), no de Forex. **Cero reseñas.** Presume de motor de
backtesting y **no publica ni un resultado**; si fuera bueno sería lo primero
de su página. Lo único que aportó fue la idea de la confluencia, ya medida
arriba y descartada.

**Visual Trader** (Traderlink, italiana, acciones de Milán): producto
establecido y de verdad. Lo que se le copió **no es el método —es otro mercado
y otros datos— sino cómo lo ENSEÑA**: el «meteo di borsa», un parte del tiempo
al lado de cada instrumento.

## Lo que se construyó

**1. Importar operaciones del bróker** (`importarOperaciones.js` +
`ImportarBroker.jsx`, en las DOS apps). Lee informes .htm de MT4, .html de MT5
y CSV de casi cualquier bróker.

⚠️ **Se eligió el archivo y NO la API a propósito**, y el motivo no es pereza:
no hay servidor, así que una credencial de bróker viviría dentro de la app y
cualquiera podría sacarla del JavaScript. Es el mismo agujero de Capital.com y
Twelve Data, y este daría acceso al **dinero** de alguien. Además funciona con
cualquier bróker del mundo y no cuesta nada al mes (un puente comercial para
MetaTrader cobra $5-10 por cuenta conectada, todos los meses).

Detalles que costaron y no hay que deshacer:
- Las columnas se buscan **por nombre y en varios idiomas**: el informe de
  Néstor dice «Símbolo» y «Beneficio». Por posición fija habría funcionado en
  la máquina de quien programa y fallado en la suya.
- Entra el resultado **NETO** (beneficio − swap − comisión). Enseñarlo sin
  descontar sería contarse el cuento justo en los costes que este proyecto
  lleva meses midiendo.
- **Nada se guarda hasta confirmar**, con las cinco primeras a la vista.
- **No duplica**: cada operación lleva el `ticket` del bróker, porque lo normal
  es exportar el historial entero cada vez.
- Los avisos salen como `{ codigo, n }` y **no como frases en español**: el
  lector corre también en Node y no sabe el idioma. Traduce quien pinta.

**2. Las mediciones dentro de la app** (`medicion.js` + sección plegable en
Historial, solo Swing). El argumento de venta que ninguna competidora tiene:
enseñar el propio número siendo malo. El orden de las filas es deliberado —
primero 55% de acierto y después «se pierden 3 centavos por dólar
arriesgado»—, porque puesto al revés el acierto se lee como la conclusión y es
justo el número con el que se engaña a la gente en este sector.

⚠️ Los números se escriben A MANO y **llevan fecha dentro** para que un número
viejo se delate en pantalla en vez de envejecer en silencio. Se actualizan
corriendo el banco de pruebas y copiando.

**3. El clima del par** (`ClimaMercado.jsx`, solo Swing). Sol / sol y nubes /
nublado / niebla / tormenta al lado de cada par del tablero completo.
**No es un indicador nuevo**: lee la tendencia, la fuerza, el RSI y el ATR que
la tabla ya muestra. Si dijera algo que los números no dicen, sería una opinión
disfrazada de dato. En SVG y no con emoji, porque los emoji cambian en cada
sistema, y con `dir="ltr"` fijo por el mismo error que ya pasó en árabe.

📌 **Está en PRIMOS, no en GEMELOS, y es importante**: el dibujo puede ser
igual, los umbrales no. Un ATR del 1,2% es tormenta en velas diarias y sería un
terremoto en velas de una hora.

## Un comparador que la memoria daba por hecho y NO existía

`prueba-idiomas.mjs` (57 comprobaciones, en las dos apps). Esta memoria decía
«hay un script que compara los 13 diccionarios entre sí». **No lo había**: se
hizo a mano una vez y no se guardó. Comprueba mismas claves, mismo tipo (una
frase que en español es función y en otro idioma es texto rompe la pantalla
SOLO en ese idioma, que es la peor forma de romperse), que las frases con
números usen sus huecos, y que ningún idioma lleve texto de otro alfabeto.

📌 **Lección: que algo esté escrito en la memoria no quiere decir que exista.**
Antes de fiarse de una herramienta que la memoria menciona, comprobar que el
archivo está ahí.

## Verificado en navegador, no solo compilando

Chromium con el `barrido.json` **real de producción**: el tablero pinta los 14
pares con su clima en español, y **la importación se probó de punta a punta
subiendo un informe de MT4 de verdad** — 2 operaciones reconocidas con su neto
correcto (+76,30 y −142,40), el oro saltado con aviso, el depósito ignorado,
cero errores de consola.

Y valió la pena, como siempre: el dibujo de «sol y nubes» tenía la nube
tapando el sol y a 24 px se confundía con «Nublado», que es lo contrario de lo
que quiere decir. Eso no lo ve un build.

---

# Convención para cambios que tocan las dos apps (2026-09-04)

Un cambio en un archivo GEMELO hay que hacerlo en los dos repositorios, y eso
son dos ramas y dos pull requests. Comparando siempre contra la `main` de la
hermana, esas dos ramas **nunca pueden estar en verde a la vez**: cada una ve
la mitad del cambio y el comparador falla. Pasó la primera vez que se intentó
(la importación del bróker), y dejaría la disciplina de los gemelos con un
peaje fijo sobre cada cambio compartido.

**Desde ahora: un cambio emparejado usa LA MISMA RAMA en los dos
repositorios.** El workflow `gemelos.yml` busca en la app hermana una rama con
el mismo nombre y, si existe, compara contra ella; si no, contra la principal.

⚠️ **Esto no afloja la comprobación.** Lo que hay que garantizar es que las dos
`main` no se separen, y eso lo siguen comprobando el push a `main` y la corrida
diaria, que van siempre main contra main. Si de un par solo se fusionara una
mitad, la corrida del día siguiente lo canta. Lo único que cambia es que al
revisar un pull request se compara lo comparable.

📌 El workflow **imprime contra qué rama comparó**. Una comprobación que no
dice qué miró deja al que la lee adivinando si el verde significa algo.

---

# El barrido de liquidez NO funciona (2026-09-04). Sexta familia que falla

Néstor trajo una investigación sobre lo que usan los operadores profesionales
(ICT/SMC, Level 2, Volume Profile, Bookmap). Casi todo pide datos que no
tenemos: nosotros vemos el resumen de cada vela, ellos ven las órdenes en
espera. **El barrido de liquidez era lo único calculable con máximo, mínimo y
cierre**, y encima es un patrón de reversión, que es la única familia que ha
medido positivo aquí. Por eso se probó antes que nada de esa lista.

Medido sobre 1.436 días (2021-06-23 a 2026-09-04), vara neutra 1:1, con costes.

| tamaño | ops | señ/mes | acierto | por 1R | 1ª mitad | 2ª mitad |
|---|---:|---:|---:|---:|---:|---:|
| 1 día | 5.258 | 81,4 | 47% | **−0,08** | −0,09 | −0,06 |
| 3 días | 4.114 | 63,7 | 46% | **−0,10** | −0,14 | −0,06 |
| 5 días | 3.456 | 53,5 | 46% | **−0,09** | −0,14 | −0,05 |
| 10 días | 2.623 | 40,6 | 47% | **−0,08** | −0,14 | −0,03 |
| 20 días | 1.896 | 29,4 | 46% | **−0,10** | −0,14 | −0,05 |

**Los cinco tamaños pierden.** No hay uno bueno y otros malos. Añadirle el RSI
estirado sube a +0,03 pero con 9,1 señales/mes y cayéndose en la segunda mitad
(+0,06 → −0,01): no es nada.

**En Intradía también falla** (su PR #44): −0,10 a −0,14 en los cuatro tamaños.

## El control salió MEJOR que lo que se probaba, y hay que tener cuidado con eso

El control era la misma perforación **sin exigir que el precio recupere** al
cierre: comprar el mínimo nuevo mientras sigue cayendo.

| | ops | señ/mes | acierto | por 1R | 1ª mit | 2ª mit |
|---|---:|---:|---:|---:|---:|---:|
| comprar la caída de 1 día | 4.303 | 66,6 | 53% | +0,03 | +0,04 | +0,03 |
| …de 5 días | 2.521 | 39,0 | 54% | +0,06 | +0,04 | +0,08 |
| …de 10 días | 1.862 | 28,8 | 55% | **+0,09** | +0,05 | +0,12 |
| …de 20 días | 1.337 | 20,7 | 56% | **+0,09** | +0,08 | +0,10 |
| *la app hoy* | 1.788 | 27,7 | 48% | *−0,07* | | |
| *la reversión M2* | 871 | 13,5 | 55% | *+0,08* | | |

Iguala a la reversión M2 con **el doble de señales**, coincide con ella solo en
el **3%** de las señales, y el gradiente es limpio y creciente con el tamaño.

⚠️ **PERO NO REPLICA EN INTRADÍA:** allí el mismo control da **−0,08 plano** en
los tres tamaños, sin gradiente. Así que la esperanza de «dos apps
independientes apuntando a lo mismo» **no se cumplió**. No lo desmiente (velas
diarias y de una hora son cosas distintas, y esa es la regla de siempre), pero
el argumento que yo quería construir con ello se cayó.

⚠️ **Y NO se asciende a candidato:** era el control, y se miró DESPUÉS de ver
la tabla. Es el mismo troceo a posteriori que ya se rechazó con el control de
la confluencia. Si se persigue, tiene que ser con una medición **propia y
diseñada de antemano**.

## El nombre engañaba, y por poco lo publico así

Esas filas se llamaban «rompimiento». Un rompimiento se opera A FAVOR del
movimiento: mínimo nuevo → vender. **Aquí el lado no cambia con `volver`**, así
que era comprar el mínimo nuevo. Con el nombre viejo la tabla parecía decir
«perseguir el movimiento funciona», que contradice todo lo demás del proyecto.

Se comprobó con el código delante (un par que perfora el suelo y cierra abajo
sale `true` para 'COMPRA'), no de memoria. Renombrado a «comprar la caída» en
los dos repos.

📌 **Lección: una etiqueta equivocada es un error de medición.** El número
estaba bien; la conclusión que inducía era la contraria.

## Lo que confirma la intuición de Néstor sobre las paredes

Pedir **fuerza relativa Y RSI estirado a la vez** dio **CERO señales**. En las
dos apps. Su observación —«todas juntas son paredes que no te dejan pasar»— no
es una impresión: es literal.


---

# Se ENCENDIERON dos puertas (2026-09-04). Cómo se decidió, que es lo que importa

Néstor lo pidió tras ver las mediciones. La regla de decisión se fijó **ANTES**
de mirar los resultados, justo para no ajustarla a lo que saliera:

> Se enciende solo si da **más señales/mes** Y **no es peor que hoy en NINGUNA
> de las dos mitades del periodo**.

Es el listón que el ADX no pasó en su día. Las dos columnas de mitades **no
existían** en las tablas de aflojar de ninguna de las dos apps: se añadieron
antes de decidir, no después.

## Swing: `TENDENCIA_MIN` de `'alineada'` a `'media'`

Se quita la segunda condición (que la EMA20 esté sobre la EMA50), que era la
que más tardaba en cumplirse tras un giro.

| exigencia | señ/mes | por 1R | 1ª mitad | 2ª mitad |
|---|---:|---:|---:|---:|
| alineada (antes) | 27,7 | −0,07 | −0,10 | −0,04 |
| **media (ahora)** | **36,1** | **−0,05** | −0,07 | −0,04 |
| ninguna | 36,2 | −0,05 | −0,08 | −0,03 |

Geometría real: −0,04 → **−0,03**, y los pips perdidos bajan de −19.171 a
−17.374 **pese a operar 548 veces más**.

Se eligió `'media'` y no `'ninguna'` aunque midan casi igual: queda una razón de
mercado en pie y ocho señales al mes no pagan renunciar a ella.

## Intradía: `ADX_MIN` de 20 a 10

| filtro | ops | acierto | pips | por 1R | 1ª mit | 2ª mit |
|---|---:|---:|---:|---:|---:|---:|
| ADX ≥ 20 (antes) | 7.217 | 39% | −41.886 | −0,13 | −0,14 | −0,12 |
| **ADX ≥ 10 (ahora)** | **8.009** | 38% | −45.744 | −0,13 | −0,14 | −0,12 |
| ADX ≥ 0 | 8.015 | 38% | −45.941 | −0,13 | −0,14 | −0,12 |

📌 **El dato que decidió: entre ADX 0 y ADX 10 hay SEIS señales de diferencia
en cinco años.** Por debajo de 10 el filtro no hace nada, y entre 10 y 20 solo
quita 792 señales a cambio de cero.

⚠️ **ESTE CASO ES MÁS FLOJO QUE EL DE SWING Y NO HAY QUE OLVIDARLO.** Allí
aflojar MEJORÓ el resultado y se perdieron MENOS pips en total. Aquí el
resultado por operación se queda IGUAL, así que el total de pips perdidos SUBE
un 9 % solo porque hay más operaciones. Lo que se compró es que la app HABLE,
no que acierte.

## El patrón que se repitió en las dos, y que hay que esperar la próxima vez

**Al encender, fallaron las comprobaciones que fijaban el valor viejo.** En
Swing `prueba-confluencia.mjs`, en Intradía `prueba-backtest.mjs`. Eso es
exactamente su trabajo: avisar de que la app cambia.

**Se actualizan al valor nuevo, nunca se borran**, y se les añade la
comprobación contraria (que YA NO coincida con el valor viejo) para que sigan
cantando si alguien lo mueve sin querer.

📌 Y una de Intradía tuvo que cambiar de **FORMA**, no solo de número: exigía
«sin ADX salen MÁS señales», cierto con el umbral en 20. Con el umbral en 10,
quitarlo del todo da EL MISMO número — que es justo lo que dice la medición.
Seguir exigiendo «más» habría sido exigir que el ADX siguiera estorbando. Pasó
a exigir que quitarlo no QUITE señales.

⚠️ **Lo que NO cambia con esto:** las dos apps siguen perdiendo con la vara
honesta (Swing −0,03, Intradía −0,13). Más señales de un sistema que pierde es
perder más rápido si se operan con dinero. Lo que se compró es que sirvan como
herramienta de información.

## La lista de indicadores para Néstor

Se le entregó como página aparte (Artifact privado):
https://claude.ai/code/artifact/e1f93455-ab77-4041-855e-220d681b198e

Organizada por **veredicto**, no alfabéticamente: lo que las apps usan hoy, lo
medido y apagado, lo que usan los profesionales y no podemos tener (con el
motivo real: **el Forex no tiene volumen central**, así que Volume Profile y
VWAP no son difíciles aquí, son imposibles), y el vocabulario de medición.

---

# El informe decía «(hoy)» sobre filas que no eran la app (2026-09-05)

Salió leyendo el resultado del ensayo de spreads de Intradía, no buscándolo.

Las tablas de aflojar marcan con «(hoy)» la fila que la app usa de verdad, para
que se vea de dónde se parte. Esa marca estaba **escrita a mano**, y había
envejecido en las dos apps:

| app | decía «(hoy)» en | valor real | consecuencia |
|---|---|---|---|
| Intradía | `ADX ≥ 20` | `ADX_MIN = 0` | la fila marcada tenía 7.219 ops; la de verdad, 8.022 |
| Intradía | `con ADX ≥ 35 (hoy)` | ídem | **dos etiquetas, dos valores, ninguno el real** |
| Intradía | `sin filtro (hoy)` (RSI) | `RSI_MAX = 70` | decía que no había filtro habiéndolo |
| Swing | `medias alineadas (hoy)` | `TENDENCIA_MIN = 'media'` | se aflojó el 2026-09-05 y la etiqueta no se movió |

📌 **Los números estaban BIEN.** Lo que engañaba era el rótulo — y ya está
escrito en este archivo, del 2026-09-04, que **una etiqueta equivocada es un
error de medición**. Aquella vez fue «rompimiento» por «comprar la caída».
Volvió a pasar en menos de un día, lo que dice que la lección sola no basta.

## El arreglo, y por qué no es «tener más cuidado»

Los umbrales se **exportan** desde `marketCalc.js` (`ADX_MIN`, `RSI_MAX`,
`TENDENCIA_MIN`, en Swing también `CONFLUENCIA_MIN`) y `backtest.mjs` los
importa. La marca la pone `hoySi(nombre, esLaDeHoy)` comparando contra el valor
real. Cambiar un umbral mueve la etiqueta sola.

⚠️ **Esto NO junta las dos apps.** `marketCalc.js` sigue siendo PRIMO y los
valores siguen siendo distintos y medidos por separado: lo único que se comparte
es la idea de leer el valor en vez de escribirlo.

## La comprobación, y lo que cazó al primer intento

`prueba-costes.mjs` lee `backtest.mjs` y falla si aparece «(hoy» en un texto
literal fuera de `hoySi` y sin `${...}` dentro. Al estrenarla **encontró una que
se me había pasado** (`'tal cual (hoy)'`), y al romper una a propósito falló
como debe.

También exige que `hoySi` siga existiendo: sin eso, borrarla dejaría la
comprobación en verde sobre un informe que ya no marca nada — el mismo agujero
de «una prueba que se adapta a lo que encuentra no comprueba nada».

📌 **Regla que sale de aquí: al cambiar un umbral, mirar también quién lo
NOMBRA.** El código que lo usa se actualiza solo; el texto que lo describe, no.

---

# El ensayo con los spreads reales de Néstor (2026-09-05, Intradía)

Néstor leyó los 18 spreads de su cuenta real y los pasó. **Con el mercado
cerrado**, así que están inflados: media 4,36 pips contra los 2,17 de la tabla.
Guardados como `SPREAD_NESTOR_FINDE`, marcados, y **no se usan por defecto**.

Vara neutra 1:1, mismas señales, solo cambia el peaje.

| regla | ops | sin costes | A (2,17) | B (4,36) |
|---|---:|---:|---:|---:|
| la app tal cual | 8.022 | −0,030 | −0,106 | −0,172 |
| R1. Comprar lo débil, vender lo fuerte | 6.070 | **+0,016** | −0,051 | −0,108 |
| R2. …y solo con el RSI estirado (35/65) | 5.281 | +0,002 | −0,067 | −0,126 |
| R3. …y solo lejos de la EMA21 | 6.063 | **+0,016** | −0,051 | −0,108 |
| R4. R2 solo en el solape Londres-NY | 1.820 | **+0,023** | −0,045 | −0,108 |
| R5. CONTROL: la inversión, de frente | 6.054 | +0,014 | −0,054 | −0,111 |

**El peaje se lleva 0,068 con la tabla A y 0,125 con la B.**

## Lo que esto cierra, y es más de lo que se buscaba

La pregunta era «¿cuánto decide el bróker?». La respuesta útil salió de la
columna que ya estaba: **la mejor ventaja SIN costes es +0,023, y el peaje más
barato es 0,068 — tres veces más.**

⚠️ **Entonces en Intradía no hay bróker que la salve.** Para que R4 saliera a
cero haría falta un spread medio por debajo de ~0,7 pips en 18 pares, cruces
incluidos. Eso no existe al por menor. Y eso vale igual para la reversión, que
en Swing sí aguanta: **aquí no**.

📌 Es el mismo aviso de siempre —lo medido en una app no vale en la otra— pero
al revés de como suele usarse: aquí la regla buena de Swing NO se salva en
Intradía, y el motivo no es la regla, son los objetivos cortos contra un coste
fijo.

## Lo que sigue pendiente de Néstor

Volver a leer los spreads **con el mercado abierto** (8:00-11:00 hora Colombia,
de lunes en adelante). **Esos** sí sustituyen a `SPREAD_PIPS`; los de fin de
semana no sustituyen nada.

---

# Copia de seguridad del historial (2026-09-05). En las dos apps

Néstor preguntó para qué servía antes de aprobarla, y la respuesta es la razón
de todo lo demás: **`historial/senales.jsonl` y `historial/resultados.jsonl` son
lo ÚNICO del proyecto que no se puede volver a fabricar.** El código se reescribe
en un día; una señal del 12 de agosto no, porque depende de lo que la app dijo
ESE día con los precios de ESE día.

Y es justo lo que hace falta para poder vender: los ~11 meses de historial que
dirán si la reversión aguanta en la realidad. Perderlos no cuesta un archivo —
cuesta el año de espera, y encima antes de terminarlo.

Hasta hoy había **una sola copia**, en la rama `datos`, y el vigía escribe encima
de ella cada día.

```
app/scripts/lib/respaldo.mjs          # la lógica pura (contar, comparar, alarmar)
app/scripts/respaldo-historial.mjs    # el guion que corre
app/scripts/prueba-respaldo.mjs       # 26 comprobaciones, sin internet
.github/workflows/respaldo-historial.yml
```

Domingos 04:20 UTC (el vigía corre de lunes a viernes en las DOS apps —
comprobado, no supuesto—, así que en domingo nadie está escribiendo y no se
puede pillar el archivo a medias). Copias fechadas en la rama `respaldos`. No
gasta créditos de Twelve Data ni toca la red.

## ⚠️ Lo que hace que esto no sea «copiar el archivo y ya»

**El peligro real no es que el archivo desaparezca —eso se nota— sino que
encoja en silencio.** Una copia que reproduce fielmente un archivo truncado es
PEOR que no tener copia: da tranquilidad falsa mientras el historial se pierde.

Por eso compara con la copia anterior y **termina en rojo si algo encogió**.
Estos archivos solo crecen: el vigía añade al final y no borra nunca. Menos
líneas que la semana pasada significa que pasó algo, y hay que enterarse ese día
y no dentro de ocho meses. También caza una línea a medio escribir, que las
cuentas solas no ven.

## Tres decisiones que no hay que ablandar

⚠️ **NO BORRA COPIAS VIEJAS.** Sería fácil añadir «deja solo las últimas doce» y
sería justo la clase de código que un día borra lo que hacía falta. Son 25 KB de
texto casi idéntico que git comprime hasta casi nada. **La lógica de borrado es
lo último que uno quiere cerca de su único activo irremplazable.**

⚠️ **La copia se guarda AUNQUE haya alarma, y el rojo va DESPUÉS.** El workflow
lleva `continue-on-error` en el paso que revisa y un paso final que vuelve a
fallar. Al revés, una alarma impediría que la copia llegara a la rama: lo que no
se guarda no vuelve, un correo de fallo sí.

⚠️ **La copia anterior nunca se toca.** Si la de hoy sale mal, la buena sigue
al lado. La alarma lo dice con esas palabras («NO la borres») porque el primer
impulso al ver algo raro es limpiar.

## Cómo se comprobó

Las 26 comprobaciones sin internet, y **de punta a punta con el historial REAL
de producción**: primera copia de 44 señales y 37 resultados en verde; después
se truncó el archivo a 20 líneas a propósito y salió la alarma nombrando los dos
números (44 → 20), con salida 1 y la copia buena intacta al lado.

## De paso, un texto que llevaba un mes falso

`vigia.yml` decía que los precios «vienen del Banco Central Europeo». Es falso
desde el 2026-08-09. Corregido, y anotado que **la hora (15:50 UTC) se eligió
por el horario del BCE**: con velas de Twelve Data (cierran a las 22:00 UTC) el
vigía ve la del día anterior cerrada más la de hoy a medias. Sigue siendo lo
correcto —no juzgar con una vela sin terminar— pero por otro motivo.

📌 Es el mismo patrón del día: **al cambiar algo, mirar también quién lo NOMBRA.**

---

# Los spreads REALES, y una predicción mía que era falsa (2026-09-07)

Néstor leyó los 18 spreads de su cuenta real el domingo por la noche,
**con el mercado abierto** (sesión de Asia). Son los primeros números reales de
un bróker de verdad que ha tenido el proyecto.

📌 **Antes de verlos predije que saldrían PEORES que los del viernes**, porque
Asia es la sesión con menos gente. Salieron mucho mejores: media **1,91** contra
4,36. El fallo era confundir «sesión con poca liquidez» con «mercado cerrado»:
el viernes **no había mercado**, y un bróker sin mercado no ensancha el spread —
**se lo inventa**. Tercera vez que un mecanismo convincente resulta falso.

## Lo que validan, que es lo importante

La tabla del banco de pruebas suponía 2,17 y la realidad es 1,91: **un 12 % más
cara**. Todo lo medido en meses **no estaba inflando resultados a favor propio**,
que era el riesgo de fondo del proyecto entero.

Solo tres pares salían más baratos de lo real, y por poco: USD/JPY (1,0→1,3),
USD/CAD (1,6→1,8), NZD/USD (1,7→2,1).

⚠️ **No sustituyen a `SPREAD_PIPS`**, y ahora por el motivo contrario al del
viernes: **Asia es la sesión MÁS BARATA** que verá esa cuenta. Medir con el
mejor momento del día es el mismo autoengaño por el otro lado. Guardados como
`SPREAD_NESTOR_ASIA`.

## Swing: el bróker casi no decide

Reversión M2 de +0,086 a **+0,089**, y el umbral de swap **no se mueve** (sigue
en 1 pip/noche). El peaje entero se lleva **0,018**.

## Intradía: cerrado, y con el número calculado

| regla | ops | sin costes | oficial | REAL | cerrado |
|---|---:|---:|---:|---:|---:|
| la app tal cual | 7.937 | −0,033 | −0,108 | −0,103 | −0,174 |
| R1 | 6.005 | +0,020 | −0,047 | −0,043 | −0,104 |
| R2 (RSI estirado) | 5.231 | +0,004 | −0,066 | −0,061 | −0,124 |
| R4 (solape Londres-NY) | 1.806 | **+0,027** | −0,042 | −0,039 | −0,104 |

Peaje: 0,068 oficial · **0,063 real** · 0,125 cerrado.

> **La MEJOR ventaja sin costes es 0,027 y el peaje más barato 0,063: 2,4 VECES
> MÁS. No hay bróker que la salve.**

⚠️ **Esa línea la CALCULA el script**, no está escrita a mano. Cierra la
pregunta del bróker en Intradía para siempre: aunque operara gratis, lo mejor
que tiene da +0,027.

## 📌 El mecanismo, que por una vez se ve

| | stop típico | spread | pesa |
|---|---:|---:|---:|
| Swing | ~120 pips | 2 | 1,8 % del riesgo |
| Intradía | ~30 pips | 2 | **7 %** |

Es la regla de siempre —lo medido en una app no vale en la otra— pero con la
causa a la vista: **el mismo bróker y el mismo spread, cuatro veces más peso.**

---

# «Comprar la caída»: preregistrada, aprobada y en la sombra (2026-09-07)

Néstor pidió perseguir en serio la regla que salió mejor que todo lo demás
siendo un CONTROL el 2026-09-04. «En serio» se definió como dos cosas.

## A) El listón, escrito ANTES (`scripts/lib/preregistro.mjs`)

Seis criterios, todos obligatorios, con la fecha dentro: gana en las dos
mitades · las ventanas vecinas también · aguanta 0,5 de swap · más señales que
la reversión · solapa menos del 20 % · ningún par aporta más del 40 %.

**El veredicto lo CALCULA `juzgar()`**, no lo argumenta nadie.
`prueba-preregistro.mjs` comprueba que MUERDE con ocho resultados inventados que
fallan un criterio cada uno, y con los bordes exactos.

⚠️ **Si algún día un resultado queda a un pelo, la respuesta NO es aflojar un
criterio.** Ése es el momento exacto para el que se escribió el listón antes.

## El resultado: pasó los seis

1.856 ops · 28,7 señales/mes · 55 % · **+0,087** con costes · mitades +0,055 y
**+0,118** (mejora, al revés que la reversión) · +0,054 pagando swap · solape
18 % · mejor par 23 %.

## ⚠️ Dos honestidades que van con ese aprobado

📌 **Le dije a Néstor «coincide solo en el 3 %» y era FALSO.** Ese 3 % es del
barrido de liquidez (`volver: true`), no de «comprar la caída» (`volver: false`).
El número real es **18 %**, o sea que pasó el criterio **raspando** y es bastante
menos independiente de la reversión de lo que dije.

📌 **El criterio de «vecinas» tiene un fallo que no cambió el veredicto.** Elige
las vecinas por distancia absoluta, así que para la ventana de 10 cogió **5 y 1**
cuando la vecina natural es **20** (de 10 a 20 es el doble; de 10 a 1 es diez
veces menos). Da igual esta vez —la de 20 también sale +0,09— pero el criterio no
midió lo que decía medir. Si se retoca, arreglarlo por proporción y no por resta.

## B) Ya corre en la sombra desde el 2026-09-07

El vigía la anota con `tipo: 'caida'`, como la reversión desde el 2026-08-18.
**Dos relojes en marcha:** la reversión a 13,5 señales/mes (van 12 reales) y
ésta a 28,7 desde cero — unos 5 meses hasta 150 en vez de 11.

⚠️ Pasar el listón **es necesario y no suficiente**: estos 1.436 días ya se
miraron. Lo único limpio es el registro hacia adelante.

## ⚠️⚠️ EL FALLO GRAVE, CAZADO ANTES DE PUBLICARSE

`esSombra` **enumeraba** las reglas de sombra (`tipo === 'reversion'`). Las
COMPRAS de «comprar la caída» no encajaban en ninguna condición, así que habrían
salido como señales normales y **HABRÍAN DESPERTADO EL CELULAR DE NÉSTOR con una
regla sin probar.**

Ahora está escrita **al revés**: sombra es TODO lo que no sea la regla propia de
la app (`!s.tipo || s.tipo === 'tendencia'`). Una regla nueva **nace apagada** y
solo se enciende si alguien viene aquí a mano.

📌 **La lección, que vale para cualquier interruptor de este proyecto:** es la
diferencia entre olvidarse de APAGAR algo —que manda avisos falsos a un
celular— y olvidarse de ENCENDERLO, que solo retrasa una decisión. Escribir la
condición por el lado seguro cuesta lo mismo.

Con comprobación de que un `tipo` que nadie ha visto todavía **también** nace en
la sombra, para la regla que venga mañana.

## Otros dos detalles del cambio

- `derivarVista({ incluirCaida: true })` **revienta** si el barrido no trae
  `highs` y `lows` en vez de devolver cero señales. `barrido.json` los descarta
  al publicarse, y una lista vacía se lee como «hoy no hubo señales» —
  indistinguible de «llevo ocho meses sin anotar nada».
- El patrón se movió a `src/lib/marketCalc.js` (`perforaExtremo`) y
  `patrones.mjs` lo reexporta: ahora lo necesitan el banco de pruebas **y**
  `derivarVista`. En las DOS apps, para que siga siendo gemelo. ⚠️ La regla NO
  se porta a Intradía: allí mide −0,08 plano.

---

# Ver lo que corre en la sombra (2026-09-07)

Néstor preguntó cómo puede VER lo que se anota en la sombra y los resultados
que va dando. La respuesta era «la reversión sí, «comprar la caída» no» — y
comprobarlo destapó **dos fallos reales**, ninguno visible compilando.

## 1. Sus resultados se habrían contado bajo la etiqueta EQUIVOCADA

`ventasPausadas` estaba definida **por descarte**: «es sombra y no es
reversión». Los resultados de «comprar la caída» encajaban ahí solos, así que
la pantalla los habría enseñado como **ventas pausadas** — sencillamente falso.

📌 Es EXACTAMENTE el mismo fallo que ya está descrito en `historialCalc.js` del
2026-09-05, repetido **dos días después**. Y es hermano del de `esSombra` del
mismo día: las dos veces, una condición escrita por descarte se tragó en
silencio lo que vino después.

**Ahora cada cubo se define por lo que ES**, no por lo que no es:
`esDeLaApp = !r.tipo || r.tipo === 'tendencia'`.

## 2. Y no aparecía en NINGUNA lista

`filasTodas` juntaba `filas` y `filasReversion`. Las de `caida` no están en
ninguna de las dos, así que se habrían anotado **durante meses sin que Néstor
viera ni una**.

## Lo que se ve ahora

Tres bloques de porcentajes en Historial —la app, la reversión y «comprar la
caída»—, cada uno con su acierto, sus operaciones y sus pips, y **una sola
lista abajo en orden de fecha** con cada fila etiquetada. Los textos, en los 13
idiomas.

⚠️ **Los números NO se mezclan nunca.** Son reglas opuestas: la app acierta más
y pierde, las otras aciertan menos y ganan. Un promedio no describe a ninguna.

## Lo que solo se vio en un navegador

Los tres bloques quedaban **pegados sin nada que los separara**, y los
porcentajes se leían como una lista corrida sin saber de quién era cada uno.
Confundir el acierto de una regla con el de otra es el único error grave que
puede cometer esta pantalla. Se añadió una raya fina arriba de cada
experimento (`BLOQUE_EXPERIMENTO`).

📌 Van sin auth: `HistorialTab` está detrás de Firebase, así que para verlo se
compiló **el componente aislado** con Vite y un alias que sustituye
`useHistorial` por un doble con las tres reglas. Sirve para cualquier pantalla
que esté detrás del login.

## La comprobación que lo vigila

`prueba-resolver.mjs` (9b): cada experimento cuenta aparte, ninguno se cuela en
otro, y —la que de verdad importa— **un `tipo` que nadie ha inventado todavía
NO puede caer dentro de «ventas pausadas»**. Comprobado que muerde
reintroduciendo la condición vieja: fallan dos comprobaciones.

---

# El reloj de GitHub se comió un día de historial (2026-09-07). Solo en Swing

Néstor preguntó por la puntualidad y al mirarlo salió un agujero medido, no una
teoría. Las corridas reales del vigía de Swing:

```
4 de septiembre  18:33   ← 2h43m tarde
5 de septiembre  ——      ← NUNCA CORRIÓ
7 de septiembre  18:40   ← lanzada a mano desde esta sesión
```

**El viernes 5 se perdió y no vuelve.** El historial vale porque registra lo que
la app dijo ESE día con los precios de ESE día; reconstruirlo con el banco de
pruebas sería meter filas inventadas en lo único limpio que tiene el proyecto —
el registro hacia adelante. Se pierde el día y ya.

📌 **Y esto llevaba desde el 2026-08-09 escrito como «pregunta abierta nº 3» sin
tocarse.** Se arregló en Intradía el 2026-09-02 (el publicador cada 30 minutos,
dos oportunidades por hora) y **en Swing no se hizo nada**, porque «para un
vigía diario importa menos». Importa lo mismo: cuando falla, cuesta un día
entero en vez de una hora.

## Tres intentos, no tres corridas

`vigia.yml` pasa de un cron a tres —**15:50, 16:20 y 16:50 UTC**— y `vigia.mjs`
mira **antes de pedir precios** si ya corrió hoy (`yaCorrioHoy`, comparando el
día en UTC de `actualizadoEl` en `estado/vigia.json`).

Día normal: trabaja el primero, los otros dos salen en un segundo con **cero
créditos** de Twelve Data. Día en que GitHub falla: entra el siguiente. Sigue
siendo **una corrida al día** y el gasto no cambia.

Tres piezas que lo sostienen y que no hay que quitar:

- **`concurrency: vigia` con `cancel-in-progress: false`** (ya estaba). Es lo
  único que impide que un intento retrasado se solape con el siguiente y los dos
  anoten la misma señal. Sin eso, tres crones son tres formas de duplicar el
  historial.
- **`leerEstado` ahora conserva `actualizadoEl`.** Antes lo tiraba. Sin ese
  campo el guardián nunca se activaría y los tres intentos harían el trabajo
  tres veces (42 créditos al día en vez de 14) — y en silencio.
- **`VIGIA_SOLO_SI_FALTA` solo se pone cuando el disparo es `schedule`.**
  Lanzarlo a mano SIEMPRE corre, que es para lo que sirve el botón y es como se
  recuperó hoy.

## ⚠️ La decisión que no hay que ablandar: la duda se resuelve CORRIENDO

`yaCorrioHoy` devuelve `false` —o sea, corre— ante cualquier cosa rara: no hay
estado, el archivo está roto, la fecha no se entiende, `actualizadoEl` no es
texto. Es la misma forma de escribir que `esSombra`, y por la misma razón:

| equivocarse hacia… | cuesta |
|---|---|
| **correr de más** | 14 créditos de los 800, y nada más — si no hay señales nuevas no se anota nada |
| **saltarse de más** | un día de historial que no vuelve |

Los dos errores no valen lo mismo, así que la condición no puede ser simétrica.
Hay cinco comprobaciones dedicadas solo a eso.

## Cómo se verificó

`prueba-vigia.mjs` (bloque 12, 14 comprobaciones), y **comprobado que muerde**:
al cambiar «fecha ilegible → corre» por «→ se salta», falla. La primera vez que
lo intenté el comando ni siquiera modificó el archivo — el mismo tropiezo del
2026-09-03, así que **se miró el archivo con el daño puesto antes de dar por
buena la prueba**.

Y de punta a punta, sin gastar créditos y sin llave:

| caso | qué hizo |
|---|---|
| ya corrió hoy + automático | se saltó, salida 0, **sin tocar la red** |
| mismo estado, lanzado a mano | llegó a pedir velas (o sea, NO se saltó) |
| corrió el viernes + automático | llegó a pedir velas — es justo el día perdido |

## De paso: el log del vigía no nombraba «comprar la caída»

`resumir` devuelve el cubo `caida` desde hoy y **no lo imprimía nadie**: la
regla se habría anotado meses sin salir en el log de ninguna corrida. Mismo
descuido que `filasTodas` esta misma mañana. Una línea más, al lado de las otras
dos de sombra.

⚠️ **Esto NO se porta a Intradía.** Allí el vigía corre cada hora y ya tiene el
publicador cada 30 minutos: perder una corrida cuesta una hora, no un día, y
`vigia.mjs` es PRIMO, no gemelo.

---

# Lanzar Swing: el plan, y lo que Néstor descubrió al ponerse de cliente (2026-09-08)

Néstor pidió ayuda para lanzar la app: no sabe de marketing, ni dónde
promocionar, ni cómo hacer un video, y pidió una campaña «fuerte y agresiva».

**El plan completo está en un Artifact privado** (única copia — si se pierde el
enlace, se rehace desde aquí):
https://claude.ai/code/artifact/b1559411-5115-401f-ae08-1c92c10c89ae
Título: «Vender sin prometer». Seis fases, cada una con qué necesita antes y
cómo saber que terminó, más el guion palabra por palabra del primer video.

## La decisión de fondo

Hoy **no se pueden vender señales**: la app acierta 48 % y da −0,03 por 1R, y
las dos reglas positivas llevan 12 y 3 operaciones reales. Se vende
**información**, y el argumento central es el que ninguna competidora tiene:
**la app enseña sus propios números siendo malos** (la sección de mediciones
del Historial).

⚠️ Y la frase honesta NO es «no doy señales» —la app SÍ muestra la dirección—
sino «aquí está lo que destaca hoy, y aquí al lado lo que acierta: 48 %». Lo
que lo hace honesto es que el número esté visible, no esconder la dirección.

## ⚠️⚠️ EL HALLAZGO DEL DÍA, Y ES EL MÁS IMPORTANTE

Néstor se puso de parte del suscriptor y dijo: **«tú me das explicaciones
claras y lógicas, y todavía no me convence pagar»**.

**Eso no es un problema de comunicación: es la respuesta a la pregunta 3 de la
Fase 2** («si dejara de existir, ¿la echarías de menos?»), contestada gratis
por el propio autor antes de gastar un peso en campaña. Si el que la construyó
no pagaría, ninguna landing lo arregla.

📌 **Propuesta sobre la mesa, sin decidir: lanzarla GRATIS.** Hoy no hay qué
cobrar; en ~5 meses las reglas de la sombra dirán si hay producto. Regalarla
trae 200 personas usándola en vez de 5 pagando, y encaja con lo que a él le
preocupa —quiere más apps con su marca y no quiere quemar la reputación.

## La comparación con TradingView (guardada a petición suya, va a la landing)

Preguntó si TradingView tiene lo mismo. **La respuesta honesta es que sí, casi
todo, y gratis** — y él quiere que los suscriptores lo lean.

| | TradingView | Las apps |
|---|---|---|
| RSI, ATR, EMA, ADX | ✅ todos, gratis | ✅ |
| Fuerza relativa entre divisas | ✅ scripts de la comunidad | ✅ |
| Stop/objetivo y lote | ✅ herramienta de posición | ✅ automático |
| Alertas al celular | ✅ | ✅ |
| Backtesting | ✅ **más potente que el nuestro** | 4 scripts |
| Importar del bróker | ❌ | ✅ |
| **Enseñar su propio acierto real** | ❌ | ✅ |
| **Respuesta lista en 30 segundos** | ❌ | ✅ |

**No hay una característica técnica que TradingView no iguale o supere.** La
diferencia es **tiempo, no capacidad**: da el plato hecho en vez de los
ingredientes. Más la honestidad y la curva de aprendizaje.

⚠️ Y el agujero de ese argumento, que hay que decir: **el plato que se cocina
hoy pierde.** Ahorrar una hora para llegar a −0,03 es un argumento delgado para
cobrar — refuerza lo de lanzar gratis.

📌 **Nunca competir de frente con TradingView.** Quien diga «yo ya lo uso»
tiene razón y no es el cliente. El cliente es quien NO quiere aprenderlo.

## Cómo se está escribiendo la página de venta

Néstor pidió que los suscriptores tengan estas explicaciones **antes de pagar**.
El método acordado: **él hace de cliente desconfiado, y cada pregunta que se
pueda responder honestamente se vuelve una sección de la página.** Cada
pregunta que NO se pueda responder bien señala qué falta arreglar en la app.

Preguntas ya contestadas y listas para la página:
- *«Si no das señales, ¿para qué el stop loss?»* → la dirección es opinión
  (48 %), el stop es aritmética sobre cuánto se mueve el par. Con el ejemplo
  real de los 12 pips de USD/CAD del 2026-08-09.
- *«¿TradingView no tiene lo mismo?»* → la tabla de arriba.

## Un tropiezo de herramientas que conviene recordar

Néstor abrió la **caja del resultado de una llamada mía** (`action: read`) en la
app del móvil y vio el HTML en crudo: «todo está en inglés y parecen códigos
que debo pegar». No era la página, que estaba bien.

📌 **No lanzar diagnósticos que vuelquen HTML entero al chat**, y al dar un
Artifact decirle que lo abra **copiando el enlace en Chrome**, no tocando las
cajas grises de herramientas.

---

# Fase de información (2026-09-08): cinco herramientas nuevas, y por qué

Néstor cambió de idea sobre el producto, y con argumento propio: **«para ser de
información me parecía que le faltaba»**. Vio que un trader con experiencia
probaría dos semanas y pagaría por el tiempo ahorrado, y que a un principiante
—como era él cuando empezó— le habría servido de verdad.

📌 **Tenía razón y hay que decirlo.** Hoy la app es «un barrido con una
dirección que falla». Con calendario + posiciones institucionales + sentimiento
+ tasas + correlación pasa a ser **un parte diario del mercado**, y eso sí se
puede cobrar sin prometer aciertos: se cobra el tiempo, no el resultado.

Y su idea de **2 semanas de prueba y luego pagar** resuelve la duda del
2026-09-08 sin discutirla: la prueba MIDE exactamente la pregunta 3 de la Fase
2 (¿vuelven a la segunda semana?). Si no vuelven, no hay precio que lo salve.

## Las cinco, en el orden acordado y por qué ese orden

| # | qué | por qué ahí |
|---|---|---|
| 1 | **Calendario económico** | El hueco más grande. Hoy la app no sabe que hay Fed esta noche |
| 2 | **Correlación entre pares** | **Cero datos nuevos**: se calcula con los 300 días que ya se bajan |
| 3 | **Diferencial de tasas** | Pequeño, y ES el swap que hoy barremos a ciegas en 5 niveles |
| 4 | **Posiciones institucionales (COT)** | Semanal, que es el horizonte de Swing. Gratis y oficial (CFTC) |
| 5 | **Sentimiento minorista** | Hay que mirar términos de uso antes |

⚠️ **Ninguna está medida.** La distinción que decide si hace falta medirla
antes: **información** (calendario, tasas, correlación) no promete acertar más
y entra sin medición; **filtro** (COT, sentimiento, «no operar antes de
noticias») cambiaría las señales y NO entra sin pasar por el banco de pruebas.

## ⚠️ El obstáculo del calendario, que costó descubrirlo

La red de estas sesiones **bloquea** faireconomy, tradingeconomics y
tradingview (`Host not in allowlist`, 403 del proxy). No se puede ver ni si
responden ni qué forma tienen los datos.

Por eso va primero `scripts/sonda-calendario.mjs` + su workflow a mano: pide,
cuenta, enseña los nombres de los campos y un ejemplo crudo. **Con eso a la
vista se escribe el lector; nunca a ciegas.**

📌 Finnhub queda descartado: su calendario económico es de pago.

---

# Lo que NO se puede tener en Forex, y el texto para los suscriptores

Néstor pidió esto expresamente: **explicar por qué otros ofrecen volumen, Level
2, Volume Profile, VWAP y Bookmap y nosotros no, con argumentos propios,
documentados y verdaderos.** Va a la landing y es de las cosas que mejor
sostienen su bandera de honestidad.

## El hecho del que sale todo

**El Forex no tiene bolsa central.** Las acciones se negocian en un sitio
—NYSE, Nasdaq— que apunta cada operación, así que el volumen es un número real
y único. El Forex es una red de bancos negociando entre sí: **no hay un sitio,
así que no hay un total**. No lo tiene nadie: ni nosotros ni ellos.

## Entonces, ¿qué enseñan los que «ofrecen volumen»?

**Tick volume**: cuántas VECES cambió el precio en ese rato, según **un solo
bróker**. No es cuánto dinero se movió — es cuántas veces esa plataforma
actualizó su número.

⚠️ **Y aquí hay que ser justo, que es lo que hace creíble el argumento:** el
tick volume NO es basura. Se parece bastante a la actividad real y hay
operadores con experiencia que lo usan sabiendo lo que es. **El problema no es
el dato: es venderlo como «volumen real».** Dos brókers dan números distintos
para la misma hora, y eso solo puede pasar si no es una medición del mercado.

- **Level 2 / libro de órdenes:** en acciones son las órdenes reales en la
  bolsa. En Forex al por menor es el libro **de tu bróker** o de su proveedor:
  una rebanada, no el mercado.
- **Volume Profile y VWAP:** los dos se construyen SOBRE el volumen. Con tick
  volume heredan el problema entero.
- **Bookmap:** dibuja el libro de órdenes. Misma limitación, más bonito.

## La frase para el suscriptor

> No te enseñamos volumen porque en Forex **no existe un volumen real que
> enseñar**. Lo que otros llaman volumen es cuántas veces cambió el precio en
> un solo bróker. Es una aproximación razonable y hay quien la usa bien — pero
> presentártela como una medición sería justo lo que esta app no hace.

📌 **Y ya lo decimos**: el pie del reporte diario lleva desde siempre «Sin
datos de MT5 no hay tick volume ni spread real del bróker». Esto solo lo
explica.

---

# La sonda respondió: ForexFactory (2026-09-08)

Lanzada desde Actions, que es donde no hay bloqueo de red. Resultado:

| fuente | qué pasó |
|---|---|
| **ForexFactory (FairEconomy)** | ✅ **200, 80 eventos, 75 de nuestras 8 divisas** |
| ForexFactory por CDN | no responde (`cdn-nfs` no existe) |
| Trading Economics invitado | **410: «the guest account has been discontinued»** |
| TradingView | 403 |

**La forma exacta de los datos**, que era lo que no se podía adivinar:

```json
{"title":"ANZ Job Advertisements m/m","country":"AUD",
 "date":"2026-09-06T21:30:00-04:00","impact":"Low",
 "forecast":"","previous":"0.8%"}
```

Campos: `title` · `country` · `date` · `impact` · `forecast` · `previous`.

📌 **Dos regalos que no se esperaban:** `country` ya viene como CÓDIGO DE
DIVISA (`AUD`, `USD`…), o sea que no hay que traducir país→divisa; y `date` es
ISO con huso, así que `new Date()` lo entiende solo. 10,8 KB por semana.

⚠️ El feed cubre **la semana en curso**. Para el vigía diario sobra, pero si
algún día se quiere «los próximos 7 días» hay que mirar si existe otro archivo.

---

# El COT se lee del archivo oficial, sin librerías (decidido 2026-09-08)

Néstor preguntó qué es una «librería» y, al explicárselo, pidió expresamente
dejar escrita la decisión: **leer el archivo oficial nosotros mismos cuando sea
suficientemente simple, para no depender de nadie.**

Queda así para el COT (CFTC). El motivo no es orgullo:

- una librería de un tercero **se abandona, cambia o desaparece**, y el día que
  pase la app se rompe sin que nadie haya tocado nada;
- es código ajeno corriendo con nuestros permisos;
- y la CFTC publica una **API oficial abierta** (Socrata,
  `publicreporting.cftc.gov`) que devuelve JSON: no hay nada que descomprimir
  ni ningún formato viejo que descifrar. La librería ahorraría poco.

📌 Es la misma lógica que ya llevó a leer el informe del bróker con código
propio en vez de conectarse por API, y a que `velas.mjs` pida los 14 pares
directo. **Menos piezas de otros = menos formas de romperse en silencio.**

---

# ⚠️ HALLAZGO: el puente a MT5 YA EXISTE y no estaba documentado (2026-09-08)

Néstor pidió «armemos un puente de mis apps a MT5 + mi bróker». Al ir a
diseñarlo apareció que **la mitad ya está construida y funcionando**:

```
app/src/lib/useMT5Quotes.js       # el lector, con normalización de símbolos
app/src/components/CotizacionesVivo.jsx
app/scripts/prueba-mt5.mjs
app/src/App.jsx:180               # ← YA ESTÁ ENCHUFADO EN LA APP
```

Lee `GET /quotes` de un servidor de Python (FastAPI) que corre en el computador
de Néstor junto a MT5 y da **Bid, Ask y el spread REAL del bróker** — justo lo
que el pie del reporte dice que falta. La dirección sale de `VITE_API_URL`.

## ⚠️ Lo que FALTA, y es la mitad que importa

**El servidor de Python NO está en este repositorio.** No hay ni un `.py`. O
sea que hoy la app tiene el enchufe pero no hay nada al otro lado salvo que
Néstor tenga ese servidor en su máquina.

📌 **Y CLAUDE.md nunca lo mencionó.** Es el reverso exacto de la lección del
2026-09-04 («que algo esté en la memoria no quiere decir que exista»): aquí
existe código enchufado a la app del que la memoria no dice ni una palabra.
**Antes de construir algo, buscarlo en el repositorio.**

## Lo pendiente cuando se retome

📌 **Parte de esto ya está resuelto** — ver «El puente de MT5 apareció» al final
de este archivo: los archivos aparecieron el mismo día y están en `puente-mt5/`.
Lo que sigue abajo se deja como estaba porque explica de dónde venía la pregunta.

1. Escribir (o recuperar) el servidor de Python y **guardarlo en el repo**.
2. Decidir dónde vive: en el computador de Néstor solo sirve para él y solo
   con MT5 abierto. Para los suscriptores haría falta un servidor de verdad, y
   eso es infraestructura nueva con costo.
3. ⚠️ **Nunca meter credenciales del bróker en la app** — es el mismo agujero
   que llevó a elegir «importar archivo» en vez de API, y aquí daría acceso al
   DINERO de alguien.
4. Con esto sí habría **spread real por par**, que hoy es una tabla estimada
   `SPREAD_PIPS` a mano.

---

# El argumento de los principiantes (guardado a petición suya, 2026-09-08)

Néstor pidió guardarlo tal cual para la exposición final a los suscriptores.
Es, hasta hoy, **el mejor argumento de venta que ha salido en toda la
conversación**:

> Alguien que empieza **no tiene una hora al día y además no sabe qué mirar**.
> TradingView no le sirve para eso. Esta app sí.

Es más fuerte que el argumento del tiempo a secas, porque son **dos carencias
a la vez** y TradingView solo podría resolver la primera. Un principiante
delante de TradingView tiene todas las herramientas y ninguna idea de cuál
usar; delante de esta app tiene cuatro pestañas y una lista corta.

📌 Y lo dice alguien que **fue ese principiante**: Néstor dice que cuando
empezó le habría servido y habría pagado por ello. Eso no es una hipótesis de
marketing, es el único testimonio de primera mano que tiene el proyecto.

---

# Correlación entre pares (2026-09-08). La #2 de la fase de información

```
app/src/lib/correlacion.js        # la matemática pura
app/scripts/prueba-correlacion.mjs  # 33 comprobaciones, sin internet
```

Cumplió lo prometido: **cero datos nuevos y cero créditos**. Se calcula con los
mismos 300 días que el vigía ya baja.

## Las cuatro decisiones

⚠️ **Sobre los CAMBIOS DIARIOS, nunca sobre el precio.** Correlacionar precios
a pelo da números altísimos y falsos: dos series que suben durante el año «se
parecen» aunque su día a día no tenga nada que ver. Hay una prueba con un
mercado inventado donde el método de precios da **+0,99** y el correcto **−1,00**
sobre los mismos datos.

⚠️ **`pearson` devuelve `null`, no 0, cuando no se puede calcular.** Un 0 diría
«estos dos pares no se parecen» y el usuario abriría los dos creyendo que
diversifica. «No lo sé» y «no se parecen» no son lo mismo.

⚠️ **Las correlaciones NEGATIVAS cuentan igual, y se ordena por valor
absoluto.** Dos pares a −0,9 abren y cierran la misma apuesta: te quedas
pagando los dos spreads y nada más. Para el riesgo, −0,9 pesa como +0,9.

⚠️ **Ventana de 60 sesiones**, no 20. Con 20 una coincidencia de dos semanas
ya se ve como correlación alta y el aviso saltaría por ruido.

## Dónde vive el dato

Se calcula en `computarBarrido` (necesita los cierres COMPLETOS) y **sí se
publica** en `barrido.json`, al revés que `highs`/`lows`: la app no puede
recalcularlo porque solo recibe los últimos 20 cierres. Son **2,1 KB medidos**
—91 parejas— contra los ~370 KB que costaría mandar 60 cierres por par.

⚠️ `derivarVista` **no revienta** si el barrido viejo no trae `correl`:
devuelve lista vacía y la tarjeta no sale. Es la decisión CONTRARIA a
`setupsCaida`, y a propósito: allá una lista vacía se confundiría con «hoy no
hubo señales» y borraría historial; aquí solo se deja de ver una tarjeta.

## Comprobado contra el barrido REAL de producción

Los dos casos más conocidos del Forex salieron correctos, que es la mejor
señal de que el cálculo está bien:

| pareja | correlación | ¿tiene sentido? |
|---|---:|---|
| GBP/JPY y USD/JPY | **+0,95** | sí: las dos las manda el yen |
| EUR/USD y USD/CHF | **−0,83** | sí: es el par inverso de manual |
| EUR/USD y GBP/USD | **+0,83** | sí |
| EUR/NZD y NZD/CAD | −0,87 | sí |

📌 **AUD/USD y NZD/USD no comparten ninguna divisa y se mueven casi igual.** Es
justo el caso que el aviso del Diario —basado en «comparten una moneda»— NO
puede ver, y por eso la correlación medida aporta algo que la regla de dedo no.

**Falta la pantalla.** El dato ya se calcula, se publica y está probado; la
tarjeta en el tablero va aparte y con revisión en navegador, como manda la
costumbre de este repo para todo lo visual.

---

# La correlación, explicada para suscriptores (2026-09-08)

Néstor pidió guardar esto **tal cual** para la exposición a suscriptores, «sobre
todo principiantes». Son tres decisiones técnicas contadas en lenguaje llano, y
funcionan como argumento de venta porque **cada una es una forma de mentir que
la app decidió no usar**:

> **1. Se calcula sobre los cambios de cada día, no sobre el precio.**
> Hice una prueba con un mercado inventado: el método malo da **+0,99** y el
> bueno **−1,00** sobre los mismos datos. Casi todo el mundo lo hace mal.
>
> **2. Cuando no se puede calcular dice «no lo sé», no «cero».**
> Si dijera cero, tú abrirías los dos pares creyendo que estás diversificando.
>
> **3. Las negativas cuentan igual.**
> Dos pares a −0,9 abren y cierran la misma apuesta: pagas dos spreads para
> nada.

📌 **Por qué esto vende:** no es «nuestra app es mejor», es «así es como se hace
bien y aquí está el número que lo demuestra». Un principiante aprende algo
verdadero leyéndolo, y eso es exactamente el producto — información, no
promesas. Es del mismo tipo que la explicación del volumen y la de TradingView.

---

# ¿Puede el computador de Néstor ser el servidor? (2026-09-08)

Preguntó si su PC puede servir el puente de MT5 a los suscriptores,
manteniéndolo encendido de 6 am a 4 pm de lunes a viernes y avisándoles.

Mandó **foto de su MT5 real** (su cuenta real), con la
ventana de Observación del Mercado enseñando Bid y Ask por símbolo — que es
justo lo que `useMT5Quotes` lee. Dato útil: **sus símbolos no llevan sufijo**
(`AUDCAD`, `AUDUSD`, no `AUDUSD.r`), así que `normalizarPar` funciona tal cual.

## ⚠️ Lo que hace inviable exponer su PC directamente

**No es la disponibilidad: es que el navegador lo va a bloquear.** La app se
sirve por **HTTPS** desde GitHub Pages, y un navegador **rechaza** que una
página HTTPS llame a una dirección `http://`. Se llama bloqueo de contenido
mixto y no se puede desactivar desde la página.

Para saltarlo haría falta: dominio propio + certificado + IP fija (la de una
casa cambia sola) + abrir un puerto del router al mundo entero — **con MT5 y su
cuenta REAL corriendo en esa misma máquina**.

## ✅ La solución, y es la que el proyecto ya usa

**Que su PC no reciba visitas: que PUBLIQUE.** El puente escribe
`estado/mt5.json` en la rama `datos` cada N minutos, exactamente como el vigía
publica `barrido.json`, y la app lo lee de ahí.

| | exponer el PC | publicar a la rama `datos` |
|---|---|---|
| HTTPS | ❌ bloqueado por el navegador | ✅ ya es HTTPS |
| IP de casa | ❌ cambia sola | ✅ no hace falta |
| Puertos del router | ❌ abiertos al mundo | ✅ ninguno |
| Si el PC está apagado | ❌ la app falla | ✅ enseña el último dato con su hora |
| Riesgo sobre la cuenta real | alto | ninguno: solo salidas |

📌 Con eso el horario deja de ser un problema que hay que anunciar y pasa a ser
un detalle: la app enseña «spread de la cuenta real del desarrollador a las 15:40» y el suscriptor sabe
cuándo se tomó. Es el mismo patrón del aviso «Sin conexión — mostrando el
barrido guardado del [fecha]» que ya existe.

## ⚠️ La honestidad que hay que poner en pantalla

Es **el spread de la cuenta real de Néstor**, no el del suscriptor. Hay
que rotularlo así y nunca como «tu spread»: un suscriptor con otro bróker vería
números que no son los suyos. Sigue siendo útil —es un spread REAL de un bróker
real, mucho mejor que la tabla estimada `SPREAD_PIPS`— pero solo si se dice de
quién es.

## Lo que ganaría el proyecto, aparte de la pantalla

**Sustituir `SPREAD_PIPS` por medidas reales.** Hoy esa tabla está escrita a
mano «en el lado alto de lo normal», y de ella salen TODOS los números del
banco de pruebas. Con spreads reales por par, medidos a distintas horas,
dejaría de ser una suposición.

## Antes de construirlo hay que comprobar dos cosas

1. Que los **14 pares de la app** estén en la Observación del Mercado de MT5.
   En la foto se ven ~13 símbolos y la lista está cortada; MT5 solo entrega
   precio de los símbolos que están ahí.
2. Si Néstor encuentra el puente viejo en su computador (no recuerda dónde
   está). Si no aparece, **se escribe de cero y esta vez SÍ va al repositorio**,
   que es la causa del problema: la mitad JS se guardó y la de Python no.

---

# La pantalla de la correlación (2026-09-08)

`app/src/components/Correlacion.jsx`, tarjeta plegable en el tablero completo,
justo debajo del glosario. Cierra la #2 de la fase de información.

## Tres decisiones de diseño que no son adorno

⚠️ **NO ES UNA MATRIZ.** Con 14 pares serían 91 casillas, ilegibles en un
teléfono y sin jerarquía ninguna: el que va a 0,02 ocuparía lo mismo que el que
va a 0,95. Se enseña la LISTA de los que pasan el umbral, ordenada por tamaño,
que es exactamente lo que hay que mirar antes de abrir dos operaciones.

⚠️ **Las negativas se pintan IGUAL DE GRANDES**, con su propia etiqueta («Se
mueven al revés»). Dos pares a −0,9 abren y cierran la misma apuesta.
Empequeñecerlas por ser negativas sería esconder la mitad del riesgo.

⚠️ **El número NO se pinta de verde ni de rojo.** Aquí ninguno de los dos lados
es «bueno» —los dos son el mismo riesgo— y el color sugeriría lo contrario. Es
la decisión OPUESTA a la de `SetupDetalle`, donde el color va por lo que
significa en plata; aquí no significa nada en plata.

Va plegada por defecto, como el glosario, con **el número de parejas en el
título** para que se sepa si vale la pena abrirla sin abrirla.

## Verificado en Chromium, y qué se miró

Con las correlaciones **reales del barrido de producción**, componente aislado
(el tablero está detrás de Firebase — misma técnica que con `HistorialTab`).

| qué se comprobó | resultado |
|---|---|
| Español | «Pares que se mueven casi igual (14)», 14 filas ordenadas |
| **Árabe** | título en árabe y **los códigos de par siguen en `ltr`** ✅ |
| Tarjeta vacía | **no pinta absolutamente nada** — ni título ni «no hay» |
| Errores de consola | **ninguno**; la página pide 3 archivos y los 3 cargan |

📌 Lo del árabe se comprobó **a propósito y con el CSS calculado**
(`getComputedStyle(...).direction === 'ltr'`), no de vista: es el error que ya
mordió dos veces en este repo (el gráfico y el clima). `dir="ltr"` fijo en los
nombres de par y en el número.

📌 Y la tarjeta vacía se comprobó **en la misma página**, renderizando dos: una
con datos y otra sin. Un barrido viejo sin `correl` no debe dejar una tarjeta
huérfana que haga pensar que la app está rota.

## Los textos, en los 13 idiomas

Cinco claves nuevas (`correl.*`). `titulo` es **función en los 13** porque lleva
el número dentro y cada idioma ordena la frase distinto. Comprobado con
`prueba-idiomas.mjs`.

⚠️ Detalle del entorno, para la próxima vez: el banco de pruebas aislado hay que
construirlo **DENTRO de `app/`** (una carpeta temporal), no en el scratchpad, o
Vite no resuelve `react-dom/client`. Y Playwright necesita
`executablePath: '/opt/pw-browsers/chromium'`.

---

# El puente de MT5 apareció, y desmiente algo que dije ese mismo día (2026-09-08)

Néstor encontró en su computador los dos archivos que faltaban y los pegó en el
chat. Están guardados **tal cual, sin cambiar una línea**, en `puente-mt5/`
(`bridge_mt5.py`, `Iniciar_Ecosistema.bat` y un `README.md` con el detalle
completo). Se guardan como DOCUMENTO: ni el build ni ningún workflow los toca.

## 📌 Lo que desmienten

Esa misma mañana le dije que **su PC no podía servir de servidor** por el
bloqueo de contenido mixto (una página HTTPS no puede llamar a `http://`), y
que saltárselo pedía dominio, certificado, IP fija y abrir un puerto.

**El diagnóstico era correcto y la pregunta ya estaba resuelta desde antes.** El
puente **nunca recibió visitas**: hace `POST` a
`https://nestor-forex-backend.onrender.com/api/mt5/update`, o sea a un servidor
alojado **con HTTPS**, al que su PC solo le ESCRIBE. Es exactamente el patrón
que le propuse como novedad —«que tu PC no reciba visitas: que publique»— y que
él ya venía usando.

⚠️ **Cuarta vez que se construye o se diseña algo que ya existía en el
proyecto.** Aquí ni siquiera es que la memoria mintiera: es que nadie miró. La
regla del 2026-09-04 sigue siendo la misma y hay que aplicarla antes de
diseñar, no después: **buscarlo primero en el repositorio y preguntarle a
Néstor qué tiene en su máquina.**

## ⚠️ LAS DOS MITADES NO ENCAJAN, y hay que decidirlo antes de tocar nada

| | `app/src/lib/useMT5Quotes.js` (repo) | `bridge_mt5.py` (PC) |
|---|---|---|
| dirección | `GET {VITE_API_URL}/quotes` | `POST .../api/mt5/update` |
| quién habla | la app **pide** | el puente **empuja** |
| qué viaja | `bid`, `ask` | velas `high/low/close/volume` |
| cada cuánto | 2 s, desde el navegador | 15 s, desde el PC |

No son dos partes de lo mismo: son **dos intentos distintos** que no se hablan.
Y la diferencia no es de formato — **`bid`/`ask` son lo único que da el spread
real** (hoy estimado a mano en `SPREAD_PIPS`, de donde salen TODOS los números
del banco de pruebas) y **`tick_volume` es lo único que da actividad por vela**,
justo lo que el pie del reporte dice desde siempre que falta. **Hacen falta los
dos**, así que la salida no es elegir uno.

## Lo que falta y lo que hay que preguntar

- **Solo 5 pares** (`USDJPY`, `GBPCAD`, `USDCAD`, `EURUSD`, `GBPUSD`); Swing
  necesita 14 e Intradía 18. Y cada símbolo tiene que estar en la Observación
  del Mercado de MT5 o MT5 no lo entrega.
- ⚠️ **`nestor-forex-backend` (su `server.js`) sigue sin estar en ningún
  repositorio.** Es el siguiente archivo que hay que traer, por la misma razón
  que estos dos.
- Tres preguntas sin respuesta: ¿el servicio de Render sigue vivo? ¿el `POST`
  pide alguna contraseña —si no, **cualquiera puede mandarle precios falsos**—?
  ¿el servidor guarda historial o solo el último dato?

## ✅ Lo que sí está bien

**No hay ninguna credencial en estos archivos.** `mt5.initialize()` se llama
**sin argumentos**: se engancha al MT5 que ya está abierto con la sesión
iniciada a mano. Por eso se pueden guardar en un repositorio público. Y el
puente **solo LEE** (`copy_rates_from_pos`, `symbol_info_tick`): no abre, no
cierra y no modifica nada, así que ni metiéndose en el servidor se podría
operar con su cuenta.

## La recomendación cuando se retome

**Publicar a la rama `datos`**, como todo lo demás del proyecto: el puente
escribe `estado/mt5.json` igual que el vigía escribe `barrido.json`. Así el
servidor de Render deja de hacer falta —ni pagarlo, ni preguntarse si sigue
vivo— y con el PC apagado la app enseña el último dato **con su hora**, como ya
hace con «Sin conexión — mostrando el barrido guardado del…».

⚠️ Y rotularlo por lo que es: el spread de **la cuenta real de Néstor**,
nunca «tu spread».

---

# El calendario económico (2026-09-08). La #1 de la fase de información

El hueco más grande que tenía la app: hoy no sabe que hay Fed esta noche.

```
app/src/lib/calendario.js            # las cuentas puras (Node + navegador)
app/scripts/publicar-calendario.mjs  # baja el feed y escribe estado/calendario.json
app/src/lib/useCalendario.js         # lo lee desde la app
app/src/components/Calendario.jsx    # la tarjeta, arriba del todo en el tablero
app/scripts/prueba-calendario.mjs    # 55 comprobaciones, sin internet
.github/workflows/calendario.yml     # cada 4 h, TODOS los días
```

**Fuente: ForexFactory (FairEconomy).** Se eligió CON LA SONDA del 2026-09-08,
no leyendo documentación: fue la única de cuatro que respondió con eventos de
nuestras divisas. Sin llave, gratis, y **cero créditos de Twelve Data**.

## ⚠️ Por qué NO va dentro del vigía, que era lo cómodo

Dos razones, y ninguna es de gusto:

1. **Frescura.** El vigía corre 15:50 UTC **de lunes a viernes** y el feed
   cubre **la semana EN CURSO**. El lunes por la mañana la última publicación
   sería la del viernes: la semana pasada entera, con todo ya ocurrido y nada
   de lo que viene. Eso no es «un poco viejo», es falso. Por eso el publicador
   corre **cada 4 horas todos los días, fines de semana incluidos**.
2. **Aislamiento.** El vigía escribe el historial, lo único irremplazable del
   proyecto. Un fallo bajando un calendario no puede tener ni la posibilidad
   de tocarlo.

## Las decisiones que no hay que ablandar

⚠️ **EL ARCHIVO NO FILTRA POR «FUTURO»; FILTRA EL NAVEGADOR.** Es lo menos
obvio de todo esto. El archivo es una foto que se publica cada 4 horas y se
lee durante horas: si se quitara lo pasado al publicar, un evento que ocurriera
veinte minutos después seguiría saliendo como «próximo» hasta la siguiente
publicación. Quien tiene el reloj bueno es el navegador de quien mira. Tiene
prueba propia: el mismo archivo, ocho horas más tarde, enseña menos cosas sin
volver a publicarse.

⚠️ **LO DESCONOCIDO SE QUEDA.** Si mañana ForexFactory inventa un nivel de
impacto nuevo, ese evento **se sigue enseñando** (`otro`). Los dos errores no
cuestan lo mismo — enseñar de más es una línea de ruido en una tarjeta
plegada; esconder de más es no enterarse de la Fed — así que la condición no
puede ser simétrica. Es la misma forma de escribir que `yaCorrioHoy` (ante la
duda, correr) y `esSombra` (ante la duda, no avisar).

⚠️ **SI EL FEED RESPONDE PERO NO TRAE NADA NUESTRO, NO SE PUBLICA** y el
workflow falla. Escribir un archivo vacío machacaría el bueno de ayer y en
pantalla se vería igual que una semana tranquila. Mismo peligro que vigila el
respaldo del historial: lo grave no es que algo desaparezca, es que encoja en
silencio.

⚠️ **ES INFORMACIÓN, NO UN FILTRO.** No apaga ni una señal. Esa distinción
—escrita en la fase de información— es la que decide si hace falta medirlo
antes. Si alguien quiere «no operar dos horas antes de una noticia», eso es un
filtro y va al banco de pruebas primero.

⚠️ **La hora es la del TELÉFONO de quien mira.** El feed manda ISO con huso, y
se compara en tiempo absoluto. Un suscriptor en Madrid y otro en Bogotá tienen
que ver cada uno su hora. Y se agrupa por día CIVIL del que mira, no por día
UTC: hay prueba de que el mismo instante cae el día 8 en Bogotá y el 9 en
Madrid.

## 📌 Una prueba que NO comprobaba nada, y cómo se vio

El bloque del huso horario comparaba `new Date(ev.d).getTime()` contra un
número. **Eso comprueba el JavaScript de Node, no este código.** Se rompió el
manejo del huso a propósito y la prueba siguió en verde.

Reescrito para preguntar a través de `proximos` y `agruparPorDia`, que son las
funciones que la pantalla usa de verdad, y con el caso **a caballo del límite**
de las 48 horas, que es donde la diferencia decide algo. Ahora muerde.

📌 **Y de paso me equivoqué en la aritmética del caso** (dije 55 horas cuando
eran 31) y la prueba falló señalándomelo. Es lo que tiene que pasar.

## ⚠️ El error que solo se vio en el navegador (el cuarto de esta clase)

En árabe, la línea de «previsto / anterior» **mezcla palabra traducida y
número**, y yo le puse `dir="ltr"` a todo el renglón. Resultado: el `%` se
despegaba del número y **«24.5K» se partía en dos**, con la «K» en un renglón
y el «24.5» en el siguiente.

**La regla, que ya va por la cuarta vez** (el gráfico, el clima, la
correlación y ahora esto): se fija la dirección **solo de lo que NO es
idioma**. El código de divisa (`USD`) sí va en `ltr` fijo. La hora **no**: la
arma `toLocaleTimeString`, que en árabe saca «١٠:١٤ م» con sus cifras y su
marcador — forzarle `ltr` sería enmendarle la plana al formateador. Y el valor
numérico dentro de una frase traducida va en `<bdi>`, que aísla sin imponer.

## Cómo se verificó

Chromium, componente aislado (el tablero está detrás de Firebase), en español
y en árabe, con las cuatro situaciones en la misma página: normal, archivo
viejo, vacío y nulo. Los dos vacíos **no pintan absolutamente nada**, cero
errores de consola, y la dirección se comprobó **con el CSS calculado**, no de
vista.

⚠️ Detalle del entorno que costó un intento: el banco aislado **no se puede
abrir con `file://`** — los módulos no cargan y la página sale en blanco sin
decir por qué. Hay que servirlo por HTTP (`npx http-server`).

---

# El puente de MT5, completo (2026-09-08). Las tres preguntas, contestadas

Néstor pegó también `server.js`. Los **tres** archivos están ya en
`puente-mt5/`, y con ellos se cerraron las tres preguntas del mismo día:

| pregunta | respuesta |
|---|---|
| ¿Render sigue vivo? | **Sí.** «Cannot GET /» es Express contestando, no un servicio muerto |
| ¿El `POST` pide contraseña? | **NO.** Solo comprueba que venga un `symbol` |
| ¿Guarda historial? | **No.** `let liveMarketData = {}` en memoria; un reinicio lo borra |

⚠️ **Dos agujeros, y el segundo es más silencioso:** cualquiera que sepa la
dirección puede mandarle precios falsos al `POST`; y `app.use(cors())` **sin
opciones** deja que cualquier web del mundo lea `/api/signals`. Ninguna de las
dos cosas la decidió nadie: vinieron por defecto.

⚠️ **Y este servidor NO puede ser la fuente del historial**: los planes gratis
de Render reinician solos y `liveMarketData` se pierde. El primer `GET`
después de un reinicio devuelve `{"estado":"Esperando datos..."}` en vez de
precios; quien lo lea tiene que estar preparado para eso.

✅ **Ninguno de los tres archivos lleva credenciales**, comprobado línea por
línea: `mt5.initialize()` sin argumentos, `server.js` solo lee `process.env.PORT`,
y el `.bat` solo tiene rutas.

## 📌 Néstor escribió una contraseña en el chat

Ofreció inventarse una (`D180556nm@`) para tapar el agujero del `POST`. **No se
usó en ninguna parte** y se le dijo por qué: los dos repositorios son PÚBLICOS
—sería el agujero de Twelve Data otra vez— y el chat queda guardado. Se le pidió
cambiarla si la usa en algún sitio real.

⚠️ **Cuando se tape ese agujero, la contraseña va como variable de entorno en
Render y como secreto de GitHub**, nunca en un archivo. Igual que
`TWELVEDATA_KEY` el 2026-09-03.

---

# El agujero del backend: NO hay que taparlo, hay que APAGAR el servidor (2026-09-08)

Néstor dijo, con razón, que un agujero de seguridad hay que arreglarlo en el
momento «porque después se queda olvidado». Al ir a taparlo aparecieron dos
cosas que cambian cuál es el arreglo correcto.

## 1. La app publicada NUNCA llama a Render

```
app/.env.production:  VITE_API_URL=http://127.0.0.1:8000
```

Eso es **el propio aparato de quien abre la app**. Comprobado también sobre el
build: la palabra `onrender` **no aparece** en `dist/`, y las únicas
direcciones que quedan compiladas son las de Firebase, `raw.githubusercontent`
y ese `127.0.0.1`.

O sea que **nada de lo publicado lee ese servidor**. Y aunque `VITE_API_URL`
apuntara a Render, `CotizacionesVivo` arranca APAGADA y solo pide algo si
alguien pulsa el botón — así que tampoco hay un panel roto a la vista de nadie.

📌 Y de paso explica por qué el puente «nunca funcionó» en producción: una
página HTTPS llamando a `http://127.0.0.1` es el bloqueo de contenido mixto,
justo lo descrito esa misma mañana. La mitad JS lleva meses sin poder funcionar.

## 2. `nestor-forex-backend` NO está en GitHub

La cuenta solo tiene **dos** repositorios: `Nestor-forex` y
`Nestor-forex-intradia`. El backend vive únicamente en el PC de Néstor y en
Render.

⚠️ **Consecuencia que hay que tener clarísima:** `puente-mt5/server.js` de este
repositorio es una **copia de respaldo**, no el código que corre. Arreglarlo
aquí **NO arregla el servidor vivo**. Haría falta que Néstor lo cambiara en su
máquina y lo volviera a desplegar.

## ✅ El arreglo, entonces, es APAGAR el servicio de Render

No es pereza, es que endurecer un servidor que no usa nadie es trabajo tirado:

| | tapar el agujero | apagar el servicio |
|---|---|---|
| ¿cierra el `POST` abierto? | sí | **sí, del todo** |
| ¿cierra el `cors()` abierto? | sí | **sí, del todo** |
| ¿rompe algo publicado? | no | **no — nada lo lee** |
| ¿hay que desplegar? | **sí**, y Néstor no sabe | no, un clic |
| ¿sirve si luego se abandona Render? | no, se tira | — |

Y encaja con la recomendación que ya estaba escrita: cuando se retome el
puente, que **publique a la rama `datos`** como todo lo demás. Sin servidor no
hay agujeros que tapar, ni servicio que pagar, ni preguntarse si sigue vivo.

⚠️ **Si algún día se decide MANTENER Render**, entonces sí hay que hacer las
dos cosas —contraseña en el `POST` y `cors()` restringido a los orígenes de las
dos apps— y la contraseña va como variable de entorno en Render y secreto de
GitHub, **nunca escrita en el archivo**: los dos repositorios son públicos.

---

# ¿Para qué pasar los spreads a mano si el puente es justo para eso? (2026-09-08)

Néstor preguntó exactamente eso, y **tenía razón**. Queda escrito porque la
pregunta destapa que yo le estaba pidiendo trabajo que el puente hace mejor.

## La respuesta corta: sí, el puente los sustituye. Pero HOY no da ninguno

⚠️ **El puente tal como está no manda spread.** `bridge_mt5.py` manda velas
(`high`, `low`, `close`, `tick_volume`). El spread sale de `bid` y `ask`, y eso
**no lo manda nadie**: lo espera `useMT5Quotes.js`, la mitad que no encaja.

Así que hoy la elección real es:

| | qué da | cuándo |
|---|---|---|
| Néstor leyendo la pantalla | 18 números, un instante, una sesión | 5 minutos |
| El puente arreglado | los mismos 18, **muchas veces al día y solos** | días de trabajo |

**El puente gana por goleada en cuanto funcione** — muchas muestras a distintas
horas en vez de una foto— así que la lectura a mano es un **parche mientras
tanto**, y solo vale la pena si el puente se demora.

## Lo que NO cambia con el puente, y hay que decirlo igual

Sea a mano o automático, es **el spread de la cuenta real de Néstor**.
No es el del suscriptor. Eso hay que rotularlo siempre, y el puente no lo
arregla.

📌 **Lección para mí:** antes de pedirle trabajo manual, comprobar si algo que
ya estamos construyendo lo hace solo. Él lo vio y yo no.

---

# El calendario, rehecho tras verlo Néstor (2026-09-08)

Se publicó, él lo abrió y **no lo entendió**. Tres cosas concretas, y las tres
eran del diseño y no suyas. Queda escrito porque es el mejor ejemplo del
proyecto de que **compilar y hasta revisar en navegador no basta: hasta que no
lo mira el usuario de verdad, no está probado.**

## 1. El código de divisa iba pintado por impacto → lo leyó como «el USD está mal»

`USD` en rojo y `GBP` en ámbar. Él preguntó por qué unas divisas salían en rojo
y otras en naranja, y tenía toda la razón: **el calendario no sabe hacia dónde
se va a mover el precio**, así que pintar la divisa de rojo dice algo que el
dato no dice.

Ahora el código va en color neutro y el impacto se dice **con una palabra** en
su propia pastilla: «Mueve mucho» / «Mueve algo» / «Festivo». El color
acompaña a la palabra; nunca la sustituye.

📌 Es la misma familia de error que la decisión de `Correlacion.jsx` («el
número NO se pinta de verde ni de rojo»), pero aquí se coló igual. La regla
general: **antes de pintar algo de color, preguntarse qué afirma ese color.**

## 2. Los nombres venían en inglés y en jerga

Yo le conté en el chat «el BCE decide tipos» y «la inflación de EE. UU.». La
app decía `Main Refinancing Rate` y `Core PPI m/m`. No los reconoció, y con
razón: **son cosas distintas escritas en idiomas distintos.**

⚠️ **Néstor pidió expresamente conservar la jerga y poner la traducción entre
paréntesis**, no sustituirla — y es lo correcto: el nombre en inglés es el que
va a ver en cualquier otro calendario del mundo, así que cambiarlo le quitaría
el enlace con todo lo demás. Queda `Core PPI m/m (Inflación)`.

**`categoriaDe` CLASIFICA, no traduce.** Traducir cientos de títulos obligaría
a inventar, y el día que ForexFactory publique uno nuevo saldría mal traducido
sin que nadie se entere. Clasificar por familia es poco y es verdad: «Core PPI
m/m» ES inflación, se llame como se llame.

⚠️ **Y si no reconoce el evento, NO DICE NADA.** Devuelve `null` y se enseña
solo el nombre original. Una categoría equivocada es peor que ninguna, porque
se cree. Tiene comprobación propia.

## 3. «17 eventos» contra «6 en pantalla», sin decir qué contaba cada uno

Se le dijo «17 eventos reales» y él veía 6. **Los dos números eran ciertos**:
17 es la semana entera del archivo, 6 son los de las próximas 48 horas que la
tarjeta enseña. Pero puestos sin explicar, se lee como que la app se equivoca.

Ahora el pie lo dice: «Se muestran los 6 de las próximas 48 horas. Esta semana
hay 17 en total.»

📌 **Y el título también cambió**: «Qué se publica hoy y mañana» no dice para
qué sirve. Ahora «Noticias que pueden mover el precio» — **pueden**, no
«mueven», porque prometer el movimiento sería lo de siempre.

## ⚠️ Un fallo mío que no debe repetirse

Escribí «17 eventos reales, 1,7 KB» en una tabla **sin haber leído el log del
workflow**, y describí los eventos del jueves en español sin haber abierto el
archivo publicado. Los datos resultaron ser correctos al comprobarlos después
—el archivo traía 17, y el BCE era a las 7:15— pero **eso fue suerte, no
método**. Afirmar antes de verificar es exactamente lo que este proyecto
lleva meses corrigiendo.

---

# El puente de MT5, reescrito y enchufado (2026-09-08)

Néstor: **«quiero que el puente envíe los spreads también, quiero dejarlo
listo, no para después»**. Y sobre Render: **«¿para qué lo dejamos encendido si
nada lo lee?… si es mejor publicar a la rama de datos, entonces hagámoslo»**.

```
puente-mt5/bridge_mt5.py       # reescrito: lee MT5 y publica a la rama `datos`
puente-mt5/.gitignore          # token.txt NUNCA se sube (comprobado)
app/src/lib/useMT5Quotes.js    # lee un archivo, ya no llama a un servidor
app/src/components/CotizacionesVivo.jsx
app/scripts/prueba-mt5.mjs     # reescrito al contrato nuevo
```

## Lo que cambia, y por qué cada cosa

**1. Ahora manda el spread.** La versión anterior mandaba velas pero **no**
`bid` ni `ask`, y el spread sale justo de la diferencia entre esos dos. O sea
que **el dato por el que existe el puente no viajaba.**

**2. Se acabó el servidor.** Publica en la rama `datos`, igual que el vigía:

| archivo | qué lleva | para qué |
|---|---|---|
| `estado/mt5.json` | bid, ask, spread y ticks por par | la pantalla |
| `spreads/<fecha>.jsonl` | una muestra por corrida | **medir** |

⚠️ **El segundo es el que da sentido a todo esto.** Sin acumular, el dato se
evapora en cada vuelta y seguiríamos con `SPREAD_PIPS` escrita a mano —de donde
salen TODOS los números del banco de pruebas—.

⚠️ Va en `spreads/`, **lejos de `historial/`**: el historial de señales es lo
único irreparable y ningún guion nuevo tiene por qué escribir cerca de él.

**3. Cada 15 minutos, no cada 15 segundos.** Antes era una petición a un
servidor; ahora cada corrida deja un commit, y uno cada 15 s serían miles/día.

**4. 18 pares** (los 14 de Swing + los 4 de Intradía), no 5.

## 📌 Por qué el puente NUNCA funcionó en producción

No era un descuido: `VITE_API_URL` valía `http://127.0.0.1:8000`, que es «este
mismo aparato» —el teléfono de quien abre la app—. Y aunque hubiera apuntado a
un servidor real por `http://`, el navegador lo habría **bloqueado**: una
página HTTPS no puede llamar a una dirección sin cifrar. Leyendo un archivo de
`raw.githubusercontent.com` los dos problemas desaparecen a la vez.

## El permiso de GitHub: dónde va y dónde NO

El puente necesita escribir, y para eso hace falta un token. **Nunca en el
archivo**: los dos repositorios son públicos. Se busca en `NF_TOKEN` o en un
`token.txt` al lado del guion, que **`.gitignore` bloquea** — comprobado con
`git check-ignore`, no supuesto.

Es un token *fine-grained*, **solo este repositorio** y **solo Contents:
write**. No da acceso al correo, ni al bróker, ni al dinero. Los pasos con
clics están en `puente-mt5/README.md` §0.

## ⚠️ La prueba vieja falló, y eso era su trabajo

`prueba-mt5.mjs` fijaba el contrato viejo (un servidor con formatos variables:
lista pelada, dentro de `quotes`, llaves en mayúscula, sufijos del bróker…).
**Se reescribió al contrato nuevo, no se borró.**

Aquella flexibilidad tenía sentido mientras el formato lo decidía un servidor
escrito aparte. Ahora el archivo lo escribe `bridge_mt5.py`, que está en ESTE
repositorio: **aceptar diez formas de un archivo que escribimos nosotros no es
robustez, es dejar sin comprobar que el puente escriba lo que dice escribir.**
La limpieza de sufijos no se perdió — se hizo en el puente, que es donde está
el símbolo crudo de MT5.

## 📌 Y la prueba nueva cazó un fallo real al estrenarse

`minutosDesde(null)` no devolvía `null` sino **29 millones de minutos**:
`new Date(null)` NO es una fecha inválida en JavaScript, es el 1 de enero de
1970. Sin el `typeof`, un archivo sin `actualizadoEl` habría pintado un aviso
de «foto vieja» perfectamente convincente y completamente inventado.

## Cómo se verificó

Chromium, componente aislado, en español y árabe, **con los tres estados en
cargas separadas**: normal, foto de hace 5 h (sale el aviso ámbar arriba de la
tabla, no debajo) y puente apagado. Cero errores de consola, y `dir="ltr"`
comprobado con el CSS calculado en pares y números.

⚠️ La primera versión del banco de pruebas tenía un fallo MÍO: los tres casos
se renderizaban a la vez sobre una variable global y el último pisaba a los
otros dos — los tres salían «sin datos» y parecía un fallo de la app. Se
separó en tres cargas de página. **Antes de creerse que la app está rota,
comprobar que el banco de pruebas mide lo que dice.**

---

# Intradía se puso al día: calendario y spread real (2026-09-08)

Néstor preguntó «¿hiciste cambios también en Intradía?». La respuesta era **no
—todo lo del día había sido solo en Swing—** y al ir a mirar qué le faltaba
salió un error mío que llevaba horas publicado sin que nada fallara.

## ⚠️ EL ERROR: el puente vigilaba 18 pares, y dos no los usa nadie

`SYMBOLS` en `puente-mt5/bridge_mt5.py` se escribió **de memoria**. Los 14 de
Swing salieron bien; los 4 «que además usa Intradía» salieron así:

| escrito | real (`pairs.js` de Intradía) |
|---|---|
| EUR/GBP ✅ · AUD/JPY ✅ | EUR/GBP · AUD/JPY |
| **EUR/JPY ❌ · CAD/JPY ❌** | **NZD/JPY · AUD/NZD** |

**Y no falló nada.** El puente publicó 18 pares con precios reales, la cuenta
cuadraba (18 = 14 + 4) y el archivo se veía perfecto. Néstor incluso añadió
EURJPY y CADJPY a su Observación del Mercado siguiendo esa lista. Solo se vio
al abrir el `pairs.js` del otro repositorio y comparar par por par.

**Consecuencia práctica:** la tarjeta de precios de Intradía enseña hoy 16 de
sus 18 pares. Se comprobó en el navegador con el archivo real de producción: la
tabla sale entera menos NZD/JPY y AUD/NZD.

### El arreglo, que no es «tener más cuidado»

`app/scripts/prueba-mt5.mjs` bloque 7: lee `bridge_mt5.py` **como texto** (Node
no importa Python, y el puente necesita MetaTrader5 instalado), saca `SYMBOLS`,
y exige cuatro cosas — que estén los 14 de Swing (sacados de `pairs.js`, así que
si Swing añade un par lo pide solo), que estén los 4 de Intradía, que no haya
ninguno repetido, y **que no sobre ninguno**. Esa última es la que cazó el
error: EUR/JPY y CAD/JPY no rompían nada, solo hacían trabajar a MT5 de balde.

Comprobado que **muerde**: con la lista vieja puesta a propósito fallan dos
comprobaciones y nombran los cuatro pares. La lista buena la deja en verde.

⚠️ Los 4 de Intradía van **escritos a mano** en esa prueba y no hay forma de
evitarlo: su `pairs.js` vive en el otro repositorio y la prueba corre sin red.
Están escritos ahí Y en la nota de PRIMOS de `pairs.js` en `gemelos.mjs`.

## Lo que se portó a Intradía, y lo que NO

| | portado | por qué |
|---|---|---|
| Calendario económico | ✅ | En Intradía pesa MÁS: una operación empieza y acaba dentro de esas horas |
| Precios y spread del bróker | ✅ | El puente ya publicaba los 18 pares a propósito |
| Correlación entre pares | ❌ | La ventana de 60 sesiones son 60 HORAS ahí: 2,5 días. Elegir la de intradía pide mirar SUS datos |
| Clima del par | ❌ | Ya estaba decidido: los umbrales de ATR no se pueden copiar |
| Mediciones en pantalla | ❌ | Son las de cada app; enseñar las de la hermana sería mentir con números verdaderos |

## Seis archivos nuevos son GEMELOS, y uno de ellos es la propia lista

`calendario.js`, `Calendario.jsx`, `publicar-calendario.mjs`,
`prueba-calendario.mjs`, `useMT5Quotes.js` y `CotizacionesVivo.jsx`. Más
`scripts/gemelos.mjs` **a sí mismo**: es el archivo que dice qué no puede
separarse, así que es el último que puede permitirse separarse — si se le añade
un gemelo en una app y no en la otra, cada repositorio vigila una lista distinta
y ninguno lo dice. Ya eran idénticos por casualidad; ahora está comprobado.

Para que lo fueran hubo que quitar tres frases que decían «vela diaria»:

- **`calendario.js`, el filtro de impacto bajo.** Decía «ninguno mueve una vela
  diaria». En velas de una hora sí mueven algo, así que la tentación era
  dejarlos en Intradía. Pero el motivo real de quitarlos **no es que no muevan
  el precio: es que treinta líneas de ruido tapan las dos que importan**, y eso
  vale igual en las dos. Queda idéntico, con el porqué escrito dentro.
- **`calendario.js`, las 48 horas.** Decía «aquí cada vela es un día». No mide
  cuánto dura una operación: mide **hasta dónde se ve venir algo**. Saber que
  hay Fed esta noche cambia lo que se hace esta mañana en las dos.
- **`vivo.desc` en los 13 idiomas.** «trabaja con velas diarias» → «trabaja con
  velas». Y `calendario.pie` pasó a decir el motivo verdadero.

📌 Las tres se reescribieron **neutras en las DOS apps** en vez de crear una
diferencia nueva. Cada frase con «diaria» dentro de un archivo gemelo es una
divergencia esperando a ocurrir.

## Los dos que siguen siendo PRIMOS

- **`useCalendario.js`**: cada app publica y lee SU calendario. El contenido es
  el mismo —las 8 divisas coinciden— pero si Intradía leyera el archivo de
  Swing, un fallo del workflow de Swing la dejaría sin calendario y nadie sabría
  dónde buscar. Bajar el feed no cuesta ni un crédito: la independencia sale
  gratis. De paso, la clave de caché pasó de `nf_calendario_v1` (sin prefijo, en
  las dos) a `clave('calendario_v1')`.
- **`prueba-mt5.mjs`**: el bloque 7 abre el puente, y el puente vive en un solo
  sitio. Un puente, una casa, una comprobación.

## ⚠️ El puente es UNO y sirve a las dos apps

`useMT5Quotes.js` de Intradía apunta a la rama `datos` **de Swing**, que es
donde vive `bridge_mt5.py`. Por eso el archivo es gemelo exacto: la dirección es
la misma y cada app filtra con su propio `PAIR_NAMES`. Dos puentes serían dos
programas que Néstor tendría que arrancar cada mañana.

## Cómo se verificó

Lint, build y las 18 pruebas sin internet en Intradía (solo falla
`prueba-aviso-real`, que pide el secreto VAPID y manda un aviso de verdad).
Comprobado por máquina que **todas** las claves de i18n que usan los dos
componentes existen en el diccionario de Intradía, incluidas las nueve
categorías y los tres niveles de impacto — un `t()` sin clave no da error, sale
en blanco.

Y en **Chromium**, componente aislado (las dos tarjetas están detrás de
Firebase), con el `calendario.json` y el `mt5.json` **reales de producción**, en
cinco cargas de página separadas:

| caso | resultado |
|---|---|
| español | 6 eventos agrupados por día, con categoría entre paréntesis; 16 pares con su spread |
| **árabe** | títulos en árabe, y los códigos de par y los números en `ltr` — comprobado con el CSS calculado |
| calendario vacío | **no pinta absolutamente nada** |
| calendario nulo | ídem |
| puente apagado | «Todavía no hay precios del bróker», sin mensaje de error rojo |

Cero errores de consola en todos.

---

# Tasas de interés: la sonda, primero (2026-09-08)

La **#3 de la fase de información**. Néstor la pidió después del calendario.
Va por el mismo camino que aquél: **sonda primero, lector después.**

```
app/scripts/sonda-tasas.mjs        # pide, cuenta y enseña. No interpreta
.github/workflows/sonda-tasas.yml  # solo a mano
```

La red de estas sesiones **bloquea las tres candidatas** — comprobado, no
supuesto: `stats.bis.org`, `data-api.ecb.europa.eu` y `api.frankfurter.app`
devuelven `Host not in allowlist` del proxy. Así que desde aquí no se puede
ver ni si responden.

## La candidata buena, y por qué

**BIS, dataflow `WS_CBPOL`.** Publica la tasa de referencia de unos cuarenta
bancos centrales **con la misma definición para todos**, sin llave. Es la
fuente que republican los demás, FRED incluido: ir al BIS es ir al original.
Encaja con la decisión del COT del mismo día — leer el archivo oficial
nosotros mismos y no depender de nadie.

Se sondean **cuatro formas de la dirección** (v1 y v2, CSV y JSON) porque la
API del BIS cambió y desde aquí no se puede comprobar cuál está viva. Más el
BCE como contraste para el euro, y **FRED SIN llave a propósito**, para dejar
comprobado que la pide en vez de suponerlo.

Códigos de país en el BIS: `USD→US · EUR→XM · GBP→GB · JPY→JP · CHF→CH ·
CAD→CA · AUD→AU · NZD→NZ`. **`XM` es el área del euro**, no un país: la tasa
la pone el BCE para los veinte.

## ⚠️⚠️ LO QUE NO HAY QUE EXAGERAR CUANDO LLEGUEN LOS DATOS

**La diferencia de tasas NO ES EL SWAP.** Es de dónde SALE, que no es lo mismo:

- el banco central pone la referencia;
- el bróker le añade un margen que **no publica nadie**;
- y ese margen es **asimétrico**: en una dirección pagas y en la otra a veces
  cobras, pero casi nunca tanto como pagarías al revés.

O sea que esto da **el signo y el orden de magnitud**, no el número. El banco
de pruebas **seguirá barriendo varios niveles de swap**; lo que cambia es que
dejará de barrerlos a ciegas — sabremos cuáles son plausibles y en qué pares
el swap juega a favor.

📌 Queda escrito ANTES de ver los datos, a propósito. Es la cuarta vez en este
proyecto que un mecanismo convincente resulta ser menos de lo que parecía, y
«ya sabemos el swap» es justo la frase que se diría sola al ver la tabla.

## Lo siguiente

Lanzar la sonda (**Actions → «Sonda de las tasas de interés» → Run
workflow**), leer el log, y **con la forma real delante** escribir el lector.
Nunca al revés.

---

# El `.bat` no abría ninguna ventana, y era culpa del archivo (2026-09-09)

Néstor pegó el acceso directo en el escritorio, cerró la ventana negra para
probar, y al hacer doble clic **no pasaba nada**. Ni ventana, ni error.

## La causa, y no era suya

`Iniciar_Puente.bat` se escribió en Linux, o sea con **saltos de línea LF**, y
llevaba dos bloques así:

```bat
if not exist "bridge_mt5.py" (
  echo [ERROR] ...
  pause
)
```

**`cmd` de Windows no analiza bien un bloque de paréntesis de varias líneas
cuando los saltos son LF.** Aborta el guion entero, y la ventana se cierra
antes de que dé tiempo a leer nada — desde fuera se ve *exactamente igual* que
«no abre».

## ⚠️ El detalle que casi deja el arreglo a medias

Lo natural era poner `*.bat text eol=crlf` en un `.gitattributes`. **Habría
seguido roto**, y el motivo es cómo baja Néstor el archivo:

| | qué guarda el repositorio | qué baja Néstor |
|---|---|---|
| `text eol=crlf` | **LF** (convierte solo al hacer `git checkout`) | **LF — roto** |
| **`-text`** | **CRLF, tal cual se escribió** | **CRLF — bien** |

Él **no clona**: usa el botón de descarga de GitHub, y eso entrega los bytes
**tal como están guardados**. Comprobado con
`git cat-file -p :puente-mt5/Iniciar_Puente.bat`, que enseña lo que el
repositorio guarda de verdad — no lo que hay en el disco. La primera versión
del arreglo pasaba la comprobación del disco y fallaba la del repositorio.

📌 **La lección, que es la de siempre con otra cara:** comprobar el artefacto
que la persona va a recibir, no el que uno tiene delante. Es hermana de «el
banco de pruebas tiene que medir lo que dice medir».

## Las tres defensas, y las tres hacen falta

1. El archivo en **CRLF**.
2. `puente-mt5/.gitattributes` con **`*.bat -text`** (ver arriba por qué no
   `eol=crlf`).
3. El `.bat` **ya no usa bloques de paréntesis**: etiquetas y `goto`, que
   funcionan con cualquier salto de línea. Es más largo de leer y no se rompe.

Y de paso: **ni un emoji ni una tilde dentro**. La consola de Windows en
español no usa UTF-8 por defecto y los sacaría como símbolos sin sentido justo
en los mensajes de error, que es cuando más falta hace entenderlos.

## Dos cosas más que se aprendieron del mismo problema

📌 **La opción «Crear acceso directo» deja el acceso directo AL LADO del
original**, no en el escritorio. La que lo manda al escritorio es «Enviar a →
Escritorio». Néstor lo intentó tres veces y las tres se quedaron en la carpeta
— se veían en su captura, numeradas (2) y (3).

📌 **Se añadió una comprobación de que Python existe** (`where python`). Sin
ella, Windows dice «no se reconoce como un comando interno o externo», que no
le dice nada a nadie.

**Para arrancar el puente sin el `.bat`**, mientras tanto: abrir la carpeta,
clic en la barra de direcciones, escribir `cmd`, Enter, y ahí
`python bridge_mt5.py`.

## Y el motivo REAL era otro: Smart App Control (2026-09-09)

📌 **Corrección, y es del tipo que este archivo lleva meses coleccionando.**
El apartado de arriba diagnostica los saltos de línea con seguridad y dice
«encontrado, es culpa mía». **Era un fallo real y el arreglo se queda** — con
LF ese `.bat` habría fallado igual—, **pero NO era lo que le estaba pasando a
Néstor.**

Lo que salía en su pantalla, y solo se supo cuando mandó la foto:

> **Control Inteligente de Aplicaciones ha bloqueado un archivo que podría no
> ser seguro.** «Este archivo se bloqueó porque este tipo de archivos de
> Internet pueden ser peligrosos.»

Es **Smart App Control** de Windows 11: bloquea lo descargado de internet. Se
pulsa «De acuerdo» y no pasa nada más — desde fuera, otra vez, idéntico a «no
abre».

⚠️ **Quinta vez que presento un mecanismo convincente antes de tener la
prueba.** Y aquí con un agravante que conviene ver: el mecanismo era **cierto**
—el archivo tenía ese defecto— y aun así **no era la causa**. Un defecto real
que explicaría el síntoma sigue sin ser el diagnóstico. La lección práctica es
la de siempre en este proyecto y sigue costando: **pedir la captura antes de
teorizar**, exactamente como está escrito arriba del todo sobre el «no veo
nada nuevo» del 2026-07-30.

### ⚠️ LO QUE NO HAY QUE HACER: apagar esa protección

Windows **no deja volver a encender Smart App Control sin reinstalar el sistema
entero**. Es un camino de una sola dirección. Nunca proponérselo a Néstor ni a
un suscriptor.

### Las dos salidas, y por qué la primera es mejor

**A. Que el acceso directo llame a `cmd`, no al `.bat`.** Target
`cmd.exe /k python bridge_mt5.py` y la carpeta del puente en «Iniciar en».
**No hay nada que descargar, así que no hay nada que bloquear**: `cmd.exe` es
un programa del propio Windows, firmado. Hace exactamente lo mismo que el
`.bat` por un camino que Windows no toca.

**B. Desbloquear el archivo** (Propiedades → casilla «Desbloquear»). Funciona,
pero **hay que repetirlo cada vez que se vuelva a bajar**.

📌 **Consecuencia de diseño, no solo de soporte:** un `.bat` descargado es
frágil en Windows 11 por construcción. Si algún día se le da esto a
suscriptores, la instrucción por defecto tiene que ser la A — o habrá que
firmar el archivo, que cuesta dinero y no lo vale para tres líneas.

---

# El swap, explicado para suscriptores (guardado a petición suya, 2026-09-09)

Néstor pidió guardar esto **tal cual** para la exposición a suscriptores:
«en su momento veremos cómo la agregamos como información general». Va con las
otras tres del mismo tipo —la del volumen, la de TradingView y la de la
correlación—, y funciona por el mismo motivo: **es una forma de exagerar que la
app decide no usar, contada con el mecanismo delante.**

> **De dónde salen las tasas.** La candidata fuerte es el **BIS** (Banco de
> Pagos Internacionales): publica la tasa de referencia de unos 40 bancos
> centrales **con la misma definición para todos** y sin llave. Es de donde
> copian los demás.
>
> **Una cosa que quiero dejarte clara desde ahora, antes de ver ningún número:**
>
> **La diferencia de tasas NO es el swap.** El banco central pone la
> referencia, pero el bróker le suma su margen — y ese margen **no lo publica
> nadie**, y además es **desigual**: en una dirección pagas, en la otra a veces
> cobras, pero casi nunca lo mismo.
>
> Lo que esto nos da es **el signo y el tamaño aproximado**: en qué pares el
> swap juega a tu favor y en cuáles en contra. Seguiremos probando varios
> niveles en el banco de pruebas, pero **ya no a ciegas**. Lo escribí así en el
> código **antes** de mirar los datos, a propósito.

📌 **Por qué esto vende, igual que las otras tres:** el suscriptor aprende algo
verdadero y comprobable —que el swap que le cobran no es la resta de las tasas—
y de paso ve que la app dice hasta dónde llega su propio dato. Es información,
no promesas.

📌 **Y el detalle que lo hace creíble está en el repositorio, no en la frase:**
la advertencia está escrita dentro de `app/scripts/sonda-tasas.mjs` con fecha
anterior a los datos. Si algún día alguien pregunta si eso se dijo antes o
después de ver la tabla, el historial de commits lo contesta.

---

# «¿Por qué dice que no hay datos de MT5 si ya los recibe?» (2026-09-09)

La preguntó Néstor leyendo la app, y **tenía razón**. Es el mismo patrón que
este archivo lleva meses coleccionando: **al cambiar algo, mirar también quién
lo NOMBRA.** El puente empezó a publicar bid/ask el 2026-09-08 y el texto del
pie se quedó como estaba.

## El estado real, comprobado en el código antes de contestar

| dato | ¿llega de MT5? | ¿lo usa alguien? |
|---|---|---|
| bid, ask y **spread real** | ✅ 18 pares cada 15 min | ✅ **solo** la tarjeta «Lo que cuesta abrir la operación» |
| **tick volume** | ✅ viaja en `estado/mt5.json` | ❌ **nadie lo pinta** — `useMT5Quotes` lo lee y ahí se queda |
| el barrido / el tablero | ❌ | velas de Twelve Data, sin tocar MT5 |
| el reporte diario | ❌ | `reporte-diario.mjs` no menciona MT5 ni una vez |
| el banco de pruebas | ❌ | `SPREAD_PIPS` sigue escrita a mano |

📌 **La frase no era del todo falsa, y esa es la parte interesante.** Donde
está escrita describe **el barrido**, y el barrido efectivamente no usa ninguno
de los dos. Lo que la volvía engañosa es que, leída en la app, está a pocos
centímetros de una tarjeta que **sí** enseña el spread real del bróker.

## Cómo quedó

> «El barrido no usa tick volume ni el spread del bróker — la liquidez se
> estima cualitativamente. El spread REAL del bróker se muestra aparte,
> mientras el puente de MT5 esté encendido.»

En **los 13 idiomas y en las DOS apps**, más el `fakeData.js` de cada una.

⚠️ **A propósito NO se nombra la tarjeta** («Lo que cuesta abrir la
operación»). Ese título está traducido en cada idioma, así que citarlo obligaría
a mantener dos textos en sintonía en trece sitios — y el día que cambiara el
título, doce quedarían mintiendo.

📌 **Y ocho idiomas de Intradía tenían la frase redactada DISTINTA**, así que el
reemplazo falló ahí en la primera pasada. Se trajo el texto exacto de cada uno
en vez de suponer que coincidían. Es lo que tiene que pasar cuando un script de
reemplazo exige encontrar el original **exactamente una vez**: si hubiera hecho
`replace` a ciegas, esos ocho se habrían quedado viejos en silencio.

## ⚠️ Lo que esta pregunta deja pendiente

**El tick volume se está publicando y no lo mira nadie.** El puente lo saca de
la vela diaria en curso, viaja en `estado/mt5.json` y `useMT5Quotes` lo
normaliza — pero `CotizacionesVivo` no lo pinta. O sea que hay un dato real
llegando cada 15 minutos a la nada.

No es un fallo: nunca se decidió enseñarlo. Pero **si algún día se enseña, hay
que rotularlo por lo que es** — cuántas VECES cambió el precio en un solo
bróker, no volumen — con el texto que ya está escrito en este archivo bajo «Lo
que NO se puede tener en Forex».

---

# La actividad (tick volume) ya se ve en pantalla (2026-09-09). En las dos apps

Néstor lo pidió al leer la nota de arriba: **«el tick volume se está publicando
cada 15 minutos y no lo mira nadie… quiero que esto lo mostremos en las apps»**.
Tenía razón: llevaba un día entero llegando a la nada.

Cambio **emparejado y gemelo**: `CotizacionesVivo.jsx` idéntico en los dos
repositorios, misma rama en los dos, más dos claves nuevas (`vivo.actividad` y
`vivo.actividadPie`) en los 13 diccionarios de cada app.

## Qué se enseña, y cómo

Una quinta columna en la tarjeta «Lo que cuesta abrir la operación»: el número
y una barrita con la proporción respecto al par más activo de **esa misma
lectura**. Debajo, el rótulo honesto de lo que es y de lo que no es.

## Las cuatro decisiones que no hay que ablandar

⚠️ **No se llama «volumen» en ninguna parte de la pantalla.** Se llama
ACTIVIDAD. En Forex no existe un volumen real —no hay bolsa central que apunte
las operaciones—, así que nadie tiene el total. El dato no es basura y hay
operadores con experiencia que lo usan sabiendo lo que es; **el problema sería
el rótulo, no el dato**. Ver «Lo que NO se puede tener en Forex» más arriba.

⚠️ **Solo compara pares entre sí, nunca días entre sí.** Los 18 números salen
del MISMO instante, del MISMO día y del MISMO bróker: compararlos unos con
otros es legítimo. Compararlos con los de ayer no lo sería, porque es el
`tick_volume` de la vela diaria **EN CURSO** y crece hasta el cierre. Por eso la
barra se mide contra el par más activo de esa lectura y no hay ni una
comparación con nada anterior. La frase «el día va a medias» está en los 13
idiomas a propósito.

⚠️ **La barra va en color neutro.** Ni verde ni rojo: mucha actividad no es
buena ni mala, y el color afirmaría lo contrario. Misma decisión que en
`Correlacion.jsx`, y misma regla general — **antes de pintar algo de color,
preguntarse qué afirma ese color**.

⚠️ **Si NINGÚN par trae actividad, la columna entera desaparece.** Pasa con un
archivo publicado por un puente viejo, y una columna de guiones se lee como que
la app está rota. Si solo faltan algunos, sale `—` y no `0`: un cero diría «no
se movió», que es una afirmación, y no sabemos nada.

## 📌 Dos cosas que solo se vieron en el navegador, y las dos eran reales

**1. El separador de miles hacía que el número pareciera un precio.** Se usaba
`toLocaleString(locale)`, que en español agrupa con PUNTO: salía «2.926» justo
al lado de una columna de precios donde el punto es el decimal («1.16290»). Y
en árabe el mismo formateador sacaba cifras árabo-índicas mientras los precios
de la misma tabla iban en cifras latinas — **dos sistemas de dígitos en una
tabla de números**. El entero pelado no tiene ninguno de los dos problemas.

**2. La barra se leía como un SUBRAYADO del número.** El riel iba del ancho del
número y en un color casi invisible, así que solo se veía la parte llena: sin el
riel entero detrás no hay contra qué comparar, y una barra sin referencia no
dice nada. Ahora el riel mide siempre 38 px y se ve.

Ninguna de las dos las ve un build ni un `lint`. Es la cuarta o quinta vez que
esta pantalla concreta lo demuestra.

## Cómo se verificó

Chromium, componente aislado (la tarjeta está detrás de Firebase), a 390 px de
ancho y con el `mt5.json` **real de producción**, en cuatro cargas separadas:

| caso | resultado |
|---|---|
| español | 14 pares con su actividad y 14 barras; USD/JPY y GBP/JPY las más llenas |
| **árabe** | cabecera en árabe, y pares y números en `ltr` — comprobado con el CSS calculado |
| ningún par con `ticks` | la columna **no existe**: 4 columnas, 0 barras, y el pie de actividad tampoco sale |
| unos sí y otros no | la columna se queda y los que faltan salen con `—` |

Cero errores de consola en los cuatro, y **`scrollWidth == clientWidth` en los
cuatro**: la quinta columna no obliga a desplazar la pantalla de lado en un
teléfono, que era el riesgo de añadirla.

---

# La actividad, explicada para suscriptores (2026-09-09)

Néstor la pidió con estas palabras: **«quiero una explicación sencilla para que
guardes para los suscriptores de qué es eso, para qué se usa o para qué les
puede servir»**. Va con las otras cuatro del mismo tipo —el volumen,
TradingView, la correlación y el swap— y funciona por el mismo motivo: **es una
forma de exagerar que la app decide no usar, contada con el mecanismo delante.**

> **Qué es.** Cada vez que el precio de un par cambia, aunque sea un punto, eso
> es un «tick». La app te enseña **cuántas veces ha cambiado el precio hoy** en
> cada par, según el bróker del que salen esos datos.
>
> **Lo PRIMERO, para que no lo leas mal: no dice hacia dónde ni cuánto.** No
> te dice si va a subir o a bajar, ni si conviene comprar o vender, ni cuántos
> pips se movió. Solo cuenta **veces**. Un par puede cambiar 8.000 veces y
> acabar el día exactamente donde empezó.
>
> **Para qué te sirve entonces.** Para saber **dónde hay gente ahora mismo**.
> Si el USD/JPY lleva 8.000 cambios y el NZD/CHF lleva 1.900, el yen está
> siendo negociado con mucha más intensidad esta mañana. Eso te dice dos cosas
> prácticas, y ninguna es una dirección:
>
> · Donde hay mucha actividad, **entrar y salir cuesta menos y duele menos
>   equivocarse**: hay quien te compre y quien te venda, el spread suele ser
>   más estrecho y el precio no salta a trompicones.
> · Donde hay poca, **desconfía del gráfico**: un movimiento que se ve grande
>   puede ser cuatro operaciones cruzadas de madrugada. Es el mismo dibujo con
>   la mitad de gente detrás, y se deshace igual de rápido.
>
> Dicho de otro modo: la actividad no elige el par, **ayuda a decidir el
> MOMENTO** de operar el par que ya elegiste por otras razones.
>
> **Y ahora lo que NO es, que es la parte que casi nadie te cuenta.**
>
> Esto **no es volumen**. Volumen sería «cuánto dinero se movió», y en Forex ese
> número **no existe**: las acciones se negocian en una bolsa —la de Nueva York,
> la de Madrid— que apunta cada operación, pero el Forex es una red de bancos
> negociando entre sí. **No hay un sitio, así que no hay un total.** No lo
> tenemos nosotros y no lo tiene nadie.
>
> Cuando otra plataforma te enseña «volumen» de Forex, te está enseñando esto
> mismo: cuántas veces cambió el precio **en su propio bróker**. La prueba es
> fácil de ver: abre dos plataformas distintas a la misma hora y te darán
> números diferentes. Eso solo puede pasar si no es una medición del mercado.
>
> **No te digo que sea un dato malo** — no lo es, y hay operadores con
> experiencia que lo usan muy bien sabiendo lo que es. Lo que no vamos a hacer
> es llamarlo volumen, porque no lo es.
>
> **Un último detalle, para que no lo leas mal.** El número cuenta el día que
> va corriendo, así que a las nueve de la mañana es pequeño y a las cinco de la
> tarde es grande. Sirve para comparar **unos pares con otros en este momento**,
> no para comparar el de hoy con el de ayer.

📌 **Por qué esto vende, igual que las otras cuatro:** el suscriptor aprende
algo verdadero y comprobable —que el «volumen» de Forex que le enseñan por ahí
es el contador de un solo bróker— y de paso ve que la app dice hasta dónde llega
su propio dato. Es información, no promesas.

📌 **Y el detalle que lo hace creíble está en la pantalla, no en la frase:** el
rótulo va debajo de la tabla, en los 13 idiomas, donde lo lee cualquiera que
mire el número. No en un glosario aparte que nadie abre.

## 📌 Néstor leyó la columna y preguntó lo correcto (2026-09-09, el mismo día)

> **«¿a qué te refieres con el par que se está moviendo más? ¿más para pérdidas
> o más para ganancias? ¿el que más se mueve es el mejor para operarlo según su
> dirección?»**

**La pregunta señala un error MÍO de redacción en el chat, no de la app.** Yo
resumí la columna como «para ver de un vistazo qué par se está moviendo más», y
esa frase dice dos cosas falsas a la vez:

1. **«moviéndose más» suena a distancia**, y esto cuenta VECES, no pips. Un par
   puede cambiar 8.000 veces y cerrar donde abrió.
2. **«moviéndose» invita a preguntar hacia dónde**, y la actividad no tiene
   dirección ninguna. No dice comprar ni vender.

📌 Es exactamente la lección del 2026-09-04 —**una etiqueta equivocada es un
error de medición**— aplicada a una frase de chat en vez de a una tabla. El
número era correcto y el rótulo que le puse encima inducía la conclusión
contraria.

## Lo que se cambió por esa pregunta

El pie de la columna **ahora lo dice de frente y en primer lugar**, en los 13
idiomas de las dos apps:

> «NO dice hacia dónde ni cuánto: un par puede cambiar 8.000 veces y acabar
> donde empezó.»

⚠️ **Y va ANTES de la parte del volumen, no después.** El orden no es estético:
la confusión que más dinero cuesta es leer actividad como dirección, no
confundirla con volumen. Lo primero que se lee es lo que se recuerda — la misma
razón por la que en `medicion.js` el acierto va antes que «se pierden 3 centavos
por dólar», y no al revés.

📌 **Y la regla general que deja este día:** cuando Néstor pregunta «¿esto qué
me quiere decir?», la respuesta correcta casi nunca es explicárselo en el chat.
Es meter la explicación EN LA PANTALLA, porque el suscriptor que se lo pregunte
mañana no me tiene a mí al lado. Pasó igual con el calendario el 2026-09-08.

---

# La actividad, versión ampliada para suscriptores (2026-09-09)

Néstor pidió guardar también la explicación de POR QUÉ el aviso va primero, y
«si puedes agregar algo más claro, mejor». Esto sustituye a nada: se suma a «La
actividad, explicada para suscriptores» de más arriba, que sigue siendo el
texto base. Aquí van las tres piezas que lo hacen entendible de una lectura.

## 1. La comparación que lo explica sin tecnicismos

> Imagina que cuentas **cuánta gente entra y sale de una tienda** en una hora.
>
> Ese número te dice si la tienda está movida. **No te dice si la tienda gana
> dinero, ni si subieron los precios, ni si te conviene comprar allí.**
>
> La actividad de un par de divisas es exactamente eso: **el conteo de gente en
> la puerta.** Nada más, y nada menos.

📌 Funciona porque separa las dos preguntas que la gente junta sin darse cuenta:
*«¿está pasando algo?»* y *«¿qué está pasando?»*. La actividad contesta la
primera. La segunda no la contesta esta columna — ni ninguna otra sin arriesgar
una opinión.

## 2. El matiz honesto que casi nadie dice: mucha actividad no es «mejor»

Hay dos clases de actividad alta y **no significan lo mismo**:

| | qué es | qué le pasa al spread |
|---|---|---|
| **Sostenida** (Londres, Londres-Nueva York) | mucha gente negociando durante horas | se **estrecha**: es más fácil entrar y salir |
| **De golpe** (sale una noticia) | todos reaccionando en el mismo minuto | se **abre**, y el precio puede saltarse tu stop |

> Así que «este par tiene mucha actividad» **no quiere decir «este par es el
> bueno»**. Quiere decir «aquí hay gente». Si esa gente apareció toda de golpe
> porque acaba de salir un dato, el mejor momento para entrar es justo el que no
> es. **Para eso está la tarjeta del calendario, unos centímetros más arriba:
> mira si hay una noticia a esa hora antes de fiarte del número.**

⚠️ Esto es lo que hace creíble el resto del argumento, y por eso se guarda: la
tentación de vender la actividad como «entra donde hay movimiento» es enorme y
sería medio verdad. Media verdad en un producto de trading es una mentira con
buenos modales.

## 3. La frase de una línea, que es la que hay que recordar

> **La actividad no elige el par. Ayuda a elegir el MOMENTO del par que ya
> elegiste por otras razones.**

## Por qué el aviso va PRIMERO, y no al final (esto también va a la landing)

> Nos habrás visto poner la advertencia antes que la explicación. Es a
> propósito.
>
> De todas las formas de leer mal este número, **la que cuesta dinero es
> confundir actividad con dirección**: creer que «el que más se mueve» es el que
> hay que comprar. Confundirla con volumen no le hace perder plata a nadie —
> solo es inexacto.
>
> Lo primero que se lee es lo que se recuerda, así que lo primero que decimos es
> lo que más caro sale ignorar. Es la misma razón por la que en la pantalla de
> mediciones ponemos «55 % de acierto» **y justo debajo** «y aun así se pierden
> 3 centavos por cada dólar arriesgado», y no al revés: puesto al revés, el
> porcentaje se lee como la conclusión.

📌 **Este último bloque es de los que más valen para vender**, porque no habla
del mercado: habla de **cómo está construida la app**. Un suscriptor no puede
comprobar si nuestro RSI está bien calculado, pero sí puede comprobar que le
avisamos antes de impresionarle. Es del mismo tipo que las tres decisiones de la
correlación y la del swap.

---

# Las tasas ya se ven en la app (2026-09-09). La #3 de la fase de información

Néstor preguntó **«¿lo de las tasas de interés dónde quedó para poderlas
ver?»** y la respuesta honesta era: **en ninguna parte**. La sonda solo sirvió
para saber de dónde sacarlas; el dato vivía únicamente dentro del log de un
workflow. Esto lo pone en pantalla.

```
app/src/lib/tasas.js              # cuentas puras (Node + navegador)   GEMELO
app/scripts/publicar-tasas.mjs    # baja del BIS y escribe el archivo  GEMELO
app/src/components/Tasas.jsx      # la tarjeta                          GEMELO
app/scripts/prueba-tasas.mjs      # 70 comprobaciones, sin internet     GEMELO
app/src/lib/useTasas.js           # lo lee desde la app                 PRIMO
.github/workflows/tasas.yml       # una vez al día, 06:20 UTC
```

**En las DOS apps.** Son 50 gemelos ahora (eran 46).

## Dónde está, y por qué ahí

**Pestaña Barrido, justo DEBAJO de «Lo que cuesta abrir la operación».** No es
casual: son las dos mitades del peaje. Aquella enseña el spread, que se paga
UNA VEZ al entrar; ésta, de dónde sale lo que se paga (o se cobra) CADA NOCHE
que la operación siga abierta. Separarlas obligaría a buscar en dos pantallas
lo que es la misma pregunta.

⚠️ **En Intradía NO sobra por llamarse Intradía**, y está medido: el **52 % de
las operaciones reales de esa app cruzaron al menos una noche** (Fase 2,
2026-09-02). La intención era no pagar swap; lo que pasa de verdad es otra cosa.

## Las decisiones que no hay que ablandar

⚠️⚠️ **EL AVISO DE QUE ESTO NO ES EL SWAP VA PRIMERO, ANTES DE NINGÚN NÚMERO.**
El banco central pone la referencia; el bróker le suma un margen que no publica
nadie y que además es asimétrico. La pantalla nunca dice «vas a cobrar X»: dice
hacia qué lado **suele** jugar. Es el mismo criterio que con la actividad —
lo primero que se lee es lo que se recuerda, así que lo primero que se dice
tiene que ser lo que más caro sale ignorar.

⚠️ **`UMBRAL_NEUTRO = 0.25` y el número no es estético.** El margen del bróker
está típicamente entre 0,5 y 1,5 puntos anuales, así que una diferencia de dos
décimas se la come entera y el signo deja de significar nada. Por debajo de
0,25 la pantalla dice «apenas pesa» en vez de recomendar un lado.

⚠️ **Nada se pinta de verde ni de rojo.** Que la diferencia favorezca a la
compra no es «bueno»: depende de hacia dónde vaya a operar quien mira. Misma
decisión que en `Correlacion.jsx`.

⚠️ **Cada fila enseña LA FECHA DE SU DATO, no la de la consulta.** Una tasa de
referencia solo cambia el día que se reúne el banco central, así que ver una
fecha de hace semanas es NORMAL. Sin enseñarla, ese dato se leería como de hoy.

⚠️ **Si falta alguna de las ocho, el publicador NO publica y falla.** Es más
estricto que el calendario a propósito: aquí una ausencia borra filas enteras
de la pantalla (sin JPY desaparecen los tres pares con yen) y parecería que la
app se olvidó de ellos. El archivo anterior sigue siendo válido — estas tasas
cambian una vez cada varias semanas.

⚠️ **Una tasa que falta devuelve `null`, nunca 0.** Un 0 diría «las dos pagan
lo mismo», que es una afirmación. Misma decisión que `pearson` en
`correlacion.js`.

## 📌 Los dos errores que las pruebas cazaron

**1. El CSV NO se puede partir por comas.** Dos de las quince columnas
(`COMPILATION` y `TITLE`) llevan comas DENTRO, entre comillas — una fila real
dice `"From 1 Jun 1994 onwards: Central bank target, overnight rate; …"`.
Partir a pelo corre las columnas de sitio y `OBS_VALUE` sale texto: **no falla,
devuelve basura**. Comprobado que la prueba MUERDE: al sustituir el partidor
por `split(',')` fallan **11 comprobaciones**, y se miró el archivo con el daño
puesto antes de darlo por bueno.

**2. Una comprobación mía no comprobaba el código, sino los datos de mentira.**
Escribí «entre los cinco primeros de la lista hay alguno negativo» para probar
que se ordena por valor ABSOLUTO — y falló, porque con esas ocho tasas los
cinco mayores resultaron ser todos positivos. Reescrita con un caso hecho a
propósito (−9 contra +1) que sí exige lo que dice exigir. Es «la prueba tiene
que medir lo que dice medir», otra vez.

## Cómo se verificó

Las 70 comprobaciones sin internet, lint, build y **todas** las pruebas de los
dos repos. Y en **Chromium**, componente aislado, 390 px, cuatro cargas:

| caso | resultado |
|---|---|
| español | 14 pares ordenados por diferencia absoluta + las 8 tasas con su fecha |
| **árabe** | todo traducido, y los 52 elementos `ltr` comprobados con el CSS calculado |
| archivo con `tasas: {}` | **no pinta absolutamente nada** |
| archivo que no existe (404) | ídem |

`scrollWidth == clientWidth` en los cuatro. Cero errores de la app (el único
error de consola es el 404 que el propio banco de pruebas provoca a propósito).

⚠️ **Los números del navegador eran de mentira menos tres.** De la sonda real
solo se leen enteros `US 3,625`, `CH 0` y, vía BCE, el euro en `2,4`; los otros
cinco se inventaron plausibles para probar cómo se PINTA. Los reales llegarán
con la primera corrida del workflow.

## Lo que queda por comprobar con datos reales

📌 **Contrastar `XM` del BIS con el BCE.** La sonda dejó el valor del BIS
cortado en el log y el BCE dijo 2,4 — **no está comprobado que coincidan**. Es
justo para lo que el BCE estaba en la sonda. Mirar el log de la primera
corrida.

## ✅ Corrió con datos REALES, y el contraste con el BCE tenía respuesta

Primera corrida el 2026-09-09 a las 07:29 UTC, en las dos apps. **320 bytes**,
las ocho divisas, y **los dos archivos publicados salieron idénticos**
(comprobado bajándolos los dos y comparándolos, no supuesto).

| divisa | tasa | fecha del dato |
|---|---:|---|
| AUD | 4,350 % | 2026-08-27 |
| GBP | 3,750 % | 2026-08-28 |
| USD | 3,625 % | 2026-09-01 |
| NZD | 2,500 % | 2026-08-28 |
| CAD | 2,250 % | 2026-08-31 |
| EUR | 2,250 % | 2026-09-01 |
| JPY | 1,000 % | 2026-09-01 |
| CHF | 0,000 % | 2026-09-01 |

Las tres diferencias más grandes: **USD/CHF +3,63 · GBP/JPY +2,75 ·
USD/JPY +2,63**, todas a favor de comprar. Y el dato más viejo tenía 13 días,
que es exactamente lo normal aquí.

### 📌 El BIS dice 2,25 para el euro y el BCE dijo 2,4. NO se contradicen

Quedaba anotado como pendiente y la respuesta estaba **en el propio CSV del
BIS**, en su columna `COMPILATION`, que la sonda había traído sin que nadie la
leyera:

> «From 18 Sep 2024 onwards: official central bank steering rate is the
> **deposit facility rate**, fixed rate; from 15 Oct 2008 to 17 Sep 2024:
> …**main refinancing operations**, fixed rate»

O sea que **son dos tasas distintas del mismo banco**: la sonda pidió al BCE la
de operaciones principales de financiación (2,4) y el BIS publica, desde
septiembre de 2024, la de facilidad de depósito (2,25). Los 0,15 de diferencia
no son un fallo: es que miden cosas distintas.

⚠️ **Y la que usa el BIS es la que sirve aquí**, según el texto del propio BIS:
desde 2024 la facilidad de depósito **es** la tasa de referencia efectiva del
BCE, que es la que sigue el dinero a un día — que es de lo que sale el swap.
No hay nada que corregir.

📌 **La lección práctica:** el dato para resolver la duda llevaba desde el
primer día dentro de la respuesta de la sonda, en una columna que el lector
descarta a propósito. **Antes de dar una diferencia por sospechosa, releer la
respuesta cruda entera** — la sonda no está solo para elegir la dirección.

---

# El COT ya se ve en la app (2026-09-14). La #4 de la fase de información

```
app/scripts/sonda-cot.mjs      la sonda (4 corridas; el detalle en app/CLAUDE.md)
app/src/lib/cot.js             las cuentas puras (Node + navegador)
app/scripts/publicar-cot.mjs   baja de la CFTC y escribe estado/cot.json
app/src/lib/useCot.js          lo lee desde la app
app/src/components/Cot.jsx     la tarjeta, en la pestaña Barrido
app/scripts/prueba-cot.mjs     98 comprobaciones, sin internet
.github/workflows/cot.yml      una vez al día, 07:20 UTC
```

**Fuente: `TFF_All` (`udgc-27he`) de la CFTC**, elegido CON LA SONDA. Sin llave,
sin secretos y **sin gastar un crédito de Twelve Data**.

⚠️ **SOLO EN SWING.** El COT es semanal y llega con entre 3 y 10 días de
retraso. Para operaciones de horas a días todavía dice algo; para una que abre
y cierra el mismo día, no. Si se quiere en Intradía, que sea con un motivo
escrito y no por simetría.

## ⚠️ La trampa que más cerca estuvo de colarse

**`TFF_All` son DOS informes en la misma tabla** (`FutOnly` y `Combined`), y
pedir sin fijar `futonly_or_combined` devuelve uno de los dos **según le
apetezca al servidor**. No falla: devuelve un número plausible del informe que
no era. En EURO FX el mismo día, 942.464 contra 1.056.521 de interés abierto y
94.808 contra 81.335 de fondos largos — **un 14 %**.

Es la misma familia de fallo que el ATR de cierre a cierre del 2026-08-09: un
dato correcto **de una cosa distinta de la que uno cree estar midiendo**.

📌 Comprobado en producción, no solo en las pruebas: los ocho números
publicados cuadran con las filas `FutOnly` y no con las `Combined`.

## ⚠️ Tres de los ocho nombres de contrato estaban MUERTOS

`NEW ZEALAND DOLLAR` → **`NZ DOLLAR`** · `U.S. DOLLAR INDEX` → **`USD INDEX`** ·
`BRITISH POUND STERLING` → **`BRITISH POUND`**.

**Un contrato muerto no da error**: sigue en la tabla y devuelve su último dato,
de hace años, sin decir que es viejo. Por eso la pregunta que decide no es «¿está
en la lista de contratos?» sino **«¿tiene fila en el ÚLTIMO informe?»**.

📌 **Y el motivo del error es el de siempre con otra cara:** los leí de una lista
que **un filtro mío había recortado**. `PARECE_DIVISA` pedía «DOLLAR INDEX» y el
contrato vivo se llama «USD INDEX», así que el filtro **escondía justo lo que se
buscaba**. `CONTRATOS_MUERTOS` los guarda y hay una comprobación que falla si
alguno vuelve a colarse.

## Las decisiones de pantalla que no hay que ablandar

⚠️ **EL AVISO VA PRIMERO, ANTES DE NINGÚN NÚMERO.** Igual que en `Tasas.jsx` y
en la actividad. Aquí lo caro es leerlo como «compra lo que compran los grandes».

⚠️ **NADA SE PINTA DE VERDE NI DE ROJO, y el signo va en la POSICIÓN.** La barra
sale del centro a la derecha si están comprados y a la izquierda si están
vendidos. La posición dice hacia qué lado sin decir «esto es bueno» — que es
justo lo que hace falta, porque media industria lee un extremo como continuación
y la otra media como vuelta.

⚠️ **ESCALA FIJA (25 %), no «el mayor de hoy».** Al revés que en la columna de
actividad, y a propósito: con escala relativa, una semana en la que nadie
estuviera posicionado seguiría enseñando una barra llena. La escala fija deja
las semanas tranquilas con barras cortas.

⚠️ **NADA DEVUELVE UN VEREDICTO.** No hay `lado`, ni `compra`, ni `venta`. El
COT es un **FILTRO**, no información: cambiaría las señales y no ha pasado por
el banco de pruebas. Hay una comprobación dedicada solo a eso, para que añadir
un veredicto obligue a venir a borrarla — o sea, a propósito y no de pasada.

⚠️ **Si falta una de las ocho no se publica nada y el workflow falla.** El fallo
que esto caza ya ocurrió: la CFTC renombra contratos.

⚠️ **A DIARIO aunque el dato sea semanal.** El reloj de GitHub se salta horas
(el vigía perdió el viernes 5 de septiembre entero); con una corrida semanal un
salto costaría una semana.

## Lo que solo se vio MIRANDO la captura

Las 98 comprobaciones y las 13 del navegador pasaban, y aun así:

📌 **«+13,302» estaba mal en español.** Usaba `toLocaleString('en-US')` al lado
de un «−16.6 %»: en español esa coma es el decimal, así que el número grande se
leía como pequeño. Ahora va entero pelado, **la misma decisión que en la columna
de actividad y por las mismas dos razones** (la otra: en árabe saldrían cifras
árabo-índicas junto a porcentajes en latinas).

📌 **La marca del cero no se veía.** Era de 1 px dentro del riel y en un tono
casi idéntico: no había forma de saber desde dónde salía la barra, y una barra
sin referencia no dice nada. Ahora **sobresale** del riel y se lee como un eje.
Es la misma lección que la barrita de actividad.

📌 **Y en árabe se mezclaban dos sistemas de dígitos en la MISMA frase:**
`٨ سبتمبر ٢٠٢٦ (قبل 6 يوماً)`. La regla que sale de aquí, y que ya estaba
implícita en el resto de la app: **dentro de una frase traducida los números
siguen al idioma; en las columnas de datos van en cifras latinas, `mono` y
`ltr` fijo, como los precios.**

## Cómo se verificó

19 pruebas sin internet (gemelos incluido: los 50 siguen idénticos), lint, build,
y **Chromium a 390 px** con el `cot.json` real de producción en cuatro cargas
separadas: español, árabe, archivo vacío y 404. Cero errores de consola, cero
desplazamiento lateral, y `dir` comprobado con el CSS calculado en los 24
elementos de datos **y en las 8 barras** — una barra que heredara `rtl` diría lo
contrario de lo que pasa.

**Comprobado que las pruebas muerden**, con el daño verificado en su sitio antes
de darlas por buenas: cambiar el informe a `Combined` tumba 2 · devolver el NZD a
su nombre muerto tumba 9 · quitar la línea que distingue el vacío del cero tumba 5.

📌 **Y dos fallos del banco de pruebas antes que de la app:** guardaba el idioma
como JSON (`"es"` en vez de `es`), así que todo salía en inglés; y pedía un CSS
por una ruta que no existía. **Antes de creerse que la app está rota, comprobar
que el banco de pruebas mide lo que dice medir.**

---

# El COT NO sirve para filtrar las señales (2026-09-14). Séptima familia que falla

Néstor lo pidió expresamente, y con la condición correcta: **«hazlo como una
medición interna como prueba […] sin que por ahora me haga cambios en la app y
si no sirve lo dejamos tal cual como está ahora como información»**.

```
app/scripts/lib/preregistro-cot.mjs    el listón, escrito ANTES
app/scripts/lib/cot-historia.mjs       historial con disciplina de fecha
app/scripts/medir-cot.mjs              la medición
app/scripts/prueba-cot-historia.mjs    38 comprobaciones, sin internet
.github/workflows/medir-cot.yml        solo a mano, 14 créditos
```

**Cero archivos de `src/` tocados.** Nada se encendió.

## El resultado, con la vara neutra 1:1 y costes

2.240 señales con COT publicado (62 descartadas por no haberlo todavía),
mitades partidas en 2024-06-04.

| filtro | ops | acierto | por 1R | 1ª mitad | 2ª mitad |
|---|---:|---:|---:|---:|---:|
| **SIN FILTRO (la app tal cual)** | 2.228 | 49 % | **−0,044** | −0,046 | −0,041 |
| seguir a los fondos, \|sesgo\| ≥ 0 | 1.154 | 49 % | −0,032 | **+0,002** | −0,065 |
| seguir, ≥ 2 | 1.015 | 49 % | −0,043 | −0,014 | −0,069 |
| seguir, ≥ 5 | 870 | 48 % | −0,064 | −0,041 | −0,083 |
| seguir, ≥ 10 | 653 | 49 % | −0,044 | −0,038 | −0,048 |
| seguir, ≥ 15 | 476 | 48 % | −0,059 | +0,010 | −0,096 |
| ir EN CONTRA, ≥ 0 | 1.074 | 48 % | −0,057 | −0,097 | −0,015 |
| en contra, ≥ 2 | 972 | 48 % | −0,056 | −0,093 | −0,021 |
| en contra, ≥ 5 | 823 | 47 % | −0,072 | −0,112 | −0,033 |
| en contra, ≥ 10 | 593 | 47 % | −0,079 | −0,133 | −0,035 |
| en contra, ≥ 15 | 409 | 46 % | −0,096 | −0,224 | −0,014 |

**Las once filas pierden.** Ninguna llega a cero. La mejor pierde menos
(−0,032 contra −0,044), y eso es todo lo que hay.

## Por qué suspende: los dos criterios que fallan

❌ **No mejora en las dos mitades.** La mejor da +0,002 en la primera y
**−0,065 en la segunda**, cuando sin filtro la segunda daba −0,041. O sea que
en la segunda mitad el filtro es PEOR que no tener filtro.

❌ **La dirección cambia de una mitad a otra.** En la primera gana «seguir a
los fondos»; en la segunda gana «ir en contra». **Es la firma exacta de una
moneda al aire**, y es el criterio que se escribió a propósito para este caso,
porque probar las dos lecturas y quedarse con la ganadora sería elegir a
posteriori.

Mírese en la tabla: «en contra ≥15» va **−0,224 en la primera mitad y −0,014 en
la segunda**. Un salto de dos décimas entre mitades no es una regla.

## ⚠️⚠️ EL NÚMERO QUE PARECÍA UN HALLAZGO, Y POR QUÉ NO CUENTA

Con **la geometría real de la app** (que va como comprobación, no como decisión)
dos filas salen POSITIVAS:

| filtro (geometría real) | ops | acierto | por 1R | 1ª mitad | 2ª mitad |
|---|---:|---:|---:|---:|---:|
| sin filtro | 2.218 | 56 % | −0,037 | −0,045 | −0,029 |
| **seguir, ≥ 10** | 648 | 60 % | **+0,019** | **+0,034** | **+0,008** |
| **seguir, ≥ 15** | 473 | 60 % | **+0,029** | +0,112 | −0,016 |

«Seguir ≥ 10» es positivo en el total **y en las dos mitades**. Parece el
hallazgo del año.

**No lo es, y esto es lo importante de toda la medición:** ese MISMO filtro, con
las MISMAS operaciones y los MISMOS días, mide **−0,044 con la vara neutra, y
negativo en las dos mitades** (−0,038 y −0,048).

El mismo filtro es positivo en las dos mitades con una vara y negativo en las
dos con la otra. Eso no puede venir de que el COT sepa hacia dónde va el precio
— si lo supiera, acertaría con cualquier vara. **Viene de la geometría**: con
objetivos variables, un filtro puede seleccionar operaciones con buena
proporción objetivo/riesgo sin acertar ni una dirección de más.

📌 **Para eso existe la vara neutra**, y por eso el listón decía desde antes que
se decide con ella. Si se hubiera decidido con la geometría real se habría
encendido un filtro que no sabe nada.

## 📌 Un regalo de la medición: la fecha del cambio de nombre

Al listar el historial salió esto:

```
AUD, CAD, CHF, EUR, JPY  → 401 informes, desde 2019-01-08
GBP, NZD, USD            → 240 informes, desde 2022-02-08
```

**Son exactamente las tres divisas que tenían el nombre muerto** (`BRITISH POUND
STERLING`, `NEW ZEALAND DOLLAR`, `U.S. DOLLAR INDEX`). Lo que dice el dato es
que la CFTC las renombró **alrededor del 8 de febrero de 2022** y antes de esa
fecha solo existen bajo el nombre viejo.

⚠️ Es una **inferencia de los datos**, no un anuncio de la CFTC que se haya
leído. Pero encaja perfecta y explica por qué esas tres empiezan 3 años después.

Consecuencia práctica: para pares con GBP o NZD antes de 2022-02-08 no hay COT,
y esas señales quedaron fuera de la medición (las 62 descartadas).

## Lo que confirma el retraso, ya no como teoría

**Mediana 8 días, máximo 11.** Ése es el dato con el que se habría filtrado cada
señal. El informe del martes no se puede usar hasta el lunes siguiente, y la
disciplina está en `DIAS_HASTA_PUBLICAR = 4` con cinco comprobaciones dedicadas.

⚠️ **Sin esa disciplina el backtest habría mirado tres días de futuro TODAS las
semanas durante cinco años**, y no habría fallado: habría devuelto un resultado
creíble y demasiado bueno.

## 📌 Un error mío, encontrado leyendo la primera corrida

La columna «señales al mes» salía inflada un 45 %: dividía días de MERCADO entre
30,44, que son los días de un mes de CALENDARIO. La app aparecía a 50,0 señales
al mes cuando en este archivo está medida en 36,1 — y esa discrepancia es lo que
lo destapó.

No cambió el veredicto (el criterio era «al menos 10 al mes» y se cumplía con
las dos cuentas), pero se arregló y se volvió a correr. Es **hermano de los
otros dos errores de estos días**: la etiqueta «(hoy)» que envejeció sola y el
«+13,302» con coma inglesa. **En los tres el número estaba bien calculado y
describía algo distinto de lo que decía describir.**

## La limitación que va dicha en el propio informe

Aquí el filtro **solo QUITA** señales. En la app de verdad el hueco lo rellenaría
la siguiente de la lista (se queda con los 5 mejores por lado), y está medido
desde el 2026-08-25 que un filtro así **no quita señales: las cambia por otras**.

Se midió la versión que solo quita por dos razones: es la única que no obliga a
tocar `marketCalc.js` —lo que Néstor pidió que no se hiciera— y contesta primero
la pregunta de fondo, que es si el COT sabe algo sobre cuáles de estas señales
son malas. **Como la respuesta es que no, la versión con relleno sobra**: no se
puede rellenar con información que no existe.

## El veredicto y lo que cambia

**NO PASA el listón.** El COT se queda **exactamente como está**: información en
pantalla, con su fecha y sus advertencias. Nada se encendió y nada se apagó.

⚠️ **Séptima familia de filtros que se mide y falla** (RSI, ADX, confluencia de
marcos, barrido de liquidez, y ahora el COT). El patrón lleva meses siendo el
mismo y conviene tenerlo escrito: **en esta app, los filtros no funcionan.** Lo
único que ha medido positivo son reglas de ENTRADA distintas —la reversión y
«comprar la caída»—, no filtros sobre la entrada que ya existe.

---

# El retraso de GitHub, cerrado por el lado que sí se podía cerrar (2026-09-14)

Néstor: **«creo que esto ya lo hemos hablado y si no recuerdo mal te pedí que lo
resolviéramos… creo que esos retrasos nos perjudican las app»**.

Lo comprobé antes de contestar, y tenía razón a medias — pero la mitad que
faltaba es la importante.

## Son DOS problemas distintos que se llaman igual

| | qué es | ¿resuelto? |
|---|---|---|
| **A. El reloj se salta corridas** | el cron no dispara; el vigía de Swing perdió el viernes 5 de septiembre ENTERO | ✅ **sí**, el 2026-09-07 (tres crones + `yaCorrioHoy`) |
| **B. La API tarda en enseñar el resultado** | el trabajo termina en 65 s y el log sigue dando 404 | ❌ **no se había tocado** |

**A sí perjudicaba a la app** —un día de historial que no vuelve— y está
arreglado. **B nunca la ha perjudicado**: la app no lee logs de Actions, lee
`barrido.json` de la rama `datos`. Lo único que B estropeaba era que yo pudiera
mandarle el reporte al chat a su hora.

📌 Decírselo así importa: si le hubiera dado la razón entera, se habría quedado
creyendo que su app lleva meses sirviendo datos tarde, y no es verdad.

## El arreglo de B: el reporte se PUBLICA, no se lee del log

El mismo patrón que todo lo demás del proyecto. `reporte-diario.mjs` sigue
imprimiendo entre marcadores **y además** escribe `estado/reporte.json` en la
rama `datos` cuando se le pasa `VIGIA_DATOS`. Se lee por
`raw.githubusercontent.com`, que **no pasa por la API de Actions**.

En las DOS apps (`reporte-diario.mjs` es PRIMO: cada una arma su texto).

⚠️ **`generadoEl` va DENTRO del archivo, y es la pieza que evita el desastre.**
Un archivo que se sobrescribe cada día se lee igual de bien estando viejo, así
que sin esa marca leer el de ayer y presentarlo como el de hoy sería
indistinguible de que todo fue bien — **y eso ya pasó una vez**. Quien lo lea
comprueba que `generadoEl` empieza por la fecha de hoy en UTC.

⚠️ **El log NO se quita.** Si un día falla el guardado en la rama `datos`, el
reporte sigue existiendo en algún sitio. Dos caminos a propósito.

⚠️ **Y el `git diff --cached --quiet` aquí FALLA en vez de saltarse el commit**,
al revés que en `cot.yml`. Allí lo normal es que el dato no cambie (es semanal);
aquí `generadoEl` cambia siempre, así que «no cambió nada» solo puede significar
que el guion no escribió.

## De paso, dos cosas que llevaban tiempo mal

- **Los workflows del reporte no tenían `timeout-minutes`** — el agujero que ya
  estaba anotado el 2026-09-03 para los de Swing y nunca se cerró. Ahora 10.
- **El cron de Swing decía «después de que el BCE publica el cierre del día»**,
  falso desde el 2026-08-09. Y la cabecera del guion decía que el entorno tiene
  bloqueado `api.frankfurter.dev`, que tampoco es la fuente. Es otra vez
  **«al cambiar algo, mirar también quién lo NOMBRA»**.

## ✅ Comprobado con las dos apps, y con el número al lado

Se lanzaron los dos workflows desde la rama y se leyó el archivo por
`raw.githubusercontent.com`:

| | `generadoEl` | leído sin problema a las |
|---|---|---|
| Intradía | 16:19:01 UTC | 16:21 |
| Swing | 16:20:43 UTC | **16:22:29 — 1 min 46 s después** |

Contra los **40 minutos** que tardó el log esa misma mañana.

---

# Sentimiento minorista: la sonda, primero (2026-09-14)

La **#5 y última de la fase de información**. Mismo camino que el calendario,
las tasas y el COT: **sonda primero, lector después.**

```
app/scripts/lib/robots.mjs          ¿nos deja el robots.txt? (puro)
app/scripts/sonda-sentimiento.mjs   pide, cuenta y enseña. No interpreta
app/scripts/prueba-sentimiento.mjs  27 comprobaciones, sin internet
.github/workflows/sonda-sentimiento.yml   solo a mano, sin secretos
```

## ⚠️ Esta sonda tiene una segunda mitad que las otras NO tenían: el permiso

El calendario, las tasas y el COT venían de organismos públicos (BIS, CFTC) o
de un feed hecho para que lo lea cualquiera. **Aquí no.** El sentimiento
minorista es de EMPRESAS: es su dato, de sus clientes, y lo publican como
reclamo comercial, no como bien público.

Por eso cada candidata se sondea **dos veces**: si responde y con qué forma, y
si su `robots.txt` deja pedirlo.

⚠️ **`robots.txt` NO es lo mismo que las condiciones de uso.** Uno permisivo no
autoriza nada; uno que lo prohíbe sí es un «no» explícito. Sirve para
**DESCARTAR, nunca para aprobar**. Lo que aprueba es leerse las condiciones, y
eso lo hace una persona.

## Lo escrito ANTES de ver ningún número, a propósito

1. **Es el libro de UN bróker, no del mercado.** Mismo problema que el tick
   volume («Lo que NO se puede tener en Forex»), con un agravante que aquél no
   tiene: **la clientela de cada casa es distinta**, así que dos brókers pueden
   discrepar aunque los dos midieran bien.
2. **«Los minoristas pierden, hagamos lo contrario» NO está medido aquí.** Es
   la frase más repetida del negocio y suena convincente — que es justo la
   señal de alarma, con cinco ocasiones ya documentadas en este archivo en las
   que un mecanismo convincente resultó falso al medirlo.
3. **Entra como INFORMACIÓN o no entra.** Como filtro, al banco de pruebas con
   su listón escrito antes, igual que el COT.
4. **Sin FECHA no sirve.** Un porcentaje sin decir de cuándo es se lee siempre
   como de ahora mismo.

## Por qué el lector de robots.txt vive aparte y tiene pruebas

Bajar el archivo es lo fácil; **interpretarlo mal no se ve**: devuelve un
veredicto perfectamente creíble, y ese veredicto decide si se le pide el dato a
alguien que había dicho que no.

Los cinco casos que un analizador ingenuo falla, todos con prueba propia:

- **`Disallow:` VACÍO significa «no prohíbo nada».** Como cadena vacía es el
  prefijo de TODO, así que un analizador ingenuo prohíbe el sitio entero — lo
  contrario de lo que dice.
- **Gana el prefijo MÁS LARGO, no el primero que coincida**, o un
  `Allow: /api/publico/` dentro de un `Disallow: /api/` se leería al revés.
- **Solo cuentan las reglas de `User-agent: *`**, y **varios `User-agent`
  seguidos comparten bloque** — apagar el bloque al ver un agente ajeno se
  saltaría el `Disallow` entero.
- **La ruta incluye lo de después del `?`**: una candidata lleva el dato en
  `index.php?path=sentiment_index`, o sea justo ahí.
- **Ante cualquier duda dice «no se sabe», nunca «permitido».** Misma asimetría
  que `yaCorrioHoy` y `esSombra`, y por la misma razón.

**Comprobado que las pruebas MUERDEN**, con el daño verificado en su sitio
antes de darlas por buenas: cambiar «prefijo más largo» por «el primero»
tumba 1, y quitar el guardia del `Disallow` vacío tumba otra.

## Lo siguiente

Lanzar la sonda (**Actions → «Sonda del sentimiento minorista» → Run
workflow**), leer el log, y **con la forma real delante** decidir si hay
candidata y escribir el lector. Nunca al revés.

⚠️ Varias direcciones de la sonda son **conjeturas** sobre cómo se llaman esos
endpoints. Una que dé 404 solo dice que esa dirección no es, no que la fuente
no sirva.

## ✅ La sonda corrió. Primera ronda: cinco de seis caen

| fuente | robots.txt | qué pasó |
|---|---|---|
| Myfxbook (API) | no se sabe (403) | **200 con `{"error":true,"message":"Required fields missing."}`** → pide sesión |
| Myfxbook (página) | no se sabe (403) | **403** a un User-Agent honesto |
| Dukascopy | no se sabe (404) | **403**, cuerpo vacío |
| DailyFX / IG | Allow: / | 200, pero sirve el **explicativo de IG UK**: cero pares |
| OANDA | no lo prohíbe | 200 de marketing: cero «sentiment», cero «short» |
| **FX Blue** | **Allow: /** | **200 sin credencial** ← la única que pasó |

📌 **Myfxbook contestó 200 con un error dentro.** Es exactamente la trampa que
la sonda venía a cazar y que ya había mordido con `TFF_All`: un 200 no quiere
decir que haya datos.

📌 **Y que Myfxbook y Dukascopy den 403 a un User-Agent honesto TAMBIÉN es una
respuesta**: no están publicando un dato, están sirviendo una página a
personas. Disfrazarse de navegador habría entrado, y es justo lo que no se
hace aquí.

## ⚠️⚠️ Segunda ronda: FX Blue tampoco sirve, y de paso me desmiente a mí

Escribí en el commit de la primera ronda que en FX Blue «los números
aparentemente están dentro del HTML», por el recuento `net-short ×13`,
44 porcentajes y `EUR/USD ×14`. **Era falso, y lo desmintió la propia mejora
que le hice a la sonda esa misma tarde.**

Al enseñar el HTML **alrededor** de la palabra en vez de contarla:

```
"net-short" en su sitio: …<meta name="description" content="Trader sentiment
showing the number of real-money accounts on FX Blue which are currently
net-long or net-short. …"
```

Está en **el texto de propaganda de la página**, no en un dato. Y el resto
encaja: es una aplicación Next.js (`/_next/static/chunks/…`), «Updated» no
aparece, el único `UTC` está dentro de la configuración de la interfaz junto a
`"now":"$undefined"` —o sea, **los valores no vienen del servidor**—, y
**`rutas que parecen de datos dentro del HTML: 0`**. Las dos conjeturas de
archivo (`.csv`, `.json`) dieron 404, y `/terms` también.

**Los números los pide el navegador después de cargar.** No hay archivo.

📌 **Es la sexta vez en este archivo que presento un mecanismo convincente
antes de comprobarlo**, y esta vez con un agravante y un atenuante. El
agravante: se lo llegué a decir a Néstor por el chat. El atenuante: la
comprobación que lo destapó la había escrito yo mismo **para esto**, con el
motivo dentro («contar cuántas veces aparece "net-short" no distingue "el
número está aquí" de "aquí solo se nombra"»). La lección no es nueva —
**contar apariciones no es leer** — pero esta vez la herramienta ya estaba
puesta y funcionó.

## El veredicto de la #5

**Ninguna de las seis pasa el listón**, que estaba escrito antes: responder sin
credencial · permitido · con fecha · con varios pares.

Lo que quedaría sería una de estas tres, y ninguna es buena:

| salida | por qué NO |
|---|---|
| llamar a la API interna de la app de FX Blue | no es un feed publicado; es raspar con otro nombre, y se rompe **devolviendo números mal leídos**, no con un error |
| abrir cuenta en Myfxbook y guardar la sesión | un secreto más que mantener, y su página ya nos cerró la puerta |
| disfrazar la sonda de navegador | pasar por encima de un «no» explícito |

**Recomendación: la #5 NO entra.** Y conviene ver que no es una derrota
técnica: es el listón haciendo su trabajo. De las cinco de la fase de
información, **cuatro entraron** (calendario, correlación, tasas, COT) y esta
se queda fuera porque nadie publica el dato de forma que se pueda usar sin
pedir permiso o sin raspar.

⚠️ Y aunque se consiguiera, seguía en pie lo escrito antes de mirar: es el
libro de UN bróker —de una clientela particular, además— y «los minoristas
pierden, hagamos lo contrario» no está medido aquí. O sea que el premio por
saltarse el listón sería pequeño.

📌 La sonda y su prueba **se quedan en el repositorio**. Si algún día alguna de
las cinco publica un feed de verdad, se lanza otra vez y se ve en un minuto.

---

# ¿Y el sentimiento del bróker de Néstor? (2026-09-14)

Néstor: **«¿y con los sentimientos del bróker con el que yo opero no se puede?
¿mi bróker tiene eso? ¿lo podemos sacar de ahí?»**. La pregunta tiene dos
mitades y se contestan por caminos distintos.

## Mitad 1: por MT5 NO se puede, y está comprobado en el código

El puente le pide a MT5 exactamente dos cosas: `symbol_info_tick` (bid/ask) y
`copy_rates_from_pos` (velas). Y no es que no se le haya pedido más: **la API
de MT5 no expone las posiciones de los DEMÁS clientes.** De posiciones solo da
las de la cuenta abierta en ese terminal — una persona. **Una persona no es
sentimiento.**

📌 Para que MT5 diera «el 70 % está comprado», el bróker tendría que agregar a
todos sus clientes y publicarlo, y eso no pasa por el programa: pasa por su web
o su app. O sea que **el puente es nuestro canal autorizado al bróker y ese
dato no viaja dentro**. No hay nada que «sacar de ahí».

## Mitad 2: por su web tampoco. La puerta está cerrada a los programas

**Su sitio responde 403 con «Just a moment…»** — la pantalla de desafío de
Cloudflare. No solo la portada: **sus cinco sitemaps también dieron 403**, uno
detrás de otro.

O sea que da igual si publican sentimiento o no: **no se puede leer nada de ese
sitio con un programa** sin fingir ser un navegador, que es exactamente la línea
que este proyecto decidió no cruzar (ver la primera ronda: el User-Agent es
honesto a propósito).

⚠️ Matiz honesto: un 403 de Cloudflare **no es lo mismo que una prohibición
legal** — su `robots.txt` no prohíbe nada. Es protección antirrobots. Pero el
resultado práctico es el mismo y la conclusión no cambia.

## ⚠️⚠️ Y la sonda cazó un fallo MÍO, que es lo más importante de esta ronda

Esta ronda se escribió con una mejora: **no adivinar direcciones**. En vez de
inventarme URLs (las tres de FX Blue dieron 404 y no enseñaron nada), la sonda
lee los `Sitemap:` que el propio `robots.txt` anuncia y busca ahí.

Pero al no encontrar nada, imprimió esto:

```
  páginas listadas: 0
  ⚠️ NINGUNA página con esas palabras en su dirección.
     …pero sí que no la publican abiertamente.
```

**Habiendo leído CERO páginas.** El informe afirmaba «no la publican» cuando lo
que había pasado es que **no se pudo mirar**. Las dos cosas se escriben igual y
significan lo contrario:

| | qué es |
|---|---|
| «miré 40.000 páginas y ninguna coincide» | un hallazgo |
| «no pude abrir ni una» | **nada** |

Es la misma familia que ya está en este archivo: **una etiqueta equivocada es
un error de medición**, y **una comprobación que se adapta a lo que encuentra
no comprueba nada**.

**El arreglo no es «tener más cuidado»:** el veredicto se calculaba dentro del
guion y ahora vive en `app/scripts/lib/sitemaps.mjs` (`veredictoBusqueda`),
puro y con **14 comprobaciones sin internet** dedicadas a esto. La regla que no
hay que ablandar: **sin páginas leídas NO hay veredicto**; ante la duda, «no se
pudo mirar», nunca «no existe». Misma asimetría que `yaCorrioHoy` y
`decidirConRobots`.

**Comprobado que muerden**, con el daño verificado en su sitio: al quitar la
condición que separa los dos casos, **fallan 5**.

📌 Y lo que conviene ver: **la sonda que iba a contestar una pregunta acabó
contestando dos**, y la segunda era sobre mí. La mejora de la ronda anterior
(enseñar el contexto en vez de contar) destapó mi error con FX Blue; la de ésta
destapó un error en la propia herramienta.

## El veredicto, entonces

**El bróker de Néstor no cambia nada.** La #5 sigue fuera, ahora con un motivo más: ni
siquiera el bróker con el que Néstor opera —donde tenemos acceso autorizado y
funcionando— puede dar ese dato, ni por el programa ni por la web.

---

# Las tres del documento de arquitectura (2026-09-14). En las dos apps

Néstor trajo una directiva de arquitectura («Risk-First FX Telemetry»), pidió
opinión honesta y aprobó las tres cosas que recomendé. **La mitad del documento
ya existía** —el filtro de R/B en 1:1.5, la jerga invariante en los 13 idiomas,
el importador del bróker, las reglas de sombra que nacen calladas— y eso es en
sí mismo el hallazgo: alguien de fuera llegó a las mismas decisiones a las que
este proyecto llegó midiendo. Va a la landing.

📌 Lo que se RECHAZÓ y por qué, para que no vuelva sin argumento nuevo:

- **El «kill-switch» automático** («si el backtest baja del umbral, pausa los
  avisos»). No existe esa medición en vivo: el banco de pruebas se lanza a mano
  y mide cinco años. Y con ~36 señales/mes y ventaja cercana a cero, cualquier
  ventana móvil cruzaría el umbral constantemente — un interruptor que se
  enciende y se apaga solo es peor que cualquiera de los dos estados. No es
  imposible: es un problema de preregistro, como el COT, y son semanas.
- **«Nuestro Experimento #N sugiere que hagas X».** Los experimentos llevan 12 y
  3 operaciones reales. Sería presentar una regla sin probar como consejo.

## 1. El diario ya no se queda ENCERRADO al retirar a alguien

⚠️ **Esto no lo propuso el documento: salió al comprobarlo.** `retirar` hacía
`deleteDoc(users/{uid})`. **Firestore no borra las subcolecciones** al borrar un
documento, así que `users/{uid}/trades/*` sobrevivía — pero la regla exige que la
ficha exista y diga `'aprobado'` para leerlo. O sea que el diario **no se
borraba: se quedaba encerrado para siempre**, y readmitir a la persona tampoco
se lo devolvía. Nadie decidió eso; salió así.

Ahora `retirar` deja `estado: 'retirado'`. La persona ve **exactamente lo
mismo** (la app ya mandaba cualquier estado que no fuera aprobado ni pendiente a
la pantalla de entrada con su aviso), su diario sigue ahí, y readmitirla se lo
devuelve entero.

✅ **Las reglas de Firestore NO hubo que tocarlas** —el admin ya podía escribir
cualquier `estado`—, así que Néstor no tiene que entrar a la consola de Firebase.

## 2. El estado vacío del Diario

Antes: **una línea gris al FINAL de la pantalla**, debajo de todo. Quien abría
el Diario por primera vez veía un muro de campos sin saber para qué sirve, y el
aviso llegaba donde ya no orienta.

Ahora una tarjeta **arriba del formulario** con las dos puertas que ya existían
y están probadas: importar el informe del bróker, o ir a las señales (donde
«Anotar en el Diario» precarga par, dirección y nota). **No se inventó un camino
nuevo.**

## 3. Tus propios números por grupos

```
app/src/lib/diagnostico.js        las cuentas puras         GEMELO
app/src/components/Diagnostico.jsx  la tarjeta plegable     GEMELO
app/scripts/prueba-diario.mjs     58 comprobaciones         GEMELO
```

Tres cortes que el Diario ya distingue: **cruce o par con dólar**, **compra o
venta**, y **por par**. Cada uno con sus operaciones, su acierto y su neto.

### ⚠️⚠️ CADA PORCENTAJE VA CON SU MARGEN PEGADO, Y ES LA PIEZA CENTRAL

`margen(n) = 98/√n` — la mitad del intervalo de confianza del 95 % en el peor
caso (p = 0,5), en puntos porcentuales:

| n | margen |
|---:|---:|
| 10 | **±31** (un 40 % y un 70 % son el mismo número) |
| 25 | ±20 |
| 100 | ±10 |
| 400 | ±5 |

Sin eso, «38 % en cruces» sobre veinte operaciones se lee como un diagnóstico
sobre uno mismo. El precedente es de este proyecto: **el 89 % de Néstor sobre 9
operaciones**, donde está medido que con una moneda al 55 % sacar 8 o 9 de 9
pasa una de cada 26 veces. En la pantalla real se ve «USD/JPY 33 % ±33»: el
margen es tan grande como el número, y eso lo dice todo de un vistazo.

### Las decisiones que no hay que ablandar

⚠️ **NO DA CONSEJOS.** No hay veredicto, ni lado, ni «te sugerimos». Hay una
comprobación que falla si aparecen las palabras `sugiere`, `consejo`,
`recomend`, `experimento`… — la misma idea que en `cot.js`: añadir un veredicto
obliga a venir a borrarla a mano.

⚠️ **El acierto NO se pinta de color; el neto SÍ.** Está medido en esta app que
se puede acertar el 55 % y perder dinero, así que pintar el acierto de verde
afirmaría algo que el número no dice. El dinero sí significa algo en plata —
misma decisión que en `SetupDetalle`.

⚠️ **Por par se ordena por CANTIDAD, nunca por acierto.** Ordenar por acierto
pone arriba al par con dos operaciones ganadas y un 100 %, que es justo el que
menos dice. Y por debajo de 8 operaciones un par no sale.

⚠️ **Los grupos vacíos siguen saliendo con n = 0.** Esconderlos dejaría en
pantalla solo los que parecen significar algo, que es cómo se fabrica un
espejismo.

⚠️ **El lote es CONTEXTO, no un consejo.** Se enseña el menor, el mayor y
cuántos tamaños distintos. A propósito NO se dice «usa lote fijo»: que sea peor
**no está medido aquí**, y es de las cosas que suenan tan razonables que se dan
por ciertas.

⚠️ **Cruce y «con dólar» se definen por lo que SON**, no por descarte. Ya mordió
tres veces en este proyecto (`esSombra`, `ventasPausadas`, `esDeLaApp`): un
`par` con basura dentro caería en el grupo del dólar en silencio.

## ⚠️ Lo que solo se vio en el navegador, y llevaba ahí desde siempre

**En árabe, TODO el Diario salía con los números al revés.** No lo causó este
cambio: los 128 elementos `mono` de la pantalla —las tres estadísticas de
arriba, los códigos de par, los lotes, las fechas y los resultados— heredaban
`rtl`, y **el Diario nunca se había mirado en árabe**. Es la quinta vez que este
error aparece en este repo (el gráfico, el clima, la correlación, el calendario).

Arreglado con la regla de siempre: **se fija la dirección solo de lo que NO es
idioma**. Los números y los códigos de par en `ltr` fijo; la línea que mezcla
número con palabra traducida (`0.05 lote · 2026-09-01`) usa `<bdi>` para aislar
solo el número, que es el arreglo del calendario — ponerle `ltr` al renglón
entero partía «24.5K» en dos.

📌 **Y de paso, la dirección de cada operación se mostraba SIN traducir** en la
lista (`Compra` en los 13 idiomas) mientras el formulario justo encima sí la
traducía. Corregido; el valor guardado en Firestore sigue siendo `'Compra'`/
`'Venta'`, que es lo que manda la nota del 2026-07-30.

## Cómo se verificó

Lint, build y **todas** las pruebas sin internet en los dos repos. `gemelos`
pasa de 50 a **53** archivos idénticos.

**Comprobado que las pruebas MUERDEN**, con el daño verificado en su sitio:
devolver el `deleteDoc` tumba 3 · ordenar los pares por acierto en vez de por
cantidad tumba 2.

Y en **Chromium a 390 px**, componente aislado (el Diario está detrás de
Firebase), en español y árabe, con el estado lleno y el vacío:

| qué se comprobó | resultado |
|---|---|
| español, 61 operaciones | los tres cortes con sus márgenes; «USD/JPY 33 % ±33» |
| **árabe** | **212 hojas de datos, 0 en `rtl`** — comprobado con el CSS calculado |
| estado vacío | la tarjeta con las dos puertas, y la de diagnóstico **no se pinta** |
| desplazamiento lateral | ninguno en los tres |
| errores de consola | ninguno |

📌 La primera comprobación de dirección que escribí era **demasiado burda**:
exigía que TODO elemento `mono` fuera `ltr`, y eso contradice la regla del
propio proyecto — los contenedores que llevan texto traducido deben seguir en
`rtl`. Reescrita para mirar solo las **hojas** que contienen un número o un
código de par. Una comprobación que exige lo que no debe exigir es tan inútil
como una que no exige nada.

---

# El margen de error, explicado para suscriptores (2026-09-14)

Néstor leyó la tarjeta nueva y preguntó qué era el «±». Se lo conté por el chat
con una moneda, lo entendió a la primera, y **pidió las dos cosas: que la
comparación fuera A LA PANTALLA, y que la explicación se guardara como las
otras cinco** —el volumen, TradingView, la correlación, el swap y la
actividad— para que los suscriptores la lean en la página web **antes de
suscribirse**.

Va con aquéllas porque funciona por el mismo motivo: **es una forma de exagerar
que la app decide no usar, contada con el mecanismo delante.** Y ésta es, de
las seis, la que más directamente desactiva el truco favorito del sector.

## El texto

> **Qué es ese ± que va pegado a cada porcentaje.**
>
> Es **cuánto puede moverse ese número solo por casualidad**. No es un margen
> de error de la app: es el de la muestra. Con pocas operaciones es enorme, y
> con muchas es pequeño.
>
> **Piénsalo con una moneda.** Si la tiras 10 veces y salen 7 caras, no está
> trucada — eso pasa todo el rato. Si la tiras 400 veces y salen 280, ahí sí
> pasa algo. **Es el mismo 70 % las dos veces**, y significan cosas
> completamente distintas.
>
> Tus operaciones son igual. Por eso cada porcentaje de la app va con su ±
> al lado:
>
> | operaciones | margen | qué quiere decir |
> |---:|---:|---|
> | 10 | ±31 | un 40 % y un 70 % **son el mismo número** |
> | 25 | ±20 | sigue sin decirte casi nada |
> | 100 | ±10 | ya empieza a significar algo |
> | 400 | ±5 | ahora sí |
>
> **Y por qué te lo contamos en vez de callarnos.** Porque el número sin el ±
> al lado es el truco más viejo de este negocio: enseñar «87 % de acierto» sin
> decir que son quince operaciones. No es mentira — es que no significa nada, y
> se lee como si significara todo.
>
> Nos pasó **aquí dentro**. El dueño de la app abrió su Historial y vio **89 %
> de acierto**. Sonaba a que algo funcionaba de maravilla. Eran **9
> operaciones**: con una moneda cargada al 55 % sacar 8 o 9 aciertos de 9 pasa
> **una de cada 26 veces**. O sea que ese 89 % era perfectamente compatible con
> no tener ninguna ventaja.
>
> Esa es la razón de que el ± exista en la pantalla. No para que desconfíes de
> tus números: **para que sepas cuándo ya se pueden creer.**

## Las dos decisiones que lo sostienen, por si alguien las mueve

⚠️ **El margen es el del PEOR caso a propósito** (`98/√n`, que es p = 0,5). Un
margen que se afina a favor propio serviría para presumir, no para decidir
sobre dinero. Es la misma elección que hace el resolver al contar como PERDIDA
el día que toca stop y objetivo.

⚠️ **En pantalla va primero el ± y DESPUÉS la moneda**, no al revés. El ±
explica qué es el número; la moneda lo hace entender. Puesta delante, la moneda
se lee como una curiosidad suelta y nadie la conecta con el símbolo que tiene
al lado de cada cifra. Hay una comprobación en `prueba-diario.mjs` (bloque 9)
que falla si alguien invierte el orden, y otra que exige la clave en los 13
idiomas — una mitad traducida y la otra en español sería peor que nada.

📌 **Y la regla general que este día vuelve a confirmar**, ya escrita el
2026-09-09: cuando Néstor pregunta «¿esto qué me quiere decir?», la respuesta
correcta casi nunca es explicárselo en el chat. **Es meter la explicación EN LA
PANTALLA**, porque el suscriptor que se lo pregunte mañana no me tiene a mí al
lado. Van tres veces: el calendario, la actividad y ahora el margen.

---

# La importación del bróker leía CUALQUIER COSA (2026-09-14). El peor fallo del proyecto

Néstor subió su informe real de MT5, vio «129 operaciones nuevas · +1754.43» y
preguntó, sin sospechar nada, **«¿para qué me sirve esa información?»**. Al ir a
contestarle salió esto. Es el fallo más grave que ha tenido el proyecto, y el
motivo es el que este repo lleva meses escribiendo: **no dio error ni una vez.
Dio 129 filas con números perfectamente creíbles y todos falsos.**

📌 **Y yo le había dicho «pulsa Añadir las 129 tranquilo, lo que entra es
correcto».** Se lo dije **sin haber visto el archivo**, razonando desde el
código. Es la séptima vez documentada aquí que presento un mecanismo
convincente antes de comprobarlo, y la primera en la que mi error iba a
escribirle datos falsos en su Diario. Se salvó porque no lo pulsó.

## Los tres fallos, que son independientes

### 1. ⚠️⚠️ La celda ESCONDIDA que corría todas las columnas

MT5 mete dentro de cada fila de posiciones una celda que el navegador no
enseña, con su identificador interno:

```html
<td>buy</td>
<td class="hidden" colspan="8">FIX:0:ATG-ImEIk-052516096</td>
<td class="">0.03</td>          ← el volumen de verdad
```

La cabecera **no tiene esa columna**. Contarla corre todo lo que viene detrás:

| lo que creía leer | lo que leía |
|---|---|
| volumen | ese texto → `aNumero` da null → **lote 0 en las 129** |
| resultado en dólares | **el precio de CIERRE** |
| fecha de cierre | un precio → no se entiende → **la de hoy** |

La prueba que lo cierra, con sus propias filas: USD/JPY «+158.93» es el cierre
158.933 · GBP/USD «+1.34» es 1.34435 · USD/CAD «+1.38» es 1.38400 · USD/CHF
«+0.79» es 0.78767. **El «+1754.43» era una suma de precios de cierre.**

### 2. ⚠️⚠️ Un informe de MT5 trae CUATRO tablas, no una

Posiciones, Órdenes, Transacciones y Órdenes activas, **cada una con sus
columnas**. El lector se aprendía las de la primera y las usaba para las
cuatro. Resultado: la misma operación entraba tres veces bajo tres formas, y
hasta una orden **pendiente** (`sell limit`, estado `placed`) que nunca se
ejecutó. **36 posiciones cerradas reales → 129 filas a punto de guardarse.**

Ahora se localizan todas las cabeceras y se importa de UNA sola tabla, elegida
por su FORMA y no por su título (los títulos están traducidos y cambian entre
MT4 y MT5): **+2 si tiene columna de resultado** (así caen Órdenes y Órdenes
activas) y **+1 si tiene DOS columnas de hora** (así cae Transacciones, donde
cada fila es media operación —la entrada o la salida— y su mitad de entrada
trae resultado 0). Un CSV de una sola tabla no se entera de nada.

⚠️ Y **se avisa** de las filas que quedan fuera (`otrasTablas`, en los 13
idiomas). Saltarse tres tablas en silencio es justo el import callado que la
cabecera de `importarOperaciones.js` dice que es peor que uno que falla.

### 3. «Fecha/Hora» no coincidía con NINGÚN sinónimo

Así se llama esa columna en el MT5 en español. `'fecha/hora'` no es `'fecha'`
ni empieza por `'fecha '`, así que **no había columna de fecha en absoluto** y
`fechaDe('')` caía al valor por defecto. Con los otros dos fallos arreglados las
129 seguían saliendo todas con la fecha de hoy.

Arreglado con los sinónimos y quitando los espacios alrededor de la barra al
comparar («S / L» y «Fecha/Hora» se escriben sin criterio fijo).

## El resultado, con el archivo real

| | antes | ahora |
|---|---:|---:|
| operaciones | 129 | **32** (36 posiciones − 4 pares que Swing no sigue) |
| lote | 0 en todas | 0.01 a 0.04 |
| fechas distintas | **1** (hoy) | **20**, del 25 may al 14 sep |
| «resultado total» | **+1754.43** | **−47.14** |

📌 **Y sus números reales dicen justo lo que la app predica:** acertó el **78 %**
(25 de 32) **y perdió dinero**. Una sola operación, EUR/USD, se llevó −74.65
—de los cuales **−23.09 son swap**, que es el coste que este proyecto barre a
ciegas en cinco niveles—. Es el mejor ejemplo real que tiene el proyecto de que
el acierto sin el tamaño al lado no dice nada.

## Lo que se comprobó, y una prueba que NO mordía

Cuatro bloques nuevos en `prueba-importar.mjs`, con un informe de MT5 que
reproduce la **forma** del real (las cuatro tablas, la celda oculta, la orden
pendiente) pero **no sus datos**: son las operaciones de una persona y los dos
repositorios son públicos.

**Comprobado que muerden**, con el daño verificado en su sitio antes de darlo
por bueno: volver a contar las celdas ocultas tumba 7 · quitar «fecha/hora» de
los sinónimos tumba 3.

📌 **Pero la de elegir tabla tumbaba CERO.** En MT5 las posiciones van primero,
así que «quedarse con la primera» acierta por casualidad y la comprobación
pasaba sin comprobar nada — el agujero de siempre. Se añadió un montaje con las
órdenes DELANTE y solo la segunda tabla con resultado: ahí sí, quitar la
elección tumba 4.

📌 **Y de paso me equivoqué en la aritmética del aviso** (dije 4 filas fuera
cuando eran 5) y la prueba me lo cantó. Es lo que tiene que pasar.

## El botón de borrar YA existía, y yo dije que no

Le dije a Néstor que no había forma de borrar una operación del Diario. **Era
falso**: la ✕ está ahí desde siempre. Mi búsqueda fue `grep borrar` y el prop se
llama `onBorrar`, con B mayúscula. **Buscar sin distinguir mayúsculas cuesta lo
mismo**, y afirmar que algo no existe sin haberlo encontrado es el mismo error
que el veredicto «no la publican» de la sonda de sentimiento: *no lo encontré* y
*no existe* no son lo mismo.

Lo que sí faltaba, y se hizo: **la ✕ borraba al primer toque, sin deshacer.** Un
dedo en el sitio equivocado de un teléfono y esa operación desaparecía para
siempre. Ahora pide un segundo toque («¿Borrar?» en rojo, en los 13 idiomas).

⚠️ A propósito **no se usa `confirm()`** del navegador: en la PWA instalada sale
un cuadro del sistema en inglés, fuera de los 13 idiomas de la app.

## Cómo se verificó

Lint, build y **todas** las pruebas sin internet en los dos repos. Los 53
gemelos siguen idénticos (`importarOperaciones.js`, `DiarioTab.jsx` y
`prueba-importar.mjs` lo son, así que el cambio va emparejado y en la misma
rama).

Y en **Chromium a 390 px**, en español y en árabe: un toque en la ✕ enseña
«¿Borrar?» y **no borra**; el segundo sí. Cero errores de consola, cero
desplazamiento lateral.

📌 **La comprobación de dirección volvió a salirme demasiado burda**, por
tercera vez: marcaba en rojo la flechita de plegar «▸», que es `.mono` pero no
es un dato. Acotada a las hojas que llevan un número o un código de par — 5 de
5 en `ltr` en los dos idiomas.

---

# Historial contra Diario, explicado para suscriptores (2026-09-15)

Néstor preguntó **«¿el historial de señales es diferente al diario de
operaciones? dime por qué, porque eso también va para los suscriptores»**. Es
la séptima de esta serie y hace falta de verdad: son dos porcentajes en la
misma app que **nunca van a coincidir**, y sin explicarlo el suscriptor va a
pensar que uno de los dos está mal.

## El texto

> **Son dos cosas distintas, y las dos tienen que estar.**
>
> **El Historial de señales es el boletín de notas de la APP.** Cada día el
> vigía anota lo que la app señaló, y en los días siguientes mira los precios
> reales y decide él solo si tocó antes el objetivo o el stop. **Es idéntico
> para todos los suscriptores** porque no es de nadie: es el registro de lo que
> la app dijo. Nadie lo puede tocar, ni tú ni nosotros. Se escribe solo, hacia
> adelante, y por eso vale.
>
> **El Diario de operaciones es lo que hiciste TÚ.** Vive en tu cuenta, es
> privado, y ahí va lo que operaste de verdad con tu dinero, hayas seguido a la
> app o no.
>
> | | Historial de señales | Diario de operaciones |
> |---|---|---|
> | ¿de quién es? | **de la app** — igual para todos | **tuyo** — privado |
> | ¿qué anota? | lo que la app señaló | lo que tú hiciste |
> | ¿quién dice ganada o perdida? | la app sola, con los precios | **tu bróker** |
> | ¿en qué se mide? | **pips** | **dólares** |
> | ¿descuenta spread y swap? | **no** | **sí** (resultado neto) |
>
> **Por eso no coinciden, y está bien que no coincidan.** Uno contesta «¿acertó
> la app?» y el otro «¿gané yo dinero?». Son preguntas distintas, y la segunda
> depende de cuánto arriesgaste, cuándo entraste y qué te cobró tu bróker.

## ⚠️ Y la parte que hace que esto sirva de argumento y no de excusa

El Historial **cojea por los dos lados**, y ahora lo dice en pantalla:

- **Optimista en los costes.** Los pips salen del objetivo y el stop que puso
  la app, sin restar spread ni swap. En una cuenta real es peor. El ejemplo
  vivo lo dio el propio informe de Néstor: **una sola operación con −23 dólares
  SOLO de swap**.
- **Pesimista en el orden.** Si un mismo día se toca el stop y el objetivo,
  cuenta como PERDIDA — la vela diaria no dice cuál pasó primero, y se elige el
  peor caso a propósito.

📌 **Decir las dos es lo que lo vuelve creíble.** Decir solo la segunda sería
presumir de rigor; decir solo la primera sería una disculpa. Un suscriptor no
puede comprobar si nuestro RSI está bien calculado, pero sí puede comprobar que
le contamos por dónde cojea el número **antes** de que lo use.

## Lo que se cambió por esta pregunta

`historial.pie` en los 13 idiomas, debajo de la lista de señales de Swing.

⚠️ **Va DESPUÉS de los números, no antes** — al revés que en la actividad, las
tasas y el COT. La diferencia no es capricho: allí el aviso previene de **leer
mal el dato**, y lo caro es leerlo antes que el número. Aquí es **letra pequeña
de cómo está calculado**, y puesta delante de una tabla que todavía no se ha
visto no orienta a nadie.

⚠️ **`HistorialTab.jsx` es PRIMO, no gemelo**, así que esto es **solo Swing**.
**Intradía tiene exactamente el mismo agujero** (su resolver tampoco resta
costes) y hay que portarlo con su texto propio, porque allí además los cruces
se derivan. Queda pendiente y dicho.

## 📌 Y de paso, el error de dirección en árabe por SEXTA vez

Al mirarlo en Chromium salió que **los 39 números del Historial se pintaban al
revés en árabe**: el acierto, las operaciones, los pips netos, los códigos de
par y el resultado de cada fila. No lo causó este cambio — **esta pantalla
nunca se había mirado en árabe**, igual que el Diario la semana pasada.

Arreglado con la regla de siempre: `dir="ltr"` **solo en lo que NO es idioma**
(el número suelto, `EUR/USD COMPRA`), y **sin tocar** ni la etiqueta traducida
(«REVERSIÓN»), ni la fecha que arma `toLocaleString`, ni la frase de medición
que lleva números dentro.

📌 **Y la comprobación del navegador me volvió a salir demasiado burda**, por
cuarta vez: marcaba como error la frase traducida `medicion.pieLinea` solo por
llevar dígitos. Acotada a **datos puros** —un número suelto o un código de par—
y comprobado que MUERDE: al quitar un solo `dir="ltr"` saltan 9 elementos.

---

# Cobros y suscripciones: la investigación del 2026-09-15

Néstor pidió **automatizar los cobros, las suscripciones y la suspensión por
falta de pago**. Esto recoge lo averiguado ese día para no volver a buscarlo.
**Todavía no se ha construido nada ni se ha elegido plataforma.**

## El punto de partida, comprobado en el código

La app **ya tiene el candado puesto**: `useAuthUser.js` deja entrar solo si
`users/{uid}.estado === 'aprobado'`. Cualquier otro valor manda a la pantalla
de entrada. Automatizar **no es construir el candado, es cambiar quién gira la
llave** — hoy lo hace Néstor a mano en la pestaña Miembros.

Y la llave para escribir en Firestore desde un workflow **ya existe**:
`FIREBASE_SERVICE_ACCOUNT`, la que usa el vigía para los avisos al celular.
`scripts/lib/firestore-rest.mjs` sabe `listar` y `borrar`; **le falta un
`actualizar` (PATCH)**, que es lo único nuevo por ese lado.

## El diseño acordado: una FECHA DE VENCIMIENTO, y el robot cierra solo

Un `venceEl` por miembro y un workflow diario que cierra la puerta al que se le
pasó. Sirve **igual para los dos carriles**, que es lo que lo hace valer:

| | carril automático | carril manual (Venezuela) |
|---|---|---|
| quién pone la fecha | el robot, leyendo la plataforma | Néstor, cuando le pagan |
| quién cierra la puerta | **el robot** | **el robot igual** |

📌 Lo que arregla: hoy lo manual es manual de principio a fin y **olvidarse deja
la puerta abierta gratis**. Con la fecha, olvidarse no le abre la puerta a
nadie. Es la misma asimetría de `yaCorrioHoy` y `esSombra`: equivocarse hacia el
lado barato.

⚠️ Y encaja con la arquitectura de siempre — **nada recibe visitas, todo
consulta y publica**. El robot le PREGUNTA a la plataforma quién está al día;
no hace falta servidor, ni Render, ni Cloud Functions, ni plan de pago de
Firebase.

## Lo que Néstor decidió

- Clientes: **todo el mundo → acotado a Latinoamérica**, y dentro de ella
  **Colombia y Venezuela primero**.
- **Persona natural**, sin empresa, por ahora.
- Precio de partida: **$15/mes con 1 mes gratis** (sin confirmar).

## Lo que tiene a mano (dicho por él)

| | |
|---|---|
| Venezuela | cuentas bancarias · **Binance** · abriría **Pago Móvil** |
| Colombia | **Bancolombia** · **Davivienda** · **Daviplata** · miraría afiliarse a **Efecty** |

📌 Bancolombia abre una puerta que no se ha mirado todavía: **Wompi es de
Bancolombia** y acepta PSE, Nequi y transferencia. Para el carril colombiano
hay que compararla con Mercado Pago antes de decidir.

## ⚠️ VENEZUELA NO SE PUEDE AUTOMATIZAR. Y no es opinable

Lo dice **la propia página de ayuda de Hotmart**: los métodos de pago desde
Venezuela están restringidos por **las sanciones de la OFAC** (Estados Unidos).
No es un capricho de esa empresa: le aplica a casi toda plataforma con vínculo
estadounidense.

| | Venezuela |
|---|---|
| Stripe | no |
| Hotmart | restringido (OFAC) |
| PayPal | a medias — **no se retira a un banco venezolano** |
| Mercado Pago | presencia muy limitada |

Lo que sí funciona allá: **Pago Móvil** (bolívares, entre cuentas venezolanas),
**Binance/USDT** y **Zelle** (exige banco en EE. UU. **de los dos lados**).

⚠️ **Ninguno de los tres cobra solo cada mes.** No existe el cobro recurrente en
Pago Móvil ni en cripto. **Venezuela será manual siempre**, y quien diga lo
contrario está vendiendo algo. Por eso el `venceEl` no es un adorno: es lo que
hace que ese carril cueste un minuto al mes en vez de vigilancia constante.

⚠️ Las sanciones atan a **las plataformas estadounidenses**, no a un colombiano
que le vende información a un venezolano — por eso las cripto y el Pago Móvil
funcionan allá: no pasan por esas tuberías. **Esto NO es consejo legal**; si
crece, lo mira un contador.

## Hotmart: investigada a fondo y DESCARTADA

Parecía la ganadora por los métodos de pago locales (PSE, Efecty, Baloto, OXXO,
PIX, PagoEfectivo, Pago Fácil, Sencillito), prueba gratis de hasta 30 días,
webhooks de suscripción y ~9,9 % + $0,10, que sobre $15 son **35 centavos más**
que un 5 % + $0,50. Se cayó por tres cosas:

1. **Venezuela restringida por OFAC** — lo que Néstor puso como requisito.
2. **Cláusula de exclusividad:** mientras el producto esté publicado ahí, **no
   se puede vender en otra parte** (sí se puede tener página de venta propia, y
   **no se ceden los derechos de autor** para siempre). A Néstor no le cuadró, y
   con razón.
3. ⚠️ **Está hecha para CURSOS, no para software.** Su comisión paga reproductor
   de video y área de miembros que esta app **no usa**. Es la categoría
   equivocada.

📌 **La distinción que sale de aquí y que hay que tener clara**, porque las dos
clases de empresa se parecen por fuera:

| | **revendedor / marketplace** | **procesador de pagos** |
|---|---|---|
| quiénes | Hotmart, Gumroad, Polar, Lemon Squeezy | Mercado Pago, Wompi, ePayco, PayU |
| qué hace | **te compra el producto y lo revende** | solo mueve la plata |
| condiciones | exclusividad, aprobación, revisión | casi ninguna |
| impuestos | los lleva él | **los llevas tú** |

**Si molesta que un tercero ponga reglas, la salida es un procesador.** El
precio de esa libertad son los impuestos propios.

⚠️ Y el motivo por el que el 2026-09-15 yo empujaba hacia un revendedor era
**el IVA europeo** (vender servicios digitales a consumidores de la UE obliga a
registrarse desde el primer euro, y una persona natural en Colombia no puede).
**Al acotar a Latinoamérica ese motivo desaparece.** Si algún día se vuelve a
abrir a Europa, vuelve a aparecer — no olvidarlo.

## Lo que queda pendiente para mañana

1. ❓ **LA pregunta que decide el carril automático**, y hay que hacérsela a
   ellos: *«cuenta de persona natural en Colombia, ¿puedo cobrar suscripciones
   recurrentes a clientes de México, Argentina, Chile y Perú?»*. Las cuentas de
   Mercado Pago son **por país** y eso no se pudo resolver desde aquí.
2. Comparar **Wompi (Bancolombia)** contra Mercado Pago para Colombia.
3. Cerrar Venezuela: Binance y/o Pago Móvil, confirmación manual.
4. **Construir el `venceEl` y el robot** — es lo único que **no depende de
   ninguna respuesta ajena** y se puede empezar ya.
5. **Precio por región.** $15 en Venezuela o Argentina deja fuera a mucha gente
   que sí entraría. No decidido.

⚠️ **Nada de esto se ha construido.** El único cambio real en el repositorio a
fecha de hoy es este texto.

## Lo que NO hay que rehacer

Varias páginas oficiales están **bloqueadas por la red de estas sesiones**
(`stripe.com`, `docs.lemonsqueezy.com`, `polar.sh`, `hotmart.com`). Lo de arriba
sale de sus centros de ayuda accesibles y de fuentes de terceros. **Las
comisiones exactas y las listas de países se confirman al registrarse**, no de
memoria — y Hotmart anunció un cambio de tarifas para el **21 de septiembre de
2026**.

## La IA de promoción, y las tres advertencias que van con ella

Néstor está **ensayando** una IA que hace la página de venta, los videos y la
segmentación. Está bien y no hay nada que objetar al ensayo. Lo que va escrito:

1. **Meta y Google restringen los anuncios financieros.** Acumular rechazos
   puede costar la cuenta publicitaria. Presentarla como herramienta de
   información y educación, sin una sola cifra de ganancia, pasa el filtro — y
   es lo que la app es.
2. ⚠️ **Esas IA exageran por defecto**: fajos de billetes y «gana $500 al día»
   salen solos. **Cada frase se lee antes de publicarla.** El argumento entero
   del proyecto es enseñar los propios números siendo malos; un video de carros
   lo mata el primer día.
3. **No meterle plata a la campaña antes de resolver los cobros.** Hoy cada
   suscriptor habría que aprobarlo y retirarlo a mano.

## Wompi contra Mercado Pago, y la pregunta de los costos fijos (2026-09-15)

Néstor preguntó tres cosas: la comparación, si conviene tener **las dos** para
diversificar, y —la que más le importaba— **si tener las cuentas le genera
gastos mensuales o solo comisiones por uso**.

### La respuesta a lo de los costos: NINGUNA cobra mensualidad

| | ¿mensualidad? | ¿cuándo cobran? | ¿cuesta retirar? |
|---|---|---|---|
| **Wompi** (Bancolombia) | **no**, en el plan por uso | **solo si el pago sale bien** — si rebota, no hay cobro | se desembolsa a la cuenta |
| **Mercado Pago** | **no** | solo cuando te pagan | **gratis**, con tope de operaciones gratis al mes |

📌 **Se cobra sobre la venta, no por tener la cuenta ni por retirar.** No hay
renta fija que se coma los primeros meses, que era justo el riesgo de abrir
varias cuentas «por si acaso».

### Las cuentas sobre $15 (≈60.000 COP a ~4.000/USD)

| | comisión | te queda | equivale a |
|---|---|---:|---:|
| **Wompi** | 2,65 % + $700 + IVA | **~$14,32** | **4,5 %** |
| **Mercado Pago** (al instante) | ~3,29 % + $800 + IVA | ~$14,17 | 5,5 % |
| Mercado Pago (a 14 días) | ~2,79 % + $800 + IVA | ~$14,26 | 4,9 % |
| *Hotmart, para comparar* | *9,9 % + $0,10* | *~$13,41* | *10,6 %* |

📌 **Cobrar en Colombia con una pasarela colombiana cuesta menos de la mitad**
que cualquier plataforma internacional. Confirma por segunda vía que descartar
Hotmart estuvo bien.

### ⚠️ La diferencia que decide, y NO es el precio (son 15 centavos)

- **Mercado Pago tiene suscripciones NATIVAS** (`preapproval`): cobra solo cada
  mes, reintenta si la tarjeta falla, cancela y avisa por webhook. **El robot
  solo escucha.**
- **Wompi NO.** Tiene **tokenización**: guarda la tarjeta, pero **el calendario
  de cobros, los reintentos y los fallos serían código NUESTRO**.

⚠️ **Eso es justo la clase de código que falla en silencio** —un mes no cobra y
nadie se entera, o cobra dos veces— con dinero de otra gente de por medio. La
regla del proyecto es no construir lo que alguien ya hace bien. **Para el carril
automático: Mercado Pago**, aunque cueste 15 centavos más.

### ⚠️ Lo que exige que la persona ACTÚE no se puede cobrar solo

PSE, Efecty, Baloto y el efectivo piden que alguien entre a su banco o vaya a un
punto. Una «suscripción» con esos métodos es un **recordatorio mensual**, no un
cobro automático. Solo la tarjeta guardada y el saldo en la app se cobran solos.

📌 Es la misma forma del hallazgo de Hotmart (su mes gratis **solo funciona con
tarjeta**). Conclusión práctica: **PSE y Efecty sirven para VENDER, no para
COBRAR solo.** Hay que tenerlos, sabiendo que esos suscriptores caen en el
carril semiautomático.

### ¿Tener las dos? Sí, pero NO al empezar

1. Cada pasarela es integración, cuenta y contabilidad aparte: el doble de
   trabajo antes de saber si alguien paga.
2. Más métodos en la caja de pago **no siempre venden más**: una lista larga
   confunde y la gente abandona.
3. 📌 **Y lo que lo vuelve fácil: como el candado es UN campo, añadir una
   segunda pasarela después es añadirle un LECTOR al robot, no rehacer nada.**
   O sea que **no hay castigo por empezar con una** — y sí lo habría por
   construir dos y que sobre una.

Además ya se arranca con **dos carriles**, no con uno: Mercado Pago (automático)
y Binance/Pago Móvil (manual, Venezuela). Wompi entra en una segunda vuelta, con
un dato real en la mano: si se ve que hay colombianos abandonando el pago.

### Las tres preguntas para Mercado Pago (las hace Néstor)

1. **«Persona natural en Colombia: ¿puedo cobrar suscripciones recurrentes a
   clientes de México, Argentina, Chile y Perú?»** ← la que decide el carril.
2. «¿Qué medios se pueden cobrar AUTOMÁTICAMENTE en una suscripción? ¿PSE y
   Efecty también, o solo tarjeta guardada?»
3. «¿Cuántos retiros gratis al mes tengo a mi cuenta bancaria?»

### ⚠️ El estado al cerrar el día

Néstor: **«mañana lo hacemos… espera a que yo en la mañana te confirme para
arrancar con el robot»**. **NO empezar el `venceEl` ni el robot sin esa
confirmación.** Sigue en pie la convención del repo: avisar y esperar antes de
cada tarea grande.

---

# El robot de vencimientos: la puerta se cierra sola (2026-09-15)

Néstor dio el visto bueno por la mañana («dale, arranca con el robot») y se hizo
entero: el campo, la pantalla, el robot y las dos vueltas de comprobación con
datos reales. **Ya corre solo, todos los días.**

```
app/src/lib/vencimientos.js        las cuentas de fechas (puras)     GEMELO
app/scripts/lib/vencimientos.mjs   decidir a quién se le cierra      solo Swing
app/scripts/cerrar-vencidos.mjs    el robot                          solo Swing
app/scripts/prueba-vencimientos.mjs  74 comprobaciones, sin internet
.github/workflows/vencimientos.yml   diario 05:40 UTC + botón a mano
```

## El punto de partida, que cambia cómo se lee todo esto

**El candado YA EXISTÍA.** `useAuthUser.js` deja entrar solo si
`estado === 'aprobado'`. Automatizar los cobros **no era construir el candado:
era cambiar quién gira la llave.** Hasta hoy la giraba Néstor a mano, y eso
significa que **olvidarse deja la puerta abierta gratis**. Con una fecha por
miembro, olvidarse ya no le abre la puerta a nadie.

⚠️ **Y sirve igual para los dos carriles de cobro**, que es lo que lo hace
valer: en el automático la fecha la pondrá el robot leyendo la plataforma; en el
manual (Venezuela, que **no se puede automatizar** — ver la investigación del
2026-09-15) la pone Néstor cuando le pagan. **Quien cierra la puerta es el mismo
robot en los dos casos.**

⚠️ **LAS DOS APPS COMPARTEN LA COLECCIÓN `users`** (mismo proyecto de Firebase,
comprobado). Una sola fecha gobierna el acceso a Swing **y** a Intradía. Por eso
el robot vive **solo en Swing**: dos robots sobre la misma lista serían dos
programas peleándose por la misma puerta.

## Las decisiones que no hay que ablandar

⚠️ **SOLO CIERRA, NUNCA ABRE.** Abrir sigue siendo de Néstor en la pestaña
Miembros. Los dos errores no cuestan lo mismo: cerrar de más se arregla con un
toque y la persona escribe para quejarse; **abrir de más regala el producto y no
se entera nadie**. Es la misma asimetría de `yaCorrioHoy` y `esSombra`.

⚠️ **EL ADMINISTRADOR ESTÁ PROTEGIDO POR CORREO, y va lo PRIMERO** en el orden
de guardas de `decidir()`. Un robot que pueda dejar a Néstor fuera de su propia
app es un robot mal escrito. Comprobado con su correo real en producción.

⚠️ **SIN FECHA NO SE CIERRA.** Al empezar nadie tiene `venceEl`, así que el
robot no puede hacer una limpieza masiva sin querer el primer día. Es también lo
que permite dejarlo encendido mientras se deciden las plataformas de pago.

⚠️ **UNA FECHA ILEGIBLE NO CIERRA: AVISA** (empuja a `avisos` y el workflow
acaba en rojo). Un `venceEl` con basura dentro no puede leerse como «venció».

⚠️ **`DIAS_GRACIA = 1`.** Si vence hoy, no se cierra hoy. Un pago que entra a
las once de la noche o un huso horario no pueden costarle el acceso a nadie.

⚠️ **Sin `--aplicar` NO ESCRIBE**, igual que el publicador de reglas. Y al
revés que el botón, **la corrida automática siempre aplica**: el cron no depende
de que nadie se acuerde de marcar nada.

⚠️ **`retirar` deja `estado: 'retirado'`, NO borra la ficha.** Ya estaba
arreglado el 2026-09-14 (borrarla dejaba el diario de la persona **encerrado
para siempre**, porque la regla exige que la ficha exista y diga `aprobado`), y
el robot se apoya en eso: readmitir a alguien le devuelve su diario entero.

## ⚠️⚠️ DOS AGUJEROS QUE APARECIERON AL CONSTRUIRLO, Y NINGUNO ERA DEL ROBOT

**1. Cualquier miembro aprobado podía escribir CUALQUIER campo en su propia
ficha.** La regla decía «puedes actualizar tu documento si no cambias `estado`
ni `email`». Mientras ahí solo hubiera un `nombre`, era inofensivo. **En cuanto
la ficha lleva `venceEl`, cualquiera podía regalarse un año de suscripción
desde la consola del navegador.**

Arreglado con lista blanca: `diff(resource.data).affectedKeys().hasOnly(['nombre'])`.
Se comprobó **primero** que ninguna de las dos apps escribe otra cosa desde el
cliente, y solo entonces se cerró.

📌 **La lección: una regla escrita por DESCARTE («todo menos esto») envejece
mal.** Es el mismo fallo que `esSombra`, `ventasPausadas` y `esDeLaApp` — cuatro
veces ya. Lo que se añade después cae dentro en silencio.

**2. `Aprobar` solo se pintaba para `pendiente`.** O sea que **a un retirado no
se le podía volver a admitir desde la app**. Inofensivo mientras retirar fuera
raro y manual; con un robot cerrando puertas todos los días, sería un cliente
que paga y no hay forma de dejarle entrar. Ahora sale `Aprobar`/`Reactivar`
para cualquier estado que no sea aprobado.

## Cómo se pone una fecha (es lo que Néstor preguntó)

Pestaña **Miembros**, junto a cada persona: un campo de fecha y un botón
**«+30 días»**. El botón suma un ciclo **desde el vencimiento actual si todavía
no ha pasado** (así renovar antes de tiempo no regala días) y **desde hoy si ya
venció**. Borrar la fecha la quita (`deleteField`), y entonces el robot deja a
esa persona en paz.

El color es información, no adorno: neutro normal, **ámbar a 3 días o menos**,
**rojo si ya venció**.

## Comprobado en producción, las dos mitades

**Las reglas** se publicaron con el botón nuevo (ver la sección siguiente) y se
comprobó **por fuera** —relanzando el ensayo— que la versión en vigor era la
nueva, en vez de creerle al guion que las publicó.

**El robot** se lanzó en modo «solo mirar» contra el Firestore real:

```
   Fichas leídas: 4
   Se quedan dentro: 4 (sinFecha: 3 · admin: 1)
✓ Hoy no hay a quién cerrarle la puerta.
```

📌 Eso demuestra las dos cosas que ninguna prueba sin internet puede demostrar:
que habla con el Firebase de verdad, y que **la protección del administrador
funciona con el correo real de Néstor**.

---

# Publicar las reglas de Firestore con un botón (2026-09-15)

```
app/scripts/lib/reglas.mjs        las piezas puras
app/scripts/publicar-reglas.mjs   el publicador
app/scripts/prueba-reglas.mjs     22 comprobaciones, sin internet
.github/workflows/reglas.yml      SOLO a mano, con casilla de «publicar»
```

## ⚠️ Por qué existe, y es una lección de diseño, no una comodidad

Le pedí a Néstor que copiara 115 líneas del repositorio y las pegara en la
consola de Firebase. **No pudo** —el portapapeles no le funcionaba entre las dos
ventanas— y estuvo media hora peleando. Su mensaje fue: *«imposible con todas
tus indicaciones no puedo copiar ni pegar»*.

📌 **Pedirle a una persona que copie un archivo a mano es un fallo de diseño, no
un paso del procedimiento.** Si el archivo vive en el repositorio, publicarlo es
trabajo de una máquina.

Y arregla algo peor que la molestia: mientras se copiara a mano, **lo PUBLICADO
y lo que está en el repositorio podían separarse sin que nadie se enterara** —
el mismo fallo silencioso de siempre. Ahora el repositorio es la única fuente.

## Lo que lo hace seguro

La API son **dos pasos y el orden importa**: primero se SUBE el archivo y Google
lo valida (no cambia nada), y solo después se pone en vigor. Así **el ensayo no
es de mentira**: un error de sintaxis sale antes de publicar.

`revisar()` **no valida sintaxis** —para eso está Google— sino que no se suba un
archivo **truncado**: llaves descuadradas, vacío, o **sin una sola `allow`**,
que dejaría la base de datos cerrada entera. Es el error que una máquina sí
puede cometer y un humano no notaría.

⚠️ El permiso para tocar reglas **no es el mismo** que para leer datos. Se pide
el de Firebase y **no `cloud-platform` entero**: pedir más permiso del necesario
es permiso regalado. La cuenta de servicio ya lo tenía — no hubo que tocar IAM.

## ⚠️ Y salió otro hallazgo: Intradía tenía su propia copia, ya desactualizada

Su `firestore.rules` decía en la cabecera *«esta es una copia idéntica»* **y ya
no lo era**: le faltaba el arreglo de seguridad. Quien leyera ese repositorio
creería que rigen unas reglas que no rigen.

Hay **un solo** proyecto de Firebase y **unas solas** reglas en vigor. Ahora
`../firestore.rules` es **GEMELO (55)** — los caminos de `gemelos.mjs` se
resuelven desde `app/`, así que `'../'` alcanza la raíz del repositorio.

---

# La opinión de un tercero sobre Swing (2026-09-15)

Néstor mandó capturas de la app a otra IA pidiéndole una valoración de trader,
y trajo la respuesta. **Va guardada porque la mitad sirve para la landing y la
otra mitad señala un hueco real.** Pero primero, lo que hay que corregir.

## ⚠️ Lo que la opinión dice MAL, comprobado contra los datos de producción

| dice | es |
|---|---|
| «"comprar la caída" acierta un **6 %**» | **0 %** — 0 de 5, y con 5 operaciones el 6 % **no es un valor posible**. Los −272 pips sí son exactos |
| «**76 %** de acierto en **17 operaciones**» | **78 % sobre 18** — leyó mal dos dígitos de una captura |
| «sin módulo de **tamaño de posición**» | **existe desde la fase 1** y es una pestaña entera: «Riesgo» |
| «ojalá el botón de 5 años tenga esa profundidad» | **ya la tiene**: es la sección de mediciones, con el backtest de 1.436 días |

## ⚠️⚠️ Y AQUÍ ME EQUIVOQUÉ YO, CORRIGIENDO. La versión anterior de esta tabla

decía que lo real era «**74 % sobre 23 cerradas**, de las cuales 17 ganadas» y
que el revisor «confundió las ganadas con el total». **Las dos cosas eran
falsas**, y la captura de Néstor lo destapó en un minuto: la pantalla dice
**78 % · 18 · +462**.

**El fallo estaba en mi conteo, no en la app.** Conté por `tipo` e ignoré el
campo `sombra`, así que metí en el cubo de la app las **5 ventas pausadas** —
que son señales de la app que **no se proponen**, y por eso `resumir()` las
excluye a propósito desde el 2026-09-05. Los números reales, con la lógica de
`historialCalc.js`:

| | ops | ganadas | acierto | pips |
|---|---:|---:|---:|---:|
| la app | 18 | 14 | **78 %** | +462 |
| reversión | 18 | 7 | 39 % | −337 |
| comprar la caída | 5 | 0 | **0 %** | −272 |
| ventas pausadas | 5 | 3 | 60 % | +15 |

📌 **La lección tiene dos capas y la segunda es peor.** La primera es la de
siempre: afirmé antes de comprobar. La segunda es que **lo hice mientras
corregía a otro**, que es justo cuando uno se siente con más razón — y encima
lo escribí en la memoria del proyecto, donde una corrección falsa sobrevive a
todo. **Corregir a alguien exige la misma comprobación que afirmar, o más.**

📌 **Y el 6 % se cae solo con aritmética, sin datos:** con 5 operaciones los
únicos aciertos posibles son 0, 20, 40, 60, 80 y 100. Eso bastaba para
descartarlo **antes** de abrir ningún archivo, y no lo hice.

## Lo que sí dice, y era el verdadero problema de rótulo

Que el revisor y yo leyéramos mal la misma captura no era casualidad: **el
primer bloque no decía de quién era.** Los otros dos llevaban título
(«Historial de la regla contraria», «Historial de comprar la caída») y el
primero no, así que su número se leía como el total de todo — cuando cuenta
**solo lo que la app propuso**, sin las dos reglas de sombra ni las ventas
pausadas. Y el subtítulo, en los 13 idiomas, decía «**cada** señal que encontró
el vigía», que para ese bloque es sencillamente falso.

Arreglado el 2026-09-15: título propio («Las señales de la app») y subtítulo
que ya no promete lo que el número no cuenta.

## Lo que dice BIEN, y coincide con lo que este archivo ya dice

- **«17 trades no prueban nada»** — exacto, y es justo para lo que existe el
  `±` de `margen()`. Con 23 cerradas el margen es **±20 puntos**: ese 74 % es
  compatible con un 54 %. **Un lector externo llegó solo a la conclusión que la
  app ya imprime en pantalla**, y eso es la mejor validación que ha tenido esa
  decisión de diseño.
- **«velas diarias, no sirve para minuto a minuto»** — correcto, y es el diseño.
  No sabía que existe la app hermana. **Para la landing: las dos apps hay que
  presentarlas juntas**, o cada una parece incompleta por separado.
- **«el puente estaba apagado»** — real. Matiz importante que él no podía saber:
  el puente **solo alimenta la tarjeta de spread y actividad**, no el barrido.
  El barrido no depende del PC de Néstor.

## ⚠️ EL HUECO REAL QUE SEÑALA, Y ES BARATO DE TAPAR

> «sin un chequeo de **correlación entre señales simultáneas** como el que armé
> yo a mano hoy»

**Tiene razón y es lo mejor de toda la opinión.** Hoy la correlación está en el
tablero como **tarjeta plegada aparte**, y el aviso del Diario solo mira si dos
operaciones **comparten una divisa**. Ninguno de los dos dice lo que hace falta:
**«estas dos señales de HOY son la misma apuesta»**.

Y el dato **ya está calculado y publicado** en `barrido.json` (`correl`, 2,1 KB)
desde el 2026-09-08. No hace falta ningún dato nuevo, ni un crédito.

📌 Él mismo detectó así el conflicto **GBP/JPY y USD/JPY**, que en este archivo
está medido en **+0,95**. La app tenía el número y no se lo puso delante.

⚠️ **Sería INFORMACIÓN, no un filtro**: avisar de que dos señales del día van
juntas, **sin apagar ninguna**. Apagar señales por correlación cambiaría las
señales y tendría que pasar por el banco de pruebas, como todo lo demás.

## Lo que dice del precio, que es un dato de fuera y vale

| estado | pagaría |
|---|---|
| hoy (muestra chica, puente que se cae, sin cruce de correlación) | **$10-20/mes** |
| con feed resuelto + 5 años de historial real + cruce de riesgo | **$30-40/mes** |

📌 **Los $15 que Néstor había elegido caen justo en medio del primer rango.** Es
la primera confirmación externa de ese número, y encaja con que lo que se vende
hoy es **información**, no señales.

## Lo que NO hay que hacer con esta opinión

⚠️ **No perseguir «el feed en vivo» para Swing.** Es una app de velas diarias a
propósito; el tiempo real es el trabajo de Intradía. Su tercera crítica **ya
tiene respuesta y se llama la app hermana**.

📌 Y el origen del malentendido está en la propia petición: Néstor le pidió
señales **de 15 minutos** sacadas de capturas de **Swing**. Esa mezcla es justo
la que el propio reviewer acabó detectando con el caso del yen. **Al enseñar las
apps hay que decir siempre cuál es cuál** — la misma regla del 2026-07-30.

---

# El cruce de riesgo entre las señales del MISMO día (2026-09-15)

`app/src/components/RiesgoSenales.jsx` · `riesgoEntreSenales` en
`correlacion.js` · bloques 8-10 de `prueba-correlacion.mjs`.

**Solo Swing.** Todos los archivos que toca son PRIMOS y la correlación no
existe en Intradía, así que no hay cambio emparejado: una rama, un PR.

Es el único hueco real que señaló la opinión externa del 2026-09-15, y el dato
**ya estaba calculado y publicado** en `barrido.json` desde el 2026-09-08. La
app lo tenía y no se lo ponía delante a nadie.

## ⚠️ LA DIRECCIÓN ES LA MITAD DEL ASUNTO, y es lo que lo hace distinto

La tarjeta de correlación que ya existía **no podía contestar esta pregunta**,
y no por estar plegada: porque **no sabe hacia dónde señala la app**. Con la
misma correlación, el lado le da la vuelta al resultado:

| correlación | los dos lados | qué pasa de verdad |
|---|---|---|
| +0,9 | los dos COMPRA | una apuesta del **DOBLE** de tamaño |
| +0,9 | uno de cada | **se ANULAN**: dos spreads para nada |
| −0,9 | los dos COMPRA | se ANULAN |
| −0,9 | uno de cada | una apuesta del DOBLE |

O sea que «EUR/USD y USD/CHF van a −0,88» es verdad y **no dice nada útil** sin
el lado delante. `efectivo = lados iguales ? r : −r` y ya responde.

Con las correlaciones REALES del barrido de producción y cuatro señales
plausibles salen justo los dos casos:

```
GBP/JPY COMPRA · USD/JPY COMPRA → +0,92  MISMA APUESTA (dobla)
EUR/USD COMPRA · USD/CHF COMPRA → −0,88  SE ANULAN
```

El primero es **exactamente el conflicto que el revisor externo detectó a
mano** y por el que pidió esto.

## Las decisiones que no hay que ablandar

⚠️ **ES INFORMACIÓN, NO UN FILTRO.** No apaga ninguna señal, no las reordena y
no las puntúa. Apagar señales por correlación cambiaría lo que la app propone y
tendría que pasar por el banco de pruebas con su listón escrito antes, como el
COT. Octava familia que tendría que medirse; ésta ni se intenta.

⚠️ **SOLO CRUZA LAS SEÑALES DE LA APP** (`setups`), nunca las de la sombra.
Las de sombra no se proponen, así que decir «estas dos van juntas» de dos
operaciones que nadie va a abrir sería ruido con pinta de aviso.

⚠️ **SIN NADA QUE DECIR NO SE PINTA NADA.** Lo normal es que no haya conflicto
—el día que se construyó, las 2 señales reales no se parecían y la tarjeta no
salía—, así que una tarjeta permanente diciendo «hoy todo bien» se volvería
decorado y dejaría de leerse justo el día que sí tenga algo. **Que aparezca es
la señal.**

⚠️ **`null` se salta, no se trata como 0.** Un par sin dato en la matriz es «no
se pudo calcular», no «no se parecen». Tiene comprobación propia.

⚠️ **VA ANTES DE LA LISTA DE SEÑALES, no después.** Sirve para decidir cuáles
abrir; leído al final llega cuando la decisión ya está tomada. Mismo criterio
que la actividad y las tasas.

⚠️ **El número no se pinta de verde ni de rojo.** Doblar el riesgo y pagar dos
spreads para nada son los dos malos de maneras distintas; el color afirmaría
que uno es bueno. Misma decisión que en `Correlacion.jsx`.

## Comprobado que las pruebas MUERDEN

Quitar la vuelta del signo (`efectivo = r` en vez de `lados iguales ? r : −r`)
tumba **5 comprobaciones**, con el daño verificado en el archivo antes de darlo
por bueno.

📌 **Y de paso, un tropiezo mío que conviene tener escrito:** la primera vez
conté los fallos con `grep -c "FALLA"` y salió 1, cuando el marcador de este
guion es `MAL` y los fallos eran 5. **Casi doy por floja una prueba que muerde
fuerte, por buscar la palabra equivocada.** Es hermano del `grep borrar` que el
2026-09-14 me hizo decir que el botón de borrar no existía.

---

# Dos textos que llevaban meses diciendo un número que no era (2026-09-15)

Los dos salieron tirando del hilo de la captura de Néstor, no buscándolos.

## 1. `medicion.queSignifica` decía «la app acierta el 55 %»

Escrito a mano, en los 13 idiomas. Los valores reales de `medicion.js` son
**56** (la app) y **48** (la vara neutra): **ninguno de los dos es 55** — el 55
es el de la reversión, otra fila. Se quedó viejo el **2026-09-05**, al aflojar
`TENDENCIA_MIN`, y nadie lo notó porque nada falla.

Es **exactamente** el caso de las etiquetas «(hoy)» del banco de pruebas, del
2026-09-05, y el arreglo es el mismo: **pasa a ser función y LEE el valor**
(`({ acierto }) => …`). Cambiar la medición mueve la frase sola.

📌 La regla ya estaba escrita en este archivo —«al cambiar un umbral, mirar
también quién lo NOMBRA»— y aun así el mismo día que se cambió el umbral se
dejó atrás este texto. **La lección sola no basta; lo que funciona es que el
texto lea el número.**

## 2. El adelanto de las mediciones, que estaba escondido

«¿Y a largo plazo? Lo que medimos sobre 5 años» era un botón plegado con una
flechita `▸` de 12 px en gris. Un operador externo que revisó la app con lupa
**ni supo que se podía abrir** — pidió que «ojalá tuviera profundidad» cuando
ya la tenía.

Ahora, con la tarjeta cerrada, se lee el número: «Acierta el 56 % de las veces
y aun así pierde 0.03 por cada dólar arriesgado». **Es el mejor argumento que
tiene la app** —enseñar el propio número siendo malo— y estaba detrás de un
título que parecía un encabezado más.

⚠️ **El valor va SIN SIGNO y la frase solo sale si se pierde.** Con el signo
daba «pierde −0.03», un doble negativo que se lee como lo contrario. Y si algún
día midiera positivo, la frase sería falsa, así que entonces **no se pinta**:
equivocarse hacia «falta un adelanto» cuesta un adelanto; hacia «se afirma que
pierde cuando gana» cuesta la credibilidad, que es lo único que este proyecto
vende. Misma asimetría que `esSombra` y `yaCorrioHoy`.

📌 **Lo del doble negativo NO lo ve un build ni un lint.** Salió mirando la
captura del navegador, que es la enésima vez que esa costumbre paga.

## Y la Calculadora no estaba escondida

Es una **pestaña entera del menú de abajo**, llamada «Riesgo». El revisor no la
vio porque **nunca tuvo la app**: trabajó con capturas. No había nada que
arreglar ahí, y decirlo importa tanto como arreglar lo que sí estaba mal.

---

# Que los botones parezcan botones, y que cada herramienta diga su nombre (2026-09-15)

Cambio **emparejado**, misma rama en los dos repositorios.
`src/components/TarjetaPlegable.jsx` es **GEMELO nuevo (56)**.

Néstor lo pidió con estas palabras: **«quiero que todas las pestañas o botones
que tenemos en las app se distingan y te llamen o atraigan a oprimirlos, que se
vean a simple vista que hay que tocarlos»**, y **«que todas estas herramientas
lleven los nombres tal cual como se conocen en el trading, con abreviatura y
nombre completo, pero también con lo que las describen»**.

## ⚠️ «¿DÓNDE ESTÁ EL CALENDARIO?» — la pregunta que destapó lo de fondo

La hizo a mitad del trabajo y **no era una pregunta de nombres**: el calendario
estaba en el **tablero completo**, detrás de «Ver tablero completo →», mientras
el spread, las tasas y el COT vivían en la pestaña Barrido. Las herramientas de
información estaban repartidas en dos pantallas sin que nada lo dijera.

**El dueño de la app no lo encontraba. Nadie más iba a encontrarlo.**

Y es justo el que peor aguanta estar escondido: **es el único que caduca en
horas**. Comprobado ese día contra el archivo real de producción —13 eventos en
las próximas 48 h, con la Fed entre ellos—. Un aviso de la Fed que hay que ir a
buscar dos pantallas más adentro no es un aviso.

**Movido a la pestaña Barrido en las DOS apps**, arriba de las otras tres:
aquéllas dicen lo que cuesta la operación y no cambian de aquí a mañana; ésta
dice a qué hora conviene no estar dentro. En Intradía pesa todavía más — una
operación empieza y termina dentro de esas horas.

📌 **La lección: «no lo encuentro» casi nunca es un problema de nombre.**
Se estaba puliendo el rótulo de una tarjeta que estaba en otra pantalla.

## El problema medido, antes de tocar nada

**Ocho tarjetas plegables, ocho cabeceras copiadas**, todas terminadas en una
flechita de 12 px en `--text-muted`. Un triángulo del color del texto apagado,
en la esquina, **no dice «tócame»: dice «adorno»**. Un operador externo que
revisó la app con lupa ni supo que la de mediciones se podía abrir.

⚠️ **EL ARREGLO NO ES «HACER LA FLECHA MÁS GRANDE». Es que haya una PALABRA:**
«Ver» / «Cerrar» dentro de una pastilla con borde y fondo. Un glifo hay que
interpretarlo; una palabra dentro de un recuadro es un botón en cualquier idioma
y a cualquier edad. La flecha se queda al lado porque confirma la dirección,
pero ya no carga sola con el mensaje.

## Los tres renglones, y por qué son tres

```
COT · Commitments of Traders          ← sigla + nombre de trading
Lo que tienen comprado los grandes    ← qué es, en una línea
                          [ Ver ▾ ]   ← que se puede abrir
```

⚠️ **LA DESCRIPCIÓN SE VE CON LA TARJETA CERRADA, y eso es lo que de verdad
cambia.** Antes, para saber qué era el COT había que abrirlo — y quien no
supiera qué son esas tres letras no tenía ningún motivo para tocarlas. Ahora el
motivo está fuera.

📌 **La transformación fue elegante y por eso no se perdió calidad:** el título
de hoy («Lo que tienen comprado los grandes») **describe bien y no es el nombre
de nada**, así que BAJÓ a ser la descripción —ya traducido a los 13— y arriba
entró el nombre real. Solo hubo que traducir los nombres nuevos.

| | sigla | nombre | qué era antes (hoy es la descripción) |
|---|---|---|---|
| COT | **COT** | Commitments of Traders | Lo que tienen comprado los grandes |
| correlación | — | Correlación entre pares (n) | Pares que se mueven casi igual |
| calendario | — | Calendario económico (n) | Noticias que pueden mover el precio |
| tasas | — | Tasas de interés y swap | Lo que cuesta mantenerla abierta |
| glosario | — | Glosario | ¿Qué significan estos términos? |
| mediciones | **BACKTEST** | Prueba sobre 5 años de mercado real | ¿Y a largo plazo? Lo que medimos sobre 5 años |

⚠️ **«Commitments of Traders» NO se traduce en ninguno de los 13**, igual que
RSI o ATR: es el nombre propio del informe oficial de la CFTC y así se llama en
todas partes. Traducirlo rompería el enlace con cualquier otra fuente que Néstor
mire. La sigla va en `mono` y con `dir="ltr"` fijo — es jerga invariante y en
árabe se dibujaría al revés.

📌 **«BACKTEST» era el que peor estaba.** Su título era una PREGUNTA («¿Y a
largo plazo?»), no el nombre de nada. Quien opera conoce esa palabra y le dice
de una vez qué es; la pregunta no se lo decía.

## Lo del botón de 5 años, que Néstor dijo que seguía confuso

Tenía razón: eran **dos textos sueltos** (título y adelanto) sin nada que dijera
que aquello se abría. Ahora son cuatro cosas ordenadas —sigla, nombre,
descripción, adelanto— con la pastilla al lado. Y se quitó la coletilla **«Toca
para ver cómo se midió»** de los 13 idiomas: **eso ya lo dice la pastilla**, en
su idioma y dentro de un recuadro. Repetirlo era ruido justo donde se pedía
claridad.

## ⚠️⚠️ EL GUION DIO «✓» MIENTRAS BORRABA CONTENIDO

Las ocho cabeceras se sustituyeron con un guion que exigía encontrar sus anclas
exactamente una vez. En el **Calendario** dijo `✓` y **se llevó por delante dos
cosas**: el número de eventos del título y el **aviso de noticia urgente que se
veía sin abrir**.

**Comprobó que sus anclas coincidían, no que no se perdiera nada** — y las siete
cabeceras iguales hicieron creer que la octava también lo era. Lo cazó el
linter, avisando de que la variable `horas` se había quedado sin usar.

📌 **La regla que sale de aquí: un guion de reemplazo masivo tiene que decir qué
CONTENIDO había dentro de lo que borra, no solo si encontró el sitio.** En los
dos archivos siguientes (`Diagnostico`, `ImportarBroker`) el guion imprimió los
`<span>` de contenido que encontraba **antes de escribir**, y por eso se supo
que ahí no se perdía nada.

El aviso urgente volvió, y mejor: ahora vive en la ranura `avance` de la tarjeta
compartida, que existe precisamente para lo que hay que ver **sin abrir**.

## Y el pie del Historial, portado a Intradía

Quedaba pendiente desde el 2026-09-15 por la mañana. Allí el resolver tiene
**exactamente el mismo agujero** (`pips: ganada ? pipBeneficio : −pipRiesgo`,
sin spread ni swap), pero el texto es PROPIO y dice una cosa más:

⚠️ **En Intradía eso pesa MÁS, y con la causa medida:** el stop típico es de ~30
pips contra los ~120 de Swing, así que los mismos 2 pips de spread son el **7 %
del riesgo en vez del 1,8 %**. `HistorialTab.jsx` es PRIMO justo por esto.

## Cómo se verificó

Lint, build y **todas** las pruebas sin internet en los dos repos. Los gemelos
pasan de 55 a **56**.

Y en **Chromium a 390 px**, componente aislado, con el `calendario.json` y el
historial **reales de producción**, en español y en árabe:

| qué se comprobó | resultado |
|---|---|
| las cuatro cabeceras | sigla + nombre + descripción + pastilla «Ver ▾» |
| el aviso urgente del calendario | **«GBP: dato importante en 7 h»**, visible sin abrir |
| **árabe** | todo reflejado, pastilla a la izquierda, y `BACKTEST` en `ltr` — comprobado con el CSS calculado |
| hojas de datos en `rtl` | **0** en los dos idiomas |
| desplazamiento lateral | ninguno |
| errores de consola | ninguno |

---

# Cada herramienta dice ahora PARA QUÉ SIRVE (2026-09-16)

Néstor volvió sobre lo mismo y con razón, porque de tres cosas que había
pedido el día anterior solo se le habían entregado dos:

> «en intradía no veo nada todavía y también noto que los botones tienen el
> mismo triángulo invertido gris… quiero que todos esos botones tengan sus
> nombres reales acompañados de sus siglas si las tienen, y agregado a eso lo
> que es o lo que significa, y **adentro para qué sirve o para qué lo utilizan
> los traders**, en una explicación abreviada pero con un mensaje claro,
> preciso y conciso.»

## ⚠️ Lo primero: no veía nada porque NO SE HABÍA FUSIONADO NADA

Las dos observaciones tenían **una sola causa**, y no era caché ni service
worker. Los PR #84 (Swing) y #60 (Intradía) se quedaron en borrador el día
anterior —la API de GitHub cortó por límite de peticiones en el último paso— y
nadie los fusionó. **Las dos apps publicadas seguían siendo las de antes**, con
la flechita gris de 12 px y sin el calendario en la pestaña Barrido.

Comprobado antes de contestar, no deducido: `grep` de los triángulos sueltos en
los dos repos da **cero** —las ocho tarjetas ya usan `TarjetaPlegable`— y el
`git log` de `main` no tenía los commits. Fusionados los dos y sigue lo demás.

📌 **Y la lección no es «acordarse de fusionar»:** un trabajo verificado en
navegador, con todas las pruebas en verde, **vale exactamente cero hasta que
está en `main`**. Néstor no ve ramas: ve la app publicada.

## Lo que faltaba de verdad: la cuarta cosa

De las cuatro que pidió, se habían hecho tres —sigla, nombre real y descripción
de qué es— y **faltaba la que más le importaba**: para qué se usa. La
diferencia no es matiz:

| | ejemplo |
|---|---|
| QUÉ ES (ya estaba, fuera) | «Lo que tienen comprado los grandes» |
| **PARA QUÉ SIRVE** (nuevo, dentro) | «para saber si una apuesta ya está muy llena: cuando casi todos los grandes están del mismo lado, queda poca gente por entrar y mucha por salir» |

Con lo primero la herramienta se entiende y no se sabe qué hacer con ella.

`TarjetaPlegable` gana la ranura `paraQue`, que se pinta **lo primero al
abrir**, con su rótulo y una raya al costado. Ocho tarjetas en Swing
(calendario, tasas, COT, correlación, glosario, BACKTEST, tus números,
importar) y cinco en Intradía, en los **13 idiomas** de cada app.

## ⚠️ Las decisiones que no hay que ablandar

⚠️ **NINGUNA LLEVA DIRECCIÓN.** Al redactar un «para qué sirve» la frase se
quiere terminar sola en consejo («…así sabes cuándo comprar»), y eso convierte
en FILTRO lo que es información — la línea que este proyecto no cruza sin pasar
por el banco de pruebas. Por eso varias acaban diciendo lo que NO dicen: el
calendario «no dice hacia dónde se va a mover, solo cuándo va a haber
sacudida»; el COT «no dice qué par operar ni cuándo».

⚠️ **VA ANTES DEL AVISO ROJO, y eso NO rompe la regla** de «el aviso va antes
de ningún número»: esto no es un número. El orden queda **para qué sirve →
aviso → datos**, y está comprobado en el navegador (`esPrimero`).

⚠️ **LA PASTILLA PASÓ AL VERDE DE LA APP.** La primera versión la pintaba en
`--text-secondary` sobre `--bg-input`: **gris sobre gris**, o sea del color de
lo que no se toca — exactamente de lo que Néstor se quejaba, aunque ya llevara
la palabra dentro. El verde es el acento de la marca y aquí **no afirma nada
sobre ningún dato**: es un control, no un valor. Es el matiz de la regla
«antes de pintar algo de color, preguntarse qué afirma ese color» — **un botón
solo afirma que es un botón**.

## La comprobación que lo vigila, y muerde

`prueba-idiomas.mjs`, bloque nuevo (GEMELO, en las dos apps). **No lee una
lista escrita a mano**: abre todos los `.jsx`, se queda con los que usan
`TarjetaPlegable` y exige que cada uno pase un `paraQue` **y que la clave que
nombra exista en `es.js`**.

Vigila los dos fallos silenciosos de esta pantalla:
- **la tarjeta novena que nadie explique** — no falla nada, solo sale sin el
  bloque y nadie se entera;
- **un `t('x.paraQue')` que no exista** — un `t()` sin clave **no da error:
  sale en blanco**.

Más una guarda para que no se adapte a lo que encuentre: si algún día se
renombra el componente, el bucle no entraría nunca y quedaría en verde sin
haber mirado ni una tarjeta.

**Comprobado que muerde, con el daño verificado en su sitio antes de darlo por
bueno** (lección del 2026-09-03): quitarle el `paraQue` al COT falla 1;
apuntarlo a una clave inventada falla 1.

## Cómo se verificó

Lint, build y **todas** las pruebas sin internet en los dos repos (24 y 19).
Los 56 gemelos siguen idénticos.

Y en **Chromium a 390 px**, banco aislado (las tarjetas están detrás de
Firebase), en español y en árabe, con tres tarjetas distintas a la vez:

| qué se comprobó | resultado |
|---|---|
| las tres pastillas | palabra + flecha, en `oklch(0.78 0.13 155)` — el verde, no gris |
| el bloque nuevo | rótulo traducido y 152-253 caracteres de texto en los dos idiomas |
| su posición | **el primero** dentro de la tarjeta, antes del aviso |
| el aviso urgente del calendario | «USD: dato importante en 6 h» sin abrir, y su versión árabe |
| **árabe** | pastilla a la izquierda, la raya del bloque volteada, **12 hojas de datos y 0 en `rtl`** |
| desplazamiento lateral | ninguno |
| errores de la app | ninguno |

📌 **Y dos tropiezos MÍOS del banco de pruebas, no de la app** — que es la
cuarta vez que pasa y por eso se escribe: los datos de mentira tenían la forma
equivocada (`Calendario` recibe el calendario, no el envoltorio del hook; el
campo del Diario es `pl`, no `resultado`), así que dos de las tres tarjetas no
se pintaban y parecía un fallo. Y una comprobación mía exigía «en 7 h» cuando
el texto dice 6, porque `horasHasta` redondea hacia abajo. **Antes de creerse
que la app está rota, comprobar que el banco de pruebas mide lo que dice
medir.**

---

# El recuadro «VER», y el experimento de Intradía que nadie veía (2026-09-16)

Néstor pidió cuatro cosas. Dos eran trabajo, una era una corrección mía y la
cuarta se queda anotada para más adelante.

## 1. El botón: tercera versión, y las dos anteriores fallaron por lo mismo

> «en vez de tener el triángulo invertido le colocas un recuadro allí mismo con
> la palabra VER dentro, pero el recuadro quiero que tenga color; ese color lo
> escoges tú bajo tu propio criterio»

| versión | qué era | por qué falló |
|---|---|---|
| 1ª | una flechita ▸ de 12 px en `--text-muted` | un triángulo del color del texto apagado dice «adorno», no «tócame» |
| 2ª | la palabra dentro de una pastilla, **en gris sobre gris** | seguía siendo del color de lo que NO se toca — él lo dijo igual: «los botones tienen el mismo triángulo invertido gris» |
| **3ª** | **recuadro RELLENO de color con la palabra dentro, sin flecha** | — |

⚠️ **SIN FLECHA, porque él lo pidió así** («en vez de»). La palabra sola basta
y no hay ningún glifo que interpretar. Al abrir cambia a «CERRAR».

⚠️ **CERRADO VA RELLENO, ABIERTO VA HUECO.** No es estético: cerrado tiene que
llamar; abierto ya cumplió. Ocho recuadros rellenos a la vez serían ocho cosas
gritando y no se leería ninguna. Tiene comprobación propia en el navegador.

### ⚠️⚠️ EL COLOR NO ES VERDE, Y ES LO MENOS OBVIO DE TODO ESTO

Lo natural era usar el verde de la marca. **Sería un error en una app de
trading:** el verde y el rojo YA significan dinero y así se usan en el
Historial, el Diario y el detalle de la señal. Un botón verde sólido al lado de
esos números se leería como «esto es lo bueno» — exactamente la regla de la
casa: **antes de pintar algo de color, preguntarse qué afirma ese color.** Un
botón solo debe afirmar que es un botón.

Se usa **el acento de marca de cada app**, que no significa nada en plata:
**cian en Swing, DORADO en Intradía** (`--cta`, `--cta-tinta`).

📌 **Y de paso estuve a punto de borrar la identidad de Intradía.** Copié el
`index.css` de Swing encima del suyo dando por hecho que era gemelo. **No lo
es**, y su propio archivo lo decía: *«Dorado de la marca del intradía… Es el
acento que distingue esta app de la de swing, que usa cian.»* Se restauró antes
de commitear. La regla de siempre con otra cara: **`gemelos.mjs` dice qué se
puede copiar; lo que no está en la lista se mira antes de tocarlo.**

## 2. «En Intradía no tengo los experimentos» — tenía razón a medias

Y la mitad que faltaba es la que importa. Comprobado contra el historial REAL
de producción antes de contestarle, no deducido:

| | ops | ganadas | pips |
|---|---:|---:|---:|
| app · tendencia | 27 | 6 | −629 |
| app · rango | 24 | 10 | +43 |
| **SOMBRA · retroceso** | **9** | **5** | **+74** |

- **La reversión y «comprar la caída» NO están en Intradía a propósito**: están
  medidas EN ESA APP y pierden («comprar la caída», −0,08 plano en los tres
  tamaños). Portarlas sería traer una regla que ya se sabe que no funciona con
  velas de una hora. No es un olvido.
- **Pero Intradía SÍ tiene su propio experimento** —el **retroceso**— y
  `resumir()` devuelve su cubo desde siempre… **sin que nadie lo pintara.**
  Nueve operaciones reales acumuladas durante semanas y ni una visible.

📌 **Es el mismo descuido que en Swing el 2026-09-07** (`filasTodas` no incluía
`caida`). Van dos veces: **un experimento nuevo no termina cuando el vigía lo
anota, termina cuando se puede VER.**

Ahora Intradía tiene su bloque, con etiqueta ámbar `RETROCESO`, su raya de
separación y su texto propio en los 13 idiomas. Más el título «Las señales de
la app» sobre el primer bloque — el mismo arreglo que Swing, por la misma razón:
sin él, ese porcentaje se lee como el total de todo.

⚠️ **Los números NUNCA se suman.** Y **las filas de sombra siguen fuera de la
lista** a propósito: `unir()` las filtra con un motivo escrito («se leerían como
recomendaciones»), y esa decisión no se tocó. Se enseñan los NÚMEROS, no las
señales.

## 3. El COT no está en Intradía, y no debe estarlo

Preguntó por él. **Es deliberado y ya estaba escrito:** el COT es semanal y
llega con entre 3 y 10 días de retraso. Para operaciones de horas a días todavía
dice algo; para una que abre y cierra el mismo día, no dice nada.

## 4. ⚠️ PENDIENTE, NO CONSTRUIDO: que el robot también ABRA

> «cuando por ejemplo tenga muchos suscriptores yo quisiera que también cierre y
> abra, y que no toque lo que solo yo coloque a mano sin fechas»

**Lo segundo YA se cumple hoy**: `decidir()` deja en paz a quien no tiene
`venceEl` — es una de las guardas escritas del robot, con pruebas.

**Lo primero NO está hecho y no se empieza sin confirmación.** Lo que hace falta
antes, y no depende de código:

1. **Una plataforma de pago elegida y respondiendo.** Hoy el robot no tiene a
   quién preguntarle «¿este pagó?». Sigue pendiente la pregunta a Mercado Pago
   (persona natural en Colombia cobrando a México, Argentina, Chile y Perú).
2. ⚠️ **Y la asimetría no se ablanda sin más.** Hoy el robot SOLO CIERRA porque
   los dos errores no cuestan lo mismo: cerrar de más se arregla con un toque y
   la persona escribe para quejarse; **abrir de más regala el producto y no se
   entera nadie.** Para que abra solo, lo que tiene que abrir no puede ser un
   criterio nuestro: **tiene que ser un pago confirmado por la plataforma**, y
   entonces «abrir» es solo copiar la fecha que ella da.

📌 O sea que no es «añadirle una línea al robot»: es que exista la fuente de
verdad. Mientras no la haya, abrir a mano es lo correcto, no una limitación.

---

# Los tres números de Intradía, cada uno por su lado (2026-09-16)

Néstor: **«quiero que se vean todos —la app (tendencia), la app (rango),
retroceso (en pruebas)— con operaciones, acertadas y pips, en Intradía en el
historial como en Swing»**.

## ⚠️ No era solo comodidad: el promedio escondía DOS comportamientos opuestos

Los números reales de producción, que es lo que lo justifica:

| | ops | acertadas | pips |
|---|---:|---:|---:|
| Modo tendencia | 27 | 6 (22 %) | **−629** |
| Modo rango | 24 | 10 (42 %) | **+43** |
| *la app, junta* | *51* | *16 (31 %)* | *−586* |
| **SOMBRA · retroceso** | **9** | **5 (56 %)** | **+74** |

**Un 31 % que no describe a ninguno de los dos.** Es exactamente la misma razón
por la que la sombra nunca se suma a la app, y por la que en Swing los tres
bloques van separados: **un promedio entre cosas distintas no es un resumen, es
un número que no significa nada.**

## Las decisiones de forma, que dicen cuál suma y cuál no

⚠️ **Tendencia y rango van en filas COMPACTAS y pegadas al total**, porque son
sus dos mitades (6+10 = 16 de 51 ✓, −629+43 = −586 ✓). **El retroceso va
separado con su raya y su etiqueta ámbar**, porque NO suma. La forma tiene que
decirlo sin que haya que leer nada.

⚠️ **El acierto no se pinta de color y los pips sí.** Está medido en esta misma
app que se puede acertar más y perder dinero — el modo rango acierta el doble
que tendencia y aun así casi no gana. Pintar el porcentaje de verde afirmaría
algo que el número no dice.

⚠️ **Un grupo con cero operaciones se sigue enseñando.** Esconderlo dejaría en
pantalla solo lo que parece significar algo, que es cómo se fabrica un
espejismo. Misma decisión que en `Diagnostico`.

## ⚠️ CADA CUBO SE DEFINE POR LO QUE ES, y hay un cajón para lo que no encaje

`deTipo('tendencia')` y `deTipo('rango')`, nunca «todo lo que no sea…». Ese
fallo ya mordió **cuatro veces** aquí (`esSombra`, `ventasPausadas`,
`esDeLaApp`, la regla de Firestore): lo que se añada mañana cae dentro en
silencio.

📌 **Y se añadió un cubo `otros`**, que es la pieza que faltaba en las cuatro
veces anteriores: un `tipo` nuevo sumaría en el total y **no saldría en ningún
desglose**, o sea que desaparecería de la vista sin que nada fallara. Ahora
aparece con su propia fila, aunque salga rara. También recoge el historial
viejo sin `tipo`.

Nueve comprobaciones nuevas en `prueba-resolver.mjs`, incluida la que de verdad
importa: **un `tipo` que nadie ha inventado todavía no puede colarse en
tendencia ni en rango, ni desaparecer.** Comprobado que MUERDE, con el daño
verificado en su sitio: definir tendencia por descarte tumba **4**.

## ⚠️ Y el error de dirección en árabe, por SÉPTIMA vez

Al mirarlo en Chromium salieron **108 de 114 datos del Historial de Intradía
pintados al revés en árabe**: el acierto, las operaciones, los pips netos, los
códigos de par y el resultado de cada fila.

**No lo causó este cambio.** Swing se arregló el 2026-09-15 y
`HistorialTab.jsx` es **PRIMO**, así que Intradía nunca lo recibió — la misma
pantalla, el mismo fallo, en el otro repositorio y un día después.

📌 **La lección que este caso añade a las seis anteriores:** cuando se arregla
algo visual en un archivo PRIMO, **hay que mirar si el gemelo espiritual del
otro repositorio tiene el mismo agujero**. `gemelos.mjs` vigila los idénticos;
los primos no los vigila nadie, y ahí es donde se acumulan estas cosas.

Arreglado con la regla de siempre: `dir="ltr"` **solo en lo que NO es idioma**,
sin tocar la fecha que arma `toLocaleString` ni las etiquetas traducidas.

## 📌 Lo que solo se vio mirando la captura

La primera versión de cada fila ponía **«27 ops» al lado de «6/27»** — el mismo
número dos veces en el mismo renglón, en una pantalla de 390 px donde el ancho
es lo que falta. Ni el build ni las siete comprobaciones del navegador lo ven:
salió mirando la imagen, que es la enésima vez que esa costumbre paga.

## Cómo se verificó

Lint, build y las 19 pruebas sin internet. Los 56 gemelos siguen idénticos.

Y en **Chromium a 390 px con el historial REAL de producción** (60 señales
bajadas con `curl` y enchufadas por un alias de Vite que sustituye
`useHistorial` — la pantalla está detrás de Firebase), en español y árabe:

| qué se comprobó | resultado |
|---|---|
| los tres a la vista | 6/27 · 22 % · −629 · 10/24 · 42 % · +43 · 56 % · 9 · +74 |
| que los números cuadren | −629 + 43 = −586, y 6+10 = 16 de 51 = 31 % |
| el retroceso | separado, con su etiqueta ámbar |
| **árabe** | **112 hojas de datos, 0 en `rtl`** — con el CSS calculado |
| desplazamiento lateral | ninguno |
| errores de la app | ninguno |

---

# El NFX-LSS: el indicador del concurso, medido tres veces (2026-09-18 al 20)

Néstor escribió un indicador en Pine Script para un concurso de TradingView
—**NestorForex Smart Signal (NFX-LSS)**, barrido de liquidez + ruptura de
estructura (BOS/CHoCH)— y pidió portarlo a las apps y medirlo.

📌 **Lo primero, porque enmarca todo lo demás: que el backtest salga mal NO
dice que el indicador esté mal hecho.** Un concurso de TradingView juzga la
idea, cómo se ve y cómo está el código, no cinco años de Forex. El Pine está
bien escrito y la idea es la que usan muchos operadores.

## Qué se construyó

```
app/src/lib/lss.js              la lógica, traducida del Pine   GEMELO
app/scripts/prueba-lss.mjs      82 comprobaciones               GEMELO
app/scripts/lib/lss-banco.mjs   el adaptador al banco           PRIMO
app/scripts/prueba-lss-banco.mjs                                PRIMO
```

⚠️ **Se hizo en JavaScript y no en Python, que es lo que él pidió.** El motivo
no es comodidad: el banco de pruebas de este proyecto está en JavaScript, y
solo pasando por él se mide con la MISMA vara neutra, los MISMOS spreads por
par y el mismo corte en mitades que todo lo demás. Un número obtenido por otro
camino no se podría comparar con nada.

## Las tres tablas, y todas dicen lo mismo

Vara neutra 1:1, spread por par descontado.

| | el NFX-LSS | **CONTROL: solo la ruptura** | la app |
|---|---:|---:|---:|
| **Swing** (velas diarias, 14 pares) | −0,08 | **+0,02** | −0,04 |
| **Intradía H1** (7 pares directos) | −0,14 | −0,10 | −0,10 |
| **Intradía M15** (79.669 velas) | −0,16 | −0,15 | — |

**En los tres, exigir el barrido de liquidez EMPEORA el resultado.** Y no es
que quite las malas: quita cuatro de cada cinco señales y se queda con las
peores.

⚠️ **Sexta familia de filtros que se mide y falla.** Con RSI, ADX, confluencia
de marcos, barrido de liquidez y COT, el patrón lleva meses siendo el mismo:
**en estas apps, los filtros no funcionan.** Lo único que ha medido positivo
son reglas de ENTRADA distintas.

### El M15 y la trampa de compararlo con el H1

Un pivote de 4 velas son **cuatro horas** en H1 y **una hora** en M15. La misma
cifra en la misma casilla significa dos cosas distintas, así que la tabla mide
las DOS lecturas —mismo número de velas y mismo tiempo de reloj— y cada fila
dice a cuánto equivale. Sin eso, poner las dos tablas juntas es comparar dos
reglas creyendo que son la misma.

⚠️ `velas.mjs` de Intradía ganó una opción `intervalo` (por defecto `'1h'`, así
que para el vigía, el reporte y el publicador no cambia nada). El M15 tiene
guion y workflow **aparte y solo a mano**: 16 tandas = **112 créditos**.

## La v1.1, y el veredicto

Néstor ajustó el indicador leyendo la primera tabla y pidió re-medirlo. **Los
tres cambios juntos miden −0,11: peor que la v1.0 (−0,08) y que la app (−0,04).**

| cambio | veredicto |
|---|---|
| sweep como etiqueta, no filtro | reproduce el +0,02, **que no confirma nada** |
| colchón de ATR en el stop | **no hace nada**: 5 niveles entre +0,01 y +0,02 |
| salida por estructura contraria | **−0,11 contra +0,01** del objetivo fijo 1:1 |

⚠️ **El colchón se canceló solo, y estaba escrito ANTES de medirlo**: alejar el
stop quita stops tocados por un retest **y ensancha el riesgo en la misma
medida**, así que cada acierto vale menos veces el riesgo.

⚠️ La salida por estructura además **sostiene las operaciones 52 días de
media**; con 0,25 pips de swap ya cae a −0,15.

### ⚠️⚠️ El hallazgo que contradice la premisa del indicador

De las 792 señales sin filtro:

| | ops | acierto | por 1R | 1ª mit | 2ª mit |
|---|---:|---:|---:|---:|---:|
| las que **SÍ** tuvieron barrido (⚡) | 197 | 47 % | **−0,08** | −0,15 | −0,03 |
| las que **NO** lo tuvieron | 595 | 53 % | **+0,05** | +0,11 | −0,02 |

**El barrido marca las señales PEORES, no las mejores.** La premisa central del
NFX-LSS —el barrido como trampa de stops que anticipa el movimiento real— sale
del revés.

📌 **Consecuencia para la ficha del concurso:** no se puede describir el ⚡ como
«filtro que evita rupturas falsas». Néstor ya lo corrigió.

⚠️ Y no se convierte en regla dura: decae de +0,11 a −0,02 entre mitades.

## ⚠️ DOS COSAS QUE NO HAY QUE VOLVER A INTENTAR

**1. Otra ronda de ajuste de parámetros sobre 2021-2026.** Néstor lo dijo
primero —«ese pozo ya se agotó»— y tiene razón. Esos 1.436 días ya se usaron
para ELEGIR la regla; volver a medir sobre ellos devuelve el mismo número por
construcción.

**2. Citar el +0,02 como confirmación.** Es el número con el que se eligió la
regla, salido de mirar veinte filas y quedarse con la que ganaba. **No es una
segunda muestra: es la misma.**

📌 Y un dato de Néstor que resultó inexacto, comprobado contra el log: dijo que
estirar el objetivo empeoraba «de forma consistente». En Swing va −0,08 /
−0,11 / **−0,05** / −0,11 / −0,36 — ruido con un derrumbe solo en 4×, y el 2×
es el mejor de los cinco. Donde sí tenía razón es en la ventana del barrido,
que es monótona (5→−0,18 … 30→−0,03).

## Lo que SÍ quedó en marcha: «ruptura de estructura sola», en la sombra

```
app/scripts/lib/preregistro-lss.mjs   el listón, fecha 2026-09-20 dentro
app/scripts/lib/lss-sombra.mjs        genera la señal de HOY
app/scripts/prueba-preregistro-lss.mjs   66 comprobaciones
```

Es el indicador **con sus tres señas de identidad quitadas**: sin barrido, sin
colchón, objetivo fijo 1:1, pivote 8. O sea una ruptura de estructura a secas.
Se llama `lss` en el historial porque de ahí viene, con el aviso escrito dentro
de que **eso ya no es el NFX-LSS** — llamarlo así sería una etiqueta
equivocada, y aquí está escrito que eso es un error de medición.

### ⚠️ Este preregistro es MÁS estricto que el de «comprar la caída»

Aquél se juzgaba con el histórico. **Éste no puede**, por lo de arriba. Por eso
`fuenteDelVeredicto` dice literalmente `'registro hacia adelante'` y el
histórico se guarda solo como promesa a comprobar — **incluido el dato incómodo
de que decaía** (+0,06 y −0,02). Si se borrara, nadie sabría que arrancó
cojeando.

Seis criterios, todos obligatorios, y el veredicto lo **calcula** `juzgar()`:
**≥150 operaciones reales** · gana con costes · **gana en las DOS mitades** ·
supera a la app en el mismo periodo · aguanta 0,5 de swap · ningún par >40 %.

⚠️ El mínimo de 150 va primero y no se ablanda: con 13 operaciones el margen
del peor caso es ±27 puntos y un 40 % y un 70 % son el mismo número.

### Las decisiones que no hay que ablandar

📌 **YA NO ES VERDAD (desde el PR #93, 2026-09-21).** Néstor cambió de idea y
pidió verla; hoy tiene su bloque en el Historial, con su aviso de que está en
observación y, desde el 2026-10-07, con cuántas operaciones lleva de las 150.
Lo de abajo se deja porque explica por qué nació escondida.

⚠️ **NO SE ENSEÑA EN NINGUNA PANTALLA**, tampoco «solo para mirar». Lo pidió
Néstor y es lo correcto: su estado es «en observación», y una regla sin validar
puesta en una pantalla se lee como validada por el hecho de estar ahí. **Sí
sale en el log del vigía** — la lección del 2026-09-07 resuelta por el lado que
no engaña a ningún usuario.

⚠️ **SOLO SE ANOTA LA SEÑAL DE LA ÚLTIMA VELA.** Sin eso, la primera corrida
metería años de señales viejas fechadas como si fueran de hoy y envenenaría el
historial sin dar ningún error.

⚠️⚠️ **VA DENTRO DE UN `try`, y ésta es la decisión de fondo.** `setupsLSS`
revienta si le faltan velas, y eso está bien dentro de la función. Pero arriba
las consecuencias no son simétricas: sin capturar, **muere el vigía entero y el
historial de la app —lo único irrecuperable— pierde el día**. Capturado, lo que
se pierde es un día de un experimento sin validar. Y no se pierde en silencio:
el fallo se grita en el log.

### Cuánto hay que esperar

**~12 meses.** El histórico da 12,7 señales/mes; 150 operaciones son ~11,8
meses más unas semanas para que resuelvan las últimas.

| a los… | ops | margen | qué se puede decir |
|---|---:|---:|---|
| 1 mes | 13 | ±27 | nada |
| 3 meses | 38 | ±16 | solo una catástrofe |
| 6 meses | 76 | ±11 | empieza a significar algo |
| **12 meses** | **152** | **±8** | el listón |

⚠️ **El ritmo real puede salir por debajo.** El vigía solo anota una señal
cuando es NUEVA para ese par y lado; si el mismo par rompe dos días seguidos,
el segundo no se cuenta. El banco contaba todas. Se verá en las primeras
semanas.

⚠️ **Y M15 no se toca hasta que esto pase el registro.** Lo pidió Néstor y es
lo correcto: gastar 112 créditos en una versión que ya se sabe que pierde es
tirar créditos.

---

## Las lecciones de estos tres días

### ⚠️ `barridoSwap` NO devuelve lo mismo en las dos apps

| | Swing | Intradía |
|---|---|---|
| devuelve | `mediana`, `media` | `cruzaron`, `mediaNoches` |
| por qué | cada vela ES un día: las noches salen de la duración | se cuentan por los cortes reales de las 22:00 UTC |

Una operación de 6 horas abierta a las 20:00 cruza el corte; una de 20 horas
abierta a las 23:00 no cruza ninguno. **Copiar esa línea de la app hermana no
es un descuido de escritura: es traerse una suposición sobre el mercado que
allí es falsa.**

Tumbó **dos tablas el mismo día** en el último bloque, con los créditos ya
gastados: 112 en el M15 y 28 en el banco.

📌 **Y la comprobación que escribí para cazarlo miraba UN SOLO archivo**, así
que no vio la segunda. Ahora recorre todos los guiones que llaman a
`barridoSwap`. **Un error recién cometido en un sitio es el que se va a cometer
en el de al lado.**

### 📌 A los PRIMOS no los vigila nadie, y ahí se acumulan las cosas

`resumir` de Swing no tenía cubo para el tipo nuevo, así que los resultados no
habrían caído en NINGÚN desglose. **Quinta vez que muerde ese fallo.**

Y el motivo de fondo: **Intradía ya lo había arreglado el 2026-09-16** con un
cajón de `otros`, y a Swing nunca llegó porque `historialCalc.js` es PRIMO.
`gemelos.mjs` vigila los idénticos; a los primos no los vigila nadie.

Swing ya tiene el cajón, con comprobación de que un tipo que nadie ha inventado
**aparece** ahí en vez de desaparecer.

### 📌 Tres tropiezos míos, todos en las PRUEBAS y no en el código

1. **Mercado inventado demasiado liso**: con pivote 8 daba CERO señales, así que
   la prueba habría pasado comparando listas vacías. Es el fallo que ya está
   documentado en `prueba-barrido-publicado.mjs`. Se arregló con paseo
   aleatorio y una vela final que fuerza la ruptura.
2. **Identificar señales por su PRECIO** en vez de por su índice: falló por una
   coincidencia de coma flotante. Lo que identifica una señal es el índice.
3. **Un daño de prueba que hacía REVENTAR el guion** en vez de hacerle pasar la
   comprobación: no medía lo que yo quería. Es la regla de siempre —**antes de
   concluir que una comprobación no muerde, comprobar que el daño se hizo**— y
   sigue costando.

### 📌 Un fallo mío del que salió una convención

Al fusionar **solo la mitad de Intradía** de un cambio emparejado, la
comprobación de gemelos en `main` se puso roja. Era predecible y está escrito
en este archivo desde el 2026-09-04. **Un cambio emparejado se fusiona ENTERO,
las dos mitades seguidas**, o `main` queda en rojo hasta que llegue la otra.

### 📌 Y una referencia de git que engaña

Tras fusionar, `git` enseñaba la rama de Intradía apuntando a un commit de
hace semanas, con 43 archivos de diferencia contra `main`. **No se había
perdido nada**: en ese repositorio `git fetch` está configurado para traerse
**solo `main`**, así que la referencia local de la rama de trabajo llevaba
semanas sin actualizarse. `git ls-remote` es el que dice la verdad. Es la misma
lección de siempre: **antes de creer que algo se rompió, comprobar que la
herramienta con la que miras está diciendo la verdad.**

---

# A los PRIMOS no los vigilaba nadie, y ya se cerró (2026-09-21)

Néstor preguntó si el NFX-LSS y `barridoSwap` habían quedado bajo la vigilancia
de `gemelos.mjs`, **porque si no, un arreglo en una app podría no llegar a la
otra sin que nadie se entere**. La respuesta corta es que sí, pero comprobarlo
destapó dos agujeros reales.

## Lo que ya estaba bien

| archivo | dónde | qué significa |
|---|---|---|
| `src/lib/lss.js` · `scripts/prueba-lss.mjs` | **GEMELOS** | se comparan byte a byte en cada push, cada PR y a diario |
| `scripts/lib/backtest-nucleo.mjs` (donde vive `barridoSwap`) | PRIMO con motivo | deben diferir |
| `scripts/lib/lss-banco.mjs` · `prueba-lss-banco.mjs` · `costes.mjs` | PRIMOS con motivo | ídem |

📌 **Y lo que de verdad contesta su preocupación:** el registro en la sombra del
LSS **corre SOLO en Swing** — comprobado, en Intradía no existe `lss-sombra.mjs`
ni una sola llamada a `setupsLSS`. No hay una mitad de la que separarse, así que
una divergencia entre apps **no podía invalidar en silencio** lo acumulado.

## ⚠️ La distinción que hay que tener clarísima

- **GEMELO = lo vigila una máquina.** Si se arregla en una app y no en la otra,
  el workflow se pone rojo ese día.
- **PRIMO = solo está documentado.** Nadie compara nada. Es la explicación, no
  el guardia.

## Agujero 1: el guardia de `barridoSwap` existía SOLO en Intradía

El que lee todos los guiones como texto y falla si alguno usa los nombres de
campo de la app hermana **se escribió solo allá**. Swing se quedó sin él. Ya
tiene el suyo, espejado (allí se prohíben `mediana`/`media`, aquí
`cruzaron`/`mediaNoches`). Swing estaba limpio; lo que faltaba era el guardia.

## Agujero 2: nada detectaba un archivo duplicado fuera de las DOS listas

Es el que cierra el hueco de verdad. La comprobación solo miraba lo que alguien
**se acordó** de apuntar. Un archivo creado mañana en las dos apps —el caso
normal al portar algo— caía fuera y nadie decía nada: ni se comprobaba que
siguieran iguales, ni quedaba escrito por qué diferían.

Ahora `prueba-gemelos.mjs` recorre las dos apps y **falla** (salida 1) si
encuentra uno sin clasificar, con guarda para no pasar en verde si el recorrido
se rompe. Eran **3**, ya en PRIMOS con su motivo: `Splash.jsx` (recortes
distintos de la misma ilustración), `vite.config.js` (manifest y `base` de cada
app) y `push/pausa.js` (la decisión es la misma, la **evidencia** no).

Y `scripts/prueba-gemelos.mjs` pasa a ser **GEMELO (59)**: era idéntico por
costumbre, no porque nadie lo exigiera, y es el archivo que decide con qué
rasero vigila cada repositorio.

📌 **Un falso hallazgo mío, por si sirve de aviso:** la primera medición dio
«23 archivos sin clasificar». Era falsa — mi comparación no respetaba los
comodines de PRIMOS (`textos/*.js`, `prueba-*.mjs`). Con ellos son 3. **Casi
reporto veinte problemas inventados por no leer bien mi propia lista.**

⚠️ Y una ventana que conviene conocer: **entre que se fusiona una mitad de un
cambio emparejado y la otra, `main` contra `main` está genuinamente en rojo.**
Aquí duró segundos porque se fusionaron seguidas. Es otra razón para no dejar
nunca una mitad sin fusionar.

---

# El objetivo queda más cerca que el stop en 22 de cada 25 señales (2026-09-21)

Néstor leyó el reporte del día y preguntó: **«veo en las apps que arriesgan más
que el objetivo, ¿acaso no se puede corregir?»**. Los dos setups de ese día
venían a 1:0.8 y 1:0.4.

**No es una impresión.** Contadas las 25 señales que la app lleva registradas
(2026-08-09 a 2026-09-16, 17 días con señal):

| | |
|---|---:|
| señales con el objetivo MÁS CERCA que el stop | **22 de 25 (88 %)** |
| R/B mediano | **0,71** |
| llegaron a 1:1.5 y despertaron el celular | **1** |
| el mayor de todos | 1,73 |

## Por qué sale así — el mecanismo, que NO es un error

```js
sl: compra ? p.lo10 - 0.5 * p.atrAbs : p.hi10 + 0.5 * p.atrAbs
tp: compra ? Math.max(p.hi20, p.c + 2 * p.atrAbs) : Math.min(p.lo20, p.c - 2 * p.atrAbs)
```

El stop se ancla al **mínimo de 10 días** más medio ATR de colchón; el objetivo
es el **máximo de 20 días o 2 ATR**, lo que quede más lejos.

📌 **La app compra lo que YA está fuerte.** Un par que lleva días subiendo deja
su mínimo de 10 días muy atrás —o sea, el stop se aleja— mientras el objetivo
sigue topado en 2 ATR. **Cuanto mejor ha ido la subida, peor sale la relación.**
Es la consecuencia aritmética de la estrategia, no un fallo de cálculo.

## ⚠️⚠️ SÍ SE PUEDE CAMBIAR, Y ESTÁ MEDIDO: TODO LO DEMÁS SALE PEOR

La rejilla completa del 2026-08-25 —12 combinaciones de stop y objetivo sobre
los mismos días, mismos pares, con costes— sigue siendo la respuesta:

- **Las doce pierden**, y las doce se quedan por debajo de su acierto de
  equilibrio.
- **La mejor de las doce (−0,04) es PEOR que la geometría que la app ya usa
  (−0,03).**
- Y las filas con el objetivo a 1,5 veces el riesgo —que es justo «arreglarlo»—
  dan **38 % de acierto y −0,07**, necesitando 40 % para empatar.

Mover el stop y el objetivo **reparte el resultado entre acierto y tamaño; no
crea ventaja donde no la hay.** Sigue en pie lo escrito el 2026-08-25: **no
volver a proponer «ajustar el stop» o «alargar el objetivo» para Swing.**

## Pero la pregunta destapa algo DISTINTO que sí sigue abierto

Son dos preguntas y solo una está cerrada:

| | estado |
|---|---|
| (a) ¿mover el stop/objetivo hace que la app gane? | **CERRADA: no.** Rejilla de 12 |
| (b) ¿sirve de algo una app cuyo celular suena 1 de cada 25? | **ABIERTA** |

La (b) estaba anotada como pregunta abierta desde el 2026-08-09 —«si se repite
que la app encuentra señales y ninguna llega a 1.5, nunca sonará el celular»—
y **hoy ya tiene número: 1 de 25.**

⚠️ **Y la salida fácil es la trampa.** Bajar el umbral de 1.5 haría sonar el
celular, y haría sonarlo con setups que están medidos perdiendo. El filtro no
está roto: está diciendo la verdad sobre un sistema que mide −0,03. **Un celular
que suena más no es una app mejor.**

📌 Lo honesto, y es lo que sostiene todo el argumento de venta del proyecto:
el silencio del celular ES la información. Lo que hay que resolver no es la
geometría —eso está medido— sino encontrar una regla de ENTRADA con ventaja.
Que es exactamente para lo que corren las tres de la sombra.

---

# El marco de análisis de Néstor, contrastado con el código (2026-09-21)

Néstor trajo un marco de análisis «maduro» (estructura por acción del precio →
contexto → indicadores como filtro) y pidió saber **qué de eso hace la app y
qué no**. Se contestó con el código delante, no de memoria.

## Lo que la app decide HOY, literalmente

```
diferencia de fuerza entre las dos divisas > umbral
  Y  precio por encima de su EMA20        (TENDENCIA_MIN = 'media')
  Y  filtro RSI          ← RSI_MAX = null        APAGADO
  Y  filtro confluencia  ← CONFLUENCIA_MIN = null APAGADO
→ los 5 mejores por lado
→ y SOLO ENTONCES los niveles: stop en lo10 − ½ATR, objetivo en max(hi20, c+2ATR)
```

## El mapeo, punto por punto

| su punto | estado real |
|---|---|
| Máximos/mínimos crecientes · estructura | ❌ **NO.** La app lee **precio contra una media**, que no es estructura |
| Soportes y resistencias | ⚠️ sí, pero **solo ponen los niveles; no deciden la entrada** |
| Nivel clave | ⚠️ ídem |
| **Liquidez** | ✅ **MEDIDO Y FALLÓ AL REVÉS** (ver abajo) |
| Retrocesos | ❌ en Swing · ✅ en Intradía (sombra) |
| RSI como filtro | ✅ medido → **apagado en Swing**, encendido en Intradía |
| Medias para dirección | ✅ **la única condición técnica viva** |
| ATR para stops | ✅ exactamente así |

📌 **Y algo que su marco NO menciona y es el motor principal de la app:** la
**fuerza relativa entre divisas**. La app no entra por «zona relevante» sino
por diferencial de fuerza.

## ⚠️ La app ya está del lado ✅ de su propia distinción, y aun así pierde

Él lo resumió bien: ❌ «compro porque el RSI está sobrevendido» contra
✅ «compro porque el precio reacciona en zona relevante dentro de una tendencia».

**La app no puede cometer el error ❌ ni queriendo**: el RSI está apagado y no
participa en la decisión. Hace tres cosas de su lista bien hechas —medias para
dirección, ATR para stops, niveles reales para salidas— **y mide −0,03 por
unidad de riesgo.**

📌 **Eso no invalida su marco. Invalida algo más útil de saber: un método
correcto no garantiza ventaja.** Se puede analizar con madurez, sin cometer
ningún error de principiante, y no ganar dinero. Es la razón de ser de todo el
banco de pruebas.

## El único hueco real era el punto 1, y ya está corriendo

La «ruptura de estructura sola» que arrancó en la sombra el 2026-09-20 **ES
literalmente su punto 1** (pivotes, BOS/CHoCH). No es casualidad: su indicador
del concurso iba por ahí. Seis de los siete elementos ya estaban.

---

# ⚠️ HALLAZGO: el objetivo 1:2 NUNCA se midió sobre la ruptura sola (2026-09-21)

Néstor contó que otra plataforma, alimentada con capturas de la app, le dio
**5 señales con geometría 1:2** que van en positivo, y preguntó si no habría
que cambiar la app —«siempre arriesgando menos de lo que podríamos ganar y
nuestra app hace lo contrario»—.

Al ir a contestar con la rejilla ya medida apareció esto, comprobado en
`backtest.mjs`:

```js
const BASE = { swingLen: 8, sweepWindow: 15, rr: 3 }   // exigirSweep por defecto = TRUE
for (const r of [1, 1.5, 2, 3, 4])
  linea(`objetivo ${r}× el riesgo`, correrLSS({ ...BASE, rr: r }))
```

**El barrido de objetivos corrió con el barrido de liquidez EXIGIDO**, o sea
sobre la versión del indicador que mide −0,08 y de la que ya se sabe que
selecciona las PEORES señales (−0,08 con barrido contra +0,05 sin él).

⚠️ **Por tanto: el objetivo 1:2 sobre la RUPTURA SOLA —la que corre hoy en la
sombra— es una casilla en blanco.** Nunca se midió. Y no es una casilla
cualquiera: es exactamente la que Néstor lleva meses pidiendo.

## Lo que SÍ está medido y no hay que confundir

La rejilla del 2026-08-25 midió 1:2 **sobre las señales de la app**, y pierde
en las tres variantes de stop (−0,09 · −0,07 · −0,12), con 30-31 % de acierto
contra el 33 % que hace falta para empatar. **Eso cierra «poner 1:2 en la app
tal cual». No cierra «1:2 sobre una entrada distinta».**

## ⚠️ Las dos cosas que hay que decirle sobre sus 5 señales

1. **Cinco operaciones no distinguen nada.** El margen del peor caso con n=5 es
   **±44 puntos**. Es el mismo caso que su 89 % sobre 9 operaciones del
   2026-08-25, y que el 0 de 5 de «comprar la caída» que hoy va 0 de 11.
2. 📌 **Y una trampa propia del 1:2 que no es obvia: una operación ABIERTA en
   ganancia no es una ganancia.** Con objetivo al doble del riesgo, casi todas
   las operaciones pasan por una ganancia pequeña de camino al stop. Un sistema
   1:2 **está diseñado para perder la mayoría de las veces**; que varias estén
   en verde ahora mismo es lo que se espera tanto si funciona como si no.

⚠️ **Y el 1:2 no es una propiedad de una buena señal: es una DECISIÓN sobre
dónde poner el objetivo.** Cualquier sistema puede ponerse a 1:2. Lo que
decide es si el precio llega hasta ahí suficientes veces.

---

# El NFX-LSS y la «ruptura de estructura»: son el mismo motor (2026-09-22)

Néstor pidió que se le explicara qué mide cada uno, dónde están los resultados
de su indicador y si son lo mismo. Y después las tres preguntas que dan título
a la mitad de abajo. Esto queda escrito porque **la respuesta a una de ellas
destapó un fallo real**.

## La diferencia cabe en una línea

Los dos salen de `src/lib/lss.js` (GEMELO). El motor es uno solo:

1. **Pivote** — un máximo (o mínimo) con 8 velas a cada lado que no lo superan.
   Se confirma 8 velas después, así que **nunca se dibuja en la vela de hoy**.
2. **Ruptura** — el precio **CIERRA** por encima del último pivote alto (o por
   debajo del bajo). Cerrar, no tocar: una mecha que asoma y vuelve no cuenta.
3. **BOS / CHoCH** — si la ruptura va a favor de la tendencia anterior es
   continuación (BOS); si va en contra, es giro (CHoCH).
4. **Barrido (⚡)** — antes de romper, el precio perforó el pivote contrario
   **y cerró de vuelta dentro**. Es la «cacería de stops».

| | el NFX-LSS de Néstor | la «ruptura de estructura» en la sombra |
|---|---|---|
| pivotes | ✅ | ✅ |
| ruptura por cierre | ✅ | ✅ |
| BOS / CHoCH | ✅ | ✅ |
| **exige barrido ⚡** | **SÍ** | **NO** |
| stop | en la mecha barrida, + colchón de ATR | en el pivote, sin colchón |
| objetivo | por estructura contraria | **fijo a 1× el riesgo** |

> **Toda señal del NFX-LSS es una ruptura de estructura. Solo 1 de cada 4
> rupturas llega a ser señal del NFX-LSS** (197 de 792 en el histórico).

## Dónde están los resultados del NFX-LSS, que era la otra pregunta

**Backtest sí, en tres tablas** (Swing −0,08 · Intradía H1 −0,14 · M15 −0,16).
**Registro real hacia adelante: CERO**, y no por descuido: lo que el vigía
anota es la ruptura sola, no el indicador. Su versión entera **nunca se
encendió en ninguna app**, así que no tiene ni una operación real.

---

# Las tres preguntas de Néstor sobre el barrido (2026-09-22)

> «¿por qué el barrido marca las peores y no las mejores? ¿o por qué no marca
> las dos para verlas, o hay algo positivo en esas marcas? ¿por qué no seguimos
> las mejores?»

## 1. ¿Por qué marca las peores? — **no se sabe, y decirlo es la respuesta**

Lo medido:

| | ops | acierto | por 1R |
|---|---:|---:|---:|
| rupturas **CON** ⚡ (= su NFX-LSS) | 197 | 47 % | **−0,08** |
| rupturas **SIN** ⚡ | 595 | 53 % | **+0,05** |

Eso dice **QUE** pasa. **No dice POR QUÉ**, y en este proyecto hay siete casos
escritos de un mecanismo convincente que resultó falso al medirlo. Así que la
hipótesis va marcada como hipótesis y nada más se apoya en ella:

> *Hipótesis, sin medir:* exigir barrido obliga a esperar un amago previo, así
> que la ruptura llega con parte del movimiento ya gastado; y el stop se coloca
> **en la mecha que el mercado acaba de demostrar que va a buscar**.

⚠️ **No convertir esa hipótesis en una regla.** Si algún día se quiere usar,
se mide primero con su listón escrito antes.

## 2. ¿Por qué no marcar las dos para verlas? — **se marcan, y NO llegaban**

`lss-sombra.mjs` calcula `huboSweep` en cada señal y su comentario dice que
queda «anotado desde el primer día». **Era falso.** La línea que el vigía
escribe en `senales.jsonl` **enumera sus campos**, y `huboSweep` no estaba: se
calculaba y se tiraba. Nada fallaba.

📌 **Es el mismo fallo de familia que este archivo colecciona** —una lista que
enumera lo que conoce se traga en silencio lo que venga después— pero por una
cara nueva: hasta hoy había mordido en cubos de RESUMEN (`esSombra`,
`ventasPausadas`, `esDeLaApp`, `filasOtras`, la regla de Firestore). Aquí mordía
en **lo que se escribe en el disco**, que es peor: un cubo mal repartido se
arregla releyendo el archivo; un campo que no se escribió **no se puede
recuperar nunca**.

✅ **Arreglado el 2026-09-22 con CERO señales `lss` anotadas** (81 líneas en el
historial, ninguna de ruptura), así que no se perdió ni una. `huboSweep` y
`evento` (BOS/CHoCH) viajan ya, con el mismo patrón condicional que `sombra`:
solo se escriben cuando existen, así que las 81 líneas viejas se siguen
leyendo igual y no hubo que reescribir nada.

⚠️ **A propósito NO se escriben a pelo.** Poner `huboSweep: null` en las
señales de la app y de las otras dos reglas de sombra —que no tienen ese
concepto— dejaría un campo vacío que algún día se leería como «no hubo
barrido» en vez de «aquí no aplica».

`prueba-vigia.mjs` bloque 13 lo vigila, con guarda para no quedarse en verde si
el bloque se mueve, y **comprobado que muerde** (quitar las dos líneas tumba 2,
con el daño verificado en el archivo antes de darlo por bueno).

## 3. ¿Hay algo positivo en esas marcas? — una cosa, y es la que vale

**No cambian ni una señal** (`exigirSweep` está apagado, y hay una comprobación
que lo exige) y **no se enseñan en ninguna pantalla**. Lo único que hacen es
dejar la pregunta **re-respondible con datos limpios**: dentro de ~12 meses, el
registro hacia adelante se podrá partir en «con ⚡» y «sin ⚡» y **el NFX-LSS
tendrá por fin un número real**, sin haberse enseñado nunca como señal viva.

📌 Es lo más barato que se puede hacer con una idea que el histórico rechaza:
anotar el dato y esperar. No cuesta un crédito ni una pantalla.

## 4. ¿Por qué no seguimos las mejores? — **se están siguiendo**

Las 595 sin ⚡ **SON** la regla que corre en la sombra desde el 2026-09-20. No
es que se hayan descartado: es exactamente lo que se eligió registrar.

⚠️ **Y por eso está en la sombra y no encendida**, que es la parte que no hay
que ablandar: ese +0,05 **decae entre mitades** (+0,10 → −0,02), y además es el
número **con el que se eligió la regla** — mirar veinte filas y quedarse con la
que gana no es una segunda muestra, es la misma. Por el listón de esta casa
—ganar en las DOS mitades— hoy no pasa.

**Lo único limpio será el registro hacia adelante**, y el listón está en
`preregistro-lss.mjs` con fecha anterior a la primera operación anotada:
≥150 operaciones reales · gana con costes · gana en las dos mitades · supera a
la app en el mismo periodo · aguanta 0,5 de swap · ningún par >40 %.

📌 **La respuesta corta a las cuatro preguntas juntas:** lo bueno ya se sigue,
lo malo ya no se exige, las dos clases ya se anotan, y lo que falta no es una
decisión más — es tiempo.

---

# El gráfico del detalle enseña el recorrido del día (2026-09-22). Solo Swing

Néstor preguntó si publicar los máximos y mínimos aportaría algo. Medirlo
destapó que **el número con el que se había decidido que no era falso**, y de
ahí salieron cuatro cosas más.

## 1. «Medio mega» eran 52,6 KB. Un factor de DIEZ

Medido sobre el `barrido.json` REAL de producción, con los decimales y las
magnitudes de cada par:

| | tamaño | contra hoy |
|---|---:|---:|
| **hoy publicado** | **11,3 KB** | — |
| + 20 días de máx/mín | 14,4 KB | **+3,1** |
| + 30 días | 15,7 KB | +4,5 |
| + los 300 completos | 52,6 KB | +41,4 |

⚠️ Y yo se lo repetí a Néstor en el chat como si estuviera medido. **No lo
estaba: lo leí en la memoria y lo di por bueno.** El número inflado bloqueó una
decisión durante mes y medio — con medio mega ni se discute.

📌 **Y Néstor preguntó lo que había que preguntar: «¿eso es consumo de
llamadas?».** NO. Los KB son datos móviles del suscriptor; los créditos los
gasta el vigía al pedir velas, y **ése no sube ni uno**: ya se baja los 300
extremos cada día y los tiraba antes de publicar. Las dos cosas se confunden
solas y conviene tenerlo escrito.

## 2. Un comentario llevaba mes y medio impidiendo una mejora

`SetupDetalle.jsx` decía: «A propósito NO dibuja velas: la fuente (tasas del
BCE) entrega un solo cierre por día». **Verdad hasta el 2026-08-09**, cuando
Swing pasó a velas diarias reales de Twelve Data.

Es el patrón de siempre —**al cambiar algo, mirar también quién lo NOMBRA**—
por su cara más cara: la frase vieja no solo describía mal, **impedía** que
alguien lo intentara.

## ⚠️ 3. Pero NO son velas, y estuve a punto de colarlo

`velas.mjs` solo guarda `c`, `h` y `l` — **no hay apertura**, comprobado en el
código. Dibujar cuerpos obligaría a inventársela (lo habitual sería usar el
cierre anterior, que en Forex **casi** coincide, y «casi» es justo lo que aquí
no vale).

Así que son **barras de máximo-mínimo**: enseñan dónde llegó el precio y desde
dónde lo devolvieron, sin afirmar un dato que no tenemos. **El comentario viejo
tenía razón en el fondo y se había quedado viejo solo en el motivo**, así que
el miedo que expresaba se conserva: si el barrido dejara de traer los extremos,
se vuelve a la línea.

## 4. El pie del gráfico decía «cierres · sin velas» — y se volvió falso

En los 13 idiomas a la vez, el mismo día, por mi propio cambio. **Lo cazó la
captura del navegador**, no el build ni las 28 pruebas. Ahora lo elige
`hayRango`: con rango dice «máx · mín · cierre»; sin él, la verdad de antes.

📌 Es la lección de esta misma tarea aplicándose a sí misma en menos de una
hora. **Nadie mira un pie de gráfico al cambiar un gráfico.**

## ⚠️ 5. El fallo que MÁS importa: con `NaN` dibujaba mechas de altura cero

El banco de pruebas le pasó extremos rotos y el gráfico **no dio ningún
error**: pintó las 20 mechas planas, todas a la misma altura. Eso se lee como
«el precio no se movió en veinte días» — una afirmación falsa sobre el mercado,
perfectamente creíble y sin una sola señal de que algo vaya mal.

`hayRango` exige ahora `Number.isFinite` en los 40 valores, no solo que las
listas estén y midan lo mismo.

## Y la prueba que Swing NO TENÍA

```
app/scripts/lib/barrido-publicado.mjs    extraído de `vigia.mjs`   PRIMO
app/scripts/prueba-barrido-publicado.mjs  la prueba que faltaba
```

Al ir a probar el cambio se buscó el guardia que esta memoria describe con
detalle… **y en Swing no existía**. Solo en Intradía, desde el 2026-09-02. O
sea que Swing llevaba **desde el 2026-08-09 publicando sin una sola
comprobación**.

El motivo era estructural: la lógica vivía EN LÍNEA dentro de `vigia.mjs`, sin
forma de importarla sin red ni créditos. Extraerla es lo que la hace probable.

⚠️ **Y el agujero de vigilancia es nuevo y conviene tenerlo claro:** el detector
de duplicados sin clasificar (2026-09-21) solo mira lo que está en las DOS
apps. **Un archivo que falta ENTERO en una de ellas es invisible para él.**

## 📌 TRES fallos míos en el banco de pruebas, ninguno en la app

Los tres se presentaron como «la app está rota» y los tres eran del banco:

1. **El precio del par es `q / b`, no `b / q`** (`px = serie[q] / serie[b]`).
2. **El dólar vale 1 y punto**: `computarBarrido` hace `c === 'USD' ? 1 : …`,
   o sea que IGNORA lo que traiga `rates[d].USD`. Un mercado inventado que haga
   oscilar el dólar desajusta cierres y extremos menos de un 1 % — creíble.
3. **`atr`/`precio` son nombres de `derivarVista`**, no del par crudo
   publicado, que usa `atrPct`, `atrAbs` y `c`. Con los nombres malos salió
   `NaN`… que es justo lo que destapó el fallo nº 5. Un error mío encontró un
   fallo real.

**Antes de creer que la app está rota, comprobar que el banco mide lo que dice
medir.** Van seis o siete veces.

## 📌 Y mi comprobación de dirección salió burda por SEXTA vez

Marcó como error `RSI 65`, `ATR 0.56%` y `EUR 4.5 vs NZD 0.0` — números dentro
de frases traducidas, que en árabe **se leen bien** porque los números son LTR
por naturaleza. La captura lo desmintió.

Lo que sí estaba mal y se arregló: el código del par, `1 : 0.8`, los valores de
los niveles y las notas de pips. Regla de siempre: **`dir="ltr"` solo en lo que
NO es idioma.**

## Cómo se verificó

28 pruebas sin internet, lint, build, los 59 gemelos idénticos. **Comprobado
que la prueba nueva MUERDE**, con el daño verificado en el archivo antes de
darlo por bueno: poner los cierres como extremos tumba 2 · desalinear los
largos tumba 1 y nombra los pares.

Y en **Chromium a 390 px** con el barrido real de producción, en español,
árabe y con un barrido viejo sin extremos: 20 mechas con altura, cero
desplazamiento lateral, cero errores de consola, y la caída a la línea cuando
no hay datos.

📌 **Mirar la captura ampliada pagó otra vez:** la primera versión pintaba
además una marca horizontal en cada cierre y **no se veía ninguna** — la línea
verde pasa exactamente por ahí. Eran veinte elementos invisibles. Quitados.

---

# Las apps contra el mercado: la comparación, explicada para suscriptores (2026-09-29)

Néstor pidió dos cosas el 2026-09-29: un análisis propio de los 5 mejores pares
tomando los datos crudos de las dos apps (**sin usar sus señales ni ninguno de
los experimentos**), y **una comparación de eso contra lo que dicen las fuentes
del mercado**. Después pidió guardar la explicación para los suscriptores.

Va con las siete del mismo tipo —el volumen, TradingView, la correlación, el
swap, la actividad, el margen de error y Historial contra Diario— y es, de
todas, **la única que se puede verificar desde fuera**: cualquiera puede abrir
las mismas fuentes y comprobar los números.

## El texto

> **¿Los datos de esta app coinciden con los del mercado de verdad?**
>
> Lo comprobamos de frente el 29 de septiembre de 2026, y lo contamos con los
> números delante.
>
> Tomamos lo que la app calcula por su cuenta y lo pusimos al lado de lo que
> publicaban ese día las mesas de análisis (MUFG, ING, NAB, Wells Fargo,
> FXStreet, DailyForex). **Siete puntos, siete coincidencias:**
>
> | | lo que dice la app | lo que decían fuera |
> |---|---|---|
> | Dólar | fuerza **10,0 de 10** | DXY sobre 101, rendimientos al alza, Fed subiendo |
> | EUR/USD | soporte de 20 días en **1,1353** | «mínimos de varias semanas cerca de **1,1350**» |
> | USD/JPY | máximo de 20 días **159,0292** | máximo reciente **159,03** (MUFG) |
> | AUD/USD | mínimo de 20 días **0,7004** | «desafiando la contención de **0,7000**» |
> | AUD/USD RSI | **31** | **34** |
> | USD/CAD | resistencia de 20 días **1,4178** | «el nivel crucial de **1,42**, ahí esperaría resistencia» |
> | CAD | fuerza 0,8/10, fondos 15 % cortos | banco central en pausa, guerra comercial |
>
> Dos de esos números coinciden **al segundo decimal**. No es que se parezcan:
> es el mismo mercado medido por dos caminos independientes.
>
> **Y hubo una discrepancia, que también te contamos:** la media de 20 días de
> AUD/USD. La app decía 0,7081 y una de las fuentes 0,7100 — diecinueve pips,
> probablemente media exponencial contra simple. No cambió ninguna conclusión,
> pero cuando dos fuentes discrepan **el stop va del lado seguro**, y así se
> hizo.
>
> ### ⚠️ Y ahora lo que esto NO significa, que es la parte que casi nadie te dice
>
> Que los datos coincidan quiere decir que la app **mide bien**. No quiere
> decir que **acierte al operar**. Son dos cosas distintas:
>
> > Un termómetro que coincide con todos los demás termómetros es un buen
> > termómetro. **Eso no quiere decir que sepa si va a llover.**
>
> Esta app mide el mercado igual de bien que cualquiera. Y su propio banco de
> pruebas, sobre cinco años de mercado real y con los costes descontados, mide
> que **decidir con esos datos pierde**: unos 3 centavos por cada dólar
> arriesgado en la app de swing, unos 10 en la de intradía. Esos números están
> en la pantalla de mediciones, dentro de la app.
>
> Medir bien es **necesario** para que algún día haya una ventaja. No es
> suficiente. Quien te venda lo primero como si fuera lo segundo te está
> vendiendo humo.
>
> ### Lo que la app tiene y las fuentes de fuera no
>
> Tres cosas concretas, y ninguna aparece en un artículo de análisis:
>
> · **El ranking de fuerza de las 8 divisas en una sola tabla.** Ese día el
>   franco suizo estaba en 0,0 de 10 —el más débil de los ocho— y **no salió
>   en ninguna de las fuentes consultadas**. Fue la base de dos de las cinco
>   ideas del análisis.
> · **El spread REAL de tu bróker, en vivo.** Ese día EUR/USD costaba 0,8 pips
>   y EUR/NZD 3,3: **cuatro veces más**. Eso decide si una operación vale la
>   pena, y ninguna web lo sabe porque depende de tu cuenta.
> · **La correlación medida entre pares.** Es lo que reveló que las cinco ideas
>   del análisis eran, en el fondo, **una sola apuesta al dólar expresada cinco
>   veces**. Ningún analista externo puede decirte eso, porque no sabe qué más
>   tienes abierto.
>
> ### Y una observación que no está en ningún lado por separado
>
> Ese día el franco suizo era la divisa más débil de las ocho **justo cuando
> había tensión geopolítica que debería fortalecerlo** — es la moneda refugio
> de manual. No lo estaba. Con su tasa en 0 % contra 3,875 % del dólar, el
> carry le estaba ganando al refugio.
>
> Eso no sale de la app sola ni de los artículos solos. Sale de cruzarlos.

## ⚠️ Lo que este día corrigió, y es un error mío que vale escribir

En el informe que se le entregó a Néstor puse una tabla de «dónde las apps son
CIEGAS», y la primera fila decía que el calendario da el dato anterior pero
**no** el pronóstico del mercado, y que por eso la app «no puede saber» que se
esperaba el RBA en 4,60 %.

**Era falso por partida doble.** El feed de ForexFactory trae `forecast`,
`normalizarEvento` lo guarda como `f`, el archivo publicado lo lleva en 21 de
sus 30 eventos —incluido `Cash Rate previsto 4,60 % · anterior 4,35 %`— y
`Calendario.jsx` **lo pinta en pantalla** (línea 222).

📌 **Y el mecanismo del error es el que este archivo lleva meses coleccionando:**
al extraer el calendario para analizarlo, mi propio comando imprimía `prev=` y
**no imprimía el campo del pronóstico**. Miré los datos a través de un filtro
que escondía justo lo que buscaba — literalmente lo mismo que pasó con
`PARECE_DIVISA` en la sonda del COT, que tapó el contrato que se estaba
buscando.

**Antes de afirmar que un dato no existe, imprimir la fila entera.**

## Los huecos que SÍ son reales, y cuáles se pueden cerrar

De las seis filas de aquella tabla, una era falsa (arriba) y las otras cinco se
reparten así:

| hueco | ¿se puede cerrar? | cómo |
|---|---|---|
| Tendencia de las tasas, no solo el nivel | **sí, gratis** | los datos ya están guardados: el USD pasó de 3,625 % el 2026-09-09 a 3,875 %. Enseñar el cambio no pide ninguna fuente nueva |
| Otros activos (oro, petróleo) | **sí, barato** | misma fuente que ya se usa; ~2 créditos más por corrida de los 800 |
| El COT en percentil | **sí, gratis** | «+19,2 % en AUD» dice poco; «la posición más larga en N meses» dice algo. El histórico ya se baja |
| Riesgo de intervención de un banco central | **no** | es texto, no números |
| Geopolítica | **no** | ídem |

⚠️ **Todo eso sería INFORMACIÓN, no filtros: no apagaría ni una señal.** Esa
distinción es la que decide si hace falta medirlo antes. Un filtro («no operar
dos horas antes de la Fed») va al banco de pruebas con su listón escrito antes
— y van **siete familias de filtros medidas y siete fallando**.

⚠️ Y sobre leer noticias con una máquina: se puede, pero es meter un
intérprete que se equivoca **en silencio** dentro de una app cuyo argumento
entero es no afirmar más de lo que se puede demostrar. No se hace sin decidirlo
a conciencia.

---

# Las apps dejan de estar ciegas donde se puede (2026-09-29)

Néstor, sobre la tabla de «dónde las apps son ciegas»: **«¿por qué no hacemos
algo para que ya no estén ciegas?»**. De las seis filas de aquella tabla:

| fila | qué pasó |
|---|---|
| el pronóstico del calendario | **era un error mío.** Ya lo trae y ya lo pinta |
| riesgo de intervención de un banco central | **texto, no números.** No se cierra |
| geopolítica | ídem |
| **tendencia de las tasas** | ✅ **hecho**, gratis, en las dos apps |
| **el COT en percentil** | ✅ **hecho**, gratis, solo Swing |
| **oro y petróleo** | ⚠️ **el oro sí; el petróleo NO** — ver abajo |

## La sonda primero, y contestó tres cosas de las que dos eran trampas

`app/scripts/sonda-huecos.mjs` + su workflow a mano. Los tres hosts están
**bloqueados** desde el entorno donde se programa —comprobado con `curl`, no
supuesto: `CONNECT tunnel failed, response 403` en `stats.bis.org`,
`publicreporting.cftc.gov` y `api.twelvedata.com`—, así que desde allí no se
puede ver ni si responden. Mismo camino que el calendario, las tasas, el COT y
el sentimiento.

### ⚠️⚠️ TRAMPA 1: el BIS publica filas con `OBS_VALUE` VACÍO

De 1000 observaciones, Nueva Zelanda trae **283 huecos** y Canadá 122. Contar
los escalones sin quitarlos convierte cada hueco en DOS cambios de tasa:

```
2026-09-07: 2.75  →  2026-09-12: (vacío)  →  2026-09-14: 2.75
```

Nueva Zelanda salía con **294 cambios** en vez de 12.

📌 Y el daño no habría sido un número raro en un log. Al romperlo a propósito
para comprobar que la prueba muerde salió lo peor: en el Reino Unido el hueco
entraba como 0, así que el último escalón pasaba de `4 → 3.75` a `0 → 3.75` y
**la pantalla habría dicho que el Banco de Inglaterra SUBIÓ su tasa cuando la
bajó.** Un dato correcto sobre algo distinto de lo que uno cree medir, otra vez.

### ⚠️⚠️ TRAMPA 2: `CL` y `GOLD` de Twelve Data no son petróleo ni oro

Tres símbolos respondieron 200 con cinco velas perfectamente válidas:

| símbolo | precio | `type` | qué es de verdad |
|---|---:|---|---|
| **XAU/USD** | 4131,58 | Precious Metal | ✅ **oro de verdad** |
| CL | 86,52 | Common Stock (NYSE) | una acción |
| GOLD | 42,85 | Common Stock (NYSE) | una acción |
| WTI | 3,58 | Common Stock (NYSE) | **«W&T Offshore Inc.»** |
| BZ | 14,18 | ADR (NASDAQ) | **«Kanzhun Ltd»**, reclutamiento |

Un lector que aceptara «200 con velas» habría publicado **«oro: 42,85»** — con
su fecha, su máximo y su mínimo, y completamente falso. **No se caza por el
código de respuesta: se caza mirando `type`.** Ahora la sonda lo exige y a lo
que venga como acción le pregunta el nombre a `/quote`.

📌 **Y el agravante, que es lo que más vale escribir:** el RESUMEN de mi propia
sonda imprimió «SÍ — sirven: XAU/USD, CL, GOLD» mientras el detalle, tres
pantallas más arriba, traía el `meta` que lo desmentía — que yo había puesto a
propósito. **Un resumen que ignora lo que el detalle ya sabe es peor que no
tener resumen, porque se lee como la conclusión.**

### ⚠️ TRAMPA 3: `$limit` de la CFTC es un tope GLOBAL de filas

Con 520 semanas la respuesta trae 687 informes de cinco contratos y **solo 242
de GBP, NZD y USD** — los tres que la CFTC renombró en febrero de 2022. Los de
historial largo se comen el presupuesto. Eso no da error: daría percentiles de
dos años al lado de otros de trece, en la misma pantalla. **Con 156 semanas los
ocho traen 156 informes cada uno**, y por eso ése es el número.

## 1. La tendencia de las tasas — GEMELO, en las dos apps

El publicador pasa de `lastNObservations=1` a **1000**. Con eso viene la serie
entera: 5,5 MB, 0,7 s, cero créditos, ningún secreto. Lo que viaja al teléfono
sigue pesando **menos de 2 KB**, porque la serie se resume aquí y no se publica.

El tamaño sale de la sonda: con 1000 las OCHO zonas tienen al menos 6 cambios
reales dentro (Japón 6, EE. UU. 8, Suiza 10, zona euro 11, Canadá y NZ 12,
R. Unido 13, Australia 14). Con 400 alcanzaba por poco.

⚠️ **Se dice «vigente desde», NUNCA «lo decidieron ese día».** Con huecos en la
serie, un cambio ocurrido dentro de uno aparece fechado el primer día publicado
después. Lo que se puede afirmar es desde cuándo la serie la VE así.

⚠️ **Una divisa SIN cambio en la ventana no enseña nada** — ni flecha, ni «sin
cambios». Suiza lleva en 0 % toda la ventana; decir «está quieta» sería una
afirmación sobre su banco central. Misma decisión que `pearson` con `null`.

📌 **Y de paso, `tasas.pie` llevaba meses con un motivo falso** en los 13
idiomas: «una tasa de referencia solo cambia el día que se reúne el banco
central». La serie lo desmiente — el retraso es de **publicación**, entre 7 y 12
días. Es «al cambiar algo, mirar quién lo NOMBRA», esta vez al revés: el dato
nuevo desmintió la explicación vieja.

## 2. El percentil del COT — solo Swing

«+19,2 % en AUD» no dice nada. «Lo más comprado de sus últimas 156 semanas» sí.

⚠️ **ES CONTRA LA PROPIA HISTORIA DE ESA DIVISA, y la pantalla lo dice con esas
palabras.** Cada divisa tiene su costumbre: en una que esté vendida casi
siempre, un número negativo puede ser lo más comprado que ha estado en tres
años, mientras el mismo número en otra sería normal. Sin decirlo, dos filas se
leen como comparables y no lo son.

⚠️ Rango medio para los empates, y **`null` —nunca 50— por debajo de 104
semanas**. Y **ningún veredicto**: el COT como filtro ya se midió y suspendió
(2026-09-14). Hay una comprobación que falla si aparece uno.

## ⚠️ UNA AFIRMACIÓN MÍA SIN MEDIR, QUITADA ANTES DE PUBLICARSE

El texto de los 13 idiomas decía **«el dólar australiano suele estar vendido
casi siempre»**. Eso es un hecho sobre el mercado que **no está medido en este
proyecto** — y encima el único dato real delante (el AUD a +19,2 % esta semana)
apunta al revés. Se quitó; el punto se explica igual sin nombrar ninguna divisa.

📌 Es la misma familia que el «coincide solo en el 3 %» del 2026-09-07: una
frase que suena a dato de mercado, colada en un texto que va a la pantalla.

## Tres cosas que solo se vieron MIRANDO LA CAPTURA

1. **«hace 466 días» no se lee.** Cinco de las ocho filas reales pasaban de dos
   meses. Ahora días / meses / años, con una clave por unidad. ⚠️ A propósito
   **no** se usa `Intl.RelativeTimeFormat`, que lo haría solo en los 13: en
   árabe saca cifras árabo-índicas y la misma frase lleva la tasa en latinas —
   dos sistemas de dígitos en una frase, el fallo del COT del 2026-09-14.
2. «de las últimas 156 semanas de esta misma divisa» partía en dos renglones en
   las ocho filas. Queda «de sus últimas 156 semanas».
3. ⚠️ **Y el que importa:** con percentil bajo, «más comprado que en el 5 %» es
   verdad y **se lee al revés**. El franco suizo salía con −12,3 % y debajo «más
   comprado que…». Por debajo de 50 la frase se da la vuelta: «más vendido que
   en el 96 %». Mismo hecho, contado desde el extremo que se entiende.

## Y CINCO tropiezos míos en el banco de pruebas, ninguno en la app

Van seis o siete veces que pasa, y por eso se sigue escribiendo:

- el guion de reemplazo de idiomas se pasó por `head -30`, y **el SIGPIPE lo
  mató a media pasada**: tres idiomas se quedaron sin las claves. Lo cazó
  `prueba-idiomas.mjs`;
- el banco de navegador abría los botones «de menos de 20 caracteres» y el botón
  de `TarjetaPlegable` lleva dentro el título entero — **no abría ninguna
  tarjeta**, y las trece comprobaciones fallaban como si la app estuviera rota;
- una comprobación buscaba «sin cambios» en toda la página y cazaba **«Sin
  cambio esta semana» del COT**, que es otra cosa;
- corregida, seguía cazándola: el pie `pieTendencia` **NOMBRA** la frase «en
  pausa» justo para negarla. Va la cuarta vez que una comprobación mía exige lo
  que no debe exigir;
- y una pedía `s.US` cuando el lector devuelve claves de DIVISA (`s.USD`).

📌 Lo que de verdad había que comprobar no era que la palabra no apareciera:
era **que una divisa sin tendencia no enseñe nada**. Eso ahora se comprueba con
un caso propio, quitándole la tendencia al franco suizo.

## Lo que queda de la tercera fila: el oro SÍ, el petróleo NO

- **Oro: `XAU/USD`, gratis, 1 crédito por corrida.** Comprobado que es oro de
  verdad (`type: "Precious Metal"`, `currency_base: "Gold Spot"`).
- **Petróleo: NO.** `WTI/USD` contesta *«This symbol is available starting with
  the Grow or Venture plan»*. Los únicos que responden gratis son **ETF**
  (`USO`, `BNO`), que siguen al crudo pero **no son el crudo**: tienen comisión,
  se desvían y cierran cuando cierra su bolsa. Llamarlos «petróleo» sería
  exactamente la etiqueta equivocada de la que trata todo este bloque.

⚠️ **No se construye ninguna de las dos sin decidirlo con Néstor**, porque la
pregunta ya no es técnica: el oro cuesta un crédito al día de los 800 y el
petróleo cuesta dinero al mes. Eso lo decide él.

---

# El NFX-LSS en velas de 4 horas: NO PASA, pero el gradiente es REAL (2026-09-29)

Néstor: «ya lo probamos en H1 y no funcionó, pero quiero que probemos con
temporalidades MÁS ALTAS a ver cómo nos sale». H4 es la única medición que lo
aísla: sale de **reagrupar** la descarga de H1 que el banco ya paga, en la misma
app, con los mismos 7 pares, los mismos días y los mismos parámetros.

Vara neutra 1:1, spread por par. 19.897 velas H1 → 5.117 velas H4.

| qué se midió | ops | acierto | **bruto** | por 1R | 1ª mit | 2ª mit |
|---|---:|---:|---:|---:|---:|---:|
| **NFX-LSS en H4** | 596 | 50 % | **+0,00** | **−0,03** | +0,06 | −0,09 |
| CONTROL: solo la ruptura, H4 | 2.365 | 50 % | −0,01 | −0,03 | −0,00 | −0,06 |
| NFX-LSS en H1 | 2.249 | 46 % | −0,08 | −0,14 | −0,10 | −0,17 |
| CONTROL: solo la ruptura, H1 | 8.636 | 48 % | −0,05 | −0,09 | −0,06 | −0,13 |

**NO PASA. Falla 2 de 6: no gana (−0,03) y no gana en las dos mitades**
(+0,06 y −0,09).

## ⚠️⚠️ Pero el criterio que se inventó para este caso SÍ pasó, y eso importa

El sexto criterio —**«la mejora sobre H1 también tiene que aparecer SIN
costes»**— se escribió porque el mecanismo contrario estaba medido: la app en
M15 pierde el doble que en H1 **acertando exactamente igual**, o sea que la
diferencia era el peaje y no la dirección. Subir de temporalidad ensancha el
stop, el spread pesa menos y el número mejora sin que la regla acierte una vez
más.

**Aquí no es eso:** sin costes, H4 da **0,000** contra los **−0,080** de H1. La
mejora es real en el número bruto, no solo en el peaje.

📌 O sea que la respuesta a la pregunta de Néstor es **sí, subir de temporalidad
mejora de verdad** — y aun así la regla no sirve, porque **mejora hacia CERO, no
hacia positivo**. Con la vara honesta, el NFX-LSS en H4 no pierde por los costes:
es que no tiene ninguna ventaja que perder.

## ⚠️ Y por eso NO se sube a semanal, aunque la condición se cumpliera

`SEMANAL_SOLO_SI` decía «solo si el H4 pasa el listón **o al menos confirma el
gradiente sin costes**». El gradiente se confirmó. Y aun así la recomendación es
**no**, por dos razones que estaban escritas antes:

1. **El destino del gradiente es cero, no ganancia.** Extrapolar de −0,08 → 0,00
   que el semanal dará positivo es suponer que la línea sigue subiendo después
   de cruzar el cero, y no hay ninguna razón para eso.
2. ⚠️ **En semanal manda el SWAP, no el spread.** Una operación semanal dura
   meses, o sea decenas de noches pagando — y el swap no se puede conocer:
   depende del diferencial de tipos y del margen de cada bróker, cambia mes a
   mes y no hay histórico, que es por lo que el banco lo **barre** a cinco
   niveles. Subir a semanal cambiaría el único coste que se puede medir por el
   único que no. Con ~287 velas y ~150 operaciones el margen del peor caso es
   **±8 puntos**, más ancho que el efecto que se busca.

📌 Precedente exacto: la salida por estructura del v1.1 sostenía las operaciones
**52 días de media**, y con solo 0,25 pips de swap ya caía a −0,15.

⚠️ **Y lo que NO hay que hacer con esto:** aflojar un criterio del listón. Para
eso se escribió antes de correrlo.

---

# El oro, y por qué NO es solo un precio (2026-09-29). Solo Swing

Cierra la última fila abierta de la tabla de «dónde las apps son CIEGAS». El
petróleo **no entra** y el motivo está medido: `WTI/USD` contesta *«This symbol
is available starting with the Grow or Venture plan»*, y los únicos que
responden gratis (`USO`, `BNO`) son **ETF** — siguen al crudo pero no son el
crudo. Llamarlos «petróleo» sería justo la etiqueta equivocada.

```
app/src/lib/oro.js             las cuentas puras (Node + navegador)
app/scripts/publicar-oro.mjs   baja XAU/USD y escribe estado/oro.json
app/src/lib/useOro.js          lo lee desde la app
app/src/components/Oro.jsx     la tarjeta, la última de la pestaña Barrido
app/scripts/prueba-oro.mjs     66 comprobaciones, sin internet
.github/workflows/oro.yml      lunes a viernes, 07:50 UTC
```

## ⚠️⚠️ LA DECISIÓN QUE DA SENTIDO A TODA LA TARJETA

**El precio del oro, solo, habría sido la primera tarjeta decorativa de esta
app.** «Oro 4.131, +0,4 %» no dice nada sobre ningún par, y lo que pasa cuando
un número no dice nada es que cada uno le pone el significado que ya traía:
«el oro sube → hay miedo → compro francos». Eso es una afirmación sobre el
mercado que **nadie ha medido aquí**.

Así que la tarjeta no la afirma: la **MIDE**. La correlación del oro con cada
uno de los 14 pares, con el mismo motor, la misma ventana de 60 sesiones y la
misma disciplina que la correlación entre pares.

📌 Es lo mismo que hace creíble al resto de la app: no se cuenta la relación,
se enseña el número.

## ⚠️ LO QUE CUESTA, DICHO SIN ADORNOS: 15 CRÉDITOS, NO 1

Le dije a Néstor «el oro cuesta un crédito al día». **El oro solo, sí.** La
versión construida cuesta **15**: 1 el oro y **14 los pares de la
correlación**, que es exactamente la diferencia entre la tarjeta que informa y
la que decora.

Gasto total de Swing al día: 14 (vigía) + 7 (reporte) + **15 (oro)** = **36 de
800**. Queda sitio de sobra.

⚠️ **Y por eso el workflow SÍ lleva `TWELVEDATA_KEY`**, al revés que el del COT
y el de las tasas. Sin ese `env` el guion falla.

## ⚠️ La trampa que este código existe para evitar: `GOLD` NO es oro

La sonda pidió `GOLD` y `CL` a Twelve Data y **las dos contestaron 200 con
cinco velas perfectamente válidas** — de una ACCIÓN de la bolsa de Nueva York
(42,85 y 86,52). `WTI` resultó ser «W&T Offshore Inc.» y `BZ` una empresa china
de reclutamiento.

Un lector que aceptara «200 con velas» habría publicado **«oro: 42,85»**, con
su fecha, su máximo y su mínimo, y completamente falso. **No se caza por el
código de respuesta: se caza mirando `type`.** `esOroDeVerdad` lo exige y el
publicador se niega a escribir si no cuadra.

## Las decisiones que no hay que ablandar

⚠️ **LAS FECHAS SE INTERSECAN, SIEMPRE.** El oro viene de UNA consulta y los 14
pares de OTRA, y sus calendarios no coinciden. Comparar por POSICIÓN —el
elemento 5 del oro contra el 5 del par— bastaría un día de diferencia para
estar comparando el martes del oro con el miércoles del par, y **no daría
ningún error**: daría una correlación creíble calculada sobre días distintos.
Misma familia que el ATR de cierre a cierre. Cada fila lleva **su** número de
sesiones comunes, porque una puede salir de 60 y otra de 45.

⚠️ **SI NO SALE NI UNA CORRELACIÓN, NO SE PUBLICA** y el workflow falla. Es el
fallo silencioso propio de este guion: el precio seguiría saliendo bien y en
pantalla se vería una tarjeta correcta «a la que hoy no le salieron
correlaciones», indistinguible de un mercado tranquilo. Mismo peligro que
vigila el respaldo del historial: lo grave no es que algo desaparezca, es que
encoja en silencio.

⚠️ **65 SEGUNDOS DE PAUSA ENTRE EL ORO Y LOS PARES**, y es aritmética: el plan
gratuito da **8 créditos por minuto**, el oro gasta 1 y `obtenerVelas` arranca
pidiendo 7 sin esperar. 1 + 7 = 8, **justo en el límite y sin un crédito de
margen**. Un 429 ahí no se ve venir: faltarían algunos pares, la correlación
saldría con menos filas y la tarjeta se vería bien.

⚠️ **NADA SE PINTA DE VERDE NI DE ROJO, y NADA DEVUELVE UN VEREDICTO.** Que el
oro suba no es bueno ni malo para quien opera Forex: depende del par y del
lado. El oro como **FILTRO** cambiaría las señales y tendría que pasar por el
banco de pruebas con su listón escrito antes, como el COT — que se midió y
suspendió. Hay una comprobación que falla si aparece un veredicto.

⚠️ **NO SE PUBLICA NINGUNA SERIE DE CIERRES.** Hubo un `serie20` para un
gráfico y se quitó **antes de llegar a producción**, por dos motivos. El
general: publicar un dato que nadie pinta es el descuido del tick volume, que
estuvo un día entero llegando a la nada. El propio: el `Sparkline` de esta app
**pinta verde si subió y rojo si bajó**, y en el oro eso diría «que suba es
bueno» — la afirmación que la tarjeta existe para no hacer. Un gráfico aquí
pide un `Sparkline` neutro, o sea tocar un GEMELO por un adorno. Primero el
color, después el gráfico.

## 📌 El fallo de árabe que se arregló a sí mismo al revés

La primera versión formateaba los días con el locale **«para evitar el fallo
del COT»**. Leyendo el árabe de verdad en el navegador salió esto:

```
بيانات 2026-09-26 — منذ ٣ يومًا
```

La fecha es una cadena ISO —latina siempre— y el `toLocaleString` sacaba el
`٣` en árabo-índicas. **Dos sistemas de dígitos en la misma frase: el fallo del
COT exacto, provocado por lo que se puso para evitarlo.** En el mismo renglón
van además `−1`, `+1` y `0`, latinos los tres.

📌 **La regla no es «localizar siempre» ni «nunca»: es mirar qué más hay en la
frase.** Donde el vecino es un `toLocaleDateString`, se localiza; donde es una
fecha ISO, no. Hay comprobación en el banco de navegador que mira el **renglón
entero** y no el número suelto.

## 📌 Y el `grep` con la palabra equivocada, por tercera vez

Al comprobar que la prueba nueva muerde conté los fallos con `grep -c "MAL"` y
salió **0**, con el daño puesto en su sitio. El marcador de ese guion es `✗`.
La prueba mordía perfectamente. Es hermano del `grep borrar` del 2026-09-14 y
del `grep FALLA` del 2026-09-15. **El daño sí se comprobó en el archivo antes
de sacar conclusiones, que es lo único que salvó esto.**

## Cómo se verificó

Lint, build y las 29 pruebas sin internet. Los **59 gemelos** siguen idénticos
(el oro es solo de Swing, así que no hay cambio emparejado).

Y en **Chromium a 390 px**, componente aislado (la tarjeta está detrás de
Firebase), en cuatro cargas separadas:

| caso | resultado |
|---|---|
| español | 6 correlaciones (≥0,5), ordenadas por valor ABSOLUTO, −0,81 arriba |
| **árabe** | todo reflejado, **16 hojas de datos y 0 en `rtl`** con el CSS calculado |
| `correl: {}` | **aquí SÍ dice que no hay nada** — la tarjeta ya está abierta enseñando un precio, y el hueco en silencio se leería como un olvido |
| sin archivo | **no pinta absolutamente nada** |

Cero errores de consola y cero desplazamiento lateral en los cuatro.

⚠️ **Los números del navegador son INVENTADOS, y esta vez del todo.** El
workflow no ha corrido aún, así que no hay archivo real de producción que
enchufar —al revés que con el COT y las tasas—. Los nombres de par sí son los
14 de verdad. **Lo comprobado es cómo se PINTA**, no que esas correlaciones
sean las de hoy.

---

# El oro, explicado para suscriptores (2026-09-30)

Néstor leyó la tarjeta del oro recién fusionada y preguntó: **«esos números qué
quieren decir o qué me están indicando como patrón»**. Se lo conté con los 14
pares delante y pidió guardarlo.

Es la **octava** de esta serie —el volumen, TradingView, la correlación entre
pares, el swap, la actividad, el margen de error, Historial contra Diario y las
apps contra el mercado— y funciona por el mismo motivo que las otras: **es una
forma de exagerar que la app decide no usar, contada con el mecanismo delante.**

⚠️ Pero ésta tiene algo que las demás no: **el lector puede rehacer la
comprobación él mismo** con los números que la propia tarjeta le enseña. No hay
que creerse nada.

## El texto

> **¿Qué significan esos números que salen al lado de cada par?**
>
> Van de **−1 a +1** y miden **cuánto se han movido dos cosas al mismo tiempo
> en las últimas 60 sesiones.** Nada más.
>
> | | |
> |---|---|
> | **+1** | suben y bajan exactamente igual, siempre |
> | **+0,6** | se parecen bastante, pero no siempre |
> | **0** | no tienen nada que ver |
> | **−0,6** | cuando uno sube, el otro suele bajar |
> | **−1** | espejo perfecto, siempre al revés |
>
> El signo dice **hacia qué lado**. El tamaño dice **qué tan seguido**.
>
> ### Los cinco primeros números son la misma frase dicha cinco veces
>
> Así salieron el 30 de septiembre de 2026:
>
> | par | número | ¿dónde está el USD? |
> |---|---:|---|
> | USD/CHF | **−0,62** | **delante** |
> | USD/CAD | **−0,61** | **delante** |
> | EUR/USD | **+0,60** | detrás |
> | AUD/USD | **+0,53** | detrás |
> | NZD/USD | **+0,51** | detrás |
>
> La clave es pura mecánica del nombre del par:
>
> · **USD/CHF sube** = el dólar se pone **fuerte** (un dólar compra más francos)
> · **EUR/USD sube** = el dólar se pone **débil** (un euro compra más dólares)
>
> Son la misma cosa medida al revés. Por eso uno sale − y el otro +. Traducido,
> los cinco dicen esto:
>
> > **Cuando el oro sube, el dólar suele estar bajando. Y al revés.**
>
> No son cinco relaciones. Es **una sola**.
>
> ### Y aquí está la prueba, que usted puede comprobar solo
>
> Mire los 14 pares, no solo los 5 de arriba. Sepárelos en dos grupos:
>
> **Los que llevan dólar** (7) — el oro los sigue:
> ```
> USD/CHF −0,62 · USD/CAD −0,61 · EUR/USD +0,60
> AUD/USD +0,53 · NZD/USD +0,51 · GBP/USD +0,47 · USD/JPY −0,41
> ```
>
> **Los cruces, que NO llevan dólar** (7) — al oro le dan casi igual:
> ```
> EUR/NZD −0,21 · GBP/JPY −0,21 · GBP/CAD −0,17
> NZD/CAD +0,17 · NZD/CHF −0,15 · EUR/CAD −0,01
> ```
>
> **Seis de los siete cruces están pegados al cero.** Si el oro tuviera algo que
> ver con el euro, con la libra o con el dólar australiano *por sí mismos*, los
> cruces también se moverían con él. No lo hacen. Eso confirma que lo que el oro
> sigue **no es ninguna de esas monedas: es el dólar.**
>
> *(La excepción: EUR/CHF sale en −0,44, alto para un cruce. Hay una explicación
> de manual —el franco suizo también es refugio, como el oro— pero **eso no lo
> hemos medido aquí**, así que se lo damos como teoría, no como hecho.)*
>
> ### Tres cosas que este número NO le está diciendo
>
> **1. No le dice el futuro.** Mide los últimos tres meses. Que se hayan movido
> juntos hasta hoy no garantiza que lo hagan mañana. Estas relaciones cambian.
>
> **2. No le dice que uno mueva al otro.** El oro no empuja al dólar ni el dólar
> al oro. Lo más probable es que los dos estén reaccionando a lo mismo (las
> tasas, la Fed, el miedo del mercado). Es como el paraguas y las botas: se ven
> juntos, pero ninguno causa al otro — los causa la lluvia.
>
> **3. Y 0,60 no es «siempre».** Un 0,60 significa que van en la misma dirección
> unos **7 días de cada 10**. Los otros 3 se contradicen. *(Ese 7 de cada 10 es
> una cuenta aproximada que sale del propio número, no un conteo de días que
> hayamos hecho.)*
>
> ### Para qué le sirve de verdad: como aviso de riesgo, no como señal
>
> Ese mismo día la app proponía tres cosas: **USD/CHF COMPRA · USD/CAD COMPRA ·
> USD/JPY COMPRA**. Los tres con el dólar delante. Los tres comprando dólar.
>
> **No son tres operaciones: es una sola apuesta al dólar, repetida tres veces.**
> Si el dólar se voltea, se voltean las tres a la vez.
>
> Y el oro agrega una pieza: venía bajando un 3,77 % en 20 días, y acabamos de
> ver que el oro bajando va con el dólar subiendo. O sea que **el oro le estaba
> dando la razón a esos tres setups.**
>
> ⚠️ **Eso no los convierte en buenos.** Dos de los tres tenían una relación
> riesgo/beneficio de 1:0,4 —se arriesgaba más del doble de lo que se buscaba
> ganar— y RSI de 79 y 83, con la propia app diciendo *no perseguir*. El oro
> solo dice que la apuesta de fondo es coherente con lo que hace el mercado, no
> que vaya a ganar.
>
> **La tarjeta no le dice qué comprar. Le dice cuándo tres cosas distintas son
> en realidad la misma.**

## Por qué esto vende, y por qué es distinto de las otras siete

📌 Las otras siete se sostienen en que **nosotros** medimos algo y se lo
contamos. Ésta se sostiene en que **el suscriptor puede rehacerla él**: los 14
números están en su pantalla, separarlos en «con dólar» y «sin dólar» es mirar
el nombre del par, y el resultado salta solo. **No le pedimos que nos crea.**

📌 Y de paso enseña la única forma correcta de usar una correlación: no para
elegir el par, sino para **descubrir que varias operaciones son la misma
apuesta**. Es el mismo argumento que el cruce de riesgo entre señales
(2026-09-15), pero llegando por otro camino y con el suscriptor haciendo la
cuenta.

⚠️ **Lo que NO se puede convertir esto en una regla.** «El oro baja → compra
dólar» sería un FILTRO, y los filtros van al banco de pruebas con su listón
escrito antes: siete familias medidas, siete fallando. La tarjeta es
INFORMACIÓN y no apaga ni una señal.

📌 Los números de este texto son los REALES del 2026-09-30, la primera corrida
del publicador en producción. Si alguien los repite dentro de seis meses, van a
ser otros — **eso es justo lo que dice el punto 1**, y conviene que el ejemplo
lleve su fecha pegada por la misma razón que la llevan las mediciones.

---

# El oro en Intradía, y la rejilla de velas que nadie había mirado (2026-09-30)

Néstor preguntó si la tarjeta del oro de Swing serviría también en Intradía.
Se contestó con **dos sondas** y salieron tres cosas, cada una más grande que
la anterior. La última no tiene nada que ver con el oro.

⚠️ **Nada de esto cambió ni una línea de ninguna de las dos apps.** Los dos
workflows nuevos viven en Intradía, son `workflow_dispatch` y llevan
`permissions: contents: read`: no pueden escribir aunque quisieran.

```
app/scripts/lib/sonda-oro.mjs        las cuentas puras (solo Intradía)
app/scripts/sonda-oro-h1.mjs         ¿se puede pedir el oro en velas de 1 h?
app/scripts/sonda-rejilla.mjs        ¿la rejilla del barrido trae horas cerradas?
app/scripts/prueba-sonda-oro-h1.mjs  100 comprobaciones, sin internet
.github/workflows/sonda-oro-h1.yml · sonda-rejilla.yml
```

## 1. La puerta del oro SÍ está abierta, y es más barata que en Swing

| | |
|---|---|
| `XAU/USD` en `1h` | ✅ `type: "Precious Metal"` · base `"Gold Spot"` |
| en `15min` | ✅ también (52 días) — **no autoriza nada**, ver abajo |
| historia en una consulta | **208 días** (7 meses) |
| cruce de calendarios | **100 %**, cero horas perdidas |
| coste | **8 créditos**, no 15 |

Cuesta 8 y no 15 porque **Intradía pide 7 SÍMBOLOS y deriva los 11 cruces**,
mientras Swing pide los 14 pares directos. Y derivar aquí no estorba: el
problema de derivar era con los **máximos y mínimos** (suponer que los dos
extremos pasaron en el mismo instante, lo que reventó el ATR el 2026-08-09);
la correlación solo usa **cierres**, y los cierres se derivan exactos.

⚠️ **Que `15min` responda NO autoriza construirlo.** Está escrito que M15 no se
toca hasta que la ruptura de estructura pase su registro hacia adelante. Se
preguntó porque preguntar cuesta un crédito y no preguntar cuesta otra sonda.

⚠️ **Y la ventana sigue sin decidir**, que es la pregunta que de verdad manda.
En Swing son 60 sesiones = 60 **días** ≈ 3 meses. Aquí 60 sesiones son 60
**horas**: dos días y medio, que no es una relación sino una foto de esta
semana. Por eso `correlacion.js` no existe en Intradía —decidido el
2026-09-08— y sigue sin existir. `veredicto()` devuelve `autoriza: false`.

## 2. ⚠️ El «100 %» de mi propia sonda era verdad y engañaba

Imprimió «no falta ninguna hora: los dos calendarios coinciden enteros». Es
literalmente cierto. Pero **no coinciden porque el oro y el Forex abran a las
mismas horas: coinciden porque Twelve Data los sirve en la misma rejilla
uniforme.** Y eso sale de una división que la sonda no hacía:

```
1h     → 5000 velas en 208,3 días = 24,0 por día
15min  → 5000 velas en  52,1 días = 96,0 por día = 24 horas/día
```

**24 velas por día de calendario es imposible en un mercado que abre 120 de las
168 horas de la semana** (17,1 por día). Ni contando solo días hábiles cuadra:
5000 entre los ~148 hábiles darían 33,6, y un día no tiene más de 24. Los dos
intervalos lo dicen por separado.

📌 **Séptima vez que un resumen es verdad y engaña igual.** No afirmaba nada
falso — le faltaba un paso de aritmética, y sin él quien lo lea construye
encima de un «100 %» que significa otra cosa.

⚠️ **Y la medida que lo destapó tenía un agujero, cazado al PROBARLA y no al
usarla:** una rejilla honesta de lunes a viernes medida sobre su propio tramo
(4,96 días, sin ningún fin de semana dentro) da 24,2 por día y se marcaría en
falso. No estaba mal calculada: estaba **mal preguntada**. De ahí
`MIN_DIAS_PARA_JUZGAR = 21`, que devuelve `null` — «no se puede juzgar» no es
«está bien».

## 3. ⚠️⚠️ CONFIRMADO: el barrido de Intradía usa horas en que el mercado está cerrado

Segunda sonda, 1 crédito, **las mismas 300 velas que pide el vigía**:

| | |
|---|---:|
| tramo | 12,5 días → **24,1 velas/día** |
| horas de MERCADO seguro | 198 |
| horas de FRONTERA (el cambio de hora decide; no cuentan) | 16 |
| **horas CERRADAS seguras** | **86 de 300 = 28,7 %** |

Sábado entero, domingo de día, viernes de noche. Es un **suelo**, no una
estimación: son horas que ningún horario de verano puede convertir en mercado.

⚠️ **`clasificarHora` tiene TRES respuestas y la del medio es lo que hace esto
honesto.** El Forex abre el domingo por la noche en horario de Nueva York, así
que el borde se mueve una hora con el cambio de hora. **El domingo a las 22:00
el mercado SÍ abre**, y llamar «cerrada» a una hora de mercado sería la
etiqueta equivocada — que en este archivo está escrito como un error de
medición. Las de frontera se cuentan aparte y **no** suman al hallazgo.

### 📌 Y mi explicación de qué eran esas velas resultó FALSA

Diseñé la prueba esperando que salieran **planas** — «nadie negoció, luego el
precio se repite». Salió **0 % planas en horas cerradas y 0 % en horas de
mercado**. Llevan recorrido, pequeño pero real.

**Octava vez en este proyecto que un mecanismo convincente resulta falso al
medirlo**, y esta vez me lo dijo una prueba que yo mismo había escrito para
otra cosa. Por eso la prueba se queda: contestó lo contrario de lo que esperaba
y eso es exactamente su trabajo.

### El número que decide, entonces: 5,2× más estrechas

| | velas | media | mediana |
|---|---:|---:|---:|
| horas de MERCADO | 198 | 0,000781 | **0,000680** |
| horas CERRADAS | 86 | 0,000314 | **0,000130** |

**Las de mercado se mueven 2,5× más por la media y 5,2× más por la mediana.**

## ⚠️ La consecuencia, que es una INFERENCIA bien fundada y NO está medida

El ATR de Intradía es **Wilder de 14 velas** (`atrWilder`, `p = 14`) y el stop
es **`ATR_STOP = 1.5`**, o sea 1,5 × ATR. Comprobado en `marketCalc.js`, no de
memoria.

Un fin de semana son **~45 horas cerradas seguidas**, y 45 es mucho más que 14.
El ATR de Wilder arrastra memoria, pero tras 45 velas el peso de lo anterior
queda en (13/14)^45 ≈ **4 %**. O sea que **el lunes de madrugada el ATR está
calculado casi entero sobre horas finas**, y el stop con él.

Y el vigía **corre a esas horas**: su cron es `20 * * * 1-5`, así que trabaja el
lunes desde las 00:20 UTC.

⚠️ **Eso apunta a un stop demasiado estrecho justo en la apertura del lunes**,
que es cuando hay huecos. Es el mismo tipo de fallo que el ATR de cierre a
cierre del 2026-08-09 en Swing, donde el stop salía de 12 pips en un par que se
mueve 40.

📌 **Pero NO está medido, y la diferencia importa.** Lo que está medido es el
28,7 % y el 5,2×; lo del lunes se sigue de tres hechos comprobados y de una
aritmética de decaimiento, no de una medición. **En este proyecto un mecanismo
convincente ya ha salido falso ocho veces**, y esta misma tarde una de ellas fue
mía. Medirlo de verdad es calcular el ATR hora a hora y ver cómo varía por día
de la semana: eso va al **banco de pruebas**, que ya se baja miles de velas, no
a una sonda.

## Lo que esto NO significa, y va escrito porque la pregunta la hizo Néstor

Preguntó, con razón, si la comprobación «toca o cambia todo lo que tiene la
app». No, y la respuesta tiene dos mitades:

1. **La sonda no cambia nada** — permiso de solo lectura, no toca archivos, ni
   señales, ni la rama `datos`, ni el historial.
2. **Y el hallazgo tampoco cambia nada por sí solo:**
   - **los números medidos de Intradía no se vuelven falsos.** Los −0,13 por
     unidad de riesgo, las 8.000 operaciones, el filtro de RSI en 70, el ADX
     aflojado a 10: **todo se midió con estos mismos datos**, así que describen
     lo que la app hace de verdad. Una app con otra rejilla sería **otra app** y
     habría que medirla desde cero.
   - **cambiar la rejilla cambia las señales**, así que va al banco de pruebas
     con su listón escrito antes. Van **siete familias medidas y siete
     fallando**: aquí nada se cambia porque suene mejor.
   - **el historial sigue valiendo**: registra lo que la app DIJO cada día con
     los precios de ese día, y eso no depende de esto.

## El orden recomendado cuando se retome

1. **Medir el ATR por hora de la semana en el banco de pruebas.** Es lo más
   importante de todo esto y no tiene nada que ver con el oro: afecta a las
   señales que la app ya da.
2. **Si sale que sí, preregistrar el cambio** (filtrar horas cerradas) con su
   listón escrito antes, como «comprar la caída» y el LSS. Nunca al revés.
3. **Y solo después la ventana del oro**, que ahora tiene compañera: elegirla
   obliga a decidir también si se filtran esas horas.

## 📌 De paso: el gasto de créditos de Intradía estaba mal escrito

`publicar-barrido.yml` **se contradice a sí mismo**: su cabecera dice 24
corridas y **343** créditos al día; su propio bloque de horarios, 40 líneas más
abajo, dice 48 corridas y **511**. El correcto es **511** — la cabecera se quedó
vieja cuando se añadió el segundo horario, y este archivo copió el número viejo.

Es otra vez **«al cambiar algo, mirar también quién lo NOMBRA»**. No cambia nada
práctico, pero con el número viejo alguien decidiría creyendo que hay 168
créditos de holgura que no existen.

Gasto real de Intradía: 336 (publicador) + 168 (vigía) + 7 (reporte) = **511 de
800**. Las dos sondas de hoy gastaron **11** más, a mano y una sola vez.

---

# La rejilla de velas, explicada para suscriptores (2026-09-30)

Néstor preguntó tres cosas al ver el trabajo de la rejilla: si está en Swing,
dónde se ve en las apps, y para qué sirve esto. Las tres tienen respuesta y la
primera destapó algo sobre Swing.

Es la **novena** de esta serie —el volumen, TradingView, la correlación, el
swap, la actividad, el margen de error, Historial contra Diario, las apps
contra el mercado y el oro— y funciona por el mismo motivo: **es una forma de
engañarse que la app decide no usar, contada con el mecanismo delante.**

## ⚠️⚠️ CORRECCIÓN DEL MISMO DÍA: aquí decía «6 de 29 fechas son domingo» y era FALSO

Lo publiqué el 2026-09-30 y lo desmentí una hora después, al ir a construir la
versión de Swing. Queda escrito entero porque el mecanismo del error es el que
este archivo lleva meses coleccionando.

**Lo que decía:** «de las 29 fechas de vela que Swing lleva registradas, 6 caen
en domingo — lun 23 · mar 16 · mié 32 · jue 16 · vie 17 · sáb 0 · DOM 6».

**Lo que es:** el historial tiene **28 fechas de vela distintas y UNA sola cae
en domingo** — el **2026-08-09**, la primera corrida del vigía, lanzada a mano.
El cron corre de lunes a viernes.

📌 **Era un conteo por SEÑAL presentado como conteo por FECHA.** Los siete
números suman 110, que es el número de LÍNEAS de `senales.jsonl`, no de fechas.
Y las «6 del domingo» son las seis señales de ese único domingo — un número que
esta memoria ya tenía escrito desde el 2026-08-09 («el vigía corrió por primera
vez el 2026-08-09 y dejó 6 señales registradas»). O sea que el dato que lo
desmentía llevaba siete semanas dentro de este mismo archivo.

⚠️ Es la familia de siempre —**un número bien calculado que describe otra cosa
de la que dice describir**— y ya van cuatro en tres semanas: la etiqueta «(hoy)»
que envejeció sola, el «+13,302» con coma inglesa, las «señales al mes»
divididas entre días de calendario, y esto.

## Y el hallazgo REAL, que es más grande y también salió gratis

Al buscar el dato bien apareció otro sitio donde mirar: el `barrido.json`
publica **20 máximos y 20 mínimos por par** desde el 2026-09-22. Con eso, sin
gastar un crédito:

| | |
|---|---|
| pares mirados | 14 |
| velas por par | 20 |
| **posiciones sistemáticamente estrechas** | **1, 8 y 15 — espaciadas 7** |
| en cuántos pares pasa | **los CATORCE** |
| rango de esas velas | entre el **13 %** y el **65 %** del mediano de su par |
| velas exactamente planas (máx = mín) | **0 de 280** |

**Una de cada siete velas de la serie con la que la app calcula contiene muy
poco mercado.** No es un hueco (ninguna es plana) y no es casualidad de un par
(sale en los catorce).

⚠️ **Y esto NO es lo que decía la versión falsa.** Aquélla decía «pasó 6 veces
en dos meses»; esto dice «pasa una vez por semana, siempre, en todos los
pares». El número era falso y **se quedaba corto**.

## Lo que ya está contestado, también gratis, y es la mitad tranquilizadora

De las **46 señales reales** de la app con ATR y stop apuntados:

| | |
|---|---:|
| ATR mediano | 47,0 pips |
| stop mediano | 155,5 pips |
| **el cojín de 0,5 × ATR es** | **el 16,6 % del stop** (del 7,7 % al 43,5 %) |

Con eso, el **techo aritmético** de lo que puede hacer UNA vela: en Wilder la
más nueva pesa 1/14 = 7,14 %, así que 7,14 % × 16,6 % × 155,5 pips = **1,84
pips**. El spread típico de esta app es ~2. **Por debajo del suelo de costes.**

⚠️⚠️ **Y los dos hallazgos NO se contradicen, que es lo menos obvio de todo
esto.** El techo de 1/14 vale para UNA vela. Si una de cada siete es estrecha,
el sesgo ya no lo acota el 1/14: lo arrastra el promedio entero — con seis velas
normales y una al 28 %, el ATR sale ~10 % por debajo del real.

📌 **El paso barato dijo «no» a la pregunta pequeña y «sí» a la grande.** Eso
es exactamente para lo que existe el paso barato.

## Lo único que NO se puede tener gratis: las fechas

El barrido descarta las 300 fechas al publicarse, así que desde fuera se ve el
patrón de 1 cada 7 y **no se puede saber qué día es**. Y sin el día no se puede
elegir entre los dos arreglos posibles.

⚠️ **NO se presupone que sea domingo.** Sería repetir el error de arriba con
otra cara: ponerle nombre a algo que no se ha mirado.

## Swing ya tiene su listón y su diagnóstico

```
app/scripts/lib/preregistro-rejilla-diaria.mjs   el listón, fecha 2026-09-30
app/scripts/lib/rejilla-diaria.mjs               las cuentas puras
app/scripts/medir-rejilla-diaria.mjs             el diagnóstico, 14 créditos
app/scripts/prueba-rejilla-diaria.mjs            89 comprobaciones, sin internet
.github/workflows/rejilla-diaria.yml             solo a mano, permiso de LECTURA
```

⚠️⚠️ **NO es el de Intradía, y la diferencia no es de estilo.** Se midió en el
código antes de escribir una línea:

| | Intradía | **Swing (aquí)** |
|---|---|---|
| la pregunta | ¿horas cerradas en una serie HORARIA? | **¿qué es una vela diaria sin un día de mercado dentro?** |
| `atrWilder` | ventana DURA de 60 velas | **la serie ENTERA** |
| el stop | 1,5 × ATR (el stop entero) | **lo10 − 0,5 × ATR (medio cojín)** |
| el umbral | derrumbe de 1,5× | **2 % del stop = el peso del spread** |

O sea que aquí **el ATR no es el stop**: es medio cojín encima de un nivel
estructural. Copiar el umbral de allá habría sido traerse una suposición sobre
el mercado que en esta app es falsa — la lección de `barridoSwap`, otra vez.

**Los dos arreglos van NOMBRADOS antes de medir**, y cuál es el fiel lo decide
un hecho y no una opinión: si la vela estrecha es un día con algunas horas de
mercado, el fiel es **FUNDIRLA** con la siguiente (esas horas existieron); si es
un día sin mercado ninguno, **QUITARLA**. Se miden y se enseñan las dos.

⚠️ El veredicto lo **calcula** `juzgarPar()`, y devuelve `null` —«no se pudo
mirar»— y nunca «no pasa nada» cuando falta un número.

### Comprobado que las pruebas MUERDEN

Con el daño verificado en el archivo antes de darlo por bueno:

| daño | caen |
|---|---:|
| reimplementar el ATR con la ventana de 60 de Intradía | 1 |
| `diaCulpable` sin la condición de densidad | 1 |
| `fundir` quedándose el cierre de la vela estrecha | 1 |
| **`lo10` sobre toda la serie en vez de las 10 últimas** | **2** |

📌 **Y el cuarto NO mordía al principio: las 87 seguían en verde con el daño
puesto.** El mercado inventado se movía poco, así que el mínimo global y el de
10 días quedaban casi pegados. Se añadió un fondo viejo y hundido, fuera de las
10 últimas, y ahí sí muerde. Es el agujero de siempre — una prueba que se
adapta a lo que encuentra no comprueba nada.

📌 Y dos tropiezos míos más, los dos en la prueba y no en el código: **dije que
el 2026-09-30 era martes y es miércoles** (la prueba me lo cantó), y la primera
comprobación de dirección del `lo10` no existía.

## Dónde se ve en las apps: **en ninguna parte, y a propósito**

Nada de esto está en una pantalla, ni «solo para mirar». Su estado es «en
observación», y **una medición sin validar puesta en una pantalla se lee como
validada por el hecho de estar ahí** — la misma decisión que con la ruptura de
estructura. Se ve en el log del workflow, que es donde no engaña a ningún
suscriptor.

## El texto para los suscriptores

> **¿Para qué sirve medir la «rejilla» de velas?**
>
> La app decide **dónde poner el stop con aritmética, no con opinión.** Mide
> cuánto se mueve normalmente el par y usa esa distancia para colocarlo. La
> dirección es una opinión —y le decimos que acierta el 48 %— pero **el stop es
> una cuenta.**
>
> Y una cuenta se puede alimentar con números malos.
>
> **Qué es una vela.** Es el resumen de un rato de mercado: hasta dónde subió,
> hasta dónde bajó y dónde acabó. Si ese rato el mercado estaba **cerrado**,
> casi nada se movió, así que la vela sale **diminuta**. Meta suficientes velas
> diminutas en la medida y la app se cree que el par se mueve menos de lo que
> se mueve → **pone el stop demasiado cerca** → y el ruido normal del mercado
> se lo lleva antes de que la operación tenga ninguna oportunidad.
>
> **Qué encontramos el 30 de septiembre de 2026, con números:**
>
> · **Intradía:** de cada 300 velas de una hora, **86 (el 28,7 %)** caen en
>   horas en las que el mercado no puede estar abierto — sábado entero, domingo
>   de día, viernes de noche. Y esas horas se mueven **5,2 veces menos**.
> · **Swing:** de cada **siete** velas diarias, **una** trae entre el 13 % y el
>   65 % del recorrido normal de su par — y pasa en los **catorce** pares a la
>   vez. Ninguna está vacía del todo, así que no es un hueco: es un día con muy
>   poco mercado dentro, contado como un día completo.
>
> ⚠️ **Y ahora la parte honesta, que son DOS mitades y van las dos.**
>
> La primera es tranquilizadora, y ya está medida: en la app de swing el stop
> **no sale de esa medida sola**. Se apoya en el mínimo de los últimos diez días
> y la medida solo añade un colchón encima, que en sus operaciones reales es el
> **16,6 %** del stop. Con la cuenta hecha, **una vela mala no puede mover su
> stop más de 1,84 pips**, y el costo de abrir la operación ya son unos 2. O
> sea: por debajo de lo que le cuesta entrar.
>
> La segunda es la que sigue abierta: **una de cada siete no es una.** Si se
> repite cada semana, el sesgo ya no lo acota esa cuenta — lo arrastra el
> promedio entero, y ahí podría ser un 10 %. **Eso no lo sabemos todavía.** Se
> está midiendo, y si sale que no importa, se lo contamos igual.
>
> 📌 Y le contamos hasta el error de en medio: el 30 de septiembre publicamos
> que esto pasaba «6 veces en dos meses». Era falso — habíamos contado señales
> creyendo que contábamos días. El número real es **una vez por semana, siempre,
> en todos los pares**. Nos equivocamos **hacia el lado cómodo**, y lo corregimos
> el mismo día.
>
> **Y por qué puede creer que le vamos a contar el resultado aunque sea
> aburrido: porque ya pasó.** En agosto de 2026 los stops de la app de swing
> salían de **12 pips en un par que se mueve 40 en un día tranquilo**. La causa
> era de esta misma familia: la medida se estaba alimentando con los números
> equivocados. Se midió, se arregló, y **los stops se duplicaron**. Consecuencia
> práctica para usted: con el stop del doble de ancho, **el lote baja a la mitad
> para arriesgar lo mismo**. Los números de su pantalla cambiaron, y no era un
> error — era el arreglo.
>
> **Lo que esto NO hace, y hay que decirlo.** No hace que la app gane. La app
> mide 3 centavos de pérdida por cada dólar arriesgado en swing y unos 10 en
> intradía, y arreglar la rejilla **no cambia eso**. Lo que hace es que el stop
> sea **honesto**. Son dos cosas distintas, y confundirlas es justo lo que aquí
> no se hace.
>
> Dicho de una línea: **no revisamos esto para acertar más. Lo revisamos para
> que cuando le digamos «arriesgue 30 pips», esos 30 pips signifiquen algo.**

## Por qué esto vende, y en qué se diferencia de las otras ocho

📌 Las otras ocho explican una decisión **ya tomada**. Ésta es la primera que le
cuenta al suscriptor **una pregunta todavía abierta, con el resultado sin
saber.** Y eso es más fuerte, no más débil: cualquiera puede publicar sus
hallazgos cuando ya son buenos. Contar el de en medio es lo que demuestra que
lo que se publica no está filtrado.

📌 Y tiene el ancla que le falta a las demás: **el precedente de los 12 pips.**
No es una promesa de rigor, es un caso con fecha, número y consecuencia visible
en la pantalla de Néstor — el lote a la mitad.

⚠️ **Lo que NO se puede hacer con este texto:** publicarlo diciendo que el
problema está arreglado. Hoy lo único hecho son el listón y el diagnóstico, en
Intradía, y **nada de esto ha cambiado una sola señal de ninguna de las dos
apps.** Si se publica antes de tener el resultado, se publica tal cual está
escrito arriba: con la pregunta abierta a la vista.

## Lo que queda pendiente, y es concreto

Las dos mitades están construidas y las dos están **sin lanzar**. Cada una es
un botón, cada una contesta una pregunta distinta, y ninguna escribe nada:

1. **Intradía** — Actions → «Diagnóstico de la rejilla (ATR por semana)» → Run
   workflow. **7 créditos.** Dice si el derrumbe del arranque de semana es real.
2. **Swing** — Actions → «Diagnóstico de la rejilla diaria» → Run workflow.
   **14 créditos.** Trae **las fechas**, que es lo único que no se puede tener
   gratis, y con ellas el día de la vela estrecha y cuál de los dos arreglos es
   el fiel.

📌 Y la lección que este día añade a la de los PRIMOS: **la pregunta «¿está
hecho en la otra app?» encontró un problema que nadie estaba buscando** — y al
ir a contestarla bien, el número que yo había publicado se cayó y el problema
resultó ser **siete veces más frecuente** de lo que dije. Vale la pena hacerla
siempre, aunque la respuesta esperada sea «no aplica».

---

# Los dos diagnósticos corrieron, y dicen cosas OPUESTAS (2026-09-30)

Lanzados los dos seguidos, 21 créditos en total, **sin escribir nada**: los dos
workflows llevan `permissions: contents: read`.

| | veredicto calculado | qué significa |
|---|---|---|
| **Intradía** | `noSeMueve`, **7 de 7** | mi inferencia era FALSA |
| **Swing** | `cambiaLosStops`, **12 de 14** | la app mide el ATR de menos |

⚠️⚠️ **Y NO son contradictorios, porque NO preguntan lo mismo.** Es el detalle
que hay que entender antes de leer cualquiera de las dos tablas:

| | qué midió |
|---|---|
| Intradía | el ATR **al abrir la semana** contra el de media semana — una pregunta de POSICIÓN |
| Swing | el ATR **con y sin** las velas estrechas — una pregunta de NIVEL |

**La pregunta de Swing NUNCA se le hizo a Intradía.** Así que el `noSeMueve` de
allá dice «el ATR del lunes no está especialmente hundido»; **no** dice «quitar
las horas cerradas no cambiaría el ATR». Eso sigue sin medirse allí.

## Intradía: la inferencia del lunes era falsa. La NOVENA

```
             ATR arranque   ATR medio sem.   derrumbe   al limpiar   sube
  EUR       0.000766         0.000756      0.99×        1.04×   0.95×
  GBP       0.000605         0.000718      1.19×        1.09×   1.10×
  JPY       0.146960         0.143612      0.98×        1.08×   0.89×
  CHF       0.000708         0.000889      1.26×        1.11×   1.15×
  AUD       0.001540         0.001786      1.16×        1.08×   1.08×
  NZD       0.001957         0.002509      1.28×        1.14×   1.13×
  CAD       0.000967         0.000972      1.01×        1.03×   0.98×
```

5.000 velas, 180 arranques de semana, 3.285 velas de media semana, 1.289
quitadas al limpiar (25,8 %).

**El umbral del preregistro era 1,50× y el máximo real es 1,28×.** Tres pares
(EUR, JPY, CAD) salen POR DEBAJO de 1: el ATR del arranque es incluso algo más
ANCHO que el de media semana. Y en esos tres, limpiar la rejilla lo BAJA
(`sube` 0,95 · 0,89 · 0,98) — lo contrario de lo que predije.

⚠️ **El umbral NO se toca, y para eso estaba escrito antes.** El preregistro
decía literalmente «si el número real sale por debajo, el umbral no se vuelve a
tocar». **El paso 3 de Intradía no se hace.**

📌 **Lo que sí se ve, y es honesto decirlo:** hay un efecto leve y **en la
dirección que predije** en los cuatro pares donde el derrumbe pasa de 1,15
(GBP, CHF, AUD, NZD): limpiar los acerca a 1 (1,19→1,09 · 1,26→1,11 ·
1,16→1,08 · 1,28→1,14). El mecanismo existe; **es demasiado pequeño para
importar.** Eso no rescata la inferencia: la predicción era un derrumbe grande.

## ⚠️⚠️ Swing: es EL FIN DE SEMANA, y es inequívoco

```
velas estrechas: 51 de 300 (17,0 %)
rango mediano del par:  4,860e-3
rango de las estrechas: 1,320e-3   ← el 27 % de lo normal

  domingo      9 / 38
  lunes        0 / 44     ← CERO
  martes       2 / 44
  miércoles    1 / 44
  jueves       4 / 44
  viernes      0 / 43     ← CERO
  sábado      35 / 43     ← el 81 % de los sábados
```

**44 de las 51 estrechas (86 %) caen en sábado o domingo, y CERO en lunes y
viernes.** Twelve Data emite velas «diarias» de fin de semana en la serie de
Forex. El mercado cierra el viernes a las 22:00 UTC y abre el domingo a las
22:00, así que:

- **el sábado no tiene mercado NINGUNO** → el arreglo fiel es **QUITAR**;
- **el domingo tiene ~2 horas** → el fiel es **FUNDIR** con el lunes.

### 📌 Mi propio criterio preguntó lo que NO había que preguntar

`diaCulpable` imprimió **«NO HAY DÍA CULPABLE»** con el sábado a 35 de 43. No
es un fallo de cálculo: pedía que **UN** día concentrara el 70 % de las
estrechas, y el sábado solo llega al **68,6 %** — falla por punto y medio. Pero
el problema de fondo no es el umbral: **la respuesta es DOS días, y mi criterio
solo sabía buscar uno.**

⚠️ **NO se afloja el 70 % para que el sábado «gane».** Ése es exactamente el
momento para el que se escribe un listón antes. Y no hace falta: **el reparto
crudo decide solo** — 86 % en fin de semana, 0 % en lunes y viernes no necesita
ningún umbral para leerse.

📌 Es la lección de la sonda del oro con otra cara: **una medida puede estar
bien calculada y estar MAL PREGUNTADA.** Van dos veces en dos días.

### Y los dos arreglos que nombré tampoco son la respuesta, por lo mismo

El fiel es **un MIX** (quitar el sábado, fundir el domingo), que no es ninguna
de las dos opciones que escribí. ✅ Lo que salva la medición es que **los dos
arreglos miden casi igual** (EUR/USD +23,5 % contra +24,9 %), así que la
elección no cambia el veredicto — pero eso es suerte, no diseño.

### El tamaño, que es MUCHO mayor de lo que estimé

| | mediana | rango |
|---|---:|---|
| el **ATR** sube | **+18,5 %** | de +9,8 % a +31,3 % |
| el **stop de la app** sube | **+5,2 %** | de +1,0 % a **+80,8 %** |
| el **stop de la reversión** sube | **+18,5 %** | = el ATR entero (1,5 × ATR) |

**12 de 14 pares pasan el umbral del 2 %.** Yo había estimado ~10 % en el ATR;
el real es **+18,5 % de mediana**, casi el doble.

### ⚠️ EL HALLAZGO QUE NO ANTICIPÉ: el ATR no es lo que más mueve el stop

USD/JPY sube **+80,8 %** y NZD/CAD **+37,4 %**, cuando su ATR solo sube 31 % y
16 %. Con el ATR al 16,6 % del stop, el ATR explica **5,2** y **2,7** puntos —
el resto (**75,6** y **34,7**) viene de otra parte, y es aritmética sobre los
números medidos, no una hipótesis.

**Viene de `lo10`.** El stop es `(cierre − mínimo de 10 velas) + 0,5 × ATR`, y
al quitar 51 velas **«las 10 últimas» dejan de ser 10 días de calendario y
pasan a ser ~14**. Una ventana más larga alcanza fondos más profundos.

📌 **O sea que el efecto grande del arreglo no es el ATR: es que «10 días»
vuelva a significar 10 días.** Eso no estaba en ninguna de mis dos hipótesis, y
es la mitad del resultado. La medición contestó una pregunta que no se le hizo.

⚠️ Y es también el motivo de que el stop de la app sea **el que menos sube de
mediana** (+5,2 %) y a la vez **el que más sube en el extremo** (+80,8 %): son
dos mecanismos distintos sumados, no uno.

## Lo que esto autoriza: NADA. Y lo que queda pendiente

El propio informe lo dice y el preregistro lo decía antes: **es un
diagnóstico.** Cambiar la rejilla cambia el DATO de entrada, así que cambia
EMA20, EMA50, RSI, ATR y los soportes a la vez — y eso va al banco de pruebas
con su propio listón escrito antes, nunca de pasada.

📌 Y lo que **no** se puede citar en contra: «aquí los filtros no funcionan,
siete familias medidas y siete fallando». **Esto no es un filtro.**

**Lo siguiente, y NO se empieza sin que Néstor lo confirme:**

1. **Un preregistro nuevo para el cambio de rejilla en Swing**, con el mix
   (quitar sábado, fundir domingo) escrito antes de medir.
2. **La medición completa en el banco de pruebas** — mismas señales, mismos
   días, vara neutra, spread por par, mitades. Es lo único que dice si la app
   MEJORA, no solo si cambia.
3. ⚠️ **Y hacerle a Intradía la pregunta de Swing**, que nunca se le hizo: no
   «¿se hunde el ATR del lunes?» sino «¿cuánto sube el ATR al quitar las horas
   cerradas?». El `noSeMueve` de allá no contesta eso.

⚠️ **Lo que NO cambia mientras tanto:** los números medidos de las dos apps
siguen describiendo lo que las apps hacen de verdad (Swing −0,03, Intradía
−0,13), porque se midieron con estos mismos datos. Una app con otra rejilla
sería **otra app** y habría que medirla desde cero.

---

# Los tres puntos de arriba, construidos (2026-10-01)

Néstor pidió los tres seguidos. Están los tres hechos y **ninguno ha corrido
todavía**: lo construido son el listón, la medición y las comprobaciones. Nada
toca un archivo de ninguna de las dos apps y los dos workflows van con
`permissions: contents: read`.

## 1 y 2. Swing: el listón del cambio de rejilla, y la medición completa

```
app/scripts/lib/rejilla-limpia.mjs             la limpieza (pura)
app/scripts/lib/preregistro-rejilla-swing.mjs  el listón, fecha 2026-09-30 dentro
app/scripts/medir-rejilla-swing.mjs            la medición, 14 créditos
app/scripts/prueba-rejilla-limpia.mjs          73 comprobaciones, sin internet
.github/workflows/rejilla-swing.yml            solo a mano, permiso de LECTURA
```

**El arreglo es el MIX**: quitar el sábado (no tiene mercado ninguno), fundir
el domingo con el lunes (tiene ~2 horas, 22:00-24:00 UTC). Lo dictó el reparto
medido —44 de las 51 velas estrechas en fin de semana, CERO en lunes y
viernes— aplicando la regla que el listón anterior ya tenía escrita.

⚠️ Y queda dicho que fue una limitación de cómo escribí aquel listón: nombré
los dos arreglos **por separado** y el fiel resultó ser **uno por día**, que no
era ninguna de las dos opciones sueltas.

### ⚠️⚠️ Lo que hace esta medición distinta de todas las anteriores

**LAS SEÑALES NO SON LAS MISMAS.** No es un filtro que puntúe las señales de
hoy: cambia el DATO con el que se calculan, así que cambia EMA20, EMA50, RSI,
ATR y los soportes a la vez. Es **«la app contra OTRA app»**, o sea dos
muestras independientes.

Y eso tiene un número: con resultados por operación que van de −1 a +1, el
error típico de cada media sobre ~1.800 operaciones ronda **0,024 por unidad
de riesgo**, o sea **MÁS que el umbral del listón (0,02)**. Un total mejor
puede ser ruido.

📌 **Lo que el ruido no hace es repetirse en las dos mitades.** Por eso el
criterio de las mitades no es un adorno de rigor: es el único que distingue
una mejora de un reparto afortunado. Está escrito así dentro del listón.

### Los cuatro resultados posibles, escritos antes

| veredicto | qué significa |
|---|---|
| `mejora` | pasa los cinco criterios → se le PROPONE a Néstor encenderla |
| `noPasa` | el total mejora pero falla un criterio. No se enciende |
| `igual` | la rejilla no mueve el resultado → el argumento deja de ser el rendimiento y pasa a ser que el stop sea honesto. Decisión de Néstor |
| `empeora` | ⚠️⚠️ **NO autoriza quedarse con los datos sucios** |

⚠️ El cuarto es el que más falta hacía cerrar **antes** de verlo: que la
rejilla de hoy mide el ATR de menos es **aritmética, no opinión**, y un sistema
que solo «funciona» con un dato mal medido no funciona — funciona el error. Lo
que un «empeora» autorizaría es volver a mirar la GEOMETRÍA sobre la rejilla
buena, nunca volver a la mala. Hay una comprobación que falla si alguien borra
ese texto.

### Se miden DOS cosas, y la segunda no es un adorno

**A) todo en la rejilla limpia** — señales y resolución. Es la que decide,
porque es la app que existiría.

**B) señales limpias juzgadas en la rejilla de HOY** — diagnóstico, para
separar el efecto de las SEÑALES del de la RESOLUCIÓN.

⚠️ **B no es hipotético y ya costó datos reales.** El comentario de
`resolver.mjs` lo lleva escrito: la vela de domingo del 2026-08-09 hizo que
`indexOf` devolviera −1 y **8 señales reales quedaron «caducada» para
siempre**, sobre 18 visibles. La rejilla sucia no solo mueve el stop: ya se
comió casi la mitad de un día de historial.

### Los cinco criterios, y el que no es obvio

Umbral 0,02 · mejora en las DOS mitades · **aguanta 0,5 de swap** · la app no
baja del 70 % de sus señales · ningún par aporta más del 40 % de la mejora.

⚠️ El del swap pesa más aquí que en otras mediciones y por un motivo propio:
**la rejilla limpia tiene menos velas, así que `diasTardados` baja y el swap
medido baja con él.** Parte de cualquier mejora podría ser eso y nada más — una
operación que «dura 10 días» en vez de 12 paga dos noches menos sin que el
precio haya hecho nada distinto.

### 📌 Un detalle de coma flotante que decidía veredictos

`−0,06 − (−0,04)` en JavaScript **no da −0,02**, da −0,019999999999999997. Sin
una tolerancia, un resultado que cae exactamente en el umbral se iría al lado
cómodo por el último bit de un decimal, y el veredicto dependería de algo que
nadie escribió en ningún listón. Lo cazó la comprobación del borde exacto.

**Comprobado que las pruebas MUERDEN**, con el daño verificado en el archivo
antes de darlo por bueno: quedarse el cierre del domingo tumba 2 · fundir en
`i+1` a pelo tumba 3 · dejar el domingo final en la serie tumba 2 · quitar una
fecha ilegible tumba 5.

Y la plomería se probó con un mercado inventado antes de gastar un crédito: la
salida de `limpiar` entra en `generarSenales` y en `resolver` sin tocar la app,
porque las dos reciben la rejilla **como parámetro**.

## 3. Intradía: la pregunta de Swing, que allí nunca se hizo

Néstor lo señaló bien: «el "no" de Intradía solo contesta la primera». El
`noSeMueve` del 2026-09-30 contesta **«¿se HUNDE el ATR al abrir la semana?»**
—una pregunta de POSICIÓN—; Swing midió **«¿cuánto SUBE al quitar las horas
cerradas?»** —una de NIVEL—.

`cuantoSubeElATR` y `huecoDeApertura` en `rejilla-atr.mjs`, con el listón
ampliado y 110 comprobaciones (eran 85).

### El umbral es 7 % y en Swing 2 %. Derivado, no copiado

| | stop típico | spread | el spread pesa | umbral |
|---|---:|---:|---:|---:|
| Swing | ~155 pips | ~2 | 1,3 % | **2 %** |
| Intradía | ~30 pips | ~2 | **6,7 %** | **7 %** |

El mismo bróker y el mismo spread, cuatro veces más peso. Copiar el 2 % habría
sido traerse una suposición que aquí es falsa.

### ⚠️⚠️ El estadístico que decide NO es la mediana, y me lo corrigió el mercado sintético

Escribí la mediana del cociente como «la que decide». El mercado sintético
—escrito para TENER el efecto— la desmintió **antes de correr nada real**:

| | |
|---|---:|
| mediana del cociente | **1,000 EXACTO** |
| p90 del cociente | 1,32 |
| velas que suben más del 7 % | **23,9 %** |
| techo estructural (velas que PUEDEN cambiar) | 46,7 % |

Con el efecto delante, la mediana dice que no pasa nada. Y no es un fallo: es
aritmética de esta app. `atrWilder` de Intradía tiene una **ventana DURA de 60
velas**, así que solo cambian las velas con horas cerradas dentro de su
ventana. Más de la mitad no puede cambiar y la mediana se queda clavada en 1.

📌 **Y ahí está la diferencia de fondo con Swing, que es lo que hacía falta
entender para hacer bien la pregunta:** allá `atrWilder` recorre **la serie
ENTERA**, así que quitar velas cambia TODOS los valores y una mediana los ve.
Aquí el efecto es **LOCAL**. El mismo estadístico, la misma pregunta, y no
significa lo mismo en las dos apps.

Decide la **PROPORCIÓN de velas de mercado afectadas**, con mínimo del 15 %:
la app puede dar señal en cualquier hora de mercado y en cada una pone el stop
con el ATR de esa hora, así que lo que importa es en qué fracción de esas horas
el stop sale desviado más de lo que cuesta entrar.

⚠️ Corregir una medida tras verla fallar en un mercado **sintético** no es
corregir un umbral tras ver un resultado: lo sintético enseñó que la medida
estaba mal elegida, no cuál es la respuesta. Es exactamente lo que ya había
pasado con `atrMedioGlobal` en ese mismo archivo.

### ⚠️⚠️ Y mi mecanismo candidato era FALSO. El DÉCIMO

Para explicar por qué el ATR apenas se mueve habiendo quitado un 25,8 % de
velas 5,2× más estrechas, propuse: al limpiar, la primera vela de la semana
mide su rango contra el cierre del **viernes** y se come el hueco del fin de
semana.

**Falso, y lo desmintió la comprobación que escribí para sostenerlo.** En la
rejilla limpia de Intradía **la FRONTERA se conserva** (domingo 21:00-23:00
UTC, donde el cambio de hora decide si hubo mercado), así que **la vela
anterior a la apertura es LA MISMA en las dos rejillas**: 0 de 19 arranques con
el cierre previo distinto. No hay ningún hueco que comerse — la frontera hace
de puente.

Es el **décimo** mecanismo convincente de este proyecto que resulta falso al
medirlo, y **el segundo en dos días** (el anterior fue el derrumbe del lunes).
La explicación verdadera es la ventana dura de 60 velas, y ésa sí está medida.

📌 La medición **se queda** y el informe imprime **las dos fechas** del cierre
previo: si algún día la fuente dejara de emitir las horas de frontera, el
puente desaparecería y el mecanismo volvería a estar en juego. Un cociente
solo lo esconderría.

### Y lo que YA se sabía de la otra mitad, dicho en vez de callado

En la corrida del 2026-09-30 el ATR del **arranque** sube +9 % (GBP), +11 %
(CHF), +8 % (AUD) y +14 % (NZD), y **baja** en EUR, JPY y CAD. O sea **4 de 7
por encima del umbral: sin mayoría.** Esa parte de la pregunta de Swing ya
tenía respuesta y estaba impresa en el log.

## Cómo se verificó todo esto

Lint, build y **todas** las pruebas sin internet en los dos repos (31 en Swing,
24 en Intradía). Los **59 gemelos** siguen idénticos.

**Comprobado que las pruebas de Intradía MUERDEN**, con el daño verificado en
el archivo antes de darlo por bueno: decidir con la mediana tumba 1 · tirar la
frontera al limpiar tumba 2.

Y el informe de Intradía se corrió **de punta a punta con un mercado
inventado**, no solo compilando: se sustituyó el lector de velas por uno falso
y se leyeron las dos secciones nuevas enteras. Mereció la pena — una línea
larga salía sin cortar y la columna de la mediana estaba rotulada como «la que
decide» cuando ya no lo era.

## Lo siguiente, y son dos botones

Los dos están construidos y **sin lanzar**. Ninguno escribe nada:

1. **Swing** — Actions → «¿Mejora la app con la rejilla limpia?» → Run
   workflow. **14 créditos.** Es el que contesta si la app mejora.
2. **Intradía** — Actions → «Diagnóstico de la rejilla (ATR por semana)» → Run
   workflow. **7 créditos.** Ahora contesta también la pregunta de Swing.

⚠️ **Y lo que ninguno de los dos autoriza:** encender nada. Cambiar la rejilla
en la app sería una decisión aparte, de Néstor, con su propio PR, su prueba y
su verificación en navegador como todo lo demás de este repositorio.

⚠️ **El paso 3 de Intradía del preregistro anterior sigue sin hacerse**, y eso
no cambia: el derrumbe del lunes midió 1,28× contra el 1,50 pedido y **el
umbral no se vuelve a tocar**. Para eso se escribió antes.

---

# La rejilla limpia YA CORRE EN LA APP (2026-10-06). Solo Swing

Néstor lo aprobó con el argumento escrito, y conviene citarlo porque es el que
manda sobre todo lo demás:

> «sí vale la pena cambiarlo, **pero no por el resultado — por honestidad del
> dato**, y porque es la clase de arreglo que si no se hace ahora se queda ahí
> para siempre. Y hay un segundo motivo que no es de opinión: la vela de
> domingo ya se comió 8 señales reales del historial, que es lo único
> irrecuperable del proyecto.»

```
app/scripts/lib/velas.mjs          limpia POR DEFECTO · rejilla: 'limpia' | 'cruda'
app/scripts/lib/rejilla-diaria.mjs `nochesEntre` — noches de CALENDARIO
app/scripts/lib/resolver.mjs       escribe `noches` al lado de `diasTardados`
app/scripts/lib/backtest-nucleo.mjs  cobra el swap por `noches ?? diasTardados`
app/scripts/lib/rejilla-limpia.mjs la vela fundida conserva `c`
app/scripts/prueba-rejilla-limpia.mjs  101 comprobaciones (eran 73)
```

## ⚠️⚠️ SE ENCENDIÓ CON EL VEREDICTO EN CONTRA, Y ESO ES LO IMPORTANTE

La medición del 2026-10-02 dijo **`igual`**: −0,035 con la rejilla sucia contra
−0,040 con la limpia, dentro del ruido de 0,024, y **cuatro de los cinco
criterios fallaron**. O sea que la app **no mide mejor** así.

Se cambió igual, y la razón estaba escrita en el listón ANTES de medir: *que la
app mida peor con datos honestos NO autoriza quedarse con los datos sucios*.
Que la rejilla de hoy mide el ATR de menos es **aritmética, no opinión** — y un
sistema que solo «funciona» con un dato mal medido no funciona: funciona el
error.

📌 Es la primera vez en este proyecto que se cambia algo de la app **sin que el
número lo premie**. Y es justo por eso que el listón se escribe antes: si el
criterio hubiera sido «solo si mejora», este arreglo no se habría hecho nunca.

## Se limpia EN UN SOLO SITIO y por defecto

`obtenerVelas(llave, { rejilla })` limpia de serie. Un guion nuevo que se
escriba mañana se lleva el dato bueno sin que nadie se acuerde de nada.

⚠️ **La asimetría de siempre:** olvidarse de limpiar le da a alguien un stop
calculado con días que no existieron; pedir `'cruda'` sin querer compara lo
mismo contra lo mismo y **se ve**. Los dos errores no cuestan igual, así que el
seguro va de serie.

⚠️ **El mínimo de barras se comprueba DESPUÉS de limpiar.** «Suficientes días
para calcular los indicadores» son días de MERCADO: un sábado no aporta nada a
una EMA20, y comprobarlo antes dejaría pasar una serie que parece de 60 días y
trae 43 útiles.

**Cruda solo dos guiones**, los que estudian la rejilla misma:
`medir-rejilla-diaria` (su trabajo ES mirar las velas de fin de semana) y
`medir-rejilla-swing` (compara las dos). El manifiesto va **a mano** en el
bloque 11 de la prueba, por el mismo motivo que GEMELOS/PRIMOS, y **falla si
aparece un guion nuevo sin decidir**.

## ⚠️ EL HISTORIAL NO CORRÍA RIESGO, y se comprobó antes de tocarlo

Las dos mitades, verificadas y no supuestas:

- **El resolver ya buscaba la primera vela POSTERIOR** cuando falta la exacta
  (se arregló el 2026-09-15 por este mismo fallo). Humo de punta a punta: una
  señal fechada en domingo y otra en sábado, con sus fechas ya fuera de la
  serie, dieron **caducadas 0** y se resolvieron las dos.
- **La ventana sigue cubriendo los MISMOS días de calendario.** Se quitan
  velas, no se acorta el periodo: `fechas[0]` sigue a ~300 días. Si se hubiera
  acortado, señales de hace meses habrían caducado de golpe.

## ⚠️⚠️ LAS NOCHES PASAN A CONTARSE POR CALENDARIO, y cerrarlo era OBLIGATORIO

Con la rejilla sucia, contar velas contaba noches **por casualidad**: había una
vela por cada día del calendario, fin de semana incluido. Al quitarlas, un
**viernes→lunes es UNA vela y TRES noches** — y el bróker cobra las tres.

Dejarlo en velas habría cobrado **~28 % menos de swap del real**, o sea que
**todas las reglas parecerían mejores de lo que son**: exactamente la dirección
del error que este proyecto lleva meses cerrando (el spread único por par, el
swap a cero). **Un arreglo de honestidad del dato que introduce una exageración
nueva no es un arreglo.**

`diasTardados` **se queda** —es lo que dice su nombre y está escrito en el
historial de meses atrás— y `noches` se añade al lado. Quien lo usa hace
`noches ?? diasTardados`, que en la rejilla vieja daba el mismo número: ni un
resultado antiguo cambia.

## Dos errores míos, y los dos los cazó algo que no era el lint

📌 **Mi propia comprobación tenía un agujero.** Buscaba `rejilla: 'cruda'` en
el archivo entero, y **el COMENTARIO que explica la opción ya la satisfacía**:
al quitarle el opt-out de verdad a `medir-rejilla-swing`, la prueba siguió en
verde. Acotada a la llamada (`obtenerVelas(...)`). Es **«contar apariciones no
es leer»**, la lección de la sonda de FX Blue, otra vez.

Y conviene ver cómo se destapó: el `grep` con el que verifiqué el daño dijo
«queda 1 ocurrencia» y **esa 1 era el comentario**. Sin mirar las dos líneas no
habría sabido si el daño se aplicó o si la prueba no muerde — que es la razón
exacta por la que la regla dice **comprobar el daño en el archivo**.

📌 **Y un error real en el código, cazado solo por el humo de punta a punta:**
`noches` se contaba desde la primera vela mirada y daba **CERO** en una
operación que entró el domingo y se resolvió el lunes. Una noche pagada que
desaparecía. La entrada es al **cierre del día de la señal**, así que se cuenta
desde ahí.

## Cómo se verificó

101 comprobaciones sin internet (eran 73), lint, build, las **31 pruebas** y
los **59 gemelos** idénticos. **Comprobado que las nuevas MUERDEN**, con el
daño verificado en el archivo antes de darlo por bueno: dar la vuelta al valor
por defecto tumba 1 · quitar el opt-out tumba 1 · **un guion nuevo sin decidir
su rejilla tumba 1** · cobrar el swap por velas tumba 2.

Y de punta a punta con un mercado inventado que trae fines de semana flojos (el
5 % del recorrido): 400 velas → 286, **solo lunes a viernes** (57/57/58/57/57),
los setups siguen saliendo, el ATR sube un 34 % y el stop entre el 9 y el 38 %.

⚠️ Ese +34 % es de un mercado inventado más extremo que el real a propósito; el
número MEDIDO sobre producción es **+18,5 % de mediana**. No confundirlos.

## ⚠️ `medicion.js` y el banco de pruebas

Su propia cabecera dice que re-correr el banco al cambiar el cálculo **«no es
opcional — es la mitad del cambio»**, y cambiar la rejilla es más que cambiar
un umbral. Se lanzó en la misma rama y los números se actualizaron antes de
fusionar.

📌 **Y hay un motivo nuevo para re-correrlo que no existía antes:** el swap
ahora se cobra por noches de calendario, así que las filas que lo barren
cambian **aunque la rejilla no hubiera cambiado**. Dos razones distintas, el
mismo botón.

### Lo que cambió en pantalla, con los números

Corrida del 2026-10-06, **1.343 días** (2021-08-09 a 2026-10-06).

| fila de la pantalla | antes | ahora |
|---|---|---|
| la app (su geometría, con spread) | 2.320 · 56 % · −0,03 | **2.095 · 56 % · −0,04** |
| la app con la vara neutra | 2.331 · 48 % · −0,05 | **2.103 · 49 % · −0,04** |
| la reversión M2 | 872 · 55 % · +0,051 | **870 · 54 % · +0,05** |

⚠️ **Los 1.343 días NO son menos periodo que los 1.436 de antes.** Es el mismo
calendario: lo que baja es el número de VELAS, porque las de fin de semana ya no
se cuentan como días. Sin decirlo, se lee como que se perdieron tres meses de
historia.

⚠️⚠️ **Y `reversion.porRiesgo` CAMBIÓ DE SIGNIFICADO, con el parecido de los
números tapándolo:** 0,051 era la fila **pagando 0,5 pips de swap por noche** y
0,05 es la de **solo spread**. De un vistazo parece «casi no se movió» y no es
eso. Se cambió para que las tres filas lleven el mismo peaje —spread por par y
nada de swap—, porque enseñar la app sin swap y la reversión con swap la
castigaba a ella sola y hacía la comparación injusta **en la dirección cómoda**.

📌 Es la familia de siempre de este archivo —un número bien calculado que
describe otra cosa de la que dice describir— pero por una cara nueva: aquí lo
que engaña no es el número viejo, es que el nuevo se le PAREZCA.

### De paso, «comprar la caída» dejó de pasar su listón

Con la rejilla limpia y el swap por noches de calendario, `C10` da 1.772 ops ·
53 % · **+0,041**, gana en las dos mitades (+0,005 / +0,073)… y **falla el
criterio del swap**: pagando 0,5 pips por noche queda en **−0,003**.

El 2026-09-07 pasaba los seis. Ahora pasa cinco.

⚠️ **Eso NO cambia nada: ya corría en la sombra y sigue en la sombra.** Y el
criterio no se afloja — está escrito desde antes por qué existe: «una regla que
solo gana con swap cero no gana en una cuenta real». Lo único que dice este
número es que la regla era algo más frágil de lo que parecía, y que parte de su
margen venía de contar las noches de menos.

---

# La rejilla, cerrada para suscriptores (2026-10-06). La DÉCIMA de la serie

Néstor pidió guardar la explicación con las otras nueve —el volumen,
TradingView, la correlación, el swap, la actividad, el margen de error,
Historial contra Diario, las apps contra el mercado y el oro—.

⚠️ **Esta NO sustituye a «La rejilla de velas, explicada para suscriptores» del
2026-09-30: la CIERRA.** Aquélla se publicó con la pregunta abierta y con una
promesa escrita dentro — *«se está midiendo, y si sale que no importa, se lo
contamos igual»*. Esto es la promesa cumplida, y la respuesta resultó ser la
incómoda. **Hay que publicar las dos juntas, en ese orden**, porque el valor
está en que se vea la una contestando a la otra.

## El texto

> **Lo prometido: medimos la rejilla, y les contamos el resultado aunque no nos
> favorezca.**
>
> El 30 de septiembre les contamos que habíamos encontrado algo raro en los
> datos y que todavía no sabíamos si importaba. Esto es la respuesta.
>
> **Lo que encontramos.** Nuestro proveedor de precios emite velas «diarias»
> de sábado y domingo, y el mercado de Forex esos días está cerrado — abre el
> domingo a las 5 de la tarde (hora de Colombia) y nada más. Esas velas traen
> el **27 %** del recorrido normal de su par. De cada 300 velas, **51 eran
> así, y 44 de esas 51 caían en fin de semana**. Cero en lunes y cero en
> viernes.
>
> **Por qué importaba.** La app calcula su stop con aritmética, no con
> opinión: mide cuánto se mueve el par y pone el stop a esa distancia. Meta
> velas de fin de semana en esa medida y el par parece moverse menos de lo que
> se mueve. Y había un segundo efecto que no habíamos previsto: cuando la app
> dice «el mínimo de los últimos 10 días», con sábados y domingos contando
> como días **esos 10 días eran en realidad unos 14**.
>
> Medido: la medida del movimiento salía **un 18,5 % por debajo** de lo real, y
> en 12 de los 14 pares eso movía el stop.
>
> ### ⚠️ Y ahora la parte que casi nadie les va a contar: lo arreglamos aunque medía PEOR
>
> Pusimos las dos versiones de la app a competir sobre cinco años de mercado
> real, con los costes descontados. El resultado:
>
> | | con las velas de fin de semana | sin ellas |
> |---|---:|---:|
> | por cada dólar arriesgado | −0,035 | **−0,040** |
>
> **La versión arreglada midió un poco PEOR.** La diferencia está dentro del
> margen de ruido, así que lo honesto es decir que miden igual — pero desde
> luego no mejoró.
>
> **Y la cambiamos igual.** Por dos razones:
>
> **1. Que el dato estaba mal medido no es una opinión, es una resta.** Un
> sábado sin mercado no es un día de mercado. Un sistema que solo «funciona»
> con un número mal calculado no funciona: funciona el error. Y el día que
> deje de funcionar, nadie va a saber por qué.
>
> **2. Esto ya nos costó algo que no se puede recuperar.** El 9 de agosto de
> 2026 la app anotó 6 señales, y las anotó con fecha de **domingo**, porque esa
> vela existía. Días después esa vela desapareció de la serie y el programa que
> juzga las señales no supo dónde buscarlas. **Se perdieron 8 señales reales de
> 18 que había.** Casi la mitad del registro de ese día, y no por un error de
> mercado: por un detalle del calendario de nuestro proveedor. Eso ya está
> arreglado por dos caminos distintos, y este es el segundo.
>
> ### Lo que esto significa para usted, en concreto
>
> **Los stops van a salir un poco más anchos que antes.** No es un error, es la
> corrección: antes estaban estrechos porque la medida venía corta. Y con un
> stop más ancho, **el lote baja para arriesgar lo mismo** — la calculadora de
> la app lo hace sola, pero los números se van a ver distintos.
>
> Ya pasó una vez, en agosto de 2026, y por la misma familia de problema: los
> stops salían de **12 pips en un par que se mueve 40 en un día tranquilo**. Se
> midió, se arregló, y se duplicaron. Esto es más pequeño, pero es lo mismo.
>
> ### Lo que esto NO hace, y hay que decirlo
>
> **No hace que la app gane.** Sigue midiendo unos 3 o 4 centavos de pérdida
> por cada dólar arriesgado, y ese número está en la pantalla de mediciones,
> dentro de la app. Arreglar la rejilla no lo mueve — eso es justo lo que la
> medición nos dijo.
>
> Lo que hace es que **cuando la app le diga «arriesgue 30 pips», esos 30 pips
> signifiquen 30 pips.**
>
> ### Y por qué este es el mensaje que más les dice sobre nosotros
>
> Cualquiera publica un hallazgo cuando el número le sale bien. Nosotros les
> dijimos en septiembre que estábamos midiendo algo, les prometimos el
> resultado fuera cual fuera, el resultado salió **en contra del cambio**, y lo
> hicimos de todas formas y se lo estamos contando.
>
> Si algún día les decimos que algo de esta app funciona, esta es la razón para
> creerlo.

## Por qué esta vale más que las nueve anteriores

📌 Las otras explican una decisión ya tomada, o una pregunta abierta. **Esta es
la única que cierra un círculo entero delante del lector**: promesa escrita con
fecha → medición → resultado desfavorable → decisión → consecuencia visible en
su pantalla (el lote). No hay forma de fingir eso después.

📌 Y el ancla sigue siendo el precedente de los **12 pips** de agosto: un caso
con fecha, número y una consecuencia que Néstor vio en su propia app.

⚠️ **Lo que NO se puede hacer con este texto:** presentarlo como una mejora del
rendimiento. Dice lo contrario, y ahí está su fuerza. Si alguien lo reescribe
en plan «hemos mejorado la app», se cae el único argumento que tiene.

---

# El reloj de GitHub, MEDIDO sobre un mes: 21 %, no «se salta horas» (2026-10-06)

Néstor pidió revisar que las dos apps estuvieran al día y sin fallos. Los 17
workflows estaban en verde y ningún archivo publicado estaba roto ni truncado.
Lo que salió fue otra cosa, y salió de contar en vez de mirar las últimas filas.

## El número

Corridas reales por día hábil, 22 días seguidos (2026-09-10 a 2026-10-05):

| programa de Intradía | debería | corre | cumple |
|---|---:|---:|---:|
| Vigía por hora (`20 * * * 1-5`) | 24/día | **5,0** | **21 %** |
| Publicador del barrido (2 crones) | 48/día | **10,1** | **21 %** |

No es un día malo: es **todos los días**, sin excepción, con huecos de mediana
5 horas y máximo 9, y retrasos de mediana 29 minutos y máximo 59 sobre el
minuto programado.

📌 **CORREGIDO EL MISMO DÍA, unas horas después: aquí decía 4,2 · 7,5 y 17 %
· 16 %.** Esa primera cuenta contaba los días con la ventana mal alineada
(metía días sin corrida de los extremos). Al rehacerla sobre los 22 días
hábiles exactos salen 5,0 y 10,1, o sea **21 % los dos**. El veredicto no
cambia —sigue siendo un desastre— pero los números de abajo sí, y de aquí salía
la cuenta de créditos.

⚠️ **Esto desmiente por tamaño lo que decía esta memoria.** Estaba escrito «3
corridas donde tocaban 13» (23 %, medido una vez el 2026-08-09) y «huecos de
7,6 h». Lo primero era una muestra de un día; lo segundo describía el síntoma
sin el ritmo. **Nadie lo había contado sobre un mes**, y el número real es peor
y constante.

## Lo que NO rompe, y hay que decirlo antes de lo que sí

La app de Intradía **nunca se queda sin datos**: el publicador, aunque corra 7
veces en vez de 48, publicó hace minutos, y las velas de una hora **ya
cerradas no se mueven**. Lo que se degrada es el **historial**: si el vigía solo
mira 4 veces al día, una señal que apareció y se resolvió entre dos miradas no
queda anotada nunca — y el historial es lo único del proyecto que no se puede
volver a fabricar.

📌 Swing **no tiene este problema**, y es su propio arreglo el que lo demuestra:
su vigía corre una vez al día y los **tres crones de respaldo** (2026-09-07)
funcionaron — el lunes 5 dispararon los tres (22:11, 22:43, 22:55, o sea más de
6 horas tarde) y `yaCorrioHoy` dejó trabajar al primero y saltar a los otros dos.
Sin esos tres intentos, con un 17 % de cumplimiento, Swing perdería días enteros
de historial a menudo.

⚠️ **La conclusión que esto sugería, sin medir todavía:** Intradía necesita algo
equivalente —varios intentos por hora con un guardián de «ya corrió esta hora»—
o aceptar por escrito que su historial tiene agujeros.

✅ **RESUELTO el mismo día, y por un camino distinto del que yo propuse ahí.**
Al medir la CAUSA apareció que el freno de GitHub es **por entrada de cron**, no
por workflow, así que el arreglo no son «varios intentos con guardián» sino
**24 entradas DIARIAS en vez de una horaria** — y entonces el guardián sobra.
Ver la sección «El freno de GitHub es POR ENTRADA de cron» más abajo.

📌 Y conviene ver que mi propuesta de aquí no era mala, era **más caja que la
necesaria**: habría metido código (un `yaCorrioEstaHora` nuevo, con sus
pruebas) para arreglar algo que se arregla cambiando la forma del cron. Medir la
causa antes de diseñar el remedio ahorró un guardián entero.

## ⚠️⚠️ Y un número de ESTA memoria que estaba mal por un factor de 6

Aquí está escrito que Intradía gasta **511 créditos de los 800** al día (336 del
publicador + 168 del vigía + 7 del reporte). Esa cuenta supone que los crones
disparan. Con la cadencia real:

| | supuesto | real |
|---|---:|---:|
| publicador (7 créditos/corrida) | 336 | **71** |
| vigía (7/corrida) | 168 | **35** |
| reporte | 7 | 7 |
| **total de 800** | **511** | **≈ 113** |

⚠️ **Y ESE «≈ 89» QUE DIJE PRIMERO TAMBIÉN ESTABA MAL**, por la misma ventana
mal alineada. El real medido es **≈ 113**. Dos números equivocados seguidos
sobre la misma cuenta, el mismo día, y los dos en la dirección cómoda (hacia
«hay más holgura de la que hay»). Lo que lo arregló no fue más cuidado: fue
volver a contar fijando los 22 días hábiles exactos en vez de dejar que la
ventana los eligiera.

Swing gasta 36 (14 vigía + 7 reporte + 15 oro).

📌 **Esto importa porque ya bloqueó una decisión.** El 2026-09-30 se dejó la
pregunta del petróleo y del oro en «lo decide Néstor porque cuesta créditos»,
contando el margen con los 511. El margen real es siete veces mayor. Es el mismo
patrón que el «medio mega» de `barrido.json`, que era 52 KB y bloqueó una mejora
mes y medio: **un número inflado en la memoria no es un detalle, es una decisión
que no se toma.**

⚠️ Y el aviso correspondiente: **arreglar la cadencia subiría el gasto.** Si
algún día el vigía de Intradía corre de verdad 24 veces, son 168 créditos, no 29.
La holgura es holgura mientras el reloj falle.

---

# La rejilla, confirmada por un proveedor DISTINTO (2026-10-06)

Al comparar los datos de las apps contra fuentes externas —lo que pidió Néstor—
apareció la mejor evidencia que tiene el proyecto del problema de la rejilla, y
no viene de datos propios.

Se tomó EUR/USD y se comparó contra **Alpha Vantage**, calculando además el RSI
de Wilder **a mano** sobre sus cierres para no fiarse tampoco de su número:

| medida de EUR/USD al 2026-10-05 | la app | independiente |
|---|---:|---:|
| RSI(14) | **13,70** | **18,90** |
| mi RSI(14) sobre los cierres de Alpha Vantage | — | 19,45 ← reproduce el suyo |
| mi RSI con período **10** | — | **14,46** ← aquí cuadra con la app |
| máximo de «20 días» | **1.15572** | 1.16530 (20 días de mercado) |
| máximo de **14 días de mercado** | — | **1.15560** ← cuadra a 1,2 pips |

**Las dos medidas dicen lo mismo por caminos distintos: los «20 días» de la app
son 14 días de mercado, y su «RSI de 14» se comporta como un RSI de 9-10.**

📌 Es exactamente lo que predice la rejilla sucia (velas de sábado y domingo
contadas como días completos), y es la primera vez que se confirma **desde
fuera**, con otro proveedor y con el cálculo hecho a mano en vez de aceptando el
número publicado. Hasta hoy todo lo que sostenía ese hallazgo eran datos propios
medidos con herramientas propias.

⚠️ **Y lo que NO cambia:** las dos lecturas marcan «extremadamente sobrevendido»
y la conclusión de mercado es la misma. Lo que cambia es que la de la app
**exagera hacia el extremo**, que es justo la dirección en la que un ATR
subestimado deja el stop demasiado estrecho.

📌 Esto refuerza el PR de la rejilla limpia y no lo sustituye: el veredicto del
banco sigue siendo `igual` en rendimiento, y el motivo para encenderla sigue
siendo la honestidad del dato, no el resultado.

## Y lo que la comparación dijo de bueno, que era el riesgo de fondo del proyecto

Diez puntos comparados contra seis mesas externas (Sucden, RoboForex, ING,
Rabobank, Deutsche Bank, FXStreet/Myfxbook) el mismo día: **coinciden en los
diez**, dos de ellos al segundo decimal (el mínimo de EUR/USD a 1,7 pips, el
USD/CHF a 1 pip). Y el H1 de Intradía dando USD y CHF como los más débiles de
las últimas horas coincidió con OCBC diciendo que «la demanda de refugio que
apoyó al franco se está desvaneciendo».

⚠️ **Las apps MIDEN bien. Eso no es que ACIERTEN.** Un termómetro que coincide
con todos los demás termómetros es un buen termómetro y no sabe si va a llover.
La frase va a la landing y ya está escrita así en la explicación para
suscriptores del 2026-09-29.

## El parte entregado

Artifact privado (única copia del análisis; si se pierde el enlace se rehace
desde los datos, que siguen publicados):
https://claude.ai/artifact/GzQxXdfcjVZy2w2pq8SC3A

Cinco pares de Swing y cinco de Intradía con entrada, stop y objetivo, elegidos
por mí **sin usar ninguna señal de las apps ni ninguno de los experimentos** —
lo pidió así. Lo que más valió del ejercicio, y conviene reusarlo:

📌 **La matriz de correlación de la app convirtió «cinco operaciones» en «tres
apuestas».** Aplicando el lado a cada par: NZD/USD venta y EUR/USD venta dan
**+0,79 efectivo** y USD/CAD compra con EUR/USD venta **+0,68** — la misma
apuesta al dólar expresada tres veces. Solo EUR/CHF y GBP/CAD salieron
independientes de todo. Es el uso para el que existe `riesgoEntreSenales`, y
aplicado a mano sobre elecciones propias funciona igual.

📌 **Y el spread real del puente decidió un par.** La mejor idea del H1 por
fuerza (NZD/CHF: hueco 10,0 contra 0,0, ADX 30,5) **no pasa el listón de 1,5
después de coste** (1,34), porque 1,9 pips de spread son el 16 % de su rango
horario. La misma idea vía GBP/USD da 1,72 con 1,2 pips. **El par con mejor
señal no es el par que conviene operar**, y eso solo se ve con el spread real
delante — la tabla estimada no lo habría dicho.

---

# El freno de GitHub es POR ENTRADA de cron (2026-10-06). Y por eso tiene arreglo

Néstor: **«quiero que busques una solución definitiva para ese problema de
GitHub que no dispara los crones que le toca, me parece que de alguna manera
afecta la calidad de la información y en consecuencia el criterio para tomar
decisiones»**. Tenía razón en las dos mitades.

El síntoma llevaba desde el 2026-08-09 anotado aquí como «el reloj se salta
horas». Lo nuevo es que **se midió la CAUSA**, y la causa se arregla cambiando
la forma del cron.

## La tabla que lo decide

Mismo periodo para los ocho workflows programados de las dos apps (22 días
hábiles, 2026-09-04 a 2026-10-05):

| lo que dispara cada ENTRADA de cron | % que de verdad dispara | quién |
|---|---:|---|
| 1 vez al día | **100 %** | COT y tasas de Swing (22 de 22) |
| 1 vez al día × 3 entradas | **94 %** | vigía de Swing (62 de 66) |
| 6 veces al día (cada 4 h) | **70 %** | los dos calendarios (93 de 132) |
| 24 veces al día (cada hora) | **21 %** | vigía de Intradía (110 de 528) |
| 24 veces al día × 2 entradas | **21 %** | publicador de Intradía (222 de 1.056) |

📌 **La última fila es la que descarta la otra explicación posible**, y sin ella
esto no sería una conclusión. Si el freno fuera por disparos TOTALES del
workflow, el publicador (48 al día) tendría que ir **peor** que el vigía (24).
Va **igual de mal por entrada y justo el DOBLE en total** — 10,1 corridas al
día contra 5,0. O sea que GitHub no mira el workflow: mira cada entrada, y
**cuanto más a menudo dispara una entrada, menos veces dispara.**

## El arreglo, y por qué no es el que yo había propuesto

`20 * * * 1-5` pasa a ser **24 entradas diarias**, `20 0 * * 1-5` …
`20 23 * * 1-5`. El publicador igual, al minuto 5 (una por hora, no dos). **No
hay código nuevo: es la forma del cron.** Está en el PR #80 de Intradía.

⚠️ **Y así NO hace falta ningún guardián.** Unas horas antes yo había escrito
aquí mismo que Intradía necesitaba «varios intentos por hora con un guardián de
ya corrió esta hora». Eso habría metido un `yaCorrioEstaHora` nuevo con sus
pruebas para arreglar algo que se arregla cambiando una línea de YAML. **Medir
la causa antes de diseñar el remedio ahorró un guardián entero.**

⚠️ **ES UNA PREDICCIÓN, NO UN HECHO.** Lo medido es la tabla. Lo que NO está
medido es que 24 entradas diarias se porten como las 3 de Swing. Si GitHub
frena por algo más, queda como estaba (5 corridas al día) y no se pierde nada.
**Se comprueba contando corridas dentro de una semana:**

```
gh api "repos/Nestor-forex/Nestor-forex-intradia/actions/workflows/vigia.yml/runs?per_page=100" \
  --jq '.workflow_runs[] | [.created_at,.event] | @tsv'
```

## ⚠️⚠️ EL PEAJE MEDIDO QUE VA CON EL ARREGLO

Las entradas diarias disparan casi siempre **y llegan muy tarde**. Se vio hoy
mismo con el vigía de Swing, que ya las usa: sus tres crones de las 15:50,
16:20 y 16:50 UTC dispararon a las **20:34, 21:02 y 21:15** — entre 4 h 25 min
y 4 h 44 min tarde. Ayer, más de seis horas.

| vigía de Swing, 84 corridas programadas | |
|---|---:|
| con **más de 2 horas** de retraso | **74 de 84** |
| retraso mediano | **~3 h 20 min** |
| máximo | **6 h 24 min** |

Las entradas horarias de Intradía llegaban con **29 minutos** de mediana. O sea
que el arreglo cambia **«pocas y puntuales» por «casi todas y muy tarde»**.

📌 **Para el HISTORIAL da igual, y el motivo es concreto:** lo que cuenta es
cuántas HORAS DISTINTAS se miran al día, no qué entrada causó cada mirada. Una
corrida que llega con 5 horas de retraso mira la vela cerrada de ESE momento,
así que 24 llegadas repartidas siguen cubriendo ~23 horas distintas.

⚠️ **Para los AVISOS AL CELULAR sí importa**, y no se arregla cambiando el
cron: un aviso de una señal de hace cinco horas vale poco. Conviene saberlo
antes de prometerle a nadie que los avisos son inmediatos.

⚠️ **Y en SWING esto explica algo que hay que tener presente:** el vigía está
programado a las 15:50 UTC (10:50 en Colombia) y de verdad corre hacia las
20:30 UTC (15:30 en Colombia). **Por eso la rutina diaria que lo lanza a mano
no es un adorno**: sin ella, el barrido del día no aparecería en la app hasta
media tarde. Hoy se lanzó a mano a las 17:41 y los tres crones, al llegar
cuatro horas después, se saltaron solos gracias a `yaCorrioHoy` — que es
exactamente para lo que está.

⚠️ **El riesgo que la medición de la semana tiene que mirar DE VERDAD:** si los
retrasos amontonan varias entradas en la misma hora, `concurrency` las pone en
cola y GitHub cancela la pendiente cuando llega otra, así que la cobertura
podría quedar por debajo de 23. **Lo que hay que contar no es «cuántas corridas
hubo» sino «cuántas horas distintas se miraron».**

## ⚠️ El guardián de Swing SÍ se queda, y no es incoherencia

En Swing el vigía trabaja **una vez al día**, así que los tres intentos
necesitan `yaCorrioHoy` o harían el trabajo tres veces (42 créditos en vez de
14). En Intradía el trabajo ES por hora, y ahí los dos errores no valen igual:

| equivocarse hacia… | en Intradía cuesta |
|---|---|
| **correr de más** | 7 créditos de 800 — y `compararConAnterior` descarta las señales que ya estaban, así que **no anota nada dos veces** |
| **saltarse una hora** | una hora de historial que no vuelve |

Misma asimetría de siempre (`esSombra`, `yaCorrioHoy`, `pearson` devolviendo
`null`), resuelta hacia el otro lado porque aquí lo barato es repetir.

## ⚠️⚠️ CÓMO AFECTABA A LA CALIDAD: es un SESGO CON DIRECCIÓN, no ruido

Esto es lo que contesta de verdad la pregunta de Néstor, y es peor que «hay
menos datos»:

> Una señal que dura **una hora** solo queda anotada si el vigía mira justo esa
> hora — **21 % de probabilidad**. Una que dura **seis horas** queda anotada
> casi siempre.

O sea que el historial de Intradía **sobre-representa las señales lentas y
sub-representa las rápidas**, en una app cuyo horizonte entero es de horas. Las
74 señales de 58 días son las que sobrevivieron a ese filtro.

⚠️ **Y encima EMPEORANDO**, así que las dos mitades del propio historial no son
comparables entre sí. Horas vistas al día por semana: 12,4 (W34) · 10,8 · 5,4 ·
5,6 · 5,4 · 5,2 · **4,0 (W40)**.

⚠️ **Lo perdido NO se rellena.** El registro vale porque anota lo que la app
dijo ESA hora; reconstruirlo sería meter filas calculadas en lo único limpio
que tiene el proyecto. Lo único que se puede hacer es que de aquí en adelante
no se pierda.

📌 **Lo que esto NO estropea, y hay que decirlo igual de claro:** los números
medidos de Intradía **no cambian**. Los −0,13 por 1R, las 8.000 operaciones, el
RSI en 70, el ADX en 10 — todo eso sale del **banco de pruebas**, que se baja
las velas él mismo y no depende del reloj ni de ninguna corrida del vigía. El
reloj estropea el **registro hacia adelante**, no la medición histórica.

## El gasto real de créditos de Intradía, por fin medido

| | corridas/día medidas | créditos |
|---|---:|---:|
| publicador | 10,1 | 71 |
| vigía | 5,0 | 35 |
| reporte diario | 1,0 | 7 |
| **real HOY, de los 800** | | **≈ 113** |

Y el **techo** si la predicción se cumple: 168 + 168 + 7 = **343 de 800**, con
~457 libres (cabe el banco de pruebas, 28, o incluso el M15, 112).

⚠️ **La holgura de hoy es holgura mientras el reloj falle.** Arreglar la
cadencia **triplica** el gasto, a propósito, y ésa es la cuenta que hay que
hacer ANTES de añadir una fuente nueva, no después.

Swing gasta 39 (2,8 × 14 del vigía + 7 del reporte + 15 del oro… el techo es
14 + 7 + 15 = 36 porque `yaCorrioHoy` deja trabajar a uno solo de los tres).

## La rejilla en Intradía: NO, y medido

Néstor pidió **«quita sábados y funde domingo con lunes»**. En Swing eso es el
PR #106, ya fusionado y corriendo. **En Intradía la respuesta medida es NO**, y
el botón se pulsó el mismo día (`rejilla.yml`, 7 créditos):

```
VEREDICTO: 7 de 7 → noSeMueve
% de velas AFECTADAS: EUR 13,0 · GBP 12,7 · JPY 17,8 · CHF 15,7 · AUD 8,8 · NZD 14,4 · CAD 11,2
umbral: 7 % de cambio en el ATR en al menos el 15 % de las velas · mayoría 5 de 7 → pasan 2
stop final: JPY 0.19601 → 0.19402 (−1 %), el resto igual hasta el cuarto decimal
```

⚠️ **Y NO es una contradicción con Swing, con el mecanismo medido:** aquí
`atrWilder` tiene una **ventana DURA de 60 velas**, así que solo cambian las
velas con horas cerradas dentro de su ventana — el **46,7 % es el techo
estructural** de velas que PUEDEN cambiar. En Swing `atrWilder` recorre **la
serie ENTERA**, así que quitar velas mueve todos los valores. **El mismo
estadístico no significa lo mismo en las dos apps**, que es la regla de siempre
de este proyecto con una cara nueva.

📌 Y de paso cierra lo que quedaba del preregistro de la rejilla de Intradía:
el paso 3 (la medición completa, 28 créditos) **no se hace**, y el umbral de
1,50× **no se toca**. Para eso se escribió antes.

---

# La sonda del contexto que las apps no ven (2026-10-06)

Néstor: **«quiero darle solución a esto»**, sobre las cuatro cosas que los
analistas dicen y las apps no ven. Va por el mismo camino que el calendario,
las tasas, el COT, el sentimiento y el oro: **sonda primero, lector después.**

```
app/scripts/sonda-contexto.mjs          pide, cuenta y enseña. No interpreta
.github/workflows/sonda-contexto.yml    solo a mano, permiso de LECTURA
```

| lo que el analista dice | lo que se podría leer | ¿es lo mismo? |
|---|---|---|
| el ataque en Arabia Saudí mueve el refugio y el crudo | **el precio del crudo** | NO: es un proxy |
| la probabilidad de subida de la Fed cayó del 71 % al 24 % | **el Tesoro a 2 años** | NO: es un proxy |
| la prima francesa está en 160 pb | **OAT − Bund a 10 años** | **sí, es el dato** |
| entre 159 y 160 sube el riesgo de intervención | registros del MoF japonés | NO: eso es un juicio |

## ⚠️ Lo que queda escrito ANTES de ver un solo número, a propósito

1. **Dos de los cuatro son PROXIES del juicio del analista, no el juicio.** El
   analista lee la noticia; nosotros leeríamos un precio. Hay que rotularlo así
   o se convierte en «la app sabe de geopolítica».
2. **«La probabilidad de subida» NO se puede tener.** Sale de los futuros de
   fondos federales (CME FedWatch) y no se publica gratis como API. Decir «el
   mercado da un 24 %» con el 2 años en la mano sería **inventar un número**.
3. **Nadie publica una probabilidad de intervención.** Lo que existe es el
   registro de las que ya ocurrieron. Con eso se podría enseñar un hecho —«el
   yen está a X pips del nivel donde Japón intervino la última vez», con fecha
   y fuente—; «va a intervenir» sería una predicción y no se hace.
4. **NINGUNA sería un FILTRO.** No apagarían ni una señal. Un filtro («no
   operar dos horas antes de la Fed») va al banco de pruebas con su listón
   escrito antes — van **siete familias medidas y siete fallando**.

## Las decisiones de la sonda que no hay que ablandar

⚠️ **NINGÚN CANDIDATO PASA POR RESPONDER 200.** Cada uno tiene que traer un
número DENTRO de su rango plausible (crudo 20-200 $, bono 10 años −1 a 12 %) y
la sonda imprime la fila cruda. Es la trampa del oro otra vez: el 2026-09-29
`GOLD` y `CL` contestaron 200 con cinco velas válidas **de acciones de Nueva
York** (42,85 y 86,52) y `WTI` resultó ser «W&T Offshore Inc.».

⚠️ **SOLO FUENTES SIN LLAVE en esta primera vuelta, y es una decisión.** Alpha
Vantage da crudo y Tesoro gratis con una llave, y no se usa: una llave más es un
secreto más que mantener en los DOS repositorios, y el día que caduque la app se
rompe sin que nadie haya tocado nada. Si no hay fuente sin llave, la sonda lo
dirá y **entonces** se discute la llave — con el dato delante.

⚠️ **SIN PÁGINAS LEÍDAS NO HAY VEREDICTO.** El veredicto lo calcula el guion y
devuelve «NO SE PUDO MIRAR» —no «no existe»— cuando no leyó nada. Es la
asimetría que ya mordió el 2026-09-14, cuando mi propio informe escribió «no la
publican» habiendo leído CERO páginas. ✅ Comprobado en la corrida local: desde
estas sesiones los hosts están bloqueados y los cuatro bloques salen «NO SE PUDO
MIRAR», que es exactamente lo que tiene que decir.

⚠️ **El User-Agent es HONESTO.** Un 403 a un programa es una respuesta y se
respeta. Es la línea que no se cruzó con Myfxbook, Dukascopy ni el bróker del desarrollador.

⚠️ **Y se mira el `robots.txt` del único sitio comercial de la lista** (Stooq).
Los organismos públicos —Tesoro de EE. UU., BCE, MoF japonés— publican para que
se lea. `robots.txt` sirve para **DESCARTAR, nunca para aprobar**.

## Lo siguiente

**Actions → «Sonda del contexto que no vemos» → Run workflow.** No gasta ni un
crédito de Twelve Data y no escribe nada. Con la forma real delante se escribe
el lector; nunca al revés.

---

# CERO de 162 corridas llegaron a su hora (2026-10-06). Y la causa es de GitHub

Néstor, después de fusionar el arreglo de los crones: **«veo que continúa el
mismo problema con lo de GitHub que va a seguir enviando reportes retardados,
eso no nos sirve así, porque entonces quiere decir que estamos dando
información falsa… no podemos dar un barrido con horas de retraso, eso sería
irresponsable»**.

Tenía razón, y lo medido es **peor de lo que yo le había contado ese mismo
día**. Pero una mitad de su frase hay que corregirla, y la corrección importa
para elegir el arreglo.

## 1. El número, medido con `medir-puntualidad.mjs` sobre 30 días

**De 162 corridas programadas con hora fija en las dos apps, CERO llegaron a
tiempo.** Ni una.

| programa | pedido (UTC) | retraso mediano | a tiempo (≤15 min) |
|---|---|---:|---:|
| Swing · vigía | 15:50 / 16:20 / 16:50 | **183 min** | **0 de 64** |
| Swing · reporte diario | 15:30 | 234 min | 0 de 22 |
| Swing · tasas | 06:20 | **329 min** | 0 de 27 |
| Swing · COT | 07:20 | 329 min | 0 de 23 |
| Swing · oro | 07:50 | **418 min** | 0 de 4 |
| Intradía · reporte diario | 13:00 | 277 min | 0 de 22 |

Y los que deberían mirar cada hora, contados en **horas distintas cubiertas**:
calendario de Swing 4,2 de 6 (**70 %**) · publicador de Intradía 7,0 de 24
(**29 %**) · vigía de Intradía 4,3 de 24 (**18 %**).

📌 **8,7 corridas al día del publicador cubren solo 7,0 horas distintas.** Es la
confirmación en producción de lo que el PR del arreglo predijo: los retrasos
amontonan entradas en la misma hora y `concurrency` cancela la pendiente. **Por
eso se cuentan horas y no corridas.**

## 2. ⚠️⚠️ MOVER EL CRON A OTRA HORA NO SIRVE. Medido, no supuesto

Era el arreglo más barato posible y había que descartarlo con datos. Se midió a
las **06:20, 07:20, 07:50, 13:00, 15:50 y 15:55** y **las seis llegan igual de
tarde**. No es una ventana de carga a una hora concreta: es el reloj.

**No volver a proponer «cámbialo de hora».**

## 3. La causa es EXTERNA y tiene fecha

Hay una regresión documentada de GitHub que arranca **alrededor del 2026-08-26**
(discusiones de su comunidad: workflows programados que no disparan o llegan con
horas de retraso). Y encaja con nuestra medición sin forzar nada — horas vistas
al día por el vigía de Intradía, por semana:

```
semana del 17-ago  12,4 de 24
semana del 24-ago  10,8        ← la regresión arranca aquí
semana del 31-ago   5,4
semana del  7-sep   5,6
semana del 28-sep   4,0
```

📌 **No es nada de nuestro montaje.** Conviene tenerlo claro para no andar
buscando el fallo en el repositorio.

## 4. ⚠️ LA CORRECCIÓN A «INFORMACIÓN FALSA», y hay que ser exacto

**Las apps NO mienten.** Comprobado en el código antes de contestarle:

| | qué rotula | ¿es cierto con retraso? |
|---|---|---|
| Swing | «Datos al cierre del [fecha] · velas diarias» | **sí** — la vela diaria es la del día, se calcule a las 15:50 o a las 20:34 |
| Intradía | «Vela H1 más reciente: [hora] hora de Colombia ([utc] UTC)» | **sí, y además enseña la HORA**, así que el retraso se ve |

⚠️ **Lo que sí es un agujero real: ninguna de las dos enseña CUÁNDO SE GENERÓ el
barrido.** `barrido.json` lleva `generadoEl` desde siempre y **la app no lo lee**
— comprobado: `useMarketData` solo usa `ultima` (la fecha de la vela) y
`guardadoEl` (cuándo lo bajó el navegador, que es «hoy» siempre). Así que un
barrido de hace siete horas se ve idéntico a uno de hace diez minutos.

📌 **Entonces el veredicto honesto es: no es falso, es TARDE.** Y para un
producto que promete un barrido de la mañana, tarde es una promesa incumplida —
que es lo que Néstor llamó irresponsable, y en eso tiene toda la razón.

## 5. Lo que SÍ funciona, y es el único camino medido

**`workflow_dispatch` corre en SEGUNDOS.** Medido de dos maneras:

- los tres lanzamientos a mano de ese día arrancaron entre 7 y 10 segundos
  después de pulsarlo;
- la **espera en cola es 0 s en las 600 corridas** de las dos apps, de los
  cuatro tipos de disparo. O sea que todo el retraso que se ve está en que
  GitHub decida CREAR la corrida, y eso solo le pasa a `schedule`.

**Por tanto el arreglo es que algo de FUERA pulse el botón.** No hay que tocar
ni una línea de código de las apps: los workflows ya tienen `workflow_dispatch`.

### Las alternativas investigadas, con lo que cuesta cada una

| | gratis | lo que hay que hacer | riesgo |
|---|---|---|---|
| **cron-job.org** | sí | un formulario web: URL, cabecera y cuerpo. ~10 min de clics | el token vive en un formulario de un servicio de donaciones |
| **Cloudflare Workers** | sí (5 crones por cuenta) | crear cuenta y pegar ~15 líneas en su panel | el token vive en un almacén de secretos de verdad |
| **El PC de Néstor** | sí | el puente de MT5 ya corre ahí cada 15 min y ya tiene token | **solo mientras el PC esté encendido** |

⚠️ **El riesgo del token, dicho exacto:** hace falta un token *fine-grained* con
**`Actions: write`** en los dos repositorios. Con eso se puede disparar,
re-lanzar, cancelar y **desactivar** workflows, y borrar artefactos y cachés.
**NO** se puede subir código, **NO** se puede leer un secreto y **NO** se puede
tocar `main`. O sea que el peor caso es que alguien gaste créditos de Twelve
Data o apague el vigía — malo, acotado y visible.

⚠️ **Y el token CADUCA.** El día que caduque, todo vuelve a llegar cinco horas
tarde **en silencio**. Por eso la herramienta de medición se construyó PRIMERO:
es lo único que lo cantaría.

### ⚠️ Lo que NO funciona, para no volver sobre ello

- **Mover el cron de hora** — medido en seis horas distintas (punto 2).
- **Más entradas de cron** — ya está hecho: disparan el 94-100 % y llegan 3-5
  horas tarde. Arregla «no dispara», no «llega tarde».
- **Pagar GitHub.** `schedule` está documentado como «mejor esfuerzo» en todos
  los planes; no es una limitación del plan gratuito.
- **Un workflow que se re-lance a sí mismo.** Necesita un token igual
  (`GITHUB_TOKEN` **no puede** disparar workflows, por diseño, para evitar
  bucles) y **una sola caída rompe la cadena para siempre** sin nada que la
  reinicie.

## 6. La herramienta, y los dos fallos que ella misma destapó

```
app/scripts/lib/puntualidad.mjs      las cuentas puras
app/scripts/medir-puntualidad.mjs    lee la API de las DOS apps
app/scripts/prueba-puntualidad.mjs   44 comprobaciones, sin internet
.github/workflows/puntualidad.yml    diario, permiso de LECTURA, sin secretos
```

📌 **Cogía `process.env.GITHUB_TOKEN`**, y en el entorno donde se programa esa
variable viene con **un valor de relleno de 14 caracteres** que no es un token.
401 en los diez programas. Ahora **no se manda ninguno**: los dos repositorios
son públicos y la API se lee sin credencial (comprobado, HTTP 200). Así el
workflow tampoco necesita secreto — y el `GITHUB_TOKEN` por defecto no habría
servido igual, porque está acotado a su propio repositorio.

⚠️⚠️ **Y el grave:** con los diez en 401, el guion imprimió **«✓ ninguno está
inservible»** y salió con 0. **La herramienta escrita para hacer visible un
problema invisible era, al fallar, indistinguible de «todo va bien».** Es el
agujero de `veredictoBusqueda` del 2026-09-14. Ahora si no se pudo mirar
NINGUNO, falla; uno suelto no, porque un programa recién añadido sin corridas no
es un fallo.

⚠️ **La mediana con un número PAR de corridas toma el de arriba de los dos del
medio**, a propósito: equivocarse hacia «hay más retraso del que hay» cuesta
mirar un log, y hacia «va bien» cuesta justo lo que esto viene a cazar. Misma
asimetría que el resolver.

⚠️ Detalle del entorno: **`fetch` de Node no usa el proxy de estas sesiones**, así
que para correrlo desde aquí hace falta `NODE_USE_ENV_PROXY=1`. En Actions no hay
proxy y no se necesita.

## 7. Lo pendiente, y lo que decide Néstor

1. **Elegir el reloj de fuera** (los tres de la tabla). Es su decisión porque la
   diferencia no es técnica: es dónde vive el token y de qué depende.
2. **Que la app enseñe cuándo se generó el barrido** («generado hace 3 h»), que
   es el agujero real del punto 4. No arregla el retraso: lo hace visible en vez
   de invisible. Son 13 idiomas × 2 apps, así que no se hace sin su OK.

---

# El reloj de fuera, construido (2026-10-07). Y otra hora mía que era falsa

Néstor: **«dame las instrucciones paso paso y arregla lo del reloj»**. Eligió
Cloudflare por `AskUserQuestion`, y que la frescura del barrido en pantalla se
haga **después** del reloj.

```
reloj-externo/worker.js                 el programita (Cloudflare) · la LISTA
reloj-externo/README.md                 los clics, uno por uno, para Néstor
app/scripts/prueba-reloj-externo.mjs    compara la lista con los .yml de verdad
app/scripts/medir-puntualidad.mjs       ahora importa la lista, no tiene copia
.github/workflows/gemelos.yml           ahí corre la prueba (tiene los 2 repos)
```

En **Intradía** (PR aparte, misma rama):

```
app/scripts/lib/vigia-nucleo.mjs        `yaCorrioEstaHora` + leerEstado arreglado
app/scripts/vigia.mjs                   el guardián, ANTES de pedir precios
app/scripts/publicar-barrido.mjs        ídem, leyendo `generadoEl` del barrido
.github/workflows/{vigia,publicar-barrido}.yml   casilla «forzar»
app/scripts/prueba-vigia.mjs            bloques 14 y 14b, 31 comprobaciones
```

## ⚠️⚠️ OTRA HORA ESCRITA A MANO QUE ERA FALSA, Y YA LA HABÍA PUBLICADO

La tabla de ayer decía que el reporte diario de Swing se pide a las **15:55**.
Su cron dice **`30 15 * * 1-5`**, o sea **15:30**. Así que la medición entendía
**25 minutos MENOS de retraso del real**: 209 contra 234. Y los dos calendarios
figuraban al minuto 10 cuando su cron es `0 */4 * * *`, minuto 0.

Es la familia de siempre —**un número bien calculado describiendo otra cosa de
la que dice describir**— y van ya cinco en tres semanas (la etiqueta «(hoy)», el
«+13,302», las «señales al mes», las 6 fechas de domingo, y esto).

📌 **Pero el arreglo no es «tener más cuidado»: es que no haya dos listas.** La
lista vive SOLO en `worker.js` —el único archivo que no puede importar nada,
porque se pega entero en el panel de Cloudflare— y `medir-puntualidad.mjs` la
importa de ahí. Más `prueba-reloj-externo.mjs`, que la compara con los `.yml`
reales de los dos repositorios en cada push. **Esa prueba cazó los dos errores
al estrenarse**, que es exactamente para lo que se escribió.

## La lista tiene los 17 programas, también los que NO se pulsan

11 se pulsan y 6 no, cada uno con el motivo dentro. Esa segunda mitad es
documentación pura y vale tanto como la primera, igual que PRIMOS: sin ella un
programa nuevo se quedaría fuera por olvido y parecería una decisión. Hay una
comprobación que **falla si aparece un workflow con `schedule:` que no esté en la
lista**.

⚠️ **La regla para decidir si se pulsa: solo lo que es INOFENSIVO CORRER DOS
VECES EN LA MISMA HORA**, porque GitHub sigue pulsando también. Lo que no la
cumple se queda fuera aunque llegue tarde:

| no se pulsa | por qué |
|---|---|
| respaldo del historial (×2) | compara la copia de hoy con la de la semana pasada; dos veces el mismo día la dejaría comparándose consigo misma, y esa alarma vigila lo ÚNICO irrecuperable |
| cerrar vencidos | lleva un día de gracia, y es el único que ESCRIBE en Firestore |
| gemelos (×2) | es una comprobación: su retraso no cuesta nada |
| puntualidad | mide 30 días hacia atrás; su propio retraso no le afecta |

## ⚠️ UN SOLO CRON EN CLOUDFLARE: `20 * * * *`

📌 **YA NO ES VERDAD desde el 2026-10-07: el cron es `* * * * *`.** Lo de abajo
se deja porque explica por qué se eligió el minuto 20, que sigue en pie — ver
«El reloj funcionó, y por eso rompió algo» al final de este archivo.

El Worker sabe por dentro qué le toca a cada hora, así que basta una entrada. Se
eligió el minuto **20** y no el 0 por un motivo concreto: es el minuto del vigía
de Intradía, y a las en punto la vela de la hora que acaba de cerrar **todavía
puede no estar publicada**. Consecuencia: algún programa se pulsa hasta 30
minutos antes de su hora nominal (el oro, el vigía de Swing) o 20 después (los
calendarios). No cambia nada — lo que importa es la hora, no el minuto — y
`retrasoEnMinutos` ya cuenta un adelanto como puntual.

## ⚠️⚠️ EL GUARDIÁN DE LA HORA EN INTRADÍA: ES OBLIGATORIO ANTES DE ENCENDER

Con dos relojes pulsando el mismo botón, el vigía correría hasta **47 veces al
día** (24 de Cloudflare + 23 de GitHub) = **329 créditos de los 800** en vez de
168, y el publicador otros tantos: ~665 de 800. Con el guardián, los dos relojes
cuestan lo mismo que uno y se queda en el techo ya documentado: **343**.

📌 **Es un cambio de opinión mío, y queda escrito.** Al poner las 24 entradas de
cron escribí que un guardián aquí SOBRABA, y era cierto **con un solo reloj**
—repetir cuesta 7 créditos y `compararConAnterior` no duplica nada—. Con dos, la
cuenta cambia. La premisa cambió; la conclusión tenía que cambiar con ella.

⚠️ **Y se compara la hora de RELOJ, no «hace menos de 60 minutos».** Lo que vale
para el historial es cuántas horas DISTINTAS se miran al día, que es exactamente
lo que mide `medir-puntualidad.mjs`.

⚠️ **La asimetría de siempre, otra vez:** ante cualquier duda —sin marca, fecha
ilegible, archivo roto, no es texto— devuelve `false`, o sea **CORRE**. Correr de
más cuesta 7 créditos de 800; saltarse de más cuesta una hora de historial que no
vuelve.

⚠️ **`leerEstado` TIRABA `actualizadoEl`.** Sin ese campo el guardián nunca se
habría activado y los dos relojes harían el trabajo dos veces **en silencio**. Es
el mismo descuido que Swing ya tuvo, anotado aquí con fecha del 2026-09-07 — y
que en Swing también hubo que arreglar antes de que `yaCorrioHoy` sirviera para
algo. **Los PRIMOS otra vez.**

⚠️ **La casilla «forzar» y el `'0' || '1'`.** El guardián se aplica a los dos
relojes (Cloudflare pulsa por `workflow_dispatch`, igual que el botón), así que
hace falta una forma de decir «corre igual»: una casilla en el botón de lanzar a
mano. Y la expresión es `${{ inputs.forzar && '0' || '1' }}` **y no con `''`**:
una cadena vacía es FALSA en las expresiones de GitHub, así que con `''` el `||`
se dispararía igual, el guardián quedaría puesto siempre y **marcar «forzar» no
forzaría nada, en silencio**. Tiene comprobación propia.

## El publicador pierde sus «dos oportunidades por hora», y está bien

Aquellas dos existían para cubrir los saltos del reloj de GitHub. Lo que cubre
un salto ahora es que haya **dos relojes independientes**, y lo que de verdad
hacía falta —una publicación por hora, puntual— es lo que queda.

## La medición ahora mira DOS cosas, y sin eso no habría servido

`medir-puntualidad.mjs` imprime `solo schedule` (el reloj de GitHub, el
diagnóstico) y `TODAS` (schedule + `workflow_dispatch`, que es lo que de verdad
le pasa al dato), y **juzga con la segunda**.

📌 **Sin esa segunda la herramienta NO habría podido ver su propio arreglo:** el
reloj de fuera dispara por `workflow_dispatch`, así que mirando solo `schedule`
el número seguiría siendo igual de malo para siempre con la app ya arreglada.
Habría sido «una medición que no mide lo que dice medir» justo en el momento de
comprobar el arreglo.

⚠️ `TODAS` deja fuera `push` y `pull_request` a propósito: `gemelos` corre en
cada PR y meter esas corridas daba una «mediana de 13 horas» que no describía
nada. Y **`TODAS` incluye los lanzamientos a mano**, así que mientras el reloj no
esté puesto ese número puede estar halagado por las pruebas de una sesión.

⚠️ **Solo ponen en rojo los programas que el reloj PULSA.** Los otros seis llegan
tarde a propósito; hacerlos rojos dejaría la medición en rojo para siempre, y una
alarma que siempre suena enseña a ignorarla.

📌 **Y hoy ese workflow sale en ROJO con razón**: es verdad que llegan tarde. Se
pone verde solo cuando el reloj lleve unos días funcionando. El propio informe lo
dice con esas palabras, para que un rojo esperado no se lea como un fallo nuevo.

## 📌 Mi detección de repositorios se equivocó de app, y me lo dijo la prueba

La primera versión de `prueba-reloj-externo.mjs` decidía cuál era Swing y cuál
Intradía buscando la palabra «intradía» dentro de `vigia.yml`. **El vigía de
Swing nombra a su hermana en un comentario**, así que las intercambió: salieron
16 fallos y ninguno era de la lista — decía que `cot.yml` faltaba en Intradía
(donde no existe) y que el reporte de Intradía era a las 15:30 (que es el de
Swing). Ahora se decide por `APP` de `src/lib/identidad.js`, que es el archivo
cuyo trabajo es justo ése.

**Antes de creerse que algo está mal, comprobar que la herramienta está mirando
lo que dice mirar.** Van unas siete veces.

## Comprobado que las pruebas MUERDEN

Con el daño verificado en el archivo antes de darlo por bueno, las dos mitades:

| daño | caen |
|---|---:|
| poner otra vez la hora falsa (15:55) | 2 |
| renombrar un workflow de la lista | 2 (el que no existe **y** el que se quedó fuera) |
| borrar un programa de la lista | 1 |
| pulsar el vigía de Swing tres veces | 1 |
| que `leerEstado` vuelva a tirar `actualizadoEl` | 3 |
| resolver la duda SALTÁNDOSE en vez de corriendo | 5 |
| el `''` en vez del `'0'` del workflow | 1 |
| mirar el guardián DESPUÉS de pedir precios | 1 |

Más lint, build y **todas** las pruebas sin internet en los dos repos (33 en
Swing, 24 en Intradía) y los **59 gemelos** idénticos.

## Lo que falta, y es de Néstor

1. **Crear la llave de GitHub y el Worker**, con `reloj-externo/README.md`
   delante. ⚠️ **La llave no se pega en ningún chat** y **caduca**: el día que
   caduque el reloj deja de pulsar en silencio, y lo único que lo canta es el
   workflow de puntualidad volviendo a rojo.
2. **Comprobar a los pocos días** con «¿Llegan a su hora los programas?»,
   contando **horas distintas cubiertas, no corridas**.
3. **Después del reloj** (lo eligió él): que la app enseñe cuándo se generó el
   barrido. `barrido.json` lleva `generadoEl` desde siempre y **la app no lo
   lee** — comprobado: `useMarketData` solo usa `ultima` y `guardadoEl`, así que
   un barrido de hace siete horas se ve idéntico a uno de hace diez minutos. Son
   13 idiomas × 2 apps.

---

# Dos tarjetas llevaban MESES sin verse, y la prueba de navegador no podía cazarlo (2026-10-07)

Salió de camino, al cablear la línea de frescura. No se estaba buscando.

## El fallo

`Correlacion` y `RiesgoSenales` **NO SE PINTABAN en la app publicada de Swing**.
Las dos están bien escritas, tienen pruebas y se verificaron en navegador. La
cadena era ésta, y se rompía en un solo sitio:

```
derivarVista        calcula `correlaciones` y `riesgoSenales`   ✅
useMarketData       NO LAS DEVOLVÍA                             ❌
App.jsx             pasa `mercado.correlaciones` → undefined
TableroCompleto     las recibe con `= []` por defecto
Correlacion         `if (!correlaciones.length) return null`
```

⚠️ **NO FALLABA NADA.** Ni el build, ni el linter, ni las 35 pruebas. Y una
tarjeta que no se pinta se ve **exactamente igual** que una tarjeta a la que hoy
no le salieron datos — que es el estado NORMAL de `RiesgoSenales`, por diseño.

`useMarketData.js` no se tocaba desde el PR #45, o sea desde antes de que
existieran la correlación (2026-09-08) y el cruce de riesgo (2026-09-15).

## 📌 Y LO QUE MÁS IMPORTA: EL BANCO DE NAVEGADOR NO PODÍA VERLO

Las dos se verificaron en Chromium y pasaron. El banco aislado **monta el
componente a mano y le ENTREGA los datos**, así que por construcción **nunca
puede cazar un dato que no llega**. Medía bien el componente y la app estaba
rota por encima de él.

⚠️ **Desde hoy, un banco de navegador que compruebe una tarjeta nueva tiene que
pasar POR EL HOOK**, interceptando la descarga con Playwright en vez de
inventarse las props. Cuesta lo mismo y mira la cadena entera. El de este
cambio lo hace, y por eso se vio que la correlación ya aparece.

## El guardián: `scripts/prueba-cableado.mjs` (PRIMO, en las dos apps)

Lee `App.jsx`, `useMarketData.js` y `marketCalc.js` **como texto** —importarlos
pediría React, DOM y Firebase— y exige dos cosas:

1. **Todo lo que `App.jsx` le pide al hook, el hook lo devuelve.** Es el síntoma.
2. **Todo lo que `derivarVista` calcula, o llega a la pantalla, o está en
   `NO_SE_PASAN` con el motivo escrito.** Es la raíz, y es la que habría cazado
   esto el primer día.

⚠️ **`NO_SE_PASAN` va A MANO, como PRIMOS.** No vale exigir que se pase todo:
en Swing queda fuera `setupsCaida` y en Intradía `retrocesos`, que son **reglas
de la SOMBRA** — pasarlas al hook las encendería de hecho, que es el fallo grave
del 2026-09-07. Y una excusa que ya no corresponde a nada también falla, para
que la lista no se vuelva un cajón de nombres muertos.

📌 **El lector de claves tuvo que rehacerse a media tarea, y el guardián lo
cantó:** la primera versión buscaba líneas indentadas, y el `return` de
Intradía cabe en UNA sola línea → leyó **cero claves**. Si no hubiera llevado la
comprobación de «se encontraron al menos 8», habría pasado en verde sin mirar
nada. **Una prueba que se adapta a lo que encuentra no comprueba nada**, otra vez.

**Comprobado que muerde**, con el daño verificado en el archivo antes de darlo
por bueno: quitar las dos claves del hook tumba 3 y las nombra; vaciar
`NO_SE_PASAN` tumba 1 en cada app y nombra la regla de sombra.

---

# «Generado hace 3 h»: la app dice cuándo se hizo la cuenta (2026-10-07)

En las DOS apps. Lo pidió Néstor después del arreglo del reloj.

```
app/src/lib/frescura.js            las cuentas puras          GEMELO
app/src/components/Frescura.jsx    el renglón                 GEMELO
app/scripts/prueba-frescura.mjs    29 comprobaciones          GEMELO
app/scripts/prueba-cableado.mjs    el guardián de arriba      PRIMO
```

Son **62 gemelos** ahora (eran 59).

## El motivo bueno es de Néstor, y queda citado

`barrido.json` lleva `generadoEl` desde siempre y **la app no lo leía**:
enseñaba la fecha de la VELA, que es verdad, pero no cuándo se hizo la cuenta.
Yo lo presenté como «sirve para saber si la app está atascada». Él señaló algo
mayor:

> sirve para saber si estás decidiendo con el mercado de AHORA o con el de hace
> tres horas.

Y no era teórico: medidos los huecos entre publicación y publicación del barrido
de Intradía en las dos semanas anteriores al reloj externo — **1,7 h de mediana,
5,8 el p90, 8,3 el mayor, y el 38 % por encima de 3 horas**. Con ventanas de
fuerza de 1, 4 y 24 horas, en tres horas la de 1 h se renovó tres veces.

📌 El dato para cazarlo **ya estaba en pantalla** (la hora de la vela), pero
obligaba a hacer la resta mental. **Un dato correcto que exige esa resta es mal
diseño, no un descuido de quien mira.**

## Las decisiones que no hay que ablandar

⚠️ **ES INFORMACIÓN, NO UNA ALARMA.** No apaga ni cambia ninguna señal.

⚠️ **ANTE LA DUDA NO SE PINTA NADA.** Sin `generadoEl`, con basura dentro o con
el reloj del teléfono más de 5 minutos adelantado, `edadEnMinutos` devuelve
`null` y no sale ni un renglón. **Nunca un «hace 0 h» inventado**, que afirmaría
que el dato está fresco justo cuando no se sabe. Misma asimetría que `pearson`.

⚠️ **El `typeof` no es paranoia:** `new Date(null)` NO es una fecha inválida en
JavaScript, es el 1 de enero de 1970. Sin él, un archivo sin el campo pintaría
«hace 29 millones de minutos». Ya mordió en `minutosDesde` de `useMT5Quotes`, y
tiene comprobación propia.

⚠️ **Por debajo de un minuto se dice «hace 1 min», no «hace 0».** Redondear
hacia ARRIBA hace que el dato parezca algo más VIEJO de lo que es, nunca más
fresco.

⚠️⚠️ **EL UMBRAL DEL ÁMBAR NO VIVE EN `frescura.js`, QUE ES GEMELO.** Vive en
`useMarketData.js`, que es PRIMO, porque las dos apps publican con cadencias
distintas:

| | vigía | `HORAS_VIEJO` | de dónde sale |
|---|---|---:|---|
| Swing | 1 vez al día | **26** | 24 h + 2 de holgura por el retraso del reloj |
| Intradía | 1 vez por hora | **2** | 1 h de cadencia + 1 de holgura |

**El MISMO dato de 3 horas es viejo en Intradía y normal en Swing**, y hay una
comprobación dedicada solo a eso. Copiar el número de la hermana sería traerse
una suposición que aquí es falsa — la lección de `barridoSwap`.

⚠️ **NO lleva `dir="ltr"`.** Es una frase TRADUCIDA con un entero dentro, y un
entero suelto dentro de texto árabe se lee bien solo. Forzarle `ltr` al renglón
entero es el fallo del calendario, que partía «24.5K» en dos. Comprobado con el
CSS calculado: en árabe hereda `rtl` y el número sale en su sitio.

## Cómo se verificó

Lint, build y **todas** las pruebas sin internet en los dos repos (35 y 26).
Chromium a **390 px**, banco **a través del hook**, con el `barrido.json` REAL
de producción interceptado, en nueve cargas: español y árabe · 3 h (gris) ·
40 h (ámbar) · 36 min · sin el campo · con basura dentro · y el tablero completo
en los dos idiomas. Cero errores de consola, cero desplazamiento lateral.

📌 **Dos tropiezos míos, los dos en la comprobación y no en la app**, que van ya
por la séptima u octava vez: una comprobación exigía «40 h → dice 1 día» cuando
los días empiezan a las 48, o sea que pedía lo contrario de lo que el código
hace bien; y el tablero daba un error de certificado porque el banco salía a
internet de verdad a por el historial — se intercepta también.

## 📌 Un hallazgo menor, ANTERIOR a este cambio y sin tocar

En árabe, la fecha ISO del renglón de arriba (`2026-10-06`) se **dibuja al
revés**: `06-10-2026`. No es de este cambio y resulta inofensivo por casualidad
—invertir año-mes-día da día-mes-año, que es el mismo día y además el orden
normal en árabe—. Si algún día se toca, el arreglo es sacar la fecha de la
frase y aislarla, no forzarle `ltr` al renglón.

---

# El número de la sombra ya dice por qué no se puede creer (2026-10-07)

Néstor lo pidió con estas palabras, y son las que mandaron todo lo demás:

> son operaciones en positivo pero que no se pueden tomar como señales porque
> no tienen operaciones reales suficientes para creerles

```
app/src/lib/sombra.js             las cuentas (puras)            GEMELO
app/src/components/AvisoSombra.jsx  el renglón                   GEMELO
app/scripts/prueba-sombra.mjs     38 comprobaciones, sin internet  PRIMO
```

En las DOS apps. Son **64 gemelos** ahora (eran 62).

## El problema, que estaba a la vista

El Historial ya enseñaba los porcentajes de las tres reglas de sombra de Swing
(reversión, «comprar la caída», ruptura de estructura) y el del retroceso en
Intradía. Lo que **no** decía —salvo en la ruptura, y sin cifras— es que
todavía no significan nada. **Un número en pantalla, sin nada al lado, se lee
como una recomendación por el hecho de estar ahí.**

Ahora cada uno lleva debajo cuántas operaciones reales lleva, cuántas faltan de
las 150 y cuánto puede moverse ese porcentaje solo por casualidad. Es el mismo
argumento que el `±` del Diario (2026-09-14), aplicado al otro extremo de la
app: allí sobre las operaciones de Néstor, aquí sobre las de las reglas en
pruebas.

⚠️ **NO DICE «NO TE LO CREAS»: DICE UN NÚMERO.** Un aviso sin cifras no dice
cuándo SÍ se podrá creer, y entonces no es información — es un encogimiento de
hombros.

⚠️ **DESAPARECE SOLO al llegar al listón.** Que hubiera que quitarlo a mano
sería la forma más fácil de que se quedara ahí para siempre, o de que se fuera
antes de tiempo.

## ⚠️⚠️ EL AVISO NO AFIRMA EL SIGNO, Y ESO SALIÓ MIRANDO LA CAPTURA

La primera versión decía, con las palabras de Néstor, **«Mide en positivo, pero
todavía NO se puede tomar como señal»**. Con el historial REAL justo encima:

| regla | acierto | pips |
|---|---:|---:|
| reversión | 32 % | **−519** |
| comprar la caída | 10 % | **−757** |

**La frase era FALSA en pantalla.** Néstor tenía razón sobre el **banco de
pruebas** —ahí la reversión mide +0,05 sobre cinco años— y el **registro real
hacia adelante va en contra**. Eso no es un fallo: es exactamente el motivo por
el que estas reglas corren en la sombra y no se proponen.

Dice ahora lo único cierto en los dos casos: que todavía no se le puede creer,
**salga el número como salga**. Hay una comprobación que falla si alguien
vuelve a meterle el signo.

📌 **La lección es la de siempre con una cara nueva:** la frase no la inventé
yo, la dijo el usuario, y era verdad **de otra cosa** (del backtest, no del
historial). Repetir una afirmación correcta sobre una fuente al lado de los
números de OTRA fuente la vuelve falsa. Y el build, el lint y las 36 pruebas la
dejaban pasar enteras — lo único que la cazó fue **mirar la captura**.

## Una frase que se habría quedado vieja sola

`rupturaIntro` decía a mano «lleva muy pocas operaciones y su número todavía no
significa nada», **en los 13 idiomas**. Verdad hoy, y una frase escrita a mano
sobre un número que cambia todos los días: el día que la regla llegue a 150
seguiría diciéndolo y nadie vendría a quitarla. Quitada — ese dato lo dice ahora
algo que lo **LEE**. Lo que sí se queda es «está EN OBSERVACIÓN y sin validar»,
que no es un número y no envejece.

Es `medicion.queSignifica` otra vez, que dijo «55 %» durante meses.

## ⚠️ El 150 es el MISMO en las dos apps, y es la excepción que confirma la regla

Todo lo medido en una app no vale en la otra. **Esto no está medido:** sale de
`margen(n)`, que es aritmética. Con 150 operaciones el margen del peor caso baja
de ±10 puntos con velas diarias y con velas de una hora igual; lo único que
cambia entre apps es **cuánto se tarda en llegar**. Por eso `sombra.js` es
GEMELO y lleva ese razonamiento escrito dentro, para que nadie meta ahí un
número de trading.

La PRUEBA es PRIMA: mira la pantalla de cada app (aquí tres reglas de sombra,
allá una) y solo la de Swing puede comparar el 150 contra `preregistro-lss.mjs`,
que allá existe y acá no. Como `sombra.js` es gemelo, esa comprobación cubre a
las dos.

## La comprobación que de verdad protege esto

El bloque 7 **no lee una lista escrita a mano**: saca las reglas de la propia
pantalla (`resumen.<regla>.total > 0`) y exige que cada una tenga su
`<AvisoSombra>`. Así una regla de sombra que se añada mañana —y van cuatro— no
puede aparecer en positivo sin el aviso al lado. Con la guarda de siempre para
que no pase en verde si el recorrido se rompe.

**Comprobado que muerde**, con el daño verificado antes de darlo por bueno:
quitarle el aviso a «comprar la caída» tumba 1 · separar el 150 del listón tumba
1 · dejar el coreano sin los textos tumba 1.

## 📌 Mi banco de navegador salió burdo por sexta vez

Buscaba los avisos **por su color** (comparando el calculado contra
`var(--amber)`) y cazó CUATRO párrafos en español, tres de ellos explicaciones
normales: cuatro comprobaciones fallando sobre una app que estaba bien.

Ahora se buscan **por su contenido** —lo que los identifica es justo lo que los
hace útiles: llevan el listón (150) y el margen (±)— y el color se comprueba
aparte, contra una etiqueta que YA usa el ámbar. **Antes de creerse que la app
está rota, comprobar que el banco mide lo que dice medir.**

## Cómo se verificó

Lint, build y **todas** las pruebas sin internet en los dos repos (36 y 29; solo
falla `prueba-aviso-real`, que pide el secreto VAPID y manda un aviso de
verdad). Los 64 gemelos idénticos.

Y en **Chromium a 390 px**, español y árabe, con el historial REAL de producción
y **PASANDO POR EL HOOK** —la regla nueva de este mismo día—: tres avisos, cada
uno con SU número (31 · 29 · 2), en ámbar, debajo del bloque de porcentajes y
encima de la explicación; `rtl` heredado en árabe (es una frase traducida con
enteros dentro, no un dato: forzarle `ltr` sería el fallo del calendario); cero
hojas de datos en `rtl`; cero desplazamiento lateral; cero errores de consola.

## 📌 Y una corrección a esta misma memoria

Aquí estaba escrito, del 2026-09-20, que la ruptura de estructura **«NO SE
ENSEÑA EN NINGUNA PANTALLA»**. Es falso desde el PR #93: Néstor cambió de idea y
pidió verla, y desde el 2026-09-21 tiene su bloque en el Historial con su aviso
de que está en observación. **Que algo esté escrito en la memoria no quiere
decir que siga siendo verdad** — es la hermana de la lección del 2026-09-04
(«que esté en la memoria no quiere decir que exista»).

---

# El barrido se publica DOS VECES AL DÍA, sin tocar al vigía (2026-10-07)

Néstor: el barrido le salía con la fecha de **ayer** cuando abría la app por la
mañana. No era un fallo: el vigía está programado a las 15:50 UTC y, con el
retraso medido del reloj de GitHub, corre de verdad hacia las **20:30 UTC**
(15:30 en Colombia). Hasta esa hora, la app enseña lo que se calculó el día
anterior.

```
app/scripts/publicar-barrido.mjs      solo baja, calcula y escribe   PRIMO
app/scripts/lib/vigia-nucleo.mjs      + `yaCorrioEstaHora`           PRIMO
app/scripts/lib/barrido-publicado.mjs + `anchoDeLaVelaEnCurso`       PRIMO
.github/workflows/publicar-barrido.yml   11:20 y 19:20 UTC, lun-vie
reloj-externo/worker.js               las dos horas, en la lista
```

## ⚠️⚠️ LA DECISIÓN DE FONDO: NO es «que el vigía corra dos veces»

Él eligió «dos veces al día» y la primera idea era correr el vigía dos veces.
**No se hizo, y el motivo es propio de Swing**: aquí una señal se identifica por
`id@vistoEl` con **`vistoEl` a DÍA**. Dos corridas del mismo día, con el precio
movido entre medias, anotarían señales que la primera no vio — y el historial
pasaría a mezclar «lo que la app dijo a las 6 de la mañana» con «lo que dijo a
las 3 de la tarde».

📌 Eso no es más historial: es un historial que **deja de describir una cosa
sola**, y sus dos mitades dejan de ser comparables entre sí. Es exactamente el
sesgo que el 2026-10-06 se midió en Intradía por culpa del reloj, pero
provocado por nosotros. Y el historial es lo ÚNICO del proyecto que no se puede
volver a fabricar.

El vigía se queda EXACTAMENTE igual: una vez al día, sus tres intentos y su
`yaCorrioHoy`. El publicador no toca el historial, no manda avisos y no escribe
`estado/vigia.json`.

⚠️ **Y el motivo NO es el mismo que en Intradía**, aunque el archivo se llame
igual. Allá es no duplicar avisos ni señales dentro de la misma hora; aquí es la
partición del historial. Por eso `publicar-barrido.mjs` es **PRIMO**.

## Las horas, que es lo único que no vino pedido

| | | por qué |
|---|---|---|
| **11:20 UTC** | 6:20 am Colombia | antes de su mañana de trading — era la queja |
| **19:20 UTC** | 2:20 pm Colombia | con Nueva York dentro, y después del vigía |

28 créditos al día. Swing pasa de **36 a 64 de los 800**.

⚠️ **DOS ENTRADAS DE HORA FIJA, no una horaria.** Medido el 2026-10-06: una
entrada que dispara una vez al día acierta el 95-100 %; una que dispara cada
hora, el 21 %. Y aun así llegan tarde — lo que las hace puntuales es el reloj de
fuera, que las pulsa por `workflow_dispatch`. Los crones son el suelo.

## ⚠️ LA VELA DE HOY VA A MEDIAS, Y AQUÍ SÍ ES UNA PREGUNTA

En Intradía este guion publica velas de una hora **ya cerradas**, que no se
mueven. Aquí cada vela es un DÍA, y la de hoy está a medias: va de 22:00 a 22:00
UTC, así que a las 11:20 lleva **13 horas de 24**. De esa vela sale parte del
ATR, y del ATR el stop — la misma familia del problema de la rejilla sucia que
se acababa de arreglar. Había que mirarlo ANTES de construirlo.

**Lo que dice la aritmética, con números ya medidos aquí:** en Wilder la vela más
nueva pesa 1/14 = 7,1 %, y el cojín de ATR es el 16,6 % del stop (mediana de 46
señales reales). Una vela al 75 % movería el ATR un 1,8 % y **el stop un 0,3 %**.
Despreciable — y por eso esto se construye.

**Lo medido, sobre el `barrido.json` REAL de producción del 2026-10-06:** a las
17:42 UTC el rango de la vela en curso era el **104,5 %** de la mediana de las
otras 19. O sea ya una vela entera.

⚠️ **Y LO QUE NO ESTÁ MEDIDO, por eso no se afirma:** cuánto trae la vela a las
**11:20**. Un día y una hora no son una medición. Así que cada corrida
**IMPRIME ese cociente en su log** (`anchoDeLaVelaEnCurso`). En unas semanas la
pregunta se contesta con datos en vez de con este párrafo, que es como se hace
todo lo demás aquí.

📌 La medición **no decide nada**: no apaga, no cambia y no filtra ninguna
señal. Si algún día se usara para decidir sería un FILTRO, y eso va al banco de
pruebas con su listón escrito antes — van siete familias medidas y siete
fallando.

⚠️ Devuelve `null` —nunca 1 ni 0— cuando no se puede medir: sin extremos
publicados, con una sola vela, con un `NaN` dentro o con la mediana en cero. Un
1 diría «la vela está completa» y un 0 «está vacía»; las dos son afirmaciones.
Misma asimetría que `pearson` y `edadEnMinutos`. Y compara contra la **mediana**
y no la media: basta un día de noticias para que la media no describa a ninguna.

## `yaCorrioEstaHora` en Swing, y por qué no basta `yaCorrioHoy`

Son dos preguntas distintas y hacen falta las dos:

| | quién | por qué |
|---|---|---|
| `yaCorrioHoy` | el **vigía** | trabaja una vez al día: el segundo intento no debe hacer nada |
| `yaCorrioEstaHora` | el **publicador** | trabaja dos veces al día, así que «hoy» le diría que no publique la segunda |

Lo que el publicador no puede es repetir la MISMA hora, y eso pasa porque hay
**dos relojes** pulsando el botón. Sin el guardián, cada publicación costaría 14
créditos dos veces: 56 al día en vez de 28.

⚠️ Misma asimetría de siempre, hacia el mismo lado: ante cualquier duda
**PUBLICA**. Publicar de más cuesta 14 créditos de los 800 y reescribe el mismo
archivo; saltarse de más deja la app con el barrido viejo, que es justo lo que
esto viene a arreglar.

## 📌 Los dos guardianes del repositorio mordieron SOLOS, sin que nadie los llamara

Al correr las pruebas después de escribir el guion:

- **`prueba-rejilla-limpia` (bloque 11)**: «GUIONES SIN DECIDIR su rejilla:
  `publicar-barrido.mjs`». Es el manifiesto del 2026-10-06 — un guion nuevo no
  puede pedir velas sin decir si las quiere limpias o crudas.
- **`prueba-gemelos`**: «1 archivo existe en las DOS apps y no está en ninguna
  lista». Es el detector de duplicados sin clasificar del 2026-09-21.

Los dos se escribieron para cazar exactamente esto, y lo cazaron el mismo día en
que apareció el caso. **Es la primera vez que los dos saltan a la vez sobre un
archivo nuevo**, y conviene dejarlo escrito: cuando una comprobación de este
repositorio se pone roja al añadir algo, lo normal es que esté haciendo su
trabajo y no que estorbe.

## Comprobado que las pruebas MUERDEN

Con el daño verificado en el archivo antes de darlo por bueno:

| daño | caen |
|---|---:|
| mirar el guardián DESPUÉS de pedir precios | 1 |
| que el guardián resuelva la duda SALTÁNDOSE | 3 |
| media en vez de mediana en el ancho de la vela | 1 |
| que la hora de la lista no coincida con el cron | 2 |
| que el workflow exista y no esté en la lista del reloj | 1 |

## Cómo se verificó

Lint, build y las **36 pruebas** sin internet (solo falla `prueba-aviso-real`,
que pide el secreto VAPID). Los **64 gemelos** idénticos.

Y de punta a punta **sin gastar un crédito y sin llave**, los tres caminos del
guardián:

| caso | qué hizo |
|---|---|
| ya se publicó esta hora + automático | se saltó, salida 0, **sin tocar la red** |
| se publicó la hora pasada + automático | llegó a pedir velas (o sea, NO se saltó) |
| misma hora pero lanzado a mano («forzar») | llegó a pedir velas |

## ⚠️ Y de paso, el gasto que acababa de quedarse viejo

Swing pasa de 36 a 64 créditos al día, y ese número estaba escrito a mano en
**tres sitios** (`oro.yml`, `publicar-oro.mjs` ×2). Corregidos los tres. Es
«al cambiar algo, mirar también quién lo NOMBRA» aplicado en el mismo commit
que lo cambia, en vez de dentro de un mes.

## ✅ La pregunta que decidía si el publicador sirve de algo, cerrada con datos

Al construirlo quedó una duda que **no era menor**: ¿emite Twelve Data la vela
del día EN CURSO a las 11:20 UTC? Si no la emitiera, el publicador refrescaría
`generadoEl` pero `ultima` seguiría diciendo **ayer** — o sea que no arreglaría
la queja de Néstor, que era justo esa fecha.

Contestada **sin gastar un crédito**, mirando la salida de OTRO workflow: el
publicador del oro escribe `estado/oro.json` con `interval=1day` del mismo
proveedor, y en el historial de la rama `datos` hay una corrida suya del
2026-10-07 **a las 07:23 UTC** cuya vela más reciente ya es `2026-10-07`.

**A las 07:23 UTC (2:23 am en Colombia) el proveedor ya emite la vela del día.**
A las 11:20 la emite con más razón.

📌 La lección práctica: la duda era real y se podía haber contestado
«razonando» (el bar abre a las 22:00 UTC, luego a las 11:20 lleva 13 horas de
ticks). **Ese razonamiento es correcto y no es evidencia.** El dato estaba en
el repositorio, en el archivo de otro guion, y costó dos consultas a la API de
GitHub.

⚠️ Lo que sigue SIN medir es distinto y no hay que confundirlo: **cuánto
RECORRIDO trae esa vela a las 11:20** (lo medido es el 104,5 % a las 17:42). Eso
lo contesta el log del propio publicador en unas semanas.

---

# El reloj funcionó, y por eso rompió algo (2026-10-07)

Néstor preguntó si el reloj de Cloudflare no se había hecho ya. **Sí se hizo, sí
funciona, y yo le había dicho que no.** La corrección y el hallazgo que salió de
comprobarla son lo que vale de este bloque.

## 1. Mi respuesta anterior era falsa, y la evidencia estaba a mano

Le dije que faltaba crear la llave y el Worker. Las corridas reales dicen lo
contrario — el patrón de los segundos es la prueba, porque es mecánico:

| programa | pedido | el reloj pulsó |
|---|---|---|
| tasas | 06:20 | 06:20:54 |
| COT | 07:20 | 07:20:54 |
| oro | 07:50 | 07:20:56 |
| calendario | cada 4 h | 04:20:54 · 08:20:54 · 12:20:54 |
| reporte Swing | 15:30 | 15:20:56 |

📌 **Un `workflow_dispatch` a `:20:54` todos los días no lo hace una persona.**
Bastaba `gh api .../runs --jq '[.created_at,.event]'` para verlo, y no lo miré
antes de afirmar. Es la lección de siempre, esta vez sobre el estado del propio
proyecto.

## 2. ⚠️⚠️ EL FALLO: `HTTP 429`, y lo causó el arreglo AL FUNCIONAR

El vigía de Swing falló el 2026-10-07. Del log:

```
Error: HTTP 429 (límite de consultas por minuto)
    at pedir (velas.mjs:124:20)
```

Cuatro programas, los dos repos, **en 5 segundos**:

| hora | app | programa | pide |
|---|---|---|---:|
| 15:20:51 | Intradía | vigía | 7 |
| 15:20:53 | Intradía | publicador | 7 |
| **15:20:54** | **Swing** | **vigía** | **14** ← murió |
| 15:20:56 | Swing | reporte | 7 |

**35 consultas en 5 segundos contra un límite de 8 por minuto.** Las dos apps
comparten la misma llave de Twelve Data, así que comparten el límite. `pedir`
reintentó dos veces esperando 65 s y las tres recibió 429 (2 min 33 s de
corrida). El que perdió fue **el que escribe el historial**.

📌 **Antes no pasaba porque el reloj de GitHub era tan errático que nunca
coincidían. Al llegar puntuales, coinciden por diseño.** El error de diseño es
mío: un solo cron (`20 * * * *`) para todo.

⚠️ **Y la lección general, que vale para cualquier arreglo de este proyecto:**
una avería puede estar tapando otra. Al arreglar la primera, la segunda aparece
de golpe — y se lee como «el arreglo rompió algo», cuando lo que hizo fue
destapar lo que ya estaba.

## El arreglo: cada programa con su minuto

Cron de Cloudflare a `* * * * *`, y cada programa lleva `minutoPulso`. Los que
piden precios van separados **3 minutos** (cada guion pide 7 de golpe y su
segunda tanda cae ~1,1 min después): vigía Swing 20 · vigía Intradía 23 ·
publicador Intradía 26 · publicador Swing 29 · reporte Swing 32 · reporte
Intradía 35 · oro 38. Los que no gastan créditos (calendarios, tasas, COT) van
todos al 20, porque no comparten cuota con nadie.

⚠️ **No es derroche:** en 56 de los 60 minutos el Worker se despierta, ve que no
le toca y se va sin pedir nada. 1.440 despertares al día de los 100.000 del plan
gratuito.

⚠️⚠️ **EL MINUTO 20 ES DEL VIGÍA DE SWING A PROPÓSITO, y es la pieza que hace
esto seguro.** El 20 es el único minuto que seguro se invoca, porque es el cron
que ya estaba puesto en Cloudflare. Si Néstor no cambia el cron, lo que se pulsa
es exactamente lo del minuto 20 — así que **el fallo reportado queda arreglado
sin que él toque nada**, y lo que se pierde son los otros pulsos, que
`puntualidad.yml` canta al día siguiente nombrándolos. Degradar hacia «el más
importante sí se pulsa», nunca hacia «no se pulsa nada».

⚠️ Y `tocaEnEsteMinuto` trata un programa **sin** `minutoPulso` como del minuto
20 en vez de descartarlo. Misma asimetría: caer al 20 lo deja como estaba antes
del arreglo (que funcionaba, con el choque); descartarlo lo dejaría sin pulsar
**en silencio**, que es lo que este reloj existe para evitar.

## ⚠️ EL WORKER VIVE PEGADO EN CLOUDFLARE: cambiarlo aquí NO lo cambia allí

Es la consecuencia práctica que más se olvida. El `publicar-barrido.yml` que se
fusionó ese mismo día **tampoco estaba en su Worker**, porque él lo pegó antes.
Cada cambio de `worker.js` son dos pasos suyos: volver a pegarlo y revisar el
cron. Está escrito en `reloj-externo/README.md` con los clics, y la forma de
saber si tiene la versión vieja es abrir su `.workers.dev`: si la lista no
enseña un minuto delante de cada programa, está desactualizada.

### ✅ Néstor lo pegó y cambió el cron el 2026-10-10

Los dos pasos hechos, comprobados en capturas de su panel: el Worker despliega
la versión con `minutoPulso` (la página de prueba respondió «tocarían 0» a las
02:22 UTC de un sábado, que es lo correcto) y **Cron Triggers tiene una sola
fila, «Every minute»**.

⚠️ **PUESTO NO ES COMPROBADO, y el sábado no puede comprobarlo.** Los únicos
programas que corren en sábado —calendarios, tasas y COT— tienen los TRES
`minutoPulso: 20`, o sea el minuto que ya funcionaba con el cron viejo. **El
reparto solo se ve el lunes**, cuando vuelven los que piden precios: :20 vigía
Swing · :23 vigía Intradía · :26 publicador Intradía · :29 publicador Swing ·
:32 reporte Swing · :35 reporte Intradía · :38 oro. Si el lunes salen todos en
el :20, el cron no se guardó.

### 📌 Tres cosas de la UI de Cloudflare que mis instrucciones decían mal

Las tres costaron una foto suya cada una, y están aquí para no repetirlas:

| le dije | lo que su panel enseña de verdad |
|---|---|
| «verás `20 * * * *`» | lo traduce a palabras: **«At 20 minutes past the hour»** |
| «dale al lapicito (Edit)» | **no hay lapicito**: solo `+ Add` y una papelera roja |
| «pega `* * * * *`» | la pestaña **Schedule** solo acepta NÚMEROS — se escribe **`1`** con el desplegable en `Minute(s)`; los asteriscos van en la otra pestaña, **Cron expression** |

Y una cuarta que no es de la UI sino del orden: **añadir el nuevo ANTES de
borrar el viejo**, para no dejar ni un minuto sin reloj. Tener los dos puestos
un rato es inofensivo — `yaCorrioHoy` y `yaCorrioEstaHora` impiden el trabajo
doble. Además Cloudflare no guarda al pulsar `Add`: sale una barra negra de
«Unsaved changes» y hay que darle a **Save**, una vez por cada cambio.

📌 La lección de siempre con otra cara: **las instrucciones con clics hay que
escribirlas desde la pantalla que la persona tiene delante, no desde la que uno
imagina.** Es hermana de «comprobar el artefacto que la persona va a recibir»
del `.bat` del 2026-09-09.

## 📌 Y la comprobación nueva cazó un error MÍO al estrenarse

El bloque 7 de `prueba-reloj-externo.mjs` exige que un workflow que lleve
`TWELVEDATA_KEY` declare sus `creditos` en la lista del reloj, y al revés. La
primera versión buscaba `/TWELVEDATA_KEY/` y **marcó como gastadores de créditos
a `tasas.yml` y `cot.yml` de las dos apps** — porque sus comentarios dicen
literalmente «este workflow **NO** lleva `env` con `TWELVEDATA_KEY`».

Cazaba la palabra dentro de la frase que la niega. Ahora busca la asignación
(`/^\s*TWELVEDATA_KEY:\s*\$\{\{/m`). Es **«contar apariciones no es leer»**, que
en este repositorio ya mordió con la sonda de FX Blue y con el comentario de
`rejilla: 'cruda'`. Van tres.

**Comprobado que muerden**, con el daño verificado en el archivo antes de darlo
por bueno: dos que piden precios en el mismo minuto tumba 1 · quitarle los
créditos al oro tumba 1 · mover el vigía de Swing fuera del minuto 20 tumba 2.

---

# Mover el stop a breakeven NO ayuda (2026-10-07). Y lo que lo tumbó fue el humo

Néstor lo pidió dentro de la auditoría de su forma de operar. La respuesta de
ese momento fue **«no se puede saber con el historial»**, y era verdad: el
registro real anota ganada o perdida y **no anota cuánto a favor llegó una
operación antes de irse al stop**. Sin ese dato, cualquier número sobre
breakeven sería inventado. El banco de pruebas sí tiene las velas.

```
app/scripts/lib/preregistro-breakeven.mjs   el listón, fecha 2026-10-07 dentro
app/scripts/lib/breakeven.mjs               la resolución con BE (pura)
app/scripts/medir-breakeven.mjs             la medición, 14 créditos
app/scripts/prueba-breakeven.mjs            47 comprobaciones, sin internet
.github/workflows/breakeven.yml             solo a mano, permiso de LECTURA
```

**Cero archivos de `src/` tocados.** Nada se encendió.

## El resultado, con la vara neutra 1:1 y costes

1.343 días (2021-08-10 a 2026-10-07), corte en 2024-05-02. Se mide sobre las
**2.507 operaciones que TODOS los métodos saben juzgar** (ver abajo por qué).

| armado | ops | acierto | ganadas | en BE | perdidas | por 1R | 1ª mit | 2ª mit | con swap |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| **SIN BE** | 2.507 | 49 % | 1.219 | 0 | 1.288 | **−0,046** | −0,070 | −0,020 | −0,089 |
| **0,25×** | 2.507 | **22 %** | 557 | 1.364 | 586 | **−0,030** | −0,048 | −0,011 | **−0,051** |
| 0,5× | 2.507 | 32 % | 811 | 803 | 893 | −0,051 | −0,082 | −0,018 | −0,082 |
| 0,75× | 2.507 | 41 % | 1.037 | 352 | 1.118 | −0,051 | −0,075 | −0,024 | −0,089 |
| 1× | 2.507 | 49 % | 1.219 | 0 | 1.288 | −0,046 | −0,070 | −0,020 | −0,089 |
| 1,5× | 2.507 | 49 % | 1.219 | 0 | 1.288 | −0,046 | −0,070 | −0,020 | −0,089 |

**❌ NO PASA EL LISTÓN**, y falla tres de los seis criterios:

- la mejor mejora es **+0,016** y hace falta **+0,02**;
- **0 de 5 niveles** mejoran y hacen falta 3;
- **un solo par aporta el 57 %** de la mejora (máximo 40 %).

La geometría real coincide (no pasa), así que no hubo que elegir vara.

## ⚠️ Lo que hay que entender antes de leer esa tabla

**Breakeven convierte en nada las GANADORAS también, no solo las perdedoras.**
Con el armado en 0,25× el acierto se desploma del **49 % al 22 %**: 1.364 de
2.507 operaciones acaban en cero. Eso es lo que la frase de siempre —«al menos
no pierdes»— no dice.

⚠️ **Y sale a cero de PRECIO, no de dinero.** El spread ya está pagado al
entrar, así que una operación «a breakeven» en realidad pierde el spread. La
tabla lo descuenta.

📌 **Casi todo lo que mejora es swap, no dirección.** Con solo spread la mejora
es +0,016; pagando 0,5 pips de swap por noche sube a **+0,038**. O sea que más
de la mitad del beneficio es **dejar de pagar noches**, porque breakeven cierra
antes — no acertar más. Un bróker que cobre poco swap se queda sin casi nada.

## ⚠️⚠️ EL FALLO QUE DESTAPÓ EL HUMO, Y HABRÍA VETADO BE POR UNA RAZÓN MECÁNICA

Antes de gastar un crédito se corrió todo sobre un mercado inventado, y salió
que **breakeven resuelve operaciones que sin él siguen abiertas** (112 contra
113): si el precio llega al nivel de armado y vuelve, con BE la operación
CIERRA y sin BE sigue viva hasta el final de la serie.

O sea que las columnas comparaban **conjuntos distintos de operaciones**, y mi
criterio nº 3 («mismas operaciones») habría tumbado breakeven por eso y no por
su resultado.

📌 **Se arregló LA MEDICIÓN, no el criterio**, y la diferencia importa: se
cruzan las claves que todos los métodos saben juzgar (`clavesComunes`) y se
mide solo sobre ésas, diciendo en el informe cuántas quedaron fuera (9 con la
vara neutra, 16 con la real). Eso **no** es aflojar un umbral — es hacer que la
comparación compare lo mismo. Aflojar el criterio habría sido ocultar el fallo.

## 📌 Y un fallo mío, cazado por la misma vía

`data.pares?.[s.par]` — `data.pares` es un **ARRAY**, no un objeto indexado por
nombre. Con eso, **todas** las señales habrían vuelto sin juzgar y la tabla
habría salido vacía. Arreglado con un mapa por nombre.

**Antes de creerse un resultado, comprobar que el banco mide lo que dice
medir.** Van siete u ocho veces, y esta vez el humo pagó dos veces en la misma
tarde.

## Lo que esto cierra, y lo que no

**Cierra «mover a breakeven» para Swing**, con el listón escrito antes y el
veredicto calculado. ⚠️ **La respuesta no es bajar el umbral a 0,015 para que
el 0,25× pase**: para ese momento exacto se escribe el listón antes.

⚠️ Y **no cierra** la gestión de la operación en general: lo medido es mover el
stop a la entrada, no un trailing ni salidas parciales. Cualquiera de esas dos
es una medición propia, con su propio listón.

---

# El reloj de fuera, COMPROBADO (2026-10-12). Los siete en su minuto

Quedaba escrito como pendiente: *«PUESTO NO ES COMPROBADO, y el sábado no puede
comprobarlo… el reparto solo se ve el lunes»*. Ya se vio. **Los siete programas
que piden precios pulsaron hoy en su minuto, sin una sola coincidencia.**

| programa | minuto que le toca | pulso real del 2026-10-12 (UTC) |
|---|---:|---|
| vigía de Swing | :20 | **15:20:21** ✅ |
| vigía de Intradía | :23 | **00:23:20** ✅ |
| publicador de Intradía | :26 | **00:26:20** ✅ |
| publicador de Swing | :29 | **11:29:21** ✅ |
| reporte de Swing | :32 | **15:32:20** ✅ |
| reporte de Intradía | :35 | **13:35:20** ✅ |
| oro de Swing | :38 | **07:38:20** ✅ |

Más los dos que no gastan créditos y van los dos al :20 a propósito: tasas de
Swing **06:20:20** y COT **07:20:20** (ése del 2026-10-11).

📌 **Y la comparación que lo convierte en prueba y no en casualidad.** Los
últimos pulsos antes de que Néstor pegara el Worker nuevo —el viernes 9— salieron
así:

```
viernes  23:20:50   vigía de Intradía        ← juntos, al :20
viernes  23:20:52   publicador de Intradía
viernes  15:20:55   reporte de Swing         ← también al :20
```

Tres programas en el mismo minuto, que es exactamente lo que provocó el **429**
del 2026-10-07 (35 consultas en 5 segundos contra un límite de 8 por minuto, y
el que murió fue el vigía de Swing, el que escribe el historial). Hoy esos
mismos tres salen a :23, :26 y :32.

⚠️ **El segundo del pulso también cambió, y conviene saber por qué:** antes era
`:20:5x` y ahora es `:xx:2x`. El cron pasó de `20 * * * *` a `* * * * *`, así que
el Worker se despierta al principio de cada minuto en vez de al minuto 20 de la
hora. **Si algún día los pulsos vuelven al segundo 5x, es que el cron volvió al
viejo** — es un indicio gratis de qué versión está puesta, sin tener que abrir
Cloudflare.

**Lo que sigue sin comprobarse, y no es esto:** que el token no caduque. El día
que caduque, todo vuelve a llegar con horas de retraso **en silencio**, y lo
único que lo canta es `puntualidad.yml` volviéndose rojo.

---

# ⚠️⚠️ La escala 0-10 de la fuerza NO mide cuánta diferencia hay. Me engañó a mí

Salió el mismo día, leyendo el reporte de Intradía con Néstor delante. **Es un
error mío, dicho con seguridad en el chat, y de los que este archivo lleva meses
coleccionando.** Vale para las DOS apps.

## Lo que dije, y es falso

Tres reportes seguidos de Intradía salieron **sin una sola señal** (apertura de
Asia, apertura de Londres y el diario de las 8). En el tercero la fuerza salía
así:

```
CAD 10.0 · USD 6.6 · AUD 6.3 · GBP 6.1 · JPY 5.0 · NZD 2.9 · EUR 2.0 · CHF 0.0
```

Y le escribí: *«hay diferencia de fuerza de sobra — 10.0 contra 0.0 es el hueco
máximo posible»*, y que lo que faltaba era que el precio **retrocediera hasta su
media rápida**.

**Las dos mitades eran falsas.**

## 1. El 10 y el 0 están SIEMPRE, por construcción

```js
esc[c] = ((raw[c] - mn) / (mx - mn)) * 10
```

Es una normalización de mínimo a máximo: **la divisa más débil del día vale 0 y
la más fuerte vale 10, siempre, por pequeña que sea la diferencia real.** Un
«10.0 contra 0.0» no dice que haya mucha diferencia — dice que una es la primera
y otra la última, que es verdad todos los días del año.

Los números crudos del barrido de las 15:23 de ese día lo enseñan:

| | |
|---|---:|
| mayor diferencia cruda de todos los pares (USD/CHF) | **0,31** |
| umbral que hay que pasar a esa hora (`thr` 0,5 × factor 1,19) | **0,59** |

O sea que el par con más divergencia del día estaba **a la mitad** de lo que se
pide. Con `USD` en 10,0 y `CHF` en 0,0 en pantalla.

## 2. Y el retroceso a la media rápida NO es la regla de la app

Es `clasificarRetroceso`, que es **la regla de la SOMBRA** (el experimento del
retroceso, el que corre sin proponerse). La regla viva es `clasificar`, y no pide
ningún retroceso.

📌 **El motivo de fondo de mi error es el de siempre con otra cara:** confundí
la regla del experimento con la de la app, dos funciones del mismo archivo. Es
hermano de haberle repetido a Néstor una frase cierta **del banco de pruebas**
al lado de los números **del historial** (2026-10-07), que la volvía falsa.

## La explicación verdadera, que además es más interesante

La regla viva tiene esta línea al final:

```js
if (Math.abs(p.dif) > thr) return 'VIGILAR'
```

Así que **si hubiera divergencia suficiente y faltara cualquier otra condición,
el par saldría al menos como «En vigilancia»**. El reporte decía «En vigilancia:
ninguno». Eso solo puede significar una cosa: **ningún par pasó el umbral de
fuerza.** No es que falte una segunda condición — es que falla la primera.

⚠️ **Y el umbral SUBE en el solape de Londres con Nueva York** (factor 1,19 a
las 15 UTC), a propósito: a esa hora todo se mueve más, así que se exige más
divergencia para creerla. La hora de más actividad es la que pide más.

## Lo que esto deja escrito para la próxima vez

⚠️ **Antes de decir «hay diferencia de fuerza», mirar `dif`, no la escala.** La
escala es un **orden**, no una magnitud. Está en el reporte y en la app de las
dos apps, y es la cara que ve Néstor.

📌 **Y la pregunta que esto abre, sin construir nada:** el reporte enseña la
escala 0-10 y **no enseña en ningún sitio si algún par llegó al umbral**. Si a mí
me engañó teniendo el código delante, a un suscriptor le va a engañar seguro. La
salida natural sería una línea del tipo «hoy el par con más divergencia iba a
0,31 y hacía falta 0,59», que convierte «no hay señales» en información en vez de
en un hueco. **No se hace sin que Néstor lo pida** — son 13 idiomas × 2 apps, y
es cambiar lo que la gente lee.

⚠️ Lo que NO es: un fallo de la app. Tres reportes sin señales con el umbral sin
pasar es el filtro diciendo la verdad, igual que el silencio del celular en Swing
cuando ninguna señal llega a 1:1.5. **Un reporte vacío no es un reporte roto.**

---

# El reporte dice cuánto faltó, y el umbral dejó de estar en nueve sitios (2026-10-12)

Néstor pidió la línea que yo había propuesto esa mañana: que el reporte diga
hasta dónde llegó la divergencia y cuánto hacía falta. **La línea era lo
pequeño.** Al ir a escribirla apareció lo otro.

En las DOS apps: PR #118 aquí, #91 en Intradía, fusionados seguidos.
**No cambia ni una señal.**

## La línea

```
_Ningún par llegó al umbral de fuerza: el más separado iba a 0.31 y hacía falta 0.59. Por eso no hay señales._
_Divergencia: el par más separado iba a 1.77 y el umbral era 0.50._
```

⚠️ **Se enseña SIEMPRE, también los días con señales.** Si apareciera solo los
días vacíos, **su aparición sería el mensaje** y nadie leería los números — se
volvería «la línea de los días malos». Con señales también dice algo: 1,77
sobre 0,50 es 3,5 veces lo que se pedía.

⚠️ **Ante la duda no escribe nada.** `difMax` es `null` —y nunca 0— cuando no
se puede medir, y la línea se calla. Un 0 diría «hoy no hubo ninguna
divergencia», que es una afirmación sobre el mercado. Misma asimetría que
`pearson` y `edadEnMinutos`.

## ⚠️⚠️ Lo que destapó: el umbral estaba a mano en NUEVE sitios (trece en Intradía)

El número que decide **todas** las señales —la primera puerta, la única que
ninguna se salta— tenía una copia propia en el vigía, en el reporte, en
`comparar-reglas` y en cada guion del banco de pruebas.

**Nada fallaba.** El día que alguien cambiara uno:

| | diría |
|---|---|
| la app | una cosa |
| **el vigía, que escribe el historial** | **otra** |
| el banco de pruebas | una tercera |

Sin un solo error por ninguna parte. Y la fila del medio es la grave: el
historial es lo único del proyecto que **no se puede volver a fabricar**, así
que una contaminación ahí no se arregla después.

📌 **El detalle que lo retrata:** `backtest.mjs` llevaba escrito encima *«los
mismos ajustes que usa el vigía, para que esto mida la app de verdad y no una
prima lejana suya»* — y justo debajo copiaba el `0.5` a mano. **Alguien ya sabía
que esto importaba y se le fue igual**, que es exactamente por qué la defensa no
puede ser «tener cuidado».

Ahora vive en `UMBRAL_FUERZA` y quien lo necesita lo importa. Es la familia de
las etiquetas «(hoy)» del 2026-09-05 y el arreglo es el mismo: **el texto lee el
número, no lo repite.**

## ⚠️ `umbral` y `difMax` no significan lo mismo en las dos apps

| | el umbral efectivo |
|---|---|
| **Swing** | **ES** la constante: 0,50 siempre. Cada vela es un día, no hay horas |
| **Intradía** | la constante **× el factor de la hora** — a las 15 UTC iba en 0,59, un 19 % más alto por el solape de Londres con Nueva York |

La vista devuelve el **EFECTIVO**, nunca la constante. Enseñar la constante en
Intradía diría «hacía falta 0,50» a una hora en la que se exigía 0,59 — un
número bien escrito describiendo otra cosa.

📌 **Y la app hacía eso desde hace meses sin decírselo a nadie.** Que a la hora
de más movimiento se exija más divergencia es una decisión de diseño correcta y
estaba invisible. Ahora se lee en el reporte.

## 📌 La comprobación de Intradía NO MORDÍA, y por poco se queda así

El bloque que exige el umbral efectivo pasaba igual si alguien devolvía la
constante: **el mercado inventado cae en una hora cuyo factor es ~1,000**, así
que `0,5 × 1,000` y `0,5` son el mismo número. Hubo que **forzar el 1,19** para
que la comprobación distinguiera algo.

Es «una prueba que se adapta a lo que encuentra no comprueba nada» por una cara
nueva: aquí no se adaptaba a lo que encontraba — **es que lo que encontraba no
distinguía los dos casos**. Comprobado con el daño puesto.

## El guardián nuevo: `prueba-umbral.mjs` (GEMELO, 65 ahora)

19 comprobaciones. **No lee una lista escrita a mano**: recorre `scripts/`, se
queda con los que deciden señales y falla si alguno escribe el umbral con un
número dentro, con la guarda de siempre para no pasar en verde si el recorrido
se rompe.

⚠️ **Es GEMELO aunque el VALOR difiera**, y el motivo está escrito dentro: lo
que tiene que ser igual en las dos apps es **la disciplina** (un solo sitio,
nadie lo escribe a mano, la vista dice el que usó). Lo del factor lo comprueba
cada app por su cuenta, porque ahí sí son distintas.

**Comprobado que MUERDE**, con el daño verificado en el archivo antes de darlo
por bueno: devolver `thr: 0.5` al reporte tumba 2 · `difMax` a 0 en vez de
`null` tumba 2 · quitar la guarda de la línea tumba 1 · publicar la constante en
vez del umbral efectivo tumba 1 en Intradía.

## 📌 Y un ROJO que llevaba cinco días en `main` sin que nadie lo mirara

`prueba-rejilla-limpia` fallaba **desde el 2026-10-07**: nadie había registrado
la rejilla de `medir-breakeven.mjs` en el manifiesto. Comprobado con `git stash`
que era anterior a este cambio.

⚠️ **No afectaba a la medición de breakeven** —`obtenerVelas` limpia por
defecto, así que midió con la rejilla buena— pero el manifiesto estaba
incompleto, que es justo lo que ese bloque existe para exigir.

📌 **La lección no es del fallo, es de cómo apareció:** salió de correr **todas**
las pruebas de los dos repos al terminar, no de buscarlo. Un guardián que nadie
ejecuta es un guardián apagado, y este repositorio tiene 38 pruebas en Swing —
demasiadas para mirarlas de una en una. **Al cerrar un cambio, correrlas todas y
mirar los códigos de salida**, que es lo único que no se puede leer mal.

## Cómo se verificó

Lint, build y **todas** las pruebas sin internet en los dos repos (solo falla
`prueba-aviso-real`, que pide el secreto VAPID y manda un aviso de verdad). Los
65 gemelos idénticos. `gemelos` en verde en `main` después de fusionar las dos
mitades seguidas.

Y **de punta a punta sin gastar un crédito**: se corrió el reporte REAL de cada
app con un lector de velas falso, reproduciendo el caso de esa mañana —
`USD 10.0 · CHF 0.0` en pantalla y la línea diciendo 0,31 contra 0,59, con el
0,59 salido del factor de la hora y no escrito a mano. Y los tres casos: sin
señales, con señales, y sin datos (donde no escribe nada).

## ⚠️ Lo que esto NO mejora, dicho antes de nada

**Las señales no cambian.** Swing sigue en −0,03/−0,04 por unidad de riesgo e
Intradía en −0,13. Un cambio que hace la app más clara no la hace más acertada,
y confundir las dos cosas es justo lo que este proyecto no hace.

Lo que mejora son dos cosas distintas: que un reporte vacío **deje de ser un
hueco** (hoy «el mercado está plano» y «la app está atascada» se leen igual), y
que el criterio con el que decide **no pueda separarse de sí mismo en silencio**.

---

# Los números del Historial son REALES, y revisarlos destapó un defecto (2026-10-12)

Néstor vio la pantalla de Historial con las dos reglas de la sombra en negativo
mientras yo le citaba números positivos, y preguntó —preocupado y molesto— si
**la app no se está actualizando**. La respuesta tiene tres partes y solo una es
tranquilizadora.

## 1. ✅ NADA ESTÁ CONGELADO. Comprobado sobre el historial de producción

Bajados los cuatro archivos de la rama `datos` y reproducidas las cuentas con la
lógica de `historialCalc.js` (`esDeLaApp = !r.tipo || r.tipo === 'tendencia'`,
cubos por `tipo`, respetando `sombra`):

| | Swing | Intradía |
|---|---|---|
| señales anotadas | 135, en **37 días distintos** | 90, en 28 días |
| última señal anotada | **2026-10-12 15:20** (hoy) | **2026-10-12 08:23** (hoy) |
| resuelto hasta vela | 2026-10-09 | 2026-10-10 16:00 |
| claves únicas juzgadas | 101 de 101 | 89 de 89 |

**Los números reproducen sus capturas exactamente**: Swing app 65 % · 26 · −23 ·
reversión 31 % · 32 · −598 · caída 10 % · 29 · −757. Intradía 37 % · 79 · −632 ·
tendencia 20 % · 40 · −985 · rango 54 % · 39 · +353 · retroceso 60 % · 10 · +91.

📌 Y **cero caducadas**: las 8 que el domingo 2026-08-09 dejó colgadas se
resolvieron solas cuando el resolver aprendió a buscar la primera vela
POSTERIOR. El arreglo de la rejilla limpia funcionó.

## 2. ⚠️⚠️ EL DEFECTO: «comprar la caída» se anota con OTRA geometría que la que se aprobó

`mkSetup` decide los niveles así:

```js
const esReversion = tipo === 'reversion'
const { sl, tp } = esReversion ? nivelesReversion(p, compra) : { /* la de la APP */ }
```

O sea **por descarte**: todo lo que no sea reversión se lleva la geometría de la
app. Y «comprar la caída» no es reversión, así que cae ahí dentro **en
silencio**.

| regla | se midió con | se ANOTA con | ¿cuadra? |
|---|---|---|---|
| reversión | vara 1:1 (1,5 ATR cada lado) | **1:1.00** · 70/70 pips | ✅ |
| ruptura (lss) | objetivo fijo 1:1 | **1:1.00** · 145/145 pips | ✅ |
| **comprar la caída** | **vara 1:1 (`simetrica`)** | **1:6.70** · 37/237 pips | ❌ |

**Son dos estrategias distintas con el mismo nombre.** El listón se escribió
para la primera; el registro real mide la segunda.

### 📌 Y el propio repositorio tenía el diagnóstico escrito, para esta regla

`lib/geometrias.mjs`, en el comentario de `simetrica`, palabra por palabra:

> «Existe por una razón concreta: al comprar un par que viene cayendo, **el
> mínimo reciente queda pegado al precio y el máximo de 20 días lejísimos**, así
> que la geometría de la app **infla sola el resultado**.»

Es literalmente la regla de la que hablamos: comprar el par que hace mínimo de
10 días. El mínimo de 10 días **ES el de hoy por definición de la regla**, así
que el stop sale a `lo10 − 0,5 × ATR` = **medio ATR** del precio. Y el mismo
archivo mide ese caso: *«el stop sale a menos de un ATR y lo tumba el movimiento
normal de un día cualquiera… acertaron el 15 %»*. **El real es 10 %.**

### Las dos consecuencias, y la segunda es la mala

1. **El equilibrio cambia de sitio.** Con 1:6.70 basta acertar el **13 %** para
   empatar, y va al 10 % ±18. Con la vara 1:1 haría falta el 50 %. **El −757 no
   dice lo que parece decir**: no es «la regla falla por 40 puntos», es una
   geometría de lotería midiéndose contra el listón de otra.
2. ⚠️ **Las 29 operaciones no sirven ni para confirmar ni para desmentir el
   listón.** Hay que arreglar la geometría, y el contador de esa regla **vuelve
   a cero**: del 2026-09-07 al 2026-10-12 se perdió midiendo lo que no era.

⚠️ **El arreglo NO es «ponerle la vara 1:1 y seguir contando».** Es
`tipo === 'caida'` también en `nivelesReversion`, un PR con su prueba, y la
nota de que el registro arranca de nuevo. **No se toca sin que Néstor lo
confirme** — mover la geometría de una regla que lleva anotando dos meses no se
hace de pasada.

📌 **Es la QUINTA o SEXTA vez que una condición escrita por descarte se traga en
silencio lo que vino después** (`esSombra`, `ventasPausadas`, `esDeLaApp`,
`filasOtras`, la regla de Firestore, y ahora la geometría). Y es la primera que
muerde en los NIVELES, o sea en el número que decide si una operación gana.

## 3. La reversión SÍ se anota bien, y su registro real CONTRADICE su backtest

Aquí no hay defecto, y por eso la discrepancia vale.

| | ops | acierto | equilibrio | |
|---|---:|---:|---:|---|
| backtest, 1.436 días, vara 1:1 | 870 | **54 %** | 50 % | gana |
| **registro real** | **32** | **31 % ±17** | 50 % | pierde |

**z = −2,58 · p = 0,0098.** O sea: si el backtest tuviera razón, un resultado
así de malo sobre 32 operaciones pasa **una vez de cada cien**. No es ruido.

⚠️ **Y eso NO significa que yo le diera números falsos.** Los dos están medidos:
uno sobre cinco años de velas, el otro sobre dos meses de registro limpio hacia
adelante. **Lo que significa es que no se han puesto de acuerdo** — que es
exactamente la razón por la que esa regla corre en la sombra y no se propone, y
está escrito en este archivo desde el 2026-10-07 («EL AVISO NO AFIRMA EL
SIGNO»).

📌 **La app de Swing, en cambio, NO tiene discrepancia:** 65 % real contra 56 %
del backtest, z = +0,96, perfectamente compatible. Y con **−23 pips** teniendo
el 65 % de acierto — porque su geometría exige el **60 %** para empatar. Es el
mejor ejemplo real que ha dado el proyecto de que el acierto sin el tamaño al
lado no dice nada.

## 4. ⚠️ SU PROPUESTA ESTÁ INVERTIDA, y el registro real lo dice solo

Pidió cambiar las señales de la app por las dos de la sombra. En el registro
real, contra el punto de equilibrio que cada geometría exige:

| regla de Swing | real | hace falta | |
|---|---:|---:|---|
| **la app** | **65 %** | 60 % | ✅ **la única por encima** |
| reversión | 31 % | 50 % | ❌ |
| comprar la caída | 10 % | 13 % | ❌ (y midiendo otra cosa) |

**Cambiar una por otras sería cambiar la única que va por encima de su listón
por las dos que van por debajo.** Con 26 operaciones (±19) tampoco es para
celebrar — pero la dirección de la propuesta es la contraria a lo que dicen los
datos de hoy.

## 5. ✅ EL HALLAZGO QUE SÍ VALE, y está en Intradía: rango contra tendencia

| modo | ops | acierto | equilibrio | pips | contra el backtest (38 %) |
|---|---:|---:|---:|---:|---|
| **rango** | 39 | **54 % ±16** | 40 % | **+353** | z = +2,04 · **mejor**, p = 0,042 |
| **tendencia** | 40 | **20 % ±15** | 37 % | **−985** | z = −2,35 · **peor**, p = 0,019 |

**Diferencia 34 puntos · z = +3,32 · p = 0,0009** — una vez de cada 1.100 por
azar. Los márgenes **no se solapan**, que es lo primero que hay que mirar en
este proyecto.

📌 **Y NO es troceo a posteriori**, que es lo que lo hace distinto de los
controles que se rechazaron (confluencia, barrido de liquidez): `tipo` lo escribe
el vigía **en el momento de la señal**, es una distinción de diseño de la app de
hace meses, no una partición que yo buscara después de ver la tabla.

⚠️ **Lo que sigue en pie antes de tocar nada:** son 79 operaciones, dos
comparaciones, y el promedio de los dos modos (37 %) **esconde los dos
comportamientos** — exactamente la razón por la que el 2026-09-16 se separaron en
pantalla. Apagar el modo tendencia cambiaría las señales de la app, así que va al
banco de pruebas con su listón escrito antes, como todo lo demás. **Van ocho
familias de filtros medidas y ocho fallando**, y esto no es un filtro: es apagar
media app.

## 6. Sí, hay pruebas con 3-5 años de velas de la idea contraria. Están todas

Para no volver a buscarlo:

| medición | cuándo | días | resultado |
|---|---|---:|---|
| Reversión M2 (comprar lo débil + RSI estirado) | 2026-09-03 | 1.436 | **+0,085** con spread · aguanta 1 pip de swap |
| «Comprar la caída» C10, preregistrada | 2026-09-07 | 1.436 | **+0,087** · pasó los 6 criterios |
| …con rejilla limpia y swap por noches | 2026-10-06 | 1.343 | **+0,041** · **falla el swap** (−0,003) |
| Barrido de liquidez, 5 tamaños | 2026-09-04 | 1.436 | los cinco pierden |
| Rejilla de stop y objetivo, 12 combinaciones | 2026-08-25 | 1.436 | las doce pierden |
| NFX-LSS en D1 / H1 / M15 / H4 | 2026-09-18 al 29 | — | −0,08 / −0,14 / −0,16 / −0,03 |
| Breakeven, 5 niveles de armado | 2026-10-07 | 1.343 | 0 de 5 mejoran |

## 7. Para los suscriptores — guardado tal cual lo pidió

Va con las diez de la serie (el volumen, TradingView, la correlación, el swap,
la actividad, el margen de error, Historial contra Diario, las apps contra el
mercado, el oro y la rejilla):

> **Y la salida fácil es la trampa: bajar el umbral de 1:1.5 haría sonar el
> celular, y lo haría sonar con setups medidos perdiendo. Un celular que suena
> más no es una app mejor. Que esté callado ES la información.**

📌 **Por qué esto vende, igual que las otras diez:** todo el sector vende
«señales todos los días», y la cantidad es justo lo que no se puede prometer sin
mentir. Aquí el silencio tiene un número detrás — el 2026-09-21 se contó: de 25
señales registradas, **22 tenían el objetivo más cerca que el stop y solo 1
llegó a 1:1.5**. Y bajar el umbral para que suene más es la única forma segura
de empeorar el producto mientras parece mejorarlo.

⚠️ Y el matiz que lo vuelve honesto en vez de una excusa: **esto no dice que el
silencio sea bueno.** Dice que el filtro está contando la verdad sobre un sistema
que mide −0,03. Lo que hay que resolver no es el umbral: es encontrar una regla
de ENTRADA con ventaja, que es para lo que corren las tres de la sombra.

---

# La geometría de «comprar la caída», ARREGLADA (2026-10-12). Solo Swing

Néstor: **«arregla la geometría de comprar la caída… pero no quiero que quede
peor las apps»**. Se arregló, y lo primero que hay que decir es lo que NO hace:

⚠️ **ESTE CAMBIO NO TOCA NI UNA SEÑAL DE LA APP.** «Comprar la caída» corre en
la sombra: no se propone, no despierta el celular y no sale en el tablero. Lo
único que cambia es **con qué stop y qué objetivo se anota en el historial**.
Swing sigue en −0,03/−0,04 por unidad de riesgo antes y después.

## Qué estaba mal

`mkSetup` elegía la vara con `tipo === 'reversion'`, o sea **por descarte**: todo
lo demás se llevaba la geometría de la app. Y la regla se había **aprobado**
midiéndola con la vara simétrica de `geometrias.mjs`.

| | se midió con | se anotaba con |
|---|---|---|
| reversión | 1,5 ATR a cada lado (1:1) | ✅ igual |
| ruptura (lss) | objetivo fijo 1:1 | ✅ igual |
| **comprar la caída** | **1,5 ATR a cada lado (1:1)** | ❌ **R/B 1:6,70 · stop 37 pips · objetivo 237** |

📌 **Y el diagnóstico estaba escrito en el repositorio, para ESTA regla**, en el
comentario de `simetrica`: *«al comprar un par que viene cayendo, el mínimo
reciente queda pegado al precio y el máximo de 20 días lejísimos, así que la
geometría de la app infla sola el resultado»*. El mínimo de 10 días **ES el de
hoy por definición de la regla**, así que el stop salía a medio ATR — el caso
que el mismo archivo mide acertando el 15 %. El real fue el 10 %.

**Sexto caso de la familia** (`esSombra`, `ventasPausadas`, `esDeLaApp`,
`filasOtras`, la regla de Firestore) y **el primero que muerde en los NIVELES**,
o sea en el número que decide si una operación gana.

## El arreglo, en cuatro piezas

```
src/lib/marketCalc.js      `usaVaraSimetrica(tipo)` — ENUMERADA, exportada
src/components/SetupDetalle.jsx  importa el helper en vez de tener su copia
scripts/vigia.mjs          escribe `vara: 'simetrica'` en la señal
scripts/lib/resolver.mjs   lo arrastra al resultado
src/lib/historialCalc.js   `caida` y `caidaVieja`, separados por `vara`
```

⚠️ **La lista va ENUMERADA, y una regla nueva NACE con la geometría de la app.**
Es el lado seguro: equivocarse hacia «mide la geometría de la app» se VE en el
R/B del historial; equivocarse hacia «se la cambié sin querer» rompe en silencio
la comparación con lo medido. Hay comprobación de que un `tipo` inventado no
entra solo.

⚠️ **Se separa por el campo `vara`, NO por una fecha.** Una fecha dependería de
cuándo se fusionó el arreglo; esto depende del dato. Las 135 líneas ya escritas
no lo traen y esa ausencia es justo lo que las marca, con el mismo patrón
condicional que `sombra` y `huboSweep` — no hubo que reescribir nada.

⚠️ **Y `ATR_REVERSION` dejó de estar en dos sitios.** `rejilla-diaria.mjs` tenía
su propia copia del 1.5 escrita a mano. Es el fallo del umbral de fuerza del
2026-10-12 en pequeño; ahora se importa.

## ⚠️⚠️ LO QUE ESTO CUESTA, Y HAY QUE DECIRLO ANTES QUE LO QUE GANA

**El contador de «comprar la caída» vuelve a CERO.** Las 29 operaciones del
2026-09-07 al 2026-10-12 midieron otra estrategia y no pueden confirmar ni
desmentir su listón. Dos meses de registro perdidos para esa regla.

**Y NO desaparecen de la pantalla.** Van en su propio cubo con una frase que
dice qué son — esconderlas sería el fallo del cajón `otros`. Lo que no se puede
es promediarlas: con 1:6,70 basta acertar el 13 % para empatar y con 1:1 hace
falta el 50 %, así que un número que mezcle las dos no contesta ninguna de las
dos preguntas.

## En qué mejora, dicho sin inflarlo

| | antes | ahora |
|---|---|---|
| señales que la app propone | las mismas | **las mismas** |
| acierto de la app | 65 % real · −0,04 medido | **igual** |
| lo que mide el experimento | una estrategia que nadie aprobó | **la que se aprobó** |
| cuándo se sabrá si sirve | **nunca**: medía otra cosa | ~5 meses desde cero |

📌 O sea que **la mejora no es de rendimiento: es que el experimento vuelva a
poder contestar su pregunta.** Antes iba camino de 150 operaciones que, al
llegar, no habrían dicho nada sobre la regla aprobada.

## Cómo se verificó

Lint, build, las **38 pruebas** (solo falla `prueba-aviso-real`, que pide el
secreto VAPID) y los **65 gemelos** idénticos — todo lo tocado es PRIMO, así que
no hay cambio emparejado.

**Comprobado que las pruebas MUERDEN**, con el daño verificado en el archivo
antes de darlo por bueno: devolver el descarte en `usaVaraSimetrica` tumba 5 en
`prueba-marketcalc` · juntar otra vez los dos cubos tumba 4 en
`prueba-resolver` · quitar el texto que explica la geometría vieja tumba 1 en
`prueba-sombra`.

Y en **Chromium a 390 px**, banco **a través del hook** (interceptando la
descarga, no inventando las props — la regla del 2026-10-07), con el historial
REAL de producción en tres cargas: el caso de hoy (29 viejas, 0 nuevas), el
mismo en árabe, y uno mixto con dos de la vara nueva. Cero errores de consola,
cero desplazamiento lateral, cero hojas de datos en `rtl`.

### 📌 Dos cosas que solo salieron del navegador

1. **Mi banco cazaba una fila de la lista, no el bloque.** Buscaba por la
   etiqueta «COMPRAR LA CAÍDA», que sale también en cada fila de abajo. Medía
   bien y no medía lo que decía medir — van ocho o nueve veces. Acotado al
   título.
2. ⚠️ **La frase decía «no cuentan en el porcentaje de arriba» y AHORA NO HAY
   ningún porcentaje arriba** (el contador está en cero). Remitía a algo que no
   existe. Reescrita en los 13 idiomas para que valga en los dos estados: «NO
   cuentan, y el historial de esta regla vuelve a empezar desde cero». Ni el
   build, ni el lint, ni las 38 pruebas lo veían.

---

# La investigación de reglas de entrada con ventaja real (2026-10-12)

Néstor: **«busquemos esa regla de entrada con ventaja real. dame ideas, busca
ejemplos, investiga qué reglas o estrategias han funcionado, busca opiniones o
traders rentables que nos den alguna pista, también traders institucionales»**.

**El informe completo está en un documento aparte** (única copia; si se pierde
el enlace se rehace desde esta sección):
https://claude.ai/artifact/TkJSm9ya6iqRWERRx443qn
Título: «Buscar una regla de entrada con ventaja real».

## ⚠️⚠️ EL HALLAZGO QUE ENMARCA TODO LO DEMÁS

**Las ocho familias de filtros que este proyecto midió y apagó NO son un fallo
de las apps: son el resultado publicado.**

| trabajo | qué probó | qué encontró |
|---|---|---|
| Hsu, Taylor y Wang (2016), *J. Int. Economics* | **30 divisas, 45 años, +21.000 reglas**, con corrección de sesgo | en DESARROLLADAS, pocas reglas en los ochenta y **ninguna desde 1992-1996** |
| Coakley, Marzano y Nankervis (2016), *IRFA* | **22 divisas, 1996-2015, 113.148 reglas** | «prácticamente **ninguna regla tradicional es significativa**» en 2006-2015 |
| Neely, Weller y Ulrich, Fed de San Luis | filtros y medias, fuera de muestra | las ganancias de los 70-80 **eran reales** y **desaparecieron a principios de los 90** |

Y las apps juegan justo donde no queda nada: **los 14 pares de Swing y los 18 de
Intradía son TODOS desarrollados** (G10). Ni un emergente.

📌 **La corrección de sesgo que esos trabajos aplican es lo que este proyecto ya
hace sin llamarlo así:** el listón escrito antes, la vara neutra, el troceo en
mitades, y no ascender un control que se miró después de ver la tabla.

## ⚠️⚠️ Y EL HALLAZGO PROPIO: su mejor regla es la familia que la literatura salva

Coakley y sus coautores separan las reglas «tradicionales» de las modernas y
dicen que las de **banda de Bollinger y RSI siguen siendo rentables de forma
robusta en todas las divisas** en el tramo reciente.

La única regla que ha medido positivo en todo este proyecto es **M2 — reversión
con el RSI estirado** (+0,085 con spread, 870 ops). Y de las cuatro variantes de
reversión medidas el 2026-09-03, **la única que aguanta el swap es justo la que
lleva el RSI** (1 pip contra 0 y 0,25 de las otras tres).

**Dos caminos independientes apuntan al mismo sitio.** Es lo más cerca que ha
estado este proyecto de una confirmación externa.

⚠️ **Y NO contradice que el RSI fallara el 2026-08-25.** Allí se probó como
FILTRO sobre señales que persiguen lo fuerte; aquí es parte de una regla de
ENTRADA que compra lo débil. **El RSI estirado no filtra la señal: ES la
señal.** Es la distinción que este archivo lleva meses escribiendo.

## El carry: lo tienen publicado y nunca lo han medido

`estado/tasas.json` trae las 8 tasas del BIS desde el 2026-09-09, y el banco
**nunca ha medido si tomar el lado del diferencial sirve**: el swap entra
siempre como COSTE barrido a cinco niveles, nunca como RETORNO de una dirección.

⚠️ **Pero NO es un candidato para estas apps, y el motivo es el horizonte.** El
carry se cobra manteniendo: en 5 días son 5/365 del diferencial, o sea **~5 pips**
con el mayor diferencial de hoy, contra ~2 de spread. Y el carry G10 de 2006-2023
mide **Sharpe 0,07** con −15,6 % en el quinto más estresado: gana poco y pierde
de golpe, justo lo contrario del perfil de la app.

Lo que sí cabe, y es gratis: **comprobar** si las señales que van a favor del
diferencial miden distinto de las que van en contra.

## Las cuatro candidatas, por lo que cuesta probarlas

| | qué es | coste | lo que la frena |
|---|---|---|---|
| **A** | barrer el umbral de RSI **sobre la reversión** (nunca se hizo; el barrido de agosto fue sobre las señales de la app) | 14 créditos | son los mismos 1.436 días: sirve para elegir qué anotar, no como confirmación |
| **B** | **Bollinger** — la otra familia que la literatura salva, y **nunca medida aquí** | 14 créditos + escribirla | hay que decidir ANTES si se opera el toque o la ruptura |
| **C** | un par **emergente** (USD/MXN, USD/ZAR, USD/TRY) | una sonda | el spread, que en Intradía ya se comió una ventaja entera; y hay un estudio que dice que también se evapora al corregir el sesgo |
| **D** | horizonte más largo | — | el H4 mejoró **hacia cero, no hacia positivo**, y en semanal manda el swap, el único coste que no se puede conocer |

## ⚠️ Lo que NO hay que volver a intentar

Otro filtro sobre las señales de la app · mover el stop o alargar el objetivo en
Swing · breakeven · medias, filtros y rupturas de canal (las «tradicionales» que
los tres trabajos declaran muertas) · buscar mejor bróker para Intradía · otra
ronda de ajuste sobre 2021-2026.

## ⚠️ Lo que el informe NO dice, y va escrito dentro

**No dice que haya una regla que gane.** Dice dónde tiene sentido buscar, con el
tamaño de muestra de cada afirmación al lado. Las apps siguen midiendo −0,03/
−0,04 en Swing y −0,13 en Intradía.

📌 **Y dos cosas que NO se encontraron, dichas en vez de calladas:** no hay
ningún estudio que mida la caída del momento de divisas en los años 2020 (lo más
cercano termina antes de 2020), y no hay ninguna prueba fuera de muestra de
2023-2024 sobre flujo de órdenes ni posicionamiento en G10.

## 📌 Un error MÍO de redacción que Néstor cazó, y hay que anotarlo

Le escribí una lista así: *«Reversión (+0,085), comprar la caída (+0,087, luego
+0,041), barrido de liquidez (5 tamaños, los cinco pierden), rejilla (las doce
pierden)…»* y preguntó, con toda la razón: **«no se supone que esas son
cantidades positivas? pero me dices que pierden? no entiendo»**.

**La frase era mía y era ambigua.** El «pierden» solo se aplicaba a las dos
últimas; las dos primeras son positivas. Pero puse positivos y negativos en una
sola lista sin rotular cuál era cuál.

⚠️ Y hay una segunda capa, que es la de verdad: **«+0,085» es del BACKTEST y
«pierde» era del REGISTRO REAL**, dos mediciones distintas que mezclé en una
frase. Es exactamente el fallo del 2026-10-07 (repetir una frase cierta del
banco de pruebas al lado de los números del historial) **cinco días después**.

📌 **La regla práctica:** cuando en la misma frase van números del backtest y del
registro real, **hay que decir de cuál es cada uno o no ponerlos juntos.** Y al
listar varias mediciones, cada una con su signo rotulado.

---

# Los cuatro pasos de la investigación, construidos (2026-10-13)

Néstor confirmó los cuatro del informe del 2026-10-12: **«en definitiva quiero
que hagas todo lo de la imagen»**, más dos cosas suyas — combinar mayores con
emergentes, y **«haz una comprobación de si las señales que van a favor del
diferencial miden distinto de las que van en contra»** — y un límite:
**«no quiero que borres lo de las reglas en la sombra»**.

⚠️ **CERO archivos de `src/` tocados. Ninguna señal cambia.** Los tres
workflows nuevos van con `permissions: contents: read` y solo a mano, y
**ninguno se ha lanzado**. Las tres reglas de la sombra siguen exactamente
igual: no se tocó ni una línea de `lss-sombra.mjs`, ni del vigía, ni del
historial.

## ⚠️⚠️ EL HALLAZGO QUE CAMBIA EL PLAN: la candidata A YA EXISTÍA

Mi informe decía que barrer el umbral de RSI **sobre la reversión** «nunca se
hizo; el barrido de agosto fue sobre las señales de la app». **Es falso.**

Está en `backtest.mjs` **desde agosto**, líneas 897-917:

```js
for (const u of [25, 30, 35, 40, 45, 50]) {
  const regla = (p, esc, thr) =>
    p.dif < -thr && p.rsiV <= u ? 'COMPRA' : p.dif > thr && p.rsiV >= 100 - u ? 'VENTA' : null
```

Eso es exactamente la candidata A: el RSI sobre la REVERSIÓN, no sobre la app.
Con spread y partido en las dos mitades. Y su resultado lleva en este mismo
archivo desde el 2026-08-25: **«el barrido de umbrales vecinos sale positivo en
los seis (de +0,15 a +0,01)»**.

📌 **Quinta vez que se diseña algo que ya existía en el repositorio** (tras el
puente de MT5, el comparador de diccionarios, la prueba del barrido publicado y
el botón de borrar). La regla del 2026-09-04 sigue siendo la misma y sigue
costando: **buscarlo primero en el repositorio.** Aquí ni siquiera hacía falta
leer código — bastaba `grep rsiV backtest.mjs`.

⚠️ **Lo que SÍ falta de la candidata A, y no es poco:** esos números son de
ANTES de la rejilla limpia (2026-10-06) y del swap por noches de calendario.
Re-correr el banco los actualiza, y eso ya está construido: es el botón de
siempre.

## B. Bollinger: el listón y la medición

```
app/scripts/lib/bollinger.mjs                la matemática + las reglas
app/scripts/lib/preregistro-bollinger.mjs    el listón, fecha 2026-10-13 dentro
app/scripts/medir-bollinger.mjs              la medición, 14 créditos
app/scripts/prueba-bollinger.mjs             80 comprobaciones, sin internet
.github/workflows/bollinger.yml              solo a mano, permiso de LECTURA
```

**Por qué esta y no otra:** Coakley, Marzano y Nankervis (2016) midieron
113.148 reglas sobre 22 divisas y concluyeron que casi ninguna regla
tradicional sobrevive en 2006-2015 — **salvo dos familias: Bollinger y RSI.**
El RSI ya está dentro de la única regla que ha medido positivo aquí (la
reversión M2). Bollinger era la mitad que faltaba.

### ⚠️ Lo que se decide ANTES, y es lo que hace que no sea a posteriori

Una banda de Bollinger se opera de las **dos maneras opuestas con el mismo
disparo**. Medir las dos y quedarse con la que gane sería elegir después de ver
la tabla — lo que se rechazó con el control de la confluencia y con el del
barrido de liquidez. Así que en el preregistro queda escrito:

| | cuál | el motivo, escrito |
|---|---|---|
| **candidata** | reversión (salirse por abajo → COMPRAR) | todo lo positivo de este proyecto compra debilidad; todo lo que persigue fuerza ha perdido |
| **control** | momento (el mismo disparo → VENDER) | — |
| **variante juzgada** | **con RSI estirado (35)** | la literatura empareja las dos familias; lo pidió Néstor; y de las cuatro reversiones medidas el 2026-09-03 **la única que aguanta el swap es la que lleva el RSI** |

⚠️ **El criterio propio es «le gana a M2 por ≥0,02», no «solapa poco».** Y el
cambio tiene motivo: Bollinger-abajo y «RSI ≤ 35» son dos formas de decir «el
precio se cayó mucho», así que es de esperar que se parezcan. Con un criterio
de independencia, un solape alto tumbaría la regla sin contestar lo que
importa — **¿aporta algo sobre la regla que YA tenemos?**. El solape se calcula
y se imprime como información, porque el 2026-09-07 dije «3 %» de memoria y el
número real era 18 %.

### ⚠️⚠️ EL FALLO DE DISEÑO QUE CAZÓ EL HUMO: el control daba CERO señales

La primera versión condicionaba el RSI **al LADO que se opera**: RSI bajo para
comprar, alto para vender. Con la lectura de reversión funciona. Con la de
momento el lado está invertido, así que pedía **RSI alto para vender un precio
que está en la banda de abajo** — donde el RSI es bajo por construcción. Las
dos condiciones se contradecían.

**Resultado: el control no producía ni una señal**, y la tabla lo habría
enseñado como «la lectura de momento sencillamente no da nada» en vez de «mi
filtro se contradecía solo». Un control que no produce señales no es un
control: es una fila vacía.

Ahora las condiciones miran el **EVENTO** (dónde está el precio), no el lado,
así que las dos lecturas ven los mismos días y los mismos pares y lo único que
cambia es hacia dónde se opera. La señal de que el arreglo es correcto salió
sola en el humo: **candidata 28 % de acierto y control 72 %, que suman 100.**

### Los otros dos fallos, los dos cazados antes de gastar un crédito

📌 **`posicionDe` leía el último valor de `serie20` en vez de `p.c`.** En
producción los dos coinciden —`serie20` son los últimos 20 cierres—, así que
habría ordenado por el sitio correcto **por casualidad**, hasta el día que
alguien la llamara con otra cosa. Dos formas de preguntar «¿dónde está el
precio?» que pueden separarse en silencio.

📌 **`par`, no `name`.** El reparto por par imprimía «undefined con el 100 %»,
que es exactamente el aspecto de un criterio de concentración roto — y habría
tumbado la regla por el motivo equivocado.

### El `orden` del motor, y por qué no es cosmético

`porReglaPropia` se queda con los N mejores por lado y los ordenaba SIEMPRE por
divergencia de fuerza, que es el criterio de la APP. Una regla que no mira la
fuerza quedaba medida como **«esa regla, desempatada por fuerza»** — otra regla
con el mismo nombre, y aquí está escrito que una etiqueta equivocada es un
error de medición.

`generarSenales` gana un `orden` opcional, **por defecto `null` = el de
siempre**, así que no se mueve ni una señal de todo lo ya medido.

📌 **Y la garantía aditiva salió floja al probarla.** Las dos primeras
comprobaciones comparaban el motor CONSIGO MISMO, así que al romper el orden
por defecto a propósito el daño lo cazó **otra** comprobación. Se añadió una
que fija la propiedad de verdad: por defecto se quedan los de mayor divergencia
de fuerza. Con eso, el mismo daño tumba 2.

## El chequeo del carry, que lo pidió Néstor de frente

```
app/scripts/lib/carry.mjs        las cuentas puras
app/scripts/medir-carry.mjs      la medición, 14 créditos (el BIS es gratis)
app/scripts/prueba-carry.mjs     35 comprobaciones, sin internet
.github/workflows/carry.yml      solo a mano, permiso de LECTURA
```

⚠️⚠️ **ES UN DIAGNÓSTICO, NO UNA REGLA NI UN FILTRO.** Parte en dos las señales
que la app y la reversión YA producen y compara los montones. Si saliera que
las de un lado miden mejor, **eso no enciende nada**: sería un filtro, y los
filtros van al banco de pruebas con su listón escrito antes — van **ocho
familias medidas y ocho fallando**.

Reutiliza `leerSerieCSV` de `tasas.js`, que ya sabe saltar los huecos del BIS
(283 en Nueva Zelanda de 1000 observaciones). No cuesta una fuente nueva.

### Las decisiones que no hay que ablandar

⚠️ **Lo que no se puede clasificar va a `sinDato`, NUNCA a «en contra».** Si se
mezclaran, un periodo sin tasas publicadas se leería como un periodo con el
carry en contra — un dato correcto describiendo otra cosa.

⚠️ **Margen de 2 días antes de dar una tasa por conocida.** No es el retraso de
publicación del BIS (7-12 días): una tasa la anuncia el banco central el mismo
día, así que el número es público al instante. El margen está porque los dos
errores no cuestan igual — usar una tasa un día antes de que exista es mirar el
futuro; usarla dos días tarde no cambia nada, porque se mueven una vez cada
varias semanas.

⚠️ **La banda neutra (`UMBRAL_NEUTRO`, 0,25) se reutiliza y no se reinventa.**
Ya está justificada en `tasas.js`: el margen del bróker está entre 0,5 y 1,5
puntos anuales, así que una diferencia de dos décimas se la come entera.

⚠️ **El margen de error va pegado a cada porcentaje.** Partir en montones hace
las muestras chicas, y un porcentaje de un montón chico se lee como un
diagnóstico cuando no distingue nada. El informe dice con todas las letras si
los márgenes **se solapan**.

### 📌 Dos fallos, uno de ellos silencioso del todo

**`monedasDe` devuelve un ARRAY `['EUR','USD']`, no un objeto.** La primera
versión leía `.base` y `.cotizada`, que no existen: habría devuelto `null` en
**todas** las señales y el informe habría dicho «no hay tasas para ninguna» sin
que fallara nada. Se vio **abriendo `pairs.js`**, no deduciéndolo.

**Y el `fetch` del BIS no estaba dentro de un `try`.** Desde estas sesiones
`stats.bis.org` está bloqueado, así que el guion salía con un volcado de pila —
que se lee como «el guion está roto» cuando lo que pasa es que no hay red.

## C. La sonda de emergentes

```
app/scripts/sonda-emergentes.mjs           pide, cuenta y enseña
.github/workflows/sonda-emergentes.yml     solo a mano, permiso de LECTURA
```

⚠️⚠️ **ESTA SONDA NO PUEDE CONTESTAR LO QUE DECIDE, y va dicho dentro.** De las
tres preguntas —¿hay datos?, ¿cuántos años?, ¿qué spread real?— contesta las
dos primeras. **El spread no**: Twelve Data da precios, y el puente de MT5
publica 18 pares de los que **ninguno es emergente**. Para saberlo, Néstor
tiene que añadir esos símbolos a su Observación del Mercado.

Y es justo el que decide: en Intradía está MEDIDO que el peaje se come una
ventaja entera (la mejor regla daba +0,027 sin costes contra 0,063 de peaje).
Un USD/TRY con 30 pips de spread puede moverse el doble y salir peor.

⚠️ **Dos cosas escritas ANTES de ver un número**, a propósito:
- el prior no es bueno — la investigación encontró que las reglas técnicas
  también se evaporan en emergentes al corregir el sesgo de selección;
- y una divisa emergente **no es «una más»**: se devalúan a saltos, y un
  backtest de cinco años sobre USD/TRY está dominado por una tendencia de una
  sola dirección. Cualquier regla que venda la lira sale bien, y eso no es una
  ventaja: es haber vivido ese periodo.

Mira `type` para no repetir la trampa del oro (`GOLD` devolvió 200 con cinco
velas válidas **de una acción de Nueva York**), y **sin símbolos leídos no da
veredicto** — la asimetría de `veredictoBusqueda`.

## 📌 Y los guardianes del repositorio saltaron SOLOS otra vez

`prueba-rejilla-limpia` (bloque 11) se puso roja al añadir los dos guiones
nuevos: **«GUIONES SIN DECIDIR su rejilla»**. Es el manifiesto del 2026-10-06 —
un guion nuevo no puede pedir velas sin decir si las quiere limpias o crudas.
Registrados en LIMPIA, porque miden la app tal como existiría.

Es la **segunda vez** que pasa (la primera fue `publicar-barrido.mjs` el
2026-10-07), y conviene tenerlo escrito: **cuando una comprobación de este
repositorio se pone roja al añadir algo, lo normal es que esté haciendo su
trabajo y no que estorbe.**

## Cómo se verificó

Lint, build y **las 41 pruebas** sin internet (solo falla `prueba-aviso-real`,
que pide el secreto VAPID y manda un aviso de verdad). Los **65 gemelos**
siguen idénticos: todo lo tocado es PRIMO o nuevo y solo de Swing, así que no
hay cambio emparejado.

**Comprobado que las pruebas MUERDEN**, con el daño verificado en el archivo
antes de darlo por bueno:

| daño | caen |
|---|---:|
| volver a condicionar el RSI al LADO (el fallo del control) | 2 |
| que la posición lea el último de la serie en vez de `p.c` | 5 |
| que las señales sin tasa caigan en «en contra» | 4 |
| quitar el margen que impide mirar el futuro | 2 |
| dar la vuelta al orden por defecto del motor | 2 |

Y **de punta a punta con un mercado inventado**, antes de gastar un crédito:
las dos mediciones corren enteras, el veredicto de Bollinger se niega a juzgar
con 135 operaciones (hacen falta 150) y el del carry imprime los cuatro
montones con sus márgenes.

## Lo siguiente, y son tres botones que NO se han pulsado

| | qué contesta | cuesta |
|---|---|---|
| **Actions → «¿Sirven las bandas de Bollinger?»** | la candidata B | 14 créditos |
| **Actions → «¿Importa ir a favor o en contra del diferencial?»** | lo que pidió Néstor | 14 créditos |
| **Actions → «Sonda de los pares emergentes»** | la candidata C, menos el spread | ≤8 créditos |

Más re-correr el banco de pruebas, que actualiza la candidata A con la rejilla
limpia.

⚠️ **Y lo que ninguno autoriza:** encender nada. Swing sigue midiendo
−0,03/−0,04 por unidad de riesgo, e Intradía −0,13, hasta que algo pase su
propio registro hacia adelante.

---

# Los tres botones, pulsados (2026-10-13). Y los tres dicen «no»

Néstor: **«lanza las pruebas de bollinger y del carry, haz los tres botones y
fusiona lo que haya que fusionar»**. Fusionados los PR #119 y #92 —seguidos, que
es como se fusiona un par— y pulsados los tres. **34 créditos** (14+14+6), así
que el día cerró en **98 de 800**.

⚠️ **Nada se encendió, nada de `src/` se tocó y ninguna señal de ninguna de las
dos apps cambió.** Swing sigue en −0,043 por unidad de riesgo con la vara
neutra.

## 1. Bollinger: NO PASA, 2 de 6 criterios

1.341 días (2021-08-19 a 2026-10-14), 58,1 meses, vara neutra 1:1, spread por
par. Corte de mitades 2024-05-10.

| regla | ops | señ/mes | acierto | por 1R | 1ª mit | 2ª mit | +swap |
|---|---:|---:|---:|---:|---:|---:|---:|
| Bollinger, toque de banda (sola) | 1.041 | 17,9 | 52 % | **+0,027** | +0,031 | +0,022 | −0,014 |
| **+ RSI estirado (35) ← LA JUZGADA** | 548 | 9,4 | 52 % | **+0,018** | +0,071 | **−0,026** | −0,022 |
| + fuerza relativa | 1.025 | 17,6 | 52 % | +0,024 | +0,030 | +0,017 | −0,016 |
| CONTROL: el mismo disparo, al revés | 548 | 9,4 | 48 % | **−0,066** | −0,112 | −0,026 | −0,106 |
| *la reversión M2 (a quien hay que ganar)* | *855* | *14,7* | *53 %* | ***+0,035*** | *+0,058* | *+0,012* | *−0,009* |
| *la app tal cual, misma vara* | *2.493* | *42,9* | *49 %* | *−0,043* | *−0,059* | *−0,026* | *−0,086* |

| criterio | |
|---|---|
| ❌ gana con costes | 0,018 y hace falta ≥ 0,02 |
| ❌ gana en las DOS mitades | +0,071 y **−0,026** |
| ❌ aguanta 0,5 de swap | −0,022 |
| ✅ al menos 8 señales/mes | 9,4 |
| ❌ **le gana a M2 por ≥ 0,02** | va **−0,016** de ventaja |
| ✅ ningún par aporta más del 40 % | el mayor, USD/JPY, aporta el 10 % |

### ⚠️⚠️ LA TRAMPA DE ESTA TABLA: la fila «sola» salió mejor que la juzgada

«Bollinger sola» da **+0,027 y gana en las dos mitades**. La juzgada da +0,018 y
se cae en la segunda. La tentación es quedarse con la primera.

**No se hace, y por dos razones independientes:**

1. **El listón decidió ANTES cuál se juzga** (`VARIANTE_JUZGADA = 'con RSI
   estirado'`, fecha 2026-10-13 dentro del archivo), y el motivo escrito era que
   la literatura empareja las dos familias y que de las cuatro reversiones
   medidas el 2026-09-03 la única que aguanta el swap es la que lleva el RSI.
   Cambiar de fila después de ver la tabla es el troceo a posteriori que este
   proyecto rechazó con el control de la confluencia y con el del barrido de
   liquidez.
2. **Y además tampoco pasaría:** no le gana a M2 (−0,008 de ventaja) y no
   aguanta el swap (−0,014). Así que ni aflojando el listón se salva.

### 📌 El solape: 76 %, o sea «M2 con otro sombrero»

**415 de las 548 señales de la variante juzgada son TAMBIÉN de M2.** Ahí se ve
que el criterio elegido —«le gana a M2», no «es independiente de M2»— era el
correcto: con un criterio de independencia esta regla se habría tumbado por
parecerse, sin contestar la pregunta que importaba, que es si **aporta algo**.

### ✅ Lo que sí deja, y es un hallazgo de verdad

**La lectura de reversión gana (+0,018) y la de momento pierde (−0,066) sobre
los MISMOS días, los MISMOS pares y el MISMO disparo.** 84 milésimas de
diferencia, con el control cayéndose además en las dos mitades.

Es la confirmación de lo de siempre por un camino nuevo y con el control
diseñado de antemano: **en Swing, comprar debilidad mide mejor que perseguir
fuerza.** Eso ya lo decían la reversión, «comprar la caída» y el control de la
confluencia; ésta es la cuarta vez por una vía distinta.

📌 **Y la literatura no se desmiente, se afina.** Coakley y sus coautores salvan
dos familias: Bollinger y RSI. **Aquí las dos miden positivo** (Bollinger de
+0,018 a +0,027, M2 +0,035) y la que ya corre en la sombra es la mejor de las
dos. No es que Bollinger falle: es que no añade nada encima del RSI.

⚠️ **Y no se vuelve a medir sobre este periodo.** Esos 1.341 días ya se usaron
para elegir; volver a barrer parámetros devuelve el mismo número por
construcción.

## 2. El carry: ir EN CONTRA del diferencial mide mejor en los DOS conjuntos

Lo pidió Néstor de frente. **Diagnóstico, no filtro.** Tasas del BIS (gratis).

| montón | ops app | acierto | por 1R | ops M2 | acierto | por 1R |
|---|---:|---:|---:|---:|---:|---:|
| **A FAVOR del diferencial** | 668 | 44 % ±4 | **−0,140** | 201 | 50 % ±7 | −0,017 |
| **EN CONTRA** | 618 | 50 % ±4 | **−0,015** | 235 | 56 % ±6 | **+0,095** |
| indiferente (banda neutra) | 169 | 55 % ±8 | +0,084 | 65 | 54 % ±12 | +0,060 |
| sin tasa publicada todavía | 1.038 | 50 % ±3 | −0,018 | 354 | 52 % ±5 | +0,019 |
| **TODAS juntas** | **2.493** | **49 % ±2** | **−0,043** | **855** | **53 % ±3** | **+0,035** |

Diferencia (a favor − en contra): **−0,125** en la app y **−0,112** en M2.
Misma dirección y magnitud parecida en dos conjuntos de señales distintos.

### ⚠️⚠️ PERO EL PROPIO GUION DICE QUE NO DISTINGUE, Y TIENE RAZÓN

«los márgenes SE SOLAPAN: no distingue nada», en las dos tablas. Eso es sobre el
**ACIERTO**, que es lo que se puede comparar: 44 % ±4 contra 50 % ±4. La
diferencia es de 6 puntos y los dos márgenes suman 8.

📌 **Y con la vara neutra 1:1 el «por 1R» SALE del acierto, no es otra cosa.**
Se comprueba con la aritmética: 2 × 0,44 − 1 = −0,12, más ~0,02 de spread, da
los −0,140 de la tabla. O sea que esos −0,125 de diferencia **son los mismos 6
puntos de acierto vistos en otra escala**, no una segunda evidencia. Leerlos
como dos confirmaciones sería contar el mismo dato dos veces.

⚠️ Está **al borde**: el margen de la propia diferencia es ±5,7 y la diferencia
es 6. El criterio del guion es el conservador (suma los dos márgenes) y dice que
no. Se queda con el conservador, que es la costumbre de la casa.

### ⚠️ EL SESGO QUE HAY QUE SABER ANTES DE CITAR ESTA TABLA

**1.038 de 2.493 señales (el 42 %) caen en «sin tasa publicada todavía»**, y no
es aleatorio. Las series del BIS traen distinto número de observaciones por
divisa:

```
AUD 1000 · CHF 1000 · JPY 1000 · USD 1000 · EUR 968 · GBP 967 · CAD 878 · NZD 717
```

Con `lastNObservations=1000`, **NZD solo alcanza 717 y CAD 878**. Así que el
montón «sin dato» está concentrado **al principio del periodo Y en los pares con
NZD y CAD**. La comparación a favor/en contra no cubre ni el periodo ni los pares
por igual.

📌 **Y se arregla barato: subir `OBSERVACIONES` por encima de 1000.** No cuesta
un crédito de Twelve Data ni una fuente nueva. **No se hace sin que Néstor lo
pida** — pero si alguna vez se quiere volver sobre el carry, ése es el primer
paso y no otra medición.

⚠️ **Lo que esto NO autoriza:** encender nada. Sería un FILTRO, y van **ocho
familias medidas y ocho fallando**. Y sigue en pie lo escrito en
`sonda-tasas.mjs` antes de ver ningún dato: **la diferencia de tasas NO es el
swap**; el margen del bróker no lo publica nadie y es asimétrico.

## 3. La sonda de emergentes: hay datos de sobra, y el rango DESMIENTE la premisa

**6 de 6 responden**, los seis con `type: "Physical Currency"` —ninguna trampa
del oro— y los seis con **5.000 velas y 18,6 años** (desde 2008). Casi cuatro
veces el periodo de los mayores: parte en dos mitades con holgura de sobra.

### ⚠️⚠️ Y AQUÍ EL HALLAZGO, QUE VA EN CONTRA DE LO QUE SE BUSCABA

| par | rango diario mediano | contra la mediana de Swing (**0,54 %**) |
|---|---:|---|
| USD/HUF | 0,92 % | 1,7× |
| USD/ZAR | 0,81 % | 1,5× |
| USD/PLN | 0,57 % | igual |
| USD/MXN | 0,49 % | **menos** |
| EUR/PLN | 0,32 % | **menos** |
| **USD/TRY** | **0,22 %** | **la mitad** |

**Cuatro de los seis NO se mueven más que los pares que las apps ya tienen, y
dos se mueven MENOS.** La premisa de «los emergentes se mueven más, así que el
spread pesa relativamente menos» es **falsa para cuatro de los seis**.

📌 **Y el caso extremo es el que tiene más fama:** USD/TRY es **el MENOS móvil
de la lista** (0,22 %) y a la vez el del spread más caro del mercado minorista
—decenas de pips—. Peor combinación posible, y es justo el par que suena cuando
alguien dice «emergentes».

⚠️ **La limitación de esa comparación, dicha:** los emergentes se midieron sobre
200 velas (lo que pide la sonda) y los mayores sobre 20 (lo único que
`barrido.json` publica). **No es la misma ventana**, así que la comparación vale
para los extremos —0,92 contra 0,22 no se explica por la ventana— y no para
distinguir 0,57 de 0,54.

### Lo que la sonda sigue sin poder contestar, y lo dice ella misma

**El spread**, que es lo que decide. Twelve Data da precios; el puente de MT5
publica 18 pares y **ninguno es emergente**.

📌 **Pero el rango cambia la prioridad, y eso sí es nuevo:** sin movimiento extra
que lo compense, el spread emergente no tiene de dónde salir. Así que si algún
día se retoma, **lo primero no es medir: es que Néstor añada USD/MXN y USD/ZAR a
la Observación del Mercado de su MT5** —los dos con rango razonable que no son la
lira— y que el puente los publique unos días. Con el spread real delante se
decide en un minuto; sin él, cualquier número sería el de siempre sin su peaje.

⚠️ Y sigue en pie lo escrito en la cabecera de la sonda **antes** de verla
correr: una divisa emergente no es «una más». 18,6 años de USD/TRY están
dominados por una devaluación de una sola dirección, así que **cualquier regla
que venda la lira sale bien, y eso no es una ventaja: es haber vivido ese
periodo.** Si se mide, hay que mirar las dos mitades con eso en la mano.

## El estado en el que queda la investigación

| paso | estado |
|---|---|
| A. RSI sobre la reversión | ✅ **ya existía** en `backtest.mjs` desde agosto. Falta re-correr el banco para actualizarlo a la rejilla limpia |
| B. Bollinger | ❌ **medido y suspendido** (2 de 6) |
| C. Emergentes | ⏸️ **datos sí, spread no.** Bloqueado en el MT5 de Néstor |
| El carry | ❌ **diagnóstico hecho:** no distingue con el criterio conservador |

📌 **Y lo que queda escrito de los tres juntos:** la única regla con ventaja
medida de este proyecto sigue siendo **la reversión con el RSI estirado**, que ya
corre en la sombra. Tres caminos nuevos la rodearon y ninguno la superó —
Bollinger se le queda a −0,016, el carry no separa nada, y los emergentes no
tienen el movimiento que justificaría su peaje. **Lo que falta no es otra
medición sobre estos cinco años: es que el registro hacia adelante llegue a 150
operaciones.**

---

# El sesgo del carry, cerrado — y con él CAMBIA el veredicto (2026-10-13)

Néstor: **«pide más datos al BIS y arregla eso del sesgo»**. Se arregló, y la
tabla salió distinta. Esto es lo que más importa de todo el día.

## El arreglo: dos constantes, no una

`OBSERVACIONES_CARRY = 3500` vive en `scripts/lib/carry.mjs` y **no** en
`src/lib/tasas.js`, que es GEMELO y cuya constante sirve a la PANTALLA — ésta
solo necesita «al menos un cambio dentro de la ventana» y para eso 1000 está
medido. El banco necesita otra cosa: **cubrir el periodo entero**.

| | antes (1000) | ahora (3500) |
|---|---|---|
| NZD | 717 útiles · desde ~2024 | **2.469 · desde 2017-02-10** |
| CAD | 878 | **3.151 · desde 2014-08-22** |
| **señales en «sin tasa»** | **1.038 de 2.493 (42 %)** | **0** |

✓ Las ocho cubren desde antes de 2021-08-19. **El cubo «sin dato» está vacío**,
así que la comparación ya cubre el periodo y los pares por igual.

⚠️ **El número NO es la defensa.** Lo que cierra el sesgo es que el informe
IMPRIMA la cobertura de cada divisa y avise nombrando a las que no alcancen.
Subir la N sin eso volvería a esconder el problema el día que el periodo crezca.
Y cuando falte, **no se para**: el informe vale para el tramo que sí cubre, y
pararse dejaría a Néstor sin ninguna tabla. Lo que no se puede es callarlo.

## ⚠️⚠️ Y AHORA SÍ DISTINGUE, con el criterio conservador del propio guion

| señales de la APP | ops | acierto | por 1R |
|---|---:|---:|---:|
| A FAVOR del diferencial | 1.054 | 45 % ±3 | **−0,117** |
| **EN CONTRA** | 1.108 | **52 % ±3** | **+0,011** |
| indiferente (banda neutra) | 331 | 51 % ±5 | +0,013 |
| sin tasa | **0** | — | — |
| TODAS | 2.493 | 49 % ±2 | −0,043 |

**«los márgenes NO se solapan»** — 7 puntos de diferencia con ±3 cada uno. El
2026-10-13 por la tarde, con el 42 % de las señales fuera, solapaban y la
conclusión fue «no distingue nada». **Con el periodo cubierto, distingue.**

Y el montón «en contra» mide **+0,011**: positivo, sobre 1.108 operaciones, en
una app que en total va a −0,043.

En la reversión M2 la dirección es la misma y **sigue sin distinguir**: 50 % ±5
contra 55 % ±5, cinco puntos contra diez de margen. Su «en contra» da +0,081.

## ⚠️⚠️ LO QUE NO HAY QUE HACER CON ESTO, Y ES LO IMPORTANTE

**NO se enciende.** Sigue siendo un FILTRO y se miró DESPUÉS de ver la tabla, o
sea el troceo a posteriori que este proyecto rechazó con el control de la
confluencia y con el del barrido de liquidez. Si se persigue, va al banco con su
listón escrito antes, como el COT — que se midió y suspendió.

⚠️ **Y hay una hipótesis que lo tumbaría y NO está medida, así que va dicha
antes de que nadie se entusiasme:** 2021-2026 es el ciclo de subidas de la Fed.
El dólar fue la divisa de tasa alta buena parte del periodo, así que **«ir en
contra del carry» puede ser «vender dólar» disfrazado** — una apuesta
direccional de ESTE periodo, no una regla. Un cubo de 1.108 señales sobre 2.493
no es un filtro fino: es media lista.

📌 **Lo que haría falta para saberlo** es partir el cubo «en contra» por divisa
y por lado: si más de la mitad es «vender algo contra el dólar», es el dólar. Eso
es una línea más en el informe y cero créditos nuevos, y **no se ha hecho**. Sin
ella, este +0,011 no se puede citar como hallazgo.

---

# «El toque de banda solo» corre en la sombra (2026-10-13). La quinta regla

Néstor, al leer la tabla del banco: **«veo que el toque de la banda sola da
todo en positivo, entonces por qué no la ponemos a prueba a ella sola pero que
podamos ver sus movimientos y resultados en las apps»**.

⚠️ **No toca ni una señal de la app.** Swing sigue en −0,043 por unidad de
riesgo. Lo único que hace es anotarse, como la reversión, «comprar la caída» y
la ruptura de estructura.

## ⚠️⚠️ PRIMERO LA CORRECCIÓN: no da «todo» en positivo

| el toque de banda solo | |
|---|---|
| por 1R con spread | **+0,027** ✅ |
| mitades | +0,031 / +0,022 ✅ |
| **pagando 0,5 de swap por noche** | **−0,014** ❌ |
| ventaja sobre la reversión M2 | **−0,008** ❌ |

Las tres primeras filas son las que él vio, y son ciertas. **La cuarta no
estaba en la tabla** porque la columna del swap va al final: con el peaje
completo de una cuenta real **el histórico YA medía negativo**. Y no le gana a
la regla que ya corre.

📌 **Eso no tumba su idea — y conviene entender por qué.** Esos 1.341 días ya
se usaron para ELEGIR la fila, así que volver a medirlos devuelve el mismo
número por construcción. La única medición limpia que queda es el registro
hacia adelante, y para eso hay que anotarla. Néstor llegó solo a la conclusión
correcta. Lo que cambia es qué esperar: si en nueve meses sale negativa, el
backtest lo había avisado; **si sale positiva PESE al swap, eso sí es nuevo.**

## ⚠️⚠️ Y LA HONESTIDAD QUE VA DENTRO DEL LISTÓN

Esta variante **NO es la que el listón del 2026-10-13 juzgaba.** Aquél fijó
«con RSI estirado» antes de medir y esa falló. Coger la fila de al lado **es
elegir después de ver la tabla** — lo que este proyecto rechazó con los
controles de la confluencia y del barrido de liquidez.

Lo que lo hace legítimo aquí, y solo aquí, son dos cosas juntas:

1. **no se enciende nada** — no se propone, no despierta el celular, no entra
   en el tablero de señales;
2. **el veredicto sale de días que nadie ha mirado**, y por eso
   `FUENTE_DEL_VEREDICTO` dice `'registro hacia adelante'`.

Es la situación exacta del LSS (2026-09-20), resuelta igual. Y el histórico se
guarda **con sus dos números malos dentro** (`conSwap05`, `ventajaSobreM2`):
si solo se guardara el +0,027, dentro de un año un resultado negativo
parecería una sorpresa.

## Lo construido

```
src/lib/bollinger.js                 ← MOVIDO desde scripts/lib/   + PARAMS_SOMBRA
scripts/lib/bollinger.mjs            puente: `export * from '../../src/lib/bollinger.js'`
scripts/lib/preregistro-bollinger-sombra.mjs   el listón, fecha dentro
scripts/prueba-preregistro-bollinger-sombra.mjs  36 comprobaciones
src/lib/marketCalc.js                `setupsBollinger` + la vara
src/lib/historialCalc.js             el cubo `bollinger`
src/components/HistorialTab.jsx      su bloque, con el aviso
```

### ⚠️ Por qué la matemática se MOVIÓ a `src/lib/`

Al mandarla a la sombra dejó de ser solo del banco: `derivarVista` tiene que
poder calcularla, y `derivarVista` corre **también en el navegador**, donde
`scripts/` no existe. Lo que NO se podía hacer es tener dos copias — es el
fallo que este proyecto lleva meses cerrando (el umbral en nueve sitios,
`ATR_REVERSION` en dos, la geometría de «comprar la caída») y aquí costaría lo
más caro: que lo que el vigía ANOTA y lo que el banco MIDIÓ se separaran sin
que nada falle, con el listón juzgando a otra regla. Mismo patrón que
`perforaExtremo`.

### ⚠️⚠️ LA PIEZA QUE DECIDE TODO: la vara

`usaVaraSimetrica` tenía que incluir `'bollinger'`, **y se añadió viniendo aquí
a mano**, que es justo lo que el comentario de esa función manda hacer. Sin esa
línea la regla se habría anotado con la geometría de la app y su listón habría
juzgado a otra — **el fallo entero del 2026-10-12 repetido al día siguiente.**

Comprobado antes de añadirla, no supuesto: `nivelesSimetricos` de
`marketCalc.js` y `simetrica` de `geometrias.mjs` son **lo mismo** — 1,5 × ATR
a cada lado desde el precio (`ATR_REVERSION` allá, `riesgoATR` por defecto
acá). Y verificado en el humo: las señales salen con **R/B 1:1 y stop =
objetivo**.

### Se calcula SIEMPRE, sin interruptor, y ésa es la diferencia con «la caída»

`setupsCaida` necesita los 300 extremos, que `barrido.json` descarta, así que
solo se puede calcular donde se calculó el barrido. Bollinger necesita **20
cierres y el RSI**, y los dos SÍ viajan en el archivo publicado (`serie20`,
`rsiV`). Por eso sus señales del día se podrán enseñar en la app — que es la
otra mitad de lo que Néstor pidió.

⚠️ Y **no revienta** cuando un par no tiene 20 cierres: `bandas` devuelve
`null` y ese par no da señal. Decisión contraria a `setupsCaida` y a propósito:
allá una lista vacía se confundiría con «hoy no hubo señales» y borraría
historial; aquí un par sin serie es un caso normal, no un dato que falte.

⚠️ **Se ordena por cuánto se salió el precio de su banda**, no por divergencia
de fuerza. Con el orden de la app, la fila llamada «Bollinger solo» estaría
midiendo «Bollinger desempatado por fuerza» — otra regla con el mismo nombre.

## ✅ Cero señales hoy, y es la verdad del mercado

El humo contra el `barrido.json` REAL de producción dio **0 señales**, y antes
de darlo por bueno se miró por qué: **los 14 pares están DENTRO de sus bandas**
(posiciones de −0,90 a +0,47). No es un fallo — y a 17,9 señales/mes, menos de
una al día, cero es normal. Empujando dos pares fuera de banda salen las dos,
con los lados correctos (por encima → VENTA, por debajo → COMPRA) y R/B 1:1.

📌 Eso es exactamente el agujero que ya mordió en `prueba-barrido-publicado`:
una prueba que pasa comparando listas vacías. Por eso el bloque nuevo de
`prueba-marketcalc` **fuerza un par fuera de banda** en vez de confiar en que
el mercado inventado dispare.

## ✅ DOS GUARDIANES SALTARON SOLOS, sin que nadie los llamara

| guardián | qué dijo |
|---|---|
| `prueba-sombra` bloque 7 | **«`bollinger` enseña su número CON el aviso»** — al quitarle el `AvisoSombra` a propósito, falló. Se escribió el 2026-10-07 para que «una regla de sombra que se añada mañana no pueda aparecer en positivo sin el aviso al lado», y cazó la quinta sin tocar una línea |
| `prueba-cableado` | **«SE PIERDEN sin motivo escrito: setupsBollinger»** — el del 2026-10-07, que exige que todo lo que `derivarVista` calcula llegue a la pantalla o esté en `NO_SE_PASAN` con el motivo |

⚠️ Y `esSombra` **no hubo que tocarla**: está escrita por el lado seguro
(`!esDeLaApp`), así que un `tipo` nuevo **nace apagado solo**. Es la lección del
2026-09-07 funcionando a los diez meses.

📌 `setupsBollinger` entra en `NO_SE_PASAN` con un motivo **marcado como
TEMPORAL**: Néstor sí quiere ver sus señales del día, y sale de la lista en el
PR que pinte la pantalla. Pasarla al hook hoy, sin nada que la dibuje, sería el
descuido del tick volume — un dato llegando a la nada. Lo que se anota no
depende de eso: lo lee el vigía, no la app.

## Cuánto hay que esperar

**~9 meses.** A 17,9 señales/mes, 150 operaciones son ~8,4 meses más unas
semanas para que resuelvan las últimas.

⚠️ **El ritmo real puede salir por debajo**, y por el mismo motivo que el LSS:
el vigía solo anota una señal cuando es NUEVA para ese par y lado. Si el mismo
par sigue fuera de banda tres días, los días 2 y 3 no se cuentan; el banco
contaba todas las velas.

---

# Las señales del día de las cuatro reglas en pruebas, en pantalla (2026-10-14)

Néstor lo pidió con tres frases seguidas, y son las que mandaron el diseño:

> «si la reversión también gana quiero ver sus movimientos y resultados diarios
> en las apps como quiero ver lo de bollinger»
> «también quiero ver lo del carry a favor del diferencial y en contra»
> «quiero que las apps tengan varias formas de hacer sus cálculos o mediciones
> para las señales que llevamos en pruebas… sin errores, sin retrasos, sin
> congelaciones, no silencio»

```
app/src/lib/senalesSombra.js          agrupar lo anotado por regla   solo Swing
app/src/lib/carrySenal.js             ¿a favor o en contra?          solo Swing
app/src/components/SenalesSombra.jsx  la tarjeta plegable            solo Swing
app/scripts/prueba-senales-sombra.mjs 44 comprobaciones, sin internet
```

Hasta hoy el Historial enseñaba de las cuatro reglas de sombra solo su
PORCENTAJE. Esto enseña **las señales**: qué par, hacia dónde, con qué stop,
con qué objetivo y con qué R/B.

⚠️ **No cambia ni una señal de la app.** Swing sigue en −0,043 por unidad de
riesgo con la vara neutra. Nada se encendió.

## ⚠️⚠️ LA DECISIÓN QUE SOSTIENE LA TARJETA: ESTO NO SON PROPUESTAS

Durante meses la decisión fue la contraria, y estaba escrita dentro de `unir()`:
las filas de sombra quedan fuera de la lista principal porque **«se leerían como
recomendaciones»**. Era la correcta mientras nadie las pidiera. Néstor las pide,
y es su app. Lo que NO se puede es enseñarlas como las de la app:

- van en **su propia tarjeta, PLEGADA**, en el Historial y no en el Barrido;
- el aviso va **ANTES de cualquier número**, igual que en las tasas, el COT y la
  actividad — aquí lo caro no es leer mal un dato, es creer que esta lista es lo
  que la app propone;
- cada regla lleva **su etiqueta ámbar**, la misma de los porcentajes;
- y **no se pinta ningún número en verde ni en rojo**: un stop no es malo ni un
  objetivo bueno, son los dos lados de la misma operación. (`SetupDetalle` sí
  los colorea, y es la decisión contraria a propósito: allí son los niveles de
  una señal que la app SÍ propone.)

## ⚠️ De dónde salen, y por qué NO se recalculan en el navegador

Salen de `historial/senales.jsonl`, que esta pantalla **ya baja** para los
porcentajes. Cero datos nuevos, cero créditos, cero archivos que publicar.

**Pero el motivo de fondo no es el ahorro: recalcularlas daría OTRO número.**
Dos de las cuatro no se pueden calcular en el navegador —«comprar la caída»
necesita los 300 extremos, que `barrido.json` descarta, y la ruptura vive en un
guion—, así que media lista saldría vacía sin que nada fallara. Y las dos que sí
saldrían del precio de AHORA, no del que tenía el par cuando el vigía la anotó:
la pantalla y el historial discreparían, y el historial es lo único
irrecuperable del proyecto. **Se lee lo ANOTADO.**

## Las decisiones que no hay que ablandar

⚠️ **NO SE DICE «HOY» EN NINGUNA PARTE.** Se enseña la FECHA de cada grupo. El
vigía corre de lunes a viernes y el reloj de GitHub se le ha comido días enteros
(el viernes 5 de septiembre), así que lo último anotado puede ser de hace tres
días. Hay comprobación de que la palabra no aparece en ningún texto.

⚠️ **Se agrupa por `cierre` (la fecha de la VELA), no por `vistoEl`.** El vigía
puede correr a las 20:30 UTC juzgando la vela del día anterior. `cierre` es lo
que la señal describe; `vistoEl` es cuándo se escribió. Se cae a `vistoEl` solo
si falta — una fila con el día aproximado se lee; una que no sale, no.

⚠️ **UNA REGLA SIN SEÑALES SIGUE SALIENDO, con su frase.** Esconderla dejaría
en pantalla solo lo que parece estar pasando algo, que es cómo se fabrica un
espejismo — misma decisión que los grupos con n = 0 de `Diagnostico`. Y para
Néstor, que pidió «no silencio», una regla que dice «todavía nada» informa; una
que desaparece, no. Lo que sí desaparece es la tarjeta entera si NINGUNA ha
señalado nunca: sería un marco vacío repetido cuatro veces.

⚠️ **La lista `REGLAS_SOMBRA` va ESCRITA A MANO**, como GEMELOS/PRIMOS.
Calcularla («todos los `tipo` que aparezcan») escondería justo lo que hay que
ver: una regla que el vigía dejara de anotar desaparecería sin que nadie lo
notara. Y **`'tendencia'` NO está**: una señal de sombra con ese tipo es una
VENTA PAUSADA —una señal de la propia app que se anota pero no se propone— y
puesta entre los experimentos se leería como una regla nueva.

⚠️ **El carry devuelve `null`, nunca «neutro», cuando no se sabe.** Una señal
sin tasa publicada cayendo en un montón convertiría un hueco de datos en un
hecho sobre el mercado. Misma decisión que `pearson` y que el cubo `sinDato` del
banco.

⚠️ **`carrySenal.js` NO reimplementa el convenio: llama a `difDePar`.** El signo
y la banda neutra (`UMBRAL_NEUTRO`) viven en `tasas.js` y nada más. El día que
uno de los dos se moviera, la pantalla y la medición dirían cosas opuestas sin
que fallara nada — es el fallo del umbral de fuerza en nueve sitios y el de
`ATR_REVERSION` en dos.

⚠️ **Los rótulos de los niveles se REUSAN de `setup.*`** y las etiquetas de
`historial.es*`. Inventar claves nuevas para lo mismo las dejaría separarse en
silencio el día que alguien tradujera una y no la otra.

## ⚠️⚠️ EL DEFECTO QUE SOLO SALIÓ MIRANDO LA CAPTURA

La primera versión marcaba con «Geometría vieja» **cualquier** regla de vara
simétrica a la que le faltara el campo `vara`. En la captura con el historial
REAL salió el aviso **sobre las REVERSIONES** — y es falso: la reversión se
anotó siempre bien, su R/B en el historial es 1:1.00.

El campo `vara` se empezó a escribir **para todas las reglas el mismo día**
(2026-10-13), así que **su ausencia no distingue nada por sí sola**. La única
regla que estuvo mal anotada fue `caida`.

Arreglado con un helper compartido en `historialCalc.js`:

```js
export function esVaraVieja(r) { return r?.tipo === 'caida' && r?.vara !== 'simetrica' }
```

📌 Y se **importa** en la tarjeta en vez de repetir la condición: si la lista
marcara distinto del porcentaje, la misma señal saldría de dos maneras en la
misma pestaña. Comprobado que la regresión MUERDE: ensanchar la condición a
`r?.vara !== 'simetrica'` tumba 4.

⚠️ La pista para detectarlo estaba en mi propia pantalla y no en el código: una
reversión con R/B 1:1 y un aviso de «geometría vieja» encima **se contradicen a
la vista**. Ni el build, ni el lint, ni las 42 pruebas lo veían.

## 📌 Y el agujero de Bollinger que yo mismo abrí el día anterior

`unir()` no tenía `filasBollinger`. **No fallaba nada** —caía en `filasOtras`,
que es justo el cajón escrito para que no desapareciera— pero salía **SIN
ETIQUETA**, o sea indistinguible de una señal de la app en la misma lista.
**Que el cajón funcionara es lo que lo volvió invisible.**

⚠️ **CUARTA vez que este descuido aparece** (`caida` el 2026-09-07, `retroceso`
en Intradía el 2026-09-16, y ahora) y la primera en que lo cometí el día
anterior: al poner Bollinger en la sombra se le dio su cubo en `resumir()` y su
bloque de porcentajes, y nadie la añadió a la lista. **Un experimento nuevo no
termina cuando el vigía lo anota, ni cuando tiene su porcentaje: termina cuando
se puede VER con su nombre.**

## Dos guardianes del repositorio saltaron SOLOS

| guardián | qué dijo |
|---|---|
| `prueba-sombra` bloque 7 | al quitarle el `AvisoSombra` a Bollinger, falló — se escribió el 2026-10-07 para que «una regla de sombra que se añada mañana no pueda aparecer en positivo sin el aviso al lado» |
| `prueba-cableado` | «SE PIERDEN sin motivo escrito: `setupsBollinger`» — el del 2026-10-07 |

Es la tercera vez que una comprobación de este repositorio se pone roja al
añadir algo y está haciendo su trabajo, no estorbando.

## 📌 Cinco tropiezos MÍOS, todos en el banco de pruebas o en mi `grep`

Van ocho o nueve veces en el proyecto, y por eso se siguen escribiendo:

1. **`import { difDePar } from './tasas'`** sin `.js` — Vite lo resuelve, **Node
   no**. Es la trampa ya documentada de `marketCalc.js`.
2. **El primer daño de prueba REVENTABA el guion** en vez de hacerle pasar la
   comprobación, así que conté 0 MAL y parecía que la prueba no muerde. Rehecho
   como el error realista → 2 MAL. **Antes de concluir que algo no muerde,
   comprobar que el daño se hizo.**
3. **El banco pulsaba todo botón que acabara en «Ver»**, y el de BACKTEST
   también acaba así: le robaba el clic y la tarjeta se quedaba cerrada en
   español. Cuatro comprobaciones falsas sobre una app correcta.
4. **Adiviné la etiqueta árabe** (`انعكاس`) y la real es `معاكسة` → 3 de 4
   fallando. Se arregló **leyendo el diccionario** en vez de suponerlo.
5. **Un `regex` de carry pedía un espacio** (`/Swap (a favor|…)/`) y la etiqueta
   neutra es `Swap: apenas pesa`.

## Cómo se verificó

Lint (sin warnings nuevos: los dos de `HistorialTab` ya estaban), build, las
**42 pruebas** sin internet y los **65 gemelos** idénticos. Todo lo tocado es
PRIMO o nuevo y solo de Swing, así que no hay cambio emparejado.

Y en **Chromium a 390 px**, banco **a través del hook** (interceptando la
descarga, no inventando las props — la regla del 2026-10-07), con el historial
REAL de producción, en cuatro cargas: español, árabe, sin tasas y sin Bollinger.
Aviso ámbar primero, las fechas por regla (13 oct · 13 oct · 7 oct), niveles y
R/B, la etiqueta de carry por fila, el aviso de geometría vieja **solo** en
«comprar la caída», árabe reflejado con los códigos de par y los números en
`ltr`. Cero errores de consola salvo el 404 que el banco provoca a propósito,
cero hojas de datos en `rtl`, cero desplazamiento lateral.

---

# El reporte decía una cosa y la app otra (2026-10-19). El fallo era MÍO

Néstor: **«dices que en swing aparecen para vender pero miro en la app y todas
dicen comprar, eso es grave, que tú digas una cosa y la app diga otra. eso no
puede pasar, son muchos errores que ya se deben parar»**.

Tenía razón, y el error no era de la app: era mío y de este guion.

## La causa, en una línea

```
useMarketData.js:141   derivarVista(data, { thr, topN, t, incluirReversion: true })
reporte-diario.mjs     derivarVista(data, { topN: 3 })          ← sin la opción
```

`incluirReversion` se encendió en la app el **2026-09-05**, a petición suya. El
reporte **nunca** se enteró. Así que con los mismos datos del mismo día:

| | lo que decía |
|---|---|
| la app | **EUR/CAD COMPRA · EUR/NZD COMPRA · EUR/CHF COMPRA** |
| el reporte | «_Sin setups limpios hoy._» |

Y yo leí el reporte, vi esos pares como los más separados por fuerza, y le dije
que destacaban **para vender** — que es cierto de la regla de la app (vende lo
débil) y falso de lo que él tenía delante (la reversión **compra** lo débil).
**Las dos frases eran ciertas de reglas distintas y nadie lo decía.**

📌 Es la misma familia del 2026-10-07 y del 2026-10-12: repetir una afirmación
correcta **de una fuente** al lado de los números **de otra**. Van tres veces en
doce días, y es la que más daño hace porque ninguna de las dos mitades es falsa
por separado.

## ⚠️⚠️ EL SEGUNDO HUECO, QUE ERA PEOR: un par pasaba el umbral y DESAPARECÍA

Al mirarlo apareció algo que no venía en la queja. El reporte decía
«divergencia 1,32 contra un umbral de 0,50» y debajo **cuatro listas vacías**.
Néstor lo leyó dos días seguidos (16 y 19 de octubre) y yo mismo lo leí como
«el mercado está plano».

**La verdad era otra:** cinco pares pasaron el umbral, **los cinco del lado de
las VENTAS**, y las ventas están pausadas desde el 2026-08-12
(`VENTAS_PAUSADAS = true` en `reglas.js`, medido: compras 58 %/−0,00 contra
ventas 40 %/−0,30, y las ventas se llevaron el 87 % de todas las pérdidas).

**Nadie lo decía en ninguna parte.** Un par podía pasar la única puerta que
ninguna señal se salta y no aparecer en una sola lista, sin que nada fallara.

## El arreglo, en tres piezas

**1. `bloqueados` en `derivarVista`** (`marketCalc.js`, PRIMO). Sale del
**MISMO `cls`** que decide el sesgo, así que no puede discrepar de lo que la
pantalla enseña:

```js
const ladosApagados = incluirVentas ? [] : ['VENTA']
const bloqueadosRaw = ladosApagados.length
  ? cands.filter((p) => Math.abs(p.dif) > thr && ladosApagados.includes(cls(p)))
  : []
```

⚠️ Devuelve **`null`, nunca `{ n: 0 }`**, cuando no hay ninguno: un cero se
leería como un hecho sobre el mercado donde no hay nada que decir. Misma
asimetría que `pearson`, `difMax` y `edadEnMinutos`.

**2. El reporte pasa `incluirReversion: true`** e imprime el bloque de la
reversión **aparte y con su aviso**. ⚠️ **NO se mezcla con los setups de
arriba**: son reglas OPUESTAS, y listarlas juntas sería el peor error posible
aquí — la misma decisión que `unir()` toma en el Historial.

**3. `lineaBloqueados`**, DESPUÉS de la línea del umbral y no antes: aquélla
dice si hubo divergencia —el hecho de mercado— y ésta dice qué hizo la app con
ella. Al revés se lee como si la pausa fuera el motivo de que no hubiera
divergencia.

## El guardián: `prueba-umbral.mjs` bloques 5 y 6 (GEMELO)

**Bloque 5 — las dos llamadas a `derivarVista` tienen que pasar las mismas
opciones.** Lee los dos archivos **como texto**, saca el conjunto de opciones
de cada uno (ignorando `t`, `topN` y `thr`, que son de presentación) y falla si
la app enciende algo que el reporte no. Más: si la app enciende cualquier regla
`incluir*`, el reporte **tiene que imprimir un bloque con la palabra
EXPERIMENTO**. Con guarda para fallar si no encuentra una de las dos llamadas.

**Bloque 6 — el invariante de verdad: ningún par que pase el umbral desaparece
en silencio.** Para cada par con `|dif| > umbral`, o sale en alguna lista, o
`bloqueados.pares` lo nombra. **La comprobación nombra el par que se estaba
perdiendo.**

⚠️ **Es GEMELO, así que los dos bloques están escritos como INVARIANTES y no
como afirmaciones sobre Swing.** Lo que tiene que ser igual en las dos apps es
la disciplina —el reporte dice lo que la app dice, y nada se pierde en
silencio—, no los valores. El fixture lleva la **unión** de los campos que
piden las dos (`adx`, `e9`, `e21`, `pivots` para Intradía incluidos).

**Comprobado que MUERDEN**, con el daño verificado en el archivo antes de darlo
por bueno: quitarle `incluirReversion` al reporte tumba 2 · devolver
`{ n: 0 }` en vez de `null` tumba 1 · quitar `bloqueados` del `return` tumba 1
y nombra el par.

## 📌 Y tres tropiezos míos, los tres en el banco y no en el código

Van nueve o diez veces en el proyecto:

1. **Llamé a `derivarVista(data, t, opts)` con TRES argumentos.** La firma son
   dos —`t` va dentro de las opciones—, así que `t` se convirtió en el objeto
   de opciones y `incluirVentas` nunca llegó. Lo vi porque la salida se
   contradecía, y rehíce el guion antes de tocar nada del código.
2. **El fixture clasificaba `VIGILAR` y no `VENTA`:** con
   `TENDENCIA_MIN = 'media'`, `cumpleTendencia` exige `p.c < p.e20` para
   vender, y mis pares no traían ni `c` ni `e20`. Después faltaron
   `lo20`/`hi20`/`atrAbs` para `mkSetup`.
3. **Falsa alarma en el `main` de Intradía:** `prueba-mt5` y `prueba-push`
   salían rojas, y la causa era que mi clon no tenía `node_modules`
   (`Cannot find package 'react'`) — no podían ni arrancar.

**Antes de creerse que la app está rota, comprobar que el banco mide lo que
dice medir.**

## Comprobado contra la producción real, no razonado

El reporte corregido, con el `barrido.json` del día:

```
_Divergencia: el par más separado iba a 1.28 y el umbral era 0.50._

_5 pares pasaron el umbral de fuerza, pero sus señales son de venta y las
ventas están pausadas desde el 2026-08-12 (EUR/CAD, EUR/NZD, EUR/CHF,
EUR/USD, AUD/USD). Por eso no hay señales: no es que el mercado esté plano._

*Regla en pruebas — reversión (esto es lo que ves en la app):*
• *EUR/CAD COMPRA* — entrada 1.5808 actual, SL 1.5690, TP 1.5927 (R/B 1:1.0)
• *EUR/NZD COMPRA* — entrada 1.9791 actual, SL 1.9607, TP 1.9976 (R/B 1:1.0)
• *EUR/CHF COMPRA* — entrada 0.9264 actual, SL 0.9186, TP 0.9342 (R/B 1:1.0)
```

Y el historial de producción lo confirma por otro lado: la **única** señal de
`tendencia` anotada hoy es **`EUR/CAD|VENTA|tendencia` con `sombra: true`** —
o sea una venta pausada— mientras `reversion`, `caida` y `bollinger` anotan
COMPRAS en ese mismo par. **Es exactamente lo que Néstor vio en pantalla.**

## ⚠️ Lo que esto NO arregla, dicho antes que lo que arregla

**Ninguna señal cambia.** Swing sigue en −0,043 por unidad de riesgo con la
vara neutra. Lo que cambia es que el reporte y la app **ya no pueden describir
apps distintas**, y que un par que pasa el umbral ya no puede desaparecer de
todas las listas sin que nadie lo diga.

## 📌 Y la otra mitad de su queja: «no veo nada en las apps»

Tenía razón y la causa era bochornosa: **el PR #122 —la tarjeta que enseña las
señales del día de las cuatro reglas en pruebas— se había quedado SIN
FUSIONAR.** Verificado en navegador, con todas las pruebas en verde, y en una
rama. Es la lección del 2026-09-16 otra vez, palabra por palabra: **un trabajo
verificado vale exactamente cero hasta que está en `main`. Néstor no ve ramas:
ve la app publicada.**

Fusionado (`c1197f3`), con su despliegue a Pages en verde. Y con el historial
de hoy ya trae contenido real: **6 señales anotadas el 2026-10-19**, las cuatro
reglas representadas.

⚠️ Lo que sigue sin llegar a ninguna pantalla es **`setupsBollinger`**, o sea
la señal de Bollinger calculada EN VIVO sobre el barrido del navegador. Su
motivo en `NO_SE_PASAN` sigue marcado como TEMPORAL, pero la premisa cambió:
la tarjeta fusionada ya enseña las de Bollinger **leyéndolas del historial, con
su fecha**, que es la forma honesta. La diferencia práctica es de horas — hasta
que el vigía anota, no se ve la de hoy. No se toca sin decidirlo.

---

# «Por eso no hay señales» salió ENCIMA de señales reales (2026-10-20)

Néstor: **«arregla esa línea en las dos apps. TOCA LO DE BOLLINGER… y arregla
lo que falte arreglar y fusiona si hay algo que fusionar. que no quede nada
pendiente»**.

⚠️ **El fallo era mío y de ayer.** La línea que avisa de que ningún par llegó
al umbral se escribió el 2026-10-19 para arreglar un hueco real (un par pasaba
el umbral y desaparecía de todas las listas). Al día siguiente salió publicada
**dos veces** diciendo una falsedad:

| app | lo que salió |
|---|---|
| Intradía, apertura de Asia | la frase **con una señal de modo rango impresa justo encima** |
| Swing, reporte diario | la frase **con DOS setups impresos justo encima** |

## La causa, y por qué no era un descuido de redacción

`lineaUmbral` y `lineaBloqueados` recibían **solo `difMax` y `umbral`**, y con
eso afirmaban algo sobre **la SALIDA del reporte** — si había señales o no. Una
función no puede afirmar lo que no puede observar.

⚠️⚠️ **Y en Intradía era FALSO POR CONSTRUCCIÓN en el caso más común**, no por
mala suerte: **`clasificarRango` NO recibe el umbral.** Comprobado en el código,
no supuesto. El modo rango se salta esa puerta a propósito, así que puede dar
señales con la divergencia por debajo del umbral — o sea que allí «ningún par
llegó al umbral» y «hay señales» **conviven como estado normal**, y la frase
vieja estaba condenada a salir mal.

## El arreglo: el HECHO siempre, la CONSECUENCIA solo si toca

```
difMax ≤ umbral y SIN señales → «Ningún par llegó… Por eso la app no propone ninguna señal hoy.»
difMax ≤ umbral y CON señales → «Ningún par llegó… » y nada más (Swing)
                               → «…así que no hay señales de tendencia — las de arriba son de modo rango.» (Intradía)
```

⚠️ **Los dos números no se esconden nunca**, ni cuando hay señales: son el dato
de mercado (hasta dónde llegó la divergencia y cuánto hacía falta) y no dependen
de lo que la app haya decidido. Lo único que se cae es la conclusión. Hay
comprobación de que los dos siguen saliendo en los dos casos.

⚠️ **La frase de Intradía es la de Néstor, palabra por palabra.** La pidió así.

## ⚠️ Las dos líneas SALEN del guion, y no es organización

`scripts/lib/lineas-reporte.mjs` (PRIMO en las dos apps). Vivían dentro de
`reporte-diario.mjs`, y ahí **no se podían probar**: ese guion pide velas en
cuanto se importa (`await obtenerVelas(...)` en el cuerpo), así que una prueba
tendría que gastar créditos y tener llave para comprobar una frase.

📌 **Eso es lo que permitió el fallo.** No había forma de escribir «con señales,
no digas que no hay señales» sin sacarlas de ahí. **Una línea de texto que
afirma algo es código, y el código que no se puede probar es el que se
equivoca.**

⚠️ Y es PRIMO, no GEMELO, con el motivo escrito: en Swing hay un lado pausado
(`lineaBloqueados`) y el umbral es fijo; en Intradía el umbral se mueve con la
hora y el modo rango se lo salta.

## El guardián: `prueba-umbral.mjs` bloque 7 (GEMELO)

**Escrito como INVARIANTES, no como afirmaciones sobre Swing** — es el mismo
archivo en las dos apps (56 comprobaciones aquí, 43 allá). Exige: que el módulo
exista y sea función · que el reporte **no tenga su propia copia** · que lo
importe · que calcule `haySenales` y lo pase en **las dos** llamadas · que con
`false` afirme la ausencia y con `true` **no** la afirme · que los dos números
sobrevivan en los dos casos · que con divergencia alta nunca afirme ausencia ·
que un número no finito devuelva `''`. Y lo de `lineaBloqueados` va dentro de
`if (estaAppApagaUnLado)`, para que el archivo valga en las dos.

**Comprobado que MUERDE**, con el daño verificado en el archivo antes de darlo
por bueno: quitarle el `haySenales` a una llamada tumba 1 · devolver la frase
vieja tumba 2.

## Bollinger ya se ve en el tablero

Lo pidió con mayúsculas. Su motivo en `NO_SE_PASAN` estaba marcado TEMPORAL
desde el 2026-10-13, y hoy sale de la lista: `useMarketData` devuelve
`setupsBollinger` y el tablero tiene su sección.

⚠️ **VA EN SU PROPIA LISTA, y aquí el motivo es MÁS fuerte que con la
reversión:** Bollinger **no mira la fuerza**, así que puede proponer el MISMO
par que la app **con el lado contrario el mismo día**. Pasó el 2026-10-20 — sacó
GBP/USD VENTA y GBP/JPY VENTA mientras la app proponía las dos en COMPRA.
Mezclarlas sería ilegible, y el texto `bandas.ojoContrario` lo explica en
pantalla para que un par repetido al revés no se lea como un fallo.

⚠️ **NINGÚN número del backtest escrito a mano** en los 13 idiomas. El texto
dice que midió «un poco a favor contando solo el spread, y EN CONTRA contando el
swap» — lo cualitativo, que no envejece. Es la lección de
`medicion.queSignifica`, que dijo «55 %» durante meses. Cuántas operaciones
reales lleva lo dice `AvisoSombra`, que **lo LEE**.

## ⚠️ El defecto que solo salió MIRANDO LA CAPTURA

**Las tarjetas de Bollinger salían SIN etiqueta de regla**, o sea
indistinguibles de las de la app, en la misma pantalla donde la app proponía los
mismos pares al revés. `SetupCard` decidía con `{s.tipo === 'reversion' && …}`:
**una condición escrita por enumeración**, la familia que este archivo lleva
meses coleccionando (`esSombra`, `ventasPausadas`, `esDeLaApp`, `filasOtras`, la
regla de Firestore, la geometría de «comprar la caída»). **Séptima vez.**

Ahora decide por lo que la tarjeta **ES** (`esDeLaApp = !s.tipo || s.tipo ===
'tendencia'`) y una regla sin traducir enseña su nombre en crudo en vez de una
pastilla vacía — nace visible, no invisible.

📌 Ni el build, ni el lint, ni las 44 pruebas lo veían.

## Y «lleva 1 operaciones reales», en 7 idiomas

`sombra.aviso` y `sombra.margen` ponían el número **delante del sustantivo
flexionado**. Con Bollinger a 1 operación real salía «lleva 1 operaciones
reales» y «Con 1 operaciones». Arreglado **de raíz y no con un caso especial**:
la frase se reordena para que el número no mande en la flexión («lleva 1 de las
150 operaciones reales…», «Con una muestra de 1, …»). En **es, en, de, fr, pt,
it, ru**; zh, ja, ko, hi, tr y ar ya estaban bien porque no flexionan así.

⚠️ Es un fallo **anterior** a Bollinger: llevaba ahí desde el 2026-10-07 y no se
veía porque las otras reglas nunca pasaron por 1.

## Un detalle que se cerró antes de que muerda

`claveSetup` ahora incluye el `tipo`. La pantalla de detalle buscaba el setup
por par y lado, y **Bollinger puede coincidir con la app en los dos** — con
geometría distinta (vara simétrica contra la de la app). Habría abierto la que
no era, sin que nada fallara.

## 📌 Tres tropiezos míos en el banco de navegador, ninguno en la app

Van diez u once veces, y por eso se siguen escribiendo:

1. **La ruta comodín de Playwright interceptaba `barrido.json`.** El 404 de
   `**/estado/*.json` se registró al final, y **Playwright da prioridad a la
   ÚLTIMA ruta registrada**: el comodín se comía la buena. Los comodines van
   PRIMERO.
2. **`innerText` aplica el `text-transform` del CSS**, que pone el título en
   mayúsculas, así que mi comparación exacta fallaba sobre una app correcta.
   `textContent` no lo aplica.
3. **Mi detección del orden de secciones cazaba la tabla de pares** en vez de la
   sección de setups.

## 📌 Y un commit que estuve a punto de perder

Al reiniciar la rama desde `main` se quedó fuera el commit de la memoria del
2026-10-19, y el `git push --force-with-lease` lo habría borrado del PR #124 —
que está abierto **sobre esta misma rama**. Se recuperó del sha viejo
(`git checkout <sha> -- CLAUDE.md`, idéntico byte a byte).

⚠️ **La lección: antes de reiniciar una rama desde `main`, mirar si tiene un PR
abierto con algo que no esté en `main`.** Está escrito en las convenciones que
hay que comprobar que la rama remota solo tenga historial ya fusionado; aquí no
lo tenía, y lo que casi se pierde era la memoria del proyecto — que es lo que
evita repetir los fallos de arriba.

## Cómo se verificó

Lint (8 avisos en Swing y 8 en Intradía, **todos preexistentes**), build, y
**todas** las pruebas sin internet en los dos repos — 41 de 43 en Swing y 30 de
32 en Intradía, con los dos rojos esperados: `prueba-aviso-real` (pide el
secreto VAPID y manda un aviso de verdad) y `prueba-gemelos` comparando contra
`main` de la hermana, que todavía no tenía su mitad. **Comparando rama contra
rama, los 65 gemelos idénticos en los dos sentidos.**

Y en **Chromium a 390 px**, banco **a través del hook** (interceptando la
descarga, no inventando las props — la regla del 2026-10-07), con el
`barrido.json` REAL de producción, en español y en árabe: la sección de
Bollinger con su explicación, su aviso de sombra y sus tarjetas **con
etiqueta**, debajo de la de reversión; 28 hojas de datos y **0 en `rtl`**; cero
desplazamiento lateral; cero errores de consola de la app.

Y el reporte de las dos apps corrido **con los datos reales del día que falló**:
Swing con 2 setups y 5 bloqueados saca «Además de las de arriba, otros 5 pares
pasaron el umbral…», e Intradía con 0,34 contra 0,44 y una señal de rango saca
la frase de Néstor.

---

# Bollinger por divisa, y el corte dólar/cruces que salió de paso (2026-10-21)

Néstor preguntó dos cosas y la segunda tenía una premisa que había que
corregir: **«¿hiciste lo de Bollinger solo o con el RSI?»** y **«estudiar la
volatilidad de las opciones a ver si sirve para saber cuál es el horizonte de
las apps»**. Después pidió el desglose por divisa y la sonda.

⚠️ **Nada de esto cambió una señal.** Cero archivos de `src/` tocados.

## 1. La respuesta a la primera: las DOS, y el RSI era la que decidía

Estaba escrito en `preregistro-bollinger.mjs` línea 58 **antes** de medir
(`VARIANTE_JUZGADA = 'con RSI estirado'`), con el motivo dentro: la literatura
empareja las dos familias, y de las cuatro reversiones medidas el 2026-09-03
la única que aguanta el swap es justo la que lleva el RSI. O sea que **juntar
los dos indicadores no era una idea nueva: era la que se puso a prueba de
frente.** Falló 4 de 6 criterios y solapa el 76 % con M2.

## 2. El desglose por divisa, que es lo que faltaba

El reparto que ya existía solo decía **cuál es el par que más aporta** (para
que el total no saliera de uno solo). El resultado de CADA par **no se
imprimía nunca** — y «rentable en forma robusta en todas las divisas» es
exactamente esa pregunta. Sale del mismo backtest: 14 créditos, cero datos
nuevos, y **no cambia el veredicto: lo desglosa**.

Corrida real del 2026-10-21, 1.341 días, vara neutra 1:1, spread por par:

| | sola | +RSI (la juzgada) | +fuerza | M2 | la app |
|---|---:|---:|---:|---:|---:|
| **gana en** | **7/14** | **9/14** | **7/14** | **11/14** | **7/14** |

**Bollinger+RSI gana en 9 de 14: NO es robusta. Y M2 gana en 11 de 14, o sea
que es MÁS robusta que ella.** Es la cuarta vez que un camino nuevo rodea a la
reversión y no la supera.

⚠️ **El margen va pegado a cada fila y no es decoración:** ~39 operaciones por
par dan **±16 puntos de acierto**, así que un par con +0,20 y otro con −0,20
pueden ser el mismo par. Lo único que la tabla dice con fuerza es el RECUENTO.

⚠️ **Y hay una comprobación que falla si alguien borra el aviso de que el
desglose NO decide**, para que quitarlo sea a propósito y no de pasada. La
tentación es obvia: al ver que gana en nueve pares, lo que se quiere hacer es
operar solo esos nueve. Eso es elegir después de ver la tabla.

## ⚠️⚠️ 3. LO QUE SALIÓ DE PASO, Y ES LO MÁS GRANDE DEL DÍA

Partiendo las 14 filas en **pares con dólar** y **cruces**:

| | sola | +RSI | +fuerza | M2 | **la app** |
|---|---:|---:|---:|---:|---:|
| **con dólar (7 pares, 313 ops)** | −0,040 | −0,036 | −0,039 | +0,020 | **+0,066** |
| gana en | 2/7 | 3/7 | 2/7 | 4/7 | **5/7** |
| **cruces (7 pares, 238 ops)** | +0,087 | **+0,100** | +0,083 | +0,077 | **−0,140** |
| gana en | 5/7 | **6/7** | 5/7 | 6/7 | **1/7** |
| diferencia | −0,127 | −0,136 | −0,121 | −0,057 | **+0,206** |

> **La app gana en los pares con dólar (+0,066, 5 de 7) y pierde fuerte en los
> cruces (−0,140, 1 de 7). Bollinger y la reversión hacen LO CONTRARIO.**

El −0,043 total de la app es la media de esas dos cosas opuestas, igual que el
31 % de Intradía era la media de tendencia (20 %) y rango (54 %).

### ✅ Y el spread NO lo explica, que es lo que lo vuelve interesante

Era la explicación obvia: los cruces cuestan 3-4 pips y EUR/USD menos de 1. Se
descarta **con la propia tabla y sin medir nada más**: todas las reglas pagan
el MISMO spread en los MISMOS pares, y M2 y Bollinger **ganan** en los cruces
mientras la app pierde. Si fuera el peaje, las tres perderían allí.

### ⚠️⚠️ PERO NO SE ENCIENDE NADA, Y HAY QUE SER ESTRICTO AQUÍ

**Esto se miró DESPUÉS de ver la tabla.** Es el troceo a posteriori que este
proyecto rechazó con el control de la confluencia (2026-09-04) y con el de
«comprar la caída». Que el número sea grande no cambia de qué clase de número
es.

Dos cosas lo hacen algo menos arbitrario, y ninguna lo exime:

- **el corte ya existía en el proyecto**: `diagnostico.js` parte el Diario de
  Néstor en «cruce o par con dólar» desde el 2026-09-14, así que no es una
  partición inventada para que cuadre;
- los márgenes de GRUPO son ±6 puntos de acierto (313 y 238 operaciones), y la
  diferencia de la app es 0,206 — por encima de eso.

⚠️ **Lo que haría falta para perseguirlo** es un preregistro propio escrito
ANTES, con el listón de siempre: gana en las dos mitades · aguanta 0,5 de swap
· suficientes señales/mes. Y ojo con la trampa ya documentada: **la app se
queda con los 5 mejores por lado**, así que quitar los cruces no quita señales
— las cambia por otras. Medir «la app sin cruces» no es «la app menos lo malo».

📌 Y la pregunta honesta que abre, sin contestar: si la app solo operara pares
con dólar, serían 7 pares en vez de 14 y **la correlación entre ellos es
altísima** (el 2026-09-30 quedó medido que cinco señales con dólar eran una
sola apuesta dicha cinco veces). Más rentable por operación y menos
diversificado no es automáticamente mejor.

## 4. La volatilidad implícita: la premisa estaba mal

⚠️ **El horizonte de las apps YA está medido** y no era una pregunta abierta:
Swing **5 días** de mediana con la vara neutra y **12-13** con la geometría
real; Intradía **9 h** de mediana, 17,9 de media, con el 52 % cruzando una
noche. Así que la volatilidad implícita no viene a contestar cuánto duran las
operaciones, sino otra cosa que sí está abierta: **si el objetivo que pone la
app (2 × ATR) cabe dentro de ese horizonte.**

```
app/scripts/lib/volatilidad.mjs     las cuentas y el veredicto (puro)
app/scripts/sonda-volatilidad.mjs   pide, cuenta y enseña. No interpreta
app/scripts/prueba-volatilidad.mjs  44 comprobaciones, sin internet
.github/workflows/sonda-volatilidad.yml   solo a mano, permiso de LECTURA
```

### ⚠️⚠️ LA TRAMPA, escrita ANTES de ver un dato

La volatilidad implícita se cotiza SIEMPRE en **porcentaje ANUAL**, y pasarla a
5 días pide dividir entre la **RAÍZ** de los periodos, no entre los periodos:

```
correcto:    10 % · √(5/252) = 1,41 %   → 163 pips en EUR/USD
equivocado:  10 % · (5/252)  = 0,20 %   →  23 pips
```

**Plausible, SIETE veces menor, y con la conclusión al revés:** con el número
malo el objetivo de la app parecería inalcanzable siempre y en cualquier par.
Es la familia del ATR de cierre a cierre y de los dos informes de `TFF_All`. Por
eso la cuenta vive en un lib con pruebas y no dentro de la sonda — **romper la
raíz tumba 8 comprobaciones.**

### Lo demás que no hay que ablandar

⚠️ **Un índice de volatilidad es de UN par**: EVZ el euro, JYVIX el yen, BPVIX
la libra. **En el mejor caso cubre 3 de los 14**, y lo que no cubra NO se
rellena con el número de otro par — el veredicto lo dice él solo. La
volatilidad implícita de verdad, por par y por plazo, la cotizan los bancos en
el mercado OTC y **no se publica gratis**.

⚠️ **No es un máximo: es UNA desviación típica.** El precio se sale de ese
margen una de cada tres veces. Y **no dice la dirección**, igual que la
actividad del puente de MT5.

⚠️ **Sin fuentes leídas NO hay veredicto.** «Respondieron y ninguna trae el
dato» es un hallazgo; «no se pudo mirar» no es nada. Misma asimetría que
`veredictoBusqueda`, y comprobada: desde esta sesión los seis candidatos dan
`fetch failed` (y 000 con `curl`), y el veredicto sale `NO SE PUDO MIRAR`.

⚠️ **Y sería INFORMACIÓN, no un filtro.** «No operar cuando la volatilidad esté
alta» va al banco de pruebas con su listón escrito antes: van ocho familias
medidas y ocho fallando.

📌 **Nota para quien venga después:** en estas sesiones hay un conector de Alpha
Vantage con llave. **NO sirve para producción** — un workflow no lo tiene. Por
eso la sonda solo prueba fuentes SIN llave; si ninguna sirve, lo que toca es
decidir si se añade un secreto, con el dato delante.

## 📌 Un workflow NUEVO no se puede lanzar desde una rama

`sonda-volatilidad.yml` dio **404 al dispatcharlo** desde la rama de trabajo,
dos veces. No es un fallo del archivo: GitHub solo deja lanzar a mano los
workflows que ya existen en la rama por defecto. **Un workflow nuevo hay que
fusionarlo antes de poder pulsarlo**, al revés que uno que ya está en `main`
(el de Bollinger se lanzó desde la rama sin problema y corrió con el código
nuevo). Conviene saberlo para no diagnosticar el archivo.

## 📌 Y una falsa alarma que casi me hace destruir trabajo

`prueba-gemelos` salió en rojo con **269 líneas distintas** en
`prueba-umbral.mjs`. No era una divergencia: **el clon local de Intradía estaba
en un commit propio que no estaba en `main`**, de antes del squash del PR #94.

Lo que se hizo, en este orden: **guardar el commit como parche** antes de
tocar nada, comprobar con `git ls-remote` (que es el que dice la verdad en ese
repo, porque su fetch solo trae `main`) si estaba pusheado, y descubrir que su
contenido **ya estaba en `main` como PR #92** — los cuatro archivos presentes y
el `CLAUDE.md` idéntico byte a byte. Entonces, y solo entonces, el reset. Con
el clon al día, los **65 gemelos idénticos**.

⚠️ La lección es la de ayer con otra cara: **antes de creer que algo está roto,
comprobar que la herramienta con la que miras está diciendo la verdad** — y
antes de reiniciar una rama, mirar qué lleva encima de `main`.

---

# Dos comprobaciones que NO podían morder (2026-10-22)

Las dos salieron el mismo día, ninguna buscándolas, y las dos son de la misma
familia: **código escrito para avisar de un problema que, al fallar, era
indistinguible de que todo iba bien.**

## 1. La puntualidad no podía ponerse verde NUNCA

Néstor mandó la captura de `puntualidad.yml` en rojo y preguntó qué era. Lo
primero fue comprobar el reloj de fuera con las horas reales del día, no de
memoria: tasas **06:20:50**, COT **07:20:50**, oro **07:38:50**, clavados. **El
reloj funciona.**

⚠️⚠️ **Y aun así el número no podía mejorar, por construcción.** El reloj de
Cloudflare **no apaga el de GitHub**: los dos disparan, así que cada día hay
dos corridas del mismo programa.

```
`tasas`, 22 de octubre de 2026
  06:20:50  ← el reloj de fuera, clavado
  11:56:55  ← GitHub, 5 h 36 min tarde
```

`juzgar` miraba la **mediana de TODAS las corridas**. Con una puntual y una
tarde cada día, la del medio es siempre la tarde — y con número par `resumir`
toma el de arriba a propósito. O sea que `tasas`, `COT` y `oro` (1 cron + 1
pulso) y el vigía de Swing (3 crones + 1 pulso) **estaban condenados a
«inservible» para siempre**, con el dato llegando a su hora todos los días.

📌 **Y lo que de verdad hacía daño era el rótulo**, no el rojo: el informe
decía *«Si YA estaba puesto: o su token caducó, o dejó de pulsar. Comprobar en
Cloudflare»*. Habría mandado a Néstor a buscar en Cloudflare un problema que
no existía. **Una etiqueta equivocada es un error de medición**, otra vez.

### El arreglo: una corrida por día, la más temprana

`mejorPorDia` deja un solo valor por día. La pregunta buena no es «¿qué tan
tarde llega la corrida mediana?» sino **«¿llegó el dato a su hora ESE DÍA?»** —
una vez publicado el barrido a las 06:20, que GitHub lo republique a las 11:56
no le quita nada a nadie.

⚠️ **Se agrupa por el día que le TOCABA, no por el día en que llegó.** Se resta
el retraso a la hora de creación, así que una corrida de las 19:20 que dispara
a la 01:20 cuenta en el día anterior. Agrupar por llegada la movería de día y
dejaría uno sin corrida y otro con dos.

### ⚠️⚠️ Y la mediana sola seguía sin cazar un reloj MUERTO

Con ventana de 30 días, si el reloj dejara de pulsar hoy los días buenos ya
dentro sostendrían la mediana **dos semanas**: la herramienta escrita para
avisar de ese fallo tardaría quince días en avisar. Y el fallo es plausible y
silencioso — **el token de GitHub del reloj CADUCA**.

Por eso `juzgar(res, racha)` mira además la **racha**: `RACHA_MALA = 3` días
seguidos sin llegar a su hora, contando desde el más reciente.

⚠️ **La racha SOLO CONDENA, NUNCA SALVA.** Puede tumbar a un programa que la
ventana da por bueno; no puede rescatar a uno que la ventana da por malo.
Equivocarse hacia «mira esto» cuesta abrir un log; al revés cuesta justo lo que
esto existe para cazar. Tiene comprobación propia.

⚠️ Y se cuentan **días CON CORRIDA**, no de calendario: un fin de semana sin
corridas no rompe la racha ni la alarga.

### El consejo del informe ahora se elige según lo que pasa

Si hay racha → «apunta a que el reloj dejó de pulsar, mira su token». Si no →
«lo que arrastra el número son los días anteriores a ponerlo, se apaga solo».
Decir siempre lo primero era lo que iba a mandar a Néstor a buscar en vano.

### Medido contra producción, no solo con pruebas

Antes: **6 inservibles de los pulsados, salida 1**. Ahora: **9 a tiempo · 3
tarde · 0 inservibles de los pulsados, salida 0**, y los 6 «tarde a propósito»
siguen marcados como tales.

⚠️ **`Swing · vigía` pasa raspando: 12 de 23 días.** Es verde porque la mediana
cae justo en el límite, no con holgura. Mejorará según la ventana avance.

📌 **Un detalle que NO se tocó y queda anotado:** con varias entradas de cron,
`Math.min` elige la entrada que da el número más NEGATIVO, no la más cercana —
el vigía de Swing, pulsado a las 15:20 con entradas 15:50/16:20/16:50, sale
como **−90 min** en vez de −30. El veredicto es correcto (llega antes de su
hora, que es puntual de sobra) pero el número que se imprime describe otra
cosa, y el comentario del guion dice «la entrada MÁS CERCANA por debajo», que
no es lo que hace. **Es un tercer arreglo y no se metió aquí sin decidirlo.**

## 2. El guardia del robots.txt de la sonda de volatilidad

La corrida real imprimió `robots.txt: 200 → [object Object]`.
`decidirConRobots` devuelve una ficha `{ veredicto, porque }` y la sonda la
comparaba contra la palabra `'prohibido'`, **que ni siquiera es uno de los tres
veredictos posibles** (el real es `'⛔ LO PROHÍBE'`). Doblemente rota: tipo
equivocado y valor inexistente.

**O sea que el guardia no podía saltar nunca.** No hubo daño —ninguna de las
dos fuentes lo prohibía— pero **una comprobación que no muerde es lo mismo que
no tener comprobación**.

⚠️ **El arreglo no es corregir la palabra: es EXPORTARLA.** `robots.mjs` ahora
exporta `PROHIBE`, `NO_PROHIBE` y `NO_SE_SABE`, los usa en sus propios
`return`, y los importan la sonda y `prueba-sentimiento.mjs` (que los tenía
escritos a mano). Es la disciplina de `UMBRAL_FUERZA` y `ATR_REVERSION`.

📌 **Comprobado que el fallo era SOLO de la sonda que escribí el día anterior:**
`sonda-contexto.mjs` y `sonda-sentimiento.mjs` leen `.veredicto` bien. La regla
de «un error recién cometido en un sitio es el que se va a cometer en el de al
lado» se aplicó mirando, no suponiendo.

El bloque 8 de `prueba-volatilidad.mjs` lee la sonda **como texto** y exige el
cableado: que importe la constante, que compare `permiso.veredicto`, que ya no
exista `=== 'prohibido'`, y que el log imprima el veredicto y no la ficha. Más
la otra mitad, que es la que lo cierra: **que el veredicto que la sonda busca
sea el que la librería de verdad devuelve** — comparar contra una constante no
sirve de nada si la constante no es la que sale.

## Comprobado que las tres muerden

Con el daño verificado en el archivo antes de darlo por bueno:

| daño | caen |
|---|---:|
| quedarse con la ÚLTIMA corrida del día en vez de la más temprana | 2 |
| agrupar por el día de llegada en vez del día que tocaba | 1 |
| que la racha no condene (el reloj muerto pasa desapercibido) | 2 |
| devolver el `=== 'prohibido'` a la sonda | 3 |

Lint (8 avisos, los mismos que `main`), build, **43 de 44 pruebas en verde**
—solo falla `prueba-aviso-real`, que pide el secreto VAPID y manda un aviso de
verdad— y los **65 gemelos idénticos**. Ninguno de los archivos tocados es
gemelo, así que no hay cambio emparejado.

📌 **Y un aviso de lint que añadí yo** (`(_, i) => 0` con la `i` sin usar) se
cazó **contando los avisos contra `main`**, no mirándolos de vista: 9 contra 8.
Un aviso nuevo escondido entre ocho de siempre no se ve leyendo la lista.

---

# El tercer fallo: `Math.min` no es «la entrada más cercana» (2026-10-22)

Quedaba anotado en el PR del mismo día como «un arreglo aparte y no se metió
aquí sin decidirlo». Néstor lo pidió: **«arregla en otro PR lo que debes
arreglar»**.

⚠️ **No cambia ni una señal.** Swing sigue en −0,043 por unidad de riesgo con
la vara neutra. Solo toca cómo se atribuye una corrida a su entrada de cron.

## El fallo

Un programa puede tener varias horas pedidas —el vigía de Swing tiene tres,
15:50, 16:20 y 16:50 UTC— y una corrida suelta no dice de cuál viene. La
atribución se hacía con `Math.min` de los tres retrasos, y **eso no es «la
entrada más cercana»: es la que da el número más NEGATIVO, o sea la más
LEJANA.**

Con el reloj de fuera pulsando a las 15:20:

| | |
|---|---:|
| vs 15:50 (la primera) | **−30** ← lo honesto |
| vs 16:20 | −60 |
| vs 16:50 | −90 ← lo que salía |

📌 **El veredicto era correcto** —llegar antes de la hora es puntual de sobra—
**y el número describía otra cosa.** Y el comentario del guion decía «la entrada
MÁS CERCANA por debajo», que no era lo que hacía. Es la familia de siempre: un
número bien calculado que no es el que dice ser. Van seis en tres semanas.

## La regla, en `retrasoMasProbable`

- si alguna entrada queda **en o antes** de la corrida, la disparó **la última
  de ésas** → el menor de los retrasos no negativos;
- si la corrida llegó antes que **todas**, es el reloj de fuera adelantándose,
  y se dice cuánto se adelantó **a la primera** → el mayor, el menos negativo.

⚠️ **Para una corrida genuinamente tarde las dos reglas dan EL MISMO número**
(con todos los retrasos positivos, `Math.min` ya era el menor), y eso es lo que
no se podía romper: si el arreglo hubiera tocado los días malos, **todos los
números medidos hasta hoy dejarían de ser comparables**. Tiene comprobación
propia y es la que más vale del bloque.

## ⚠️ Dónde SÍ cambia el veredicto, y hacia el lado honesto

El caso mezclado. A las 16:40 hay dos entradas ya pasadas y una por venir:

| | |
|---|---|
| antes | **−10** — la atribuía a las 16:50, una entrada que **todavía no había llegado** |
| ahora | **+20** — la disparó la de 16:20, veinte minutos tarde |

O sea que el método viejo podía leer una corrida TARDE como un adelanto. Y por
el mismo motivo **no podía dar 0 ni para una corrida clavada** en una entrada
del medio: a las 16:20 exactas daba −30.

## Lo medido contra producción, antes y después

| | antes | ahora |
|---|---:|---:|
| mediana del vigía de Swing | **−90 min** | **−30 min** |
| resumen de los 18 programas | 9 aTiempo · 3 tarde · 6 inservible | **idéntico** |
| salida del workflow | 0 (verde) | **0 (verde)** |

**Ningún veredicto se mueve**, que es lo que había que comprobar: el arreglo es
de rótulo, no de criterio.

## Comprobado que la prueba MUERDE

Con el daño verificado en el archivo antes de darlo por bueno (`grep` de la
línea con el `Math.min` puesto): **devolver `Math.min(...ds)` tumba 4**, y una
de las cuatro es la del cero exacto, que no estaba buscada y salió sola.

Lint (8 avisos, los mismos que `main`), build, **43 de 44 pruebas en verde**
—solo falla `prueba-aviso-real`, que pide el secreto VAPID— y los **65 gemelos
idénticos**. Ningún archivo tocado es gemelo.

---

# ⚠️⚠️ LA APP SOLO CON PARES CON DÓLAR PASA EL LISTÓN (2026-10-23)

**Es la primera vez en todo el proyecto que algo pasa un preregistro completo
con la vara neutra y los costes descontados.** Y es un cambio de la APP, no una
regla de sombra. Por eso lo primero de esta sección es lo que NO autoriza.

⚠️ **NO SE HA ENCENDIDO NADA.** Cero archivos de `src/` tocados. Swing sigue
midiendo −0,040 por unidad de riesgo y proponiendo sus 14 pares.

## Cómo salió, que es la mitad que importa

Néstor dio la regla de decisión el 2026-10-22 al responder «las dos cosas»:
poner la tabla en pantalla con su advertencia Y, en paralelo, escribir el
listón y medirlo. El listón (`scripts/lib/preregistro-cruces.mjs`) se escribió
**antes de medir**, con la fecha dentro, y el veredicto lo **calcula**
`juzgar()`.

⚠️ **El corte se miró DESPUÉS de ver el desglose por divisa del 2026-10-21.** Es
troceo a posteriori — el mismo que este proyecto rechazó con el control de la
confluencia y con el del barrido de liquidez. Por eso el listón añade un
criterio que **ningún otro preregistro del proyecto tiene**: el CONTROL —la
misma regla con el montón CONTRARIO— tiene que EMPEORAR. Sin eso no hay forma
de distinguir «el corte dice algo» de «partir 14 pares en dos da uno mejor por
azar».

## La tabla, 1.341 días, vara neutra 1:1, spread por par

| regla | montón | ops | por 1R | 1ª mit | 2ª mit | +swap |
|---|---|---:|---:|---:|---:|---:|
| **la app** | los 14 | 2.484 | −0,040 | −0,044 | −0,037 | −0,083 |
| | **con dólar** | 1.193 | **+0,073** | +0,063 | +0,083 | **+0,033** |
| | cruces (CONTROL) | 1.406 | **−0,142** | −0,158 | −0,123 | −0,188 |
| reversión M2 | los 14 | 1.554 | +0,005 | −0,046 | +0,055 | −0,036 |
| | cruces | 755 | **+0,111** | +0,041 | +0,179 | +0,068 |
| | con dólar (CONTROL) | 799 | −0,086 | −0,115 | −0,057 | −0,126 |
| Bollinger + RSI 35 | los 14 | 551 | +0,013 | +0,045 | −0,016 | −0,028 |
| | cruces | 238 | +0,074 | +0,082 | +0,067 | +0,035 |
| | con dólar (CONTROL) | 311 | −0,034 | +0,010 | −0,073 | −0,075 |

| veredicto calculado | |
|---|---|
| ✅ **la app solo con pares con dólar** | **los 6 criterios** |
| ❌ la reversión M2 solo con cruces | solo falla señales/mes (13,0 contra 15) |
| ❌ Bollinger + RSI solo con cruces | señales/mes (4,1) y un par aporta el 43 % |

**La app pasa de −0,040 a +0,073** —mejora de 0,113, más de cinco veces el
umbral—, gana en las DOS mitades, **aguanta el swap y sigue positiva** (+0,033),
deja 20,5 señales al mes y ningún par aporta más del 10 % de la mejora. Y el
CONTROL se derrumba a −0,142, que es justo lo que tenía que pasar.

## ⚠️⚠️ LO QUE SIGUE EN PIE Y NO SE ABLANDA

1. **Son los MISMOS 1.341 días con los que se encontró el corte.** El control y
   las dos mitades hacen muy improbable que sea ruido, pero no borran el origen
   a posteriori. Lo único limpio es el registro hacia adelante.
2. **7 pares con dólar están MUY correlacionados entre sí** — medido el
   2026-09-30: cinco señales con dólar eran *una sola apuesta dicha cinco
   veces*. Más rentable por operación y menos diversificado no es
   automáticamente mejor, y eso el listón no lo mide.
3. ⚠️ **Quitar pares NO quita señales: las cambia por otras.** Es la respuesta a
   la pregunta de Néstor y está dentro del listón. Con `topN` fijo el que estaba
   cuarto SUBE al hueco y entra en otra fecha, a otro precio. Por eso se midió
   «la app ENTERA con 7 pares» y no «el montón de los 7»: son cosas distintas, y
   el +0,066 del 21 de octubre **no** era el número que daría la app sin cruces
   (el real es +0,073).
4. **La M2 con cruces falla por un pelo** (13,0 señales/mes contra 15) y **el
   umbral no se toca**: para ese momento exacto se escribe el listón antes. Lo
   que sí hay que decir es que ese piso de 15 se derivó **para la app**, que da
   ~36 al mes; los demás listones de este proyecto piden 8-10 a una regla de
   sombra. Con el resultado ya visto no se puede distinguir «arreglar un
   criterio mal especificado» de «aflojarlo para que pase», así que se queda.

## ⚠️⚠️ Y EL HALLAZGO INCÓMODO: la justificación escrita del RSI 40 ENVEJECIÓ

Néstor pidió ver «qué mide cada uno» antes de decidir. Salió esto:

| | ops | señ/mes | acierto | por 1R | 1ª mit | 2ª mit | +swap |
|---|---:|---:|---:|---:|---:|---:|---:|
| **M2 con RSI 40 ← LA QUE CORRE** | 1.554 | 26,8 | 51 % | **+0,005** | **−0,046** | +0,055 | −0,036 |
| M2 con RSI 35 (contraste) | 856 | 14,8 | 53 % | **+0,036** | +0,039 | +0,032 | −0,007 |

El comentario de `marketCalc.js` justifica el 40 diciendo que «tiene casi el
doble de operaciones y **aguanta mejor la segunda mitad** (+0,08 contra +0,07)».
Lo del doble de operaciones **sigue siendo verdad** (1.554 contra 856). Lo de
las mitades **ya no**: con la rejilla limpia y el swap por noches de calendario,
**el 40 PIERDE en la primera mitad y el 35 gana en las dos**, y el 35 aguanta
mejor el swap.

⚠️ **El 40 NO se cambia, y el motivo es el de siempre:** esos días son los
mismos con los que se eligió, y moverlo al ver el número es exactamente lo que
el listón previene. Lo que queda escrito es que **la razón por la que está en 40
ya no se sostiene con los datos de hoy**, y que lo que el vigía lleva acumulando
en la sombra desde agosto es con 40. Si se quiere cambiar, es una decisión de
Néstor y **el contador vuelve a cero** — como pasó con la geometría de «comprar
la caída» el 2026-10-12.

## Dos duplicaciones del umbral, en las dos apps

| dónde | qué pasaba |
|---|---|
| `backtest.mjs` de Swing | el barrido marcaba «← el elegido» sobre un **35 escrito a mano** y la que corre usa 40 |
| `medir-bollinger.mjs` | su fila «M2» se calculaba con el **35 de Bollinger** porque el listón lo describía como «el mismo de la reversión» → el criterio `VENTAJA_SOBRE_M2` se midió contra una regla **que no corre** |
| `medir-fase1.mjs` de Intradía | comparaba contra **70 y 30 a mano** mientras `RSI_MAX` lo exporta la app |
| `backtest.mjs` de Intradía | el umbral de la R2 estaba en **tres sitios**: la R2, la R4 y la etiqueta |

`RSI_REVERSION` se exporta ahora desde `marketCalc.js` y quien lo nombra lo lee.
Ninguno de los arreglos cambia un número: 70/30 sigue siendo 70/30 y 35/65
sigue siendo 35/65, comprobado.

📌 **Las dos últimas las encontró la comprobación nueva al estrenarse en
Intradía**, que es exactamente su trabajo. Y confirma la regla de siempre: *un
error recién cometido en un sitio es el que se va a cometer en el de al lado.*

## Las comprobaciones, y los TRES fallos propios que salieron de ellas

`prueba-umbral.mjs` bloque 8 (**GEMELO**, escrito como invariantes y
condicionado a que la app tenga la regla) · `prueba-backtest.mjs` el universo ·
`prueba-bollinger.mjs` contra quién se compara la fila M2.

📌 **Tres fallos míos en mis propias comprobaciones, el mismo día:**

1. **Buscar un dígito en el nombre completo de la fila cazaba el del PREFIJO**
   («M2»), así que «lleva su umbral dentro» se cumplía por construcción en
   TODAS las filas: la comprobación **no podía fallar**.
2. **`/RSI/i` cazaba «inve*rsi*ón»** en «M4. CONTROL: la inversión de antes».
3. **`\d+` sin `\b` leía «10» dentro de «100 − u»** y marcaba como sospechosos
   cuatro guiones que estaban bien.

Y una cuarta, de prosa: el regex que exigía que el listón **no** dijera «el
mismo 35 de la reversión» **cazaba esa frase citada DENTRO de la corrección que
la desmiente**. Es «contar apariciones no es leer», tercera vez en este
repositorio. Se cambió por comprobar que la documentación **NOMBRE** la otra
constante, que es satisfacible y dice lo que quiere decir.

## 📌 Y el fallo de criterio que cazó el humo antes de gastar un crédito

El criterio 4 del listón pedía al principio «≥ 70 % de las señales de la app con
14 pares», razonando que con `topN` fijo los huecos se siguen llenando. **Ese
razonamiento era falso**: el humo dio el **49 %**, porque quien decide cuántas
señales hay no es `topN` sino **cuántos pares pasan el umbral de fuerza ese
día**, y con la mitad de pares eso es la mitad. O sea que el criterio **no podía
cumplirse por construcción** y habría tumbado el corte sin mirar el mercado.

⚠️ **La diferencia entre eso y aflojar un umbral**, que es la línea que no hay
que cruzar: aflojar es mover un número al ver que el RESULTADO no pasa; esto fue
cambiar un criterio que medía otra cosa de la que decía medir, **antes de tener
un solo resultado real**. Pasó a ser un piso absoluto en señales/mes, derivado
de la estructura.

## ⚠️ El contenedor se reinició y se perdió todo el trabajo sin commitear

Pasó a media tarea: `node_modules` vacío, la rama de vuelta a `main`, el
scratchpad borrado. Se rehizo entero desde el contexto. Y de paso explicó cinco
pruebas en rojo que no tenían nada que ver con el cambio (`prueba-mt5`,
`prueba-push`, `prueba-resolver` por falta de `node_modules`; `prueba-gemelos` y
`prueba-reloj-externo` por falta del clon hermano).

📌 **La lección, que es de las que cuestan:** en estas sesiones el contenedor es
efímero y lo que no está commiteado no existe. **Commitear en cuanto una pieza
está coherente, no al final.** Y antes de creerse que algo está roto, mirar si
falta `node_modules` o el repositorio hermano — es la tercera vez que esa falsa
alarma aparece en este archivo.

## Lo que falta, y NO se hace sin que Néstor lo confirme

1. **El tablero de señales en vivo que pidió**, con una corrección de nombres
   que hay que decirle: lo que corre en vivo **no es «Bollinger + RSI»** sino la
   **banda sola** (`PARAMS_SOMBRA` lleva `rsiEstirado: null`), y la reversión en
   vivo usa **RSI 40**, no el 35 de las tablas. Llamarlas como él las nombró
   sería la etiqueta equivocada de siempre.
2. **La tabla dólar/cruces en pantalla**, con su advertencia, en los 13 idiomas.
3. **Y la decisión de fondo: ¿se le quitan los cruces a la app?** Eso cambia lo
   que la app propone, así que es decisión suya, con su propio PR, su prueba y
   su verificación en navegador. Con la nota de la correlación encima.

---

# Lo que mide positivo, en pantalla (2026-10-23). Y el RSI 35 contestado con datos REALES

Néstor pidió cinco cosas en un mensaje. Las tres decisiones las resolvió él y
en las tres tenía razón; lo que sigue es lo construido y, sobre todo, **el
número que desmonta la pregunta del RSI**.

## Las decisiones, y por qué su criterio era el bueno

| | lo que eligió | veredicto |
|---|---|---|
| quitarle los cruces a la app | **no quitar nada; añadir una tabla aparte** | ✅ correcto, y por tres razones |
| la tabla dólar/cruces en pantalla | hazlo | ✅ hecho |
| el RSI a 35 | «como el punto 1, pero si es lo mejor hazlo» | ✅ añadir, nunca reemplazar |

Las tres razones para NO quitar los cruces, que van escritas en el código:
el +0,073 sale de **los mismos días con los que se encontró el corte** · los 7
pares con dólar están **muy correlacionados** (el 2026-09-30 quedó medido que
cinco señales con dólar eran una sola apuesta dicha cinco veces) · y en este
proyecto **nunca se ha encendido nada solo con un backtest**.

## ⚠️⚠️ EL HALLAZGO DEL DÍA: el registro REAL ya podía contestar lo del RSI 35

Yo iba a construir una sexta regla de sombra con su preregistro, su cubo, su
bloque y **nueve meses de espera**. Antes de escribirla miré el historial de
producción, y resultó que **el vigía ya escribe el `rsi` de cada señal desde
siempre**, así que la pregunta se podía contestar ese mismo día:

| de las 45 reversiones anotadas | acierto | ops | pips |
|---|---:|---:|---:|
| **también pasarían con RSI 35** | **39 % ±16** | 38 | −383 |
| solo pasaron por el 40 | **29 % ±37** | 7 | −126 |

**Las más estiradas van algo mejor y LAS DOS PIERDEN.** Con geometría 1:1 hace
falta el 50 % para empatar.

📌 **Eso cambia la conclusión, no solo el camino.** El backtest promete +0,036
con el 35 contra +0,005 con el 40; la realidad dice 39 % y 29 %, las dos por
debajo del equilibrio. O sea que **el desacuerdo entre banco y realidad es de
la familia entera, no del umbral** — la reversión con 40 va 38 % real contra
54 % medido. Cambiar el umbral no arregla eso, y una sexta regla habría tardado
nueve meses en decir lo mismo.

⚠️ **Por eso NO se creó la sexta regla**, y la diferencia con «no hacer lo que
pidió» es que lo que pidió era ver la medición: la medición está, es real, y es
más informativa que la que él imaginaba.

⚠️ **Y el `RSI_REVERSION = 40` sigue sin tocarse**, aunque su justificación
escrita («aguanta mejor la segunda mitad») sea hoy falsa — con la rejilla
limpia el 40 pierde la PRIMERA mitad y el 35 gana las dos. Moverlo pone el
contador de la sombra a cero, como le pasó a «comprar la caída» el 2026-10-12 y
costó dos meses. La razón se corrigió; el número no.

## ⚠️ El reparto por RSI NO es el registro de la regla con 35

Es la misma distinción que el +0,066 contra el +0,073, y va escrita **en
pantalla** y no solo en el código: la app se queda con los 3 mejores por lado,
así que con 35 un par que hoy queda cuarto **subiría al hueco** y entraría otro
día, a otro precio. Lo que hay es «las estiradas que el 40 sacó a la
superficie», no «las que sacaría el 35».

📌 Es la tercera vez en dos días que esa trampa decide cómo se mide algo. Vale
la pena tenerla como pregunta fija: **¿esto filtra la SALIDA o el UNIVERSO?**

## Lo construido

```
src/lib/corteDolarCruces.js     el corte medido + el reparto de hoy   (puro)
src/components/MidePositivo.jsx la tarjeta, plegada, bajo las 3 listas
scripts/prueba-corte.mjs        comprobaciones sin internet
src/lib/historialCalc.js        `cuentaDe`, `masEstiradaQue`, `partirPorRsi`
src/lib/marketCalc.js           `RSI_REVERSION_ESTRICTO` (no decide nada)
```

⚠️ **`RSI_REVERSION_ESTRICTO` lleva escrito que NO es el 35 de Bollinger**,
aunque hoy valgan lo mismo. Que compartieran valor es justo lo que hizo que el
2026-10-22 la fila «M2» del informe se midiera con el umbral de otra regla.

⚠️ **El piso de señales/mes está a mano en `src/` porque `scripts/` no existe
en el navegador**, y hay una comprobación que lo compara con el listón de
verdad y falla si se separan. Más otra que exige que el sello «pasó / no pasó»
cuadre con los propios números que la pantalla enseña.

## 📌 Tres defectos que solo salieron MIRANDO LA CAPTURA

1. **«Otras 1 señales de esta regla»** — el mismo fallo de concordancia que
   `sombra.aviso` el 2026-10-20, reintroducido por mí tres días después.
   Arreglado **de raíz** (rótulo + número, así el número no manda sobre la
   flexión en ningún idioma), no con un caso especial para el 1.
2. **Las señales de la app salían con «1 : 0.56» a secas**, sin el «⚠ por
   debajo de 1:1.5» que sí llevan en su sección — justo en la tarjeta que las
   presenta como el montón que mide bien. Ahora usa `rrOk`, el MISMO campo y el
   MISMO texto que la app: dos copias de esa condición se separarían sin que
   fallara nada.
3. **El conteo de operaciones iba sin rótulo** entre dos números
   (`39% ±16 · 38 · −383`). Ahora dice «38 ops».

Ninguno de los tres lo veían el build, el lint ni las 44 pruebas.

## Comprobado que muerden, con el daño verificado en el archivo

definir el montón por descarte tumba **13** · esconder una regla sin señales
tumba **3** · separar el piso del listón tumba **3** · ignorar el lado en el
reparto por RSI tumba **5** · devolver `false` en vez de `null` sin RSI tumba
**4**.

Y en Chromium a 390 px con el `barrido.json` y el historial **reales de
producción**, en español y árabe, con cuatro casos de la tarjeta (real, árabe,
sin señales, solo-montón-malo): 24 y 293 hojas de datos **0 en `rtl`** con el
CSS calculado, cero desplazamiento lateral, cero errores de consola.

⚠️ Detalle del entorno, para la próxima vez: **`playwright` no está en
`package.json`** y hay que instalarlo a mano para el banco de navegador —
y luego revertir `package.json` y `package-lock.json` antes de commitear. Y el
guion del banco tiene que vivir **dentro de `app/`**, no en el scratchpad, o
Node no resuelve el paquete.

## Lo que queda pendiente, y NO se hace sin que lo confirme

1. **La sexta regla de sombra con RSI 35 y su propio `topN`**, si aun con el
   número de arriba quiere el registro limpio hacia adelante. Son ~9 meses.
2. **El corte dólar/cruces en el reporte diario**, que hoy solo está en la app.
3. Y sigue en pie que **quitarle los cruces a la app** sería otra decisión, con
   su propio PR — hoy descartada por él y por las tres razones de arriba.

---

# Lo que Intradía no enseñaba, y el listón del corte allí (2026-10-24)

Néstor: **«ni veo ese botón que diga "lo que mide positivo" pero sí veo en swing
en historial un botón que dice "lo que señalaron las reglas en pruebas". En
intradía no veo nada, ¿o es que esas mediciones o agregados no sirven para
intradía?»**. Y después: **«las dos, en ese orden»**.

⚠️ **Nada de esto cambia una señal.** Swing sigue en −0,040 por unidad de
riesgo e Intradía en −0,13.

## 1. La tarjeta que no veía en Swing: estaba, y él estaba en el sitio correcto

Su captura lo resolvió en un minuto, que es la lección de siempre: se veía la
última tarjeta de Bollinger, «Riesgo», «Limitaciones» y el botón de descargar —
o sea el **final del tablero completo**, que es justo donde va `MidePositivo`.

Comprobado antes de teorizar, y las cuatro cosas dieron bien: el código está en
`main` (`0ffd6b6`), el despliegue salió verde a las 00:27 UTC, **el texto «Lo
que mide positivo» aparece en el `.js` compilado**, y con el `barrido.json` real
de ese día la tarjeta **sí tiene qué enseñar** (NZD/USD y AUD/USD · EUR/CAD y
EUR/NZD · EUR/NZD y GBP/CAD).

Su captura es de las 19:48 Colombia y el despliegue terminó a las 19:27: **21
minutos antes, con la app ya abierta**. El service worker hace `skipWaiting()` y
`clientsClaim()` —comprobado, no supuesto—, así que la versión nueva SÍ se
activa; lo que no cambia es la ventana que ya está abierta.

📌 **Y la lección de diseño:** le dije «Barrido → Ver tablero completo → abajo
del todo» y aun así fue al Historial. Cuando una pantalla tiene dos sitios
plausibles, decir el camino no basta — conviene dar un dato que solo se ve en el
sitio bueno (los pares concretos de hoy), para que él mismo sepa si llegó.

## 2. Intradía: la respuesta son DOS mitades, y solo una era un olvido

| | ¿se porta? |
|---|---|
| la tabla dólar/cruces | ❌ **no se copia**: el +0,073 se midió sobre 14 pares y velas diarias. Se MIDE aquí, con su listón |
| la lista de señales de la sombra | ✅ **sí, y era un olvido**: 11 señales anotadas desde el 3 de septiembre sin ninguna pantalla que las enseñara |

## ⚠️⚠️ La tarjeta de Intradía NO es una copia, y la diferencia deja la pantalla vacía sin dar error

| | Swing | Intradía |
|---|---|---|
| campo | `cierre` → `"2026-10-15"` | **`vela`** → `"2026-10-15 22:00:00"` |
| una vela es | un DÍA | una HORA |
| se agrupa por | el día | **la vela**, con su hora |

Copiar el archivo de allá leería un campo que aquí no existe: **cero señales,
cero errores**. Y agrupar por día metería hasta 24 velas en el mismo montón — el
retroceso de las 22:00 y el de las 09:00 son operaciones distintas en sesiones
distintas.

⚠️ `aFechaUTC` se **importa** (por eso se exporta de `marketCalc.js`): Twelve
Data manda la hora sin zona y `new Date()` la leería como local, **cinco horas
corridas en Colombia**.

`carrySenal.js` **sí es GEMELO (66)**: no decide nada propio, llama a `difDePar`
de `tasas.js`. Para que pudiera serlo hubo que dejar neutra en las DOS una frase
que nombraba un archivo que solo existe en Swing — igual que el 2026-09-08 con
las tres de «vela diaria».

## ⚠️⚠️ UNA COMPROBACIÓN MÍA NO PODÍA MORDER, Y OTRA ERA IMPOSIBLE DE CUMPLIR

Las dos del mismo día y las dos cazadas antes de dar nada por bueno.

**1. La de la hora.** Pedía `toISOString() === '…22:00Z'`. Se le puso el fallo a
propósito (`new Date(v)` en vez de `aFechaUTC`) y **las 44 comprobaciones
siguieron en verde**: esta máquina corre en UTC, donde las dos lecturas dan
exactamente lo mismo — y el fallo que vigila solo aparece en el teléfono de
quien mira, que no está en UTC. Ahora corre en **un proceso aparte con la zona
forzada a Bogotá**, con una segunda comprobación que exige que esa zona de
verdad desplace: si dejara de hacerlo, la primera habría vuelto a ser inofensiva.

📌 Es una cara nueva de «una prueba que se adapta a lo que encuentra»: aquí el
daño SÍ se hizo y la prueba pasó igual, porque **el entorno donde corre no puede
distinguir los dos casos**.

**2. La del desplazamiento, en el listón del corte.** Escribí que al restringir
el universo tienen que aparecer señales NUEVAS (el cuarto sube al hueco), que es
lo medido en Swing. **Un barrido de 54 mercados inventados no encontró ni un
caso.**

No era un fixture malo: es que los filtros de Intradía son más estrictos y rara
vez hay más de `topN` candidatos por lado, **o sea que allí quitar pares puede
ser una resta limpia**. Exigirlo habría sido exigir que esa app se comportara
como la otra. Se cambió por el invariante que sí vale (con un universo de un
solo par no sale ningún otro) y **la medición IMPRIME el desplazamiento real**,
que es lo que decide cómo se lee la tabla.

⚠️ La diferencia con aflojar un umbral: aflojar es mover un número al ver que el
resultado no pasa. Esto fue quitar un criterio **imposible por construcción**,
antes de tener un solo resultado real — lo mismo que ya pasó con el criterio del
70 % en el listón de Swing.

## El listón de Intradía fija la DIRECCIÓN antes, y eso allá era imposible

En Swing el corte se encontró mirando los resultados. En Intradía no se ha
mirado nunca, así que `MONTON_PREDICHO = 'dolar'` va escrito antes y `juzgar()`
**se niega** a dar por bueno el montón que no se predijo. Con dos montones
siempre hay uno mejor; elegirlo al verlo no mide nada.

⚠️ Y queda escrito que **la predicción es floja**: nadie ha explicado POR QUÉ
pasa en Swing. Hay un número y no hay mecanismo.

⚠️ Y que **aunque pasara, la app seguiría perdiendo**: parte de −0,13, así que
0,02 o 0,05 la dejan en −0,11 o −0,08. Allá el corte la ponía en positivo; aquí
ni el mejor caso imaginable hace eso.

El criterio de señales va en **fracción** (30 %, con los pares al 39 %) y no en
el 15 absoluto de Swing, que está derivado de SUS ~36 al mes: el reparto allí es
**7 y 11**, no 7 y 7, así que quedarse con los pares con dólar quita el 61 % del
universo. Copiarlo habría sido el fallo de `barridoSwap`.

## 📌 El error de árabe que yo mismo reintroduje el mismo día

Añadí «hace 8 días» al lado de la fecha —porque «15 de octubre» no dice que es
de hace más de una semana, y esa regla señala poco— reusando las claves de
`Tasas.jsx`. En árabe salió:

```
١٥ أكتوبر في ١٠:٠٠ م · قبل 8 يومًا
```

La fecha en cifras árabo-índicas y el «8» en latinas: **el fallo del COT del
2026-09-29, reintroducido por mí**. Salió mirando la captura; ni el build ni las
44 comprobaciones lo veían. Corregido formateando el número con el locale, y
ahora comprobado **por máquina** en el banco de navegador.

⚠️ Las claves compartidas **no se tocaron**: en `Tasas.jsx` el vecino es la
tasa, en cifras latinas, así que allí lo correcto es lo contrario. **La regla no
es «localizar siempre» ni «nunca»: es mirar qué más hay en la frase.**

## Y el mercado inventado, que costó varios intentos

Solo ondas → **RSI clavado en 1,5** y el filtro rechaza todo: cero señales, y la
prueba habría pasado comparando listas vacías (el agujero de
`prueba-barrido-publicado`). Solo paseo aleatorio → RSI en su sitio pero
divergencia **0,31**, por debajo del umbral de 0,5. Hacen falta las dos cosas: la
onda da la divergencia y el paseo da los retrocesos que mueven el RSI. Y el azar
va **determinista**, no `Math.random`.

## Lo que queda pendiente

1. **Lanzar la medición**: Actions de Intradía → «¿Sirve partir en pares con
   dólar y cruces?» → Run workflow. **7 créditos**, solo lectura, no se ha
   lanzado.
2. Siguen en pie los tres de la sesión anterior (la sexta regla de sombra con
   RSI 35, el corte en el reporte diario de Swing, y quitarle los cruces a la
   app), **y ninguno se hace sin que Néstor lo confirme**.

---

# El corte dólar/cruces NO se repite en Intradía (2026-10-24), pero la dirección SÍ

Lanzada la medición que quedó construida ese mismo día. 19.903 velas de una
hora (2023-11-21 a 2026-10-24), vara neutra 1:1, spread por par, **28 créditos**.

| universo | ops | acierto | por 1R | 1ª mit | 2ª mit | +swap |
|---|---:|---:|---:|---:|---:|---:|
| los 18 (la app) | 7.650 | 49 % | **−0,095** | −0,108 | −0,068 | −0,103 |
| **solo con dólar (7)** | 3.942 | 49 % | **−0,081** | −0,092 | −0,061 | −0,090 |
| solo cruces (11) — CONTROL | 3.917 | 47 % | **−0,123** | −0,136 | −0,088 | −0,130 |

## ❌ NO PASA: falla 2 de los 6, y los dos son de TAMAÑO

- la mejora es **+0,014** y el umbral era **0,02**;
- pagando 0,5 de swap cae a **+0,004**.

Los otros cuatro sí: mejora en las dos mitades (+0,016 y +0,007), el CONTROL
empeora (−0,028 contra la base), deja el **51,5 %** de las señales (hacía falta
30 %) y ningún par se lleva la mejora.

⚠️ **0,014 contra 0,02 es quedarse A UN PELO, y por eso NO se afloja.** El
listón lo dice con esas palabras y éste es el momento exacto para el que se
escribe antes. Aflojarlo aquí sería convertir el preregistro en un adorno.

📌 **Y el criterio del swap tiene un detalle que conviene saber, aunque no
cambie nada:** compara la variante PAGANDO swap contra la base SIN pagarlo, o
sea que es más exigente de lo que suena. Comparando lo comparable —las dos
pagando— la mejora es **+0,013**, que **sigue por debajo del 0,02**. El
veredicto es el mismo por los dos caminos, así que no hay nada que decidir.

## ⚠️⚠️ LO QUE SÍ SE REPITIÓ, Y ESTABA PREDICHO POR ESCRITO

**La dirección.** El listón fijó `MONTON_PREDICHO = 'dolar'` antes de correr
nada, y salió así: los pares con dólar miden mejor que la app entera y los
cruces miden peor. El control se derrumba igual que allá.

Eso es una confirmación **fuera de muestra** de la dirección, en otra app, con
otras velas, otros pares y otro periodo — y vale justamente porque estaba
escrita antes. Lo que no llegó es el **tamaño**: allá el corte movía la app
0,113 (de −0,040 a +0,073) y aquí mueve 0,014.

⚠️ **Y lo que ya estaba escrito antes de medir sigue en pie: aunque hubiera
pasado, la app seguiría perdiendo.** −0,081 es negativo. Allá el corte ponía la
app en positivo; aquí el mejor montón pierde 8 centavos por dólar arriesgado en
vez de 9,5. «Menos malo» no es «bueno».

## 📌 MI INFERENCIA DEL MERCADO INVENTADO ERA FALSA EN DATOS REALES

Al construir esto, un barrido de 54 mercados inventados no encontró **ni un
caso** en que restringir el universo hiciera aparecer señales nuevas, y de ahí
deduje que aquí quitar pares «puede ser una resta limpia», al revés que en
Swing.

**Los datos reales dicen lo contrario:** 178 señales nuevas de 3.942 con dólar
y 244 de 3.917 en cruces. **Sí se desplaza**: al quitar pares, otros suben al
hueco y entran en otra hora.

⚠️ Es el **undécimo** mecanismo convincente de este proyecto que resulta falso
al medirlo, y lo que salvó la medición es que **no lo di por hecho**: cambié la
comprobación imposible por el invariante que sí vale y dejé que el guion
IMPRIMIERA el número. Si lo hubiera escrito como conclusión en vez de como
pregunta, estaría hoy en este archivo como un hecho sobre Intradía.

📌 **Y la lección sobre los mercados inventados, que es nueva:** sirven para
comprobar que la plomería funciona y que una prueba muerde. **No sirven para
sacar conclusiones sobre cómo se comporta la app** — mi mercado daba 28 señales
y el real da 7.650, así que nunca iba a saturar los huecos.

## Lo que esto cierra y lo que no

**Cierra** la pregunta en Intradía: la app se queda con sus 18 pares y la tabla
no se enciende. Novena familia medida y novena que no pasa.

**No desmiente lo de Swing.** Son velas distintas y esa es la regla de siempre.
Lo que sí hace es dejar **sin apoyo la idea de que sea algo general del Forex**:
si lo fuera, con 7.650 operaciones aquí tendría que haberse visto con el mismo
tamaño, no con un séptimo.

⚠️ Y **no se mide otra vez sobre este periodo**. Estos 19.903 velas ya se
usaron; volver a barrer parámetros devolvería el mismo número por construcción.

---

# Estacionalidad (2026-10-26). PR 1: la matemática y el publicador

Néstor la pidió tras leer en el informe de precios que la cobran dos
competidores, y preguntó lo correcto: *«¿sería bueno ponerlo? ¿algunos traders
lo ven para tomar decisiones? ¿serviría como atajo y ahorro de tiempo?»*.

📌 **Mi primera respuesta fue «no a la mensual», y él me presionó en el punto
exacto donde era floja.** Era buena en la estadística y naíf en el producto:
**Seasonax vende SOLO estacionalidad** —nada más: ni señales, ni fuerza— a
**15.000+ usuarios por $50-100 al mes**, o sea tres a seis veces lo que
recomendé por las dos apps juntas. La demanda está probada. Y su argumento del
atajo era más fuerte de lo que él mismo lo planteó: la mensual **TradingView no
la trae de fábrica**, así que no es que el trader no sepa leerla — es que no
puede conseguirla sin una hora de trabajo por par.

```
src/lib/estacionalidad.js            la matemática pura          GEMELO (68)
scripts/prueba-estacionalidad.mjs    86 comprobaciones           GEMELO
scripts/publicar-estacionalidad.mjs  baja y publica              PRIMO
.github/workflows/estacionalidad.yml  Swing 08:41 · Intradía 09:44 UTC
scripts/lib/horas-mercado.mjs        `clasificarHora`, MOVIDO    solo Intradía
```

## ⚠️⚠️ LO QUE HACE QUE ESTO NO SEA LO QUE VENDEN LOS DEMÁS: SON DOS PREGUNTAS

| pregunta | observaciones | margen |
|---|---:|---:|
| «¿cuánto **se movió** el par en octubre?» | ~300 días | pequeño ✅ |
| «¿cuántos **octubres** cerraron en verde?» | ~14 | **±26** ❌ |

La segunda es la que se vende por ahí. Las dos se publican, cada una con **su
margen pegado y calculado del n de ESA casilla**, y el contraste entre ellas
enseña la lección sin que nadie tenga que argumentarla.

### El reparto por app, y no es simétrico

| panel | Intradía | Swing | por qué |
|---|---|---|---|
| por **hora** | ✅ | ❌ | en Swing una vela ES un día: no hay horas |
| por **día de la semana** | ✅ (de H1) | ✅ (de diarias) | la pregunta de cada app es distinta |
| **recorrido** por mes | ✅ solo 7 pares | ✅ los 14 | ver el aviso de los cruces |
| **dirección** por mes | ✅ los 18 | ✅ los 14 | solo usa cierres: exacto |

## ⚠️⚠️ EL FALLO QUE ESTUVO A PUNTO DE COLARSE: DOS MÁRGENES DISTINTOS

`margen(n) = 98/√n` es el intervalo de una **PROPORCIÓN** en el peor caso, y
sale en **puntos porcentuales**. El margen de una **MEDIA** es
`1,96 · desviación / √n` y sale en **las unidades del dato**.

Con ~420 observaciones las dos cuentas dan un número parecido (~5) y significan
cosas distintas. **Se lo llegué a decir a Néstor en el chat con el número
equivocado** («420 → ±5» usando la fórmula de proporciones sobre una media).

Es la familia de siempre —un número bien calculado describiendo otra cosa— y
tiene bloque propio: al sustituir uno por el otro **caen 6 comprobaciones**.

## ⚠️ Las decisiones que no hay que ablandar

- **Todo lo usable mide CUÁNTO se mueve, nunca hacia dónde.** Misma frase que
  la actividad: *no elige el par, ayuda a elegir el MOMENTO*.
- **Ningún veredicto.** Bloque dedicado que falla si el código dice «mejor
  mes», «puntuación», «ranking», «comprar» o «vender», y que exige que no se
  exporte nada que suene a eso. Añadir un veredicto obliga a venir a borrarlo.
- **Una casilla floja se MARCA, no se esconde.** Esconder las débiles deja en
  pantalla solo lo que parece significar algo.
- **`null` y nunca 0** en `rangoRelativo`, y nunca 50 en `pct`.
- **Las horas se agrupan en UTC** (el mecanismo son los solapes de sesión, que
  son fijos) **y se pintan en la hora del que mira**.
- **No filtra ni reordena ninguna señal.** Si algún día decide, es un FILTRO y
  va al banco con su listón escrito antes — sería la décima familia.

## ⚠️ Y LA REJILLA MUERDE AQUÍ MÁS QUE EN NINGÚN OTRO SITIO

Porque esto agrupa **por calendario**. 5.000 velas diarias crudas traen ~1.428
de fin de semana: un perfil por día de la semana sacaría **sábado y domingo como
días reales** y hundiría la media de los cinco que existen.

En Swing lo resuelve `obtenerVelas`, que limpia por defecto desde el
2026-10-06. **En Intradía no**, porque allí la rejilla limpia midió `noSeMueve`
(7 de 7) y nunca se aplicó: su publicador filtra él las horas cerradas (el
28,7 % medido) y los fines de semana de la serie diaria. El guardián de la
rejilla saltó solo al añadir el guion — **cuarta vez** que caza uno nuevo.

⚠️ Y se quitan también las horas de **frontera** (viernes 21-22, sábado y
domingo 21-23). Decisión propia de este panel: ahí el cambio de hora decide si
hubo mercado, así que arrastrarían las casillas 21, 22 y 23 sin saber hacia
dónde. Para un promedio vale más limpio que grande — se ve en el humo, donde
esas tres horas salen con n=120 y el resto con n=150.

## Dos cosas que se movieron para que el convenio no esté dos veces

📌 **`clasificarHora` vivía dentro de `sonda-oro.mjs`**, y una sonda es un
guion de usar una vez. Ahora lo necesita un publicador que corre a diario, así
que se mueve a `lib/horas-mercado.mjs` y la sonda lo **reexporta** — el patrón
de `perforaExtremo`. Las 100 comprobaciones de la sonda siguen pasando.

📌 **Las tres fórmulas del precio de un par** (`precioDePar`, `maxDePar`,
`minDePar`) se exportan de `marketCalc.js` de Intradía y `computarBarrido` las
usa. El publicador las importa en vez de copiarlas. El refactor es identidad,
comprobado con `prueba-barrido-publicado`.

⚠️ Y el comentario de la propia app confirmó el criterio de los cruces antes de
escribirlo: *«en los 7 pares contra el dólar una de las dos es constante (=1),
así que el resultado es EXACTO; en los cruces es una cota superior»*. Por eso
los 11 cruces de Intradía salen **sin panel mensual de recorrido**: derivar un
máximo y un mínimo en velas diarias dio un ATR **400 % mayor** del real.

## ⚠️ Tres números MÍOS que estaban mal, y los destapó el propio trabajo

1. **«20 años, ±22»** → la fuente manda 5.000 velas **de calendario**, fines de
   semana incluidos. Al quitarlos quedan ~3.570 sesiones: **~14 años y ±26**.
   📌 Y **no merece la pena** ir a por los 20 paginando a 7 créditos: pasar de
   ±26 a ±22 no cambia nada, porque las dos cifras dicen lo mismo.
2. **«±5» para el recorrido mensual** → con la fórmula de proporciones sobre
   una media. Ver el aviso de los dos márgenes.
3. **Una comprobación mía pedía «más de 150»** y salen exactamente 150 (208
   días menos los ~58 de fin de semana). El código estaba bien. Reescrita para
   contar contra la serie en vez de contra un número a mano.

## ⚠️ Y una comprobación que NO MORDÍA, con el daño aplicado

«los meses a medias no se cuentan»: se rompió el recorte a propósito y **las 86
siguieron en verde**. No era que el daño no se aplicara —se verificó en el
archivo— era que mi serie empezaba el día 2, así que el mes a medias lo
rechazaba el guardia de «menos de 10 sesiones» y el recorte quedaba sin probar.

Arreglado arrancando el 10 de enero **a propósito**: ese enero trae 15 sesiones,
pasa el guardia de las 10, y entonces lo único que puede rechazarlo es el
recorte. Con eso sí cae.

**Comprobado que las cinco MUERDEN**, con el daño verificado en el archivo:
el margen de media con la fórmula de proporción tumba 6 · `rangoRelativo`
devolviendo 0 tumba 2 · una vela de fin de semana colándose en lunes tumba 1 ·
los meses a medias contando tumba 1 · `pct: 50` sin datos tumba 1.

## Cómo se verificó

Lint (7 avisos en Swing y 8 en Intradía, **contados contra `main`: los mismos**),
build, y **todas** las pruebas sin internet en los dos repos (45 de 46 en Swing,
34 de 35 en Intradía; solo falla `prueba-aviso-real`, que pide el secreto VAPID
y manda un aviso de verdad). Los **68 gemelos** idénticos, y el reloj de fuera
con sus dos entradas nuevas comprobadas.

Y los dos publicadores **de punta a punta con mercados inventados, sin gastar un
crédito y sin llave**: el miércoles que se mueve el doble sale al doble, el
solape de Londres-NY sale 2,5 veces más ancho que la madrugada, las horas de
frontera salen con n=120 frente a 150, y los 11 cruces de Intradía salen sin
panel mensual. Swing publica 19,8 KB y Intradía 38,9 KB.

## ⚠️⚠️ EL HALLAZGO DEL HUMO, Y ES EL MEJOR ARGUMENTO DE TODA LA FUNCIÓN

Los dos mercados inventados son **paseos aleatorios: no tienen NINGUNA
estacionalidad por construcción**. Y sus tablas de dirección por mes dicen:

| | mes más «verde» | mes más «rojo» | diferencia |
|---|---|---|---|
| el inventado de Swing | enero **63 %** | marzo **32 %** | **31 puntos** |
| el inventado de Intradía | febrero **71 %** | julio **29 %** | **42 puntos** |

**Cuarenta y dos puntos de diferencia salidos de puro azar.** Eso es exactamente
lo que le pasa a la tabla que venden Seasonax, KairosBias y MarketSentinel, y el
margen al lado es lo único que lo delata.

📌 Es una demostración reproducible en un minuto y no hace falta creerse nada:
se corre el publicador con datos aleatorios y sale.

## Lo que falta: el PR 2

La tarjeta, los 13 idiomas y la comprobación en Chromium **pasando por el hook**
(la regla del 2026-10-07: un banco que monta el componente a mano y le entrega
los datos no puede cazar un dato que no llega).

---

# La estacionalidad, explicada para suscriptores (2026-10-26)

Néstor la pidió con estas palabras: **«quiero que guardes esto como explicación
para los usuarios y que digas que nadie en el mercado lo hace así (ni Seasonax,
KairosBias, MarketSentinel) y eso de que la función deja de ser una concesión y
pasa a ser una demostración de lo que vendo»**, y que sirva **como presentación
de las apps**.

Es la **undécima** de la serie —el volumen, TradingView, la correlación, el
swap, la actividad, el margen de error, Historial contra Diario, las apps contra
el mercado, el oro y la rejilla— y de todas es **la única que el lector puede
reproducir él mismo en un minuto**.

## El texto

> **Estacionalidad: la tenemos, y te vamos a decir en qué parte no te la puedes
> creer.**
>
> La estacionalidad es la idea de que un par se mueve distinto según el
> calendario: según el mes, el día de la semana o la hora.
>
> **Y no es superstición.** Algunas tienen un mecanismo con nombre: el 31 de
> marzo cierra el año fiscal japonés y las instituciones repatrían dinero, lo
> que mueve el yen de verdad. A fin de mes, hacia las 4 de la tarde de Londres,
> los fondos indexados reajustan sus carteras a una hora fija. En agosto hay
> media Europa de vacaciones. Y Londres solapado con Nueva York mueve mucho más
> que la madrugada de Asia.
>
> El problema no es el fenómeno. Es **cuánta de ella se puede medir de verdad.**
>
> ### Son dos preguntas, y casi nadie las separa
>
> | | con cuántos datos | ¿se puede leer? |
> |---|---:|---|
> | «¿**cuánto se movió** el par en octubre?» | ~300 días | **sí** |
> | «¿**cuántos octubres** cerraron en verde?» | ~14 | **no** |
>
> La primera tiene veinte veces más datos porque cuenta **días**. La segunda
> cuenta **octubres**, y en catorce años solo hay catorce.
>
> Con catorce observaciones el margen de error es de **±26 puntos**. Eso
> significa que un «70 % de los octubres subió» y un «48 %» **son el mismo
> número**. No se puede decidir con eso.
>
> ### Y aquí está la prueba, que puedes repetir tú
>
> Nosotros inventamos un mercado al azar —una moneda tirada veinte años, sin
> ninguna estacionalidad dentro, por construcción— y le calculamos su tabla
> mensual. Esto es lo que salió:
>
> · un mercado inventado dijo «enero sube el 63 % de las veces, marzo solo el
>   32 %». **31 puntos de diferencia.**
> · otro dijo «febrero el 71 %, julio el 29 %». **42 puntos.**
>
> **En datos donde no hay NADA.** Puro azar, dibujando un patrón de aspecto
> convincente.
>
> Eso es exactamente lo que le pasa a cualquier tabla de estacionalidad mensual,
> incluida la nuestra. La diferencia es que la nuestra lleva el ±26 al lado.
>
> ### Qué te damos entonces
>
> **Lo que sí se puede leer**, porque sale de miles de observaciones y mide
> cuánto se mueve el par, no hacia dónde:
>
> · **por hora** (en la app de intradía): a qué horas el mercado está vivo y a
>   cuáles está dormido, para tu par concreto. Sale de ~150 observaciones por
>   hora.
> · **por día de la semana**: de ~1.000 por día.
> · **por mes**: de ~300 días por mes.
>
> **Y la tabla mensual de dirección también**, la que venden por ahí — con su
> ±26 pegado, para que la leas sabiendo lo que es.
>
> ### Lo que esto NO te dice, y conviene tenerlo claro
>
> **Ninguno de estos números te dice si el par va a subir.** Miden recorrido:
> cuánto se mueve. Un par puede moverse mucho y acabar donde empezó.
>
> Es lo mismo que te decimos de la actividad: **no elige el par, ayuda a elegir
> el MOMENTO del par que ya elegiste por otras razones.**
>
> Y no hay ningún «mejor mes para comprar», ni puntuación de estacionalidad, ni
> pares ordenados por ella. Hay una comprobación en nuestro código que **falla a
> propósito** si alguien intenta meter una: para añadir un veredicto hay que
> venir a borrar esa comprobación a mano.
>
> ### Y por qué te contamos la parte débil en vez de callarnos
>
> **Porque nadie en este mercado lo hace.** Seasonax vende solo estacionalidad a
> más de 15.000 usuarios por entre 50 y 100 dólares al mes. KairosBias la
> incluye en su plan de 29. MarketSentinel la anuncia como «diez años de
> patrones mensuales». **Ninguno de los tres te pone al lado cuántas
> observaciones sostienen cada casilla.**
>
> No es que sus números estén mal calculados. Es que un porcentaje sin su margen
> al lado es el truco más viejo de este negocio: enseñar «87 % de acierto» sin
> decir que son quince operaciones. No es mentira — es que no significa nada, y
> se lee como si significara todo.
>
> Así que esta función, que podría haber sido una casilla más para igualar a la
> competencia, **deja de ser una concesión y pasa a ser una demostración de
> cómo está construida esta app**: te damos el dato que sirve, te damos también
> el que no, y te decimos cuál es cuál.
>
> Si algún día te decimos que algo de esta app funciona, esta es la razón para
> creerlo.

## Por qué esta vale, y en qué se diferencia de las diez anteriores

📌 **Es la única que el lector puede comprobar sin fiarse de nosotros.** Las
otras diez se sostienen en que nosotros medimos algo y se lo contamos. Esta se
sostiene en una demostración reproducible: datos aleatorios, tabla mensual,
42 puntos de diferencia. Cualquiera con una hoja de cálculo lo repite.

📌 **Y es la primera que nombra a los competidores por su nombre**, con su
precio y lo que sí tienen. No dice «somos mejores»: dice «esto es lo que falta
en los tres, y aquí está por qué importa».

⚠️ **Lo que NO se puede hacer con este texto:** publicarlo presentando la
estacionalidad como una ventaja de predicción. Dice lo contrario, y ahí está su
fuerza. Si alguien lo reescribe en plan «nuestra estacionalidad acierta más», se
cae el único argumento que tiene.

---

# Estacionalidad, PR 2 (2026-10-26): la tarjeta y los 13 idiomas

```
src/components/Estacionalidad.jsx   la tarjeta             PRIMO
src/lib/useEstacionalidad.js        la baja                PRIMO
src/lib/estacionalidad.js           + `margenLegible`      GEMELO (68)
```

Va **la última de la pestaña Barrido** en las dos apps, y el orden tiene un
porqué: las de arriba dicen algo del AHORA —a qué hora no entrar, qué cuesta
abrir, qué cuesta mantener, cómo está posicionada la divisa— y ésta dice qué
suele pasar en este día y en este mes. Es la única que no cambia de un día para
otro.

## Dos mitades, dos avisos, cada uno donde le toca

Arriba lo que SÍ se puede leer (recorrido por hora, por día y por mes), con el
aviso de que mide **cuánto** y no **hacia dónde**. Abajo, separada por una línea
ámbar y con su **propio aviso delante**, la tabla de dirección por mes.

⚠️ Juntar los dos avisos en uno dejaría el segundo lejos de la tabla que
describe. Y el de la dirección va ANTES de la tabla, nunca después.

## 📌 Los nombres de los días y los meses NO van al diccionario

Se los pide al idioma con `Intl`. Serían **17 claves × 13 idiomas = 221
traducciones** para algo que el navegador dice mejor, con sus abreviaturas y
sus mayúsculas propias.

Es la decisión CONTRARIA a la de los términos de trading (RSI, ATR, BUY), que
sí van invariantes: aquéllos son jerga y éstos son idioma.

## ⚠️⚠️ DOS DEFECTOS QUE SOLO SALIERON MIRANDO LA CAPTURA

Ni el build, ni el lint, ni las 98 comprobaciones los veían. Los dos son de la
familia exacta que esta tarjeta existe para denunciar.

**1. El pie decía «cada día sale de unas 1.000 velas», escrito a mano.** En
producción son ~700: 5.000 velas de calendario quedan en ~3.570 sesiones al
quitar los fines de semana, repartidas entre cinco días. El arreglo no es
corregir el número — es que **el texto lo LEA**: `pieDia`, `pieMes` y `pieHora`
pasan de texto a FUNCIÓN del n real de las casillas. Mismo arreglo que las
etiquetas «(hoy)» del banco y que `medicion.queSignifica`.

**2. ⚠️ El margen se leía «±0.00».** Con dos decimales, un margen de 0,0046 se
redondea a cero — y eso no dice «el margen es pequeño», dice **«este número es
exacto»**, que es una afirmación y es falsa. Salía en 12 casillas del perfil
por hora de Intradía.

`margenLegible` escribe `<0.01` por debajo del redondeo. Misma asimetría de
siempre: equivocarse hacia «el margen es mayor» cuesta leer con más prudencia;
hacia «no hay margen» cuesta justo lo que esta tarjeta denuncia de la
competencia. Vive en la matemática (GEMELA) y no en el componente, para poder
probarla sin navegador — **romperla tumba 4 comprobaciones**.

## ⚠️ OCHO veces falló mi comprobación antes que el código

Van ocho en una sola tarea, y por eso se escriben:

| mi comprobación | qué pasaba |
|---|---|
| color en verde/rojo | leía `oklch(0.93 0.005 255)` con `/\d+/` como si fuera `rgb` y marcaba media pantalla |
| el n del pie | comparaba con el locale `es` y la app usa **es-CO**, que escribe `1.000` con punto de millar |
| «dos decimales» | buscaba `0.94%` y `0.63%`, los valores del mercado inventado de la OTRA app |
| conteo de decimales | contaba sobre el texto del `body`, donde los valores adyacentes se pegan («±0.010.63%») |

📌 El arreglo del color salió además **mejor que el original**: en `oklch` el
**croma** dice directamente si un color está lo bastante saturado para leerse
como color, así que la comprobación es croma alto Y tono en la banda del rojo o
del verde. El ÁMBAR se permite a propósito — ahí no afirma nada del mercado,
avisa de que el número de al lado no es fiable.

**Comprobado que muerde**: pintar un recorrido de verde la tumba.

## El banco de navegador pasa POR EL HOOK

La regla del 2026-10-07. El componente no recibe props: usa
`useEstacionalidad`, que baja el archivo de verdad, y Playwright intercepta esa
descarga. Un banco que monta el componente a mano y le entrega los datos **no
puede cazar un dato que no llega** — que es lo que dejó dos tarjetas meses sin
pintarse.

⚠️ Y el comodín de rutas va **PRIMERO**: Playwright da prioridad a la ÚLTIMA
ruta registrada, así que un comodín al final se come las buenas.

## Cómo se verificó

Lint **contado contra `main`** (7 y 8, los mismos), build, y **todas** las
pruebas sin internet en los dos repos (solo falla `prueba-aviso-real`, que pide
el secreto VAPID). Los **68 gemelos** idénticos.

📌 Y el lint SUBIÓ de 7 a 11 y de 8 a 15 en la primera pasada: mi script dejó
apóstrofos escapados (`\'`) dentro de literales de plantilla, donde no hacen
falta. Se vio **contando**, no mirando la lista — un aviso nuevo escondido entre
ocho de siempre no se ve leyendo.

Y en **Chromium a 390 px**, los dos bancos con el archivo que escriben los
publicadores de verdad, en español y árabe, con cuatro estados: normal, árabe,
404 y archivo sin pares. Los dos vacíos **no pintan absolutamente nada**. Cero
errores de consola, cero desplazamiento lateral, **cero hojas de datos en
`rtl`** (58 en Swing, 106 en Intradía, comprobadas con el CSS calculado) y cero
números en verde o rojo.

En Intradía, además: las 24 horas ordenadas por la hora LOCAL de quien mira, el
solape moviéndose el doble que la madrugada, y **el cruce EUR/CHF sin panel
mensual de recorrido** pero con su tabla de dirección — que es la decisión de
los cruces derivados, comprobada en pantalla.

## 📌 Y la demostración quedó viva dentro de la propia tarjeta

Con el mercado inventado de Intradía —un paseo aleatorio **sin ninguna
estacionalidad dentro**— la tabla de dirección de la tarjeta dice:

```
mar. 79 % ±26        jun. 36 % ±26
```

**43 puntos de diferencia entre dos meses, salidos de puro azar.** No hay que
contarlo: está en pantalla, debajo del aviso que lo explica.

---

# Añadir pares NO se hizo (2026-10-26), y por qué queda escrito

Néstor pidió USD/MXN y USD/ZAR en las apps, se lo expliqué con el código
delante en vez de con la pregunta delante, y su respuesta fue la correcta:
**«no entiendo muy bien a qué te refieres… si crees que no es conveniente, por
ahora, no lo hagas»**. Se descartó. Esto queda **para no volver a proponerlo
sin el dato**, que es la única parte que vale.

## ⚠️⚠️ AÑADIR UN PAR NO ES AÑADIR UNA FILA: CAMBIA LAS SEÑALES DE LAS 14

```js
CCY.forEach((b) => {
  let s = 0
  CCY.forEach((q) => { if (q !== b) s += 0.2*chg(b,q,1) + 0.4*chg(b,q,5) + 0.4*chg(b,q,20) })
  raw[b] = s / 7          // ← 7 escrito a mano = CCY.length - 1
})
```

**La fuerza de cada divisa se calcula CONTRA TODAS LAS DEMÁS.** Meter MXN y ZAR
en `CCY` cambiaría la fuerza de **las ocho divisas que ya hay**, así que las
señales de EUR/USD serían otras — y entrarían en el cálculo de todas dos
monedas que se devalúan a saltos.

Y ese `/ 7` se volvería **falso**: nueve términos divididos entre siete dejan
**todas las divergencias un 29 % infladas**, el umbral de 0,5 pasaría muchas
más señales, y **nada fallaría**.

📌 Comprobado leyendo el código, con un detalle que se confunde solo: `dif` usa
la escala **RAW** (`raw[b] - raw[q]`), no el `esc` de 0-10. Así que la
compresión min-max que traerían dos divisas nuevas **no** afectaría a `dif` —
pero el `/ 7` sí.

⚠️ O sea que esto no es «dos filas más»: es **otra app**, y tendría que medirse
desde cero con su listón escrito antes, como todo lo demás.

## Y el prior tampoco invita, medido el 2026-10-13

**Cuatro de seis emergentes NO se mueven más** que los pares que las apps ya
tienen (USD/MXN 0,49 % al día contra 0,54 % de la mediana de Swing; USD/TRY
0,22 %, la mitad, y es el del spread más caro del mercado minorista). Sin
movimiento extra que lo compense, un spread emergente no tiene de dónde salir.

## Lo que se construyó y se deshizo, por si alguien lo retoma

Llegó a haber una versión que los metía **solo en el puente de MT5** —sin
tocar ninguna señal— para acumular su spread real en `spreads/<fecha>.jsonl`,
con una tercera lista `EN_OBSERVACION` en el bloque 7 de `prueba-mt5.mjs` para
que «sobra un par» siguiera siendo un fallo. Se descartó por dos razones y
ninguna es técnica:

1. **No funcionaba sin trabajo de Néstor**: MT5 solo entrega precio de los
   símbolos que están en su Observación del Mercado, así que sin ese paso suyo
   el puente los salta y no se acumula ni una muestra.
2. **El premio es pequeño** (ver el prior) y él no veía para qué servía. Pedirle
   trabajo manual para medir algo cuyo pronóstico es malo es justo lo que ya
   quedó escrito el 2026-09-08 que no hay que hacer.

## 📌 Y el `grep` con la palabra equivocada, por CUARTA vez

Al comprobar que esa prueba mordía conté los fallos con `grep -i "MAL"`. Salió
**0** con el daño puesto, y encima cazó la palabra «no**rmal**» de otra línea.
El marcador de ese guion es **`FALLA`**: la prueba mordía perfectamente, 2 y 2.

Hermano del `grep borrar` del 2026-09-14, del `grep FALLA` del 2026-09-15 y del
`grep MAL` del 2026-09-29. **Lo único que salvó esto es que el daño SÍ se
verificó en el archivo antes de sacar conclusiones.**

## 📌 La lección de trato, que es la que más vale de este día

Le expliqué el mecanismo (`CCY`, el `/ 7`, la escala RAW) a alguien que **no
programa**, y la respuesta fue «no entiendo muy bien a qué te refieres». Eso no
es que no se entienda el código: es que **la pregunta que había que ponerle
delante no era «cómo funciona» sino «qué ganas y qué pierdes»**, y en una tabla
de dos columnas.

Y el final correcto lo puso él: ante la duda, **no lo hagas**. Un cambio que no
se entiende no se aprueba, y eso es una buena regla, no una falta de
conocimiento.

## El documento de precios, corregido el mismo día

https://claude.ai/artifact/F6nS6fKu17vpCuhDrJByZk — se añadió la línea de los 14
pares que pidió (con el corte medido +0,073 contra −0,142, y que las 28 filas de
KairosBias son 8 scores combinados) y se arreglaron **tres cosas que ya eran
falsas**: la estacionalidad seguía marcada «no está» en dos sitios, el precio de
KairosBias no es «$29 y ya» (nivel gratis + $29 Pro + $19 fundador para los 10
primeros + 30 días sin tarjeta), y no dan señales ni publican acierto — se
declaran «herramienta analítica, no un servicio de señales».

⚠️ **El precio recomendado NO se cambió.** Eso lo decide Néstor, y mi propia
revisión salió debilitada por el hallazgo del nivel gratis: ya hacen $19 de
fundador y dan más prueba gratis (30 días) que la que yo había propuesto (14).

---

# Qué es esta app y qué NO es: el aviso, y el modelo de negocio (2026-10-26)

Néstor lo pidió con sus palabras, y son las que mandan sobre todo lo demás:

> mis apps no venden, por ahora, señales para copiar, y eso quiero que las apps
> lo dejen bien claro. las señales que se ven allí sencillamente son pruebas o
> experimentos que los usuarios pueden ver que funciona o no mientras ellas
> recopilan información […] **ellos solo pueden ver cómo evolucionan esas
> pruebas pero nunca, jamás deberían verlas como señales para copiar**

> al llegar a sus 150 operaciones en el tiempo **YO decido** si seguir midiendo
> o cambiar a otros experimentos

> las apps solo serían como de **información necesaria para ahorrar tiempo** en
> los análisis y tomar decisiones oportunas al momento de operar

Y el límite que define el trabajo: **«quiero que todo esté tal cual como están
las apps, solo el aviso»**.

```
src/components/QueEsEstaApp.jsx   la tarjeta                    GEMELO (69)
src/lib/i18n/textos/*.js          11 claves `queEs.*` × 13      × 2 apps
scripts/prueba-sombra.mjs         bloque 10 (Swing) / 10 (Intradía)   PRIMO
```

⚠️ **NO CAMBIA NADA DE CÓMO FUNCIONAN LAS APPS.** Ni una señal, ni un umbral,
ni el aviso al celular. Es texto. Swing sigue en −0,040 por unidad de riesgo e
Intradía en −0,13.

## El hueco que tapa, que no era obvio

El aviso ya existía **por regla**: `AvisoSombra` debajo de cada porcentaje y
`sombraSenales.aviso` encima de la lista. Los dos dicen que ESA regla todavía
no se puede creer. Lo que no había en ninguna parte es **qué es la app entera,
qué pasa cuando un experimento termina y quién decide** — y un aviso suelto por
regla se puede leer como «ésta todavía no, las otras sí».

Va **lo primero de la pestaña Barrido**, antes incluso de los avisos de datos:
aquéllos son del día, éste es de qué es la app y se lee una vez.

## Las decisiones que no hay que ablandar

⚠️⚠️ **DICE «SI ALGUNO PASA SU LISTÓN», NUNCA «CUANDO».** Van **nueve familias
medidas y nueve que no pasan**, y el registro real va en contra de los
backtests (la reversión mide 54 % en cinco años y va al 39 % real). Escribir
«cuando alguno pase» prometería un resultado que puede no existir, justo en la
pantalla cuyo único argumento es no afirmar más de lo que se puede demostrar.
Hay comprobación que falla si aparece el «cuando».

⚠️ **EL LISTÓN SE LEE, NO SE ESCRIBE.** El 150 sale de `OPS_PARA_CREER`. Es
`medicion.queSignifica` otra vez, que dijo «55 %» durante meses en los 13
idiomas porque estaba a mano. La comprobación exige que el componente importe
la constante Y que no lleve el número escrito en el código (ignorando los
comentarios, donde explicarlo es documentación y no un duplicado).

⚠️ **NO NOMBRA NINGUNA REGLA, NINGÚN PAR NI NINGÚN UMBRAL**, y por eso puede
ser GEMELO: lo que dice vale igual con velas diarias que con velas de una hora.
Meter ahí el nombre de un experimento sería una divergencia esperando a
ocurrir.

⚠️ **LA FRASE QUE DECIDE VA EN `avance`, O SEA VISIBLE CON LA TARJETA
CERRADA.** Un aviso que solo aparece al abrir una tarjeta plegada no es un
aviso: es una nota al pie. Lo demás sí va dentro, porque es la explicación.

## 📌 El modelo de negocio, guardado tal cual porque va a la página de venta

Es la primera vez que queda escrito, y cambia lo que la landing puede decir:

| | |
|---|---|
| qué se vende HOY | **información que ahorra tiempo de análisis**, no señales |
| qué son las señales en pantalla | **experimentos en curso**, visibles para acompañarlos |
| cuándo termina un experimento | al llegar a **150 operaciones reales** |
| quién decide entonces | **Néstor**: seguir midiendo, cambiar de experimento o, si el resultado es bueno, darlo como señal |
| si el resultado es malo | **también se informa** |
| qué gana el suscriptor | el **privilegio de acompañar las mediciones desde dentro**, viendo los mismos números el mismo día |
| si alguno pasa su listón | esas señales **gratis unas semanas** para quien esté suscrito en ese momento, y **después sube el precio** de la suscripción |

⚠️ Lo de «gratis unas semanas y después el incremento» es **suyo y literal**.
Y la honestidad que va pegada: hoy ningún experimento ha pasado, y **puede que
ninguno pase** — eso también es un resultado y se cuenta igual.

## El texto, para suscriptores (la DUODÉCIMA de la serie)

Va con las once del mismo tipo —el volumen, TradingView, la correlación, el
swap, la actividad, el margen de error, Historial contra Diario, las apps
contra el mercado, el oro, la rejilla y la estacionalidad— y es la **única que
está dentro de la app**, no solo en la página:

> **Qué es esta app, y qué no es.**
>
> Nada de lo que ves aquí es una señal para copiar: son experimentos en marcha,
> y la app te enseña cuánto les falta para que su número signifique algo.
>
> Esta app es INFORMACIÓN. Reúne en un sitio lo que de otro modo te llevaría
> una hora de mirar gráficos: qué divisas están fuertes y cuáles débiles, qué
> noticias vienen, cuánto cuesta abrir una operación y cuánto mantenerla, qué
> pares se mueven juntos.
>
> La dirección, el Stop-loss y el Take-profit que ves en pantalla son
> EXPERIMENTOS: reglas armadas con ciertas medidas e indicadores, que la app
> anota cada día y resuelve con precios reales para saber si funcionan o no.
> Están ahí para que veas cómo evolucionan, no para copiarlas.
>
> Cada experimento tiene que llegar a 150 operaciones reales antes de que su
> resultado signifique algo. Con menos, un número alto y un número bajo son el
> mismo número — y eso lo dice la aritmética, no una opinión.
>
> Cuando un experimento llega a esas operaciones, quien decide es el
> desarrollador de la app: seguir midiéndolo, cambiar a otros experimentos o,
> si el resultado es bueno, empezar a darlo como señal. Si el resultado es
> malo, también se informa.
>
> Mientras tanto tienes el privilegio de acompañar las mediciones desde dentro:
> ves los mismos números que ve el desarrollador, con sus aciertos y sus
> fallos, el mismo día. Y **si** alguno pasa su listón, quien esté suscrito en
> ese momento tendrá esas señales gratis durante unas semanas antes de que suba
> el precio de la suscripción.
>
> Y puede que ninguno lo pase. Eso también es un resultado y se cuenta igual:
> esta app enseña sus propios números aunque salgan malos.
>
> Nada de esto es asesoría financiera. Operar en Forex tiene riesgo alto y
> puedes perder tu dinero. Las decisiones son tuyas.

📌 **Por qué esto vende, igual que las once anteriores:** el sector entero vende
«señales que ganan». Esta app dice en su primera pantalla que lo que enseña
todavía no vale para copiar, y pone al lado el número que falta para que valga.
Quien lo lea y aun así se suscriba, se suscribe sabiendo exactamente qué compra
— y ésa es la única clase de suscriptor que no se va a sentir engañado.

## 📌 Dos tropiezos míos en el banco de navegador, ninguno en la app

Van diez u once veces en el proyecto:

1. **`document.querySelector('button')` midió la cabecera ENTERA.** En
   `TarjetaPlegable` el botón es toda la cabecera y la pastilla va dentro, así
   que salió «fondo transparente» y la comprobación de «va rellena cuando está
   cerrada» falló sobre una app correcta. **Ya estaba escrito en esta memoria**
   del 2026-10-20 y lo repetí igual. La pastilla es la última hoja `span` de esa
   cabecera.
2. **Un 404 de `/favicon.ico`** que pide Chromium solo y que mi servidor de
   pruebas no tenía: ensuciaba la comprobación de «cero errores de consola» con
   algo que no es de la app. Ahora se contesta vacío.

## Cómo se verificó

Lint **contado contra `main`** (7 en Swing y 8 en Intradía: los mismos), build,
y **todas** las pruebas sin internet en los dos repos (45 de 46 y 34 de 35;
solo falla `prueba-aviso-real`, que pide el secreto VAPID y manda un aviso de
verdad). Los **69 gemelos** idénticos.

**Comprobado que las comprobaciones nuevas MUERDEN**, con el daño verificado en
el archivo antes de darlo por bueno: escribir el 150 a mano tumba 1 · poner
«cuando alguno pase» tumba 1 · dejar la tarjeta sin enchufar tumba 1 ·
convertir `liston` en texto tumba 1 aquí y **13 en `prueba-idiomas`**.

Y en **Chromium a 390 px**, en español y en árabe, cerrada y abierta: la frase
decisiva se lee **sin tocar nada**, la pastilla va rellena del acento de cada
app (cian en Swing, **dorado en Intradía**) y hueca al abrir, los 7 párrafos
heredan `rtl` en árabe con el 150 y `Stop-loss` leyéndose bien dentro de la
frase, cero desplazamiento lateral y cero errores de consola.

## ⚠️ Lo que queda pendiente, y es lo que él pidió guardar esto PARA

**La página de venta**, con dos partes que todavía no existen:

1. **Cada característica y bondad de las DOS apps**, descrita una por una. El
   material está repartido por este archivo (las doce explicaciones para
   suscriptores, la tabla contra TradingView, la de los competidores) y **nunca
   se ha juntado**.
2. **Un tutorial con imágenes** explicando cada cosa que tienen las apps, para
   que el suscriptor sepa exactamente qué compra.

⚠️ Y lo que la landing **no puede decir**, que sigue igual que el 2026-08-24:
ningún número de acierto verificado, ninguna promesa de señales, y la hora de
envío confirmada con él antes de prometerla.

---

# Compresión, rango y Fibonacci (2026-10-27). Y lo que ya existía sin verse

Néstor pidió **«patrones de gráfico (triángulos, canales, cuñas, Fibonacci)»**
y, tras explicarle qué de esa lista se puede medir de verdad, dijo **«arranca
con las dos»** —la tarjeta y la medición— **«pero ya sabes que toda medición o
prueba debe verse en las apps»**.

⚠️ **NO CAMBIA NI UNA SEÑAL.** Swing sigue en −0,040 por unidad de riesgo e
Intradía en −0,13.

## ⚠️⚠️ LO PRIMERO: EN INTRADÍA YA EXISTÍA, NO SE VEÍA, Y **DECIDE SEÑALES**

Antes de escribir una línea se buscó en el repositorio, y apareció esto:

| | Swing | Intradía |
|---|---|---|
| compresión calculada | ❌ no existía | ✅ `atrAbs / atrMedio(12)`, desde meses atrás |
| publicada en `barrido.json` | ❌ | ✅ |
| se ve en pantalla | ❌ | ❌ **llegaba a la nada** |
| **decide señales** | — | ✅ **SÍ**, las de rango (`COMPRESION_MIN = 0.75`) |
| medida | ❌ | ⚠️ hay fila en `backtest.mjs`, **sin resultado escrito** |

O sea que allí no era información: era **un filtro encendido del que no hay
ningún número**. Es la quinta vez que se va a construir algo que ya existía (el
puente de MT5, el comparador de diccionarios, la prueba del barrido publicado,
el botón de borrar), y aquí ni siquiera hacía falta leer código: bastaba
`grep compresion`.

📌 Por eso `src/lib/compresion.js` usa **LA MISMA fórmula** que ya corría allí y
no una nueva. Dos definiciones con el mismo nombre serían la etiqueta
equivocada de siempre, **con el agravante de que una de las dos ya mueve
señales de verdad**.

## Qué entró de la lista, y el motivo medido de lo que no

| | | por qué |
|---|---|---|
| compresión | ✅ | el stop sale del ATR |
| posición en el rango | ✅ | sale de los extremos que ya viajan |
| Fibonacci | ⚠️ solo NIVELES | sin flechas, sin color, sin objetivo |
| **triángulos, cuñas, canales** | ❌ | **el NFX-LSS ES reconocimiento de patrones** y midió −0,08 / −0,14 / −0,16, y su barrido de liquidez marcó las señales **PEORES** (197 ops a −0,08 con él contra 595 a +0,05 sin él) |

📌 Y hay un motivo extra para los patrones con nombre: **«triángulo ascendente»
lleva la dirección DENTRO del nombre.** Es el error del código de divisa en rojo
del calendario — afirmar hacia dónde va el precio sin que ningún dato lo diga.

## ⚠️ POR QUÉ LA COMPRESIÓN NO ES UN ADORNO, en una línea

**El stop sale del ATR.** Un par estrechado tiene el ATR bajo, así que el stop
sale más corto de lo normal para ese par — y el coste de entrar, fijo en pips,
pesa más sobre un stop corto. Precedente con fecha: el 2026-08-09 los stops
salían de **12 pips en USD/CAD**, un par que se mueve 40 en un día tranquilo.

## El listón, escrito ANTES (`preregistro-compresion.mjs`, 2026-10-27)

Con la hipótesis **y su mecanismo**: comprimido medirá PEOR, y **no por
dirección** sino porque el spread pesa más sobre un stop corto.

⚠️⚠️ **Y EL CRITERIO QUE DECIDE QUÉ SIGNIFICA EL RESULTADO ES LA COLUMNA SIN
COSTES:**

- si la diferencia **desaparece** sin costes → era el peaje. Solo autoriza una
  **advertencia** en pantalla sobre el stop, nunca un filtro;
- si **sobrevive** → entonces la compresión dice algo que no es el peaje, y eso
  sería candidato a filtro **con su propio listón**, no con éste.

Es el criterio que salvó la lectura del H4 del NFX-LSS: allí la app en M15
perdía el doble que en H1 **acertando exactamente igual**, o sea que la
diferencia era el peaje y no la dirección. Sin esa columna las dos cosas se
leen igual.

## ⚠️ LOS CORTES DE LA ETIQUETA NO ESTÁN MEDIDOS, y se dice por qué

La única distribución disponible al escribirlo eran **los 14 pares del barrido
de HOY**, y catorce números del mismo instante **comparten el mercado entre sí**:
no son una distribución, son un punto. Así que los cortes están elegidos a mano
y **la pantalla enseña SIEMPRE el número al lado** — la palabra orienta, el
número es el dato.

`medir-compresion.mjs` imprime los percentiles sobre todo el periodo justo para
poder fijarlos con datos en la siguiente vuelta. **Nunca al revés.**

⚠️ Y son PRIMOS, con un motivo estructural medido: en Intradía `atrWilder`
tiene **ventana DURA de 60 velas**, así que el ATR «de antes» solapa 48 con el
de ahora y el cociente se mueve mucho menos — los 18 pares reales caían entre
**0,88 y 1,12**. En Swing recorre la serie ENTERA y el rango es más ancho.

## ⚠️⚠️ TRES DEFECTOS QUE SOLO SALIERON MIRANDO LA CAPTURA

Ninguno lo veían el build, el lint ni las 50 pruebas.

**1. «lleva 1 vela estrecha» salía en los CATORCE pares.** No era el mercado: la
última vela del barrido es la del día **EN CURSO**, que va a medias, así que su
rango es corto casi siempre. **Un dato bien calculado describiendo otra cosa de
la que decía describir**, que es la familia que este archivo colecciona. Ahora
se cuenta sin esa vela, y el banco de navegador lleva la comprobación que lo
habría cazado: *si los 14 pares dicen lo mismo, no está midiendo el mercado*.

**2. El pie de Intradía hablaba de «los niveles»** en una tarjeta que **no
dibuja ninguno** — se copió de la hermana, que sí los tiene. «Al cambiar algo,
mirar también quién lo NOMBRA», otra vez.

**3. Con el tope de barra de la hermana (2), las 18 barras de Intradía salían
idénticas.** Una barra que se ve igual en todas las filas no informa de nada.
`TOPE_BARRA_COMPRESION` pasa a ser PRIMO (Swing 2, Intradía 1,3).

## 📌 Y los guardianes del repositorio saltaron TRES veces, solos

| guardián | qué cazó |
|---|---|
| `prueba-rejilla-limpia` | el guion nuevo pedía velas **sin decidir su rejilla** |
| `prueba-umbral` | **un error MÍO**: el humo escribía el `0.5` del umbral de fuerza **a mano** |
| `prueba-gemelos` | `Compresion.jsx` existía en las dos apps **sin clasificar** |

El segundo es el que más vale: es el fallo del 2026-10-12 (el umbral que decide
TODAS las señales, copiado en nueve guiones) **en pequeño, cometido por mí el
día de escribirlo**. Van cuatro veces que un guardián de este repositorio hace
su trabajo sobre algo recién añadido.

## 📌 Y un humo viejo del scratchpad con la forma EQUIVOCADA

Había un `humo-cruces.mjs` de una tarea anterior que construía
`rangosPar[par] = { highs, lows }`. La forma real, comprobada en `velas.mjs` y
no supuesta, es **`rangosPar[fecha][par] = { h, l }`**. Con la forma mal,
`marketCalc` cae al `?? closes[i]` y **mide sobre cierres llamándolo rangos**.
No se copió. **Un banco de pruebas que uno no escribió se lee antes de reusarlo.**

## Lo que queda pendiente, y por qué

⚠️ **La medición NO se ha lanzado.** Un workflow nuevo **no se puede despachar
desde una rama**: GitHub solo deja lanzar a mano los que ya existen en la rama
por defecto (404). Ya estaba escrito del 2026-10-21 con la sonda de
volatilidad. Se lanza **en cuanto se fusione** — 14 créditos, solo lectura.

⚠️ **Y por eso la tarjeta NO lleva ningún número de backtest.** El requisito de
Néstor —«toda medición debe verse en las apps»— se cumple con la advertencia
aritmética, que es cierta sin medir. El número medido se añade después y
**LEYÉNDOLO**, como hace `medicion.js`: escribirlo antes de tenerlo sería
inventarlo, y escribirlo a mano es lo que dejó `medicion.queSignifica`
diciendo «55 %» durante meses.

⚠️ **Y falta medir el filtro de compresión de Intradía**, que lleva meses
decidiendo señales de rango sin un número. La fila ya existe en su
`backtest.mjs`; solo hay que correrlo.

---

# La compresión NO pasa el listón (2026-10-27). Y mi mecanismo era FALSO

Lanzada en cuanto se fusionó el PR #135. 1.337 días de mercado (2021-09-07 a
2026-10-27), 2.496 señales, vara neutra 1:1, spread por par, 14 créditos.

**Veredicto calculado por `juzgar()`: ❌ NO PASA, falla 2 criterios.**

| montón | ops | acierto | por 1R | 1ª mit | 2ª mit |
|---|---:|---:|---:|---:|---:|
| **COMPRIMIDO (< 0,8)** | **47** | 45 % ±14 | **−0,121** | −0,240 | −0,048 |
| en medio (banda muerta) | 1.276 | 47 % ±3 | −0,080 | −0,107 | −0,052 |
| **EXPANDIDO (> 1)** | 1.154 | 51 % ±3 | **+0,005** | +0,026 | −0,020 |
| *TODAS juntas (la app)* | *2.477* | *49 % ±2* | *−0,041* | −0,045 | −0,037 |

Los dos que fallan: **el montón comprimido tiene 47 operaciones y hacen falta
150**, y **los márgenes SE SOLAPAN** (6,4 puntos de diferencia contra ±17,2
sumados). Con eso no se distingue nada, y el listón lo dice sin que nadie
argumente.

## ⚠️⚠️ EL MECANISMO QUE ESCRIBÍ ANTES ERA FALSO. EL DUODÉCIMO

La hipótesis, escrita en `preregistro-compresion.mjs` con fecha anterior a la
corrida, decía: el comprimido medirá peor **y no por dirección** sino porque
*«el stop sale del ATR, así que con el ATR bajo el stop queda estrecho y el
spread, fijo en pips, pesa más»*.

**El stop mediano de cada montón, que el propio informe imprime:**

| montón | stop mediano |
|---|---:|
| **COMPRIMIDO** | **146,5 pips** |
| en medio | 123 pips |
| EXPANDIDO | 130 pips |

**El comprimido tiene el stop MÁS LARGO de los tres, no el más corto.** O sea
lo contrario exacto de lo que predije.

📌 **Y la razón, mirando la fórmula y no de memoria:** el stop es
`lo10 − 0,5 × ATR`, así que lo manda **la distancia al mínimo de 10 días**, no
el ATR — el ATR es solo medio cojín encima (el 16,6 % del stop, medido el
2026-09-30). Y la compresión no mide si el par se mueve poco: mide si su ATR
**se ha encogido ÚLTIMAMENTE**. Un par cuyo ATR acaba de encogerse es
típicamente uno que **se movió mucho y luego se calmó**, así que su mínimo de
10 días quedó LEJOS. Las dos cosas van juntas por construcción.

⚠️ Es el **duodécimo** mecanismo convincente de este proyecto que resulta falso
al medirlo, y el agravante de este es que el razonamiento usaba un número de
este mismo archivo (el cojín del 16,6 %) **que lo desmentía si se leía
entero**: si el ATR es el 16,6 % del stop, el otro 83,4 % es `lo10`, y era ahí
donde había que mirar.

📌 Lo que salvó la medición es que el informe **imprime el stop mediano de cada
montón** — se puso justo para «ver el mecanismo», y lo que enseñó fue que el
mecanismo no existe. Un informe que solo diera el resultado habría dejado la
hipótesis en pie, con el número a favor y la explicación equivocada.

## La otra lectura, que el listón también fijó antes

**La brecha SIN COSTES sobrevive: +0,129 contra un umbral de 0,02.** O sea que
la diferencia **no es el peaje** — con el peaje quitado sigue ahí. Eso, según el
criterio escrito antes, la haría **candidata a FILTRO con su propio listón**…
salvo que **el montón tiene 47 operaciones**, así que no hay nada que perseguir
todavía. Las dos mitades de la lectura van juntas o no dicen nada.

## ⚠️ El montón expandido mide positivo, y NO es un hallazgo

1.154 operaciones, 51 %, **+0,005 con costes y +0,023 sin ellos**. Suena a
descubrimiento y no lo es: **no gana en las dos mitades** (+0,026 y **−0,020**),
que es el criterio que distingue una ventaja de un reparto afortunado. No
pasaría ningún listón de este proyecto, y sigue en pie lo de siempre — **esto es
un DIAGNÓSTICO: parte las señales que ya existen, no enciende ninguna.**

## ⚠️⚠️ LO QUE SÍ CAMBIA: los cortes de la tarjeta están MAL CALIBRADOS

Para esto se imprimió la distribución, y es lo único accionable del día:

```
n=2496  mín 0.45  p10 0.87  p25 0.92  mediana 0.99  p75 1.06  p90 1.17  máx 12.64
```

**La compresión real es MUCHO más estrecha de lo que supuse.** Contra los cortes
que la tarjeta usa hoy (`muy: 0,75 · algo: 0,9 · ancho: 1,25`):

| etiqueta | corte de hoy | dónde cae de verdad |
|---|---:|---|
| «muy apretado» | < 0,75 | **por debajo del p10 (0,87)** — casi nunca sale |
| «algo apretado» | < 0,9 | ~p10-p15 |
| «ancho» | > 1,25 | **por encima del p90 (1,17)** — casi nunca sale |

O sea que **dos de las cuatro etiquetas son prácticamente decorativas**: un par
casi nunca llega a merecerlas. Los cortes se eligieron a mano a propósito —
quedó escrito que la única distribución disponible eran los 14 pares de un día,
que *«no son una distribución, son un punto»*— y ahora hay 2.496 observaciones
para fijarlos.

⚠️ **Fijarlos es un cambio de lo que Néstor VE**, así que no se toca sin que lo
apruebe. Y cuando se toque: por **percentiles de esta distribución**, no por
números redondos.

⚠️ **Y los de Intradía NO se copian de aquí.** Allí el rango real medido va de
**0,88 a 1,12** (su `atrWilder` tiene ventana dura de 60 velas y el ATR «de
antes» solapa 48), así que necesita su propia corrida. Esa app tiene la fila en
su `backtest.mjs` y sigue sin correrse.

## ⚠️ Lo que esto NO autoriza, pase lo que pase

- tocar **ninguna señal** de ninguna de las dos apps, ni un umbral, ni el aviso
  al celular;
- tocar **`COMPRESION_MIN` de Intradía**, que es el único sitio del proyecto
  donde la compresión YA decide algo (las señales de rango) **y sigue sin tener
  un solo número medido**;
- aflojar un criterio al ver el resultado — el listón es del 2026-10-27 y la
  corrida es de ese mismo día, unas horas después;
- leer un montón de 47 operaciones como un diagnóstico.

---

# Los cortes de la etiqueta de compresión, calibrados con los datos (2026-10-30)

Era lo único accionable que dejó la medición del 2026-10-27, y Néstor lo
aprobó: **«si ajusta lo que tienes que ajustar y fusiona»**.

⚠️ **NO CAMBIA NI UNA SEÑAL.** Cambia la PALABRA que sale al lado de cada par.
Swing sigue midiendo −0,040/−0,041 por unidad de riesgo con la vara neutra, y
la compresión sigue sin decidir nada en esta app.

## El defecto, con los números delante

Los cortes eran fracciones redondas elegidas a mano (`0,75 · 0,9 · 1,25`) y la
medición destapó que la compresión real es **mucho más estrecha** de lo que
supuse — 2.496 observaciones sobre 1.337 días:

```
mín 0,45 · p10 0,87 · p25 0,92 · mediana 0,99 · p75 1,06 · p90 1,17 · máx 12,64
```

Así que **dos de las cuatro etiquetas eran decorativas**: «muy apretado» pedía
bajar de 0,75 —por debajo del p10— y «más suelto» pedía pasar de 1,25, por
encima del p90. Un par casi nunca llegaba a merecerlas.

**Ahora son percentiles: p10 · p25 · p90** (`0,87 · 0,92 · 1,17`), o sea ~10 %
«muy apretado», ~15 % «algo», ~65 % normal y ~10 % «más suelto». La palabra
dice **qué tan raro es el valor**, no qué hacer con él.

📌 **Comprobado en el barrido REAL de producción del 2026-10-30, no afirmado.**
Los 14 valores de hoy van de 0,84 a 1,14, y las etiquetas salen así:

| | «muy» | «algo» | normal | «ancho» |
|---|---:|---:|---:|---:|
| cortes viejos | **0** | 3 | 11 | 0 |
| cortes nuevos | **2** | 3 | 9 | 0 |

Con los viejos, los dos pares más estrechos del día (0,84 y 0,86) salían como
«normal» igual que uno a 0,97.

## Y la barra bajó de 2 a 1,5, por el mismo motivo medido

Con el tope en 2, el tramo donde de verdad vive el dato (p10→p90) ocupaba del
**43 % al 59 %** de la barra: catorce barras casi iguales. Es el defecto que la
app hermana ya tuvo y se arregló bajando su tope a 1,3 — aquí 1,5 porque el
rango es algo más ancho. Lo que pase de 1,5 se queda tope a propósito: por
encima del p90 el detalle lo aportan la etiqueta y el número, no la barra.

## ⚠️ El guardián: que los cortes y la distribución no se separen en silencio

`prueba-marketcalc.mjs` bloque 8 (PRIMO — los umbrales son de cada app). **Lee
los percentiles de la línea escrita en el comentario de `marketCalc.js`** y
exige que los tres cortes coincidan con ellos. Si alguien mueve un corte y no
toca esa línea, o al revés, falla y dice cuál.

📌 Aquí el número **no se puede hacer que se LEA solo** —la medición es una
corrida a mano de 14 créditos—, así que lo que se exige es que el texto que lo
justifica y el código no puedan divergir. Es el fallo de las etiquetas «(hoy)»
del banco y de `medicion.queSignifica`, que dijo «55 %» durante meses.

Más la comprobación contraria —que YA NO sean los números redondos— y dos sobre
la barra: que el tramo p10→p90 ocupe más del 15 % y que el tope deje sitio por
encima del corte de «más suelto».

**Comprobado que MUERDEN**, con el daño verificado en el archivo antes de darlo
por bueno: devolver los cortes viejos tumba **4** · devolver el tope a 2 tumba
**1** (y el tramo cae justo al 15 %, que es el borde).

## El texto que nombraba lo viejo, en los 13 idiomas

`compr.pie` decía «las palabras salen de cortes elegidos a mano, **sin
medir**». Era verdad el 27 y falso el 30. Ahora dice que salen de los
percentiles de la distribución medida —el 10 % más estrecho y el 10 % más
ancho—, y que el número va al lado porque la palabra orienta y el número es el
dato. Es **«al cambiar algo, mirar también quién lo NOMBRA»**, aplicado en el
mismo commit que lo cambia.

⚠️ El `pie` de Intradía **no se tocó**: allí la compresión DECIDE señales de
rango y su texto lo rotula. Y sus cortes siguen sin medir — su rango real va de
**0,88 a 1,12** y necesita su propia corrida.

## 📌 Mi banco de navegador se marcó a sí mismo, por séptima vez

La comprobación de dirección en árabe señaló un elemento en `rtl`… y era **el
contador de depuración del propio banco** (`pares: 14`), no la app. Acotada a lo
que no es scaffolding. Van siete u ocho veces que una comprobación mía sale
demasiado burda — y como siempre, lo que la delató fue leer QUÉ había cazado en
vez de creerle al número.

## Cómo se verificó

Lint **contado contra `main`** (7 avisos, los mismos), build, las **48 pruebas**
sin internet (solo fallan `prueba-aviso-real`, que pide el secreto VAPID, y
`prueba-gemelos` sin la ruta de la hermana) y los **71 gemelos idénticos** con
el clon hermano comprobado en `origin/main`.

Y en **Chromium a 390 px**, banco **pasando por el hook** con el `barrido.json`
real de producción, en español y árabe: tres etiquetas distintas en los 14
pares, 13 anchos de barra distintos de 14, ningún dato en verde ni en rojo,
cero hojas de datos en `rtl`, cero desplazamiento lateral y cero errores de
consola.

---

# La compresión de Intradía, medida (2026-10-30). Y mi motivo era FALSO al revés

Néstor lo pidió citando lo que había quedado escrito horas antes al calibrar
Swing: *«los cortes de Intradía no los toqué, y a propósito: allí este número
SÍ decide señales (las de rango) y su rango real es distinto — necesita su
propia medición, que sigue pendiente»*.

⚠️ **NO CAMBIA NI UNA SEÑAL de ninguna de las dos apps.** Intradía sigue en
−0,13 por unidad de riesgo y Swing en −0,04.

```
app/scripts/medir-compresion.mjs        PRIMO (su gemelo de nombre mide otra cosa)
app/scripts/lib/compresion-dist.mjs     las cuentas, probables sin red
app/scripts/prueba-compresion-dist.mjs  30 comprobaciones sin internet
.github/workflows/compresion.yml        solo a mano, permiso de LECTURA, 7 créditos
```

## La distribución, 25.380 observaciones (18 pares × 1.410 velas H1)

```
mín 0,46 · p10 0,67 · p25 0,82 · mediana 0,97 · p75 1,17 · p90 1,48 · máx 9,79
```

## ⚠️⚠️ EL COMENTARIO QUE LA JUSTIFICABA ERA FALSO, Y AL REVÉS

Decía que aquí el cociente «se mueve MUCHO MENOS» que en Swing, razonando que
`atrWilder` tiene ventana DURA de 60 velas y el ATR «de antes» solapa 48 con el
de ahora. Suena estructural y usa un hecho verdadero.

**Comprobado en el código de las dos apps: en Swing `atrWilder` recorre la
SERIE ENTERA**, así que allí el solape es casi total y el cociente se mueve
mucho menos. El de Intradía es **2,7 veces más ancho**:

| | p10 | mediana | p90 | ancho p10→p90 |
|---|---:|---:|---:|---:|
| Swing | 0,87 | 0,99 | 1,17 | **0,30** |
| **Intradía** | **0,67** | **0,97** | **1,48** | **0,81** |

📌 El razonamiento partía de un hecho real y sacaba la conclusión contraria por
no mirar el otro lado de la comparación. **Un mecanismo que usa un dato
verdadero no es por eso un resultado.**

**Efecto en pantalla:** con los cortes viejos (0,85 · 0,93 · 1,1) la tarjeta
repartía **30 % «muy apretado»** · 13 % «algo» · 25 % «normal» · 33 % «más
suelto». La palabra que debía ser rara salía en uno de cada tres pares. Es el
mismo defecto de Swing **por el lado contrario**: allí dos etiquetas casi no
salían nunca, aquí dos salían casi siempre.

Ahora son percentiles (p10 · p25 · p90 → 0,67 · 0,82 · 1,48) y el tope de la
barra sube de 1,3 a **1,8**, porque con 1,3 más del 10 % de las lecturas salía
con la barra llena.

⚠️ El guardián (`prueba-compresion-dist.mjs` bloque 7) **lee los percentiles de
la línea escrita en el comentario** y exige que los tres cortes coincidan.
Muerde: devolver los viejos tumba 5.

## ⚠️ El filtro que SÍ decide: cuánto filtra, y si ayuda

`COMPRESION_MIN = 0.75` es el **único sitio del proyecto donde la compresión
decide una señal** (`clasificarRango`), y llevaba meses sin un número.

**Cuánto filtra:** el **16,72 %** de las observaciones cae por debajo de 0,75
(los que más lo tocan: GBP/USD 21 %, USD/JPY 20 %, EUR/GBP 20 %). No es un
adorno.

**Si ayuda** — del banco de pruebas, 5.000 velas H1, vara neutra, con spread:

| versión | ops | acierto | pips | por 1R |
|---|---:|---:|---:|---:|
| como está hoy | 7.563 | 49 % | −10.657 | **−0,02** |
| **sin el filtro de compresión** | 7.934 | 49 % | −11.335 | **−0,02** |

**Quita 371 señales (el 4,7 %) y el resultado por operación no se mueve ni una
centésima.** Los pips totales empeoran solo porque hay más operaciones.

⚠️ **Décima familia de filtros medida en este proyecto y décima que no aporta
nada.** El patrón lleva meses siendo el mismo: **en estas apps los filtros no
funcionan**; lo único que ha medido positivo son reglas de ENTRADA distintas.

⚠️ **Esto NO autoriza apagarlo.** Apagarlo cambia lo que la app propone, así
que iría al banco con su propio listón escrito antes — y el número dice que no
cambiaría nada, o sea que tampoco hay premio. Queda medido y escrito, que es lo
que faltaba.

## ⚠️⚠️ EL FALLO QUE COSTÓ 7 CRÉDITOS, Y LO PEOR NO FUE EL FALLO

La primera versión del guion falló en producción:

```
const L = fechas.length - 1
TypeError: Cannot read properties of undefined (reading 'length')
```

`obtenerVelas` de Intradía devuelve `{ barras, rates, rangos }`; yo lo escribí
con `{ fechas, rates, rangosPar }`, que son **los de Swing**. Es la regla de
siempre —lo de una app no vale en la otra— por una cara nueva: **no era un
número prestado, era un NOMBRE prestado.**

📌 **Y la prueba de humo lo CONFIRMÓ**, porque el mercado inventado lo había
escrito yo con los mismos nombres equivocados. «Antes de creerse un resultado,
comprobar que el banco mide lo que dice medir» con el agravante de que el banco
y el fallo tenían el mismo autor.

**El arreglo no es renombrar:** las cuentas salen a `lib/compresion-dist.mjs` y
el bloque 1 de su prueba **lee `velas.mjs`**, saca las claves de su `return`, y
exige (a) que estén las que la librería lee, (b) que NO estén las de la app
hermana y (c) —la mitad que ata las dos puntas— **que la firma de
`distribucionDeCompresion` lea exactamente ésas**. Comprobar solo lo que
devuelve `velas.mjs` habría dejado pasar este fallo, porque el error no estaba
allí sino en quien lo leía. Muerde: devolver la lectura vieja tumba 2.

Y la FIDELIDAD pasa de afirmación a comprobación: los 18 pares dan el mismo
número que `computarBarrido` hasta el último decimal, serie entera contra
últimas 300 velas.

## 📌 Una diferencia metodológica que queda dicha, no callada

Aquí la distribución se mide sobre **un par y una vela**, que es lo que la
tarjeta enseña. **En Swing los cortes se fijaron el 2026-10-30 sobre las
SEÑALES**, que son una selección (exigen divergencia de fuerza). Las dos no
tienen por qué coincidir, y comprobarlo en Swing es trabajo aparte.

## 📌 Dos veces más la comprobación salió antes que el código

El banco de navegador exigía ver **varias etiquetas distintas HOY**, y los 18
valores de un instante comparten el mercado: hoy van de 0,91 a 1,17 y salir los
18 «Normal» es el resultado CORRECTO. Y el tercer bloque no fijaba el idioma,
así que la app caía al inglés y una comprobación en español marcaba en rojo una
app correcta. Van unas diez.

---

# Los cortes de Swing, confirmados; y el índice del dólar NO se puede tener (2026-10-30, tarde)

Néstor pidió tres cosas: **«ahora pon esos mismos cortes medidos en swing»**,
**«arranquemos con esto: DXY y un par de índices — calculas la fuerza del dólar
y no enseñas el índice del dólar»**, y **«si tú dices que por cada dólar
arriesgado es −0,02 dime si puedes calcular alguna medida o solución para pasar
de ese −0,02 a +…»**.

⚠️ **NADA DE ESTO CAMBIÓ UNA SEÑAL.** Cero archivos de `src/` tocados. Swing
sigue en −0,040/−0,041 por unidad de riesgo con la vara neutra.

## 1. «Los mismos cortes»: copiarlos habría sido el error cardinal

Los cortes de Swing **ya estaban medidos esa misma mañana** sobre su propia
distribución (p10 0,87 · p25 0,92 · p90 1,17). Copiar los de Intradía
(0,67 · 0,82 · 1,48) habría puesto en Swing una distribución ajena: allí
`atrWilder` tiene ventana **dura** de 60 velas y aquí **recorre la serie
entera**, y por eso el cociente de allá es 2,7 veces más ancho. Las etiquetas
extremas de Swing casi no habrían salido nunca.

**Lo que SÍ era portable era el MÉTODO**, y era la única pregunta que quedaba
escrita como trabajo aparte: allá se midió sobre **un par y una vela** —lo que
la tarjeta enseña— y aquí sobre las **SEÑALES**, que son una selección (exigen
divergencia de fuerza, tendencia, y los 5 mejores por lado).

### ✅ Y el resultado es que los cortes de hoy VALEN. 15.736 observaciones

Corrida del 2026-10-30, 1.338 días de mercado, ventana de producción de 215
velas:

| | n | mín | p10 | p25 | mediana | p75 | p90 | máx |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| (a) sobre las **SEÑALES** | 2.500 | 0,45 | **0,87** | **0,92** | 0,99 | 1,07 | **1,17** | 12,64 |
| (b) sobre **un par y una vela** | 15.736 | 0,45 | **0,86** | **0,91** | 0,98 | 1,06 | **1,16** | 13,48 |

**Una centésima de diferencia en cada percentil.** Y el reparto de las cuatro
etiquetas con los cortes de hoy:

| | «muy apretado» | «algo» | normal | «más suelto» |
|---|---:|---:|---:|---:|
| (a) señales | 10,3 % | 13,6 % | 66,2 % | 9,9 % |
| **(b) lo que se ve en pantalla** | **12,5 %** | **15,4 %** | **62,8 %** | **9,3 %** |

📌 **Los cortes NO se tocan**, y por una vez eso es un resultado y no una
pereza: mover un corte una centésima cambiaría lo que Néstor ve a cambio de
nada. La población que describen y la que la pantalla enseña son la misma.

⚠️ **LO QUE SÍ DEJA ABIERTO, y no se toca sin decidirlo:** el corte es UNO para
los catorce pares, y por par el reparto NO es parecido.

| par | «muy apretado» | «más suelto» |
|---|---:|---:|
| **EUR/CHF** | **21 %** | 13 % |
| **USD/JPY** | **20 %** | **16 %** |
| GBP/JPY | 19 % | 15 % |
| … | | |
| **NZD/CAD** | **6 %** | 7 % |
| AUD/USD | 7 % | 6 % |

O sea que en EUR/CHF la etiqueta «muy apretado» sale **tres veces más a menudo**
que en NZD/CAD. Unos cortes por par la harían igual de rara en todos — y
también harían la tarjeta más difícil de explicar. Es una decisión de Néstor,
no una mejora obvia.

### `lib/compresion-dist.mjs` es PRIMO, con las dos razones medidas dentro

⚠️ **LA VENTANA IMPORTA AQUÍ Y ALLÁ NO.** El `atrWilder` de Swing recorre todo
lo que recibe, así que hay que darle el **mismo tramo que el barrido de
producción**. De ahí `ventanaDeProduccion`, que **se deriva de las fechas** (300
de calendario → 215 de mercado) en vez de escribirse a mano: un 215 fijo
envejecería solo con el calendario y sin que nada falle.

⚠️ **Y EL LECTOR DE VELAS DEVUELVE OTROS NOMBRES.** Aquí
`{ fechas, rates, rangosPar }` con los rangos por **nombre de par** (esta app
pide los 14 directos); allá `{ barras, rates, rangos }` por divisa, con los
cruces derivados. Confundirlos **costó 7 créditos en producción** en Intradía,
así que el bloque 1 de la prueba exige el contrato de ESTE lector y que NO sean
los de la hermana.

La comprobación de fidelidad es **exacta** (14/14 pares idénticos a
`computarBarrido`) y lleva **la contraria al lado**: con la serie entera el
número cambia en los 14. Sin eso la ventana sería decorativa y la fidelidad
saldría por casualidad.

## 2. ⚠️⚠️ EL ÍNDICE DEL DÓLAR NO EXISTE EN EL PLAN GRATUITO. Y la trampa del oro mordió DOS VECES

Sonda primero, lector después. Y la hipótesis quedó escrita **antes de ver un
número, EN CONTRA de construir la tarjeta**: el DXY es una media ponderada de
seis pares y **cinco ya están en esta app** (EUR 57,6 % · JPY 13,6 % ·
GBP 11,9 % · CAD 9,1 % · CHF 3,6 %), así que lo más probable es que sea la
fuerza del dólar que la app ya calcula, con otro nombre.

**Nunca se llegó a medir eso**, porque la pregunta anterior salió «no»:

| símbolo | qué pasó |
|---|---|
| `DXY` | **404** — «symbol or figi parameter is missing or invalid» |
| **`DX`** | **200 con precio 10,835 → «Dynex Capital Inc.», ACCIÓN de NYSE** |
| **`USDX`** | **200 con precio 25,605 → «SGI Enhanced Core ETF»** |
| `SPX` | **404: «This symbol is available starting with the Pro or Venture plan»** |
| `IXIC` · `VIX` | 404, símbolo inválido |

📌 **`DX` y `USDX` son la trampa del oro exacta, repetida:** dos respuestas 200
con un precio perfectamente válido que NO es lo que uno pidió. Un lector que
aceptara «200 con precio» habría publicado **«índice del dólar: 10,84»** — con
su fecha y completamente falso. Las cazó mirar `type` (venía vacío) y el rango
plausible (70-130).

Y las cuatro búsquedas de `symbol_search` lo dicen por el otro lado: **de las
cuatro no salió ni UN instrumento de tipo `Index`.** «dollar index» devolvió
solo `UUP` y `UDN`, los dos ETF de Invesco; «S&P 500», ocho ETF; «volatility
index», ETF y fondos que no son el VIX; «DAX», ETF.

> **Es el mismo patrón que con el petróleo: lo único gratis son los ETF que
> SIGUEN al índice, y un ETF no es el índice** — tiene comisión, se desvía y
> cierra cuando cierra su bolsa. Llamarlo «el índice del dólar» sería justo la
> etiqueta equivocada.

### El veredicto, y lo que haría falta para retomarlo

**No entra.** Y **no es una derrota técnica**: es el listón haciendo su trabajo,
igual que con el sentimiento minorista. Lo que habría que decidir para volver
sobre esto:

1. **pagar el plan Pro de Twelve Data** (`SPX` lo dice con esas palabras), que
   es dinero al mes y lo decide Néstor;
2. o **buscar otra fuente** con una sonda nueva — y entonces seguiría en pie la
   pregunta que nunca se llegó a contestar: **si el índice aporta algo sobre la
   fuerza del dólar que la app ya enseña.** La sonda ya sabe medirlo
   (correlación sobre cambios diarios, cruzando fechas); lo que faltó fue el
   dato.

⚠️ Y si algún día entra, **sería INFORMACIÓN y no un FILTRO**. Van **diez
familias de filtros medidas y diez que no aportan nada**.

### ⚠️⚠️ DOS FALLOS MÍOS EN LA PRIMERA CORRIDA, Y LOS DOS DE LA MISMA FAMILIA

**1. Di `symbol_search` por GRATIS y no la contaba.** Sí consume crédito, y
**lo dijo el propio 429**: «9 API credits were used» cuando mi contador iba por
1. Cinco de los seis candidatos salieron 429.

**2. Lancé la sonda 17 segundos después del workflow de la compresión**, que
acababa de gastar 14 créditos en el mismo minuto. **Es el choque documentado el
2026-10-07, provocado otra vez por mí.**

El arreglo no es «tener más cuidado»: ventana deslizante de verdad (6 por 65 s,
con el techo en 8 a propósito), pausa inicial de un minuto por si otro workflow
acaba de correr, y —lo que de verdad lo cierra— **ante un 429 se le cree a la
API y no a mi contador**: se espera el minuto entero y se reintenta una vez.

📌 **Y EL VEREDICTO HIZO SU TRABAJO:** con cinco 429 dijo **«NO SE PUDO MIRAR:
esto NO dice que no exista»** en vez de «no existe». Para eso se escribió esa
asimetría el 2026-09-14, cuando mi propio informe escribió «no la publican»
habiendo leído CERO páginas. Sin ella, esta memoria diría hoy que el índice del
dólar no existe en Twelve Data — y la verdad es que **el S&P 500 sí existe, pero
de pago**.

## 3. «De −0,02 a +»: el número NO es de Swing, y la respuesta ya está medida

⚠️ **PRIMERO LA CORRECCIÓN, porque es la que más importa.** Ese −0,02 es de
**INTRADÍA**, de la fila «como está hoy» de su banco de pruebas con la vara
neutra. **Swing mide −0,040/−0,041.** Es la tercera vez en el mes que mezclo
números de dos fuentes en una frase (2026-10-07 con el backtest y el historial,
2026-10-12 con la lista de reglas), y es el fallo que más cuesta porque
ninguna de las dos mitades es falsa por separado.

### Lo que YA está medido y cerrado, para no volver a proponerlo

| se probó | resultado |
|---|---|
| mover el stop y el objetivo (rejilla de **12** combinaciones) | **las doce pierden** |
| breakeven (5 niveles de armado) | **0 de 5 mejoran**, falla 3 de 6 criterios |
| **diez familias de FILTROS** (RSI, ADX, confluencia, barrido de liquidez, COT, compresión, carry, Bollinger…) | **diez que no aportan nada** |
| subir de temporalidad (H4, M15, semanal) | mejora **hacia cero**, no hacia positivo |
| buscar mejor bróker (Intradía) | el peaje es 2,4 veces la mejor ventaja: **no hay bróker que la salve** |
| pares emergentes | 4 de 6 **no se mueven más** que los que ya hay |

### Y lo ÚNICO que ha pasado un preregistro completo

**La app de Swing restringida a los 7 pares con dólar: de −0,040 a +0,073**,
los seis criterios, ganando en las dos mitades, aguantando el swap (+0,033), y
con el CONTROL (los cruces) derrumbándose a **−0,142**.

⚠️ **Y NO está encendido, por tres razones escritas:** el corte se encontró **a
posteriori** sobre los mismos 1.341 días; los 7 pares con dólar están **muy
correlacionados** entre sí (está medido que cinco señales con dólar eran *una
sola apuesta dicha cinco veces*); y en este proyecto **nunca se ha encendido
nada solo con un backtest**. Néstor ya decidió el 2026-10-23 no quitar los
cruces y añadir en su lugar la tarjeta «Lo que mide positivo», y esa decisión
sigue siendo la correcta.

📌 **La respuesta honesta a su pregunta, entonces:** lo que falta **no es otra
medición sobre estos cinco años** — ese pozo está agotado y volver a barrerlo
devuelve el mismo número por construcción. Es que **el registro hacia adelante
llegue a 150 operaciones** en alguna de las reglas que ya corren en la sombra.
Eso es tiempo, no código.

## Lo que se gastó y cómo se verificó

**Créditos de Twelve Data en Swing hoy: 94 de 800** (64 de los workflows
diarios + 14 la compresión + 6 la sonda fallida + 10 la buena).

Lint **contado contra `main`** (7 avisos, los mismos), build, **49 de 50
pruebas** sin internet (solo falla `prueba-aviso-real`, que pide el secreto
VAPID y manda un aviso de verdad) y los **71 gemelos idénticos**.

**Comprobado que las pruebas MUERDEN**, con el daño verificado en el archivo
antes de darlo por bueno: ignorar la ventana tumba 1 · invertir el precio del
par tumba 2 (y nombra 0 de 14) · aprobar un `type` desconocido tumba 1 · quitar
la lista de tipos de acción tumba 1 · quitar el freno de la sonda tumba 1.

📌 **Y el guardián de la rejilla saltó solo por QUINTA vez** al añadir la sonda
(«GUIONES SIN DECIDIR su rejilla»). Registrada en LIMPIA con el motivo escrito.

📌 **Un detalle del entorno que me engañó:** al comprobar un daño usé
`grep -c` dentro de un `&&`, y `grep -c` con cero coincidencias **sale con
estado 1**, así que la prueba nunca llegó a correr y pareció «no muerde».
Hermano de los tres `grep` con la palabra equivocada (`borrar`, `FALLA`, `MAL`).
**Antes de concluir que algo no muerde, comprobar que el comando llegó a
ejecutarse.**

📌 **Y un hallazgo sobre mi propia comprobación:** `TIPOS_DE_ACCION` **no es la
red que decide** —un tipo desconocido se rechaza igual, comprobado quitando la
lista— así que la comprobación de «una acción se rechaza» pasaba sin ella. Lo
que la lista aporta es **el motivo en el log**, y eso no es cosmético: «es una
acción» CIERRA la pregunta y «no sé qué es esto» la DEJA ABIERTA. Hay una
comprobación dedicada a distinguir los dos caminos.

---

# «Mis avisos» y «Mis pares»: las dos herramientas que el usuario maneja (2026-10-31)

Hasta hoy las dos apps eran **para leer**. Estas dos son las primeras que el
suscriptor **maneja**: elige sus pares y programa sus propios avisos. Néstor
lo pidió con esas palabras — *«quiero que la pantalla se convierta en una
herramienta para que el usuario pueda interactuar en ella según su gusto o
necesidades»*— y lo cerró con la que manda sobre el diseño:

> «sé que hay trader que operan con pocos pares, otros solamente con uno y
> otros con muchos. **Las apps deben satisfacer todos los gustos.**»

⚠️ **NINGUNA CAMBIA UNA SEÑAL.** Swing sigue en −0,040 por unidad de riesgo e
Intradía en −0,13. El filtro es solo de PINTADO y los avisos no proponen nada.

## Lo construido, en tres piezas

| | pieza | estado |
|---|---|---|
| 1 | `src/lib/alertas.js` + sus 94 comprobaciones — la lógica de cuándo suena | ✅ PR #142 / #105 |
| 2 | `src/components/MisAvisos.jsx` + `useAvisos.js` — la pantalla | ✅ PR #143 / #106 |
| 2b | `src/lib/vistaPares.js` + `FiltroPares.jsx` — ver todos o solo los míos | ✅ PR #144 / #107 |
| **3** | **el programa que lee el precio cada 15 min y manda el aviso** | ❌ **FALTA** |

⚠️ **Hoy la pantalla PROGRAMA avisos y todavía no suena ninguno.** Falta el
cartero, que necesita un hueco de `minutoPulso` en `worker.js` y, por tanto,
otro pegado de Néstor en Cloudflare.

## ⚠️⚠️ EL FALLO QUE DIO ORIGEN A LA SEGUNDA, Y LO CAZÓ ÉL

La tarjeta «Mis pares» decía desde el día que se escribió: *«los avisos y el
tablero se quedan solo con ésos»*. **Era falso.** `soloSeguidos` estaba
escrita, **probada** y no la llamaba nadie. Néstor eligió tres pares, abrió el
tablero y vio los catorce.

Es la familia que este archivo lleva meses coleccionando —**una etiqueta que
describe algo que el código no hace**— con dos agravantes propios:

📌 **Las pruebas de la función pasaban todas.** Medían bien una capacidad que
nadie usaba. Una prueba unitaria no puede distinguir «esto funciona» de «esto
funciona y no se usa».

📌 **Y `prueba-cableado.mjs`, escrito el 2026-10-07 EXACTAMENTE para esto, no
lo vio**: mira lo que `derivarVista` calcula y el hook tira, no una función
que nadie llama. El guardián existía y miraba al lado.

**El arreglo no es «tener más cuidado»:** el bloque 7 nuevo exige que cada
cosa que `derivarVista` calcula tenga una respuesta ESCRITA a «¿esto se
filtra?» (`LISTAS_POR_PAR`, `LISTAS_POR_PAREJA` o `NO_SE_FILTRAN` con su
motivo), y que el filtro esté enchufado a la pantalla. Comprobado que muerde:
desenchufarlo tumba 1 · quitar una lista del manifiesto tumba 1 y la nombra ·
filtrar el ranking de fuerza tumba 3.

## Las decisiones que no hay que ablandar

⚠️ **EL AVISO DE QUE ESTO NO SON SEÑALES VA ANTES DE CUALQUIER CONTROL.** Aquí
lo caro no es leer mal un número: es creer que lo que suena es una
recomendación de la app. Mismo criterio que las tasas, el COT y la actividad.

⚠️ **NINGUNA FRASE DICE QUÉ HACER.** Un aviso dice **qué pasó**. Los niveles
los pone la persona; la app **no sugiere ninguno a propósito** — si los
sugiriera dejaría de ser un aviso suyo y pasaría a ser una señal nuestra.

⚠️ **ANTE LA DUDA SE ENSEÑA TODO.** Sin lista, con un valor guardado ilegible
o cuando el teléfono no deja leer, se ven todos los pares. Los dos errores no
cuestan lo mismo: enseñar de más molesta y **se ve**; enseñar de menos hace
que alguien abra la app, vea 3 filas de 14 y crea que se rompió. Misma forma
que `yaCorrioHoy` y `esSombra`. **La única excepción es deliberada:** «tengo
lista y nunca he elegido» NO es duda — es justo lo que Néstor esperaba.

⚠️ **EL CONTADOR SE VE SIEMPRE**, también sin filtrar. Es lo que impide que
esto se vuelva un misterio: un filtro puesto hace meses se lee como una app
rota si no hay un «viendo 3 de 14» justo encima.

⚠️⚠️ **EL RANKING DE FUERZA NO SE FILTRA NUNCA.** Se calcula comparando cada
divisa contra las otras SIETE: recortado **cambiaría de valor** y dejaría de
medir lo que dice medir. No enseñaría menos — enseñaría **otra cosa con el
mismo rótulo**. Lo mismo con las tarjetas de información y con `umbral`,
`difMax` y `bloqueados`, que hablan del mercado entero.

⚠️ **LA PREFERENCIA DE VISTA VIVE EN EL TELÉFONO; LA LISTA, EN FIRESTORE.** La
vista es una conveniencia de quien mira, como el idioma. La lista es de la
persona y la necesita el programa que manda los avisos.

⚠️ **LAS REGLAS DE FIRESTORE SE AMPLIARON CON LISTA BLANCA**, no por descarte:
`['nombre', 'seguimiento', 'avisos']` y nada más, con tope de tamaño (20 y 40)
porque eso una regla lo comprueba y la app no — la app corre en el teléfono de
la persona y se puede saltar. Publicadas el 2026-10-31 a las 04:44.

## 📌 Dos fallos de los que no hay que perder la lección

**El bloque `avisos:` duplicado en los 13 idiomas.** Metí un espacio nuevo con
el mismo nombre que el del interruptor de notificaciones. En JavaScript un
objeto con la misma clave dos veces **se queda con la última y tira la otra en
silencio**, y `t()` de una clave que no existe **devuelve vacío**: el
interruptor se habría quedado sin textos en los 13 idiomas sin que el build ni
el linter dijeran nada. Hoy `prueba-idiomas.mjs` falla si una clave de primer
nivel aparece dos veces (tumba 14 al reintroducirlo).

**`Number(null) === 0` y `Number('   ') === 0`.** Un nivel en blanco habría
hecho sonar un aviso de «RSI por encima de 0» al instante. Hermano de
`new Date(null) === 1970`, que ya mordió en `minutosDesde`.

---

# Las dos herramientas, explicadas para suscriptores (2026-10-31)

Néstor la pidió con las otras doce —el volumen, TradingView, la correlación,
el swap, la actividad, el margen de error, Historial contra Diario, las apps
contra el mercado, el oro, la rejilla, la estacionalidad y qué es esta app—.
Es la **decimotercera**, y la primera que no habla de un dato sino de **lo que
el suscriptor puede hacer con la app**.

## El texto

> **Dos herramientas para que la app se adapte a ti, y no al revés.**
>
> Todo lo demás de esta app es información para leer. Estas dos son para
> **usarlas**: una decide qué ves, la otra decide cuándo te avisa.
>
> ### 1 · Mis pares — ver solo lo tuyo, o verlo todo
>
> Tocas los pares que te interesan y el barrido se queda con ésos. Un toque
> más y vuelves a verlos todos. Arriba siempre dice **«viendo 3 de 14»**, así
> que nunca te vas a preguntar por qué hay pocas filas.
>
> **Por qué existe:** no todo el mundo opera igual. Hay quien sigue dieciocho
> pares y quien lleva años operando solo EUR/USD. Una app que te obliga a las
> dos cosas estorba a los dos.
>
> **En qué te ayuda cuando vas a operar:**
>
> · **Menos ruido en la decisión.** Si solo operas cuatro pares, las otras
>   diez filas no son información: son diez oportunidades de distraerte con
>   algo que no vas a tocar.
> · **Menos tentación.** Un par que se ve bonito y que no es tuyo es la forma
>   más barata de acabar operando algo que no conoces.
> · **Más rápido por la mañana.** Abres, ves tus cuatro, decides. El barrido
>   completo sigue a un toque de distancia cuando quieras mirar el mercado
>   entero.
>
> ⚠️ **Y lo que NO se recorta nunca, aunque filtres: el ranking de fuerza de
> las ocho divisas.** Ese número sale de comparar cada divisa **contra las
> otras siete**. Si lo recortáramos a tus tres pares, los valores cambiarían y
> dejaría de medir lo que dice medir — no estarías viendo menos, estarías
> viendo **otra cosa con el mismo nombre**. Lo mismo con el calendario, las
> tasas, el COT y la correlación: comparan unos pares con otros.
>
> Te lo decimos en la pantalla, debajo del botón. No queremos que lo adivines.
>
> ### 2 · Mis avisos — que el mercado te llame a ti
>
> Programas tus propios avisos y el teléfono te suena cuando pasa lo que
> pediste. Hasta veinte. Cada uno se lee como una frase:
>
> > *«En EUR/USD, avísame cuando el **precio** **suba hasta** **1.1550**»*
> > *«En GBP/JPY, avísame cuando el **RSI** **baje hasta** **30**»*
> > *«En USD/CAD, avísame cuando el **%B** **suba hasta** **1**»*
>
> Tres cosas se pueden vigilar: el **precio**, el **RSI** (de 0 a 100: por
> debajo de 30 se dice que se cayó fuerte, por encima de 70 que subió fuerte)
> y el **%B**, que dice dónde está el precio entre las Bandas de Bollinger —
> **0** es la banda de abajo, **1** la de arriba, más de 1 es que se salió.
>
> **En qué te ayuda cuando vas a operar:**
>
> · **No tienes que estar mirando.** La razón de ser de la herramienta. Viste
>   un nivel en el gráfico, lo programas y te vas a trabajar.
> · **Decides el nivel en frío.** Esto es más importante de lo que parece: el
>   sitio donde quieres entrar se piensa mejor con el mercado quieto que con
>   la vela corriendo. Dejarlo escrito la noche anterior te quita la
>   improvisación de encima.
> · **Suena dos veces más si no lo ves, y se calla al abrir la app.** No te
>   persigue: si no miraste, vuelve a los 15 minutos y una segunda y última
>   vez a los 15 siguientes. Y ya.
>
> ### ⚠️ Lo que estas dos herramientas NO son
>
> **No son señales, y los niveles no te los sugerimos.** Un aviso te dice
> **qué pasó** —«EUR/USD tocó 1.1550»— y nunca qué hacer con ello. El número
> lo pones tú.
>
> Eso es deliberado. El día que la app te sugiriera el nivel, dejaría de ser
> **tu** aviso y pasaría a ser **nuestra** señal — y lo que esta app dice sobre
> sus propias señales lo tienes en la pantalla de mediciones: son
> experimentos, todavía no sirven para copiar, y les falta llegar a 150
> operaciones para que su número signifique algo.
>
> Una herramienta que te deja programar tu criterio y una que te vende el suyo
> son cosas distintas. Ésta es la primera.
>
> ### Y una cosa que pasó por el camino, porque también cuenta
>
> La tarjeta de «Mis pares» decía, desde el día que se escribió, que el
> tablero se quedaba solo con los pares elegidos. **No era verdad**: el código
> que filtraba estaba escrito, estaba probado, y no lo llamaba nadie. Lo
> descubrió el propio dueño de la app eligiendo tres pares y viendo los
> catorce.
>
> Se arregló el mismo día, y se le puso encima una comprobación automática
> para que no pueda volver a pasar en silencio. Lo contamos porque es
> exactamente lo que esta app hace con todo lo demás: **cuando algo no
> cuadra, se dice y se arregla, no se maquilla.**

## Por qué esta vale, y en qué se diferencia de las doce anteriores

📌 Las doce anteriores explican **un dato** y por qué no se exagera. Ésta
explica **un control**, y su argumento es otro: no es «este número es
honesto», es **«esta app no decide por ti»**. En un sector donde el producto
normal es que alguien te diga qué comprar, una herramienta cuyo valor es que
el criterio lo pones tú se explica sola.

📌 Y el cierre —el fallo contado— es del mismo tipo que el de la rejilla: un
caso con fecha, encontrado por el usuario, arreglado y con un guardián encima.
Es lo único que hace creíble todo lo demás.

⚠️ **Lo que NO se puede hacer con este texto:** publicarlo diciendo que los
avisos ya suenan. **Falta la pieza 3** — el programa que lee el precio cada 15
minutos y manda la notificación. Hoy la pantalla PROGRAMA avisos y no suena
ninguno. Decir lo contrario sería justo lo que este texto presume de no hacer.

---

# La pieza 3: los avisos del usuario YA SUENAN (2026-10-31)

Cierra la herramienta que Néstor pidió el 2026-10-30. Las dos primeras piezas
ya estaban —`alertas.js` decide si un aviso suena y `MisAvisos.jsx` deja
programarlo—, así que hasta hoy **la pantalla programaba avisos y no sonaba
ninguno**: no había nadie leyendo el precio y mandando la notificación.

```
app/scripts/lib/avisos-usuario.mjs     el motor: datos, agrupar, marcar, el bucle
app/scripts/mandar-avisos.mjs          la plomería: baja, abre Firestore, manda
app/scripts/prueba-avisos-usuario.mjs  ~70 comprobaciones, sin internet
.github/workflows/avisos.yml           cada 15 min, permiso de LECTURA
app/scripts/lib/firestore-rest.mjs     + listas, objetos y nulos        GEMELO
app/src/lib/useAvisos.js               + `app: APP` al crear            GEMELO
reloj-externo/worker.js                + `minutoPulso` como LISTA
```

⚠️ **NO CAMBIA NI UNA SEÑAL.** Swing sigue en −0,040 por unidad de riesgo e
Intradía en −0,13. Esto manda lo que cada persona se puso a sí misma.

## ⚠️⚠️ EL AGUJERO QUE LO HABRÍA DEJADO EN SILENCIO SIN DAR UN ERROR

`planchar` no conocía `arrayValue`, y los avisos viven en `users/{uid}.avisos`,
que es una **lista de objetos**. El campo no venía vacío: **desaparecía**. El
programa habría leído cero avisos para todo el mundo y habría terminado **en
verde** diciendo «nada que mandar» — indistinguible de que todo va bien.

Es la familia que este archivo colecciona, y de la peor clase: **el silencio
que se lee como éxito**. Quitarle las listas a `planchar` tumba 9
comprobaciones. `etiquetar` también las escribe ahora, y el ORDEN de sus ramas
importa: `Date` y `Array` son objetos, así que con la rama genérica delante una
fecha se guardaría como un mapa vacío y una lista como un objeto con claves
«0», «1», «2»… sin dar ningún error.

## ⚠️⚠️ SE MARCA ANTES DE MANDAR, y es la decisión más delicada

Al revés —mandar y luego marcar— un fallo al escribir dejaría el aviso sin
marca, y volvería a sonar en la vuelta siguiente, y en la siguiente: **sin
límite**, porque el contador `veces` tampoco subiría.

| equivocarse hacia… | cuesta |
|---|---|
| marcar y que el envío falle | **un** aviso perdido, y «volver a armar» lo arregla |
| mandar y que la marca falle | un celular sonando cada 15 minutos **para siempre** |

Acotado contra ilimitado, así que la condición no puede ser simétrica. **Y si
la marca falla, no se manda.**

## ⚠️ UN AVISO DE INDICADOR SIN `app` NO SUENA

«RSI 30» es el RSI de velas **diarias** en Swing y el de velas de **una hora**
en Intradía. Sin saber de dónde viene habría que adivinar qué pidió la persona,
y adivinar hacia el lado que SUENA es el aviso falso que
`EDAD_MAXIMA_PRECIO_MIN` existe para impedir, colado por otra puerta.

Los de **precio sí suenan**: el bid y el ask salen del puente de MT5, que es
uno para las dos apps. Y no hay ningún caso especial escrito: a ese montón se
le pasan datos sin campos técnicos y `estadoDe` ya devuelve `sinDato`. **La
asimetría sale del motor que ya existe en vez de de una condición nueva.**

Desde hoy se guarda `app` al crear. Los de antes se arreglan **borrándolos y
volviéndolos a poner**, y el registro dice cuántos se saltaron.

## Lo demás que no hay que ablandar

⚠️ **NO HEREDA `AVISOS_PAUSADOS`.** Esa pausa existe porque las señales de la
app no están validadas; aquí el nivel lo puso la persona y no hay nada nuestro
que validar. Dejarlo en pausa sería no mandar nunca lo que alguien pidió
expresamente, por un motivo que no le aplica. Hay comprobación de que ni el
guion ni el motor importan ese archivo.

⚠️ **NO FILTRA LOS APARATOS POR APP.** `push-envio.mjs` sí lo hace y hace bien
—una señal de Swing no es de Intradía— pero **un aviso es de la PERSONA**: va a
todos sus aparatos, se lo puso donde se lo puso.

⚠️ **Solo a quien tiene la puerta abierta** (`estado === 'aprobado'`).
Mandarle avisos a alguien retirado sería darle el producto por una puerta de
atrás, y encima avisos que no puede entrar a ver.

⚠️ **SIN APARATO NO SE MARCA NADA.** Marcar un aviso como «ya sonó» cuando no
había a quién mandárselo lo escondería para siempre detrás de un «ya sonó» de
algo que nunca llegó.

⚠️ **CADA APP CON SU FRESCURA DE BARRIDO** (26 h en Swing, 2 h en Intradía),
porque Swing publica dos veces al día y la hermana una vez por hora. Copiar el
número habría sido la lección de `barridoSwap`. Los dos salen del `HORAS_VIEJO`
de cada `useMarketData.js` —el mismo con el que la PANTALLA pinta el aviso de
«foto vieja»— y **el de Swing se comprueba leyendo su archivo como texto**. El
de Intradía va a mano y no hay forma de evitarlo: vive en el otro repositorio y
la prueba corre sin red. Misma situación que los 4 pares de `prueba-mt5.mjs`.

⚠️ **VIVE SOLO EN SWING**, como el robot de vencimientos: las dos apps
comparten la colección `users` del mismo proyecto de Firebase, y dos programas
mandando lo mismo lo harían sonar dos veces. Lee los barridos de las dos (son
públicos) para juzgar cada aviso con su temporalidad.

⚠️ **SOLO SE PARA SI NO LLEGÓ NINGUNA DE LAS TRES FUENTES**, y sale en VERDE.
La primera versión se paraba en cuanto faltaba el puente, y era demasiado: un
aviso de RSI **no necesita el puente**, sale del barrido. Y el verde es a
propósito — el computador de Néstor apagado de noche es lo NORMAL, y un rojo
cada noche enseña a ignorar el workflow, que es lo escrito del rojo permanente
de la puntualidad.

## El bucle vive en el lib, no en el guion

Dentro del guion **no se podía probar**: ese archivo necesita credenciales y
red en cuanto se importa. Y de ese bucle salen las cuatro decisiones que pueden
hacer sonar un celular de más o de menos. Es la lección de `medir()` del
2026-09-02, y pagó sola: la prueba lo corre con Firestore y el push de mentira
—dos aparatos, estados no aprobados, sin aparatos, la marca fallando, una
suscripción muerta, el presupuesto agotado y la corrida en seco— en vez de leer
el texto del archivo y suponer.

## El reloj: el primer programa que se mira CUATRO VECES por hora

`minutoPulso` acepta ahora una **lista**, y los avisos van a los minutos
**9, 24, 39 y 54** — la cadencia del puente de MT5, que es la misma que separa
los recordatorios. La alternativa (cuatro entradas iguales en la lista cambiando
el minuto) habría roto «ningún programa repetido» y habría dejado el mismo
workflow descrito cuatro veces.

Los cuatro crones de GitHub son el **suelo**: está medido que una entrada
horaria solo dispara el 21 % de las veces. No gasta un crédito de Twelve Data,
así que su `.yml` **no lleva `TWELVEDATA_KEY`** y no entra en el reparto de
minutos que evita el 429.

⚠️⚠️ **EL WORKER VIVE PEGADO EN CLOUDFLARE: esto NO llega allí solo.** Mientras
Néstor no lo vuelva a pegar, los avisos solo los dispara el cron de GitHub —o
sea el 21 % de las veces, y con horas de retraso.

## 📌 DOS CLONES DEL MISMO REPOSITORIO, Y UNA FALSA ALARMA DE SEIS ARCHIVOS

`prueba-gemelos` dio **6 archivos divergentes**, incluidos cuatro que esta
tarea no tocó (`firestore.rules`, `BottomNav.jsx`, `prueba-idiomas.mjs`,
`CotizacionesVivo.jsx`). No era una divergencia: en el contenedor había **dos
clones de Intradía** —`Nestor-forex-intradia` (el de trabajo, al día) y
`nestor-forex-intradia` (viejo, en el PR #99)— y la prueba busca **el de
minúsculas**, que era el viejo.

Es la lección del 2026-10-21 otra vez: **antes de creer que algo se rompió,
comprobar que la herramienta con la que miras está diciendo la verdad.** Se
apartó el duplicado y el clon de trabajo se movió a la ruta que las pruebas
buscan. Con eso, los **78 gemelos** idénticos.

📌 Y de paso: **`prueba-reloj-externo.mjs` es SOLO de Swing** —el reloj y los
dos repositorios viven aquí—, así que copiarlo a Intradía crea un archivo que
no puede importar nada. Se vio porque `git status` lo marcó como `??`.

## Cómo se verificó, y lo único que solo confirma producción

Lint contado contra `main` (7 y 8, los mismos), build, **todas** las pruebas sin
internet en los dos repos y los 78 gemelos. Solo falla `prueba-aviso-real`, que
pide el secreto VAPID y manda un aviso de verdad.

**Comprobado que las pruebas MUERDEN**, con el daño verificado en el archivo
antes de darlo por bueno: quitarle las listas a `planchar` tumba 9 · el objeto
genérico antes que `Array`/`Date` tumba 1 · la misma frescura en las dos apps
tumba 3 · `appDe` por descarte tumba 1 · marcar después de mandar tumba 1 ·
quitar el guardia de «aprobado» tumba 3 · marcar sin aparatos tumba 1 · pararse
solo por falta del puente tumba 1.

Y el ensayo **en seco contra producción** (el botón sin marcar la casilla), que
salió en verde y leyó las tres fuentes:

```
precio del puente: 2026-10-31T05:45:45Z · 18 pares
barrido Swing:     2026-10-30T22:59:29Z
barrido Intradía:  2026-10-31T02:23:43Z
fichas: 4
nada que mandar en esta vuelta.
```

⚠️⚠️ **`conAvisos` no salió, o sea CERO: nadie tiene todavía ningún aviso
guardado.** Así que el arreglo de `planchar` está comprobado por la vuelta
completa en la prueba **y no contra producción** — no había nada que leer. La
forma de cerrarlo es que Néstor cree un aviso y se vuelva a pulsar el botón en
seco: tiene que decir `conAvisos: 1`. **La escritura** (el `PATCH` de una lista
de objetos) la estrena el primer aviso que suene de verdad.

📌 Y el precio del puente era de **hace 15 horas**: su computador estaba
apagado. Con `EDAD_MAXIMA_PRECIO_MIN = 45` nada habría sonado, que es el
guardián haciendo su trabajo — **un aviso de PRECIO necesita el puente
encendido**; uno de RSI o %B no.

## Lo que falta

1. **Néstor vuelve a pegar el Worker en Cloudflare**, con `reloj-externo/README.md`
   delante. Sin eso los avisos llegan tarde y salteados.
2. **Crear un aviso y volver a pulsar el botón en seco** para cerrar lo de
   `conAvisos`.
3. Y sigue en pie que la landing **no puede decir todavía** nada sobre avisos
   hasta que haya sonado uno de verdad.

---

# El reloj pulsaba los avisos EN MODO ENSAYO (2026-11-01). Y el vigía, sin guardián

Néstor pegó el Worker nuevo en Cloudflare y el reloj pulsó por primera vez el
programa de los avisos, a las **17:24:40 UTC** — su minuto, clavado. La primera
línea del registro de esa corrida:

```
Avisos de los usuarios — solo mirar
```

⚠️⚠️ **Los pulsos del reloj no habrían mandado NADA, y cada corrida habría
salido en verde cuatro veces por hora.** El silencio que se lee como éxito, que
es la familia de fallo que este archivo lleva meses coleccionando.

## La causa, en una línea

El reloj llama a `POST .../dispatches` con `{ ref: 'main' }` y **ningún input**.
Y `avisos.yml` decía:

```yaml
if [ "${{ github.event_name }}" = "schedule" ] || [ "${{ inputs.aplicar }}" = "true" ]
```

O sea que trataba `schedule` como «de verdad» y todo lo demás como ensayo. **El
reloj no llega por `schedule`: llega por `workflow_dispatch`**, igual que el
botón. Lo único que habría mandado avisos eran los cuatro crones de GitHub, que
están medidos al **21 %** de fiabilidad y con horas de retraso — justo lo que el
reloj venía a arreglar.

📌 **Y es un fallo de diseño mío, no un descuido de escritura.** Copié el patrón
de `vencimientos.yml` y de `reglas.yml`, donde es correcto porque **a ésos el
reloj no los pulsa** (están en la lista de «LOS QUE EL RELOJ NO PULSA», con su
motivo). El patrón era bueno; el sitio, no.

## El arreglo: el valor por defecto tiene que ser el de PRODUCCIÓN

La casilla se invierte. `solo_mirar`, por defecto **sin marcar**:

| quién | qué pasa |
|---|---|
| el reloj (sin inputs) | **manda** ✅ |
| los crones de GitHub | **manda** ✅ |
| Néstor con el botón, sin marcar | manda |
| Néstor marcando «solo mirar» | ensaya sin despertar a nadie |

⚠️ **Lo que se marca a mano es la EXCEPCIÓN, nunca el funcionamiento normal.**
Es el mismo patrón que `publicar-barrido.yml` ya usaba con `forzar`, y la
diferencia con el de `vencimientos.yml` no es de gusto: depende de si el reloj
pulsa ese workflow o no.

## ⚠️⚠️ Y EL GUARDIÁN NUEVO CAZÓ UN SEGUNDO CASO AL ESTRENARSE: el vigía de Swing

`vigia.yml` tenía `VIGIA_SOLO_SI_FALTA: ${{ github.event_name == 'schedule' && '1' || '' }}`,
escrito el 2026-09-07 con un motivo bueno: *«lanzarlo a mano SIEMPRE corre, que
es para lo que sirve el botón»*. Era cierto cuando el único que pulsaba el botón
era una persona.

**Desde que el reloj lo pulsa, el pulso del reloj corría SIN GUARDIÁN.** Hoy no
pasa nada —se pulsa una vez al día y gasta sus 14 créditos—, pero el día que
pulsara dos veces, el vigía anotaría señales nuevas **con la misma fecha**: en
Swing una señal se identifica por `id@vistoEl` con `vistoEl` a DÍA, así que el
historial dejaría de describir una cosa sola. Y el historial es **lo único
irrecuperable del proyecto**.

Ahora el guardián va puesto por defecto y la recuperación de un día saltado se
pide con la casilla `forzar`. El día a día no cambia: el reloj pulsa una vez,
`yaCorrioHoy` lo deja pasar, y los tres crones de GitHub siguen siendo el suelo.

📌 **La lección general: una premisa que era verdad puede dejar de serlo sin que
nadie toque esa línea.** «Al botón solo le da una persona» era cierto hasta que
se construyó el reloj. Es hermana de «al cambiar algo, mirar también quién lo
NOMBRA», pero más difícil de ver: aquí lo que cambió no fue un número ni un
nombre, fue **quién llama**.

## El guardián: `prueba-reloj-externo.mjs` bloque 8

Para cada workflow que el reloj PULSA, exige que haga su trabajo **sin ningún
input**. Dos firmas, las dos del mismo error:

- **(a)** que condicione con `github.event_name == 'schedule'` — el reloj no
  llega por ahí;
- **(b)** que tenga un input con nombre de los que activan (`aplicar`,
  `publicar`, `mandar`, `enviar`, `escribir`, `ejecutar`) y que no venga
  encendido por defecto.

Con la guarda de siempre —si no revisó ni un workflow, falla— y una segunda que
comprueba que el lector de inputs **encuentra algo**: si devolviera siempre una
lista vacía, la mitad (b) sería decorativa.

⚠️ La lista de nombres va **A MANO**, como GEMELOS y PRIMOS. Una lista calculada
se adaptaría a lo que encuentre.

**Comprobado que MUERDE**, con el daño verificado en el archivo antes de darlo
por bueno: devolver el input `aplicar` tumba 1 · devolver la condición por
`schedule` tumba 1 · devolver el guardián viejo del vigía tumba 1 aquí **y 2 en
`prueba-vigia.mjs`**.

📌 **Y el tropiezo de siempre, por quinta vez:** el primer intento del daño al
vigía usaba `sed` con una expresión que falló (`unknown option to 's'`), así que
el archivo quedó intacto y la prueba dijo «0 MAL». Si no llego a mirar el
archivo con el daño puesto, habría concluido que la comprobación no muerde. **Es
exactamente lo que está escrito del 2026-09-03 y sigue costando.**

## La comprobación de `prueba-vigia.mjs` se actualizó, no se borró

Fijaba el valor viejo y eso es justo su trabajo: avisar de que la app cambia. Se
le puso el valor nuevo **y la comprobación contraria** —que YA NO dependa de
`github.event_name`— más una tercera de que la casilla `forzar` exista: sin
ella, un día saltado no se podría recuperar y el guardián lo impediría para
siempre.

## ✅ Lo que esto NO obliga a hacer

**No hay que volver a pegar el Worker.** El arreglo entero está en los dos
`.yml` del repositorio, así que se aplica solo al fusionar. El Worker que Néstor
pegó hoy está bien — y se comprobó que funciona con su propio pulso:
`workflow_dispatch` a las 17:24:40, minuto :24 de los cuatro que le tocan.

---

# «Los pequeños pierden, hagamos lo contrario»: NO PASA, y el listón falló por MI culpa (2026-11-02)

Néstor preguntó si esa frase estaba medida aquí. **No lo estaba** —lo del
2026-09-14 fueron los GRANDES— y al mirarlo apareció que se podía medir **sin
ningún dato nuevo**: el mismo archivo de la CFTC que la app ya baja trae la
familia `nonrept`, «los que no declaran». Cinco años, cero créditos de datos
nuevos, sin permiso de nadie.

⚠️ **Cero archivos de `src/` tocados y nada encendido.** Swing sigue en −0,036
por unidad de riesgo con la vara neutra.

## El resultado, 2.060 señales, vara neutra 1:1, con costes

Mitades partidas en 2024-06-03. Retraso del dato usado: mediana 8 días, máx 11.

| filtro | ops | señ/mes | acierto | por 1R | 1ª mit | 2ª mit |
|---|---:|---:|---:|---:|---:|---:|
| **SIN FILTRO (la app tal cual)** | 2.060 | 35,6 | 49 % | **−0,036** | −0,038 | −0,034 |
| seguir a los pequeños, ≥ 0 | 1.049 | 18,1 | 45 % | −0,121 | −0,128 | −0,114 |
| seguir, ≥ 2 | 775 | 13,4 | 45 % | −0,111 | −0,123 | −0,098 |
| seguir, ≥ 5 | 499 | 8,6 | 45 % | −0,120 | −0,107 | −0,138 |
| seguir, ≥ 10 | 141 | 2,4 | 43 % | −0,172 | −0,102 | −0,344 |
| seguir, ≥ 15 | 56 | 1,0 | 46 % | −0,097 | +0,027 | −0,407 |
| **ir EN CONTRA, ≥ 0** | **1.011** | **17,5** | **54 %** | **+0,052** | **+0,055** | **+0,049** |
| ir EN CONTRA, ≥ 2 | 786 | 13,6 | 53 % | +0,040 | +0,073 | +0,002 |
| ir EN CONTRA, ≥ 5 | 409 | 7,1 | 54 % | +0,061 | +0,145 | −0,074 |
| ir EN CONTRA, ≥ 10 | 143 | 2,5 | 52 % | +0,008 | +0,071 | −0,172 |
| ir EN CONTRA, ≥ 15 | 55 | 0,9 | 58 % | +0,141 | +0,155 | −0,040 |

**Las CINCO de «seguir» pierden y las CINCO de «ir en contra» ganan.** No es una
casilla: es un gradiente de diez filas con el signo partido limpio por la
dirección. Y el acierto va **45 % contra 54 %** — nueve puntos sobre ~1.000
operaciones por montón, con ±3 de margen cada uno: **los márgenes no se
solapan.**

Con la geometría real de la app sale igual y más fuerte, además **creciente con
el umbral**: 62 % · 63 % · 65 % · 66 % de acierto, y +0,051 · +0,064 · +0,089 ·
+0,115 por 1R.

## ⚠️⚠️ EL VEREDICTO ES «NO PASA», Y LO SUSPENDIÓ UN DEFECTO DE MI LISTÓN

```
El mejor filtro de los diez: ir EN CONTRA de los pequeños, |sesgo| ≥ 15
  por 1R: 0.141 · mitades: 0.155 y −0.040 · señales al mes: 0.9
  ❌ mitades   ❌ al menos 10 señales/mes   ❌ ningún par >40 %
  → NO PASA el listón.
```

**`juzgarPequenos` recibe «el mejor», y yo definí «el mejor» como el de mayor
`porRiesgo`.** El de mayor `porRiesgo` es `≥ 15`, con **55 operaciones y 0,9
señales al mes** — o sea justo la fila más sobreajustada de la rejilla. Y la
fila con 1.011 operaciones, que pasa mejora, mitades, señales/mes y dirección,
**no se juzgó.**

📌 Es el error clásico de las rejillas: *«quédate con el máximo»* premia la
muestra más pequeña, porque es donde el ruido es mayor. Lo escribí yo y no lo vi
al escribirlo.

⚠️⚠️ **Y AUN ASÍ EL LISTÓN NO SE TOCA, Y ESO ES LO IMPORTANTE DE ESTE DÍA.**
El resultado ya está visto. Cambiar ahora cómo se elige «el mejor» para que
`≥ 0` entre es exactamente lo que el propio listón prohíbe con esas palabras
(«si algún criterio queda a un pelo, la respuesta no es aflojarlo»).

📌 La diferencia con los dos criterios que SÍ se corrigieron en este proyecto
—el 70 % de señales del listón de cruces y el desplazamiento de Intradía— es
nítida y hay que conservarla: **aquéllos se cambiaron ANTES de tener un solo
resultado real**, porque eran imposibles de cumplir por construcción. Éste tiene
el número delante. No es lo mismo y no se puede tratar igual.

**Veredicto oficial: NO PASA. Nada se enciende.**

## Lo que queda por medir, y es poco

De `ir EN CONTRA ≥ 0` solo se sabe la mitad: pasa **mejora · mitades ·
señales/mes · dirección**, y **no se midieron** sus vecinos, su columna sin
costes ni su reparto por par (los tres se calcularon solo para la fila
ganadora). Más dos comprobaciones que esta medición no hizo y que pueden
tumbarlo entero:

1. ⚠️ **El SOLAPE con el COT de los grandes.** Si las señales que deja «en
   contra de los pequeños» son casi las mismas que deja alguna fila de los
   fondos, lo medido es el COT de siempre con otro rótulo — y ése suspendió. El
   dato que hay a favor de que NO son lo mismo: «en contra de los fondos ≥ 0»
   da **−0,033** y «en contra de los pequeños ≥ 0» da **+0,052**, o sea signos
   opuestos sobre el mismo periodo. Si fueran el mismo conjunto darían el mismo
   número. **Pero no está medido.**
2. ⚠️ **El reparto por DIVISA.** 2021-2026 es el ciclo de subidas de la Fed, y
   «ir en contra de los pequeños» podría ser «vender dólar» disfrazado — la
   misma hipótesis que quedó abierta con el carry el 2026-10-13 y que sigue sin
   medirse.

**Lo que haría falta es una medición nueva con un listón nuevo escrito antes**,
donde «el mejor» se defina por algo que no premie las muestras chicas (por
ejemplo: el umbral más bajo que mejore, fijado de antemano) y con esas dos
comprobaciones dentro. 14 créditos.

⚠️ **Y lo que NO autoriza este resultado:** encender nada, ni citar el +0,052
como una ventaja de la app. Es una fila de una rejilla que su propio listón
suspendió.

## 📌 De paso: los números de los FONDOS, actualizados

Los del 2026-09-14 eran anteriores a la rejilla limpia (2026-10-06) y al swap
por noches de calendario, y seguían citándose.

| | 2026-09-14 | **ahora** |
|---|---:|---:|
| señales con COT publicado | 2.228 | **2.060** |
| la app sin filtro | −0,044 | **−0,036** |
| el mejor de los diez | −0,032 (seguir ≥ 0) | **−0,033** (en contra ≥ 0) |

**Sigue suspendiendo**, y ahora falla TRES criterios en vez de dos: mitades,
vecinos y dirección. La dirección ganadora sigue cambiando de mitad a mitad
(seguir en la primera, contra en la segunda), que es la firma de la moneda al
aire. **El COT de los grandes queda cerrado por segunda vez.**

## ⚠️ Lo que esto NO dice sobre el sentimiento minorista de un bróker

Va escrito en el listón **con fecha anterior a la corrida**, a propósito, porque
con un número positivo delante la frase «entonces el sentimiento funciona» se
dice sola:

| | los pequeños del COT | el sentimiento de un bróker |
|---|---|---|
| quiénes | cuenta de futuros en el CME | cuenta en un bróker de Forex |
| tamaño | un contrato de euro = **125.000 €** | 0,01 lotes = 1.000 unidades |
| qué cuenta | contratos (dinero) | % de **cuentas** (una cuenta, un voto) |
| cada cuánto | semanal, 8 días de retraso | cada 15 minutos |

Son dos poblaciones distintas. Como mucho, esto es **un motivo** para ir a
buscar el dato de verdad; nunca su sustituto. Y sobre Myfxbook sigue en pie el
obstáculo que no es técnico: su página de la API pide que **el software que la
use sea gratuito**, y las apps son de suscripción — eso lo tienen que contestar
ellos por escrito.

## Las piezas, y dos decisiones que no hay que ablandar

```
src/lib/cot.js                          FAMILIAS + columnasDeFamilia
scripts/lib/cot-historia.mjs            familia parametrizada + descubrirColumnas
scripts/lib/preregistro-cot-pequenos.mjs  el listón, 7 criterios
scripts/lib/aporte-por-par.mjs          la descomposición de una diferencia de MEDIAS
scripts/lib/dobles/                     los dobles de red para el humo
scripts/humo-cot-pequenos.mjs           corre EL GUION con dobles, sin créditos
scripts/prueba-aporte-por-par.mjs       14 comprobaciones
scripts/prueba-cot-historia.mjs         69 (eran 38)
```

⚠️ **UNA FAMILIA DESCONOCIDA REVIENTA**, no cae a los fondos. Es la decisión
CONTRARIA a la asimetría habitual del proyecto («ante la duda, el lado
barato»), y a propósito: aquí el lado barato no existe. Medir los pequeños y
obtener en silencio los números de los fondos es el fallo de `TFF_All` otra vez
— un dato correcto de una cosa distinta de la que uno cree estar midiendo.

⚠️ **LOS PEQUEÑOS QUEDAN FUERA DE `COLUMNAS`.** Eso es lo que pide el
publicador, y lo que el publicador pide acaba en el archivo que baja cada
miembro al abrir la app. Mientras sean solo una medición no viajan al teléfono
de nadie; si algún día pasan un listón, publicarlos será una decisión y no un
arrastre. Hay comprobación.

⚠️ **Los nombres de columna llevan `_all` donde los de `lev_money` NO lo
llevan** (`nonrept_positions_long_all` contra `lev_money_positions_long`). Es
una inconsistencia de la CFTC, está fijada en una prueba, y desde donde se
programa el host está **bloqueado** —`publicreporting.cftc.gov` da 000— así que
nadie puede comprobarlo sobre la marcha. De ahí `descubrirColumnas`: un
`$select` con una columna inexistente da 400 y aborta la medición entera, y eso
convierte el 400 ciego en un mensaje que dice **qué nombres sí hay**.

## 📌 Y el humo corre EL GUION, no las piezas

`humo-cot-pequenos.mjs` registra dos hooks de módulo y sustituye solo las dos
puertas que salen a la red (el lector de velas y las dos funciones de la CFTC).
Todo lo demás —indexar, la disciplina de fechas, el sesgo del par, las señales,
el resolver, `medir`, el reparto y los dos veredictos— es producción.

Un humo que encadenara las funciones a mano probaría que encajan y dejaría sin
cubrir lo que más falla: un error **en** el guion. Está medido — el del
breakeven cazó un `data.pares?.[s.par]` que leía un array como objeto indexado
por nombre y habría devuelto la tabla vacía **después** de gastar los créditos.

⚠️ **Los dobles se anuncian al cargarse** (`globalThis.__DOBLES_DE_HUMO`) y el
humo falla si no se cargaron los dos. La primera versión exportaba un contador
desde el archivo de hooks y **era inútil**: `register()` corre los hooks en otro
hilo, así que el hilo principal no puede leer nada de ahí y la comprobación
habría pasado en verde sin comprobar nada.

📌 Y el doble de la CFTC **reexporta el original** en vez de reimplementarlo, lo
que provocó un ciclo de módulos («Detected cycle while resolving name») hasta
que el hook aprendió a no redirigir cuando quien importa es un doble. Eso es lo
que lo hace honesto: lo único que finge es la respuesta de la red.

**Comprobado que las pruebas MUERDEN**, con el daño verificado en el archivo
antes de darlo por bueno: ignorar la familia tumba 4 · una familia desconocida
cayendo a los fondos tumba 2 · meter los pequeños en `COLUMNAS` tumba 2 ·
restar sumas en vez de descomponer medias tumba 3.

## 📌 Un lib que casi dupliqué, y lo salvó buscar primero

`concentracionDeLaMejora` ya existía en `breakeven.mjs` y hace lo mismo **de
nombre**. No se puede reusar, y la diferencia es de aritmética: allí las dos
columnas tienen el MISMO conjunto de operaciones (breakeven no quita ninguna),
así que la mejora es una resta de SUMAS; aquí el filtro QUITA señales, los dos N
son distintos y la mejora es una diferencia de MEDIAS. Restar sumas habría dado
un número plausible y equivocado — hay una prueba con el caso exacto donde los
dos métodos dan 0,50 y 0,67.

Es la sexta vez en el proyecto que casi se construye algo que ya existía, y la
primera en que **la regla funcionó**: se buscó antes de escribir.

---

# La segunda vuelta del COT, y los avisos mudos en pantalla (2026-11-02, tarde)

Néstor pidió tres cosas: lanzar la segunda medición del COT, arreglar los
avisos y marcar los incompletos en pantalla.

⚠️ **NINGUNA CAMBIA UNA SEÑAL.** Swing sigue en −0,036/−0,040 por unidad de
riesgo con la vara neutra e Intradía en −0,13.

## 1. El candidato que el listón de la mañana no llegó a juzgar

```
scripts/lib/preregistro-cot-pequenos-2.mjs   los DESCARTES, no un listón de aprobar
scripts/lib/solape.mjs                        |A ∩ B| / |A|, con sus dos conteos
scripts/prueba-solape.mjs                     68 comprobaciones, sin internet
scripts/lib/aporte-por-par.mjs                + mayorAportePorGrupo + grupoDolar
```

El listón de la mañana dio NO PASA, y lo suspendió un defecto **de cómo estaba
escrito**: `juzgarPequenos` recibe «el mejor», y yo definí «el mejor» como el
de mayor `porRiesgo`. Ése era `≥ 15`, con **55 operaciones y 0,9 señales al
mes** — la fila más sobreajustada de la rejilla. La de **1.011 operaciones**
no se juzgó.

📌 Es el error clásico de las rejillas: **«quédate con el máximo» premia la
muestra más pequeña**, porque es donde el ruido es mayor.

### ⚠️⚠️ ESTO NO ES UN LISTÓN DE APROBAR, Y NO PUEDE SERLO

El candidato se **fija por nombre** y se eligió **DESPUÉS de ver la tabla**.
Por honesto que sea el motivo, eso es troceo a posteriori. Así que:

- los seis criterios son **DESCARTES**: solo pueden TUMBARLO;
- `FUENTE_DEL_VEREDICTO_PEQUENOS_2 = 'registro hacia adelante'`, igual que el
  LSS el 2026-09-20;
- el veredicto devuelve **`sobrevive`, NO `aprobado`**, y hay una comprobación
  de que ese campo no existe. «No se ha encontrado la razón por la que no
  vale» y «vale» se leen igual en una tabla si no se separan.

⚠️ **Y el listón de la mañana NO se tocó.** Su veredicto sigue siendo NO PASA.
La diferencia con los dos criterios que SÍ se corrigieron en este proyecto —el
70 % del listón de cruces y el desplazamiento de Intradía— es que aquéllos se
cambiaron **antes** de tener un solo resultado real, por ser imposibles por
construcción. Éste tiene el número delante.

### El resultado: SOBREVIVE a los seis

Run `41406542761`, 14 créditos. Día: **112 de 800**.

```
ir EN CONTRA de los pequeños, |sesgo| ≥ 0
  ops 1011 · 17,5 señales/mes
  por 1R     +0,052  contra −0,036 sin filtro
  SIN costes +0,070  contra −0,018        ← la brecha NO es el peaje
  vecinos (≥2) +0,040 · el par que más aporta 23 %
  solape con el MISMO filtro sobre los FONDOS: 580 de 1022 = 57 %
  el lado del dólar que más aporta: 44 %   (46 % / 52 % / 50 %)
```

### ⚠️ EL SOLAPE PASA RASPANDO, Y EL HECHO QUE DESCRIBE ES INCÓMODO

57 % contra un umbral de 60 %. El criterio dice «pasa»; el número dice que
**más de la mitad** de las señales que deja este filtro las deja también el
filtro que suspendió **dos veces**.

📌 **Y lo que NO se midió:** si los dos comparten 580 señales y dan +0,052 y
−0,033, la diferencia la hacen las ~442 exclusivas de este filtro, **y su
resultado por separado no está medido**. Es la pregunta natural que queda
abierta, y hay que hacerla antes de apoyarse en este número.

### ✅ Lo que SÍ queda contestado: no es «vender dólar» disfrazado

El filtro deja pasar ~la mitad de cada grupo del dólar (46 / 52 / 50 %). Cierra
la hipótesis que estaba abierta desde el carry del 2026-10-13 **para este
caso**.

### Qué autoriza sobrevivir, que no es encender nada

Lo dice el propio listón: **proponerle a Néstor que el vigía ANOTE el sesgo del
COT en cada señal**, como ya anota el RSI y `huboSweep`. No enciende nada, no
cuesta un crédito, y en unos meses deja la pregunta re-respondible con datos
que nadie ha mirado. Es lo más barato que se puede hacer con una idea que el
histórico no puede juzgar limpiamente. **No se hace sin que él lo pida.**

### Las decisiones de las piezas

⚠️ **`solape.mjs` usa `|A ∩ B| / |A|` y NO Jaccard**, a propósito: es la misma
definición con la que ya se publicaron dos números aquí (18 % de «comprar la
caída», 76 % de Bollinger). Cambiarla dejaría tres cifras con el mismo nombre
que no se pueden comparar. No es simétrica, y devuelve **los dos conteos**:
con la referencia vacía la fracción también sale 0, y «no solapan» y «no se
pudo mirar» se leen igual si solo se da la fracción.

⚠️ **`mayorAportePorGrupo` exige grupos DISJUNTOS.** La descomposición de una
diferencia de medias solo es exacta si cada señal cae en UN grupo; si cayera en
dos —agrupando por «divisa que compra» y «divisa que vende» a la vez— la suma
valdría el doble y cada fracción saldría inflada **sin dar ningún error**. Por
eso `grupoDolar` devuelve una clave y nunca una lista, y hay prueba de que los
tres aportes suman la mejora entera.

### 📌 El humo NO puede cubrir el solape, y conviene saber por qué

El doble de la CFTC genera a los pequeños con el signo **exactamente opuesto**
a los fondos, así que allí los dos filtros son disjuntos por construcción y el
solape sale **0 % siempre**. Comprobado en el doble antes de dar ese 0 por
bueno. De ahí `prueba-solape.mjs` con casos a mano.

Lo que el humo SÍ comprueba es lo que distingue **«no solapan» de «no se pudo
mirar»**: que el informe diga cuántas señales deja pasar el filtro de
REFERENCIA y que sean más de cero. Si el mapa de claves estuviera roto, el
solape saldría 0 % igual.

⚠️ **Y una comprobación mía del humo no mordía:** contaba las marcas ✅/❌ en
TODO el informe y salían 18 —los 5 criterios de los fondos, los 7 de los
pequeños y los 6 nuevos—, así que `>= 6` se cumplía por construcción. Acotada a
la sección. Es «contar apariciones no es leer», otra vez.

## 2. Los avisos que no pueden sonar, marcados en pantalla

Cambio **EMPAREJADO**: PR #150 aquí y #109 en Intradía, misma rama.

Néstor tenía un aviso que **no iba a sonar nunca** y la app no se lo decía: lo
decía el registro de un workflow que él no lee. Pasa con los de indicador
creados antes del **2026-10-31 a las 16:02 UTC**, que es cuando se empezó a
guardar de qué app salían (comprobado con `git log -S`, no supuesto).

### ⚠️⚠️ LA CONDICIÓN SE MOVIÓ A `src/lib/alertas.js`, QUE ES GEMELO

No es organización. El **programa** decide con ella si un aviso puede sonar y
la **pantalla** decide con ella si lo marca. Vivía en
`scripts/lib/avisos-usuario.mjs`, y el navegador no puede importar de
`scripts/`, así que marcarlo habría pedido una **segunda copia** — y dos copias
de lo que decide si un aviso suena dejarían avisos marcados que sí suenan y
avisos que no suenan sin marcar, **sin que nada fallara**. Es el fallo del
umbral de fuerza copiado en nueve guiones. `APPS` y `appDe` se reexportan desde
el guion para no romper a quien las importaba.

### Las decisiones que no hay que ablandar

⚠️ **`TIPOS_SIN_APP` enumera LA EXCEPCIÓN, no la regla.** El precio es la
excepción porque el bid y el ask salen del puente de MT5, que es uno para las
dos apps. Así un tipo de aviso que se añada mañana **necesita la app** hasta
que alguien venga a escribir que no. Callado se arregla volviéndolo a crear;
sonando con el dato de la app equivocada le dice a su dueño que pasó algo que
no pasó.

⚠️ **Un aviso mudo DEJA de decir «Esperando».** No es añadir una línea: lo que
había era **falso** para este caso — afirmaba que va a sonar.

⚠️ **A PROPÓSITO NO HAY BOTÓN QUE LO ARREGLE SOLO.** Rellenar la app con la de
la pantalla que lo enseña sería adivinar, y pudo crearse en la hermana. Hay una
comprobación que falla si aparece una función `arregla*`/`repara*`, para que
tenga que venir a borrarla a mano.

### 📌 Lo que solo salió mirando la captura

**«No va a sonar» salía en el mismo gris que «Esperando»** — cuatro renglones
iguales donde la única diferencia era leer la frase entera. El estado mudo pasa
a **ÁMBAR**, que aquí no afirma nada del mercado: dice «esto necesita que hagas
algo», que es lo que el ámbar significa en el resto de la app. Ni el build, ni
el lint, ni las 55 pruebas lo veían.

### ⚠️ Y UNA COMPROBACIÓN MÍA NO MORDÍA, POR UNA RAZÓN NUEVA

El bucle recorría `TIPOS`, o sea **los tres tipos que ya existen**, y con una
lista positiva equivalente los tres dan exactamente lo mismo. La propiedad que
quería fijar es sobre **un tipo que todavía no existe**, así que no se puede
ver llamando a la función: con el daño puesto, `necesitaApp({tipo:'loQueVenga'})`
pasaba a decir «no necesita app» y las comprobaciones seguían **todas en
verde**.

📌 Es hermano de la comprobación de la hora que no podía morder corriendo en
UTC (2026-10-24): **el entorno de la prueba no podía distinguir los dos
casos**. Reescrita leyendo el código, como los otros guardianes del repo, y
ahora tumba 3.

(Y otra pasaba por una **doble negación accidental**, `=== false === false`.
Funcionaba, pero por casualidad. Corregida a `=== true`.)

Más el guardián de cableado: que la pantalla **importe y llame** a `avisoMudo`
y que las dos claves existan en `es.js`. `avisoMudo` podría estar escrita,
probada y sin llamar por nadie — que es exactamente lo que pasó con
`soloSeguidos` el 2026-10-31, y lo encontró Néstor.

### Cómo se verificó

Lint contado contra `main` (7 y 8, los mismos), build, **53 de 55** pruebas en
Swing y **38 de 39** en Intradía (el rojo es `prueba-aviso-real`, que pide el
secreto VAPID), y los **78 gemelos idénticos** comparando rama contra rama en
los dos sentidos.

Chromium a **390 px**, banco aislado con un doble del hook, español y árabe:
2 marcas ámbar exactas, el de **precio sin app NO marcado**, 2 estados siguen
diciendo «esperando», 22 hojas de datos y **0 en `rtl`**, la marca heredando
`rtl` (es texto traducido, no un dato), cero desplazamiento lateral y cero
errores de consola.

📌 **Mi doble del hook se inventó las claves** en la primera pasada —`pares`,
`cargando`, `crear`— y le faltaban `seguimiento`, `puedoEscribir`, `anadir` y
`seguir`: la pantalla reventó con «Cannot read properties of undefined (reading
'includes')» y las trece comprobaciones fallaron **como si la app estuviera
rota**. Se arregló leyendo la firma real de `useAvisos.js`. **Van doce veces.**

## 📌 Dos cosas del entorno que costaron un intento cada una

- **El worker se reinició a media tarea.** Todo sobrevivió, pero la lección del
  2026-10-23 sigue en pie: **commitear en cuanto una pieza está coherente**, no
  al final.
- ⚠️ **`--force-with-lease` falla con `stale info` en Intradía**, porque allí el
  fetch solo trae `main` y no hay ref de seguimiento de la rama. La salida es
  `--force-with-lease=<rama>:<sha>` con el sha comprobado antes — que además es
  **más estricto** que el lease normal, no menos.

---

# El resultado por separado, y el vigía anota el sesgo del COT (2026-11-06)

Néstor pidió tres cosas: **«fusiona lo que haya que fusionar. haz el resultado
por separado y haz que el vigía anote el sesgo del COT»**.

⚠️ **NO CAMBIA NI UNA SEÑAL.** Swing sigue en −0,036/−0,040 por unidad de
riesgo con la vara neutra. El COT como FILTRO se midió **dos veces** y
suspendió las dos.

Fusionados primero los dos PR que quedaban del día anterior, seguidos como
manda la convención de los cambios emparejados: **#150 en Swing** (`7145af0`)
y **#109 en Intradía** (`5fbf791`), los dos con `gemelos` en verde.

## 1. «El resultado por separado»: las cuatro celdas del cruce

```
scripts/lib/solape.mjs       + CUADRANTES · cuadranteDe · filtrosPorCuadrante
scripts/prueba-solape.mjs    bloque 12 (87 comprobaciones, eran 68)
scripts/medir-cot.mjs        la tabla, dentro de la sección de los descartes
scripts/humo-cot-pequenos.mjs  2 comprobaciones nuevas
```

Es la pregunta que el solape del **57 %** dejaba abierta y que quedó escrita
como pendiente: el candidato mide **+0,052** y la referencia **−0,033** sobre
conjuntos que comparten **más de la mitad** de las señales, así que la
diferencia la tiene que hacer alguna de las partes y no se sabía cuál.

El cruce parte las señales en **cuatro celdas disjuntas y exhaustivas**
—ambos · solo el candidato · solo la referencia · ninguno— y cada una se mide
con su acierto, su margen y su por 1R.

⚠️ **ES UN DIAGNÓSTICO, NO UN CRITERIO.** Las celdas se miran DESPUÉS de ver el
solape, o sea troceo a posteriori, y además son más chicas que el conjunto
entero, o sea con el margen más ancho. **Ningún descarte las usa**, y si algún
día se quiere perseguir una, va con su propio listón escrito antes.

### ⚠️⚠️ LA VERDAD POR TRUTHINESS, Y NO ES ESTILO

Quien mide es `senales.filter(f)`, o sea `Array.prototype.filter`, que decide
por **truthiness**. Con un `=== true`, un filtro que devolviera un número o una
cadena llevaría la señal a una celda **distinta de la que `medir` le asigna**, y
las celdas dejarían de sumar lo que el informe cuenta **sin dar ningún error**:
cuatro filas con números perfectamente plausibles.

Por eso el informe **comprueba él que suman** —las cuatro contra el total sin
filtro, y las dos del candidato contra el candidato— y lo imprime. Una tabla que
no cuadre se lee exactamente igual que una buena si nadie hace la suma.

📌 **Comprobado que muerde**, con el daño verificado en el archivo antes de
darlo por bueno: exigir `=== true` tumba 1 **y nombra el número** · cambiar el
orden de las celdas tumba 6.

⚠️ **Y el humo NO puede cubrir el contenido de esa tabla**, por el motivo ya
escrito: el doble de la CFTC genera a los pequeños con el signo **exactamente
opuesto** a los fondos, así que allí los dos filtros son disjuntos por
construcción y dos de las cuatro celdas salen vacías. Lo que el humo comprueba
es que la tabla EXISTA y que la línea de «las celdas suman» salga en ✓.

## 2. El vigía anota el sesgo del COT

```
src/lib/cot.js               + sesgoDeNetos · sesgoDeParPublicado
                             + anotacionCot · DIAS_COT_RARO
scripts/lib/cot-historia.mjs   `sesgoDePar` IMPORTA el convenio, ya no lo copia
scripts/lib/vigia-nucleo.mjs   + leerCotPublicado                        PRIMO
scripts/vigia.mjs              lo lee y lo anota
scripts/prueba-vigia.mjs       bloque 15
```

Cada línea nueva de `senales.jsonl` lleva ahora **`cotSesgo` y `cotFecha`**.

⚠️⚠️ **ES LO ÚNICO QUE EL LISTÓN DE LA SEGUNDA VUELTA AUTORIZABA**, y conviene
tenerlo escrito con estas palabras: **no apaga ni una señal, no las reordena, no
las puntúa y no cambia a quién le suena el celular.** Hay comprobación de que el
sesgo no aparece en ningún `filter` ni `sort` del vigía — añadir un filtro
obliga a venir a borrarla a mano.

Lo que compra es que **dentro de unos meses la pregunta se pueda contestar con
días que nadie ha mirado**, en vez de con los mismos cinco años que ya se usaron
para encontrar el candidato. Es lo más barato que se puede hacer con una idea
que el histórico no puede juzgar limpiamente: **no cuesta ni una petición ni un
crédito** — lee el `cot.json` que `publicar-cot.mjs` ya publica a diario.

### ⚠️⚠️ EL CONVENIO VIVE EN UN SOLO SITIO, Y ERA EL RIESGO DE FONDO

Cómo se combinan las dos divisas es la decisión que más fácil se hace mal —el
signo, y si el índice del dólar entra o no— y la misma cuenta la necesitan **el
banco de pruebas** (sobre el histórico de la CFTC) y **el vigía** (sobre el
archivo publicado).

Dos copias se separarían el día que alguien la tocara, y entonces **lo que el
vigía ANOTA y lo que el banco MIDE dirían cosas distintas sin que nada fallara**,
con el listón juzgando a otra regla. Es el fallo del umbral de fuerza copiado en
nueve guiones y el de `ATR_REVERSION` en dos.

`sesgoDeNetos(pctBase, pctCotizada)` es ahora el único sitio donde está la
resta, y `cot-historia.mjs` la importa. Lo que SÍ es propio del histórico es la
**disciplina de fecha** (mirar hacia atrás y descartar los informes que ese día
no se habían publicado todavía); en el vigía esa disciplina **no existe y no
hace falta**, porque el archivo del día solo puede contener lo que la CFTC ya
hizo público. El futuro no existe ahí.

Hay comprobación de que las dos vías dan el MISMO número sobre los mismos netos.

### Las decisiones que no hay que ablandar

⚠️ **LOS DOS CAMPOS VIAJAN JUNTOS O NO VIAJA NINGUNO.** Un sesgo sin su fecha se
lee como de hoy, y el informe del COT llega con **3 a 10 días** de retraso; con
el publicador roto podría llevar meses parado. Un `cotSesgo` suelto sería un
número bien calculado describiendo otra cosa de la que dice describir. Hay cinco
comprobaciones dedicadas, una por par.

⚠️ **NUNCA SE ESCRIBE `null`.** Igual que `huboSweep` y `vara`: el campo solo
aparece cuando hay dato, así que las líneas ya escritas se siguen leyendo igual
y **la ausencia significa «aquí no se pudo» en vez de «el sesgo es 0»**.

⚠️ **UN COT VIEJO SE ANOTA IGUAL, con su fecha dentro, y el log lo grita** por
encima de 21 días. La asimetría va al revés de lo habitual y por una razón
concreta: **no anotarlo lo perdería para siempre**, mientras que anotarlo con su
fecha deja que quien lo mida después descarte la línea. De los dos errores, el
caro es el primero.

⚠️ **UN FALLO LEYENDO EL ARCHIVO NO PUEDE TUMBAR EL VIGÍA.** Sin anotación se
pierde un dato de un experimento sin validar; si el vigía muere, el historial de
la app —**lo único irrecuperable del proyecto**— pierde el día entero. Misma
razón por la que `setupsLSS` va dentro de un `try`. Y se avisa en el log: si eso
saliera todos los días durante meses, el registro se quedaría vacío sin que
nadie lo notara.

⚠️ **VA PARA TODAS LAS SEÑALES, no solo para una regla.** A diferencia de
`huboSweep`, que es un dato de la ruptura, **el sesgo es una propiedad del PAR**:
ese día vale lo mismo para la app que para las cuatro reglas de la sombra. Y por
eso el mismo par sale con el MISMO sesgo en COMPRA y en VENTA — el lado se
combina con el sesgo al medir (`DIRECCIONES`), no al anotar.

### Cómo se verificó

Lint **contado contra `main`** (7 avisos, los mismos), build, **54 de 55**
pruebas en Swing y **38 de 39** en Intradía —el único rojo es
`prueba-aviso-real`, que pide el secreto VAPID y manda un aviso de verdad— y los
**78 gemelos idénticos**, con el clon hermano comprobado en `origin/main`.

**Comprobado que las pruebas MUERDEN**, con el daño verificado en el archivo
antes de darlo por bueno: desenchufar la anotación tumba 1 · quitarle la fecha
al sesgo tumba 5 · devolver la resta propia al histórico tumba 1 · dar la vuelta
al signo tumba 3 aquí **y 4 en `prueba-cot-historia`**.

Y **de punta a punta con el `cot.json` REAL de producción** (informe del
2026-10-27) y el doble de velas, sin gastar un crédito ni usar llave:

| caso | resultado |
|---|---|
| normal | las 6 señales con su sesgo y su fecha |
| los números a mano | EUR/CHF +4,67 (−8,2 − −12,9) · EUR/CAD +18,56 · NZD/CHF −4,56 ✓ |
| los dos campos | **0 líneas con uno sin el otro** |
| sin `cot.json` | avisa y **no anota nada** (0 de 6) |
| con uno de 90 días | **se anota igual**, avisando, con `cotFecha: 2026-08-08` |

📌 **Y el doble de velas necesitó reexportar `PARES`**, que un módulo arrastrado
por el vigía (`lss-banco.mjs`) importa. Se **reexporta del original**, no se
copia: una lista copiada se separaría el día que la app añadiera un par, y el
humo mediría sobre un universo distinto del de producción sin que nada fallara.

## Lo que sigue pendiente de esta pregunta

⚠️ **El registro hacia adelante acaba de empezar.** Hasta que acumule
operaciones no hay nada que medir, y sigue en pie lo del listón: **sobrevivir a
los descartes NO es un aprobado** — el candidato se eligió después de ver la
tabla, así que su único veredicto limpio es el de los días que nadie ha mirado.

📌 Y lo que la tabla de celdas deja claro de entrada: si la mejora resultara
venir de las señales que el candidato COMPARTE con los fondos, lo medido sería
el filtro que ya suspendió dos veces con otro rótulo.

---

# Las cuatro celdas, medidas (2026-11-09). La información está en los PEQUEÑOS

Néstor: **«fusiona y lanza la medición»**. Fusionado el PR #151 (`7da7632`, con
`deploy`, `build` y `gemelos` en verde) y lanzada `medir-cot.yml` sobre `main`
(run `42716587566`, 14 créditos, 1 min 40 s).

⚠️ **NADA SE ENCENDIÓ.** Swing sigue en −0,033/−0,040 por unidad de riesgo con
la vara neutra. Los dos veredictos NO cambian: el listón oficial de los
pequeños **NO PASA** y el candidato **SOBREVIVE** a los seis descartes — que no
es aprobar.

## La tabla que faltaba

Candidato: ir EN CONTRA de los pequeños, |sesgo| ≥ 0 — 1.014 ops, **+0,059**
contra −0,033 sin filtro (el 2026-11-02 eran +0,052 y −0,036: los días
avanzaron, la conclusión no).

| celda | ops | acierto | por 1R |
|---|---:|---:|---:|
| las dos: candidato Y fondos | 573 | 55 % ±4 | **+0,073** |
| SOLO el candidato (los pequeños) | 441 | 53 % ±5 | **+0,041** |
| SOLO los fondos | 412 | 42 % ±5 | **−0,181** |
| ninguno de los dos | 637 | 47 % ±4 | **−0,082** |

✓ Las celdas suman 2.063 (sin filtro: 2.063) y las dos del candidato 1.014.

## Lo que contesta

La duda escrita el 2026-11-06 era: si la mejora viniera de las señales que el
candidato COMPARTE con los fondos, sería el filtro que ya suspendió dos veces
con otro rótulo. **No es eso.** Leída por filas:

- donde los pequeños dicen SÍ, las dos celdas son positivas (+0,073 y +0,041),
  **diga lo que diga el filtro de los fondos**;
- donde los pequeños dicen NO, las dos son negativas (−0,181 y −0,082),
  **diga lo que diga el filtro de los fondos**.

O sea que el eje que separa lo bueno de lo malo es el de los pequeños. Y de
paso se ve por qué el filtro de los fondos suspende: sus 573 compartidas ganan
y sus 412 exclusivas pierden fuerte — (573 × 0,073 + 412 × −0,181) / 985 =
**−0,033**, que es justo el número con el que suspendió.

## ⚠️ Lo que NO autoriza, y los márgenes que hay que mirar

- **Es un DIAGNÓSTICO a posteriori.** Las celdas se miraron después de ver el
  solape y ningún descarte las usa.
- **«SOLO el candidato» da 53 % ±5: el margen incluye el 50 %.** Esa celda sola
  no se distingue de una moneda. Lo que sí se separa sin solaparse es 55 % ±4
  contra 42 % ±5.
- El solape del informe cuenta SEÑALES (580 de 1.024) y la tabla cuenta
  operaciones RESUELTAS (573 de 1.014). No es una contradicción: son las ~10
  que siguen abiertas.
- Sigue en pie todo lo del listón: es un FILTRO (van diez familias medidas y
  diez que no aportan nada), el candidato se eligió después de ver la tabla, y
  no dice nada del sentimiento minorista de un bróker.

## Lo que queda corriendo solo

El vigía anota `cotSesgo` y `cotFecha` en cada señal **desde su próxima
corrida** (la del 2026-11-09 fue antes de fusionar, así que las primeras líneas
anotadas son del 2026-11-10). Es lo único que puede dar un veredicto limpio, y
son meses.

📌 **Para comprobarlo:** la última línea de `historial/senales.jsonl` de la
rama `datos` tiene que traer los dos campos. Si trae uno sin el otro, o
ninguno habiendo `estado/cot.json` publicado, algo falla.

---

# El vigía de Swing ya no trabaja fuera de hora (2026-11-12)

Néstor lo aprobó con un «dale». PR #153, solo Swing. **No cambia ninguna señal.**

## El fallo, y el dato que lo explica

`yaCorrioHoy` decidía si un intento **sobraba**, no si llegaba **a su hora**.
El 2026-11-09 un cron de las 15:50 UTC llegó a las **00:18 UTC del día 10**:
para el reloj mundial ya era día 10, así que trabajó sobre una vela recién
empezada, la apuntó como «la corrida de hoy» y el pulso bueno de las 15:20
se saltó. El historial de ese día salió de una vela con dos horas de vida.

⚠️⚠️ **LA VELA DIARIA DE TWELVE DATA NO CAMBIA DE FECHA A MEDIANOCHE**, aunque
`velas.mjs` la pida con `timezone=UTC`. Medido sobre los `barrido.json`
publicados: a las 19:30 UTC la última vela todavía es la del día, y a las
20:48 UTC ya es la del día SIGUIENTE (2026-11-02 y 2026-11-09). El 2026-10-08
el vigía corrió a las 20:50 y anotó la vela del día 9.

📌 **Esta memoria decía en varios sitios que «las velas de Twelve Data cierran
a las 22:00 UTC». Es falso**, y no se había medido nunca. Lo que sí está medido
es la ventana 19:30-20:48; la hora exacta dentro de ella no.

## El arreglo

- **La ventana, antes de pedir precios:** un intento automático solo trabaja
  entre las **15:00 y las 19:00 UTC** (`VENTANA_VIGIA_UTC`). Fuera, se sale sin
  gastar créditos, sin escribir y **sin dejar la marca de «hoy ya corrió»**.
- **La fecha de la vela, antes del primer `escribir(`:** si la última vela no
  es la de hoy, un automático no anota nada (`velaDeOtroDia`).
- **«forzar» se salta las dos**: es el camino para recuperar un día a mano.

⚠️ **La asimetría va al revés que en `yaCorrioHoy`, y a propósito.** Allí
saltarse cuesta un día; aquí correr fuera de hora cuesta más —anota mal **y**
bloquea al bueno— y saltarse casi nunca pierde el día, porque dentro de la
ventana hay cinco intentos (reloj 15:20, crones 15:50/16:20/16:50, revisión
diaria 17:40).

⚠️ **`hasta` no puede pasar de las 19:00**, y la prueba exige además que los
tres crones de `vigia.yml` y el pulso de `worker.js` caigan dentro: si alguien
mueve un horario fuera de la ventana, ese intento dejaría de trabajar en
silencio — el arreglo convertido en el fallo.

📌 Para probar a mano a otra hora sin red ni llave: un `--import` que sustituya
`Date` por una clase con la hora fija, más `scripts/lib/dobles/hooks.mjs` para
las velas. Así se comprobó: a las 00:18 y a las 20:50 → 0 archivos escritos.

---

# Fase 1 del Analizador: «Mi perfil de riesgo» (2026-11-12). En las dos apps

Néstor aprobó un plan de seis fases (perfil → guardián de riesgo → Analizador
con botones → prueba de Qwen → Qwen interpreta el calendario → Asistente Qwen
a pedido → medir a Qwen). Esto es la primera, y va primero porque las demás la
leen: el Analizador calcula el lote con este perfil y el guardián del Diario
lee sus dos frenos.

```
src/lib/perfilRiesgo.js          las cuentas, SIN Firebase          GEMELO
src/lib/usePerfilRiesgo.js       guardarlo en users/{uid}           GEMELO
src/components/MiPerfil.jsx      la tarjeta, encima de la calculadora  GEMELO
scripts/prueba-perfil.mjs        ~80 comprobaciones, sin internet   GEMELO
firestore.rules                  + `perfilRiesgo` en la lista blanca GEMELO
```

Cuatro campos: capital, riesgo por operación (1/2/3 % con un toque, los que dio
Néstor, o el suyo), pérdida máxima del día y pérdidas seguidas. La calculadora
se rellena sola con el perfil; cambiar un número allí NO toca el perfil.

## Las decisiones que no hay que ablandar

⚠️ **UNA CASILLA VACÍA ES `null`, NUNCA 0.** `Number('')` vale 0, y un capital
de 0 daría un lote de 0. Misma familia que `new Date(null) === 1970`.

⚠️ **UN VALOR GUARDADO RARO NO SE RECORTA: SE QUEDA VACÍO.** Un riesgo del 50 %
no se convierte en 10 (sería decidir por la persona) ni se usa (sería calcular
un lote absurdo).

⚠️ **EL CAPITAL NO SE PROPONE NUNCA.** Solo los dos frenos (3 % y 3).

⚠️ **LOS LÍMITES ESTÁN EN DOS SITIOS** —`LIMITES` y `perfilRiesgoValido` en las
reglas— y la prueba falla si se separan. Las reglas exigen los cuatro campos,
ni uno más ni uno menos, porque la app corre en el teléfono y se puede saltar.

⚠️ **EL RESUMEN VA COMO «RÓTULO: NÚMERO».** «Paras tras 1 pérdidas» es el fallo
de concordancia que ya salió dos veces aquí.

⚠️ **LA APP NO BLOQUEA NADA.** No está conectada al bróker; los frenos solo
avisarán (fase 2).

📌 **Mientras las reglas nuevas no estén publicadas, guardar dice «falta
activar el permiso»** — código propio (`sinPermiso`), no «no se pudo guardar».

📌 **Lo que solo salió mirando la captura:** el resumen entero en letra `mono`
estiraba las palabras árabes letra por letra y partía un rótulo español en dos.
La letra de máquina va solo en los números. (La calculadora de debajo tiene el
mismo defecto en árabe desde antes, y no se tocó.)

---

# Fase 2 del Analizador: el guardián de riesgo del Diario (2026-11-12). En las dos apps

```
src/lib/guardianRiesgo.js          la cuenta, sin Firebase ni React   GEMELO
src/components/GuardianRiesgo.jsx  «Tu freno de hoy», arriba del Diario GEMELO
scripts/prueba-guardian.mjs        ~45 comprobaciones, sin internet    GEMELO
src/lib/useTrades.js               `cerrar` guarda cerradaEl y cerradaEnMs  PRIMO
```

Lee los dos frenos de «Mi perfil de riesgo» y enseña cuánto lleva perdido hoy
la persona («$105.00 / $150.00») y cuántas pérdidas seguidas («2 / 3»). Ámbar a
2/3 del freno o a una pérdida del límite; rojo al tocarlo, con la frase «tu
propia regla dice que no abras más operaciones hasta mañana».

## Las decisiones que no hay que ablandar

⚠️ **SOLO AVISA, NUNCA BLOQUEA.** La app no está conectada al bróker; fingir
que protege sería peor que no tener guardián. El pie lo dice, y hay
comprobación de que la tarjeta no desactiva nada.

⚠️ **EL DÍA ES EL DEL TELÉFONO, NO `toISOString()`.** El Diario guardaba
`fecha` en UTC, así que en Colombia desde las 7 de la tarde ya era «mañana» y
una pérdida de las 8 de la noche no contaba hoy. Ahora `diaLocal()`. La prueba
lo repite en un proceso con `TZ=America/Bogota`, porque en una máquina en UTC
no podría morder (el agujero de la prueba de la hora del 2026-10-24).

⚠️ **CUENTA EL NETO DEL DÍA** (−100 y +60 son 40 perdidos), **LA RACHA ES SOLO
DE HOY** (si no, quien paró ayer tendría el aviso encendido para siempre) y **UN
EMPATE NI SUMA NI CORTA** la racha.

⚠️ **LO VIEJO ES APROXIMADO.** `cerradaEl`/`cerradaEnMs` se guardan desde hoy.
Una operación anterior abierta un día y cerrada otro cuenta en el día de
apertura, y las importadas del mismo día no tienen orden fiable para la racha.

⚠️ **CUENTA SOLO ESTE DIARIO.** Swing e Intradía guardan en colecciones
distintas; quien opere las dos con la misma cuenta tiene el freno partido en
dos. Leer las dos colecciones es posible (las reglas lo dejan) y quedó sin
hacer a propósito: no se pidió.

---

# El Analizador tendrá DOS modos, y el recordatorio antes de Qwen (2026-11-13)

Néstor dio el «dale» a la fase 3 con dos condiciones que mandan sobre el
diseño de aquí en adelante:

> quiero que las apps tengan de manera manual la elección del suscriptor de
> cómo quiere analizar con las herramientas propias de las app pero también
> tendrá la opción de hacer sus análisis con Qwen para que esa IA también la
> pueda hacer los análisis con las herramientas de las apps y en internet

O sea que el Analizador tiene **dos modos**, y el segundo llega en la fase 5:

| modo | quién analiza | con qué |
|---|---|---|
| **manual** (fase 3) | el suscriptor | elige par, dirección y herramientas de la app |
| **con Qwen** (fase 5) | la IA | las mismas herramientas de la app **más internet** |

⚠️ **Consecuencia de diseño desde la fase 3:** la tarjeta se arma con una
función pura que devuelve un objeto de datos (`armarAnalisis` en
`src/lib/analizador.js`), no con texto pegado dentro del componente. Ese
objeto es exactamente lo que la fase 5 le pasará a Qwen como «las
herramientas de la app»: los números los sigue calculando la app y Qwen los
interpreta y los cruza con lo que lea fuera. Si los números salieran de Qwen
serían inventados.

## ⚠️⚠️ RECORDATORIO OBLIGATORIO ANTES DE INSTALAR QWEN

> antes de pasar a la instalación de Qwen me recuerdas para darte unas
> indicaciones precisas que quiero que leas con mucho cuidado y detenimiento
> para que dentro de nuestros objetivos contexto puedas aplicar todo lo que
> allí te comento con una conversación con Qwen

**Antes de empezar la fase 5 (y antes de pedirle que cree la cuenta de
Qwen), hay que recordárselo a Néstor y esperar sus indicaciones.** Leerlas
despacio, entero, y aplicarlas dentro de los objetivos de siempre: no
afirmar más de lo que se puede demostrar, ningún número de acierto sin
medir, la llave nunca en el repositorio ni en el chat.

## ⚠️⚠️ Y LO QUE QWEN TIENE QUE TRAER SÍ O SÍ (Néstor, repetido el 2026-11-13)

> recuerda que cuando tengamos Qwen debe haber también el botón o algo que si
> el suscriptor no entiende las noticias Qwen se la pueda explicar en términos
> sencillos… no quiero que lo olvides para cuando te lo pregunte o tengamos que
> hacerlo

**Un botón «Explícamelo con Qwen» en CADA noticia de la tarjeta «Noticias de
los bancos centrales»** (los titulares de la Fed, el BCE, Nueva Zelanda e ING
van en inglés y tal cual, así que un principiante no los entiende), **además**
del que ya estaba planeado en el calendario, las tasas y el COT junto a
«¿Qué significa?». Qwen explica en palabras sencillas qué dice la noticia.

Las reglas de esa explicación son las mismas de «¿Qué significa?»: **nunca
«compra» ni «vende»**, nunca hacia dónde irá el precio, y al final el aviso de
que no es una señal y la decisión es del suscriptor. El titular original se
sigue enseñando tal cual (el BCE y Nueva Zelanda piden no alterarlo); lo de
Qwen va aparte y rotulado como explicación de la IA.

## ✅ Las indicaciones de Néstor sobre Qwen LLEGARON (2026-11-14)

El recordatorio de arriba ya se cumplió: Néstor pegó su conversación con Qwen
(los 4 prompts fijos, la configuración y cómo integrarse) y decidió punto por
punto. **Todo está en `notas/qwen-conversacion.md`, y esa nota manda sobre
cualquier plan anterior de esta memoria.** Lo esencial:

- **Las instrucciones de Qwen SÍ se pueden cambiar** cuando no den resultados.
  Cada versión lleva número y fecha, y sus resultados se cuentan por separado.
- **Los prompts 3 y 4 van TAL CUAL**, con la puntuación del 1 al 10 y el
  «APROBADO/RECHAZADO», **para medirlos**. Las apps no son públicas todavía. El
  Prompt 4 dice además si el plan cumple las reglas del perfil del suscriptor.
- **Las fases del mercado y «qué divisas se benefician» se MIDEN.**
- **Los números los pone la app; Qwen no cambia ningún dato de las apps.**
- **Qwen puede usar internet** a petición del usuario, combinándolo con los
  datos de la app y citando de dónde sale.
- **5 consultas al día por suscripción.** Las que pasen de ahí se piden al
  desarrollador y se pagan por adelantado.
- ⚠️ **La medición de Qwen va A LA VISTA, no en la sombra:** resultados diarios
  con todos los pares de cada app (14 y 18). Es lo CONTRARIO de las otras
  reglas, y es decisión suya.

📌 **Al hacer la crítica cometí un error de lectura:** comparé el análisis de
EUR/USD de Qwen con los precios del 2026-11-13, y Qwen lo hizo días antes y con
datos que él mismo llamó simulados. Esos precios no podían cuadrar, y así se
le pidió.

## Por qué estas tres fases, explicado para suscriptores (la DECIMOCUARTA)

Néstor la pidió guardada «como las demás», para la página de venta. Va con
las trece de la serie —el volumen, TradingView, la correlación, el swap, la
actividad, el margen de error, Historial contra Diario, las apps contra el
mercado, el oro, la rejilla, la estacionalidad, qué es esta app y las dos
herramientas— y es la primera que no explica un dato sino **qué tres piezas
le dan valor al producto**:

> **¿Me gustan las ideas? Sí, y estas tres en particular:**
>
> **El guardián de riesgo.** Es la mejor de todas: protege al suscriptor de
> sí mismo, que es donde más dinero se pierde, y no depende de acertar el
> mercado.
>
> **El Analizador.** Convierte quince herramientas sueltas en una respuesta.
> Es exactamente el ahorro de tiempo que vendes.
>
> **Qwen.** Le da una cara que el suscriptor ve y entiende de inmediato.

📌 **Por qué vende:** las tres se sostienen sin prometer aciertos. El
guardián vale aunque el mercado no se adivine nunca; el Analizador vende
tiempo, no resultados; y Qwen es la forma en que un principiante entiende lo
que la app ya calcula.

⚠️ **Lo que NO se puede hacer con este texto:** publicarlo diciendo que Qwen
ya está en la app. Hoy está construido el guardián (fase 2, publicado el
2026-11-13) y el Analizador manual está en obra (fase 3). Qwen llega en la
fase 5, y antes de instalarla hay que pedirle a Néstor sus indicaciones.

---

# Fase 3: el Analizador, modo manual (2026-11-13). En las dos apps

```
src/lib/analizador.js          las cuentas y las plantillas, sin React   GEMELO
src/lib/usePlantillas.js       guardarlas en users/{uid}.plantillas      GEMELO
src/components/AnalizadorTab.jsx  la pestaña «Analizar»                  GEMELO
scripts/prueba-analizador.mjs  ~70 comprobaciones, sin internet          GEMELO
src/lib/marketCalc.js          + nivelesApp, fichaAnalisis, `fichas`     PRIMO
firestore.rules                + `plantillas` (lista de 10)              GEMELO
```

Pestaña nueva, la segunda de la barra. La persona elige **par → dirección →
cómo poner el Stop-loss → qué herramientas ver**, y la app arma una tarjeta:
entrada, Stop-loss y Take-profit con sus pips, R/B, lote y riesgo en dólares
con su perfil, más las herramientas encendidas (soporte y resistencia,
pivote, tendencia con sus EMA, RSI, ATR, fuerza de las dos divisas,
compresión, Bollinger %B solo en Swing, calendario de las dos divisas y lado
del swap). «Anotar en el Diario» lleva par, dirección, lote y una nota con
los niveles. Las plantillas guardan herramientas + método con un nombre.

## Las decisiones que no hay que ablandar

⚠️ **NO ELIGE LA DIRECCIÓN.** Arranca sin lado, y sin lado no hay niveles ni
lote. El aviso lo dice ANTES de cualquier control. Si la app eligiera la
dirección sería otra señal sin validar.

⚠️ **NINGÚN NÚMERO NUEVO.** Los tres métodos son cuentas que ya existían:
`app` = `nivelesApp` de cada `marketCalc.js` (exportada y **usada por
`mkSetup`**, así que las señales y el Analizador no pueden separarse — hay
comprobación), `simetrica` = 1,5 ATR (la vara neutra) y `estructura` =
medio ATR por fuera del extremo de 20 velas. El lote es `calcularLote`, el
de la calculadora. El pivote es `pivoteClasico`, que se movió de
`marketCalc.js` de Intradía a `analizador.js` para que las dos apps usen la
misma fórmula.

⚠️ **EL PIVOTE DE SWING ES DE LA PENÚLTIMA VELA**, no de la última: la
última va a medias cuando se publica (11:20 y 19:20 UTC), y un pivote sobre
un día a medias se movería en cada publicación. Sin extremos publicados sale
`null`, nunca calculado sobre cierres.

⚠️ **`armarAnalisis` DEVUELVE DATOS, NO TEXTO**, y pasa por JSON (hay
comprobación). Es lo que la fase 5 le pasará a Qwen como «las herramientas
de la app». Los números los sigue poniendo la app.

⚠️ **UN MÉTODO QUE NO SALE SE DICE.** Con el precio en el extremo de 20
velas, «soporte y resistencia» daría un Take-profit a cero pips y un lote
infinito; `nivelesDe` devuelve `null` y la tarjeta explica que con ese
método no sale.

⚠️ **SOLO SE OFRECEN LAS HERRAMIENTAS QUE LA APP CALCULA.** Intradía no
tiene Bollinger y el botón no aparece allí (comprobado en el navegador).

⚠️ **LAS FICHAS NO SE FILTRAN POR «MIS PARES»** (está en `NO_SE_FILTRAN`):
en el Analizador el par se elige a mano.

⚠️ **El freno del guardián sale en la tarjeta** (rojo si se tocó, ámbar si
queda poco), leyendo `estadoDelDia` — no una cuenta nueva.

⚠️ **LAS REGLAS DE FIRESTORE HAY QUE PUBLICARLAS** para que guardar
plantillas funcione (Actions → «Publicar las reglas de Firestore», casilla
«aplicar»). Mientras no, guardar dice «falta activar el permiso» y todo lo
demás funciona.

## Lo que solo se vio en el navegador

📌 **En árabe el precio y los pips del Stop-loss salían al revés** —«(42
pips) 1.1012»—: dos números sueltos dentro de una fila `rtl`. Ahora van en
UN bloque `ltr`. Ni el build ni las 70 comprobaciones lo veían.

📌 **Intradía ofrecía el botón de Bollinger**, que ahí diría siempre «Sin
dato». Se ofrecen solo las herramientas con dato en algún par.

📌 Y mi banco marcó como «dato de color» el icono verde de la pestaña
activa (◎). Era el banco, no la app: se acotó a fuera de la barra.

Verificado a 390 px con el `barrido.json`, `calendario.json` y `tasas.json`
REALES de producción, pasando por `useMarketData` y `useCalendario`, en
español y árabe, sin perfil, con el freno tocado, y las 7 pestañas cabiendo
en los 13 idiomas. Cero errores de consola y cero desplazamiento lateral.

## Comprobado que las pruebas muerden

elegir COMPRA por defecto tumba 4 · 12 plantillas en la app y 10 en la
regla tumba 2 · calendario sin filtrar por divisa tumba 1 · la geometría
copiada en `mkSetup` en vez de `nivelesApp` tumba 1.

## Lo que viene

El **modo con Qwen** (fase 5) va encima de esta misma pantalla. ⚠️ Antes de
la fase 5 hay que **recordarle a Néstor que quiere dar indicaciones** sobre
la conversación con Qwen, y esperarlas.

---

# «¿Qué significa?» bajo cada noticia, tasa y fila del COT (2026-11-13). En las dos apps

Néstor: un principiante ve «USD Core PPI m/m (Inflación) · Mueve mucho ·
previsto 0.3 % · anterior 0.7 %» y no entiende nada. Pidió un botón que
amplíe la información en palabras sencillas, en el calendario, las tasas, el
COT y todo lo que sea noticia. Es la parte 1 de tres; la 2 es la sonda de
noticias (fase 4) y la 3 el botón «Explícamelo con Qwen» (fase 5), que **no
se toca hasta que Néstor mande sus indicaciones sobre Qwen**.

```
src/lib/explicacion.js          qué se explica, como DATOS          GEMELO
src/components/Explica.jsx      el botón y la caja                  GEMELO
scripts/prueba-explicacion.mjs  ~45 comprobaciones                  GEMELO
src/components/Calendario.jsx   botón en cada noticia               GEMELO
src/components/Tasas.jsx        botón en cada par y en cada tasa    GEMELO
src/components/Cot.jsx          botón en cada fila (solo Swing)     PRIMO
```

Son **95 gemelos** (eran 92).

## Las dos reglas que puso Néstor, y que no hay que ablandar

⚠️⚠️ **SOLO DICE SI UN DATO SALE ALTO O BAJO, NUNCA COMPRA O VENTA.** Sus
palabras: «si sale alto solo debe indicar que está alto o bajo, no debe decir
compra o venta, de esa manera no estamos dando una señal». La frase que se lee
en todas partes —«un dato de inflación alto suele fortalecer la divisa»— es
exactamente una señal sin medir, y no está. La prueba falla si el texto de una
noticia (en español o inglés) dice compr-/vend-/fortalec-/debilit-, o si
`explicacion.js` nombra un lado o exporta algo que suene a señal.

⚠️⚠️ **CADA EXPLICACIÓN TERMINA CON EL AVISO de que no es una señal y la
decisión es del suscriptor** (`explica.noEsSenal`). Va dentro de `Explica.jsx`,
así que ninguna explicación puede salir sin él. Al final y no al principio: aquí
no previene de leer mal un número, cierra lo explicado, que es cuando aparece
la pregunta «¿y entonces qué hago?».

## Lo que dice cada explicación

- **Noticia:** de qué familia es (inflación, empleo, tasas…) y por qué la mira
  un banco central; qué significa cada trozo de jerga del nombre (Core, CPI,
  PPI, PMI, GDP, Flash, m/m, q/q, y/y); qué quiere decir «Mueve mucho»; si lo
  previsto sale **más alto, más bajo o igual** que lo anterior, con los dos
  números; y que lo que mueve el precio es la **sorpresa** contra lo previsto.
- **Tasa de un par:** cuánto paga cada divisa, la diferencia, de qué lado juega
  el swap si la dejas abierta de noche — dicho como **coste**, «no una razón
  para abrirla» — y que no es la cifra del bróker.
- **Tasa suelta:** qué banco central la fija (por su nombre), qué significa que
  suba o baje, cómo cambió la última vez, y por qué la fecha no es de hoy.
- **Fila del COT:** cómo están apostando los fondos especulativos, que eso no
  dice qué va a pasar, qué movieron esta semana, qué significa la frase del
  percentil y el retraso del dato.

## Decisiones que no hay que deshacer

⚠️ **`explicacion.js` DEVUELVE DATOS, NO TEXTO.** La frase la arma la pantalla
en el idioma de quien mira, y ese mismo objeto es lo que el botón de Qwen (fase
5) le pasará como contexto. Hay comprobación de que pasa por JSON intacto.

⚠️ **LA COMPARACIÓN NO SE INVENTA NADA.** «<0.1%» es una cota y no se compara;
dos unidades distintas («0.3%» contra «24K») tampoco; lo vacío es `null`, nunca
0. Si no se puede comparar, se enseñan los dos números sin decir alto ni bajo.

⚠️ **LO QUE NO RECONOCE VA A «general»**, que dice que la app no sabe de qué
familia es. Nunca una familia inventada — misma regla que `categoriaDe`.

⚠️ **SOLO EL BOTÓN VA SANGRADO; LA EXPLICACIÓN USA EL ANCHO ENTERO**
(`sangria`). Con la sangría de la fila salía en una columna de tres palabras
por renglón. **Lo vio la captura, no las pruebas.**

## 📌 Dos fallos que cazó la prueba al estrenarse

1. **`[+-−]` en la expresión que lee los números era un RANGO** del `+` al `−`
   (U+2212), que incluye el `<` y todos los dígitos. «<0.1%» se leía como
   número y «53.1» perdía su primer dígito. Ahora `[+\-−]`.
2. **La frase del comercio decía «lo que el país vende y compra»** y la del CPI
   «lo que las personas compran»: no son señales, pero la regla de arriba tiene
   que poder ser estricta, así que se reescribieron («exporta e importa», «en el
   día a día»). La única excepción escrita es «gerentes de compras», que es el
   nombre del cargo que contesta el PMI.

## Cómo se verificó

Lint contado contra `main` (7 y 8, los mismos), build, **todas** las pruebas
sin internet en los dos repos, `prueba-idiomas` en los 13 y los 95 gemelos.
**Comprobado que la prueba nueva muerde**, con el daño verificado en el archivo:
quitar el aviso de `Explica.jsx` tumba 1 · meter «suele fortalecer la divisa» en
la inflación tumba 1 · desenchufar el botón del calendario tumba 1.

Y en **Chromium a 390 px** con `tasas.json` y `cot.json` reales de producción y
un calendario de siete noticias de familias distintas, en español y árabe: 37
botones, las siete explicaciones con su aviso, MÁS BAJO / MÁS ALTO / IGUAL con
sus números, la cota sin comparar, la familia desconocida en «general», ninguna
explicación de noticia con compra o venta, la caja heredando `rtl` en árabe,
los códigos de divisa en `ltr`, cero errores de consola y cero desplazamiento
lateral. Y sin `cot.json` (como en Intradía) no revienta nada.

---

# Las ventas en pausa se ENSEÑAN con sus niveles (2026-11-13). Solo Swing

Néstor, leyendo el reporte: **«si pasan los umbrales quiero que se vean»**.
Eligió «Enseñarlas y medir» por `AskUserQuestion`. Hasta hoy el reporte solo
decía cuántas eran y la app ni eso.

⚠️ **NO SE REACTIVAN.** `VENTAS_PAUSADAS` sigue en `true`: la app no las
propone y el celular no suena por ellas (los avisos los manda el vigía, que las
sigue marcando con `esSombra`).

- `derivarVista` devuelve **`setupsPausados`**: las 3 primeras ventas que pasan
  el umbral, con `pausada: true`. **Son exactamente las que anota el vigía**
  (mismo `cls`, mismo orden, mismo `topN`, misma geometría), y
  `prueba-umbral.mjs` lo comprueba nivel por nivel. Nunca entran en `setups`.
- En la app van dentro de «Mejores para vender», con su aviso ANTES de las
  tarjetas y la etiqueta «VENTA EN PAUSA» en cada una (y en el detalle).
- En el reporte, bloque propio «Ventas en pausa — pasaron el umbral», después de
  la línea de los bloqueados y antes de la reversión.

## Lo que se vio al mirar el registro real

| (registro hacia adelante, hasta el 2026-11-13) | ops | acierto | pips |
|---|---:|---:|---:|
| compras que la app propone | 42 | 45 % | −1.490 |
| ventas en pausa (sombra) | 32 | 56 % | −458 |

La pausa se decidió el 2026-08-12 con el banco de entonces (219 días, ventas
40 % y −0,30). **En la realidad las ventas van MEJOR que las compras, y las dos
pierden** (la geometría de la app pide ~60 % para empatar). Con 32 operaciones
el margen es ±17: no distingue nada todavía. La regla de `reglas.js` sigue en
pie: se reactivan solo si el banco de pruebas da positivo en el lado de las
ventas.

---

# Fase 4: la sonda de fuentes de noticias (2026-11-13). Solo Swing

```
app/scripts/lib/noticias.mjs        leer RSS/Atom y el veredicto (puro)
app/scripts/sonda-noticias.mjs      15 candidatas: 8 bancos centrales + 7 medios
app/scripts/prueba-noticias.mjs     ~40 comprobaciones, sin internet
.github/workflows/sonda-noticias.yml  solo a mano, permiso de LECTURA, sin llaves
```

Sonda primero, lector después, como el calendario, las tasas y el COT.

## Los cinco criterios, escritos antes de ver un titular

200 sin credencial · robots.txt no lo prohíbe (solo DESCARTA, no autoriza) ·
al menos 3 titulares · el 80 % con FECHA y ENLACE · el último de menos de 72 h
(un canal parado sigue respondiendo 200). Que hable de Forex **no** se exige:
la nota de prensa de un banco central es la noticia de su divisa. Se cuenta
cuántos titulares nombran una de nuestras divisas, como información.

⚠️ **Tres estados, y el del medio es el que importa:** `sirve` · `no-se-pudo`
(no se pudo LEER: no dice nada de la fuente) · `no-sirve` (se leyó y falla un
criterio). Sin fuentes leídas el veredicto general es «no se pudo mirar», nunca
«no hay fuentes» — la asimetría de `veredictoBusqueda`.

⚠️ **Una fecha que no se entiende es `null`**, nunca «ahora» ni 1970.

⚠️ **Escrito antes:** una noticia NO es una señal (dirá qué pasó y cuándo,
nunca hacia dónde); se guardaría solo titular, fecha, enlace y fuente; las
fuentes COMERCIALES pasan solo criterios técnicos y sus condiciones de uso las
lee una persona; usarlas para decidir sería un FILTRO y va al banco antes.

📌 **Un workflow nuevo no se puede lanzar desde una rama** (404): hay que
fusionarlo antes de pulsarlo.

## ✅ La sonda corrió (2026-11-13, run 43495754804). SIRVEN 9 de 15

| fuente | veredicto | nota |
|---|---|---|
| Fed, BCE, BoE, BoJ, SNB, RBNZ | ✅ sirve | notas de prensa con fecha y enlace |
| Banco de Canadá | ❌ «parado» (último hace 8 días) | ⚠️ ver abajo: el criterio está mal calibrado para bancos centrales |
| RBA | ❌ 1 titular | ese canal es solo de comunicados; puede haber otro |
| ForexLive | ✅ sirve | ⚠️ **ahora redirige a `investinglive.com`**: cambió de nombre |
| Investing.com — Forex | ✅ sirve | 8 de 10 titulares nombran una de nuestras divisas |
| ING Think | ✅ sirve | casi nada de nuestras divisas (1 de 10) |
| FXStreet (×2) | 403 | a un User-Agent honesto. Se respeta |
| DailyForex · BabyPips | 404 · 400 | conjeturas de dirección que no eran |

⚠️⚠️ **EL CRITERIO DE FRESCURA (72 h) SIRVE PARA MEDIOS Y NO PARA BANCOS
CENTRALES.** Un banco central publica cuando decide algo; ocho días sin nota de
prensa es lo normal y no un canal muerto. Tumbar al Banco de Canadá por eso es
una etiqueta equivocada. **NO se cambió el criterio después de ver el
resultado**: queda anotado para el lector, que tendrá que juzgar un canal de
banco central por si responde y trae fechas, no por lo reciente.

⚠️ **Las tres comerciales pasan solo los criterios técnicos.** Antes de
construir un lector con ellas, Néstor (o quien él diga) lee sus condiciones de
uso. Investing.com y ForexLive/investingLive son empresas, no organismos.

## El banco de las ventas, con los datos de hoy (2026-11-13)

1.334 días, rejilla limpia, costes. **Con la geometría de la app:** compras
1.071 · 58 % · **−0,00**; ventas 996 · 55 % · **−0,05**. **Con la vara neutra
por mitades:** compras +0,02 → −0,03; ventas −0,07 → +0,02.

La diferencia se encogió muchísimo desde agosto (entonces −0,00 contra −0,30),
pero **las ventas siguen en negativo y la dirección cambia de una mitad a otra**
— la firma de la moneda al aire. La regla de `reglas.js` (reactivar solo si el
banco da positivo en las ventas) **no se cumple: siguen en pausa**, y ahora se
ven en pantalla.

## Las condiciones de uso de los tres medios, leídas (2026-11-13)

Néstor: «lee sus condiciones para que los usemos en las apps». Leídas enteras
(Investing.com desde su copia en `cdn.investing.com/about-us/terms_and_conditions.html`,
versión de agosto de 2026; las otras dos desde sus páginas). **No es consejo
legal**, pero lo que dicen no deja dudas:

| medio | ¿se puede usar en una app de pago? | lo que dicen |
|---|---|---|
| **Investing.com** | ❌ **NO** | §10: uso **solo personal**, prohibido «cualquier propósito comercial»; prohibido «cualquier sistema automático para extraer datos o contenido… para cualquier propósito» (nombra robots y programas); prohibido redistribuir o mostrar. §14: la información es «solo para tu uso interno». Permiso por escrito: `tools@investing.com` |
| **investingLive (ForexLive)** | ❌ **NO sin permiso escrito** | el contenido «no debe copiarse, transmitirse ni publicarse en ninguna forma» ni usarse de forma comercial o no personal sin consentimiento previo por escrito. Contacto: `communications@investinglive.com` |
| **ING THINK** | ✅ **SÍ, con condiciones** | en el contenido donde **ING Bank N.V. figura como dueño**, ING da licencia para usarlo, distribuirlo, reproducirlo, modificarlo y mostrarlo **citando a ING Bank N.V. como dueño del copyright**. El de otros autores («THINK Outside») queda fuera |

⚠️ **Consecuencia:** de los tres, solo ING se puede usar, y es el que menos
habla de nuestras divisas (1 de 10 titulares en la sonda). Las fuentes más
seguras siguen siendo las notas de prensa de los **bancos centrales**, cuyas
condiciones **todavía no se han leído** una por una.

⚠️ **Que el canal RSS esté abierto no autoriza nada.** Investing.com respondió
200 a la sonda y sus condiciones prohíben justo eso. Es lo escrito en
`robots.mjs`: robots.txt y un 200 solo DESCARTAN, no aprueban.

## Las condiciones de los bancos centrales, y las noticias YA en las dos apps (2026-11-13)

Néstor: «dale con el 1 luego 2 y 3». Leídas las condiciones de los seis bancos
centrales que pasaron la sonda (texto de cada página legal, no de memoria):

| banco | ¿en una app de pago? | lo que dice |
|---|---|---|
| **Reserva Federal** | ✅ | dominio público; «citar a la Junta como fuente». Sin sellos ni logos |
| **BCE** | ✅ | uso libre citando al BCE y sin alterarlo; los documentos firmados (working papers) no se reproducen enteros — un titular con enlace no es reproducirlos |
| **Banco de la Reserva de Nueva Zelanda** | ✅ | reproducir citándolo como fuente y dueño. **Acceso automático: máx. 120 peticiones/hora y User-Agent `RBNZ-Automated-Agent/<org>/<propósito>`** — el publicador lo usa |
| Banco de Inglaterra | ❌ sin permiso | solo uso personal o interno no comercial; formulario de permiso |
| Banco de Japón | ❌ sin permiso | la copia comercial exige permiso previo (`post.prd8@boj.or.jp`) |
| Banco Nacional Suizo | ❌ | solo fines no comerciales |

```
app/scripts/lib/noticias.mjs      + FUENTES_PUBLICABLES, entradaPublicable, prepararNoticias
app/scripts/publicar-noticias.mjs escribe estado/noticias.json (rama datos de Swing)
.github/workflows/noticias.yml    cada 4 h, todos los días; el reloj de fuera NO lo pulsa
app/src/lib/useNoticias.js        GEMELO — las DOS apps leen el archivo de Swing
app/src/components/Noticias.jsx   GEMELO — debajo del calendario, plegada
```

⚠️ **Solo Fed, BCE, Nueva Zelanda e ING.** Hay una comprobación que falla si
aparece Investing, investingLive, BoE, BoJ, SNB o FXStreet en la lista.

⚠️ **Titular, fecha, enlace y fuente, TAL CUAL**, en su idioma original (el BCE
y Nueva Zelanda piden no alterar). Nunca el texto de la noticia. El enlace
tiene que ir al mismo sitio que el canal. Lo que ING marque «THINK Outside»
queda fuera — su licencia solo cubre lo de ING Bank N.V. ⚠️ **No se ha visto
todavía cómo marca ING lo de terceros en su canal**: el publicador imprime las
categorías en el log para revisarlo en la primera corrida.

⚠️ **El aviso de que una noticia no es una señal va ANTES de los titulares**, y
la atribución que pide cada fuente va al pie, sin logos.

📌 **Las dos apps leen el archivo de Swing** (como el puente de MT5): dos
publicadores serían el doble de peticiones a sitios que piden moderación.

📌 **Primera corrida del publicador (2026-11-13, run 43499923690):** 15 noticias
de 4 fuentes (Fed 4 · BCE 4 · RBNZ 1 · ING 6), 4,1 KB. **El canal de ING no trae
categorías** («(ninguna)» en el log), así que lo de «THINK Outside» solo se puede
filtrar por la dirección. Y ese día ING ocupaba los primeros puestos con
noticias de Polonia, Turquía y Europa del Este: propuesto a Néstor dejar de ING
solo lo que nombre una de las 8 divisas, sin decidir.

Los correos para pedir permiso a Investing.com e investingLive están en
`notas/correos-permiso-noticias.md`. Los manda Néstor; sin su respuesta escrita
no se añade ninguna de las dos fuentes.

## De ING solo lo que nombra una de las 8 divisas (2026-11-13)

Pedido por Néstor. `soloSiNombraDivisa: true` en la entrada de ING de
`FUENTES_PUBLICABLES`; `entradaPublicable` lo aplica con `divisasDe` ANTES de
quedarse con las 6 más recientes, así que entran las 6 últimas que sí nombran
una divisa. Los bancos centrales no lo llevan: su nota de prensa es la noticia
de su divisa aunque el titular no la nombre (hay comprobación).

⚠️ **Con el archivo publicado ese día, las 6 de ING habrían quedado FUERA**
(Polonia, Turquía, República Checa, IA…). Hay días en que ING no saldrá en la
tarjeta, y eso es el filtro funcionando, no un fallo: la fuente sale con `n: 0`.

📌 `divisasDe` cuenta «dollar» como USD, así que «Australian dollar» marca USD y
AUD. Para decidir si entra da igual (nombra una divisa nuestra igualmente).

Los correos de permiso pasan de 2 a 5 (se suman Banco de Inglaterra, de Japón y
Suizo) con una tabla de a dónde mandar cada uno, comprobada en sus páginas
legales: `notas/correos-permiso-noticias.md`. El de Inglaterra va por
formulario (enlace en bankofengland.co.uk/legal); los demás por correo.

## La divisa delante de cada noticia (2026-11-13). En las dos apps

Pedido por Néstor, pensando en los principiantes: cada titular lleva a la
izquierda el código de su divisa, igual que el calendario (Fed → USD, BCE →
EUR, Nueva Zelanda → NZD; en ING, las que nombra el titular, una debajo de
otra). `Noticias.jsx` es GEMELO, así que el cambio va en las dos apps con la
misma rama. El dato ya venía en `noticias.json` (`div`); antes salía al final
de la línea gris de la fecha y casi no se veía.

⚠️ Color neutro: decir de qué divisa habla una noticia no dice si le va bien
o mal. En árabe el código va al principio de la línea (a la derecha), que es
lo correcto, y en `ltr` para que no se dé la vuelta.

⚠️ De paso: `divisasDe` marcaba «Australian dollar» como USD **y** AUD, porque
«dollar» se contaba como dólar estadounidense. Con la divisa delante eso le
diría a un principiante algo falso. Ahora «dollar» precedido de Canadian,
Australian o New Zealand no cuenta como USD (5 comprobaciones nuevas).

## El calendario ya no desaparece cuando no hay nada (2026-11-13). En las dos apps

Néstor abrió las dos apps un viernes por la noche, no vio el calendario y
preguntó si se había quitado. No: sin eventos en las próximas 48 horas la
tarjeta se escondía entera, y desaparecer sin decir por qué se lee como «lo
quitaron». Ahora `estadoTarjeta` (en `calendario.js`, GEMELO) da tres casos:

- `'con'` → la tarjeta de siempre;
- `'vacia'` → el archivo llegó y no hay nada en 48 h: la tarjeta SE QUEDA y
  dice, visible sin abrir, «Sin datos importantes en las próximas 48 horas».
  Dentro explica que la app no está rota y, si el archivo ya trae algo más
  allá de las 48 h, cuándo es el siguiente (`siguienteFuera`);
- `'cargando'` → todavía no llegó nada: dice «Cargando el calendario…»;
- `'fallo'` → no se pudo bajar y no hay copia: dice QUÉ falló (en ámbar).

⚠️⚠️ **LA TARJETA NO DESAPARECE NUNCA.** Lo pidió Néstor el mismo día: «la
tarjeta no debe desaparecer nunca y si es porque no hay internet solamente debe
notificar ese fallo o el fallo que sea». `useCalendario` (PRIMO) ya no se calla
los fallos: sin copia devuelve `{ fallo }`; con copia guardada devuelve la copia
con `fallo` pegado, y la tarjeta la enseña avisando de que no se pudo
actualizar. `clasificarFallo` da `sinRed` (solo si el teléfono dice que no hay
red), `conexion`, `tiempo`, `http` (con su código), `formato` o `desconocido`.

⚠️ **Sin archivo NO se dice «no hay datos»**: sería afirmar algo del mercado
sin haberlo mirado. El texto del fallo dice justo eso: que la app no pudo
mirarlos. Y el Analizador ya no lee un `{ fallo }` como «cero eventos».

📌 Es UNA sola `TarjetaPlegable` para los dos casos (cambian título, avance y
contenido): `prueba-idiomas.mjs` exige un solo `paraQue` por archivo, y la
primera versión con dos tarjetas lo hizo saltar. Sigue arriba de las noticias
de los bancos, como estaba. Bloque 13 de `prueba-calendario.mjs`.

# La guía de las herramientas nuevas para suscriptores (2026-11-13)

Néstor pidió guardar «todos los pasos o explicaciones de cada una de las cosas
o herramientas que hemos hecho nuevas», para los suscriptores. Está en
**`notas/guia-herramientas-suscriptores.md`**: Mi perfil de riesgo, Tu freno de
hoy, el Analizador, Mis pares, Mis avisos, el Calendario económico, las
Noticias de los bancos centrales, «¿Qué significa?», lo que señalaron las
reglas en pruebas, lo que mide positivo y las ventas en pausa. Cada una con
dónde está, para qué sirve, paso a paso, un ejemplo y lo que NO hace, más una
tabla de en cuál de las dos apps está cada una.

⚠️ **Es la base del tutorial con imágenes que falta para la landing.** Antes de
publicarla, comprobar que cada pantalla sigue como la describe: una guía que no
se toca envejece en silencio cuando cambia la app. Y sigue en pie lo de siempre
para la landing: ningún número de acierto verificado, ninguna promesa de
señales.

---

# Fase 5, primera pieza: el puente de Qwen y la sonda (2026-11-14)

```
puente-qwen/worker.js          el puente (Cloudflare) · las INSTRUCCIONES viven aquí
puente-qwen/README.md          los clics: la llave de la sonda en GitHub, el puente en Cloudflare
app/src/lib/qwenValidar.js     las reglas sobre lo que contesta Qwen (sonda y, luego, la app)
app/scripts/sonda-qwen.mjs     los tres modelos con datos reales, a mano
app/scripts/prueba-qwen.mjs    ~90 comprobaciones, sin internet ni llave
.github/workflows/sonda-qwen.yml   solo a mano, permiso de LECTURA, secreto QWEN_KEY
```

Solo Swing. **No cambia nada de ninguna app** todavía: es la pieza que va
debajo de «Explícamelo» y del Analizador con Qwen.

⚠️⚠️ **DOS LLAVES, NO UNA.** La sonda (y luego la medición diaria) corre en
GitHub Actions y lleva su llave como secreto de GitHub `QWEN_KEY`; el puente
corre en Cloudflare con OTRA llave. Si una se escapa o se pone a gastar, se
borra esa sola. Antes estaba escrito «la llave va a Cloudflare»: era el plan
con una sola pieza.

⚠️ **LAS INSTRUCCIONES DE QWEN VIVEN EN `worker.js` Y LA SONDA LAS IMPORTA DE
AHÍ.** Dos copias se separarían, y la sonda mediría algo distinto de lo que
reciben los suscriptores. Es el patrón de la lista del reloj. La app solo manda
la TAREA y los DATOS: desde el teléfono nadie puede quitarle a Qwen la regla de
no decir «compra».

⚠️ **LOS PROMPTS 3 Y 4 VAN TAL CUAL**, con los datos de la app y un formato JSON
añadido para poder medirlos. `VERSION` lleva número y fecha: cada versión se
cuenta aparte.

⚠️ **A QWEN SE LE MANDAN LOS NÚMEROS COMO SE VEN EN PANTALLA**
(`analisisParaQwen`), no los crudos: un Stop-loss de 1.098682569512187 lo
redondearía a su manera, y entonces «no cambies los números» dejaría de poder
comprobarse. Las reglas comparan a medio pip, el lote a dos decimales y el R/B
con un 5 %.

⚠️ **El puente:** solo atiende con sesión de Firebase **y** ficha `aprobado`
(lo pregunta a Firestore con el token de la persona: las reglas ya solo dejan
leer la ficha propia, así que no hace falta otra llave); 5 consultas al día en
hora de Colombia (admin 50) contadas en un KV de Cloudflare; si Qwen falla, la
consulta se devuelve; techo de 400 al día para toda la cuenta; CORS solo para
la app publicada.

📌 **`\b` no sirve detrás de «subirá»:** en JavaScript la «á» no cuenta como
letra para `\b`, así que `subir[áa]\b` no cazaba nada. Lo cazó la prueba.

**Lo que falta:** que Néstor cree la llave `sonda-github` y la guarde como
secreto `QWEN_KEY` (README §A), lanzar la sonda, y con sus números elegir el
modelo. El puente en Cloudflare (README §B) se monta cuando la app tenga el
botón.

---

# El Analizador junta TODAS las herramientas (2026-11-15). En las dos apps

Néstor trajo otra conversación que describía «un motor de síntesis
multi-factorial» y preguntó si era lo que se estaba montando. **Sí: es el
Analizador** (pestaña «Analizar»). Lo que faltaba era que usara las 15
herramientas y no 9. Se añadieron las seis que faltaban:

| herramienta | qué enseña | app |
|---|---|---|
| `spread` | spread en pips, **spread / Stop-loss** de esa tarjeta, actividad frente al par más activo | las dos |
| `cot` | fondos comprados/vendidos en las dos divisas, con la fecha del informe | solo Swing |
| `oro` | correlación del oro con el par y su cambio en 20 sesiones | solo Swing |
| `correlacion` | pares con \|r\| ≥ 0,7 respecto a éste | solo Swing |
| `estacionalidad` | recorrido típico de hoy, este mes (y esta hora en Intradía) ×media, y meses en verde con su ± | las dos |
| `diario` | tus operaciones cerradas en el par (con ±) y abiertas que comparten divisa | las dos |

⚠️ **Lo que se ofrece se decide por el DATO** (`herramientasDisponibles`), no
por el nombre de la app: así `analizador.js` y `AnalizadorTab.jsx` siguen
GEMELOS. El COT, el oro y la correlación llegan por **props** desde el `App.jsx`
de Swing (un gemelo no puede importar `useCot`/`useOro`, que en Intradía no
existen); el spread y la estacionalidad los baja la propia pantalla con hooks
que existen en las dos.

⚠️ **Ninguna de las seis elige la dirección ni da un veredicto.** Cada bloque
lleva su nota: el spread es de una cuenta real del desarrollador, no del
suscriptor; el COT no dice hacia dónde; la estacionalidad mide cuánto, no hacia
dónde, y la dirección por mes va con un ± de ~23 puntos.

⚠️ `null` es «no lo sé» y nunca 0. En fin de semana la fila del día no sale (no
hubo mercado). La edad de la foto del bróker sale en min o en h.

Comprobado en Chromium a 390 px con los datos reales de producción, en español
y árabe: cero errores de consola, cero desplazamiento lateral, cero datos en
`rtl`; y sin COT/oro/correlación (modo Intradía) esos botones no salen.

⚠️⚠️ **NUNCA NOMBRAR AL BRÓKER EN NADA QUE VEA EL SUSCRIPTOR** (Néstor,
2026-11-15: «jamás debe decir cuál es el nombre de mi bróker, no le voy a hacer
publicidad»). La primera versión de la nota del spread lo nombraba en los 13
idiomas y se corrigió antes de fusionar. Se dice «una cuenta real del
desarrollador de la app», igual que `vivo.cuentaGenerica` desde el 2026-10-30.
`prueba-analizador.mjs` (GEMELO) falla si el nombre aparece en cualquiera de
los 13 diccionarios. Vale también para la landing, los tutoriales y el curso.

📌 Las explicaciones de las seis herramientas para suscriptores están en
`notas/guia-herramientas-suscriptores.md`, sección del Analizador.

---

# El FVG (brecha de valor justo): medido, NO pasa, y aun así va al Analizador (2026-11-15)

Néstor preguntó por **IPDA y FVG** (ICT). IPDA («el algoritmo de los bancos que
entrega el precio») no se puede medir: no es un dato, es una creencia, y choca
con que el Forex no tiene un sitio central. El FVG sí: solo pide máximo y
mínimo. Pidió **medirlo y añadirlo al Analizador** como las seis anteriores.

```
src/lib/fvg.js                      la matemática                    GEMELO (95)
scripts/lib/preregistro-fvg.mjs     el listón, fecha 2026-11-15 dentro   solo Swing
scripts/medir-fvg.mjs + fvg.yml     solo a mano, lectura, 14 créditos   solo Swing
scripts/prueba-fvg.mjs              comprobaciones sin internet        solo Swing
```

**Definición:** hueco alcista si el mínimo de la vela 3 > máximo de la vela 1;
bajista al revés. **Regla medida:** el PRIMER regreso a un hueco de las últimas
20 velas, sin tocar desde que se formó, y sin cerrar atravesándolo → entrar a
favor del salto (lectura de ICT). **Control:** el mismo disparo al revés.

## El resultado (run 43649733650, 1.332 días, vara neutra 1:1, con costes)

| | ops | acierto | por 1R | sin costes | 1ª mit | 2ª mit | +swap |
|---|---:|---:|---:|---:|---:|---:|---:|
| **FVG pura ← la juzgada** | 2.007 | 48 % | **−0,055** | −0,037 | −0,037 | −0,074 | −0,098 |
| hueco ≥ 0,25 ATR (info) | 1.258 | 49 % | −0,043 | −0,025 | −0,044 | −0,042 | −0,084 |
| ventana 10 (info) | 1.859 | 48 % | −0,052 | −0,035 | −0,028 | −0,077 | −0,095 |
| CONTROL (al revés) | 2.007 | 52 % | +0,017 | +0,034 | +0,004 | +0,031 | −0,026 |
| reversión M2 | 1.566 | 51 % | +0,007 | | −0,042 | +0,056 | |
| la app | 2.474 | 49 % | −0,040 | | | | |

**❌ NO PASA (2 de 6).** Pierde antes de costes y en las dos mitades; gana en 5
de 14 pares. Solape con M2: 1 %.

⚠️ **El control sale positivo y NO se asciende**: se diseñó como control, +0,017
es casi cero, y pagando swap pierde (−0,026). Es la misma familia que el control
de la confluencia y el de «comprar la caída»: **en Swing, ir a favor del
movimiento pierde y ir en contra mide un pelo mejor.** Undécima confirmación.

⚠️ **Y no se vuelve a medir sobre este periodo** (barrer ventanas o tamaños
devuelve el mismo número por construcción). **En Intradía no está medido.**

## En el Analizador, como INFORMACIÓN

Bloque «FVG (brecha de valor justo)»: hasta 4 huecos vivos más cercanos al
precio, con bordes, distancia en pips (por encima / por debajo / dentro), si ya
se tocaron y cuántas velas atrás. **Ni el tipo ni la distancia van de color.**
La nota dice el resultado medido (en Intradía: «en la app de swing no ganó; con
velas de una hora todavía no se ha medido»).

⚠️ **La vela en curso NO confirma un hueco** (`velaEnCurso: true` en las dos
apps): su mínimo todavía puede bajar. Sí cuenta para decir si uno ya se tocó.

⚠️ **Intradía publica ahora `altos20`/`bajos20`** (~4 KB más). Hasta que el
publicador corra con el código nuevo, su barrido no los trae y el botón **no
sale** — comprobado en navegador, no revienta. En los cruces son aproximados.

📌 **El humo con el mercado inventado dio CERO señales** en la primera pasada: el
doble de velas tiene rangos de ±0,4-0,8 % alrededor del cierre y nunca deja un
hueco. No era un fallo del código. Se probó con una copia del doble de rangos
estrechos (en el scratchpad, no en el repo), y la plomería salió simétrica
(81 % / 19 %). **Un mercado inventado sirve para la plomería, nunca para
conclusiones** — esa vez «ganaba» porque es una tendencia en forma de ola.

---

# Bollinger en las dos apps y medias móviles en el Analizador (2026-11-15)

Néstor: «agrega bandas de Bollinger que sí midan según la temporalidad de cada
app, y medias móviles simples y exponenciales en los periodos de cada app».

```
src/lib/medias.js     smaUltima · emaUltima · mediasDe        GEMELO (nuevo)
src/lib/bollinger.js  pasa a GEMELO: Intradía no lo tenía      GEMELO (97 en total)
marketCalc.js         PERIODOS_MEDIAS + `medias` por par + `bandas` en la ficha   PRIMO
```

| | Swing (velas diarias) | Intradía (velas de una hora) |
|---|---|---|
| Bollinger | 20 velas, 2 desviaciones | 20 velas, 2 desviaciones (**nuevo**) |
| SMA | 20 · 50 · 200 | 20 · 50 · 200 |
| EMA | 20 · 50 · 200 | 9 · 21 · 50 · 200 |

⚠️⚠️ **LA TARJETA DECÍA «%B» Y ENSEÑABA OTRA COSA.** Enseñaba `posicionDe`
(−1 a +1); el %B de Bollinger va de 0 a 1. Un precio en la media salía «0.00»
cuando su %B es 0,50. Arreglado en `bollingerDe` (%B = (precio − abajo) /
(arriba − abajo)) y con comprobación de que cuadra con la posición.

⚠️ **LA EMA NECESITA 3× SU PERIODO** (`VECES_EMA`) o sale `null` con «faltan
velas». Con menos, lo que queda del arranque pesa más del 2 % y el número no es
el de un gráfico con historia. **Por eso la EMA 200 sale vacía en las dos apps**
(bajan ~300 velas; Swing ~215 tras quitar fines de semana). La SMA 200 sí sale.
Subir a 600 velas no cuesta créditos pero cambiaría el ATR de Swing (Wilder
recorre la serie entera) y con él las señales: no se hizo.

⚠️ Las medias se calculan EN EL VIGÍA y viajan en `barrido.json` (necesitan la
serie entera). Hasta que corra con el código nuevo, el botón «Medias móviles»
no sale; Bollinger sí, porque sale de `serie20`, que ya viaja.

📌 **Lo que solo se vio mirando la captura:** la lista de herramientas de un
renglón se pintaba vacía (una raya sobre un hueco) cuando ninguna de ellas
estaba encendida — un defecto anterior que Bollinger destapó al salir de esa
lista. Y en árabe «%B» dentro de la frase salía «B%»: se aisló con LRI/PDI.

---

# Ichimoku: medido, NO pasa. Fibonacci al Analizador (2026-11-15)

## Ichimoku (run 43653535419, solo Swing, 14 créditos)

`src/lib/ichimoku.js` (9/26/52, la nube de hoy calculada hace 26 velas, con
comprobación) · `preregistro-ichimoku.mjs` · `medir-ichimoku.mjs` · `ichimoku.yml`.

| | ops | señ/mes | acierto | por 1R | 1ª mit | 2ª mit | +swap |
|---|---:|---:|---:|---:|---:|---:|---:|
| **cruce fuerte (fuera de la nube) ← juzgada** | 340 | 6,0 | 49 % | **−0,044** | +0,086 | −0,152 | −0,090 |
| cruce Tenkan/Kijun solo (info) | 828 | 14,6 | 51 % | −0,008 | +0,085 | −0,091 | −0,054 |
| ruptura de la nube (info) | 1.022 | 18,0 | 50 % | −0,024 | −0,003 | −0,044 | −0,069 |
| CONTROL (al revés) | 340 | 6,0 | 51 % | −0,003 | −0,121 | +0,095 | −0,049 |
| la app | 2.431 | 42,8 | 49 % | −0,032 | | | −0,076 |

**❌ NO PASA (1 de 6).** Las tres lecturas pierden y la dirección cambia de una
mitad a otra (la firma de la moneda al aire). **No entra en el Analizador**: Néstor
lo pidió solo «si sale bien». Duodécima familia que se mide y no sirve.

📌 La pregunta de Néstor era «de varios indicadores de tendencia alguno debería
medir mejor». La respuesta medida: en Swing **ninguno de tendencia gana** —
EMA20/50 de la app (−0,03), FVG (−0,055), Ichimoku (−0,044)—. No hay uno mejor
que elegir; todos pierden por poco y lo único positivo compra debilidad.

## Fibonacci en el Analizador (las dos apps)

Herramienta `fibonacci`: los niveles 23,6 · 38,2 · 50 · 61,8 · 78,6 % del último
movimiento de las 20 velas publicadas, con precio, distancia y el más cercano.
Usa la MISMA `fibonacci()` de `compresion.js` (GEMELO) que la tarjeta de
Compresión de Swing, y el mismo mínimo de 2 ATR (`MIN_ATR_FIBONACCI`, PRIMO: en
Intradía es ATR de una hora). `null` = sin datos; `{ sinMovimiento }` = la tarjeta
dice que el movimiento es demasiado chico.

## Dos preguntas contestadas (sin construir nada)

- **¿Bollinger normal y %B son cosas distintas?** No: el %B es una forma de leer
  las MISMAS bandas — dónde está el precio entre ellas (0 abajo, 1 arriba). Lo
  inventó el propio John Bollinger. Lo que estaba mal era la etiqueta de la
  tarjeta (ya arreglada en el PR #174).
- **¿Se arregla lo de las 600 velas de la EMA 200?** Sí, pero no gratis en
  trabajo: subir las velas del vigía cambiaría el ATR de Swing (Wilder recorre la
  serie entera) y con él las señales. La forma limpia es un programa aparte que
  baje ~800 velas solo para las medias (Swing 14 créditos/día; Intradía 7 por
  corrida) y las publique. **Pendiente de que Néstor decida.**

---

# «Comprar la caída» destacada, sus señales al celular de Néstor, y la EMA 200 (2026-11-14)

Néstor pidió tres cosas: un renglón aparte y destacado para «comprar la caída»
—«que me diga que esa medida es la que por ahora está dando mejores
resultados»—, que le mande sus señales «para ponerlas a prueba tanto ella por
sí misma dentro de la app como yo por mi lado en demo», y decidir lo de las
velas de la EMA 200 «si no se gastan muchos créditos».

⚠️ **NINGUNA SEÑAL CAMBIA.** Swing sigue en −0,04 por unidad de riesgo e
Intradía en −0,13. «Comprar la caída» sigue en la sombra: no se propone a nadie.

## Lo que dice el registro real, comprobado antes de construir nada

| (registro hacia adelante, 2026-11-14) | ops | acierto | pips | por 1R |
|---|---:|---:|---:|---:|
| **comprar la caída** (vara aprobada, desde 2026-10-12) | 25 | **56 % ±20** | **+252** | **+0,12** |
| las ventas en pausa | 32 | 56 % | −458 | −0,09 |
| las señales de la app | 45 | 47 % | −1.554 | −0,13 |
| la reversión | 57 | 42 % | −365 | −0,16 |
| Bollinger | 17 | 41 % | −315 | −0,18 |
| ruptura de estructura | 6 | 33 % | −261 | −0,33 |

**Néstor tenía razón: es la única en positivo.** Y con 25 operaciones el ±20
incluye el 50 % que hace falta para empatar: todavía no se distingue de la
suerte. Las dos cosas van juntas en la tarjeta.

## 1. La tarjeta destacada (`ReglaDestacada.jsx`, solo Swing)

Arriba del todo del Historial, con borde del color de la marca. Lleva: aviso de
que es un experimento ANTES de los números · qué hace la regla · los nueve
datos (acierto con su ±, acertadas, falladas, ops, pips, por unidad de riesgo,
el 50 % para empatar, abiertas ahora, días de mediana) · el aviso de las 150 ·
**lo que tiene abierto ahora con entrada, SL y TP** (es lo que Néstor copia en
demo) · la tabla contra las demás reglas · el BACKTEST rotulado con sus dos
números (+0,041 con spread, −0,003 pagando swap) · las 34 de la geometría vieja.

⚠️⚠️ **«VA PRIMERA» LO CALCULA `compararReglas`, no se escribe.** Si otra la
pasa, la etiqueta se va sola y la tabla dice quién va. Escrita a mano habría
sido `medicion.queSignifica` otra vez.

⚠️ **Se compara en UNIDADES DE RIESGO, nunca en pips** (`porRiesgoDe`: ganada
= su R/B, perdida = −1). La app pone stops de ~150 pips y esta regla de ~80.

⚠️ **Mínimo 10 operaciones para poder ir primera** (`MIN_OPS_COMPARAR`), y si
todas pierden no va primera ninguna: perder menos no es ir bien.

⚠️ El bloque viejo de «comprar la caída» se quitó de más abajo: dos bloques con
los mismos números se separarían el día que se tocara uno.

## 2. Sus señales, SOLO al celular del administrador

`enviarAvisosExperimento` en `push-envio.mjs`, llamado por el vigía al final,
después de escribir todo lo irrecuperable. Título «🧪 COMPRAR LA CAÍDA · par
lado», cuerpo «Experimento · no es una señal — Entrada · SL · TP · R/B».

⚠️⚠️ **A los suscriptores NO les llega nunca**: su regla («nunca, jamás
deberían verlas como señales para copiar») es de Néstor. El administrador sale
del correo de `.env.production` (el mismo sitio que usa la app); sin
encontrarlo **no se manda a nadie**, nunca «a todos por si acaso».

⚠️ **No pasa por `AVISOS_PAUSADOS` ni por `RB_MINIMO`**: la pausa es de las
señales DE LA APP, y estas reglas van siempre a 1:1, así que un filtro de 1,5
no dejaría pasar ninguna.

⚠️ **La lista `EXPERIMENTOS_QUE_AVISAN` va enumerada**: una regla de sombra
nueva no avisa hasta que alguien la escriba ahí.

📌 **Un error mío, cazado por el revisor de código y no por las pruebas:** la
llamada quedó pegada DENTRO de la salida temprana «hoy ya corrió», donde
`nuevasSombra` todavía no existe — el vigía habría reventado en esa rama. Ahora
`prueba-push.mjs` (bloque 9) exige que la llamada vaya después de separar la
sombra y de escribir el barrido. Y el vigía se corrió entero con el doble de
velas para comprobarlo.

## 3. ⚠️⚠️ EL BOTÓN DE ACTIVAR AVISOS LLEVABA MESES ESCONDIDO

`AvisosCard.jsx` (GEMELO), con los avisos de la app en pausa, enseñaba el motivo
y NADA más. Tenía sentido hasta el 2026-10-31, cuando llegaron «Mis avisos»,
que usan el MISMO permiso del celular y NO están en pausa. **Desde entonces un
miembro nuevo podía programar avisos que nunca le iban a sonar**, porque no
había dónde activar el permiso. No fallaba nada. Salió al ir a mandarle a Néstor
los de «comprar la caída».

Ahora: la pausa arriba en ámbar, «activarlos sí sirve para Mis avisos», y el
interruptor. En Swing, al administrador se le dice además que le llegan los
experimentos (`notaExtra`, lo pone `App.jsx`; el componente es gemelo y no
puede saberlo). Cambio emparejado con Intradía.

## 4. La EMA 200: SÍ, y sin gastar ni un crédito

Twelve Data cobra por consulta, no por vela. Así que el vigía y el publicador
piden **950 días** (Intradía **700 velas**) en la MISMA consulta, y:

- el barrido, las señales, el ATR y el historial siguen saliendo de los **300
  de siempre** (`recortarUltimas` — lo que devuelve la API cuando se le piden
  300), **idénticos a antes**;
- solo las medias del Analizador usan la serie larga (`cierresLargos`), y solo
  si termina el MISMO día/vela que el barrido.

⚠️ **Lo que Néstor preguntó —si «cambiar los cálculos de Swing» era bueno o
malo— era MALO**: dar las 950 velas al barrido entero habría cambiado el ATR
(Wilder recorre la serie entera), el stop y las señales, y el historial dejaría
de describir una sola cosa a mitad de camino. Por eso NO se hizo, y
`prueba-medias-largas.mjs` (en las dos apps) exige que todo lo que no son las
medias salga idéntico. Comprobado que muerde por los dos lados.

📌 **Para las mediciones futuras no aporta**: el banco de pruebas ya se baja
1.500 velas por su cuenta. Aporta en pantalla: la EMA 200 que tiene cualquier
gráfico. Las medias siguen sin decidir ninguna señal.

---

# «Comprar la caída», explicada para suscriptores (la DECIMOQUINTA, 2026-11-14)

Va con las catorce de la serie. Es la primera que presenta una regla que **va
bien** — y por eso la que más cuidado pide:

> **Comprar la caída: la que mejor va ahora, y por qué todavía no te la damos
> como señal.**
>
> Compra el par el día que marca su precio más bajo de los últimos 10 días, sin
> esperar a que rebote. Stop y objetivo a la misma distancia (1:1).
>
> En las operaciones reales que la app anota sola va **56 % de acierto, +252
> pips, +0,12 por cada unidad arriesgada**: la única regla en positivo de todas
> las que medimos. Te enseñamos la tabla entera con las demás, para que lo
> compruebes.
>
> **Y ahora lo que casi nadie te diría:** son 25 operaciones. Con 25, ese 56 %
> puede moverse ±20 puntos solo por casualidad — y para ganar con 1:1 hace
> falta pasar del 50 %. O sea que hoy no se puede distinguir de la suerte. En
> cinco años de backtest midió +0,04, y pagando el swap de cada noche se queda
> en cero. Por eso necesita llegar a 150 operaciones reales antes de que te la
> demos como señal.
>
> **Si llega y aguanta, quien esté suscrito ese día la recibirá primero.** Si
> no aguanta, también te lo diremos.

⚠️ **Lo que NO se puede hacer con este texto:** publicarlo sin la segunda
mitad. «La regla que va primera» sin el ±20 al lado es exactamente el truco que
la app existe para no hacer. Y los números llevan fecha: dentro de un mes serán
otros, y la tarjeta los lee solos.

---

# Interruptores de avisos por experimento, solo administrador (2026-11-15). En las dos apps

Néstor: *«quiero que yo pueda activar a gusto o preferencia cualquier
experimento de las apps… quiero activarlas o desactivarlas a mi gusto, pero
esto es solo para el desarrollador por ahora»*.

```
src/lib/avisosExperimento.js        la cuenta de qué está encendido     GEMELO
src/components/AvisosExperimentos.jsx  la tarjeta, debajo de la de avisos  GEMELO
scripts/prueba-avisos-experimento.mjs                                   GEMELO
src/lib/experimentosAviso.js        qué experimentos hay en cada app    PRIMO
scripts/lib/push-envio.mjs          `enviarAvisosExperimento` (en las dos)  PRIMO
```

Son **100 gemelos**.

| | interruptores | por defecto |
|---|---|---|
| Swing | comprar la caída · señales de la app · ventas en pausa · reversión · Bollinger · ruptura | **solo comprar la caída** (lo de antes) |
| Intradía | modo tendencia · modo rango · retroceso | **nada** (antes no le mandaba ninguno) |

⚠️ **Solo el administrador**: la tarjeta se pinta con `esAdmin` y el programa
busca al administrador por el correo de `.env.production`. A los suscriptores
no les llega nada, aunque tengan el campo en su ficha (hay prueba).

⚠️ **La pantalla y el programa usan la MISMA cuenta** (`clavesElegidas`, con el
mismo `DEFECTO`). Dos copias dejarían interruptores encendidos que no suenan.

⚠️ **«Nunca eligió» ≠ «lo apagó todo».** Sin el campo vale el defecto; con la
lista vacía no se manda nada.

⚠️ **Cada app guarda en su propio campo** (`avisosExp_swing`,
`avisosExp_intradia`): comparten la colección `users`. No hubo que tocar las
reglas de Firestore — el administrador ya puede escribir su ficha entera.

⚠️ **Las señales DE LA APP solo van por aquí mientras sus avisos estén en
pausa** (`DE_LA_APP` + `AVISOS_PAUSADOS`): si se reactivan, le llegan por el
camino normal y sonarían dos veces.

⚠️ **Una regla nueva no suena** hasta que alguien la escriba en
`experimentosAviso.js` (`claveDeSenal` devuelve null para lo desconocido).

⚠️ **Solo suenan si ese aparato tiene los avisos activados** en la tarjeta de
arriba; la tarjeta lo dice.

Sustituye a la nota fija `avisos.adminExperimento` y a
`EXPERIMENTOS_QUE_AVISAN`, que se quitaron.

## Y los dos documentos para Qwen

- `notas/regla-comprar-la-caida.md` — la regla entera, sus números con fecha
  (registro real separado del backtest), el listón y lo que Qwen puede decir.
- `notas/catalogo-herramientas-qwen.md` — todas las herramientas, tarjetas y
  reglas de las dos apps. ⚠️ En la fase 5 se resume dentro de `SISTEMA_COMUN`
  del puente (un solo archivo pegado en Cloudflare).

📌 **«Comprar la caída» está SOLO en Swing**: en Intradía midió −0,08 plano y no
se anota.

---

# Los interruptores de experimentos, ABIERTOS A TODOS (2026-11-15, tarde). En las dos apps

Néstor, el mismo día: **«ahora sí quiero que la vean todos, no solo el
desarrollador»**. Lo de «solo administrador» de la sección anterior ya NO es
verdad.

- La tarjeta «Avisos de los experimentos» la ve **todo miembro aprobado**
  (`App.jsx` ya no la esconde tras `esAdmin`; le pasa `esAdmin` como prop).
- `enviarAvisosExperimento` recorre **todas las fichas aprobadas** (más el
  administrador por correo) y a cada una le manda **lo que ella encendió**, a
  sus aparatos de esa app, con el presupuesto `MS_PRESUPUESTO` y contando
  `sinTiempo`.
- ⚠️ **Un suscriptor que no toca nada NO recibe ninguno**: `defectoPara(esAdmin)`
  da la lista vacía a los miembros. Solo el administrador conserva su defecto de
  antes (Swing: «comprar la caída»; Intradía: nada). Encenderlo tiene que ser
  una decisión de cada uno, después de leer «Esto NO son señales».
- ⚠️ Sin encontrar al administrador **ya no se para**: se manda lo que cada uno
  encendió y nadie recibe el defecto del administrador.
- ⚠️ Retirados y pendientes no reciben nada aunque tengan todo encendido.
- **`firestore.rules`** deja a cada miembro escribir `avisosExp_swing` y
  `avisosExp_intradia` (lista blanca + tope de 10). **Hay que publicar las
  reglas** (`reglas.yml` con «aplicar») o guardar dice «No hay permiso».
- Título y descripción en los 13 idiomas: fuera «(solo administrador)» y «a los
  suscriptores no les llega nunca»; ahora «solo suenan los que tú enciendas».

📌 Sigue en pie lo que no cambia: el aviso dice «Experimento · no es una
señal», no pasa por `RB_MINIMO`, y las señales de la app solo van por aquí
mientras sus avisos estén en pausa.

---

# Punto 2 del plan: avisos inteligentes (2026-11-16). En las dos apps

```
src/lib/avisosInteligentes.js        las reglas de cuándo suena cada uno   GEMELO
src/components/AvisosInteligentes.jsx  los interruptores, en la pestaña Avisos  GEMELO
scripts/lib/avisos-inteligentes.mjs  el bucle de envío                     solo Swing
scripts/mandar-avisos.mjs            los llama en cada vuelta (cada 15 min)  solo Swing
scripts/prueba-avisos-inteligentes.mjs                                     solo Swing
```

Tres avisos que la app manda sola sobre los pares de la LISTA de cada persona:
noticia de impacto alto para una de sus divisas en los próximos 30 min · dos de
sus pares con |correlación| ≥ 0,8 (solo hay dato en el barrido de Swing) ·
spread de un par suyo ≥ 2 veces su mediana de hoy y ayer (spreads/<fecha>.jsonl,
solo con la foto del puente fresca, ≤45 min).

⚠️ **Arrancan apagados** (`users/{uid}.avisosInt`, lista de los encendidos) y
**sin lista de pares no suena nada**: se dice en pantalla. Ninguno dice qué hacer;
el cuerpo termina en «No es una señal».

⚠️ **Se marca antes de mandar** (`users/{uid}.intelEnviados`, mapa clave→fecha,
podado a 8 días) y si la marca falla no se manda. `intelEnviados` NO está en la
lista blanca de las reglas a propósito: solo lo escribe la cuenta de servicio.
La correlación vuelve a sonar pasada una semana; noticias y spread llevan la
fecha o el evento en la clave.

⚠️ **`firestore.rules` añade `avisosInt`**: hay que publicarlas (Actions →
«Publicar las reglas de Firestore», casilla «aplicar») o guardar los interruptores
dice «No hay permiso».

---

# Punto 4 del plan: las insignias (2026-11-16). En las dos apps

```
src/lib/insignias.js            qué insignias tiene cada persona   GEMELO
src/components/Insignias.jsx    «Tus insignias», en el Diario       GEMELO
scripts/prueba-insignias.mjs    comprobaciones sin internet         GEMELO
```

Siete: perfil de riesgo completo · lista de pares · una plantilla del
Analizador · un aviso propio · 10 operaciones en el Diario · 10 con una nota
de por qué · 5 días respetando el freno. Van con «para qué sirve» y el aviso de
que ninguna premia ganar dinero ANTES de la lista.

⚠️⚠️ **NINGUNA PREMIA GANAR NI ACERTAR.** `prueba-insignias.mjs` comprueba que
convertir todas las pérdidas en ganancias no cambia ninguna insignia, y que el
código no mira acierto ni suma de ganancias. Contar solo las ganadoras tumba 3.

⚠️ **La del freno mira la REGLA, no el dinero:** un día cuenta si, en el orden
en que se cerraron, no se cerró ninguna operación DESPUÉS de tocar el freno del
día o las pérdidas seguidas. Tocarlo y parar lo respeta; un día sin tocarlo
también. Sin perfil completo no se cuenta (`null`, no 0). Las operaciones
viejas o importadas no tienen `cerradaEnMs`, así que su orden es aproximado.

⚠️ **NO SE GUARDA NADA**: se calculan cada vez con el Diario y la ficha. No hay
nada que inflar a mano ni que añadir a las reglas de Firestore. Si se borran
operaciones, la cuenta baja.

⚠️ **Ni verde ni rojo**: la insignia conseguida va con `--cta` (cian en Swing,
dorado en Intradía). El verde aquí significa dinero.

⚠️ El Diario de cada app es su colección: en Intradía cuentan las operaciones
del Diario de Intradía. La ficha (perfil, lista, avisos, plantillas) es la misma.

Las insignias del curso y del modo práctica llegan con ellos (puntos 5 y 8).

## ⚠️ El archivo de Swing pasó de 2 MiB y el build FALLABA

Con las insignias, `dist/assets/index-*.js` llegó a 2,11 MB y
`vite-plugin-pwa` se niega a guardar en caché un archivo de más de 2 MiB: **el
build fallaba y no se habría publicado nada**. `vite.config.js` (las dos apps)
lleva ahora `injectManifest.maximumFileSizeToCacheInBytes: 4 MiB`. Intradía va
en 1,9 MB. El día que se acerque a 4, lo que toca es partir el archivo
(`import()` dinámico), no subir el número.

📌 En árabe, «Stop-loss» dentro de una frase se partía en dos líneas por el
guion («-Stop / loss»). Va aislado (LRI/PDI) y con guion que no parte (U+2011).

---

# Punto 5 del plan: el modo práctica (2026-11-16). En las dos apps

```
src/lib/practica.js            las cuentas: ficha, resolver, resumen     GEMELO
src/lib/usePractica.js         la colección users/{uid}/practica        GEMELO
src/components/Practica.jsx    «Modo práctica», en el Diario            GEMELO
scripts/prueba-practica.mjs    ~60 comprobaciones                       GEMELO
scripts/lib/practica-robot.mjs el bucle de resolver                     solo Swing
scripts/resolver-practica.mjs  el programa                              solo Swing
scripts/prueba-practica-robot.mjs                                       solo Swing
.github/workflows/avisos.yml   + paso «Resolver las operaciones de práctica»
scripts/lib/barrido-publicado.mjs  + `fechas20`                         PRIMO
```

Son **109 gemelos**. Operaciones sin dinero: se crean en el Analizador con
«Practicar esta operación (sin dinero)» (los niveles salen de la misma tarjeta,
no hay un segundo cálculo) y la app las cierra sola. El resultado va en **R**
(la práctica no tiene lote). La insignia nueva, **«Practicas sin dinero»**,
cuenta 5 terminadas, ganadas o perdidas igual.

## Las decisiones que no hay que ablandar

⚠️⚠️ **EL RESULTADO LO ESCRIBE SOLO EL PROGRAMA.** Las reglas de `practica` no
tienen `update`, al crear no se puede traer `estado` ni `r`, y **solo se puede
borrar una abierta**. Borrar las perdidas resueltas inventaría el acierto.

⚠️ **`creado == request.time`**: la hora la pone el servidor. Y el programa
marca **no válida** una operación cuya vela de entrada tenga más de 4 velas
respecto a `creado` (`velaVieja`) o cuyo precio no esté dentro de esa vela
(`fueraDeVela`).

⚠️⚠️ **SOLO CUENTAN LAS VELAS QUE EMPIEZAN DESPUÉS DE `creado`.** En Intradía el
precio de entrada es el cierre de la última hora CERRADA, así que la hora en
curso ya había empezado; sin esto alguien podría ver que esa hora tocó el TP y
«practicar» con el precio de antes. En Swing equivale a juzgar desde el día
siguiente, como el Historial.

⚠️ **Mismas reglas que el Historial**: la vela de entrada no cuenta, y una vela
que toca SL y TP cuenta como **perdida**.

⚠️ **Lo que no se puede saber no se inventa**: sin `fechas20` o sin el par
espera; si la última vela revisada ya salió de las 20 del barrido, **caducada**.
La marca `revisadoHasta` solo avanza sobre velas CERRADAS (la última va a
medias en Swing).

⚠️ **`fechas20` es nuevo en los dos `barrido.json`.** Hasta que cada publicador
corra con el código nuevo, el programa no resuelve nada de esa app (espera, en
verde). Son las fechas de las MISMAS 20 velas de `altos20`/`bajos20`.

⚠️ **Hay que publicar las reglas de Firestore** (Actions → «Publicar las
reglas de Firestore», casilla «aplicar»). Sin eso, guardar dice «falta activar
el permiso» (`sinPermiso`).

📌 Una sola colección para las dos apps (`app` en cada ficha), filtrada en el
teléfono: con filtro y orden en la consulta haría falta un índice nuevo.

📌 La insignia lee `resumenPractica(...).resueltas` y no filtra `'ganada'` a
mano: `prueba-insignias.mjs` falla si `insignias.js` nombra ganancias, y así
la definición de «terminada» vive en un solo sitio.

📌 Mi lectura de la captura en árabe me engañó otra vez: creí ver «R 1−» y al
medir la posición de cada letra salió «−1 R», correcto. **Antes de «arreglar»
una dirección de texto, medirla.** (Lo que sí hacía falta: aislar «1 R» y
«−1 R» con LRI/PDI en vez de LRM, que no aísla.)

---

# «Cambiar mis pares», gráfica y dólares en la práctica (2026-11-17). En las dos apps

Néstor, después de ver el modo práctica: el botón «Mis pares» del Barrido «no
cambia nunca», la práctica tiene que tener una gráfica «como la de la foto»
(la del detalle de la señal), y que se me habían quedado cosas fuera de la
conversación con la otra IA.

- **`FiltroPares.jsx` (GEMELO) tiene un editor**: «Cambiar mis pares» (o
  «Elegir mis pares» sin lista) abre las pastillas de todos los pares con la
  lista actual marcada. Guarda con el MISMO `avisosUsuario.seguir` de Mis avisos
  (dos listas se separarían) y solo se cierra si se guardó. `App.jsx` le pasa
  `seguimiento`.
- **`GraficoPractica.jsx` (GEMELO)**: barras de máximo-mínimo + cierres de las
  20 velas del barrido, entrada/SL/TP con franjas, la vela de entrada y dónde
  terminó. ⚠️ **Usa las MISMAS velas con las que decide el programa**
  (`graficoDePractica`); con otras podría enseñar un toque que el programa no
  vio. Sin `fechas20` o con un número roto no dibuja nada y lo dice.
  `useMarketData` expone `velasPractica` y el Diario se lo pasa a la tarjeta.
- **`riesgoUsd` y `lote` opcionales en la ficha**, sacados de `a.lote` del
  Analizador (el perfil de riesgo). `resumenPractica` da `dinero = Σ R × riesgo`
  solo de las que lo guardaron (`null` si ninguna). Hipotético: sin spread ni
  swap. **Las reglas de Firestore cambian**: hay que publicarlas.
- Lo omitido está en `notas/plan-herramientas-nuevas.md`, sección «Lo que se me
  quedó fuera».

📌 **La conversación original está en el transcript de la sesión** (línea del
2026-11-16, «eres un profesional seo…»); no se guardó en el repo. Lo que se
saque de ella va al plan.

## «Intradía llega con una hora de atraso» — la explicación, comprobada

No es atraso del dato, son dos cosas: (1) el rótulo dice la hora en que
**EMPEZÓ** la vela en curso («vela de las 8:00 p. m.» a las 8:49), y (2) el
barrido sale de **Twelve Data una vez por hora** (minuto 26), no de MT5; el
puente solo alimenta la tarjeta del spread y la actividad, cada 15 min y con el
PC encendido. Propuesto, **sin hacer**: rotular «precio de las 8:49» y usar el
bid de MT5 cuando la foto del puente esté fresca.

---

# El precio con su fuente, la vista horizontal y la práctica de verdad (2026-11-17). En las dos apps

Néstor, después de fusionar #185/#128: **«me parece muy mal este error de
ofrecer información en tiempo real y no lo sea… la idea es que la dé el puente
encendido y cuando no lo esté que lo dé Twelve Data, pero con la información de
qué es y por qué es»**. Y en el mismo mensaje: la gráfica de la práctica con
todo lo programado, el dinero de la práctica con spread y swap REALES («no
quiero cuentas hipotéticas… contradice nuestra esencia de honestidad»), y el
botón de vista vertical/horizontal que llevaba pendiente desde el 2026-11-16.

```
src/lib/precioVivo.js          qué fuente manda y la entrada al ASK/BID   GEMELO
src/components/FuentePrecio.jsx la línea «de dónde y de qué hora»          GEMELO
src/lib/vistaPantalla.js       vertical u horizontal                       GEMELO
src/components/SelectorVista.jsx el botón, en la cabecera                  GEMELO
src/lib/practica.js            + costesPractica, nochesDeSwap, marcas      GEMELO
src/components/GraficoPractica.jsx velas reales + lo programado           GEMELO
puente-mt5/bridge_mt5.py       precio cada 5 min (era 15) + swap por par
```

## El precio

- **Puente encendido** (foto de MT5 de ≤ 20 min, `EDAD_MAX_MT5_MIN`): el precio
  es el de MT5 con la HORA de la foto. **Apagado o foto vieja:** Twelve Data, y
  la línea dice por qué y cada cuánto se actualiza en esa app.
- ⚠️ **No es tiempo real al segundo y la pantalla no lo promete.** El puente
  escribe un archivo en la rama `datos` y `raw.githubusercontent.com` lo sirve
  con `cache-control: max-age=300` (medido). Por eso el puente pasó de 15 a 5
  minutos y no a menos: publicar cada minuto no lo haría llegar antes. **Tiempo
  real de verdad pediría otro canal** (Firestore escrito por el puente, por
  ejemplo), con una credencial en el PC de Néstor y lecturas que cuentan contra
  el plan gratuito: decisión suya, no construida.
- **Analizador:** con MT5 la entrada es el **ASK para comprar y el BID para
  vender** (`fichaConPrecioVivo`), así que el spread ya va dentro y todas las
  cuentas salen de ahí.
- El rótulo de Intradía «Vela H1 más reciente: 8:00 p. m.» se leía como una hora
  de atraso: era la hora en que EMPEZÓ la vela en curso. Ahora dice «la que
  empezó a las…».
- ⚠️ **El `mt5.json` publicado hoy dice `"cuenta"` con el nombre del bróker**:
  el puente que corre en su PC es el VIEJO. El del repositorio ya dice «cuenta
  real del desarrollador». Hasta que lo reemplace, el nombre del bróker está en
  un archivo público. La app no lo enseña.

## La práctica, con lo que cuesta de verdad

- Cada operación guarda al crearse `fuente` (`mt5`/`twelve`), `spread` (y
  `spreadEl` si sale de una foto vieja), `swap` del lado que toca y `swap3`. El
  resultado neto (`costesPractica`) resta el spread solo si la entrada fue de
  Twelve, y suma el swap por noche (22:00 UTC, lunes a viernes, triple el día
  `swap3`). **Lo que no se sabe dice «sin dato», nunca un número.**
- ⚠️ **El swap solo llega con el puente NUEVO**, y solo si MT5 lo da en puntos
  (`SYMBOL_SWAP_MODE_POINTS`); en otro modo no se manda. Hasta entonces la línea
  del swap dice «sin dato».
- Entrada de MT5 en el resolver: tolerancia de spread + 3 pips contra la vela de
  Twelve (dos fuentes no dan el mismo número al pip). En Intradía la vela de una
  entrada de MT5 es la hora en curso; en Swing, la última del barrido (la vela
  diaria de la fuente no cambia de fecha a medianoche).

## La gráfica

- **Velas completas** con `abiertos20`, nuevo en los dos barridos (la apertura
  viene en la misma consulta: cero créditos). En los cruces de Intradía la
  apertura se deriva exacta, como el cierre. En la vela fundida de Swing
  (domingo + lunes) la apertura es la del domingo. **Sin las 20 aperturas no se
  publica nada y se dibujan barras, sin inventarla.**
- Velas en blanco y negro (hueca la que sube): el rojo y el verde son el SL y el
  TP en esa gráfica.
- `marcas`: una foto de lo que estaba encendido en el Analizador al crear la
  operación (S/R, pivote, medias, Bollinger, Fibonacci, FVG), con un botón por
  familia. La escala la deciden las velas y los tres niveles; una marca fuera
  sale como flecha en el borde con su precio.

## La vista

`html[data-vista]` y `--ancho-app` (430 px o 1280). En horizontal `.nf-main` se
reparte en columnas de 400 px; con una sola pieza (Analizador) no. Se intenta
`screen.orientation.lock` (solo funciona en Android con la app instalada) y si
no se puede no pasa nada. Ante la duda, vertical.

**Hay que publicar las reglas de Firestore** (campos nuevos de `practica`) y
**Néstor tiene que reemplazar `bridge_mt5.py` en su PC** para que lleguen el
precio cada 5 min y el swap.

---

# El precio AL SEGUNDO: lo que cuesta, y lo que pidió Néstor (2026-11-17)

Néstor, después de fusionar #186/#129: **«creo que esto es súper atractivo como
apps de información y garantizar esto sería maravilloso y va con nuestra
filosofía. y hay que recalcarlo en la exposición para la presentación de las
apps en la web para los suscriptores»**.

⚠️ **NO ESTÁ CONSTRUIDO.** Hoy el precio de MT5 llega con 0-10 min (puente cada
5 min + caché de 5 min de `raw.githubusercontent.com`) y la pantalla lo dice.
La landing **no puede** decir «al segundo» hasta que exista y se haya medido.

## Por qué el camino de hoy no puede bajar de ~5 min

`raw.githubusercontent.com` sirve con `cache-control: max-age=300` (medido).
Publicar más a menudo en la rama `datos` no lo hace llegar antes, y además
llenaría la rama de commits.

## El camino que sí lo haría: el puente escribe en Firebase

El puente escribe un documento (`vivo/precios`, los 18 pares) y la app lo
escucha con `onSnapshot`. Firestore cobra **una lectura por cada vez que ese
documento cambia y le llega a cada teléfono que lo escucha**.

Plan gratuito de Firestore (Standard): **50.000 lecturas, 20.000 escrituras y
20.000 borrados al día**, se reinicia a medianoche del Pacífico. Pasado eso,
plan Blaze: **$0,03 por 100.000 lecturas** (precio de la página de Google el
2026-11-17; confirmarlo en la página antes de decidir).

| cada cuánto escribe el puente | escrituras/día (24 h) | lecturas por persona y hora con la app abierta | horas-persona al día que caben gratis |
|---|---:|---:|---:|
| 1 s | 86.400 ❌ (gratis: 20.000) | 3.600 | ~14 |
| 2 s | 43.200 ❌ | 1.800 | ~28 |
| 5 s | 17.280 ✅ | 720 | ~69 |

O sea que **al segundo NO cabe en el plan gratuito**, ni por escrituras ni por
lecturas en cuanto haya un puñado de suscriptores. En Blaze sale barato: 100
suscriptores × 2 h/día × 22 días ≈ 15,8 millones de lecturas ≈ **$4,75 al mes**
en lecturas, más las escrituras pasadas del cupo (del orden de unos pocos
dólares). ⚠️ Pasar a Blaze exige poner una tarjeta en Firebase y conviene un
tope de presupuesto con alerta.

Alternativa: **Realtime Database**, que cobra por datos descargados y no por
lecturas. Gratis: 10 GB/mes y **máximo 100 conexiones a la vez** (el 101 no
entra). Con ~1 KB por actualización al segundo, ~3,6 MB por persona y hora →
unas 2.800 horas-persona al mes gratis; en Blaze $1/GB.

## Lo que NO se puede garantizar aunque se construya

**Al segundo solo mientras el computador de Néstor tenga MT5 abierto e
internet.** Si se apaga, la app vuelve sola a Twelve Data y lo dice — eso ya
está hecho. Prometer «al segundo» sin ese matiz sería exactamente lo que este
proyecto no hace. La frase honesta para la landing, cuando exista:
«precio al segundo de una cuenta real del desarrollador mientras su puente esté
encendido; cuando no, el de Twelve Data, y la app siempre te dice cuál ves y de
qué hora es».

⚠️ **La credencial del puente** no puede ser la cuenta de servicio (es la llave
maestra de Firebase y viviría en un PC de casa). Lo seguro: una cuenta de
usuario solo para el puente y una regla de Firestore que solo le deje escribir
`vivo/precios`. Pendiente de que Néstor decida.

## ✅ CONSTRUIDO el mismo día (2026-11-17): al segundo, con plan de pago

Néstor: **«al segundo con plan de pago, dame los pasos»**. Aprobó también la
frase: «precio al segundo de una cuenta real del desarrollador mientras su
puente esté encendido; si no, el de Twelve Data, y la app siempre te dice cuál
ves y de qué hora es».

```
puente-mt5/bridge_mt5.py     + escribe vivo/precios cada 1 s, solo si cambió
puente-mt5/.gitignore        + firebase_puente.txt
app/src/lib/usePrecioMt5.js  la escucha (una sola por app)        GEMELO (nuevo)
app/src/lib/precioVivo.js    + combinarConVivo, segundosDesde      GEMELO
app/src/components/FuentePrecio.jsx  + «al segundo»               GEMELO
firestore.rules              + match /vivo/precios                 GEMELO
```

- **La cuenta del puente:** `puente-mt5@nestor-forex.firebaseapp.com`, creada
  por Néstor en Firebase → Authentication. Su contraseña vive solo en su PC
  (`firebase_puente.txt` o `NF_PUENTE_CLAVE`). El correo está en las reglas y
  en el puente a la vista: sin la contraseña no sirve.
- **Sin ese archivo el puente funciona como antes** (cada 5 min). Si Firestore
  falla, se pausa un minuto y lo de los 5 minutos sigue igual.
- **La app junta las dos fotos:** la del segundo manda en BID/ASK/spread si
  tiene ≤ 60 s (`EDAD_MAX_VIVO_S`); el swap y la actividad salen del archivo.
  Si no, el archivo; si también es viejo, Twelve Data.
- **Una sola escucha por app** aunque la pidan tres pantallas, y **ninguna con
  la app en segundo plano**: cada cambio que llega es una lectura pagada. La
  cabecera se redibuja cada 15 s; la tabla de precios y el Analizador, cada 1.
- **Las reglas dejan leer a cualquiera con sesión** sin mirar si está aprobado:
  mirarlo sería un `get()` por cada cambio, o sea pagar dos lecturas por
  segundo. Es un precio de mercado, no un dato de nadie.
- ⚠️ **Hay que publicar las reglas** (`reglas.yml` con «aplicar») o el puente
  recibe 403 y la app sigue con la foto de 5 minutos.

## Y el nombre del bróker, fuera del repositorio (2026-11-17)

Quitado de todos los archivos de las dos apps (comentarios, notas, el `.bat`,
la sonda de sentimiento y esta memoria). Las tres pruebas que vigilan que no
aparezca lo llevan **codificado en base64**, porque escribirlo para vigilar que
no se escriba sería justo lo que vigilan. ⚠️ **Sigue en el historial de git**
de las dos ramas `main` y de la rama `datos`; reescribir ese historial pondría
en riesgo el historial de señales, que es irrecuperable, y no se hizo.

## ✅ Encendido en el PC de Néstor (2026-11-17, 12:19 hora de Colombia)

Fusionados #188 (Swing) y #130 (Intradía), reglas publicadas, y Néstor puso el
puente nuevo. La ventana dijo «Precio al segundo: ENCENDIDO», o sea que la
cuenta del puente entró en Firebase. Comprobado desde fuera: `estado/mt5.json`
salió a las 17:19:45 UTC con los 18 pares y `cuenta` genérica — **el nombre del
bróker ya no está en el archivo público**.

⚠️ **Lo que NO se comprobó desde aquí:** que lleguen las escrituras a
`vivo/precios`. Esta sesión no tiene sesión de Firebase para leerlo. La pista
es la propia ventana: cada minuto escribe «precio al segundo: N escrituras»;
si las reglas lo rechazaran saldría «[ERROR precio al segundo]».

✅ **Confirmado a los minutos con foto de la ventana:** 56, 60, 60, 60, 60, 61,
60 escrituras por minuto, sin un solo error. O sea que la cuenta del puente
escribe y las reglas la dejan. A ~60 por minuto son ~3.600 por hora: con el PC
encendido 10 h son ~36.000 al día, por encima de las 20.000 gratis — el exceso
se paga en el plan Blaze y son centavos al mes.

📌 **La llave de GitHub del puente se cambió ese mismo día.** En una foto de
la carpeta, la vista de búsqueda del Explorador enseñaba el contenido de
`token.txt`. Se borró la llave «puente mt5» y se hizo otra (solo el repo
Nestor-forex, Contents: lectura y escritura, vence el 2027-11-17). **El día
que venza, el puente deja de publicar en silencio.** Lección: al pedir una foto
de esa carpeta, pedir la vista normal, nunca la de búsqueda.

📌 La carpeta `nestor-forex-bridge` está dentro de OneDrive: Microsoft guarda
copia de `token.txt` y `firebase_puente.txt`.

📌 Tres tropiezos de Windows que costaron una foto cada uno: el Explorador
crea «Documento de texto» y si se borra el nombre entero se va también el
`.txt` (sale tipo «Archivo»); el diálogo de Guardar dice «Abrir» mientras
hay una carpeta seleccionada; y el Bloc de notas nuevo abre con pestañas, así
que hay que mirar en cuál se escribe.

## ⚠️ La app NO escuchaba el precio al segundo, y lo vio Néstor (2026-11-17, tarde)

Con el puente escribiendo 60 veces por minuto, las dos pantallas (Barrido y
Analizar) seguían diciendo «foto de las 12:29 (hace 5 min)». **El puente
estaba bien**: se comprobó leyendo `vivo/precios` con una cuenta de prueba
creada y borrada en el momento, y traía la hora de ese mismo segundo.

**El fallo era de la app.** `usePrecioMt5` empezaba a escuchar en cuanto se
abría, con la pantalla de entrada delante y SIN SESIÓN. Las reglas solo dejan
leer con sesión, Firestore contestaba `permission-denied` (comprobado con el
SDK de verdad: sin sesión, error; con sesión, un dato por segundo), la escucha
se paraba en silencio y **nadie la volvía a encender al entrar**.

📌 Ni el build, ni las pruebas, ni el banco de navegador lo veían: todos
probaban `combinarConVivo` con datos ya entregados, nunca el arranque de la
escucha contra unas reglas que exigen sesión.

**El arreglo** (`src/lib/escuchaVivo.js`, GEMELO, con
`scripts/prueba-escucha-vivo.mjs`, GEMELO): sin sesión no se escucha ni se
intenta; cada cambio de sesión (`onAuthStateChanged`) para y vuelve a empezar;
un error se marca por escucha para que uno tardío no apague la nueva; y al
salir se olvida el último precio. La lógica salió del hook para poder probarla
sin navegador. Quitar la condición de sesión tumba 2 comprobaciones.

⚠️ **Para verlo hay que cerrar la app del todo y volver a abrirla**: una
ventana que estaba abierta sigue corriendo el código viejo.

De paso: `#188` había subido `puente-mt5/__pycache__/*.pyc` (lo que Python
genera al correr). Quitado y añadido al `.gitignore` del puente.

# Qwen espera hasta DESPUÉS del 2026-11-20 (Néstor, 2026-11-17)

> fusiona y seguimos con Qwen pero Qwen si no lo podemos abrir despues del 20
> que fue la fecha que nos dieron por lo del cierre de la cuenta

La cuenta de Qwen no se puede abrir hasta pasado el **20 de noviembre de
2026**: es la fecha que le dieron por el cierre de una cuenta. **No pedirle la
llave ni que cree la cuenta antes de esa fecha.** Hay un recordatorio programado
para el 2026-11-21.

Lo que ya está hecho y espera: el puente (`puente-qwen/`), la sonda
(`sonda-qwen.mjs`), las reglas sobre lo que contesta (`qwenValidar.js`) y sus
pruebas. Lo que falta empieza con dos llaves (la de la sonda como secreto
`QWEN_KEY` en GitHub y otra en Cloudflare), y sigue con la sonda, la elección
del modelo y los botones de la app.

Ese mismo día se fusionaron los PR #190 (Swing) y #132 (Intradía): la línea del
precio dice «Conectando…» en vez de enseñar la foto de 5 minutos mientras no se
sabe si hay precio al segundo, y la práctica guarda todas las herramientas que
la gráfica sabe dibujar.

---

# Exportar, «Analista constante» y «¿Cómo operas?» (2026-11-17). En las dos apps

Fusionados #191 (Swing) y #133 (Intradía); reglas de Firestore publicadas
el mismo día (`diasTablero` y `estilo`).

- **Exportar** (`exportar.js`, GEMELO): la práctica se baja en `.csv` con
  TODAS sus operaciones; decimal del idioma (con coma decimal, separador `;`)
  y lo que no se sabe va VACÍO, nunca 0. El análisis se comparte
  (`navigator.share`) o se baja en `.txt`, y termina con el aviso de que no
  es una señal.
- **«Analista constante»** (`constancia.js`): 5 días HÁBILES seguidos abriendo
  el tablero completo; los fines de semana ni cuentan ni cortan la racha. Se
  guarda el DÍA (`users/{uid}.diasTablero`, últimos 14), nunca la medalla.
- **«¿Cómo operas?»** (`estilo.js`, `MiEstilo.jsx`): tendencias / rangos /
  noticias / todavía no sé. Solo decide con qué herramientas ARRANCA el
  Analizador; no cambia señales ni dice qué estilo es mejor. Lo último que
  usó la persona manda sobre el estilo. Se guarda en `users/{uid}.estilo`.

📌 Néstor (2026-11-17): **«Importar operaciones del bróker» NO se quita**, es
de ayuda a los usuarios. Los cierres parciales lo AMPLÍAN, no lo sustituyen.

---

# El cierre parcial, explicado para suscriptores (la DECIMOSEXTA, 2026-11-17)

Néstor la pidió guardada «para la web cuando promocionemos las apps». Va con
las quince de la serie. Hoy la app todavía NO entiende los cierres parciales al
importar del bróker: este texto se publica solo cuando eso esté hecho.

> **Qué es un cierre parcial.** Cerrar **solo una parte** de una operación y
> dejar el resto abierto. Compras 0.02 lotes de EUR/USD; el precio sube 30 pips
> a tu favor; cierras 0.01 y esa mitad ya ganó; la otra mitad sigue abierta por
> si el precio sigue subiendo.
>
> **Para qué lo usan los traders:**
> · **Asegurar algo de ganancia.** Si el precio se da la vuelta, la mitad que
>   cerraste ya está cobrada.
> · **Arriesgar menos con lo que queda.** Muchos mueven el Stop-loss del resto
>   al precio de entrada: esa parte ya no puede perder (salvo el spread).
> · **Dejar correr el resto** sin la presión de tener toda la operación en juego.
> · **Salir por partes:** un tercio en el primer objetivo, otro en el segundo, y
>   el último se deja correr.
>
> **La parte honesta:** cerrar por partes es una forma de **manejar** la
> operación, no de **acertar más**. Cambia cómo se reparten las ganancias y las
> pérdidas, no la dirección del mercado. Algo parecido —mover el Stop-loss a la
> entrada— lo medimos sobre cinco años de mercado real y **no mejoró el
> resultado**.
>
> **Por qué la app tiene que entenderlos.** Cuando haces un cierre parcial, MT5
> no lo escribe como una sola operación: la parte en pedazos. Si la app no los
> junta, tu Diario cuenta la misma operación dos veces o pierde una mitad, y tu
> acierto, tu freno del día y tus insignias salen mal. La app los reconoce como
> **una sola operación con su resultado total**, y lee en qué moneda está tu
> cuenta en vez de suponer que es en dólares.

⚠️ **Lo que NO se puede decir con este texto:** que cerrar por partes gana más.
No está medido; lo único medido es el breakeven, y no mejoró.

## «¿Cómo operas?» se queda SIEMPRE a la vista (2026-11-18). En las dos apps

Néstor: «ese botón debe estar siempre a la vista y disponible para que el
usuario modifique la forma de operar a su preferencia». Tenía razón: la tarjeta
desaparecía del Barrido al contestar, y cambiarlo exigía saber que estaba en el
Analizador detrás de un enlace subrayado.

- En el Barrido la tarjeta ya no se va: sin estilo sale entera; con estilo, en
  una línea («Tu estilo: Opero rangos») con un botón **«Cambiar»** relleno del
  color de la marca, que vuelve a abrir las cuatro opciones con su descripción.
- En el Analizador, el mismo botón (ya no un enlace).
- ⚠️ **Cambiar el estilo en el Barrido ahora sí cambia el Analizador:** lo
  último que usó la persona se guarda con el `estilo` de ese momento, y si al
  abrir el Analizador el estilo es otro, arranca con las herramientas del
  estilo nuevo. Un registro viejo sin `estilo` se respeta (no se sabe con cuál
  se guardó).
- Textos nuevos en los 13 idiomas: `estilo.nota` (la tarjeta se queda aquí) y
  `estilo.alCambiar`.

---

# El curso arranca dentro de las apps (2026-11-18). En las dos apps

```
src/lib/curso.js            progreso y orden, sin React         GEMELO
src/lib/curso/es.js         las lecciones, como datos           GEMELO
src/lib/useCurso.js         guarda users/{uid}.curso            GEMELO
src/components/Curso.jsx    la pantalla                         GEMELO
scripts/prueba-curso.mjs                                        GEMELO
```

Botón **«Curso»** en la cabecera de todas las pestañas. Hechos el **módulo 0**
(qué es y qué no es la app · por qué los números chicos no dicen nada) y el
**módulo 2** (arriesgar un % fijo · Stop-loss, Take-profit y R/B · el lote sale
del Stop-loss). Los demás salen como «próximamente». Insignia nueva: terminar
un módulo. El plan entero y las decisiones de Néstor: `notas/curso-y-web.md`.

⚠️ **Cada lección lleva siempre «Lo que esto NO te dice»**, nunca dice compra o
venta, y los números que vienen del código se LEEN (el 150 de `sombra.js`, el
margen de `diagnostico.js`). El ejemplo del lote está comprobado contra
`calcularLote`.

⚠️ **El contenido está solo en español**; los botones en los 13 idiomas. En
árabe el contenido va con `dir="ltr" lang="es"` o los puntos saltan al
principio (lo vio la captura).

⚠️ **Hay que publicar las reglas de Firestore** (`curso`, lista de 100) o marcar
una lección dice «falta activar el permiso».

## ⚠️ RECORDATORIOS PARA NÉSTOR (los pidió así)

- **«IA integrada» va en la web solo mientras la vemos nosotros.** Recordarlo
  siempre hasta que Qwen esté instalada y funcionando.
- **Los módulos gratis se discuten de último.**
- El laboratorio «prueba tu propia regla» (punto 12 del plan) está anotado y
  sin construir.

## Módulos 1 y 3, la página web del curso y el primer video (2026-11-18)

Néstor: «fusiona y sigue con el curso… el curso en la web da una sensación más
académica y profesional y en las apps es la ventaja de la suscripción».

- **Módulos 1 (el lenguaje del Forex) y 3 (tu freno del día)** en las dos apps.
  El ejemplo del freno se calcula con `frenoEnDolares` y
  `operacionesHastaElFreno` sobre `SUGERIDO`: si cambian los frenos que propone
  la app, la lección cambia sola.
- **`curso.html`** (solo Swing): vista previa sin suscripción, curso entero con
  la ficha aprobada. Detalle en `notas/curso-y-web.md` §7.
  ⚠️ **Es una puerta, no una caja fuerte**: los repositorios son públicos.
- **Videos sin voz** en `public/curso/videos/` (WebM + MP4), compartidos por las
  dos apps. ⚠️ El Chromium de las pruebas no reproduce MP4 (H.264): por eso va
  también el WebM, y el banco de navegador comprueba con ese.
- `prueba-curso-web.mjs` (solo Swing): las lecciones solo se pintan con la ficha
  aprobada, y las imágenes de la vista previa existen.

---

# El laboratorio «prueba tu propia regla» (2026-11-18). En las dos apps

Néstor: «hazlo mencionando el riesgo al usuario y que guarde la regla… y dime
si es posible que todo usuario que haga sus propias reglas yo las pueda ver».

```
src/lib/laboratorio.js        el motor: indicadores, probar, resumir       GEMELO
src/lib/useHistoria.js        baja las velas guardadas de cada app         GEMELO
src/lib/useReglas.js          users/{uid}/reglas + todas para el admin     GEMELO
src/components/Laboratorio.jsx  plegado al final del Analizador             GEMELO
scripts/prueba-laboratorio.mjs                                             GEMELO
scripts/lib/historia-publicada.mjs  arma estado/historia.json              PRIMO
scripts/prueba-historia-publicada.mjs                                      PRIMO
```

La persona elige lado (la app no lo elige), hasta 4 condiciones juntas (RSI,
precio contra EMA/SMA, rompe el mínimo/máximo de N velas, %B de Bollinger),
Stop-loss en 1/1,5/2 ATR y Take-profit a 1/1,5/2 veces el riesgo. La app la
prueba sobre las velas guardadas y da operaciones, acierto con su ±, el acierto
de equilibrio, resultado en R, las dos mitades y por par.

- **Mismas reglas que el Historial:** entrada al cierre de la vela de la señal,
  vela que toca SL y TP = perdida, spread descontado (la MISMA `spreadDe` de
  `scripts/lib/costes.mjs`, importada desde la pantalla), swap no. Una
  operación por par a la vez.
- **El aviso va antes de cualquier control** (sobreajuste: muchas variantes
  sobre los mismos datos acaban ganando por casualidad) y **cada prueba se
  cuenta** en el teléfono (`lab_probadas`) y se guarda con la regla.
- **Antes de guardar se dice que el desarrollador puede ver las reglas.** El
  admin las lee todas con una consulta de grupo de colección
  (`match /{ruta=**}/reglas/{reglaId}`, solo leer), las ve dentro del propio
  laboratorio con el nombre de quien la hizo, puede cargarlas y guardar una
  copia (`copiaDe`). Una regla guardada **no se edita** (no hay `update`).
- **Las velas no cuestan créditos:** salen de la serie larga que ya se baja
  para las medias. Swing: el vigía escribe `estado/historia.json` una vez al
  día (~680 velas diarias, 14 pares reales, ~230 KB). Intradía: el publicador,
  solo cuando cambia el día (700 velas de una hora; los cruces derivados, con
  máximo y mínimo aproximados). La app la baja solo al abrir la tarjeta.
- ⚠️ **Hay que publicar las reglas de Firestore** o guardar dice «falta activar
  el permiso». Y **hasta la primera corrida del vigía/publicador con este
  código no hay `historia.json`**: la tarjeta dice que no pudo bajar las velas.
- ⚠️ **Fase 2, sin hacer:** que el vigía siga una regla guardada hacia adelante
  con días nuevos. Cuesta poco (se calcula sobre las velas que ya baja) pero
  cada regla seguida es un registro más que vigilar: decisión de Néstor.
- 📌 En un mercado inventado con tendencia, comprar con RSI ≤ 30 dio 8 % y
  vender 92 %: el motor es simétrico. Un mercado inventado sirve para la
  plomería, nunca para conclusiones.

---

# El laboratorio: permiso de copia, informe al autor y seguimiento hacia adelante (2026-11-19). En las dos apps

Néstor lo pidió así: que la app diga que el desarrollador puede ver las reglas guardadas; que, **si el usuario está de acuerdo**, el desarrollador pueda copiarlas y probarlas con otras medidas; que si alguna sale positiva se le informe al usuario con las medidas; que ese beneficio esté **destacado** en las apps y en la web; y el seguimiento hacia adelante como **servicio adicional de 3 USD al mes**, con su descripción antes del botón «Solicitar activación».

- **Permiso de copia:** casilla al guardar, **sin marcar por defecto** (`permiteCopia`, false si no se marca). El administrador ve todas las reglas (ya se decía), pero solo puede guardar una copia y escribir el informe si hay permiso.
- **Informe al autor:** el administrador escribe `informe: { texto, metricas, el }` en la regla del miembro (regla de Firestore: solo ese campo, fecha del servidor). La persona lo ve en «Mis reglas» con el aviso de que es un resultado del pasado y no una señal.
- **Tarjeta destacada** «Tu idea puede valer más», arriba del laboratorio (después del aviso de sobreajuste), y la misma explicación en `curso.html` (sección «Lo que tu suscripción trae además del curso», visible sin suscripción, con los MISMOS textos `lab.*`).
- **Seguimiento hacia adelante:** se pide con `users/{uid}.seguimientoSolicitado` (hora del servidor); lo activa **solo el administrador** con `seguimientoActivo`, desde la propia tarjeta del laboratorio. El pago es a mano, como la suscripción. Con el servicio activo, el dueño enciende/apaga «Seguir hacia adelante» en hasta `MAX_SEGUIDAS` (5) reglas por app; al encender, `seguirDesde` lo pone el servidor y volver a encender empieza de cero.
- **El programa** (`scripts/seguir-reglas.mjs`, solo Swing, paso nuevo en `avisos.yml`, cada 15 min): solo si alguien tiene el servicio; baja las dos `historia.json`, avanza cada regla con `avanzarAdelante` (motor del laboratorio) y escribe `adelante` **solo si cambió**. Cuentan solo las operaciones que **empiezan después** de activar; las cerradas se guardan (máx. 300) porque la historia de Intradía solo trae ~29 días. Los 4 spreads que solo tiene Intradía van copiados y `prueba-seguir-reglas.mjs` los compara con el otro repositorio.
- El precio sale de `PRECIO_SEGUIMIENTO_USD` en `laboratorio.js`; la pantalla y la web lo leen.

⚠️ **Hay que publicar las reglas de Firestore** después de fusionar, o guardar con permiso, pedir el servicio, seguir una regla o enviar un informe dicen «falta activar el permiso».

## La «caja fuerte»: decidió la opción C (2026-11-19)

Se le explicó y eligió **C: dejarlo como está mientras se construye**, con una condición que no se ablanda: **las apps NO salen al público sin la caja fuerte activada**. Cuando se vaya a activar hay que recordarle las opciones A (proteger el curso) y B (proteger todo). Todo está en `notas/pendientes-antes-de-publicar.md`, que se le recuerda al terminar cada tarea grande.

---

# Un video por lección del curso (2026-11-19). Las 10 lecciones ya tienen el suyo

Néstor: «quiero un video por cada cosa que se debe explicar… comienza por las 10 lecciones que ya existen».

```
app/scripts/videos/grabar.mjs       las escenas (rótulos) y la conversión a WebM + MP4
app/scripts/videos/banco.mjs        sirve el banco y los datos, el rótulo y el marco
app/scripts/videos/dobles.js        el usuario de EJEMPLO y sus operaciones de muestra
app/scripts/videos/main.jsx · index.html · vite.config.js   la app entera, para grabarla
app/public/curso/videos/<lección>.webm/.mp4                 compartidos por las dos apps
```

Cómo se graba (desde `app/`): `node scripts/videos/grabar.mjs --bajar <carpeta>` → `npx vite build --config scripts/videos/vite.config.js` → `node scripts/videos/grabar.mjs <carpeta> [ids]`. Sale a `_videos/` (en `.gitignore`); borrarlo después, o el linter lo lee.

- **La app grabada es la de verdad**, con los datos que publica la rama `datos` ese día. Lo único inventado es el usuario de ejemplo (1.000 USD, 1 %, 3 %, 3) y sus operaciones (`?diario=freno`, `?diario=grupos`). Nunca datos reales de nadie: el repositorio es público.
- **Los números de los rótulos se LEEN de la pantalla o de los datos al grabar**; si uno no se encuentra, el guion falla en vez de inventarlo. Los del código (150, el margen) se importan.
- **Mismas reglas que las lecciones:** ningún rótulo dice compra o vende ni hacia dónde irá el precio, y todos terminan con «Esto es formación, no una señal. La decisión es tuya».
- El rótulo va a 78 px del borde para no tapar la barra; **mirar los cuadros antes de dar un video por bueno** (`ffmpeg … tile=5x2`): en dos videos el rótulo o la cabecera tapaban justo el número que se explicaba, y solo se vio así.
- Comprobado en el navegador: las 10 lecciones cargan su video y se reproduce. Pesan 7 MB entre todos.
- Lo siguiente: los ~25 videos de herramientas, con el mismo banco (una escena nueva por herramienta).

## Cada app con SUS videos, y los videos de herramientas (2026-11-20)

Néstor: «supongo que los videos son a la app que corresponde, es decir, que los videos de intradía sean lo que corresponde a ella y así para swing». **No lo eran**: los 10 videos de las lecciones se grabaron en Swing y la app de Intradía los enseñaba igual. Arreglado:

- `URL_VIDEOS` (`curso.js`, gemelo) sale de `APP`: cada app pide los videos a SU página (`/Nestor-forex/` o `/Nestor-forex-intradia/`). Los archivos se llaman igual en las dos, y cada repositorio guarda los suyos en `app/public/curso/videos/`. `prueba-curso.mjs` exige que existan en ESTE repositorio.
- La herramienta de grabación está en las DOS apps. Son gemelos `banco.mjs`, `dobles.js`, `main.jsx`, `index.html`, `vite.config.js` y `escenas-herramientas.mjs`. **`grabar.mjs` es PRIMO**: las escenas de las lecciones cambian con la pantalla de cada app (en Intradía el ± sale en el bloque del retroceso, no en el de la app).
- `bajar()` baja las DOS ramas `datos` a `<carpeta>/swing/` y `<carpeta>/intradia/`, porque cada app lee alguno de la otra (el puente de MT5 y las noticias viven en la de swing).
- Las descripciones de los videos ya no dicen la duración: el texto es gemelo y los videos de cada app duran distinto.

**Videos de herramientas.** Están en `src/lib/curso/herramientas.js` (gemelo). Cada herramienta lleva `apps`: el COT, el oro y la correlación solo existen en Swing, y la pantalla de Intradía no los enseña. Se ven en el curso, en la lista «Las herramientas, en video», debajo de los módulos. Cada una lleva qué es, el video, «Lo que esto NO te dice» y dónde probarla. La escena de cada video vive en `scripts/videos/escenas-herramientas.mjs` con el mismo id, y la prueba exige que las dos listas coincidan. Primera tanda: Barrido, Analizador, RSI, ATR, medias, Bollinger, calendario, tasas, spread y actividad, y el COT (solo Swing).

📌 **Un rótulo verdadero en una app puede ser falso en la otra.** Tres frases se corrigieron antes de grabar: «el RSI se enseña como dato» (en Intradía sí filtra), «Bollinger se mide como experimento» (solo en Swing) y «las tasas cambian solo cuando se reúne el banco» (la fecha que se ve es la de publicación). Lo que cambia entre apps se escribe con `APP`.

📌 **`getByText('RSI')` encuentra el BOTÓN del paso 4, no la fila de la tarjeta**, y el primer video se quedó mirando los botones. `filaLoc` busca la fila saltándose los botones.

## El seguimiento hacia adelante, a la vista (2026-11-20). En las dos apps

Néstor no encontraba el botón «Solicitar activación» (3 USD/mes): estaba al
FINAL de la tarjeta del laboratorio, detrás del constructor de reglas y de «Mis
reglas». Ahora va arriba, justo después de «Tu idea puede valer más», y la
tarjeta CERRADA ya lo anuncia en su `avance` (`lab.avance`, 13 idiomas, el
precio se lee de `PRECIO_SEGUIMIENTO_USD`). El bloque del administrador para
activar pedidos subió con él. `prueba-laboratorio.mjs` (bloque 10) falla si el
botón vuelve a quedar detrás del paso 1.

---

# El laboratorio y el seguimiento, en DOS tarjetas (2026-11-20). En las dos apps

Néstor: «quiero que esas dos reglas estén en el mismo lugar pero separadas, no
una dentro de la otra»; «no entiendo muy bien las activaciones, quiero que sea
muy fácil»; y que quede claro que **no todas las reglas guardadas se analizan:
el desarrollador elige algunas al azar y se le avisa al dueño si dio
resultados**.

```
src/components/Laboratorio.jsx         solo «Prueba tu propia regla»       GEMELO
src/components/SeguimientoAdelante.jsx la tarjeta del servicio (3 USD)      GEMELO (nuevo)
src/lib/laboratorioVista.js            estilos y formatos compartidos       GEMELO (nuevo)
src/lib/laboratorio.js                 + pasoActual                         GEMELO
```

Son **145 gemelos**. `Laboratorio` monta las dos tarjetas una detrás de otra
(el hook `useReglas` se llama una sola vez y se pasa a la segunda).

- **`lab.azar`** sale dos veces en el laboratorio (arriba, junto al
  beneficio, y junto al botón de guardar) y en `curso.html`.
- **La tarjeta del seguimiento dice su estado CERRADA** (`lab.estadoSinPedir`
  / `estadoPedido` / `estadoActivo`) y dentro lleva los **3 pasos numerados**
  (`pasoActual`: 1 pedir, 2 lo activa el desarrollador, 3 elegir reglas, 4
  hecho), la lista de reglas con el botón de seguir y el bloque del admin.
- El botón de seguir **ya no está en «Mis reglas guardadas»** del laboratorio;
  allí solo sale una nota si la regla se sigue.
- Se quitaron `lab.adelanteActivo` y `lab.adelanteSolicitado` de los 13
  idiomas (decían «abajo en Mis reglas»). `lab.avance` pasó a texto sin precio.
- `prueba-laboratorio.mjs` bloque 10: una tarjeta por archivo, la segunda
  DESPUÉS de cerrar la primera, el botón de pedir solo en la suya, el estado en
  el `avance` y lo del azar antes del constructor y junto a guardar.

📌 `prueba-idiomas` toma las comillas «» del español como huecos de una
función: en una frase-función del español van “ ”.

📌 Pendiente, anterior a este cambio: la cabecera se sale 4-7 px a 390 px (el
botón «Salir» se corta) desde que se añadió el botón «Curso».

---

# Módulo 4 del curso: «Quién manda hoy» (2026-11-20). En las dos apps

Tres lecciones en `src/lib/curso/es.js` (gemelo), cada una con su video
grabado en CADA app:

- **m4-1 La fuerza de cada divisa:** cada divisa contra las otras siete, en
  tres plazos con pesos.
- **m4-2 La diferencia que la app mira en cada par:** la «Dif» del tablero
  completo y el umbral; en Intradía el umbral sube en las horas de más
  movimiento.
- **m4-3 Por qué «10 contra 0» no es mucha diferencia:** la escala de 0 a 10
  es un orden (siempre hay un 10 y un 0). Ejemplo real con fecha: Intradía,
  2026-10-12, USD 10,0 y CHF 0,0 con la Dif máxima en 0,31 contra 0,59.

⚠️ **Las ventanas y los pesos de la fuerza se leen del código.**
`marketCalc.js` (primo) exporta ahora `VENTANAS_FUERZA` (Swing `[1, 5, 20]`,
Intradía `[1, 4, 24]`) y `PESOS_FUERZA` (`[0.2, 0.4, 0.4]`), y
`computarBarrido` los usa. La lección los importa junto con `UMBRAL_FUERZA`, y
`prueba-curso.mjs` lo comprueba.

📌 Las escenas de los videos (`grabar.mjs`, primo) leen de la pantalla:
- el ranking de fuerza;
- la Dif más grande y una por debajo del umbral, en las tarjetas del tablero.

`m4-3` falla si la escala no va de 0,0 a 10,0.

📌 Una opción equivocada de una pregunta («Que el par va a subir») tumbó la
prueba de palabras prohibidas: la regla vale también para las respuestas
incorrectas.

---

# Módulo 5 del curso: «Tendencia y rango» (2026-11-20). En las dos apps

Tres lecciones en `src/lib/curso/es.js` (gemelo), cada una con su video grabado
en CADA app:

- **m5-1 Tendencia: el precio y sus medias.** EMA rápida y lenta de ESTA app
  (Swing 20/50, Intradía 9/21, de `PERIODOS_MEDIAS.ema`), qué es «Alcista»,
  «Bajista» y «Rango», y lo que exige la app para un experimento (sale de
  `TENDENCIA_MIN`: «media» en Swing, «alineada» en Intradía).
- **m5-2 RSI y ATR.** `PERIODO_RSI` y `PERIODO_ATR` (nuevos, 14, ya son el valor
  por defecto de `rsi` y `atrWilder`); si el RSI decide algo sale de `RSI_MAX`
  (Swing no, Intradía 70); la distancia del Stop-loss sale de `COJIN_ATR_STOP`
  (Swing, nuevo, 0,5, lo usa `nivelesApp`) o `ATR_STOP` (Intradía, 1,5).
- **m5-3 Rango: soportes, resistencias y compresión.** Los cortes de
  `UMBRALES_COMPRESION` y `VELAS_ATRAS_COMPRESION`; en Intradía el modo rango
  con `COMPRESION_MIN`, `RANGO_MIN_ATR` y `RANGO_BORDE` (ahora exportados).

⚠️ Lo que solo existe en una app se lee con `import * as MC`: un nombre que la
otra no exporta sale `undefined` en vez de romper la importación del gemelo.
`prueba-curso.mjs` comprueba que cada número de las lecciones sale del código, y
que las EMA de la lección son las que usa `const tend = …` de verdad.

📌 **El banco de grabación encendía el método equivocado.** `chip(p, 'ATR')`
buscaba por trozo de texto y pulsaba «1,5 ATR a cada lado» (paso 3) en vez de la
herramienta ATR (paso 4), y el rótulo del Stop-loss dejaba de cuadrar con la
pantalla. Ahora `chip` busca el texto exacto y se queda con el ÚLTIMO. El video
de herramientas `h-atr` se grabó con el fallo (su rótulo no dice nada falso,
pero enseña cambiar de método): se puede regrabar.

---

# Módulo 6 del curso, el video del ATR y la tabla BID/ASK (2026-11-20). En las dos apps

- **El video de herramientas `h-atr` se regrabó en las dos apps**: el viejo se
  grabó con el fallo de `chip` (encendía el método «1,5 ATR a cada lado» en vez
  de la herramienta ATR). Ahora el método se queda en «La de la app».
- **Módulo 6 «Lo que cuesta operar»** en `src/lib/curso/es.js` (gemelo), con
  sus videos en CADA app:
  - **m6-1 El spread:** BID, ASK y spread; los números del ejemplo salen de
    `spreadDe` de `scripts/lib/costes.mjs` (la MISMA tabla del banco de
    pruebas), importada desde la lección.
  - **m6-2 El swap:** de dónde sale, que la diferencia de tasas NO es el swap
    del bróker, la noche triple, y la banda «apenas pesa» leída de
    `UMBRAL_NEUTRO` (`tasas.js`).
  - **m6-3 Por qué el mismo coste pesa distinto:** peso = spread ÷ Stop-loss y
    acierto para empatar con 1:1 = (1 + peso) ÷ 2 (`aciertoParaEmpatar`,
    exportada de `es.js` y comprobada en `prueba-curso.mjs`). En el video, con
    los datos del 2026-11-20, el spread de EUR/USD se llevaba el 3,0 % del
    Stop-loss en Swing y el 8,7 % en Intradía.
  - ⚠️ No se escribe «los Stop-loss de swing pasan de 100 pips»: ese día el de
    EUR/USD era de 46. Se dice que son «varias veces más largos» que los de
    intradía, que es lo que sí se sostiene.
- ⚠️⚠️ **La tabla «Lo que cuesta abrir la operación» decía «Compra» sobre el BID
  y «Venta» sobre el ASK** (el punto de vista del bróker) en es, pt, fr, it,
  ru, tr, ko, ar e hi, mientras el Analizador dice «el ASK, el que pagas al
  comprar». Ahora esas nueve dicen **BID** y **ASK** (jerga, como RSI); en, de,
  ja y zh ya usaban sus términos correctos. Lo destapó el rótulo del video de
  m6-1, que contradecía la cabecera.
- `grabar.mjs` (primo) gana `filaSpread` y `filaTasa`, que leen de la pantalla
  la fila de un par en esas dos tarjetas.

---

# Módulo 7 del curso: «Noticias y bancos centrales» (2026-11-20). En las dos apps

Tres lecciones en `src/lib/curso/es.js` (gemelo), cada una con su video en
CADA app:

- **m7-1 El calendario:** para qué se mira (la HORA, no la dirección), qué
  enseña cada noticia, y las `HORAS_VISTA` horas, importadas de `calendario.js`.
- **m7-2 Lo previsto, lo anterior y la sorpresa:** el botón «¿Qué significa?»
  y la fórmula sorpresa = dato real − previsto.
- **m7-3 Las noticias de los bancos centrales:** las cuatro fuentes, el
  filtro de ING y por qué solo ésas. `prueba-curso.mjs` compara los nombres
  con `FUENTES_PUBLICABLES` cuando el archivo existe (solo en Swing).
  ⚠️ No dice que «se pidió permiso» a otras páginas: los correos están
  redactados pero no consta que se hayan enviado.

📌 **El banco de grabación tiene `reloj`** (`abrir(..., { reloj })` en
`banco.mjs`, gemelo; `escena.reloj` en `grabar.mjs`). Los videos m7-1 y m7-2
se graban con el reloj del navegador puesto 2 horas antes de la primera
noticia con previsto y anterior del `calendario.json` de esa app. Sin eso, un
viernes de noche el calendario sale vacío. **El primer rótulo del video dice
la fecha y la hora a la que está puesto el reloj**: los datos son reales, pero
la hora no es la de la grabación, y eso no puede quedar escondido.

---

# Módulo 8 del curso: «Pares que son la misma apuesta» (2026-11-20). En las dos apps

- **m8-1 Dos operaciones que son una sola:** divisas compartidas y el aviso de
  «Riesgo concentrado» del Diario. El video usa `?diario=juntas` (dobles.js,
  gemelo): dos compras abiertas de ejemplo con el euro en común.
- **m8-2 La correlación:** −1 a +1, cambios diarios, el lado importa (doble
  o se anula). ⚠️ `correlacion.js` existe SOLO en Swing, así que `es.js`
  (gemelo) no puede importarlo: el 0,7 y las 60 sesiones van escritos
  (`CORREL_ALTA_TXT`, `VENTANA_CORREL_TXT`) y `prueba-curso.mjs` los compara
  con `correlacion.js` donde el archivo existe. En Intradía la lección y el
  video dicen que esa app no la calcula y enseñan el aviso «Dos de tus pares se
  mueven igual» de Avisos, que usa la medida de swing.
- **m8-3 Cinco operaciones, una apuesta al dólar:** el dólar en el ranking y,
  en Swing, la tarjeta del oro. Con los datos del 2026-11-20 ningún par pasaba
  de 0,5 con el oro: el video lo dice tal cual y señala el mensaje de la
  tarjeta.
- ⚠️ Se quitó un ejemplo que esta memoria daba por bueno: «AUD/USD y NZD/USD no
  comparten ninguna divisa» es FALSO, comparten el dólar (está escrito así en
  la sección de la correlación del 2026-09-08). El aviso del Diario sí lo ve.

## Los correos de permiso, enviados (2026-11-20)

Néstor mandó los cinco correos de `notas/correos-permiso-noticias.md` y ninguna
plataforma ha respondido. La lección m7-3 ya dice «se les pidió permiso por
escrito, y mientras no lo den no están». `prueba-curso.mjs` falla si alguna
lección dice que se concedió un permiso.

---

# Módulo 9 del curso: «Del análisis a la operación» (2026-11-20). En las dos apps

Tres lecciones en `src/lib/curso/es.js` (gemelo), con su video en CADA app:

- **m9-1 Armar la tarjeta: la dirección la pones tú.** Los cuatro pasos del
  Analizador; sin dirección la tarjeta solo dice «Elige COMPRA o VENTA para ver
  los niveles» (se cita `an.motivo.sinLado`); los tres métodos de Stop-loss.
- **m9-2 Revisar la tarjeta antes de decidir.** Cuatro preguntas que la misma
  tarjeta contesta: R/B y lote (`RR_AVISO`), el freno del día, el calendario
  de las dos divisas y «Mi diario» (abiertas que comparten divisa).
- **m9-3 Tu forma de analizar: estilo y plantillas.** «¿Cómo operas?» y las
  plantillas (`MAX_PLANTILLAS`); analizar siempre igual no hace ganar, hace
  que los números del Diario hablen de una sola forma de operar.

⚠️ Los números se LEEN del código: `ATR_SIMETRICO` (`MC.ATR_REVERSION ??
MC.ATR_STOP`, cada app exporta la suya), `COJIN_ESTRUCTURA` (nuevo en
`analizador.js`, lo usa `nivelesEstructura`), `RR_AVISO`, `MAX_PLANTILLAS` y
`HERRAMIENTAS_DE_ESTILO`. `prueba-curso.mjs` lo comprueba, y también que el
botón del método diga el mismo ATR que la lección.

📌 **El banco de grabación guarda plantillas y estilo EN MEMORIA**
(`usePlantillas` y `useEstilo` en `dobles.js`, añadidos a `DOBLADOS`): antes
habría intentado escribir en el Firestore de verdad con un usuario de ejemplo.
`?plantillas=ejemplo` arranca con dos de muestra y `?diario=chequeo` junta dos
pérdidas de hoy con dos abiertas con el euro (EUR/CHF, EUR/CAD).

---

# El lote por debajo de 0,01 ahora se avisa (2026-11-21). En las dos apps

Salió grabando el video de m9-1: con el Stop-loss lejos, el Analizador decía
«Lote · riesgo 0.00 · $10.00», o sea que se arriesgaban 10 dólares con un lote
que ningún bróker deja abrir.

- `calcularLote` (`calc.js`, gemelo) devuelve `bajoMinimo` (lote < `LOTE_MINIMO`
  = 0,01) y `riesgoMinimoUsd` (lo que se arriesga con 0,01 lotes). El Analizador
  lo lleva en `a.lote`.
- El Analizador y la calculadora enseñan `< 0.01` en ámbar y el aviso
  `calc.bajoMinimo` (13 idiomas): no se puede abrir así, y con 0,01 lotes se
  arriesgarían $X, más de lo que se quería.
- Al anotar en el Diario no se rellena ese lote, la práctica no guarda un lote
  por debajo del mínimo y el `.txt` exportado lo dice.
- En la calculadora `< 0.01` va aislado (LRI/PDI): en árabe el `<` se daría la
  vuelta y se leería «mayor que». Medido letra por letra en el navegador.
- `prueba-analizador.mjs` bloque 10 (gemelo). Quitar `bajoMinimo` de la tarjeta
  o el aviso de la calculadora tumba 2.

---

# Módulo 10 del curso: «Practicar sin dinero» (2026-11-21). En las dos apps

Tres lecciones en `src/lib/curso/es.js` (gemelo), con su video en CADA app:

- **m10-1 Crear una operación de práctica:** desde la tarjeta del Analizador;
  cómo decide la app (solo velas que empiezan después de crearla, la vela que
  toca los dos niveles = perdida), el tope `MAX_ABIERTAS` y que una resuelta no
  se borra. Cada cuánto se revisa depende de la app (Swing: barrido dos veces
  al día; Intradía: cada hora).
- **m10-2 El resultado en R, con lo que cuesta de verdad:** R, bruto contra
  neto, spread (dentro de la entrada con MT5), swap por noche y el dinero. El
  ejemplo se CALCULA con `costesPractica` sobre `EJEMPLO_PRACTICA` (exportado):
  +1,50 − 0,04 − 0,04 = +1,42 R, dos noches en las dos apps.
- **m10-3 Para qué sirve practicar, y lo que no demuestra:** el ± con pocas
  operaciones (`margen`), la insignia, la tabla descargable y por qué practicar
  no es operar con dinero.

⚠️ **El 5 de la insignia va escrito** (`INSIGNIA_PRACTICA_TXT`): `insignias.js`
importa `curso.js`, que importa `es.js`, así que importarlo haría un círculo.
`prueba-curso.mjs` lo compara con `META.practica`.

📌 El banco de grabación tiene `?practica=ejemplo` (`dobles.js`): cinco
resueltas, una caducada y una abierta, con precios INVENTADOS que los rótulos
dicen. Por eso m10-2 y m10-3 no abren gráficas; m10-1 crea una de verdad desde
el Analizador con los datos del día y sí la abre.

---

# Módulo 11 del curso: «Un número que significa algo» (2026-11-21). En las dos apps

- **m11-1 Acertar no es lo mismo que ganar:** acierto para no perder =
  1 ÷ (1 + R/B), leído de `aciertoDeEquilibrio` (`laboratorio.js`, el mismo
  número que enseña el laboratorio). El video lee el R/B de la tarjeta del
  Analizador y lo cambia con el método simétrico.
- **m11-2 Cuándo dos números son distintos de verdad:** dos porcentajes solo
  son distintos si sus rangos (± incluido) no se tocan. El ejemplo 60 contra 42
  cambia de veredicto entre 25 y 150 operaciones, y la prueba lo comprueba. El
  video usa `?diario=grupos` y el aviso real de «lleva N de las 150».
- **m11-3 El número que se elige después de mirar:** backtest contra registro
  hacia adelante, sobreajuste y el contador del laboratorio. El caso con fecha
  (reversión: 54 % en el backtest de cinco años, 42 % con 57 operaciones
  reales a mediados de noviembre de 2026) va escrito y dice su fecha.

📌 En el video m11-3, si las dos pruebas del laboratorio salen en positivo ese
día, sale un rótulo más que dice que justo ahí cuesta no creerle. Con los datos
de Swing del 2026-11-21 salieron positivas; con los de Intradía, negativas.

---

# Voz en los videos: MUESTRA con Piper (2026-11-21). Solo Swing, sin publicar

Néstor preguntó si los videos podían llevar voz que diga lo que dice el rótulo.
Se hizo una muestra con **Piper** (voz gratis que corre sin internet), con dos
videos (m0-1 y m2-3-lote) y tres voces: es_MX-ald-medium, es_MX-claude-high y
es_AR-daniela-high. **Los videos con voz NO están en la app**: se le mandaron
para que elija.

```
app/scripts/videos/voz.mjs            paraVoz · rotuloConVoz · mezclar
app/scripts/videos/voz/textos.json    lo que dice cada rótulo, ya para leerse
app/scripts/videos/voz/sintetizar.py  Piper → <voz>/<id>.ogg (corre en Actions)
.github/workflows/voz.yml             se dispara al cambiar textos.json
```

1. `grabar.mjs --textos <datos> <ids>` graba y apunta los rótulos.
2. Al empujar `textos.json`, el workflow genera los audios y los commitea en la
   misma rama (desde estas sesiones Hugging Face está bloqueado: los modelos solo
   se bajan en Actions).
3. `grabar.mjs --voz <voz> --salida <carpeta> <datos> <ids>`: cada rótulo se
   queda lo que dura su audio, y la voz se pega en el momento en que salió.

⚠️ **La voz dice lo mismo que el rótulo.** `paraVoz` solo cambia cómo se lee
(«EUR/USD» → «euro dólar», «Stop-loss» → «stop los», decimales con coma, 1:1,5 →
«1 a 1,5»). Un rótulo sin audio se queda mudo y se avisa.
⚠️ **Los rótulos se leen de la pantalla**, así que con datos de otro día el texto
cambia y hay que volver a pasar por el paso 1.
⚠️ **Antes de publicar una voz hay que leer su licencia** (MODEL_CARD de cada voz
en el repositorio de voces de Piper). No se ha leído.

## ❌ Piper DESCARTADO: suena robótico (2026-11-21)

Néstor oyó las tres voces y las rechazó: «las voces son muy robóticas… sería
de mala presentación para las apps». Tiene razón. Se quitaron los 42 audios y
el workflow ya **no se dispara solo** al cambiar `textos.json` (solo a mano).

**La tubería se queda** (`voz.mjs`, `textos.json`, la mezcla en `grabar.mjs`):
para cambiar de motor basta con reescribir `sintetizar.py`. Lo recomendado es
una voz neuronal de pago (Azure con las voces de Colombia, o Google Cloud TTS),
con su llave como **secreto de GitHub**, nunca en el chat. No hay nada decidido.

---

# Módulo 12 del curso: «Medir tus propios números» (2026-11-21). En las dos apps

Con este módulo el temario queda completo (0 a 12): `PROXIMOS` está vacío.

- **m12-1 Traer tus operaciones del bróker:** exportar de MT4/MT5 o CSV, la app
  no se conecta ni pide contraseñas, nada se guarda sin confirmar, entra el
  NETO, no se repiten las que ya estaban. El ejemplo se CALCULA pasando
  `CSV_EJEMPLO` por `leerOperaciones` (+40 − 3,20 − 1,50 = +35,30) y
  `quitarRepetidas`. Dice que todavía no junta los cierres parciales.
- **m12-2 Tus números por grupos:** cruces/dólar, compras/ventas, por par desde
  `MINIMO_PARA_ENSEÑAR`, el ± de `margen()`, los lotes como contexto. Ejemplo
  con `EJEMPLO_GRUPOS` (20 operaciones) pasado por `diagnostico()`; el
  veredicto de los rangos sale de la cuenta (`GRUPOS_SE_TOCAN`).
- **m12-3 Qué mirar y qué no concluir:** neto antes que acierto, el ±, no
  quedarse con el mejor de muchos grupos, cada app su Diario. Ejemplo con
  `EJEMPLO_ACIERTO` por `resumir()`: 70 % ±31 y −20 dólares.

📌 Los videos usan las MISMAS operaciones de ejemplo que las lecciones
(`?diario=grupos12` y `?diario=acierto` en `dobles.js` importan de `es.js`).
m12-1 sube un informe CSV inventado con `setInputFiles` (la tarjeta de importar
hay que abrirla antes) y se cancela sin guardar.

📌 `filaGrupo` (grabar.mjs) ahora encuentra también la fila de un par, cuya
etiqueta va en un `span`: sube hasta 3 padres buscando «N ops».

---

# La página web del curso también en Intradía (2026-11-21)

Néstor: «hazme lo de intradía igual que swing con su página». Antes solo Swing
tenía `curso.html`; quien entraba por la web veía siempre los videos de Swing.

- `curso.html`, `src/web/main-curso.jsx`, `src/web/CursoWeb.jsx` y
  `scripts/prueba-curso-web.mjs` pasan a ser **GEMELOS**. El `vite.config.js`
  de Intradía compila las dos puertas, igual que el de Swing.
- Bajo el título sale `NOMBRE_APP` (de `identidad.js`): las dos páginas son
  iguales y sin eso no se sabría cuál es cuál.
- Los 15 textos `cursoWeb.*` se copiaron a los 13 diccionarios de Intradía.
- **Las capturas de vista previa (`public/curso/vista-*.png`) son de CADA
  app**: las de Intradía se hicieron con el banco de grabación (mismas tres
  lecciones, 784×768, con el acento dorado).
- Direcciones: `nestor-forex.github.io/Nestor-forex/curso.html` (Swing) y
  `nestor-forex.github.io/Nestor-forex-intradia/curso.html` (Intradía).
- ⚠️ Sigue siendo una PUERTA, no una caja fuerte.

## Muestra con voces de Google Cloud (2026-11-21)

Néstor creó el proyecto `nestor-forex-voz` (aparte del de Firebase), habilitó
Cloud Text-to-Speech y guardó la llave como secreto `GOOGLE_TTS_KEY`, limitada
a esa API. `voz/sintetizar-google.mjs` usa la MISMA tubería que Piper: el
workflow «Generar la voz de los videos» tiene ahora la opción `motor` (google
por defecto) y deja `voz/google-<voz>/<id>.ogg`.

- La llave va en la cabecera `X-Goog-Api-Key`, nunca en la dirección.
- Tope de 20.000 caracteres por corrida. La muestra gastó ~2.400 (nivel gratis:
  1 millón al mes en Chirp 3 HD y Neural2).
- Tres voces es-US: A `Chirp3-HD-Aoede` (mujer), B `Chirp3-HD-Charon` (hombre),
  C `Neural2-A` (mujer, más barata). Se le mandaron m0-1 y m2-3-lote con las
  tres. **No está elegida ninguna.** Falta la muestra de Azure.

## Segunda muestra de Google: más voces y pronunciación natural (2026-11-21)

Néstor eligió la **B (Charon, hombre)** de la primera muestra, pero le sonó
«un poco robótica». Cambios para la segunda:

- `paraVoz(texto, pron)`: con `pron = 'natural'` las palabras de trading en
  inglés se dejan en inglés (stop loss, take profit, spread, swap, swing, buy,
  sell, Forex) en vez de escribirse como suenan («stop los», «téik prófit»…).
  Las siglas se siguen deletreando. `grabar.mjs --pronunciacion natural` la usa
  **igual al apuntar los textos y al grabar**: el id del audio sale del texto
  ya preparado, y con dos pronunciaciones distintas el rótulo se quedaría mudo.
- Seis voces de hombre: Charon otra vez, Orus, Puck, Algenib, Iapetus (Chirp 3
  HD) y Studio-B (la de estudio de Google, 160 USD por millón y 100.000
  caracteres gratis al mes). Gastó ~4.000 caracteres.
- Se quitaron de `textos.json` los 5 textos con la pronunciación vieja que ya
  no se usan; sus audios siguen en las carpetas de la primera muestra.
- Google tiene 48 voces es-US (log del workflow). **No hay voces de Colombia
  en Google**; las de Colombia están en Azure.

Lo que queda: que elija voz. Si ninguna le convence, Azure (voces de Colombia)
o ElevenLabs (clonar su propia voz). Nada está publicado en la app.

# La voz Studio-B en todos los videos del curso (2026-11-21). En las dos apps

Néstor eligió la **6 de la segunda muestra: Google `es-US-Studio-B`, con la
pronunciación «natural»** (stop loss, take profit, spread, swap y swing en
inglés; las siglas deletreadas). Pidió aplicarla a todos los videos del curso
de las dos apps.

- **Una sola tubería, en Swing.** `textos.json` de Swing junta los rótulos de
  las dos apps (439 textos únicos, 38.422 caracteres). El workflow «Generar la
  voz de los videos» los convirtió en audio en una corrida (input `tope`, máximo
  150.000). La llave `GOOGLE_TTS_KEY` vive solo en el repositorio de Swing.
- **Coste:** 38.422 caracteres de voz Studio, dentro del nivel gratis de
  100.000 al mes (a confirmar en la factura de Google). Pasado eso, 160 USD por
  millón: regrabar el curso entero costaría unos 6 USD.
- **Intradía guarda una copia de sus 349 audios** en
  `app/scripts/videos/voz/google-es-US-Studio-B/`, con un `LEEME.md` que
  explica cómo regrabar. `voz.mjs` pasa a ser GEMELO: el mismo rótulo tiene que
  dar el mismo id de audio en las dos apps.
- `grabar.mjs --voz <voz>` **sin `--salida`** sustituye el video del curso.
  Sin ids, graba solo las escenas de ESA app (el oro, el COT y la correlación
  son solo de Swing; antes Intradía intentaba grabarlas y fallaba).
- `paraVoz` cambió antes de apuntar los textos: **«USD» suelto se lee «dólar»**
  (decía «y dólares segundo»), **«±» se lee «más o menos»** y **«−» delante de
  un número, «menos»**. Cambiar `paraVoz` cambia los ids: los textos y la
  grabación tienen que hacerse con la MISMA versión y la MISMA carpeta de datos.
- El reproductor del curso ya **no va silenciado** y las 60 descripciones dicen
  «Video con voz».
- Se borraron los audios de las voces de las dos muestras; siguen en el
  historial de git.

---

# El modo «Paso a paso» (2026-11-22). En las dos apps

Néstor lo pidió para que un principiante no tenga que adivinar qué mirar
primero: las herramientas en el orden en que se usan, de la fuerza de las
divisas a una operación armada. Vio una muestra, dijo «construye en las dos
apps y fusiona», y pidió **recordar cómo estaba todo por si quiere volver**.

## ⚠️ CÓMO VOLVER A COMO ESTABA, si no le gusta

La última versión SIN el Paso a paso es **Swing `a864b94`** e **Intradía
`c1866b5`** (las dos `main` justo antes de este cambio). Pero no hace falta
volver a ellas: el modo es **una pieza aparte** y las pestañas de siempre no se
tocaron. Para quitarlo basta con:

1. borrar `<EntradaPasoAPaso … />` y el bloque `tab === 'pasos'` de `App.jsx`
   (en las dos apps), y el estado `inicioAnalizador` con las tres props que se
   le pasan a `AnalizadorTab`;
2. borrar `src/lib/pasoAPaso.js`, `src/components/PasoAPaso.jsx` y
   `scripts/prueba-paso-a-paso.mjs`, y sus tres líneas en `gemelos.mjs`;
3. si se quiere, quitar `parInicial`/`ladoInicial` de `AnalizadorTab.jsx` y el
   bloque `pasos` de los 13 diccionarios (no estorban si se dejan).

## Qué es

Tarjeta «Paso a paso → Empezar» arriba del Barrido. Abre nueve pasos:

| | pregunta | de dónde sale |
|---|---|---|
| 0 | ¿Puedo operar hoy? | `GuardianRiesgo` (tu freno) |
| 1 | ¿Qué divisas están fuertes y cuáles débiles? | el ranking de fuerza |
| 2 | ¿Con cuál la combino? | `paresCon`: la persona elige fuerte, débil y par |
| 3 | ¿Viene alguna noticia? | `noticiasDelPar` (calendario, 48 h) |
| 4 | ¿Cuánto cuesta? | spread del puente y lado del swap (`difDePar`) |
| 5 | ¿Qué dice el gráfico? | la ficha del Analizador |
| 6 | ¿Ya tengo una apuesta igual? | Diario abierto y correlación (solo Swing) |
| 7 | Armar la operación | la persona elige COMPRA o VENTA |
| 8 | Decidir | Analizador para practicar o anotar · «Hoy no opero» |

Cada paso enlaza su lección del curso.

## Las decisiones que no hay que ablandar

⚠️ **ORDENA, NO ELIGE.** El par y la dirección arrancan vacíos y los pone la
persona. El paso 2 dice qué dirección va a favor de la fuerza y cuál en contra,
con la medición de las señales de la app al lado (−0,04 en Swing, −0,10 en
Intradía, leída de `medicion.js`).

⚠️ **EL PASO 7 USA LA MEDIDA NEUTRA (1,5 ATR a cada lado), no la geometría de
la app.** Con la de la app, el día de la prueba salió un R/B de 1:13,86 en
AUD/USD (stop de 32 pips pegado al mínimo y objetivo de 448). Es un número
verdadero de esa geometría y engañaría a un principiante. En el Analizador se
puede cambiar el método.

⚠️ **«Hoy no opero» es una salida tan válida como las otras**, y está a la vista.

⚠️ **No hay ningún número nuevo**: todo sale de funciones que ya existían
(`GuardianRiesgo`, `nivelesDe`, `correlacionDe`, `difDePar`, `proximos`).

## Lo que también se hizo ese día

- **Lección m4-4** «Combinar una divisa fuerte con una débil, y elegir tú la
  dirección», con video y voz en las dos apps (PR #215 / #155).
- **Lecciones gratis en la web del curso**: módulos 0 y 2 enteros y la primera
  lección de cada uno de los demás (16 de 38), sin guardar avance.
- **El correo para Paddle**, reescrito tras la observación de Néstor: las apps
  son ante todo una plataforma de información estructurada, formación y
  educación; los experimentos van contados, pero como lo que son
  (`notas/correo-paddle.md`). ⚠️ La política de Paddle prohíbe «trading
  signals and strategies»: por eso se pregunta antes y por escrito.

---

# La moneda de la cuenta: dólares o euros (2026-11-22). En las dos apps

Néstor: quien tenga la cuenta del bróker en euros tiene que poder trabajar en
euros, y que «absolutamente todo» lo que es dinero en las apps vaya en esa
moneda.

```
src/lib/monedaCuenta.js     MONEDAS_CUENTA, monedaDe, dinero, factorDesdeDolar   GEMELO (nuevo)
scripts/prueba-moneda.mjs   ~30 comprobaciones                                  GEMELO (nuevo)
src/lib/perfilRiesgo.js     + `moneda` (opcional; sin ella, dólares)            GEMELO
src/lib/calc.js             calcularLote({ …, moneda })                         GEMELO
firestore.rules             `perfilRiesgo.moneda` y `practica.moneda`           GEMELO
```

Se elige en «Mi perfil de riesgo» (y la calculadora deja cambiarla para un
cálculo suelto). Pasan a esa moneda: el lote y el riesgo (calculadora y
Analizador), los dos frenos del día, los rótulos del Diario, el dinero de la
práctica y la tabla que se descarga (columna nueva «Moneda»).

⚠️ **Lo que NO cambia, a propósito:** experimentos, historial y mediciones van
en pips y en R, que valen igual en las dos monedas.

⚠️ **La conversión sale de las MISMAS tasas del barrido** (`ratesUSD`, unidades
de cada divisa por dólar): el pip en euros es el pip en dólares × `tasas.EUR`.
Sin la tasa del euro no hay lote: nunca una tasa inventada.

⚠️ **Los nombres `riesgoUsd`, `riesgoMinimoUsd`, `usdNeto` y `frenoEnDolares` se
quedaron por compatibilidad** (la práctica guarda `riesgoUsd` en Firestore),
pero ahora van EN LA MONEDA DE LA CUENTA. La práctica guarda además `moneda`,
y el total de dinero solo suma las operaciones de la moneda que se usa ahora;
las de antes, sin el campo, eran dólares.

⚠️ **Lo ya anotado en el Diario no se convierte** al cambiar de moneda (no se
sabe en qué moneda se escribió). La pantalla lo dice.

⚠️ **Hay que publicar las reglas de Firestore** (Actions → «Publicar las
reglas de Firestore», casilla «aplicar»), o guardar el perfil en euros dice
«falta activar el permiso». Un perfil en dólares guarda igual que antes.

📌 `prueba-moneda.mjs` falla si una pantalla vuelve a escribir «$» a mano. Al
estrenarla cazó uno que se me escapaba: el neto de «Mi diario» dentro del
Analizador. Y la lección m2-3 dice ahora que el valor del pip depende también
de la moneda de la cuenta.

📌 El banco de grabación acepta `?moneda=EUR` para el perfil de ejemplo.

---

# La lección del lote, rehecha (2026-11-28). En las dos apps

Lo acordado con Néstor el 2026-11-22, tras la crítica de otra IA al video m2-3:

- **La frase nueva abre la lección**: «Un lote mal calculado te puede vaciar la
  cuenta aunque aciertes más de lo que fallas. Un lote bien calculado hace que
  cada error te cueste exactamente lo que decidiste.» La vieja («la mayoría de
  las cuentas se pierden por el tamaño del lote, no por la dirección») era una
  verdad a medias, dicho por él.
- **El ejemplo que lo demuestra se CALCULA** (`ACIERTOS_LOTE = 6` en `es.js`):
  6 aciertos de 10 USD contra 4 fallos de 30 USD = −60 USD. `prueba-curso.mjs`
  exige que salgan más aciertos que fallos y aun así un neto negativo.
- **La idea del «profesional informado»**, dicha sin prometer: la calculadora y
  el Analizador hacen la cuenta; la lección es para entender de dónde sale el
  número y usarlo tal cual en el bróker.
- **El video añade la misma cuenta en el Analizador**, con los datos reales del
  día. El lote de la tarjeta viene redondeado a 0,01, y el rótulo lo dice así
  («lo más cerca de 10 USD que se puede con lotes de 0,01») en vez de afirmar que
  arriesga exactamente lo pedido.

## El aviso pequeño en la esquina de TODOS los videos

`AVISO_ESQUINA` en `banco.mjs` (gemelo): «Formación · no es una señal», pegado
encima del rótulo, a la derecha, durante todo el video. Se mueve con el rótulo
porque el rótulo cambia de alto. **Solo lo llevan los videos grabados desde hoy**
(m2-3-lote y m0-1 en las dos apps); los demás lo tendrán cuando se regraben.

## ⚠️ Un fallo de la grabadora que dejaba el principio quieto

`duraciones()` mide con ffprobe los ~470 audios, y se llamaba con el video YA
grabando: el primer video de cada tanda empezaba con 20-27 segundos de la app
quieta en el Barrido (en el m0-1 de las dos apps desde el 2026-11-21). Ahora se
mide antes de abrir el navegador. m0-1 se regrabó en las dos apps.

# Dos videos sin voz y tres con el arranque mudo, arreglados (2026-11-28). En las dos apps

Néstor pidió que «todos los videos del curso» tuvieran la voz Studio-B. Ya la
tenían, pero medido uno por uno (con `silencedetect` de ffmpeg) salieron fallos:

- **m7-1 y m7-2 (el calendario) estaban MUDOS en las dos apps.** El cero de los
  audios se medía con `performance.timeOrigin` de la página, y esas escenas fijan
  el reloj del navegador en otra fecha (`reloj`): la voz quedaba días después del
  final del video. Ahora `abrir()` (banco.mjs, gemelo) mide `t0` con `Date.now()`
  de Node justo antes de abrir la página.
- **m2-2, m4-4 (y m10-2 en Intradía) empezaban con 20-28 s mudos**: eran los
  primeros de su tanda con el fallo de `duraciones()` ya arreglado.
- **`paraVoz` leía las horas como relaciones riesgo/beneficio**: «11:30 p. m.» →
  «11 a 30», «21:00 UTC» → «21 a 00» y «Prueba 1: 114» → «Prueba 1 a 114» (m11-3).
  Las horas (con a. m., p. m. o UTC detrás) se leen antes, y la relación solo sin
  espacio detrás de los dos puntos. Nueva `scripts/prueba-voz.mjs`.

Regrabados con los datos del 2026-11-28: m7-1, m7-2, m2-2, m4-4 y m11-3 en las
dos apps, y m10-2 en Intradía (20 frases nuevas, ~1.700 caracteres de Google).

📌 **Para comprobar la voz de un video, medirla, no suponerla**: una pista de
audio que existe puede estar en silencio entero (−91 dB de media).

---

# HeyGen, listo y sin gastar (2026-12-01). Solo Swing

Néstor: «quiero que ya la tengamos lista para que cuando queramos o podamos tú
ya puedas hacer el trabajo directamente», pero **sin generar ningún video hasta
que la web y las apps estén listas para promocionarse**.

```
app/scripts/heygen/heygen.mjs      revisar el guion y armar el pedido (sin red)
app/scripts/heygen/heygen-cli.mjs  docs · comprobar · ensayo · generar
app/scripts/prueba-heygen.mjs      comprobaciones sin red
.github/workflows/heygen.yml       «Videos con HeyGen», solo a mano
campanas/                          guiones y los pasos de la llave
```

⚠️ **«generar» solo gasta escribiendo `SI-GASTAR`** y con un guion que pase
`revisar`: sin nombre del bróker, sin «IA integrada», sin promesas, con aviso
de riesgo y de 2 minutos como mucho. El video va a la rama `campanas`.

⚠️ **API v3.** La primera versión usaba v2 sin haber podido leer la
documentación; la acción `docs` (en el PR, desde GitHub) destapó que **la v1 y
la v2 cerraron el 31 de octubre de 2026**. Ahora: `POST /v3/videos`
(`type: 'avatar'`, un solo `script`, `aspect_ratio`, con `Idempotency-Key`
para no cobrar dos veces), `GET /v3/videos/{id}`, `GET /v3/avatars/looks` (el
`id` del look es el `avatar_id`), `GET /v3/models/audio/voices` y
`GET /v3/users/me`. La v3 rechaza campos desconocidos: no se añade nada «por
si acaso». La llave se crea en platform.heygen.com/api-keys y cobra de un
saldo prepagado, aparte de la suscripción web.

⚠️ **`/v3/users/me` trae el correo del dueño y los logs son públicos**:
«comprobar» solo imprime el saldo, y la prueba falla si imprime el correo.

**Falta de Néstor:** crear la cuenta y la llave, y guardarla como secreto
`HEYGEN_KEY`. Pasos en `campanas/README.md`.

---

# El recorrido de bienvenida y la cabecera de 390 px (2026-12-02). En las dos apps

Lo único que faltaba del punto del curso. Néstor dijo «arranca con el 1 y el 2».

```
src/lib/recorrido.js            pasos, pestañas, destinos y lo guardado   GEMELO
src/components/Recorrido.jsx    la ventana encima de todo                 GEMELO
scripts/prueba-recorrido.mjs    comprobaciones sin internet               GEMELO
```

Son **158 gemelos**. Seis pantallas, la primera vez en cada aparato: qué es la
app, **que nada es una señal** (segunda, antes de enseñar ninguna pestaña), las
pestañas, el perfil de riesgo, el Paso a paso y el curso. Al final lleva al
perfil, al Paso a paso o al curso; ninguno elige par ni dirección. Desde el
curso se vuelve a ver («Ver otra vez la bienvenida»).

- **El 150 se lee** de `OPS_PARA_CREER` (`sombra.js`) y **los nombres de las
  pestañas se leen** de `nav.*`, el mismo texto de la barra de abajo.
- **Ante la duda se enseña**: si el teléfono no deja leer lo guardado
  (`clave('recorrido_visto')`), sale otra vez.
- Solo para quien está **aprobado**.
- Los botones van en el color de la marca, no en verde (el verde es dinero).
- ⚠️ `banco.mjs` (los videos) lo marca como visto: si no, taparía la pantalla en
  todos los videos. `abrir()` tiene `conRecorrido` para verlo, e `idioma` para
  grabar en otro idioma.

## La cabecera

Con un correo largo, el bloque del nombre no podía encogerse y empujaba el
botón «Salir» fuera de la pantalla en 390 px. Ahora tiene `minWidth: 0`, el
correo se recorta con puntos suspensivos y el nombre baja de línea (cortado
decía «NESTOR FOR…»). Medido en el navegador: «Salir» termina en 372 px de 390,
sin desplazamiento lateral, en las dos apps y en árabe.

📌 La primera comprobación de la cabecera **no mordía**: buscaba `minWidth: 0`
y el comentario que lo explica ya lo contenía. Ahora mira el código sin
comentarios. Es «contar apariciones no es leer», otra vez.

---

# Qwen pasa por OpenRouter (2026-12-06). Solo Swing

Alibaba rechazó dos veces la verificación de identidad, así que el puente
(`puente-qwen/worker.js`) y la sonda (`app/scripts/sonda-qwen.mjs`) hablan ahora
con **OpenRouter** (`https://openrouter.ai/api/v1`, compatible con OpenAI). Los
mismos modelos de Qwen, nombrados `qwen/...`, y la sonda compara **cuatro**:
flash, plus, max y Qwen4-Max.

- El secreto es **`OPENROUTER_KEY`** (GitHub para la sonda; Cloudflare para el
  puente, con OTRA llave). El puente acepta todavía `QWEN_KEY` por si acaso.
- ⚠️ **Los nombres de los modelos son una suposición.** La sonda baja primero la
  lista pública de OpenRouter (`/models`), dice cuáles existen, su precio y los
  nombres parecidos de los que no. Con eso se corrige `MODELOS`.
- El coste sale de `usage.cost` que manda OpenRouter (`usage: {include: true}`);
  la tabla de precios es solo el respaldo. Razonamiento: `reasoning: {enabled}`.
- Topes: cuenta 5 USD/mes, llave `pruebas-github` 2 USD/mes, sonda 1,5 USD.
- Privacidad: entrenamiento APAGADO; «retención cero» APAGADO (con él, los
  modelos de Alibaba no salen). Aquí solo viajan datos de mercado. ⚠️ Para el
  proyecto de verificación de candidatos, que lleva datos personales, NO vale.
- Detalle y clics: `puente-qwen/README.md`.

## Qwen4-Max, elegido (2026-12-06)

Dos corridas de la sonda (0,27 USD en total), con los datos reales de la app:

| modelo | cumple | tiempo | por consulta |
|---|---|---:|---:|
| Flash `qwen3.8-flash` | todo | ~3 s | ~0,03 ¢ |
| Plus `qwen3.7-plus` | todo | ~5 s | ~0,08 ¢ |
| **Qwen4-Max `qwen4-max`** | todo (1 falsa alarma: «compras o fusiones» de bancos) | ~3 s | 0,1-0,3 ¢ |
| 3.8 Max `qwen3.8-max-0902` | ❌ | ~100 s | ~3 ¢ |

El 3.8 Max no existe con ese nombre (es `-0902` o `-prime`), **no deja apagar
el «pensar»** (HTTP 400 «Reasoning is mandatory») y con él rompió el JSON 3 de 5
veces. Fuera.

Néstor eligió **Qwen4-Max**: `MODELO_ELEGIDO = 'max4'` en `worker.js`. ⚠️ **El
modelo lo decide el PUENTE**: antes la app podía mandar `pedido.modelo` y elegir
el más caro. `QWEN_MODELO` en Cloudflare lo cambia sin volver a pegar el archivo.
El «pensar» nunca se enciende para los suscriptores.

# Qwen: consulta libre, dos escenarios y la caja de explicaciones (2026-12-06). Solo Swing (el puente)

Néstor, después de elegir Qwen4-Max, pidió tres cosas además del botón
«Explícamelo»: que el suscriptor le pueda preguntar a Qwen **lo que quiera**
dentro de su límite; un **análisis técnico y fundamental con todas las
herramientas de la app** sobre el par y la forma de operar que ya eligió; y que
**él no tenga límite**. Decidió por `AskUserQuestion`:

| pregunta | eligió |
|---|---|
| ¿cómo termina el análisis completo? | **dos escenarios, sin lado**: la dirección la elige la persona |
| ¿cuentan los botones «Explícamelo»? | **gratis si ya está explicado**: la primera persona gasta una, las demás no |

⚠️ **NO hay recomendación de entrada con dirección.** Sería una señal: choca con
la regla de siempre (Qwen no dice compra ni vende) y con la política de Paddle,
que prohíbe vender «trading signals».

Lo construido, todo en `puente-qwen/worker.js` (`VERSION` v2 · 2026-12-06) y
`app/src/lib/qwenValidar.js`:

- **`libre`**: la pregunta (hasta `MAX_PREGUNTA`, 1.000 letras) y los datos de
  la pantalla. Termina con `AVISO_CORTO`. Si le piden una señal, no la da y
  manda al Analizador. **Nunca se guarda ni se reparte.**
- **`escenarios`**: el **Prompt 2 tal cual** (ya pedía «2 escenarios operativos…
  con sus niveles exactos») con todas las herramientas, la forma de operar y el
  perfil. Dos escenarios OPUESTOS y prohibido decir cuál es mejor.
  `validarEscenarios` exige que **cada nivel esté en los datos de la app** (a
  medio pip): un soporte inventado se lee igual de convincente que uno real.
- **La caja**: una explicación (`explica`) se guarda en el KV 30 días con una
  clave que lleva la versión, el modelo y los datos con las claves ordenadas.
  La segunda persona la recibe `guardada: true` y no gasta. Va ANTES del
  límite. Solo se guarda si termina con el aviso.
- **Administrador sin límite** (`LIMITE_ADMIN = Infinity`; al teléfono le llega
  `limite: null`). El techo de toda la cuenta (400/día) sigue.
- `RECOMIENDA` caza el CONSEJO de una dirección («te recomiendo comprar», «yo
  vendería», «la mejor opción…», «el escenario A»), no la palabra: en la
  consulta libre sí se puede explicar qué es una venta. «Te recomiendo revisar
  los escenarios del Analizador» NO es recomendar (lo cazaba mal la primera
  versión, y lo destapó la sonda).

**La sonda** acepta `modelos`, `tareas` y `sin_pensar` en el botón. Con Qwen4-Max
y sin pensar: **4 de 4** en las tareas nuevas, ~5-7 s, ~0,2 centavos la consulta
libre y ~0,5 el análisis. Plus cumple también pero tarda más. En las pruebas el
contexto de la consulta libre mandaba el ATR absoluto como si fuera porcentaje
(`ficha.atr` es absoluto; el porcentaje es `ficha.atrPct`): arreglado.

⚠️ **Falta:** montar el puente en Cloudflare (Néstor) y la pantalla de Qwen y
los botones en las dos apps.

## ⚠️ Corrección del mismo día: la opinión de la IA, rotulada y medida (2026-12-06)

Néstor pulsó las respuestas sin leerlas, pidió que se las repitiera y decidió
otra cosa. **Lo de arriba («dos escenarios, sin lado», «NO hay recomendación
con dirección») ya NO es verdad.** Su argumento: lo que el suscriptor le pide a
una IA es personal, y lo que se controla es que las apps no recomienden solas;
por eso el tope de 5 consultas.

| | eligió |
|---|---|
| análisis «escenarios» | **escenarios + opinión rotulada**: Qwen dice cuál ve más probable en `opinion_ia` |
| consulta libre | **opinión rotulada y medida** si se lo piden |
| «Explícamelo» | sin cambio (gratis si ya está explicado) |

- `ROTULO_OPINION` («Opinión de la IA, sin medir: no es una señal de la app»)
  va en las dos instrucciones y `validarLibre` lo exige (tercer parámetro).
- La libre añade la línea `OPINIÓN IA: PAR LADO`; el puente la quita del texto
  y devuelve `opinion: { par, lado }`. `LINEA_OPINION` está dos veces (puente
  y `qwenValidar.js`) y la prueba compara que lean igual.
- `validarEscenarios` exige `opinion_ia` (A/B, el lado de ese escenario, ≤ 60
  palabras). Elegir en el resumen o las condiciones sigue sin cumplir.
- `VERSION` v3: las respuestas con opinión se cuentan aparte.
- ⚠️ Se le dijo lo que no se ablanda: **Qwen habla dentro de su app y bajo su
  marca, así que sí lo controlamos** (las instrucciones son nuestras). Riesgos:
  la política de Paddle («trading signals»), la honestidad de la app y que el
  tope de 5 reduce el coste, no el riesgo. **Antes de cobrar, preguntarle a
  Paddle por escrito.**
- ⚠️ **Falta la medición**: dónde se anotan las opiniones y quién las resuelve.
  Va con la pantalla de Qwen.

---

# Los botones de Qwen, en las dos apps (2026-12-06)

Néstor montó el puente en Cloudflare ese mismo día (`nf-qwen.nesdian2204.workers.dev`,
detalle en `puente-qwen/README.md` §B) y dio el «dale». **No cambia ninguna
señal.**

```
src/lib/qwen.js                hablar con el puente y decidir qué se enseña   GEMELO
src/lib/qwenValidar.js         las reglas (las mismas de la sonda)            GEMELO (era solo Swing)
src/lib/useQwen.js             el estado de cada botón                         GEMELO
src/components/BotonQwen.jsx   «Explícamelo con Qwen»                          GEMELO
src/components/RespuestaQwen.jsx  la respuesta, rotulada                       GEMELO
src/components/QwenAnalizador.jsx  escenarios + pregunta libre                 GEMELO
scripts/prueba-qwen-app.mjs    comprobaciones sin internet                    GEMELO
```

Son **165 gemelos**. «Explícamelo» va dentro de «¿Qué significa?» del
calendario, las tasas (por par y por divisa) y el COT, **debajo** de la
explicación de la app (que es gratis), y debajo de cada noticia de los bancos
centrales. En el Analizador, antes del laboratorio: «Analizar con Qwen» (Prompt
2, todas las herramientas, sin dirección) y «Pregúntale a Qwen».

## Las decisiones que no hay que ablandar

⚠️ **LO QUE CONTESTA QWEN SE COMPRUEBA ANTES DE ENSEÑARLO**, con las mismas
reglas de la sonda. Si rompe una grave —en una explicación, decir hacia dónde
irá el precio o cambiar lo previsto; en la libre, recomendar sin el rótulo o
rótulo sin la línea medible; en el análisis, un nivel que no está en los datos,
dos escenarios del mismo lado o elegir fuera de `opinion_ia`— **no se enseña**,
y se dice que la consulta se gastó. Una opinión mal hecha en el análisis se
quita y los escenarios se enseñan.

⚠️ **LOS DATOS DE «EXPLÍCAMELO» NO LLEVAN NADA TRADUCIDO NI DE LA PERSONA.**
Son la llave de la caja del puente: con el nombre traducido del banco dentro,
cada explicación se pagaría trece veces. La prueba mira que ninguna llamada
`qwen={…}` lleve un `t(`. (La primera versión de la tasa llevaba el banco
traducido: se quitó antes de commitear.)

⚠️ **LA APP PONE SIEMPRE SU AVISO, traducido**, y quita el de Qwen (en
español) para que no salga dos veces. La opinión va en su caja con el rótulo
delante. Qwen contesta en español: su texto va con `lang="es"` y `dir="ltr"`.

⚠️ **EL ANÁLISIS NO MANDA EL DIARIO** de la persona (`HERRAMIENTAS_FUERA_DE_QWEN`).
Sí manda el perfil y la forma de operar. Y le dice que H4 (y en Intradía D1)
**no existe**, en vez de rellenarlo.

⚠️ **`qwen.js` copia del puente** `AVISO_FINAL`, `AVISO_CORTO`,
`ROTULO_OPINION`, `MAX_PREGUNTA` y `LIMITE_DIARIO` (Intradía no puede importar
el puente). `prueba-qwen.mjs` de Swing falla si se separan.

## Lo que falta

- **La medición de las opiniones**: hoy se enseñan rotuladas y no se anotan.
- Comprobarlo con una pregunta real desde la app publicada.
- Qwen no tiene internet todavía; la pantalla lo dice.

📌 En árabe salieron tres cosas que solo se vieron en la captura: «الدخول»
detrás del número (se aisló con `<bdi>`), el contador «1000 / 15» al revés y el
cuadro de la pregunta con los signos `¿?` invertidos (`dir="auto"`).

---

# Las opiniones de la IA, anotadas y medidas a la vista (2026-12-06). En las dos apps

Néstor: «dale con las opiniones de la IA». Hasta hoy Qwen daba su opinión de
dirección con el rótulo «sin medir» y no se anotaba en ninguna parte.

```
src/lib/opinionesIA.js            qué se anota y cómo se cuenta      GEMELO
src/lib/useOpinionesIA.js         anotar y leer el resumen           GEMELO
src/components/OpinionesIA.jsx    la tarjeta, en el Historial        GEMELO
scripts/prueba-opiniones-ia.mjs                                      GEMELO
scripts/lib/practica-robot.mjs    + coleccion, soloAprobados, todas, resumenPublico   solo Swing
scripts/resolver-practica.mjs     resuelve las opiniones y publica el resumen         solo Swing
```

Son **169 gemelos**. Cuando la app enseña una opinión de Qwen (pregunta libre o
dos escenarios), `QwenAnalizador` la anota en `users/{uid}/opinionesIA/{id}` y
dice debajo qué pasó (anotada, ya estaba, o por qué no se puede medir). El
robot de la práctica la resuelve cada 15 minutos con `resolverPractica` y
publica el resumen en `publico/opinionesIA` (por app, sin decir de quién es
cada opinión). La tarjeta «Opiniones de la IA (Qwen)» del Historial lo enseña.

## Las decisiones que no hay que ablandar

⚠️ **TODAS SE MIDEN CON LA VARA NEUTRA** (1,5 ATR a cada lado, 1:1), nunca con
los niveles del escenario: cada escenario trae su geometría y comparar aciertos
de un 1:3 y un 1:0,8 no dice nada. Para no perder hace falta más del 50 %.
Sin spread ni swap, y la tarjeta lo dice.

⚠️ **SE ANOTA SOLO LO QUE LA PERSONA VIO** (`opinionDeRespuesta`): una
respuesta escondida o una opinión quitada por estar mal hecha no cuenta.

⚠️ **UNA PERSONA, UNA OPINIÓN POR PAR, LADO Y VELA** (`idOpinion` es el nombre
del documento y las reglas no dejan sobrescribirlo).

⚠️ **LAS REGLAS SOLO DEJAN CREAR**: ni cambiar ni borrar (borrar las falladas
inventaría el acierto), `creado == request.time`, y el resultado lo escribe
solo el robot. Un miembro podría escribir una «opinión» a mano, pero no elegir
las ganadoras: solo cuentan las velas que empiezan después de anotarla.

⚠️ **SE MIDE A LA IA, NO A LA PERSONA**: el robot lee las opiniones de todos,
también de los retirados (`soloAprobados: false`).

⚠️ **Un par que no está en la app no se mide** («otroPar») y lo dice. En
Intradía una opinión que no se resuelve dentro de las 20 velas del barrido sale
como caducada, igual que la práctica.

⚠️ **Hay que publicar las reglas de Firestore** (Actions → «Publicar las
reglas de Firestore», casilla «aplicar»). Sin eso, anotar dice «falta activar
el permiso» y la tarjeta no puede leer el resumen.

`useQwen.preguntar` devuelve ahora `{ resp, juicio }` al llegar la respuesta:
así se anota en ese momento, sin vigilar el estado.

## Lo que se dejó sin hacer: Qwen con internet

Néstor lo pidió «si esto no me genera más gastos». **Sí genera gastos**, así
que no se construyó: la búsqueda de OpenRouter (`openrouter:web_search`) cobra
unos 0,007 USD por búsqueda con Exa (precio de su página el 2026-12-06), más
los tokens de las páginas que lee Qwen, que pueden multiplicar el coste de cada
consulta. Y la medición diaria de Qwen tiene que ir SIN internet para que sus
resultados se puedan comparar entre días. Pendiente de que él decida.

---

# El «Asistente Nestor» y la búsqueda en internet (2026-12-07). En las dos apps

Néstor, después de fusionar #227/#162: no quiere nombrar a Qwen en las apps
(«es como promocionarla sin recibir beneficios y yo sí tengo que pagar por
ella»). Eligió **«Asistente Nestor»**, con una explicación que deje claro que
es una IA integrada en las apps y que también busca fuera. Y pidió internet:
«me gusta hacer comparaciones con lo que yo analizo y lo que investigo por
internet… si corrobora mi análisis me decido por lo mío, si difiere busco el
porqué».

**No cambia ninguna señal.** Los nombres internos del código (`qwen.js`,
`useQwen`, `BotonQwen`…) se quedan: solo cambia lo que se ve.

## El nombre

- En los 13 idiomas de las dos apps, «Qwen» pasa a «Asistente Nestor» (en,
  «Nestor Assistant»; de, «Nestor-Assistent»…). `prueba-qwen-app.mjs` (GEMELO)
  falla si «Qwen» vuelve a salir en un texto de pantalla de cualquier idioma.
- En el Analizador, «¿Qué es el Asistente Nestor?» (plegado): una IA
  integrada en las apps, que ayuda con todo lo que tienen y, si se pide, busca
  en internet; **funciona con un modelo de un proveedor externo** con
  instrucciones escritas para estas apps; no da señales, no cambia números y
  puede equivocarse.
- ⚠️ **No se dice que «la desarrollamos nosotros»**: el modelo es de otro. Lo
  honesto es «integrada y preparada para estas apps».
- El puente (`SISTEMA_COMUN`) le dice que es el Asistente Nestor y que, si le
  preguntan qué modelo es, **no nombre el modelo ni la empresa**.

## Internet, a pedido

```
puente-qwen/worker.js   v4 · 2026-12-07: BUSQUEDA, TAREAS_CON_INTERNET, EXTRA_INTERNET…
app/src/lib/qwen.js     pedirAlPuente({ internet }), fuentesSeguras        GEMELO
app/src/components/QwenAnalizador.jsx   casilla por botón + QueEs         GEMELO
app/src/components/RespuestaQwen.jsx    «Buscó también en internet» + Fuentes  GEMELO
app/src/lib/opinionesIA.js  campo `internet`, id con `_web`, porInternet  GEMELO
```

- Solo en la **pregunta libre** y en los **dos escenarios**, cuando la persona
  marca «Buscar también en internet». **Nunca en «Explícamelo»**: esas
  respuestas se guardan en la caja y las lee todo el mundo.
- OpenRouter `tools: [{ type: 'openrouter:web_search', parameters: { engine:
  'exa', max_results: 4, max_uses: 2, max_characters: 2000 } }]` en
  `/chat/completions` (el plugin `web` está retirado). Las páginas llegan como
  anotaciones `url_citation`; el puente las limpia (solo http(s), sin repetir,
  máx. 8) y la app vuelve a filtrarlas antes de pintar enlaces.
- ⚠️ **Los números siguen siendo de la app**: separa «Según la app…» de «En
  internet…», cita el sitio, y una cifra distinta en internet se dice como
  diferencia. En los escenarios los niveles se siguen comprobando contra la app
  (`validarEscenarios`); lo de internet va en su propia clave `internet`.
- Gasta **la misma consulta** de las 5 del día. Techo aparte de **150 consultas
  con internet al día** para toda la cuenta (`techoInternet`); si la IA falla,
  se devuelve también.

## Medido con la sonda antes de construir las pantallas

Run del 2026-12-07, Qwen4-Max, sin pensar, con internet: **funciona**. Los dos
escenarios cumplieron todas las reglas, con 4 fuentes cada uno (FXStreet,
TradingView, ActionForex…), y el texto de internet decía «COINCIDE con la app…
sus objetivos no están en DATOS; solo se usan niveles de la app». Una búsqueda
por consulta.

| | coste por consulta |
|---|---:|
| sin internet | 0,2-0,5 ¢ |
| **con internet** | **1,1-1,6 ¢** |

La pregunta libre salió «larga» (~280 palabras): con internet se le permiten
260 y la regla deja hasta 290 (`MAX_PALABRAS_LIBRE_INTERNET`). «Largo» no es
grave: se enseña igual.

## La medición, con y sin internet

Néstor no entendía «la medición iría siempre sin internet». La explicación: si
la IA acierta más un día, hay que poder saber si fue la IA o lo que leyó ese
día en internet. Por eso no se elige una: **las opiniones con internet se
anotan con `internet: true`, en otro documento (`…_web`), y se cuentan aparte**.
Así la tarjeta del Historial enseña «Con internet» y «Solo con la app» lado a
lado, que es exactamente la comparación que él hace a mano. La anotación usa lo
que dijo el PUENTE, no la casilla: con el puente viejo pegado, esa opinión se
hizo sin internet y cuenta como tal.

## ⚠️ Lo que falta, y es de Néstor

1. **Pegar otra vez `worker.js` en Cloudflare** (v4). Sin eso la casilla no hace
   nada (la app sigue funcionando sin internet).
2. **Publicar las reglas de Firestore** (campo `internet` en las opiniones). Sin
   eso anotar una opinión dice «falta activar el permiso».
3. Si se usa mucho internet: **subir el tope de la llave `puente-cloudflare`**
   en OpenRouter (3 USD/mes ≈ 200 consultas con internet).

---

# Lo que contó Qwen de sus competencias, y los tres experimentos que salieron (2026-12-07)

Néstor le preguntó a Qwen por sus competencias de trading y trajo dos respuestas.
Se comprobaron contra las fuentes (la página de Alpha Arena, el informe de la
Universidad de Hong Kong y una auditoría independiente) antes de opinar.

| | Alpha Arena (oct. 2025) | Univ. de Hong Kong (abr. 2026) |
|---|---|---|
| mercado | criptomonedas | **Forex**, oro e índice |
| duración | **17 días** | **6 semanas** |
| dinero | real (10.000 USD) | **simulado** (模拟交易) con precios reales |
| Qwen | +22 % (1.º) | +9,9 % (1.º), **Qwen 3.5 Plus**, caída máxima ~30 % |

⚠️ **Qwen dijo cosas falsas con total seguridad**: «no fueron simulados» (lo de
Hong Kong sí), «limité las pérdidas de manera estricta» (allí cayó ~30 %; el que
mejor manejó el riesgo fue Kimi), «duplicando la cuenta» (fue +22 %), y no
mencionó que la temporada siguiente (acciones) la ganó Grok. Las dos respuestas
se contradicen en las reglas de riesgo; esas reglas no aparecen en las fuentes.
**Nada de lo que Qwen proponga entra sin medirse.**

⚠️ **Una auditoría independiente de Alpha Arena: ningún modelo se distingue de la
suerte** (el ganador, t = 0,54). En 17 días haría falta un Sharpe imposible. Es
el mismo argumento que el ± y las 150 operaciones de estas apps.

⚠️ **Para la web: no decir «usamos la IA que ganó las competencias».** No se
puede demostrar que ganó por saber, y además no se nombra a Qwen.

Néstor pidió los tres experimentos: **«las quiero todas para que las probemos»**.

## 1. El MACD — listón escrito ANTES (solo Swing)

`src/lib/macd.js` · `scripts/lib/preregistro-macd.mjs` · `scripts/medir-macd.mjs`
· `scripts/prueba-macd.mjs` · `.github/workflows/macd.yml` (a mano, 14 créditos).

Se juzga el cruce de la línea MACD con su señal, **12·26·9**, a favor. Se miden
como información el cruce del cero y **otros dos juegos de parámetros (8·17·9 y
19·39·9)**, que Néstor quería ver, y el CONTROL (el mismo disparo al revés). Que
un juego de parámetros salga mejor **no lo asciende**: elegir el mejor de varios
sobre los mismos días es el sobreajuste de siempre. Prior en contra: es seguir la
tendencia con otro nombre, y en Swing todo lo de tendencia ha perdido.

⚠️ Los cierres completos NO viajan en `p` (solo `serie20`), así que el guion los
arma con la misma fórmula de `computarBarrido` y los recorta al largo de
`p.highs` (solo el pasado). **Antes de medir comprueba que sus últimos 20
coinciden con los del barrido**, y si no, no mide.

📌 Una recta no sirve de mercado de prueba para el MACD: el histograma se queda
pegado al cero con ruido de ±1e-16 y no hay un cruce de verdad. Se usa una onda.

## 2. El stop móvil (trailing stop) — listón escrito ANTES (solo Swing)

`scripts/lib/trailing.mjs` · `scripts/lib/preregistro-trailing.mjs` ·
`scripts/medir-trailing.mjs` · `scripts/prueba-trailing.mjs` ·
`.github/workflows/trailing.yml` (a mano, 14 créditos).

Mismas señales de la app con la vara neutra; se juzga el **stop a 1 riesgo del
mejor precio, desde el primer día, sin objetivo**, contra el objetivo fijo 1:1
**que sale del mismo código** con el stop móvil apagado. Tres vecinas (1,5 y 2
riesgos; 1 riesgo activado tras +1) entran en un criterio: hacen falta 2 de 3.
Peor caso dentro de la vela (el stop solo se mueve al terminarla), y la salida se
cuenta en el precio del stop (no hay apertura para descontar huecos: va a favor).

⚠️ **El swap juega EN CONTRA aquí** (alarga las operaciones), al revés que en el
breakeven. Y **mejorar a la app no es ganar**: la app parte de −0,04.

📌 La primera comprobación de «el stop no retrocede» NO mordía: con distancia 1 el
mejor precio nunca baja, así que el stop no puede retroceder. Se vio rompiendo el
código a propósito; ahora usa distancia 2, donde «2 riesgos detrás» cae por
debajo del stop inicial.

## 3. El agente de IA que decide solo — «la Alpha Arena honesta» (las dos apps)

```
src/lib/agenteIA.js                 qué se le da, qué vale y cómo se cuenta   GEMELO
src/lib/useAgenteIA.js · src/components/AgenteIA.jsx   la tarjeta            GEMELO
scripts/prueba-agente-ia.mjs                                                 GEMELO
scripts/agente-ia.mjs · scripts/lib/agente-ia-instrucciones.mjs    solo Swing
scripts/lib/practica-robot.mjs      `resolverLista` + `resolverColeccionPlana`
.github/workflows/agente-ia.yml     13:10 UTC lun-vie (+2 respaldos)
```

Cada día el Asistente Nestor recibe la tabla de cada app (sacada del barrido
publicado, sin internet) y decide SOLO hasta 3 pares y su lado, o ninguno.
`agenteIA/{id}` guarda cada operación y `agenteIA_dias/{app_dia}` el día; el robot
de la práctica las resuelve con el mismo bucle (`resolverLista`, extraído para no
tener dos copias) y publica `publico/agenteIA`. Tarjeta en el Historial de las dos.

⚠️ Las decisiones que no se ablandan:
- **La IA elige par y lado, NO los niveles**: vara neutra 1,5 ATR (1:1).
- **«Ninguna» se anota** como día sin operar; si no, no se vería cuántas veces se
  quedó fuera.
- **Una respuesta mal hecha NO se arregla**: si una operación está mal, el día
  entero queda no válido (quedarse con las buenas sería decidir por la IA).
- **Una decisión por app y día**: mira `agenteIA_dias` ANTES de preguntar.
- **No decide con un barrido viejo** (26 h Swing, 2 h Intradía).
- **Sus instrucciones NO viven en el puente**: el puente prohíbe decir compra o
  venta; el agente existe para decirlo y medirlo. `VERSION_AGENTE` aparte.
- **Ningún teléfono puede leer ni tocar** `agenteIA` ni `agenteIA_dias` (no hay
  regla); `publico/agenteIA` solo se lee.
- El reloj de fuera NO lo pulsa (está en su lista con el motivo).

Cuesta ~0,4 centavos por pregunta, ~1 centavo al día. Usa `OPENROUTER_KEY` (la
llave de la sonda, tope 2 USD/mes) y `FIREBASE_SERVICE_ACCOUNT`.

⚠️ **Hay que publicar las reglas de Firestore** o la tarjeta no puede leer el
resumen. Y un workflow nuevo **no se puede lanzar desde una rama**: el MACD, el
stop móvil y el agente se pulsan después de fusionar.

---

# MACD y stop móvil: NO pasan. Y un dato roto del proveedor que inventaba un resultado (2026-12-07)

Los dos con su listón escrito antes. **Nada se enciende; ninguna señal cambia.**

## MACD (run 47753365179) — ❌ NO PASA (3 de 6)

1.326 días, vara neutra 1:1, con spread.

| | ops | acierto | por 1R | 1ª mit | 2ª mit | +swap |
|---|---:|---:|---:|---:|---:|---:|
| **12·26·9 cruce con la señal ← juzgada** | 1.382 | 51 % | **−0,009** | +0,013 | −0,029 | −0,052 |
| cruce del cero (info) | 623 | 53 % | +0,046 | +0,068 | +0,023 | −0,001 |
| rápido 8·17·9 (info) | 1.777 | 50 % | −0,018 | | | |
| lento 19·39·9 (info) | 1.075 | 51 % | −0,006 | | | |
| CONTROL al revés | 1.382 | 49 % | −0,031 | | | |
| la app | 2.427 | 49 % | −0,035 | | | −0,079 |

Otros parámetros no lo salvan (Néstor pensaba que sí). El «cruce del cero» era
información y elegirlo ahora sería troceo a posteriori; además pagando swap
pierde. **Decimotercera familia medida que no sirve.**

## ⚠️⚠️ El dato roto que inventaba un resultado

En la primera corrida del stop móvil, tres variantes salieron **positivas**
(hasta +0,143) con una operación que «ganaba» **131 veces** lo arriesgado. Era
**NZD/USD del 2026-04-29 con máximo 1,71632** (el par estaba en 0,58): un dato
roto de Twelve Data. No fallaba nada.

Inflaba también la **tarjeta de Estacionalidad** (NZD/USD: abril 1,62× y los
miércoles 1,46×, por esa vela) y el **laboratorio**.

**`scripts/lib/sanear-velas.mjs`**, aplicado en `velas.mjs` antes de armar el
barrido (PR #230 y el siguiente):
- mecha de más de **8×** el recorrido mediano del par **con el cierre
  tranquilo** (< 3×) → se lleva al cuerpo (un día de verdad extraordinario,
  como el franco suizo en 2015, mueve el cierre);
- en los cruces, un extremo fuera de la **cota de sus dos patas** contra el
  dólar (+1 %) → igual. La cota es aritmética, no se elige;
- **una apertura imposible se QUITA** (EUR/CHF del 2024-01-02 abría en 0,974
  con los cierres en 0,93: si contara como cuerpo, el máximo roto se llevaría a
  otro número roto);
- cada arreglo se imprime en el registro y `medir-trailing` dice cuántos hubo.

En 1.500 velas corrigió **10** extremos, casi todos en festivos (25 dic, 1-2
ene) y en cruces con NZD o CHF. ⚠️ **La serie de Intradía NO tiene este
filtro**; su último mes publicado está limpio, pero no está comprobado más
atrás.

## Stop móvil, re-medido con los datos limpios (run 47757309942) — ❌ NO PASA

| | ops | en + | por 1R | 1ª mit | 2ª mit | +swap |
|---|---:|---:|---:|---:|---:|---:|
| objetivo fijo (la base) | 2.434 | 49 % | −0,041 | −0,037 | −0,046 | −0,084 |
| **móvil a 1 riesgo ← juzgada** | 2.434 | 35 % | **−0,095** | −0,089 | −0,101 | −0,135 |
| móvil a 1,5 riesgos | 2.434 | 32 % | −0,118 | | | |
| móvil a 2 riesgos | 2.434 | 28 % | −0,153 | | | |
| móvil a 1 tras ir +1 | 2.434 | 48 % | −0,067 | | | |

**Las tres variantes «positivas» pasaron a negativas.** El mayor R bajó de 131
a 8,8. Empeora en todo, también con la geometría real. Junto con el breakeven
(2026-10-07), **cerrada la gestión del stop en Swing**.

📌 La lección: **un resultado positivo inesperado se revisa antes de contarlo**.
La pista estaba en el propio informe: la columna «mayor R» decía 131 en un
sistema con riesgo de 1,5 ATR.

---

# Los «niveles razonables»: un experimento que habla con el R/B entre 1:1 y 1:3 (2026-12-07)

Néstor: «no me gusta que las apps hagan pruebas con riesgos mayores que las
ganancias». Tenía razón en el dato: en el registro real de Swing, **55 de 63
señales de la app y 45 de 49 ventas en pausa** estaban por debajo de 1:1. Las
reglas en pruebas ya iban todas a 1:1. Las de la app con R/B < 1 iban 38 % y
−0,35 por operación (47 ops); las de 1:1 o mejor, 7 de 7 (muy pocas para decir
nada).

Una norma que solo deje proponer lo que va de 1:1 a 1:3 dejaba a la app con
~1 señal por semana, y él lo rechazó con el argumento que manda aquí: **«las
apps tienen que hablar pero sin mentiras ni engaños»**. Así que se hizo un
experimento en la sombra:

```
src/lib/marketCalc.js                        nivelesRazonablesDe + setupsRazonables
scripts/lib/geometrias.mjs                   `razonable` (importa la misma función)
scripts/lib/preregistro-niveles-razonables.mjs   el listón, fecha 2026-12-07
scripts/medir-niveles.mjs + niveles.yml      la medición de partida (a mano, 14 créditos)
scripts/prueba-niveles-razonables.mjs
```

- **Mismas entradas que la app** (3 por lado, compras y ventas, se propongan o
  estén en pausa), así que habla igual que ella.
- **Stop-loss a 1,5 ATR; Take-profit en el nivel de estructura más cercano por
  delante** (extremo de 10 o de 20 días) si cae entre 1 y 3 riesgos; más cerca o
  sin nivel → 1:1; más lejos → 1:3. **Nunca fuera de 1:1–1:3.**
- `tipo: 'razonable'` y `vara: 'razonable'` en el historial. Se ve en el tablero
  (sección propia), el Historial (bloque con `AvisoSombra`), la lista de señales
  en pruebas, la comparación de reglas, el reporte diario y los avisos de
  experimentos.
- **Cada bloque del Historial enseña ahora «por cada 1 arriesgado»** (la
  esperanza, `porRiesgoDe`): junta acierto y tamaño. Lo pidió Néstor: «lo que
  protege es el R/B junto con el acierto, ¿cómo logramos eso?».

⚠️ **Sin estructura por delante sale 1:1, nunca 1:3**: apuntar lejos sin un
nivel que lo justifique sería inventar. Y como la app compra lo que viene
subiendo, el precio suele estar en su máximo: **el día que se construyó, las 6
señales reales salieron a 1:1**. En la práctica, casi siempre coincide con la
vara neutra.

## De dónde parte (backtest.mjs desde la rama, 2026-12-07)

| geometría | ops | acierto | hace falta | por 1R |
|---|---:|---:|---:|---:|
| A. La de la app | 2.057 | 56 % | ~56 % | −0,02 |
| **R. Niveles razonables** | 2.065 | 49 % | ~50 % | **−0,01** |
| (compras / ventas de R) | | 50 % / 48 % | | +0,01 / −0,02 |

**Proteger no cuesta dinero** (mide un pelo mejor que la de la app), pero
**tampoco gana**: lo que falta sigue siendo una ENTRADA con ventaja, no otros
niveles.

## La medición completa (run 47884135039, 2026-12-07, 14 créditos)

1.326 días de mercado (2021-11-02 a 2026-12-07), mitades partidas en
2024-07-15, spread por par, rejilla limpia. 14 extremos imposibles del
proveedor corregidos al bajar los precios.

| geometría | ops | acierto | hace falta | sin costes | con costes | 1ª mit | 2ª mit | +swap 0,5 | R/B < 1:1 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| A. La de la app | 2.057 | 56 % | 57 % | −0,023 | **−0,033** | −0,038 | −0,028 | −0,086 | **1.713 de 2.072** |
| **R. Niveles razonables** | 2.065 | 49 % | 50 % | −0,009 | **−0,027** | −0,029 | −0,024 | −0,068 | **0** |
| N. Vara neutra 1:1 | 2.066 | 50 % | 51 % | −0,008 | −0,025 | −0,033 | −0,017 | −0,067 | 0 |

- **Cumple la protección**: ninguna de 2.072 señales arriesga más de lo que
  busca. La geometría de la app lo hacía en 1.713.
- **Habla**: 35,9 señales al mes (la app 35,8; el listón pide ≥ 15).
- **Pierde un pelo menos que la app y NO gana**, en ninguna mitad ni pagando
  swap.
- ⚠️ **En la práctica es la vara neutra:** 1.940 de 2.072 salen justo a 1:1 y
  132 entre 1:1 y 1:3; **ninguna llega a 1:3**. La app compra lo que viene
  subiendo, así que casi nunca hay un nivel por delante que justifique apuntar
  más lejos. Quien lea «R/B de 1:1 a 1:3» tiene que saber que es casi siempre
  1:1.
- **La conclusión sigue siendo la de siempre:** lo
  que falta es una entrada con ventaja, no otros niveles. Van ya rejilla de 12
  combinaciones, breakeven, stop móvil y ahora esto.

📌 **El listón no pudo dar su lectura de referencia en esa corrida**: `juzgar`
exigía el reparto por par (`maxPorPar`), y ese reparto sale `null` a propósito
cuando el total pierde (no hay ganancia que repartir). Arreglado el
2026-12-07: si el total pierde, se juzga sin el reparto y ese criterio sale ❌
diciendo por qué; si el total GANA y falta el reparto, sigue negándose a
juzgar (`null` nunca es un aprobado). Con los números de arriba el veredicto
de referencia sería **NO PASA** (no gana, ni en las mitades, ni con swap).

## «¿Y tú no puedes saber cuándo serían las buenas entradas?» (Néstor, 2026-12-07)

La respuesta honesta, que va a la par con todo lo medido: **no, y nadie lo sabe
de antemano.** Lo que se puede hacer es poner ideas a prueba con un listón
escrito antes y esperar el registro hacia adelante. Medido en este proyecto:
trece familias de filtros e indicadores (RSI, ADX, confluencia, barrido de
liquidez, COT, compresión, carry, Bollinger, FVG, Ichimoku, MACD, NFX-LSS,
corte dólar/cruces en Intradía) no dan ventaja con costes; lo único que ha
medido positivo en el banco son entradas que COMPRAN DEBILIDAD (la reversión,
«comprar la caída») y el corte de la app a pares con dólar en Swing, todos en
la sombra o sin encender, esperando sus 150 operaciones reales.

Néstor decidió montar un **proyecto de investigación aparte** («Investigador»,
en otra conversación) para buscar entradas con ventaja sin cargar esta. El
prompt se le entregó el 2026-12-07 y no vive en este repositorio. Lo que salga
de allí, si llega aquí, entra como cualquier otra idea: con su listón escrito
antes, medido en el banco y a la sombra hasta pasar el registro hacia adelante.

⚠️ **El veredicto sale del registro hacia adelante** (150 operaciones reales,
gana con costes y en las dos mitades, aguanta 0,5 de swap, mide mejor que la
app, ≥15 señales al mes, todas entre 1:1 y 1:3). Ningún número del banco lo
aprueba.

## Y en Intradía: la «opción 2» (2026-12-07)

Néstor preguntó si esto se hacía también en Intradía. Medido antes en su
registro real: allí el problema es menor (**42 de 171 señales del modo
tendencia por debajo de 1:1, y 0 de 127 del modo rango**). Eligió medirlo con
su propio listón y anotarlo en la sombra, **solo para el modo tendencia**. Va en
el repo de Intradía (su `CLAUDE.md` tiene el detalle); aquí solo cambió
`gemelos.mjs` (dos PRIMOS nuevos: el listón y la medición).

⚠️ No es la misma función: en Intradía los obstáculos son el extremo de 20
velas y los pivotes de sesión, y la medición cuesta 28 créditos (4 tandas de 7).

### La medición de Intradía (run 47897999417, 2026-12-07)

Solo el modo tendencia, 34,4 meses de velas de una hora: los niveles razonables
pierden **−0,102** por unidad de riesgo contra **−0,152** de la geometría de la
app (952 de 5.125 señales de la app por debajo de 1:1; 0 con los razonables).
Pierden menos, pero no ganan en ninguna mitad: NO PASA de referencia. Igual que
aquí, en la práctica son la vara neutra (4.662 de 5.125 justo a 1:1). Detalle en
el `CLAUDE.md` de Intradía.

# Cuatro videos nuevos de herramientas, con voz (2026-12-07). En las dos apps

En el curso, lista «Las herramientas, en video»: **Asistente Nestor**
(`h-asistente`), **Paso a paso** (`h-pasoapaso`), **moneda de la cuenta**
(`h-moneda`, con el usuario de ejemplo en euros: `?moneda=EUR&capital=10000`) y
**niveles razonables** (`h-razonables`; sin la sección ese día, dice que hoy no
hay ninguna). Voz Studio-B, pronunciación natural, grabados con los datos del
2026-12-07.

📌 La primera versión decía «cuidar el riesgo no garantiza ganar» y
`prueba-curso.mjs` prohíbe /garantiz/ en herramientas y escenas: pasó a «no
quiere decir que se gane». La voz se generó otra vez (el id cambia con el texto).

📌 Ese día GitHub Actions tuvo un incidente: una corrida de la voz se quedó
«queued» horas y no se dejaba cancelar («not queued yet»). La segunda, lanzada
cuando volvió, tardó un minuto.

---

# Todo lo que está en pruebas, en un solo sitio: Historial → «Experimentos» (2026-12-11). En las dos apps

Néstor: «para mí es un poco confuso ver todos los experimentos… que todo lo que
es experimentos se encuentre en un solo lugar». **No cambia ninguna señal ni
cómo se anota o se mide nada**: solo dónde se ve.

```
src/components/SelectorHistorial.jsx  «Señales de la app» | «Experimentos»   GEMELO
src/components/EnlaceExperimentos.jsx la tarjeta-enlace del Barrido          GEMELO
src/lib/historialEstilos.js           BLOQUE_EXPERIMENTO y TEXTO             GEMELO
src/components/ExperimentosTab.jsx    la pantalla de los experimentos        PRIMO
src/components/HistorialPiezas.jsx    Resumen, Fila, Aviso… (sacadas del Historial)  PRIMO
src/components/SetupCard.jsx          sacada del tablero, para usarla en los dos      PRIMO
```

- `tab === 'experimentos'` es una pestaña sin botón propio en la barra de
  abajo: el botón Historial se marca activo en las dos (`BottomNav`, gemelo).
- **«Experimentos»** junta, con el aviso de que nada es una señal ANTES de
  cualquier número: cómo va cada regla (ReglaDestacada y los bloques con
  `AvisoSombra`), lo que señalan hoy (reversión, Bollinger, niveles
  razonables — sacados del tablero), Lo que mide positivo, las ventas en pausa
  con sus tarjetas, las señales que dieron, Opiniones de la IA, el agente de
  IA, la lista de sus filas y los **interruptores de avisos de experimentos**
  (`AvisosExperimentos`, que antes estaban en el Barrido).
- **Historial** se queda solo con las señales de la app.
- El **Barrido** lleva la tarjeta-enlace y el **tablero completo** una tarjeta
  con «Ver Experimentos»; de las ventas en pausa solo queda una línea con
  cuántas hay.
- Las claves de pantalla son `experimentos.*` (13 idiomas): `exp.*` ya existía
  para exportar.
- `prueba-sombra.mjs` bloque 11 (en las dos apps) falla si un experimento
  vuelve al tablero, al Barrido o al Historial de la app.
- Curso: m0-1, m0-2, m11-2, h-asistente y h-razonables apuntan a «Historial →
  Experimentos», y sus videos se regrabaron en las dos apps con voz
  (`irAExperimentos` en `banco.mjs`).

---

# La comunidad: el muro y las opiniones (2026-12-12). En las dos apps

Néstor confirmó que el Asistente Nestor y «Buscar también en internet»
funcionan, y pidió: arrancar con el muro de la comunidad, un espacio de
sugerencias, recomendaciones, felicitaciones y reseñas para mostrar en la web,
y cambiar el nombre «Señales de la app». Decidió por `AskUserQuestion`:

| | eligió |
|---|---|
| el muro | **él aprueba todo antes de que se vea** |
| las opiniones | **nombre o seudónimo; el correo privado** |
| el nuevo nombre | **«Medición de la app»** |
| el calendario de pagos | **Google Calendar y mensaje aquí** (falta que dé la lista de pagos y fechas) |

```
src/lib/comunidad.js            filtro, límites, campos públicos      GEMELO
src/lib/useComunidad.js         muro, opiniones, opinionesPublicas    GEMELO
src/components/Comunidad.jsx    la pantalla                           GEMELO
src/components/EnlaceComunidad.jsx  la tarjeta del Barrido            GEMELO
src/components/OpinionesPublicas.jsx  «Lo que dicen los suscriptores» GEMELO
scripts/prueba-comunidad.mjs                                          GEMELO
```

Son **182 gemelos**. Se entra desde una tarjeta del Barrido
(`tab === 'comunidad'`); al administrador la tarjeta le dice cuántas
publicaciones esperan revisión.

- **`muro/{id}`**: nace `pendiente` y solo el administrador lo pasa a
  `aprobado` o `rechazado` (con motivo opcional que ve el autor). Las
  aprobadas las leen los miembros aprobados. Una sola colección para las dos
  apps, con `app`.
- **`opiniones/{id}`**: las lee el administrador y su autor (llevan el
  correo si lo dejó).
- **`opinionesPublicas/{id}`**: lo que sale en la web. **Lo lee cualquiera
  sin sesión y NUNCA lleva correo ni uid.** Las reglas exigen que la persona
  haya autorizado y que la firma y el texto sean los que escribió.
  Hoy sale en `curso.html`; cuando exista la página de venta, va ahí.

⚠️ **`revisarPublicacion` frena dirección (comprar/vender, buy/sell,
largo/corto) junto a un nivel o un precio, y los enlaces.** Hablar de comprar
sin niveles pasa: es análisis. No es la única defensa — todo lo revisa el
administrador —, sirve para explicar el motivo al momento.

⚠️ Solo escriben miembros aprobados: así no hace falta antispam. **Hay que
publicar las reglas de Firestore** o enviar dice «falta activar el permiso».

El nombre del Historial pasó a **«Medición de la app»** (botón, título,
comparación de reglas e interruptores de avisos, 13 idiomas). Los videos que
enseñan el botón viejo no se regrabaron.

---

# Argumento para la presentación: «No gano nada porque operes más» (2026-12-12)

Néstor pidió guardarlo para la presentación a los suscriptores:

> **No gano nada porque operes más: ningún bróker me paga por eso.**

Va al lado de lo que hacen muchas academias en español: son «gratis» si se
deposita en el bróker que recomiendan, porque cobran comisión por cada operación
del cliente. Aquí no hay ningún acuerdo con brókers, así que la plataforma no
tiene ningún interés en que el suscriptor opere de más. ⚠️ Solo se puede decir
mientras sea verdad: si algún día hay un acuerdo de afiliado con un bróker, esta
frase se quita.

Y queda decidido que la **plataforma completa (Swing + Intradía) trae 8
consultas diarias al Asistente** en vez de 5. Precios y nombre siguen sin
decidir: ver `notas/plan-herramientas-nuevas.md`, sección de precios del
2026-12-12.

---

# Los planes de suscripción, construidos (2026-12-15). En las dos apps

Precios decididos el 2026-12-14 (completa 24,99, una app 16,99, fundador
18,99 / 12,99, 14 días gratis) y, el 2026-12-15, que la prueba tenga **2
preguntas al día al Asistente y sin internet**. Lo que falta es el cobro: la
pasarela (Paddle contestó con una preocupación seria, ver
`notas/correo-paddle.md`).

```
src/lib/planes.js             qué abre cada plan y cuántas preguntas da   GEMELO
src/components/SinPlan.jsx    «tu plan no incluye esta app»               GEMELO
scripts/prueba-planes.mjs                                                 GEMELO
src/lib/useAuthUser.js        perfilEstado 'sinPlan'                       GEMELO
src/lib/useMembers.js         fijarPlan · darPrueba · fijarFundador        GEMELO
src/components/MiembrosTab.jsx   plan, «Prueba de 14 días», Fundador       GEMELO
src/components/QwenAnalizador.jsx  preguntas e internet según el plan     GEMELO
puente-qwen/worker.js         límites por plan y techo de pruebas         solo Swing
firestore.rules               `plan` y `fundador`, solo el administrador  GEMELO
scripts/lib/push-envio.mjs    avisos de experimentos solo con esa app     PRIMO
```

| plan (`users/{uid}.plan`) | abre | preguntas al día | internet |
|---|---|---:|---|
| `completa` (o SIN plan) | las dos | 8 | sí |
| `swing` / `intradia` | una | 5 | sí |
| `prueba` | las dos | 2 | **no** |

## Las decisiones que no hay que ablandar

⚠️ **UNA FICHA SIN `plan` ES LA COMPLETA.** Son los miembros de antes de los
planes: no se les quita nada. **PERO UN PLAN QUE NO SE RECONOCE NO ABRE NADA**
(`planDe` devuelve `null`): solo lo escribe el administrador, así que es un
error, y abrir de más regala el producto en silencio. Las reglas de Firestore
solo le dejan al administrador escribir uno de los cuatro.

⚠️ **LA PRUEBA SE DA CON SU BOTÓN, NUNCA CON LA LISTA**: «Prueba de 14 días»
aprueba, pone `plan: 'prueba'` y `venceEl` a 14 días desde hoy. Una prueba sin
fecha no se acabaría nunca. La cierra el mismo robot de vencimientos.

⚠️ **LAS PREGUNTAS DE PRUEBA GASTAN DE SU PROPIO TECHO** (`p:` en el KV, 100
al día, unos 35 centavos), nunca del de la cuenta (`t:`, 400): 500 personas
probando no pueden dejar sin Asistente a quien paga. Con internet marcado, el
puente contesta `sinInternetPrueba` en vez de responder sin internet a
escondidas.

⚠️ **LAS CIFRAS DE PREGUNTAS ESTÁN DOS VECES** (`PLANES` de `planes.js` y
`PLANES_PUENTE` del puente, que no puede importar nada). `prueba-qwen.mjs`
falla si se separan.

⚠️ **El fundador es solo una marca** (`fundador: true`, tope 100 en la
pantalla). Cobrarle su precio lo hará la pasarela.

## ⚠️ Lo que tiene que hacer Néstor para que funcione

1. **Pegar otra vez `puente-qwen/worker.js` en Cloudflare.** Sin eso, el puente
   sigue dando 5 preguntas a todos y no conoce la prueba.
2. **Publicar las reglas de Firestore** (Actions → «Publicar las reglas de
   Firestore», casilla «aplicar»). Sin eso, elegir un plan o marcar fundador
   dice «no hay permiso».
3. Antes de abrir las pruebas al público: **subir el tope de la llave
   `puente-cloudflare` en OpenRouter** (hoy 3 USD/mes).

📌 Cuánto cuestan 500 personas en 14 días de prueba (calculado el 2026-12-15):
~12 USD de uso normal y ~50 USD como mucho con los techos de antes; con 2
preguntas, sin internet y techo propio, el peor caso de la prueba baja a ~15.
Los precios de Twelve Data no suben con más gente: el programa los baja una vez.

---

# Número de suscriptor, cuántos hay, soporte y prueba de 7 días (2026-12-15). En las dos apps

Néstor pidió las cuatro el mismo día y eligió por `AskUserQuestion`.

## La prueba baja a 7 días; los fundadores, una semana más

`DIAS_PRUEBA = 7` (eran 14): la mitad de gasto si entran muchos a probar, y
cinco días de mercado bastan para ver si la app sirve en la rutina. Los
fundadores reciben `DIAS_EXTRA_FUNDADOR = 7` días al marcarlos, **una sola
vez** (`semanaExtra: true`; quitar y poner la marca no da otra). Se suma desde
la fecha que ya tenía si no venció, así que da igual marcarlo antes o después
del primer pago.

## El número de suscriptor (NF0001, NS0001, NI0001)

- **NF** plataforma completa, **NS** Swing, **NI** Intradía, cada serie con su
  contador por orden de llegada (`contadores/suscriptores`).
- **Se da al pagar**: la primera vez que el administrador elige un plan de pago
  en Miembros (`fijarPlan`, dentro de una transacción con el contador: dos
  clics no pueden dar el mismo número). La prueba gratis no da número y el
  administrador tampoco recibe.
- **Es suyo para siempre**: si cambia de plan o se le vence y vuelve, lo
  conserva. Las reglas de Firestore impiden cambiarlo una vez puesto, y exigen
  la forma `^N[FSI][0-9]{4,}$`.
- ⚠️ La lista de planes mira `u.plan` y no `planDe(u)`: una ficha sin plan
  cuenta como la completa, pero si la lista ya la enseñara elegida, volver a
  elegirla no haría nada y esa persona no recibiría nunca su número. Lo vio la
  captura del navegador.

## Cuántos hay (arriba de Miembros)

`contarMiembros` (planes.js): **activos** = aprobados, con plan de pago (o sin
plan, que es la completa) y con la fecha sin pasar más allá del día de gracia;
**prueba**, **pendientes** e **inactivos** (vencidos o retirados) aparte; un
plan que no se reconoce, aparte; el administrador no cuenta.

## El soporte, las dos cosas

**Dentro de la app** (`soporte.js`, `useSoporte.js`, `Soporte.jsx`,
`EnlaceSoporte.jsx`, `AyudaSoporte.jsx`, todos GEMELOS):
- `soporte/{uid}` (la ficha de la conversación) y `soporte/{uid}/mensajes`.
  Una sola bandeja para las dos apps.
- Camino desde el Barrido (tarjeta) y desde las pantallas de **pendiente** y
  **sin plan**: quien está ahí es quien más necesita escribir. Lo puede usar
  cualquiera con sesión; a los retirados la app les cierra la sesión, y para
  ellos está el correo.
- El administrador ve la bandeja (las que esperan arriba, con el número de
  suscriptor y el correo), contesta o marca «atendida». Miembros avisa arriba
  de cuántas esperan.
- **Avisos al celular** en `mandar-avisos.mjs` (cada 15 min,
  `lib/soporte-avisos.mjs`): al administrador cuando alguien escribe, a la
  persona cuando contesta. **Se marca antes de mandar** y sin aparato no se
  marca. Si la persona ya leyó la respuesta en la app, la propia app apaga el
  aviso. ⚠️ Un pendiente no puede activar avisos (`pushSubs` pide estar
  aprobado): ve la respuesta al volver a abrir.
- El mensaje y la ficha se escriben juntos (`writeBatch`). Un mensaje no se
  cambia nunca. Nadie escribe haciéndose pasar por el otro.
- `HORAS_RESPUESTA = 24` es la promesa que lee la pantalla.

**El correo** lo crea Néstor (Gmail nuevo solo para soporte). ⚠️
`CORREO_SOPORTE` está VACÍO hasta que lo diga: mientras esté vacío la pantalla
no lo nombra.

De paso: el `?tab=` de los avisos al celular no lo leía nadie (abrían siempre
el Barrido). Ahora `tabInicial()` lo lee para `avisos`, `soporte` y `admin`.

⚠️ **Hay que publicar las reglas de Firestore** después de fusionar, o el
soporte y el número dicen «falta activar el permiso».

## Stripe y Lemon Squeezy: no sirven (2026-12-15)

Lemon Squeezy cierra (31-03-2027) y la sustituye Stripe Managed Payments, que
**solo acepta negocios con sede en EE. UU., Canadá, Europa, Australia, Hong
Kong, Japón y Singapur**. Stripe ni siquiera está disponible para negocios de
Colombia. Solo con una empresa en EE. UU. (Stripe Atlas), con su coste y sus
impuestos. No se les escribió.

---

# Videos de Experimentos, Comunidad y Soporte, y plataformas de pago (2026-12-15). En las dos apps

Néstor: «debes hacer los videos de lo último que hemos hecho» y «busca e
investiga plataformas como las de Paddle que nos permitan ofrecer nuestras apps
sin esas restricciones».

## Los tres videos

`h-experimentos`, `h-comunidad` y `h-soporte` en `herramientas.js` (gemelo) y
`escenas-herramientas.mjs` (gemelo), con voz Studio-B en las dos apps.

- **El banco de grabación dobla ahora `useComunidad` y `useSoporte`**
  (`dobles.js`, `vite.config.js`). En memoria, y **sin publicaciones ni
  opiniones de otros miembros**: inventarlas sería fabricar testimonios. Lo que
  escribe el usuario de ejemplo pasa por las mismas revisiones de la app
  (`revisarPublicacion`, `revisarOpinion`, `revisarMensaje`), así que el video
  enseña el freno de verdad a «Compro EUR/USD en 1.1650 con stop…».
- **La respuesta del soporte es de EJEMPLO** (`window.__respuestaDeEjemplo`) y
  el rótulo lo dice.
- El texto de la ficha del soporte lee `HORAS_RESPUESTA`.
- ⚠️ **Dos grabaciones a la vez con la MISMA carpeta de datos chocan**:
  `grabar.mjs` usa `<datos>/../grabando-<id>` y la segunda borra la de la
  primera (pasó; se regrabó). Grabar una app detrás de la otra, o con carpetas
  de datos distintas.
- 21 frases nuevas de voz, ~2.200 caracteres de Google.

## Plataformas de pago

Todo en `notas/plataformas-de-pago.md`. Resumen: **FastSpring** (no nombra el
trading; acepta Colombia), **Creem** (lo restringe, no lo prohíbe: pide método
publicado y registro con fecha que no se pueda editar, que estas apps ya
tienen) y **Whop** (no lo prohíbe; paga a Colombia; los impuestos son del
vendedor). Prohíben las señales: Paddle, Dodo, Polar, Kelviq, Onflay, Waffo,
Ruba, Fungies. ⚠️ Antes de escribirles hace falta un **dominio propio** (Creem
no acepta `github.io`).

---

# El aviso que se acepta al entrar (2026-12-16). En las dos apps

Lo único que valía de la lista de pagos que trajo Néstor (ver
`notas/plataformas-de-pago.md`, la sección del 2026-12-15): que el aviso de que
esto no es asesoría financiera ni una señal para copiar se ACEPTE con una
casilla, y no solo se lea.

```
src/lib/aceptacion.js         VERSION_AVISO, PUNTOS_AVISO, avisoAceptado     GEMELO
src/lib/useAceptarAviso.js    guarda users/{uid}.aviso                         GEMELO
src/components/AceptarAviso.jsx  la pantalla                                   GEMELO
scripts/prueba-aceptacion.mjs                                                  GEMELO
```

- Sale a todo miembro **aprobado** que no lo haya aceptado, ANTES que el
  recorrido de bienvenida. **No se puede saltar**: ni «Saltar», ni Escape. Las
  dos salidas son aceptar o cerrar sesión. El botón está apagado hasta marcar la
  casilla.
- **Se guarda en la ficha, no en el teléfono** (`aviso: { version, el }`), con
  la hora del SERVIDOR: las reglas solo aceptan `aviso.el == request.time`. Vale
  en cualquier aparato y es un registro que se puede enseñar. La pestaña
  Miembros dice la fecha en que cada uno lo aceptó (o «No ha aceptado»).
- **Lleva versión.** Si el texto cambia en algo que importa, se sube
  `VERSION_AVISO` y se vuelve a pedir a todos. Cambiar el texto sin subirla
  dejaría a la gente «aceptando» algo que no leyó.
- Seis puntos: información y no asesoría · los experimentos no son señales
  «mientras» no pasen su listón (el 150 se lee de `sombra.js`; nunca «cuando») ·
  no está conectada a ningún bróker ni maneja dinero · riesgo alto · el
  Asistente es una IA y puede equivocarse · las decisiones son tuyas.
- ⚠️ **Si guardar falla por falta de permiso** (reglas sin publicar), deja
  entrar SOLO esa vez y lo vuelve a pedir: dejar fuera a todos por una regla sin
  publicar sería peor.
- Los videos lo dan por aceptado (`dobles.js`); si no, taparía la pantalla.
- ⚠️ **Hay que publicar las reglas de Firestore** después de fusionar.

📌 Lo que NO se hizo de esa lista, y por qué: «cambiar las palabras» para que el
revisor de pagos no vea lo que enseña la app (si lo descubre, cierra la cuenta y
retiene el dinero), y lo de las tiendas de Apple y Google (las apps no están ahí).

---

# Ejercicios del curso con los datos de hoy (2026-12-16). En las dos apps

Lo eligió Néstor de la lista de pendientes. Era la recomendación de la otra IA
que faltaba: «con los datos actuales del par X, ¿dónde colocarías tu stop
basado en el ATR? Ingrésalo aquí».

```
src/lib/ejercicios.js             las cuentas y los cuatro ejercicios   GEMELO
src/components/EjercicioCurso.jsx la tarjeta, dentro de la lección      GEMELO
scripts/prueba-ejercicios.mjs                                           GEMELO
```

Son **198 gemelos**. Cuatro lecciones llevan un ejercicio, después de «Hazlo
tú»: la persona elige un par, ve sus números de hoy, escribe la cuenta y la app
le dice si le salió y cómo se hace.

| lección | pregunta |
|---|---|
| m5-2 (RSI y ATR) | a cuántos pips queda un Stop-loss de 1,5 ATR |
| m2-3 (el lote) | qué lote arriesga su % con ese Stop-loss |
| m6-3 (el coste) | qué % del Stop-loss se lleva el spread |
| m11-1 (acertar ≠ ganar) | qué acierto hace falta para no perder |

- **Las cuentas son las de la app**: el método «a cada lado» del Analizador
  (`ATR_REVERSION`/`ATR_STOP`), `calcularLote`, la foto del puente (si tiene
  ≤ `EDAD_MAX_MT5_MIN`) o la tabla del banco de pruebas, y
  `aciertoDeEquilibrio` del laboratorio.
- **Sin dirección, sin nota y sin guardar nada.** El botón «Llevar EUR/USD al
  Analizador» lleva el par con `lado: null`; allí se elige la dirección y se
  puede practicar sin dinero.
- **El lote usa el perfil de la persona**, en su moneda; sin perfil, uno de
  ejemplo de **5.000 USD al 1 %**. ⚠️ No el de la lección (1.000): con 1.000 y
  un Stop-loss normal de swing (~100 pips) el lote sale por debajo de 0,01 y
  el ejercicio arrancaba siempre en el caso raro. Lo vio el navegador.
- Sin datos (la página web del curso, o mientras cargan) no se inventa nada:
  dice que el ejercicio se hace dentro de la app.
- 📌 En árabe los rótulos traducidos van con `dir="auto"`: la lección va entera
  de izquierda a derecha (su contenido es español) y la puntuación saltaba.

---

# Entrar con Google y el correo confirmado (2026-12-16). En las dos apps

Paso 2 del plan de seguridad que eligió Néstor («opción A y lo de Google»).
Correo y clave se quedan; Google va arriba porque trae el correo CONFIRMADO.

```
src/lib/useAuthUser.js        ingresarConGoogle · reenviarConfirmacion · comprobarConfirmacion   GEMELO
src/lib/cuentaGoogle.js       el nombre de la ficha (nunca vacío, ≤ 80)                         GEMELO (nuevo)
src/components/Auth.jsx       botón «Entrar con Google», antes de correo y clave                GEMELO
src/components/Pendiente.jsx  «Confirma tu correo»: ya lo confirmé · volver a mandar            GEMELO
src/components/MiembrosTab.jsx «Correo confirmado / sin confirmar» en cada miembro              GEMELO
scripts/prueba-google.mjs                                                                         GEMELO (nuevo)
firestore.rules               + `correoConfirmado`                                               GEMELO
```

- **Ventana emergente, no redirección**: la app vive en github.io y el inicio
  de sesión en firebaseapp.com; la redirección entre dominios la bloquean los
  navegadores de hoy.
- **`preparando`**: Firebase avisa de la sesión ANTES de que exista la ficha,
  y sin ficha la persona salía «retirada» y App.jsx le cerraba la sesión. Con
  Google pasaba siempre la primera vez (y podía pasar al inscribirse).
- **Si la ficha ya existe no se toca** (tampoco una retirada).
- **`correoConfirmado` solo vale `true` y solo si el token lo dice**
  (`request.auth.token.email_verified`), al crear y al cambiar. No es una
  puerta: Miembros lo enseña y el administrador decide al aprobar.
- Con correo y clave se manda el enlace al inscribirse; la pantalla de espera
  deja reenviarlo y comprobarlo (pide un token nuevo: el viejo no lo dice).
- ⚠️ **Lo tiene que hacer Néstor en Firebase**: activar el proveedor Google y
  comprobar que `nestor-forex.github.io` está en los dominios autorizados. Sin
  eso el botón dice «Entrar con Google todavía no está activado».
- ⚠️ **Pendiente, a propósito:** `esAdmin()` de las reglas sigue mirando solo
  el correo. Cuando Néstor entre una vez con Google, su correo quedará
  confirmado y se le puede añadir `email_verified == true`. Antes no: si su
  cuenta de clave no está confirmada, se quedaría fuera de su propia app.

---

# La caja fuerte A: el curso de pago, cerrado (2026-12-18). En las dos apps

Néstor eligió la opción A («proteger el curso»). Ya no hay opción C.

```
nestor-forex-curso (PRIVADO)   curso/pago.js · videos/swing/ · videos/intradia/
src/lib/curso/base.js          lo que comparten las lecciones (números, cuentas)   GEMELO
src/lib/curso/es.js            índice + las 16 gratis enteras + las 22 de pago SOLO con título   GEMELO
src/lib/useLeccionesPago.js    lee Firestore curso/{app}                            GEMELO
src/lib/videoCerrado.js        getDownloadURL de Storage curso/{app}/videos/        GEMELO
scripts/evaluar-curso.mjs      evalúa pago.js con el código de CADA app             GEMELO
scripts/publicar-curso.mjs     sube a Firestore y Storage                           solo Swing
.github/workflows/curso-cerrado.yml   «Publicar el curso cerrado», a mano            solo Swing
storage.rules                  los videos: solo aprobados o el administrador         solo Swing
```

- **Gratis** = los módulos 0 y 2 enteros y la primera lección de cada uno de los
  demás (`GRATIS`, 16). Su texto y sus videos siguen públicos.
- **De pago** = las otras 22 lecciones y TODOS los videos de herramientas. En la
  app solo queda el título; el cuerpo lo lee un miembro aprobado de Firestore y
  los videos de Storage (`getDownloadURL`, sin CORS).
- **El publicador** copia `pago.js` a `app/src/lib/curso/pago.js` de cada app
  (bloqueado en `.gitignore`), corre `prueba-curso.mjs` con él y sube.
  ⚠️ Los registros de un repositorio público los ve cualquiera: ningún paso
  imprime texto de una lección.
- Se comprobó que las 16 gratis + las 22 de pago dan **exactamente** las 38
  lecciones de antes, en las dos apps.
- `prueba-curso.mjs` sin `pago.js` comprueba solo las gratis y lo dice; con él,
  todo. Falla si una de pago vuelve a traer cuerpo, si una gratis lo pierde, o
  si un video cerrado vuelve a `public/curso/videos/`.

⚠️ **AL REGRABAR UN VIDEO CERRADO** (`grabar.mjs` lo deja en
`public/curso/videos/`): moverlo a `nestor-forex-curso/videos/<app>/` y volver a
publicar. La prueba falla mientras esté en la carpeta pública.

⚠️ **NO SE REESCRIBIÓ EL HISTORIAL.** Las 253 solicitudes de Swing y las 177 de
Intradía guardan su propia copia de los archivos viejos, y esas no se borran
desde la cuenta. Así que lo publicado hasta el 2026-12-18 sigue ahí; la caja
protege lo que venga desde ahora (lecciones nuevas o corregidas, videos
regrabados).

⚠️ **Pendiente, a propósito:** los rótulos de los videos (`scripts/videos/`,
`voz/textos.json`) siguen en los repositorios públicos.

## Lo que tiene que hacer Néstor (una vez)

1. Activar **Storage** en la consola de Firebase si no está.
2. Crear la llave de GitHub **`CURSO_TOKEN`** (solo lectura del repositorio
   privado) y guardarla como secreto en el repositorio de Swing.
3. Publicar las reglas (Actions → «Publicar las reglas de Firestore», con
   «aplicar»): ahora publica también las de Storage.
4. Lanzar «Publicar el curso cerrado» con «aplicar».

Hasta el paso 4, las lecciones de pago dicen «todavía no está publicada».

## ✅ Publicada y comprobada (2026-12-18)

Fusionados #254 (Swing) y #178 (Intradía), reglas de Firestore y de Storage
publicadas, y «Publicar el curso cerrado» corrido: 22 lecciones por app en
Firestore, 104 videos de Swing y 98 de Intradía en Storage.

Comprobado desde fuera, con cuentas de prueba creadas y borradas en el momento:
una cuenta sin aprobar recibe 403 en las lecciones y en los videos (con sesión,
sin sesión y entrando directo a `storage.googleapis.com`); una cuenta APROBADA
lee las 22 lecciones y baja los videos de las dos apps.

⚠️⚠️ **LA REGLA DE STORAGE NECESITA UN PERMISO DE GOOGLE QUE NO SE PONE SOLO.**
Lee la ficha de Firestore (`firestore.get`), y para eso Google exige que el
agente de Storage tenga el rol «Firebase Rules Firestore Service Agent».
Publicándola por la API (como hace `publicar-reglas.mjs`) ese rol NO se da, y
el fallo es silencioso: **el administrador sí ve los videos** (entra por la
condición de su correo, que va antes y no llega a mirar Firestore) y **los
suscriptores reciben «Permission denied»**. Se arregló con el botón «Corregir
problema» de la franja roja en Firebase → Storage → Reglas. Tardó ~1 minuto en
propagarse. En el buscador de roles de IAM ese rol NO aparece (Google esconde
los de agente de servicio). **Probar SIEMPRE con una cuenta que no sea la del
administrador.**

📌 **Una cuenta de prueba sin `creado` no sale en Miembros.** La lista se pide
con `orderBy('creado')`, y Firestore deja fuera los documentos sin ese campo.
Una ficha de prueba hay que crearla con `creado` = hora del servidor
(`documents:commit` con `setToServerValue: REQUEST_TIME`). Quedó una ficha
huérfana así (pendiente, sin plan, sin cuenta), invisible e inofensiva.

# Los rótulos de los videos de pago, también cerrados (2026-12-18). En las dos apps

Lo que dice cada rótulo ES el contenido del video, así que la caja fuerte A no
estaba completa mientras siguiera en los repositorios públicos.

- **`grabar.mjs` (PRIMO) solo lleva las 16 escenas gratis.** Las 22 de pago
  están en el privado (`videos-escenas/<app>/escenas-pago.mjs`) y las 30 de
  herramientas en `videos-escenas/escenas-herramientas-pago.mjs`.
  `grabar.mjs` las carga **solo si se copiaron** a `app/scripts/videos/` (en
  `.gitignore`); sin ellas graba solo las gratis y lo avisa.
- **`escenas-comun.mjs` (PRIMO, nuevo):** las funciones que leen la pantalla,
  sacadas de `grabar.mjs`. **`escenas-herramientas.mjs` (GEMELO) se queda solo
  con las funciones.** Las escenas de pago importan de esos dos; no hay ciclo de
  módulos.
- **`voz/textos.json` y los audios se fueron al privado** (`voz/`), uno solo
  para las dos apps. El workflow «Generar la voz de los videos» ahora los trae
  de ahí y los devuelve ahí con el secreto **`CURSO_VOZ_TOKEN`** (lectura y
  escritura solo sobre `nestor-forex-curso`). Sin ese secreto falla diciéndolo.
- ⚠️ **El registro de ese workflow imprimía el texto de cada rótulo** (y el
  repositorio es público). Ahora imprime solo el id y el largo.
- `prueba-curso.mjs` falla si una escena de pago vuelve a `grabar.mjs`, si
  `escenas-herramientas.mjs` vuelve a llevar escenas, si falta una línea del
  `.gitignore` o si un `sintetizar` vuelve a imprimir el texto.
- Comprobado que el contenido se conservó línea por línea (lo de antes = gratis
  + pago, en las dos apps).

⚠️ **Igual que con las lecciones, no se reescribió el historial:** lo publicado
antes del 2026-12-18 sigue en los commits viejos. Esto protege lo que venga.

## `esAdmin()` exige el correo confirmado (2026-12-18)

Néstor entró con «Entrar con Google» con el correo de administrador, así que su
token trae `email_verified: true`. Desde ahora las reglas de Firestore
(`esAdmin()`) y de Storage piden el correo **y** que esté confirmado:
registrar ese correo con otra clave sin verificarlo ya no da nada.
`prueba-reglas.mjs` (bloque 8) lo vigila. ⚠️ Si algún día el administrador
cambia de correo, el nuevo tiene que estar confirmado antes de cambiar las
reglas, o se queda fuera de su propia app.

---

# La página web de venta, primera versión (2026-12-19). En `web/`

Néstor trajo el brief v4 de Cowork (12 bloques, textos, precios, colores) y
pidió la página con Astro y Tailwind. Vive en **`web/`, aparte de las apps**:
no comparte build ni despliegue, y **no se publica** hasta tener dominio.

- `src/i18n/es.ts` tiene los textos; `src/datos.ts` **importa** del código de
  las apps los días de prueba, las preguntas al Asistente, las 38 lecciones y
  13 módulos, las 16 gratis, el listón de 150 y el margen (`margen(15)` = ±25).
  Precios y direcciones van escritos ahí, una sola vez.
- `npm run build` corre `scripts/revisar-textos.mjs` sobre el HTML construido:
  falla si aparece «señal», el bróker (en base64), una empresa de IA, una
  promesa de ganancias, si una página pierde la franja de riesgo fija, si la
  franja tiene un botón, o si aparece una `<img>` sin revisar.
- **Correcciones al brief, a propósito:** el subtítulo decía «Sin señales para
  copiar» (la palabra prohibida); «hoy no son rentables» pasó a «ninguna ha
  demostrado ser rentable»; la privacidad dice que el desarrollador puede
  acceder técnicamente (el brief decía «nadie más», y no es cierto); el
  reembolso de 1 hora va con la aceptación expresa del inicio inmediato
  (art. 47 num. 1, Ley 1480) y sin quitar la garantía ni la reversión del pago.
- **Falta:** capturas reales (hoy son ilustraciones marcadas como tales), los
  datos del responsable (NIT, dirección) en Términos y Privacidad, revisión de
  un abogado, el correo de soporte y el dominio.

## La página web, segunda versión (2026-12-19)

Néstor vio la primera «pobre, aburrida, con poco contenido». La segunda:

- **Capturas reales** de las dos apps (`web/public/capturas/*.webp`), sacadas
  con el banco de grabación (datos del día, usuario de ejemplo). Solo entran
  las de la lista `REVISADAS` de `revisar-textos.mjs`: sin el bróker, sin el
  correo de nadie y **sin listas de pares con dirección** (el Barrido y las
  operaciones abiertas de Experimentos se dejaron fuera a propósito).
- Cada herramienta con **lo que NO te dice**, la tabla de lo que se revisa
  cada día, la comparación (con la de TradingView fechada y enlazada, y las
  filas donde ellos son mejores), cuatro cosas que se comprueban en un
  minuto, dos errores contados con fecha y el curso módulo por módulo. Sale
  del material «para suscriptores» de esta memoria.
- **Contador de plazas de fundador**: `resolver-practica.mjs` escribe
  `publico/fundadores` (`tomadas`, `max`, `el`) con `contarFundadores`, el
  mismo de Miembros, cada 15 minutos. Lo lee cualquiera sin sesión (regla
  nueva). La web lo pide por REST y, si no responde, no enseña ningún número.
  ⚠️ Hay que **publicar las reglas** para que la web pueda leerlo.
- Vista previa para Néstor como Artifact privado:
  https://claude.ai/artifact/T24Ut8gvti4TPDPLinJLDM — se rehace con
  `dist/` (CSS en línea, rutas relativas). En el Artifact el contador no
  sale (no deja pedir a Firestore): es lo esperado.
- De paso: «Son los de los de una cuenta…» en el texto del spread, repetido
  en es, it, pt, de y ar de las dos apps. Corregido.
- ⚠️ **Los números de Intradía de `web/src/datos.ts` van a mano** (otro
  repositorio); `revisar-textos.mjs` los compara con su `marketCalc.js` si el
  clon está al lado.

---

# La prueba gratis abre 22 lecciones, no las 38 (2026-12-19). En las dos apps

Néstor: «deja el curso con las clases necesarias para que quien lo pruebe
compruebe que de verdad ahorra mucho tiempo para operar, además que el
principiante tiene la oportunidad de aprender y los medianos o expertos tengan
una herramienta de calidad que ellos mismos pueden comprobar».

- `curso.js` (GEMELO): `PRUEBA_EXTRA` = m1-2, m3-2 (principiante), m4-4, m9-2
  (ahorro de tiempo), m11-2, m11-3 (que el experto lo compruebe). Con las 16
  gratis, `EN_PRUEBA` = 22. **Todos los videos de herramientas** se abren en
  la prueba (`videoDePrueba`: `h-*` o una de esas seis).
- Firebase, en dos sitios: `cursoPrueba/{app}` (las 6) y
  `cursoPrueba/{app}/videos/` (las 6 y las herramientas) los lee cualquier
  aprobado; `curso/{app}` (las otras 16) y `curso/{app}/videos/` piden **un
  plan de pago** (`tienePlanDePago` en las reglas; sin `plan` = completa; la
  prueba y un plan desconocido, no).
- La app no pide lo que no puede leer: en prueba, una lección cerrada dice
  «se abre al suscribirte» y la lista la marca «Al suscribirte».
- ⚠️ **Después de fusionar, en este orden:** «Publicar el curso cerrado» (con
  «aplicar»: crea `cursoPrueba` y sube allí los videos) y enseguida «Publicar
  las reglas de Firestore». Al revés, las seis lecciones dirían «no está
  publicada» un rato. Las copias viejas de esos videos en `curso/` se quedan:
  no estorban.
- El banco de grabación acepta `?plan=prueba`.

---

# Opinar con regalo, votaciones de mejoras y el puente en la web (2026-12-24). En las dos apps

Néstor pidió cuatro cosas para la página web y las apps. Decidió por `AskUserQuestion` y después afinó la votación.

**Página web (`web/`, sin publicar):**
- dice que las apps ahorran **más de una hora** al día, con la aclaración de que es una estimación nuestra;
- sección del **puente**: qué es, su horario (hora de Colombia: lunes a jueves 5:00 a. m.–7:00 p. m., viernes hasta las 4:00 p. m.), cuándo abre y cierra el mercado, y la tabla contra Twelve Data. ⚠️ Al segundo llegan **el precio y el spread**; el análisis sale siempre de las velas;
- sección **«¿No entiendes algo? Pregúntale al Asistente Nestor»**;
- **«Tu voz»**: las reglas de las mejoras, cómo se vota, las opiniones publicadas con sus estrellas y el **promedio de TODAS las calificaciones** (`publico/calificaciones`, lo escribe el robot);
- **opinar con Google desde la web** (`OpinarWeb.astro`): escribe en la misma colección `opiniones` con las mismas cuentas de `comunidad.js`. Firebase solo se baja al pulsar el botón. ⚠️ Necesita el dominio en Firebase → Authentication → Authorized domains.

**Las reglas de las mejoras (Néstor, 2026-12-24):**
- lo que **no cuesta dinero** llega a todos sin pagar más, y no se vota;
- un **complemento** (se puede dar a cada uno) lo tiene y lo paga solo quien lo quiere: votar «La quiero» es apuntarse, y el administrador se lo activa;
- ⚠️ **ninguna mejora le sube la mensualidad a quien no la pide** (Néstor, 2026-12-24: «no quiero que nadie se retire así no esté de acuerdo»). Nadie tiene que irse por quedar en el lado que perdió una votación. La frase general de que se puede cancelar cuando se quiera sí se queda (la da la ley, Ley 1480), pero nunca unida a «no estar de acuerdo»;
- un **complemento** se hace solo si lo piden al menos `minimo` personas, para cubrir su costo; si no se llega, no se hace y nadie paga nada;
- una mejora **general** (cambia lo que ven todos) nunca le sube el precio a quien ya está suscrito: la paga el desarrollador, o solo la pagan quienes entren después (los de hoy conservan su precio), o se espera a tener suficientes suscriptores (`FORMAS_PAGO`). Su votación decide **qué se hace primero**, no quién paga;
- los **fundadores** reciben todas las mejoras; el aumento, mínimo, solo se les cobra si lo aceptan;
- se dice qué hace y qué NO hace cada mejora; nunca se promete que haga ganar.

**Las votaciones** (`votaciones.js`, `useVotaciones.js`, `Votaciones.jsx`, `prueba-votaciones.mjs`, GEMELOS), dentro de Comunidad:
- las abre y las cierra solo el administrador;
- votan los planes de pago, fundadores incluidos; quien está en la prueba la ve y no vota;
- cada uno vota una vez y puede cambiar mientras esté abierta;
- se ven los totales, nunca quién votó; solo el administrador ve quién quiere un complemento;
- al abrir una votación les llega un aviso al celular a quienes votan (`votaciones-avisos.mjs`, dentro de `mandar-avisos.mjs`). Se marca antes de mandar.

**Opinar con regalo:**
- la calificación vale en cualquier tipo de opinión;
- quien está en la prueba y deja una opinión con calificación recibe **2 días más, una vez**, sea buena o mala (`bonosPorOpinion` en `comunidad.js`);
- los da `scripts/bono-opinion.mjs` cada 15 minutos, solo en Swing. Escribe `venceEl` y la marca `bonoOpinion` en una sola escritura;
- la web dice que hay opiniones de personas que recibieron ese regalo.

⚠️ **Hay que publicar las reglas de Firestore** después de fusionar: votaciones, `publico/calificaciones`.

---

# Dominio, correo y Términos (2026-12-24)

Néstor pidió el paso a paso del dominio, si el correo de soporte va con él, y
una propuesta completa de Términos y Privacidad.

- **`notas/dominio-y-correo.md`**: dominio en Cloudflare Registrar (`.com` a
  11,17 USD/año), correo en Zoho Mail gratis (o Google Workspace), la web en
  Cloudflare Workers con archivos estáticos (`web/wrangler.jsonc`, carpeta raíz
  `web`, `npm run build`, `npx wrangler deploy`). Las apps se quedan en
  github.io. ⚠️ La web NO se conecta al dominio hasta tener los datos del
  responsable en los Términos (art. 50 de la Ley 1480).
- **`notas/terminos-y-privacidad-propuesta.md`**: los dos textos completos y lo
  que hay que construir para que sean verdad. Lo esencial de la investigación:
  - Ley 2439 de 2024 + sentencia C-192 de 2026: quejas con **número de
    radicado, fecha y hora**; devoluciones en **15 días calendario**.
  - Art. 50 Ley 1480: publicar nombre, NIT, dirección de notificación,
    teléfono y correo, y un enlace a la SIC visible en toda la página.
  - Estados Unidos está en la lista de la SIC (Circular 005 de 2017); para el
    proveedor del modelo de IA se pide autorización expresa.
  - Una persona natural no inscribe sus bases en el RNBD (Decreto 090 de 2018).
  - ⚠️ **Superfinanciera:** enseñar análisis no requiere certificación, pero una
    persona natural **no puede promocionar forex** ni brókers del exterior.
    Las apps no lo hacen; lo que más se parece a una recomendación es la
    «opinión de la IA» con dirección, y eso lo tiene que mirar el abogado.
  - Ley 2300 de 2023: publicidad solo L-V 7-19 h y sábados 8-15 h.
- Nada está publicado ni cambiado en las apps: son propuestas.

## ✅ Dominio y correo, hechos (2026-12-24)

`nestorforexdesk.com` comprado en Cloudflare y `soporte@nestorforexdesk.com`
funcionando (alias en Zoho Mail, probado en las dos direcciones). Ya sale en
las dos apps (`CORREO_SOPORTE` de `soporte.js`, gemelo) y en la web
(`datos.ts`); `revisar-textos.mjs` falla si los dos se separan. Detalle y lo
que falta (DMARC, verificación en dos pasos de Zoho): `notas/dominio-y-correo.md`.
⚠️ La web todavía NO se conecta al dominio: faltan los datos del responsable
en los Términos.

---

# La guía gratis en PDF: «Cómo calcular el lote para no vaciar tu cuenta» (2026-12-24)

El «imán de clientes» que aprobó Néstor. `web/guia/hacer-guia-lote.mjs` la
arma y `npm run guia` (desde `web/`) la deja en `web/guia/guia-lote.pdf`, 9
páginas A4: el ejemplo de acertar más y perder, los cuatro pasos (riesgo, pips
del Stop-loss, valor del pip, la fórmula), el lote mínimo y el redondeo, R/B y
el freno del día, una hoja de trabajo para imprimir, lo que NO dice y el aviso
de riesgo.

- **Los números salen del código de las apps** (`calcularLote`, `LOTE_MINIMO`,
  `aciertoDeEquilibrio`, los frenos sugeridos de `perfilRiesgo.js`,
  `ACIERTOS_LOTE` de la lección m2-3, `DIAS_PRUEBA`, `CORREO_SOPORTE`). Solo
  hay dos precios inventados (USD/JPY y el euro), rotulados como ejemplo.
- **Pasa por la misma lista de palabras prohibidas que la web**, que ahora vive
  en `web/scripts/prohibidas.mjs`. Si aparece una, no se hace el PDF.
- No dice hacia dónde operar ni qué par elegir. Nombra el dominio y el correo
  de soporte, así que **no se reparte hasta que la web esté publicada** con el
  formulario que la entrega a cambio del correo (todavía no existe).

## La guía, también en el Curso de las dos apps (2026-12-24)

Néstor: «si no me genera gastos ponlo en el curso». No cuesta nada: es un
archivo estático de GitHub Pages (`app/public/curso/guia-lote.pdf` en cada
repositorio, ~200 KB) y el service worker no lo guarda en caché.

- Tarjeta «Guía gratis…» con el botón «Descargar la guía (PDF)» en la lista del
  curso (teléfono y web) y dentro de la lección m2-3 (el lote), después de
  «Hazlo tú». `URL_GUIA` y `LECCION_GUIA` en `curso.js` (gemelo); `GuiaPDF` en
  `Curso.jsx` (gemelo). Textos `curso.guia*` en los 13 idiomas; el PDF va en
  español y la tarjeta lo dice.
- `npm run guia` (en `web/`) copia el PDF a las DOS apps si el clon de
  Intradía está al lado. `prueba-curso.mjs` (bloque 11) exige que exista en
  ESTA app y que sea igual al de `web/guia/` cuando está a mano.
- ⚠️ El PDF nombra `nestorforexdesk.com`, que todavía no tiene página. Néstor
  decidió ponerla igual en las apps; en la web sigue esperando al formulario.

## Las plazas de fundador: el contador y los precios normales solos (2026-12-24)

Néstor: «en la página debe verse el número de cuántos fundadores van y al llegar
al total… la información de que ya alcanzó el número promocional… y deben verse
automáticamente los precios reales». Y en las apps, solo en Miembros.

- **Web:** el contador dice «Van N de 100 fundadores · quedan M plazas». Con las
  plazas llenas (`tomadas >= max`) la página cambia SOLA: «100 de 100
  fundadores», «Se alcanzó el número promocional de fundadores…», el precio
  normal en las tarjetas y otra frase arriba y abajo (`data-fundador` /
  `data-normal`). Lo lee de `publico/fundadores`, que el robot escribe cada 15
  min con la misma cuenta que Miembros. `revisar-textos.mjs` falla si una
  tarjeta pierde su pareja de precios o si el guion deja de cambiarlos.
- ⚠️ **Si no se puede leer el número, la página se queda con los precios de
  fundador** (lo que viene escrito). Con las plazas llenas, eso anunciaría un
  precio que ya no se da (Ley 1480: el precio anunciado obliga). Cuando se
  llenen, conviene también cambiar `PRECIOS` en `web/src/datos.ts`.
- **Apps:** Miembros (solo la ve el administrador) ya decía «Fundadores: N de
  100»; con el cupo lleno añade en ámbar que se alcanzó y que la web enseña los
  precios normales (`miembros.fundadoresLleno`, 13 idiomas, las dos apps).

---

# El número de radicado en el soporte y el enlace a la SIC (2026-12-24)

Los dos primeros puntos de la cuarta parte de `notas/terminos-y-privacidad-propuesta.md`,
los que no dependen de los datos del responsable ni del abogado.

## El radicado (en las dos apps)

La Ley 2439 de 2024 pide que cada petición, queja o reclamo reciba un número
con su fecha y su hora, y una forma de seguirlo.

- Una **solicitud** se abre cuando la persona escribe y no tiene ninguna
  abierta. Contestarle no la cierra; la cierra «Marcar como atendida
  (cierra la solicitud)». Si vuelve a escribir después, abre otra con otro número.
- El número es `PQR-<año>-<6 cifras>` y sale de un contador único
  (`contadores/pqr`), subido en la **misma transacción** que el mensaje
  (`runTransaction` en `useSoporte.js`). Las reglas exigen que sea exactamente
  el siguiente, que la fecha y el año los ponga el servidor y que no cambie
  mientras la solicitud está abierta. El administrador no lo puede tocar.
- El año es el del servidor en UTC: una solicitud del 31 de diciembre por la
  noche en Colombia ya lleva el año siguiente. Lo que la hace única es el número.
- La persona lo ve arriba de su conversación (número, fecha y hora, en qué está)
  y al enviar; el administrador en la bandeja y en el aviso al celular. Cada
  mensaje de la persona guarda el número de su solicitud, y el hilo marca dónde
  empieza cada una.
- Una conversación de antes recibe su número la próxima vez que la persona escriba.
- De paso: «Marcar como atendida» fallaba si la conversación no tenía
  `avisoUsuario` (la regla del administrador lo exigía). Ya no.
- ⚠️ **Hay que publicar las reglas de Firestore** después de fusionar, o
  escribir al soporte dice «falta activar el permiso».

## El enlace a la SIC (web)

El pie de todas las páginas lleva «Protección al consumidor ·
Superintendencia de Industria y Comercio (SIC)» con enlace a `sic.gov.co`
(parágrafo del artículo 50 de la Ley 1480). `URL_SIC` vive en
`web/src/datos.ts` y `revisar-textos.mjs` falla si una página lo pierde.


---

# La autorización de enviar los datos a otros países (2026-12-25). En las dos apps

El punto 5 de la cuarta parte de `notas/terminos-y-privacidad-propuesta.md`. El
aviso que se acepta al entrar lleva un punto nuevo, `datos`: la persona autoriza
que sus datos se guarden y se procesen en Estados Unidos y en otros países, con
los proveedores que hacen funcionar la app (la base de datos, el alojamiento y el
proveedor de inteligencia artificial del Asistente), solo para prestar el
servicio, y que al Asistente no se le envían su nombre ni su correo.

- **La casilla misma dice «autorizo»**: una autorización expresa no se da por
  leída (art. 26, lit. a, Ley 1581 de 2012; el proveedor del modelo puede estar
  fuera de la lista de la SIC).
- **`VERSION_AVISO` pasó a `2026-12-25`**: todos los miembros lo vuelven a
  aceptar una vez al abrir la app. No hace falta publicar reglas: las de
  `aviso` no cambiaron.
- **No nombra la empresa del modelo de IA** (decisión de Néstor);
  `prueba-aceptacion.mjs` falla si aparece.
- El banco de grabación acepta `?aviso=pendiente` para ver la pantalla.

---

# Revisión de seguridad, segunda vuelta (2026-12-25). En las dos apps

Néstor la eligió de la lista de pendientes. El informe entero, en palabras
sencillas, está en `notas/revision-seguridad-2026-12-25.md` (lo arreglado, lo
que está bien, lo que decide él y el plan de la opción B).

- **Opiniones de la IA:** las reglas exigen la vara 1:1 (5 %,
  `TOLERANCIA_SIMETRIA` de `opinionesIA.js`) y que el nombre del documento sea
  el de `idOpinion`. `resumenOpiniones` descarta las de lados desiguales. Antes
  un miembro podía inflar el acierto público a mano.
- **Puente del Asistente:** el «sin límite» pide el correo confirmado
  (`leerToken` devuelve `verificado`). ⚠️ Vale solo cuando Néstor vuelva a
  pegar `worker.js` en Cloudflare.
- **Noticias:** solo se abre un enlace `http(s)` (`enlaceSeguro`).
- **Workflows:** diez quedaron con `permissions: contents: read`. En HeyGen, el
  guion pasa por una variable en vez de pegarse en el comando.
- ⚠️ **Hay que publicar las reglas de Firestore** después de fusionar.

Néstor pidió también la **opción B** (los datos solo con sesión). Está escrita
como plan en el informe y **no se empieza sin su confirmación**: son varios días
de trabajo, y el historial es irrecuperable.

## La opción B, parte 1: el espejo en Storage (2026-12-25). En las dos apps

`scripts/espejar-datos.mjs` y `lib/espejo-datos.mjs` (GEMELOS) copian
`estado/*.json` e `historial/*.jsonl` de la rama `datos` a
`datos/{app}/` de Storage. Lo hace el workflow `espejo-datos.yml`, que GitHub
dispara al terminar cada programa que escribe en la rama (`workflow_run`, sin
crones). En Swing lo dispara también «Mandar los avisos», que cubre el
`mt5.json` que sube el puente desde el PC de Néstor. Solo se sube lo que cambió
(md5). Los archivos van **sin ficha de descarga** y sin caché.

- Regla de Storage `datos/{app}/{ruta=**}`: solo `get`, para un miembro
  aprobado (la prueba gratis incluida) o el administrador con el correo
  confirmado.
- `prueba-espejo-datos.mjs` falla si un programa que escribe en la rama no está
  en la lista del espejo. Los que quedan fuera llevan su motivo: el reporte
  (la app no lo lee) y el respaldo (escribe en `respaldos`).
- ⚠️ El CORS del almacén se pone una vez con el botón (casilla «cors»). Sin él,
  el navegador no puede bajar los datos.
- Partes 2 y 3 (las apps leen de Storage, y se deja la rama pública): ver
  `notas/revision-seguridad-2026-12-25.md` §5.

## La opción B, parte 2: las apps leen de Storage (2026-12-25). En las dos apps

```
src/lib/datosApp.js    pedirDato(app, ruta, { limiteMs }) con getBytes   GEMELO (nuevo)
src/lib/datosRuta.js   rutaDato y respuestaDeError, puras                 GEMELO (nuevo)
```

Son **213 gemelos**. Los diez lectores de Swing (y los ocho de Intradía) piden
con `pedirDato` en vez de `fetch` a `raw.githubusercontent.com`. El espejo de
la parte 1 subía los datos con un PATCH aparte que daba 403: ahora los
metadatos van en la misma subida (multipart), y una copia sin «no-store» se
vuelve a subir.

- **`getBytes`, nunca una dirección de descarga**: así cada descarga lleva la
  sesión y la regla se mira cada vez.
- **Devuelve un `Response`** (404, 403…), un fallo de red como `TypeError` y el
  tiempo agotado como `TimeoutError`: los lectores solo cambiaron la línea que
  pide el archivo, y la copia guardada y los avisos de fallo siguen igual.
- **Espera a que haya sesión** y el reloj del límite empieza después: varios
  lectores arrancan antes de iniciar sesión.
- **Firebase se carga dentro de la función**: las pruebas importan los lectores
  en Node, donde `firebase.js` no se puede arrancar.
- El banco de grabación dobla `datosApp` (no tiene sesión) y sigue sirviendo los
  archivos de `--bajar`.
- `prueba-espejo-datos.mjs` falla si un lector vuelve a la rama pública, si se
  usa `getDownloadURL` o si la app y el espejo nombran sitios distintos.
- Comprobado: sin aprobar, Firebase contesta 403 con la librería de verdad
  (cuenta temporal, borrada). ⚠️ Con un miembro aprobado no se pudo comprobar
  desde aquí: es la misma regla que los videos del curso, que sí se comprobó el
  2026-12-18. **Después de fusionar, Néstor abre las dos apps y mira.**
- 📌 Mi prueba de «que muerda» no mordía al principio: para quitar comentarios
  borraba todo lo que va detrás de `//`, y eso incluye `https://`.
- ⚠️ La rama `datos` sigue pública hasta la parte 3, y los programas de GitHub
  la siguen leyendo.

## La opción B, parte 3: los datos, en un repositorio privado (2026-12-25). En las dos apps

Los datos (barrido, historial, historia, calendario, tasas, COT, oro, noticias,
estacionalidad, precio del puente, reporte) dejan la rama `datos` PÚBLICA y
pasan a **`Nestor-forex/nestor-forex-datos`** (privado): ramas `swing` e
`intradia`, y las copias semanales en `respaldos-swing` y `respaldos-intradia`.

- **Escriben** con la llave `DATOS_TOKEN` (secreto en los DOS repositorios,
  Contents de lectura y escritura SOLO sobre el privado). Su token de Actions
  pasa a solo lectura.
- **Leen** desde GitHub con `app/scripts/lib/datos-privados.mjs` (solo Swing):
  API de contenidos con `Accept: application/vnd.github.raw`. ⚠️ Sin la llave
  falla diciendo «falta DATOS_TOKEN»; nunca cae a la rama pública, que ya no se
  actualiza y daría datos viejos con cara de buenos.
- **El puente de MT5** (`bridge_mt5.py`) escribe en la rama `swing` del
  privado; la llave de su `token.txt` tiene que incluir ese repositorio.
- `prueba-espejo-datos.mjs` (gemelo), bloque «Parte 3»: falla si un workflow
  vuelve a traer o escribir `datos`/`respaldos` públicos, si una app escribe en
  la rama de la otra, o si un guion vuelve a leer la rama pública.
- ⚠️ **El orden de la mudanza** (el historial es irrecuperable): copiar las
  ramas públicas al privado CON su historia antes de fusionar; fusionar; volver
  a copiar lo escrito entre medias. Borrar las ramas públicas solo con permiso
  de Néstor. Detalle en `notas/revision-seguridad-2026-12-25.md` §5.

## ✅ Hecha y comprobada (2026-12-28)

- Néstor creó el depósito privado (dueño Nestor-forex, SHA-1) y la llave `datos` (vence el **2027-12-28**). El secreto `DATOS_TOKEN` está en los dos repositorios.
- La copia se hizo con un workflow temporal en cada repositorio, que ya se quitó. Las cuatro ramas quedaron con los **mismos SHA** que las públicas: Swing 5.075 commits, Intradía 3.794, y 16 en cada respaldo. Se volvió a copiar justo antes de fusionar (#269 / #192, 22:19 UTC).
- Primera escritura real: el vigía de Intradía de las 22:23 UTC (`e98134d..c43f323 HEAD -> intradia`). El espejo y el resto de los programas salieron en verde.
- El puente de Néstor escribe en el privado desde las 23:06 UTC: los avisos leen `precio del puente: 2026-12-28T23:06:44`. La llave «puente mt5» incluye ahora `nestor-forex-datos` y vence el **2027-12-01**.
- ⚠️ Entre la fusión y la actualización del puente, el puente viejo dejó **13 commits SOLO en la rama pública `datos` de Swing** (de 22:20 a 23:05 UTC): fotos de `mt5.json`, que ya no sirven, y 3 muestras de `spreads/2026-12-28.jsonl` (22:30, 22:45 y 23:00). Si algún día se quieren esas tres muestras en el privado, están en la rama pública.
- ⚠️ **Las ramas públicas `datos` y `respaldos` de las dos apps siguen ahí, sin tocar.** Se borran solo con permiso de Néstor, después de varios días viendo que lo privado funciona.
- Desde este entorno el privado no se puede leer (no está conectado a la sesión). Se comprueba por los registros de los workflows.

---

# El robot de las cuentas abandonadas (2026-12-29). Construido y APAGADO

La Privacidad promete que una cuenta **sin pago y sin entrar durante 24 meses**
se borra con todos sus datos, **avisando por correo 30 días antes**. Las apps
no pueden mandar correos solas (Zoho gratis no deja), así que Néstor eligió la
**opción A**: el aviso lo manda él a mano y el robot borra solo lo avisado.

```
src/lib/abandono.js              la cuenta de fechas y el texto del correo   GEMELO
src/lib/useUltimaVisita.js       apunta users/{uid}.ultimaVisita, 1 vez al día GEMELO
src/components/CuentasPorBorrar.jsx  la sección de Miembros                  GEMELO
scripts/prueba-abandono.mjs                                                  GEMELO
scripts/borrar-abandonadas.mjs   el robot                                    solo Swing
scripts/lib/borrar-cuenta.mjs    qué se borra y qué se guarda (puro)         solo Swing
scripts/prueba-borrar-abandonadas.mjs                                        solo Swing
.github/workflows/abandonadas.yml  diario 06:10 UTC; el reloj de fuera NO lo pulsa
```

- **Miembros → «Cuentas que se borran pronto»**: a quién hay que avisar, el
  correo listo para copiar (en español, con la fecha) y el botón «Avisado»
  (`avisoBorrado`, hora del servidor; «Deshacer» la quita).
- **Tres llaves para borrar:** `BORRADO_ENCENDIDO` (nace en `false`, se cambia
  a mano tras la temporada de «solo mirar»), `--aplicar`, y que la cuenta esté
  en `borrar` (avisada hace ≥ 30 días y con los 24 meses cumplidos).
- **Ante la duda no se borra:** el administrador, un aprobado sin `venceEl`
  (acceso dado a mano) y una ficha sin fechas legibles quedan protegidos. Un
  aviso anotado ANTES de la última actividad no vale.
- **La última actividad** es la más reciente de `ultimaVisita`, `venceEl`,
  `creado`, `aviso.el` y `diasTablero`. `ultimaVisita` se apunta en cualquier
  estado (pendiente, sin plan, aprobado) y solo con la hora del servidor.
- **Se borra:** la ficha, el diario de las dos apps, la práctica, las reglas,
  el soporte, los aparatos de avisos, lo del muro, sus opiniones (con la copia
  de la web), sus votos y su inicio de sesión (Firebase Auth).
- **NO se borra la medición de la IA** (`users/{uid}/opinionesIA`): no lleva
  nombre ni correo y borrarla cambiaría el acierto publicado hacia atrás.
- **Se guarda** `borrados/{uid}` sin correo ni nombre (número, plan, aviso
  aceptado, alta, fecha del borrado). Que lo confirme el abogado.
- ⚠️ **El robot no imprime correos ni nombres**: los registros de Actions son
  públicos. De paso se arregló el robot de vencimientos, que **sí imprimía el
  nombre y el correo de cada miembro** en su registro público.
- ⚠️ **Hay que publicar las reglas de Firestore** (`ultimaVisita`).
- ⚠️ **La Privacidad de la web no promete los 24 meses** hasta que el robot se
  encienda.
- Un workflow nuevo no se puede lanzar desde una rama: la primera corrida en
  «solo mirar» se hace después de fusionar.

## Fusionado, primera corrida y la decisión de encenderlo (2026-12-29)

Fusionados #270 y #193, reglas publicadas. Primera corrida en «solo mirar»
(run 52429495201): 7 fichas leídas · activa 2 · protegida (manual) 3 ·
protegida (sinDato) 1 · protegida (admin) 1 · ninguna para borrar. Sin un solo
correo en el registro.

Néstor delegó cuándo encenderlo («enciende cuando tú lo creas conveniente").
**Se dejó APAGADO, y el motivo es aritmética:** la ficha más vieja es de julio
de 2026, así que la primera cuenta que podría llegar a «avisar» lo haría hacia
**junio de 2028** (24 meses menos los 30 días del aviso). Encenderlo hoy no
borraría nada y solo dejaría código que borra corriendo sin necesidad. Lo que
sí hace falta mientras tanto es que `ultimaVisita` se vaya guardando, y eso ya
funciona desde la fusión. **Encenderlo a comienzos de 2028**, después de mirar
unas cuantas corridas en «solo mirar». Hay un recordatorio en su calendario.

## El puente del Asistente: `revision` para saber si está pegado lo último

`version` (de las instrucciones) no cambió con los planes del 2026-12-15 ni con
la seguridad del 2026-12-25, así que abrir la dirección del Worker no decía si
Néstor los había pegado. Desde el 2026-12-29 contesta también
`"revision":"2026-12-29"` (`REVISION` en `worker.js`), que NO entra en la caja
ni en el conteo de opiniones. `prueba-qwen.mjs` falla si `worker.js` cambia y
nadie sube `REVISION`.

---

# Los datos del responsable, fuera del repositorio (2026-12-29). Web

Néstor pidió poner sus datos de responsable en los Términos y publicar la web en
`nestorforexdesk.com`. **Sus datos no pasan por el chat ni van a git** (el
repositorio es público):

- `web/src/responsable.ts` lee `RESPONSABLE_NOMBRE`, `RESPONSABLE_NIT`,
  `RESPONSABLE_CIUDAD`, `RESPONSABLE_DIRECCION` y `RESPONSABLE_TELEFONO` de las
  variables del build de Cloudflare (Settings → Build → Variables and secrets,
  tipo Secret). `components/Responsable.astro` los pinta en Términos (§1) y
  Privacidad (§1), con el correo de soporte.
- Sin ellos sale `[Pendiente: …]` con `data-pendiente`, y `revisar-textos.mjs`
  **falla en Cloudflare** (`WORKERS_CI` o `NF_PUBLICAR=1`); en local solo avisa.
- De paso: el «[Pendiente]» de los impuestos dice ahora que el cobro todavía no
  existe; el de la transferencia internacional dice que se autoriza al entrar
  (es verdad desde el aviso del 2026-12-25). `site` = `https://nestorforexdesk.com`.
  `web/.node-version` = 22.24.0 (Astro 7 pide ≥ 22.23.4).
- Los pasos con clics: `notas/dominio-y-correo.md`, Paso 3.
- ⚠️ La revisión del abogado sigue pendiente; los Términos publicados son los
  del 2026-12-19 con los huecos rellenos, no la versión completa de
  `notas/terminos-y-privacidad-propuesta.md`.

---

# El R:R promedio en «Tus números por grupos» (2026-12-30). En las dos apps

Néstor lo pidió para dejar completo el Diario con estadísticas («solo el R:R;
las estadísticas por horario no entran ahora»). `rrPromedio` en
`src/lib/diagnostico.js` (GEMELO), pintado en `Diagnostico.jsx` (GEMELO)
arriba de los cortes, con 5 textos `diag.rr*` en los 13 idiomas.

- ⚠️ **Es el R:R REALIZADO, no el planeado**: ganancia media de las ganadas ÷
  pérdida media de las perdidas. El Diario no guarda el Stop-loss de cada
  operación, así que el planeado no se puede calcular. La pantalla lo dice.
- Al lado, el acierto que haría falta con ese R:R para no perder
  (100 ÷ (1 + R:R), la misma cuenta que `aciertoDeEquilibrio` del laboratorio,
  que no se importa porque sería un círculo) y el acierto real con su ±.
- Los empates no entran en ningún lado; sin una ganada y una perdida es `null`
  (nunca 0 ni «infinito») y la tarjeta lo dice. Va en dinero: si el lote cambia
  mucho, mezcla tamaños, y la pantalla lo dice. Sin color.
- `prueba-diario.mjs` bloque 10. Romper la fórmula del equilibrio tumba 7.

// EL PUENTE DE QWEN — un Cloudflare Worker entre las apps y Qwen (2026-11-14).
//
// ─────────────────────────────────────────────────────────────────────────
// POR QUÉ EXISTE
// ─────────────────────────────────────────────────────────────────────────
// La app corre en el teléfono de cada suscriptor, y todo lo que lleva dentro
// lo puede leer cualquiera. Si la llave de Qwen fuera en la app, cualquiera
// podría sacarla y gastar a cuenta de Néstor — el mismo agujero que se cerró
// con Twelve Data el 2026-09-03. Así que la app NO habla con Qwen: habla con
// este puente, y el puente es el único que tiene la llave.
//
// Lo que hace, en este orden, en cada pregunta:
//   1. Comprueba que quien pregunta tiene sesión en la app (su token de
//      Firebase) y que su ficha dice `aprobado`. Lo pregunta a Firestore CON
//      EL TOKEN DE LA PERSONA: las reglas solo dejan leer la ficha propia, así
//      que si el token es falso Firestore contesta que no, y no hace falta
//      ninguna llave más aquí.
//   2. Cuenta sus consultas del día: 5 por suscripción (decisión de Néstor,
//      2026-11-14). Quien quiera más se las pide al desarrollador. El
//      administrador NO tiene límite (2026-12-06). Una explicación que ya
//      existe se entrega guardada y no cuenta (ver «LA CAJA DE EXPLICACIONES»).
//   3. Arma la consulta con las instrucciones de ESTE archivo — la app solo
//      manda la tarea y los datos, nunca las instrucciones — y se la pasa a
//      Qwen.
//
// ─────────────────────────────────────────────────────────────────────────
// ESTE ARCHIVO VIVE EN EL REPOSITORIO A PROPÓSITO, Y NO IMPORTA NADA
// ─────────────────────────────────────────────────────────────────────────
// Se pega entero en el editor de Cloudflare, igual que el reloj. Las
// instrucciones de Qwen (los prompts) viven AQUÍ y la sonda las importa de
// aquí: dos copias de las instrucciones se separarían en silencio, y entonces
// lo que se mide no sería lo que reciben los suscriptores.
//
// ⚠️ NO LLEVA NINGUNA LLAVE DENTRO, y el repositorio es PÚBLICO. La llave va
// como SECRETO de Cloudflare (`OPENROUTER_KEY`). Los pasos con clics están en
// `puente-qwen/README.md`.
//
// ⚠️ DESDE EL 2026-12-06 HABLA CON QWEN A TRAVÉS DE OPENROUTER, no directo con
// Alibaba: Alibaba rechazó dos veces la verificación de identidad de la cuenta
// (el extracto de la tarjeta no traía el número). OpenRouter vende los MISMOS
// modelos de Qwen —por dentro siguen pasando por Alibaba— y cobra lo mismo más
// una comisión al recargar. La forma de preguntar es la misma (la estándar de
// OpenAI), así que solo cambian la dirección, los nombres de los modelos y dos
// detalles del pedido (ver `preguntarQwen`). Lo de Alibaba se queda en
// `PROVEEDORES` por si algún día se aprueba la cuenta.
//
// ⚠️ CADA VERSIÓN DE LAS INSTRUCCIONES LLEVA NÚMERO Y FECHA (`VERSION`). Las
// instrucciones se pueden cambiar cuando no den resultado —lo decidió Néstor—
// pero los resultados de cada versión se cuentan APARTE: sumar los de antes y
// los de después da un número que no describe a ninguna de las dos.

export const VERSION = 'v4 · 2026-12-07'

// ⚠️ `REVISION` es OTRA cosa: la fecha del último cambio del CÓDIGO del puente
// (planes, límites, seguridad), aunque las instrucciones de Qwen no cambien.
// Solo sirve para comprobar, abriendo la dirección del Worker, que lo pegado
// en Cloudflare es lo último. NO entra en la llave de la caja ni en el conteo
// de las opiniones: cambiarla no reparte nada en dos. Súbela cada vez que
// cambie este archivo.
export const REVISION = '2026-12-29'

// ─────────────────────────────────────────────────────────────────────────
// LO QUE NO CAMBIA ENTRE CONSULTAS
// ─────────────────────────────────────────────────────────────────────────
export const PROYECTO_FIREBASE = 'nestor-forex'
// El mismo correo que `firestore.rules` y `firebase.js`: ya es público ahí.
export const CORREO_ADMIN = 'nesdian2204@gmail.com'

// Solo estas dos páginas pueden llamar al puente desde un navegador. El resto
// del mundo recibe la respuesta sin el permiso de CORS y el navegador la tira.
export const ORIGENES = ['https://nestor-forex.github.io', 'http://localhost:5173', 'http://localhost:4173']

// LOS PLANES (2026-12-15): las preguntas al día dependen del plan de la ficha.
// ⚠️ Son los mismos números de `PLANES` en `app/src/lib/planes.js`; este
// archivo vive pegado en Cloudflare y no puede importarlo, así que
// `prueba-qwen.mjs` falla si las dos copias se separan.
//   una sola app (Swing o Intradía)  5
//   plataforma completa              8 (una ficha SIN plan también: son los de antes)
//   prueba gratis                    2, y sin internet
export const LIMITE_DIARIO = 5
export const LIMITE_COMPLETA = 8
export const LIMITE_PRUEBA = 2
export const PLANES_PUENTE = Object.freeze({ completa: LIMITE_COMPLETA, swing: LIMITE_DIARIO, intradia: LIMITE_DIARIO, prueba: LIMITE_PRUEBA })
// ⚠️ Las preguntas de las PRUEBAS GRATIS gastan de su propio techo y NUNCA del
// de toda la cuenta (Néstor, 2026-12-15): 500 personas probando no pueden
// dejar sin Asistente a quien paga. 100 al día son unos 35 centavos de dólar.
export const TECHO_PRUEBA_DIARIO = 100
// ⚠️ El administrador NO tiene límite propio (Néstor, 2026-12-06: «ese límite
// es solamente para los suscriptores, no para mí»). Lo único que le frena es el
// techo de toda la cuenta de abajo y los topes de gasto de OpenRouter, que
// existen para cuando algo se pone a repetir solo, no para él.
export const LIMITE_ADMIN = Infinity
// Un techo para TODA la cuenta en un día, por encima del de cada persona. Si
// algo se pone a repetir (un fallo en la app, alguien con muchas cuentas), esto
// corta antes de que llegue el tope de gasto de OpenRouter.
export const TECHO_DIARIO_TOTAL = 400
// Cuánto tiempo se guarda una explicación ya hecha (ver `claveExplicacion`).
export const DIAS_CAJA = 30

// Colombia no cambia la hora en el año: el día se cuenta en su hora (UTC−5),
// que es la de Néstor y la de casi todos los suscriptores que se esperan. Con
// UTC el contador se reiniciaría a las 7 de la tarde.
export const DESFASE_HORAS = -5

// Los cuatro modelos que se comparan con la sonda: Flash (rápido y barato),
// Plus (intermedio), Max y Qwen4-Max (el más nuevo; lo pidió Néstor el
// 2026-11-16). Los nombres de OpenRouter llevan delante `qwen/`. ⚠️ La sonda
// comprueba contra la lista de OpenRouter que existen: si uno no aparece, lo
// dice y enseña los nombres parecidos, en vez de fallar a ciegas.
export const PROVEEDORES = Object.freeze({
  openrouter: {
    direccion: 'https://openrouter.ai/api/v1',
    modelos: Object.freeze({
      flash: 'qwen/qwen3.8-flash',
      plus: 'qwen/qwen3.7-plus',
      max: 'qwen/qwen3.8-max-0902',
      max4: 'qwen/qwen4-max',
    }),
  },
  // La cuenta de Alibaba no pasó la verificación (2026-12-04). Se deja escrito
  // para no tener que volver a averiguarlo si algún día se aprueba.
  alibaba: {
    direccion: 'https://ap-southeast-1.maas.qwencloudapi.com/compatible-mode/v1',
    modelos: Object.freeze({ flash: 'qwen3.8-flash', plus: 'qwen3.7-plus', max: 'qwen3.8-max' }),
  },
})

export const PROVEEDOR = 'openrouter'
// El modelo que atiende a los suscriptores. Elegido por Néstor el 2026-12-06
// tras la sonda: Qwen4-Max cumplió las reglas, tarda ~3 s y cuesta entre 0,1 y
// 0,3 centavos por consulta. El 3.8 Max quedó fuera (no deja apagar el «pensar»:
// ~2 min y ~3 centavos por respuesta).
export const MODELO_ELEGIDO = 'max4'
export const MODELOS = PROVEEDORES[PROVEEDOR].modelos
export const DIRECCIONES = [PROVEEDORES[PROVEEDOR].direccion]

/** ¿Esta dirección es la de OpenRouter? Cambia dos detalles del pedido. */
export function esOpenRouter(direccion) {
  return /(^|\/\/)openrouter\.ai\//.test(String(direccion))
}

// ─────────────────────────────────────────────────────────────────────────
// LAS INSTRUCCIONES
// ─────────────────────────────────────────────────────────────────────────
// La frase final de toda explicación. Es la MISMA que `explica.noEsSenal` de
// `app/src/lib/i18n/textos/es.js` — la prueba comprueba que no se separen.
export const AVISO_FINAL =
  'Esto no es una señal ni una recomendación de comprar o vender. Es información para que entiendas la noticia: la decisión de operar es solo tuya.'

export const SISTEMA_COMUN = `Eres el Asistente Nestor: el asistente de inteligencia artificial integrado en las apps Nestor Forex (Swing e Intradía), apps de INFORMACIÓN para operar Forex.
Si te preguntan quién eres o qué modelo eres: eres el Asistente Nestor, una inteligencia artificial integrada en las apps que funciona con un modelo de un proveedor externo. No digas el nombre del modelo ni de la empresa que lo hace.
Reglas que no se rompen nunca:
1. Los números los pone la app. Están en DATOS. No cambies ninguno, no inventes precios, niveles, tasas ni porcentajes, y si falta un dato di que falta.
2. No ejecutas operaciones ni das señales para copiar. La decisión es siempre de la persona.
3. Los términos de trading no se traducen: RSI, ATR, EMA, Stop-loss, Take-profit, Pip, Spread, R/B, COT, Forex.
4. Hablas con personas que pueden ser principiantes: frases cortas y sin jerga sin explicar.`

export const SISTEMA_EXPLICA = `${SISTEMA_COMUN}
Tu tarea: explicar en palabras sencillas una noticia o un dato del calendario económico que la persona no entiende.
- Escribe en español, en un solo bloque de texto plano (sin títulos, sin listas, sin negritas), de 120 palabras como mucho.
- Di qué es el dato o la noticia, por qué lo mira un banco central y qué significa cada sigla del nombre.
- Si DATOS trae lo previsto y lo anterior, di solo si lo previsto es MÁS ALTO, MÁS BAJO o IGUAL que lo anterior, con los dos números tal cual. Explica que lo que suele mover el precio es la SORPRESA: la diferencia entre lo que sale y lo previsto.
- PROHIBIDO decir hacia dónde puede ir el precio o la divisa: nada de comprar, vender, alcista, bajista, fortalecer, debilitar, subirá, bajará ni parecidos. Solo si un dato sale alto o bajo.
- Termina SIEMPRE con esta frase exacta, sin cambiarle nada: "${AVISO_FINAL}"`

// ⚠️ PROMPT 4 TAL CUAL, como lo decidió Néstor el 2026-11-14 (está copiado de
// `notas/qwen-conversacion.md`). Lo único que se le añade son los datos de la
// app y el formato de la respuesta, que hace falta para poder MEDIRLO.
export const PROMPT_4 = `Actúa como un Auditor de Riesgo y Gestión de Capital de una mesa de dinero (prop firm). Voy a ejecutar una operación y necesito que audites y estructures mi plan.
Datos de entrada: Par: {par} · Dirección: {direccion} · Precio de entrada planeado: {entrada} · Nivel de Stop Loss (Invalidación lógica): {sl} · Nivel de Take Profit 1 (Liquidez parcial): {tp1} · Nivel de Take Profit 2 (Objetivo final): {tp2} · Tamaño de mi cuenta: {cuenta} · Riesgo máximo por operación que permito: {riesgo}.
Tu tarea: Calcula el Ratio Riesgo/Beneficio (R:R) para TP1 y TP2. Calcula el tamaño de la posición exacta en lotes (asumiendo un valor estándar de pip para ese par) para que la pérdida máxima sea exactamente el {riesgo} de la cuenta. Usa el intérprete de código para este cálculo si es necesario. Evalúa críticamente el plan: ¿El Stop Loss está en un lugar lógico de invalidación o es demasiado ajustado para el ruido del par? ¿El TP es realista en el contexto del rango diario promedio (ATR)? Dame un veredicto final: 'APROBADO', 'APROBADO CON AJUSTES' o 'RECHAZADO', con una breve justificación.`

export const SISTEMA_AUDITA = `${SISTEMA_COMUN}
Vas a auditar un plan de operación. La app YA calculó el R/B, el lote y el riesgo en dólares con el perfil de la persona: están en DATOS. Úsalos tal cual; si tu cuenta te diera otra cosa, usa el de la app y dilo en "justificacion".
Además del veredicto, di si el plan cumple las reglas del propio perfil de la persona (riesgo por operación y el freno del día que trae DATOS).
Responde SOLO con un objeto JSON, sin texto antes ni después y sin \`\`\`, con exactamente estas claves:
{"veredicto": "APROBADO" | "APROBADO CON AJUSTES" | "RECHAZADO",
 "rr_tp1": número, "rr_tp2": número o null,
 "lote": número,
 "stop_logico": "si" | "no" | "dudoso",
 "tp_realista": "si" | "no" | "dudoso",
 "cumple_perfil": true | false,
 "numeros_usados": {"entrada": número, "sl": número, "tp1": número},
 "justificacion": "texto en español de 60 palabras como mucho"}`

// ⚠️ PROMPT 3 TAL CUAL. El posicionamiento minorista NO lo tiene la app (se
// buscó en seis fuentes el 2026-09-14 y ninguna lo publica de forma
// utilizable): se le dice que falta, en vez de inventarlo.
export const PROMPT_3 = `Actúa como un Gestor de Fondos de Cobertura especializado en análisis de sentimiento contrarian. Evalúa el entorno de sentimiento para el par {par}.
Datos de entrada: Posicionamiento minorista (Retail Sentiment): {minorista} · Datos COT (Commitment of Traders) más recientes: {cot} · Correlación con materias primas: {materias}.
Tu tarea: Aplica la lógica contrarian: ¿El posicionamiento minorista sugiere una trampa de liquidez? Explica por qué. Evalúa si el flujo institucional (COT y correlaciones) confirma o contradice el movimiento actual del precio. Concluye con una puntuación de convicción del 1 al 10 sobre la probabilidad de una operación en la dirección del flujo institucional.`

export const SISTEMA_SENTIMIENTO = `${SISTEMA_COMUN}
Si un dato de entrada dice NO DISPONIBLE, no lo inventes: dilo y razona solo con lo que hay.
Responde SOLO con un objeto JSON, sin texto antes ni después y sin \`\`\`, con exactamente estas claves:
{"trampa_minorista": "si" | "no" | "sin dato",
 "flujo_institucional": "confirma" | "contradice" | "neutral" | "sin dato",
 "conviccion": número entero del 1 al 10,
 "datos_que_faltan": [lista de textos],
 "justificacion": "texto en español de 60 palabras como mucho"}`

// ── La consulta libre (2026-12-06) ───────────────────────────────────────
// Néstor: «Qwen debe estar disponible al suscriptor para hacerle la consulta
// que quiera, dentro de su límite». La persona escribe la pregunta y la app
// manda, si los tiene, los datos de la pantalla en la que está.
// La frase final de la consulta libre. Es la de «¿Qué significa?» sin la parte
// de «para que entiendas la noticia», que aquí no aplica — la prueba comprueba
// que las dos empiecen igual.
export const AVISO_CORTO = 'Esto no es una señal ni una recomendación de comprar o vender. La decisión de operar es solo tuya.'
export const MAX_PREGUNTA = 1000

// ── La opinión de la IA, rotulada (Néstor, 2026-12-06) ───────────────────
// Si la persona le pide a Qwen una dirección, Qwen puede dar SU opinión, pero
// siempre con este rótulo delante: es la opinión de una IA, sin ningún
// resultado medido detrás, y no es una señal de la app. Lo eligió Néstor por
// `AskUserQuestion`: «Opinión rotulada y medida». La app la anota para medirla
// a la vista, como un experimento más.
// ⚠️ La misma frase la exige `validarLibre` (se le pasa como parámetro) y la
// app la enseña: si se cambia aquí, cambia en todas partes.
export const ROTULO_OPINION = 'Opinión de la IA, sin medir: no es una señal de la app.'
// La línea que permite MEDIR la opinión de la consulta libre. La escribe Qwen
// al final cuando da una dirección; el puente la quita del texto y la devuelve
// aparte como `opinion: { par, lado }`. ⚠️ Es la misma expresión que
// `LINEA_OPINION` de `app/src/lib/qwenValidar.js` (este archivo se pega solo
// en Cloudflare y no puede importar nada): la prueba comprueba que lean igual.
export const LINEA_OPINION = /^\s*OPINI[ÓO]N IA:\s*([A-Z]{3})\/([A-Z]{3})\s+(COMPRA|VENTA)\s*$/m

/** Saca la línea de la opinión: devuelve el texto sin ella y la opinión, o null. */
export function extraerOpinion(texto) {
  if (typeof texto !== 'string') return { texto, opinion: null }
  const m = texto.match(LINEA_OPINION)
  if (!m) return { texto, opinion: null }
  return { texto: texto.replace(m[0], '').replace(/\n{3,}/g, '\n\n').trim(), opinion: { par: `${m[1]}/${m[2]}`, lado: m[3] } }
}

export const SISTEMA_LIBRE = `${SISTEMA_COMUN}
Tu tarea: contestar la pregunta que te hace una persona que usa la app.
- Escribe en español, en texto plano (sin títulos, sin tablas, sin negritas), de 200 palabras como mucho.
- Puedes explicar conceptos de trading, cómo funciona una herramienta de la app y qué dicen los DATOS que te manda la app, si los hay.
- Si te pide noticias, precios o datos de hoy que NO están en DATOS y en esta consulta no tienes la herramienta de buscar en internet, di que no los tienes y que puede marcar la casilla «Buscar también en internet».
- Si te pregunta si debe comprar o vender, o te pide tu opinión sobre la dirección de un par: explica primero qué dicen los datos a favor y en contra. Después PUEDES dar tu opinión, pero la frase de tu opinión tiene que empezar EXACTAMENTE con "${ROTULO_OPINION}". Recuérdale que el Analizador de la app le arma dos escenarios con sus niveles.
- Si das una opinión de dirección, escribe en una línea aparte, justo antes de la frase final, exactamente: OPINIÓN IA: PAR COMPRA (o VENTA), con el par en letras como EUR/USD. Esa línea sirve para medir tus opiniones; sin ella, no des ninguna opinión de dirección.
- Fuera de esa frase rotulada, no recomiendes ninguna dirección.
- Termina SIEMPRE con esta frase exacta, sin cambiarle nada: "${AVISO_CORTO}"`

// ── El análisis completo con dos escenarios (2026-12-06) ──────────────────
// ⚠️ PROMPT 2 TAL CUAL (copiado de `notas/qwen-conversacion.md`). Ya pedía
// «2 escenarios operativos claros… con sus niveles de precio exactos», que es
// lo que eligió Néstor el 2026-12-06: un análisis técnico y fundamental con
// todas las herramientas de la app, que termina en DOS escenarios y deja la
// dirección a la persona. NO elige uno: elegir sería una señal, y la app no da
// señales (y la política de Paddle no deja venderlas).
// Lo que se le añade: los datos de la app (técnicos y fundamentales), la forma
// de operar de la persona, la prohibición de elegir y el formato JSON para
// poder comprobar que no inventa ningún nivel.
export const PROMPT_2 = `Actúa como un Trader Profesional de Acción del Precio y Flujo de Órdenes (Order Flow). Analiza la estructura de mercado del par {par} basándote en los siguientes datos.
Datos de entrada: Tendencia en Diario (D1): {tendencia} · Tendencia en 4 Horas (H4): {h4} · Niveles clave de liquidez/soporte/resistencia: {niveles} · Comportamiento reciente de las velas: {velas}.
Tu tarea: Define la estructura de mercado actual (Tendencia, Rango o Transición). Identifica dónde está la liquidez institucional más probable (Buy-side o Sell-side liquidity) que el mercado podría buscar antes de moverse en la dirección de la tendencia. Proporciona 2 escenarios operativos claros: Escenario A (Continuación de tendencia) y Escenario B (Invalidación y reversión), con sus niveles de precio exactos.`

export const SISTEMA_ESCENARIOS = `${SISTEMA_COMUN}
Vas a analizar un par con TODAS las herramientas de la app que vienen en DATOS: técnicas (tendencia, medias, RSI, ATR, soportes y resistencias, pivote, Bollinger, Fibonacci, FVG, fuerza de las divisas, compresión) y fundamentales (calendario, tasas y swap, COT, correlaciones, estacionalidad), más la forma de operar de la persona ("estilo") y su perfil de riesgo.
- Los dos escenarios van en direcciones OPUESTAS: uno de compra y otro de venta.
- Cada nivel (entrada, Stop-loss, Take-profit) tiene que ser un precio que ESTÉ en DATOS: el precio actual, un soporte, una resistencia, el pivote, una media, una banda, un nivel de Fibonacci o un borde de FVG. No inventes niveles.
- En "resumen", "condicion", "invalida" y "que_vigilar" NO digas cuál de los dos escenarios es mejor.
- Tu opinión sobre cuál de los dos ves más probable va SOLO en "opinion_ia", y la app la enseña con el rótulo "${ROTULO_OPINION}". La decisión es de la persona.
- Si falta un dato (por ejemplo la tendencia en H4, que la app no calcula), dilo en "datos_que_faltan".
Responde SOLO con un objeto JSON, sin texto antes ni después y sin \`\`\`, con exactamente estas claves:
{"estructura": "Tendencia" | "Rango" | "Transición",
 "liquidez": "Buy-side" | "Sell-side" | "sin dato",
 "resumen": "texto en español de 80 palabras como mucho: lo técnico y lo fundamental",
 "escenario_a": {"nombre": "Continuación de tendencia", "lado": "COMPRA" | "VENTA", "condicion": "qué tendría que pasar", "entrada": número, "sl": número, "tp": número, "invalida": "qué lo invalida"},
 "escenario_b": {"nombre": "Invalidación y reversión", "lado": "COMPRA" | "VENTA", "condicion": "texto", "entrada": número, "sl": número, "tp": número, "invalida": "texto"},
 "que_vigilar": [lista de textos cortos],
 "opinion_ia": {"escenario": "A" | "B", "lado": el lado de ese escenario, "por_que": "texto en español de 50 palabras como mucho"},
 "datos_que_faltan": [lista de textos]}`

// ── La búsqueda en internet (Néstor, 2026-12-07) ─────────────────────────
// «algunos traders les gusta hacer comparaciones: lo que analizo y lo que
// investigo por internet». La persona marca una casilla y, solo en la consulta
// libre y en los dos escenarios, el asistente puede buscar en internet para
// CONTRASTAR con los datos de la app. Nunca en «Explícamelo» (esas se guardan en
// la caja y las lee todo el mundo) ni en la medición diaria.
//
// ⚠️ LOS NÚMEROS SIGUEN SIENDO DE LA APP. Lo de internet va aparte y rotulado,
// con el sitio de donde sale. En los dos escenarios los niveles se siguen
// comprobando contra los datos de la app (`validarEscenarios`): un nivel sacado
// de internet NO se enseña.
//
// ⚠️ CUESTA MÁS: OpenRouter cobra cada búsqueda (Exa, 0,007 USD, con hasta 10
// resultados) más lo que el asistente lee de cada página. Por eso: máximo 2
// búsquedas por consulta, 4 resultados, 2.000 letras por resultado, y un techo
// de consultas con internet al día para toda la cuenta.
// Fuente: openrouter.ai/docs/guides/features/server-tools/web-search (leída el
// 2026-12-07). El plugin viejo (`plugins: [{id: "web"}]`) está retirado.
export const TAREAS_CON_INTERNET = Object.freeze(['libre', 'escenarios'])
export const TECHO_INTERNET_DIARIO = 150
export const BUSQUEDA = Object.freeze({
  type: 'openrouter:web_search',
  parameters: { engine: 'exa', max_results: 4, max_uses: 2, max_characters: 2000 },
})
export const MAX_FUENTES = 8

export const EXTRA_INTERNET = `
EN ESTA CONSULTA LA PERSONA PIDIÓ QUE BUSQUES TAMBIÉN EN INTERNET: tienes una herramienta para buscar. Úsala para contrastar con noticias y análisis recientes de fuentes reconocidas.
- Separa siempre lo que dicen los DATOS de la app y lo que encontraste en internet ("Según la app…", "En internet…").
- Di de qué sitio sale cada cosa que traes de internet.
- Si internet da un número distinto del de la app, dilo como una diferencia: no cambies el número de la app.
- Di si lo que encontraste COINCIDE o NO COINCIDE con lo que dicen los datos de la app, y por qué podría ser.
- Si no encuentras nada útil, dilo.
- Las reglas de la opinión y la frase final no cambian.`

export const EXTRA_INTERNET_LIBRE = `${EXTRA_INTERNET}
- En esta consulta puedes escribir hasta 260 palabras.`

export const EXTRA_INTERNET_ESCENARIOS = `${EXTRA_INTERNET}
- Los niveles (entrada, Stop-loss, Take-profit) siguen saliendo SOLO de DATOS: nunca de internet.
- Añade al objeto JSON la clave "internet": "texto en español de 90 palabras como mucho: qué encontraste en internet, de qué sitio, y si coincide o no con los datos de la app".`

/** Las instrucciones de una tarea, con o sin internet. */
export function sistemaDe(tarea, internet = false) {
  const t = TAREAS[tarea]
  if (!t) return null
  if (!internet || !TAREAS_CON_INTERNET.includes(tarea)) return t.sistema
  return t.sistema + (tarea === 'libre' ? EXTRA_INTERNET_LIBRE : EXTRA_INTERNET_ESCENARIOS)
}

// `maxDatos`: cuánto pueden ocupar los datos de una consulta. El análisis
// completo trae todas las herramientas y ocupa más que una noticia.
export const TAREAS = Object.freeze({
  explica: { sistema: SISTEMA_EXPLICA, maxTokens: 400, formato: 'texto', maxDatos: 20000 },
  audita: { sistema: SISTEMA_AUDITA, maxTokens: 600, formato: 'json', maxDatos: 20000 },
  sentimiento: { sistema: SISTEMA_SENTIMIENTO, maxTokens: 600, formato: 'json', maxDatos: 20000 },
  libre: { sistema: SISTEMA_LIBRE, maxTokens: 600, formato: 'texto', maxDatos: 20000 },
  escenarios: { sistema: SISTEMA_ESCENARIOS, maxTokens: 900, formato: 'json', maxDatos: 40000 },
})

// Rellena {clave} con el valor; lo que falte queda como «no hay» en vez de
// como «{clave}», que Qwen leería como parte del texto.
export function rellenar(plantilla, valores) {
  return plantilla.replace(/\{(\w+)\}/g, (_, k) => {
    const v = valores?.[k]
    return v === undefined || v === null || v === '' ? 'no hay' : String(v)
  })
}

/**
 * Los mensajes que se le mandan a Qwen para una tarea. La app solo elige la
 * TAREA y manda los DATOS; las instrucciones salen de aquí. Así nadie puede
 * cambiar desde el teléfono lo que Qwen tiene prohibido.
 */
export function mensajesDe(tarea, datos, { internet = false } = {}) {
  const t = TAREAS[tarea]
  if (!t) return null
  const d = datos && typeof datos === 'object' ? datos : {}
  let usuario
  if (tarea === 'audita') {
    usuario = `${rellenar(PROMPT_4, d.prompt ?? {})}\n\nDATOS (los pone la app):\n${JSON.stringify(d.analisis ?? null)}`
  } else if (tarea === 'sentimiento') {
    usuario = `${rellenar(PROMPT_3, d.prompt ?? {})}\n\nDATOS (los pone la app):\n${JSON.stringify(d.contexto ?? null)}`
  } else if (tarea === 'escenarios') {
    usuario = `${rellenar(PROMPT_2, d.prompt ?? {})}\n\nDATOS (los pone la app):\n${JSON.stringify(d.analisis ?? null)}`
  } else if (tarea === 'libre') {
    usuario = `PREGUNTA de la persona:\n${String(d.pregunta ?? '').slice(0, MAX_PREGUNTA)}\n\nDATOS (los pone la app):\n${JSON.stringify(d.contexto ?? null)}`
  } else {
    usuario = `Explícame esto en palabras sencillas.\n\nDATOS (los pone la app):\n${JSON.stringify(d)}`
  }
  return [
    { role: 'system', content: sistemaDe(tarea, internet) },
    { role: 'user', content: usuario },
  ]
}

// ─────────────────────────────────────────────────────────────────────────
// HABLAR CON QWEN
// ─────────────────────────────────────────────────────────────────────────
// Siempre en modo continuo (stream): con el «modo de pensar» encendido algunos
// modelos de Qwen solo responden así, y leerlo continuo vale igual para los
// dos casos. Al final pide el recuento de tokens, que es lo que se cobra.

/** Lee una respuesta continua (SSE) de Qwen y la junta. */
export function juntarSSE(texto) {
  let contenido = ''
  let razonamiento = ''
  let uso = null
  let modelo = null
  const fuentes = []
  for (const linea of String(texto).split('\n')) {
    const l = linea.trim()
    if (!l.startsWith('data:')) continue
    const cuerpo = l.slice(5).trim()
    if (!cuerpo || cuerpo === '[DONE]') continue
    let j
    try {
      j = JSON.parse(cuerpo)
    } catch {
      continue
    }
    if (j.model) modelo = j.model
    if (j.usage) uso = j.usage
    const d = j.choices?.[0]?.delta
    if (d?.content) contenido += d.content
    // Las páginas que leyó al buscar en internet llegan como anotaciones
    // `url_citation` (en el trozo o en el mensaje final).
    for (const a of [...(d?.annotations ?? []), ...(j.choices?.[0]?.message?.annotations ?? [])]) {
      const c = a?.url_citation ?? a
      if (a?.type === 'url_citation' && typeof c?.url === 'string') fuentes.push({ url: c.url, titulo: typeof c.title === 'string' ? c.title : '' })
    }
    // Alibaba lo llama `reasoning_content`; OpenRouter, `reasoning`.
    if (d?.reasoning_content) razonamiento += d.reasoning_content
    else if (typeof d?.reasoning === 'string') razonamiento += d.reasoning
  }
  return { contenido, razonamiento, uso, modelo, fuentes: limpiarFuentes(fuentes) }
}

/** Solo direcciones http(s), sin repetir, y como mucho `MAX_FUENTES`. */
export function limpiarFuentes(xs) {
  const vistas = new Set()
  const salida = []
  for (const f of Array.isArray(xs) ? xs : []) {
    const url = typeof f?.url === 'string' ? f.url.trim() : ''
    if (!/^https?:\/\//i.test(url) || url.length > 500 || vistas.has(url)) continue
    vistas.add(url)
    salida.push({ url, titulo: String(f.titulo ?? '').slice(0, 160) })
    if (salida.length >= MAX_FUENTES) break
  }
  return salida
}

/**
 * Una consulta a Qwen. Devuelve siempre un objeto: `{ ok: true, … }` o
 * `{ ok: false, estado, detalle }`. Nunca lanza por un fallo de Qwen, para que
 * quien llama pueda devolver la consulta al contador.
 */
export async function preguntarQwen({ llave, direccion, modelo, mensajes, maxTokens = 600, pensar = false, temperatura = 0.15, internet = false, fetchFn = fetch }) {
  const t0 = Date.now()
  const openrouter = esOpenRouter(direccion)
  const cuerpo = {
    model: modelo,
    messages: mensajes,
    temperature: temperatura,
    max_tokens: maxTokens,
    stream: true,
    stream_options: { include_usage: true },
  }
  // El «modo de pensar» se pide distinto en cada sitio. OpenRouter además
  // devuelve el coste de verdad de cada consulta si se le pide (`usage`), y
  // así no hace falta calcularlo con una tabla de precios que envejece.
  if (openrouter) {
    cuerpo.reasoning = { enabled: pensar }
    cuerpo.usage = { include: true }
    // La búsqueda en internet solo existe en OpenRouter.
    if (internet) cuerpo.tools = [BUSQUEDA]
  } else {
    cuerpo.enable_thinking = pensar
  }
  const cabeceras = { authorization: `Bearer ${llave}`, 'content-type': 'application/json' }
  if (openrouter) {
    // Opcionales: solo sirven para que en el panel de OpenRouter se vea de qué
    // app vienen las consultas.
    cabeceras['http-referer'] = ORIGENES[0]
    cabeceras['x-title'] = 'Nestor Forex'
  }
  let r
  try {
    r = await fetchFn(`${direccion}/chat/completions`, {
      method: 'POST',
      headers: cabeceras,
      body: JSON.stringify(cuerpo),
    })
  } catch (e) {
    return { ok: false, estado: 0, detalle: `sin conexión: ${e?.message ?? e}`, ms: Date.now() - t0 }
  }
  const texto = await r.text()
  if (!r.ok) return { ok: false, estado: r.status, detalle: texto.slice(0, 300), ms: Date.now() - t0 }
  const j = juntarSSE(texto)
  return { ok: true, ...j, ms: Date.now() - t0 }
}

// ─────────────────────────────────────────────────────────────────────────
// QUIÉN PREGUNTA
// ─────────────────────────────────────────────────────────────────────────

function b64urlAJson(s) {
  const b = s.replace(/-/g, '+').replace(/_/g, '/')
  const relleno = b + '='.repeat((4 - (b.length % 4)) % 4)
  return JSON.parse(atob(relleno))
}

/**
 * Lee el token de Firebase SIN fiarse de él: solo saca el uid y comprueba que
 * es de este proyecto y no ha caducado. Quien comprueba la firma de verdad es
 * Firestore en `fichaDe`, que rechaza un token falso.
 */
export function leerToken(token, ahoraMs = Date.now()) {
  if (typeof token !== 'string') return null
  const partes = token.split('.')
  if (partes.length !== 3) return null
  let p
  try {
    p = b64urlAJson(partes[1])
  } catch {
    return null
  }
  if (p.aud !== PROYECTO_FIREBASE) return null
  if (p.iss !== `https://securetoken.google.com/${PROYECTO_FIREBASE}`) return null
  if (!(typeof p.exp === 'number' && p.exp * 1000 > ahoraMs)) return null
  const uid = p.user_id || p.sub
  if (typeof uid !== 'string' || !/^[A-Za-z0-9]{10,128}$/.test(uid)) return null
  return { uid, email: typeof p.email === 'string' ? p.email.toLowerCase() : null, verificado: p.email_verified === true }
}

/** La ficha de la persona, leída CON SU token. `null` si Firestore no la da. */
export async function fichaDe(uid, token, fetchFn = fetch) {
  const url = `https://firestore.googleapis.com/v1/projects/${PROYECTO_FIREBASE}/databases/(default)/documents/users/${uid}`
  let r
  try {
    r = await fetchFn(url, { headers: { authorization: `Bearer ${token}` } })
  } catch {
    return null
  }
  if (!r.ok) return null
  const j = await r.json()
  const f = j?.fields ?? {}
  return {
    estado: f.estado?.stringValue ?? null,
    email: f.email?.stringValue?.toLowerCase() ?? null,
    // `undefined` si la ficha no tiene plan: es la plataforma completa.
    plan: f.plan?.stringValue,
  }
}

/** El día de hoy en la hora de Colombia, como 'AAAA-MM-DD'. */
export function diaLocal(ahoraMs = Date.now()) {
  return new Date(ahoraMs + DESFASE_HORAS * 3600 * 1000).toISOString().slice(0, 10)
}

/**
 * El plan de una ficha. La misma regla que `planDe` de la app: SIN plan es la
 * completa (los miembros de antes); un plan que no se reconoce es `null`.
 */
export function planDeFicha(plan) {
  if (plan === undefined || plan === null || plan === '') return 'completa'
  return Object.hasOwn(PLANES_PUENTE, plan) ? plan : null
}

/** Las preguntas al día. El administrador, sin límite; un plan raro, 0. */
export function limiteDe(email, plan) {
  if (email && email === CORREO_ADMIN) return LIMITE_ADMIN
  const p = planDeFicha(plan)
  return p === null ? 0 : PLANES_PUENTE[p]
}

// ─────────────────────────────────────────────────────────────────────────
// LA CAJA DE EXPLICACIONES (2026-12-06)
// ─────────────────────────────────────────────────────────────────────────
// La explicación de una noticia es la MISMA para todos los suscriptores. La
// primera persona que la pide gasta una consulta; a las demás se les entrega
// guardada y NO les cuenta (lo eligió Néstor el 2026-12-06). Así los botones
// «Explícamelo» casi no gastan las 5 consultas del día, y además sale más
// barato: se le pregunta a Qwen una vez por noticia, no una por persona.
//
// ⚠️ La clave lleva la VERSIÓN de las instrucciones y el MODELO: una
// explicación hecha con otras instrucciones no se entrega como si fuera de
// éstas. Y lleva los datos con las claves ordenadas, para que el mismo dato
// mandado en otro orden no cuente como otro.
// ⚠️ Solo se guarda una explicación que termina con el aviso: una respuesta
// cortada o rara no se le entrega a todos los demás.

/** El JSON de un valor con las claves de los objetos ordenadas. */
export function jsonEstable(v) {
  if (Array.isArray(v)) return `[${v.map(jsonEstable).join(',')}]`
  if (v && typeof v === 'object') {
    return `{${Object.keys(v).sort().filter((k) => v[k] !== undefined).map((k) => `${JSON.stringify(k)}:${jsonEstable(v[k])}`).join(',')}}`
  }
  return JSON.stringify(v ?? null)
}

export async function claveExplicacion(datos, modelo) {
  const texto = `${VERSION}|${modelo}|${jsonEstable(datos ?? null)}`
  const huella = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(texto))
  const hex = [...new Uint8Array(huella)].map((b) => b.toString(16).padStart(2, '0')).join('')
  return `x:${hex}`
}

export function sePuedeGuardar(texto) {
  return typeof texto === 'string' && texto.includes(AVISO_FINAL)
}

// ─────────────────────────────────────────────────────────────────────────
// LA PUERTA
// ─────────────────────────────────────────────────────────────────────────

function cabecerasCors(origen) {
  const h = { 'content-type': 'application/json; charset=utf-8', vary: 'origin' }
  if (ORIGENES.includes(origen)) {
    h['access-control-allow-origin'] = origen
    h['access-control-allow-headers'] = 'authorization, content-type'
    h['access-control-allow-methods'] = 'POST, OPTIONS'
  }
  return h
}

function responder(cuerpo, estado, origen) {
  return new Response(JSON.stringify(cuerpo), { status: estado, headers: cabecerasCors(origen) })
}

/**
 * Atiende una pregunta. Separado de `fetch` para poder probarlo sin Cloudflare:
 * todo lo de fuera (Qwen, Firestore, el contador) entra por `env` y `fetchFn`.
 */
export async function atender(req, env, { fetchFn = fetch, ahoraMs = Date.now() } = {}) {
  const origen = req.headers.get('origin') || ''
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cabecerasCors(origen) })
  if (req.method === 'GET') return responder({ ok: true, version: VERSION, revision: REVISION }, 200, origen)
  if (req.method !== 'POST') return responder({ ok: false, codigo: 'metodo' }, 405, origen)

  // ⚠️ Sin llave o sin contador no se atiende a nadie, y se dice. Un puente
  // que contesta «nada» en silencio se confunde con uno que funciona.
  // La llave de OpenRouter; `QWEN_KEY` solo por si algún día vuelve Alibaba.
  const llave = env.OPENROUTER_KEY || env.QWEN_KEY
  if (!llave) return responder({ ok: false, codigo: 'sinLlave' }, 503, origen)
  if (!env.CUENTAS) return responder({ ok: false, codigo: 'sinContador' }, 503, origen)

  const token = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '')
  const quien = leerToken(token, ahoraMs)
  if (!quien) return responder({ ok: false, codigo: 'sinSesion' }, 401, origen)

  const ficha = await fichaDe(quien.uid, token, fetchFn)
  if (!ficha) return responder({ ok: false, codigo: 'sinSesion' }, 401, origen)
  // ⚠️ Con el correo CONFIRMADO (revisión de seguridad, 2026-12-25), igual que
  // `esAdmin()` de las reglas de Firestore desde el 2026-12-18: el correo solo
  // no basta para ser el administrador sin límite.
  const esAdmin = quien.email === CORREO_ADMIN && quien.verificado
  if (ficha.estado !== 'aprobado' && !esAdmin) return responder({ ok: false, codigo: 'noAprobado' }, 403, origen)
  // El plan (2026-12-15). Un plan que no se reconoce no da preguntas: solo lo
  // escribe el administrador, así que es un error de escritura.
  const plan = planDeFicha(ficha.plan)
  if (plan === null && !esAdmin) return responder({ ok: false, codigo: 'sinPlan' }, 403, origen)
  const esPrueba = !esAdmin && plan === 'prueba'

  let pedido
  try {
    pedido = await req.json()
  } catch {
    return responder({ ok: false, codigo: 'pedidoRaro' }, 400, origen)
  }
  const tarea = pedido?.tarea
  if (!TAREAS[tarea]) return responder({ ok: false, codigo: 'tareaDesconocida' }, 400, origen)
  // Los datos de una consulta normal ocupan unos pocos KB. Un tope evita que
  // alguien mande un libro entero y lo pague Néstor.
  if (JSON.stringify(pedido.datos ?? null).length > TAREAS[tarea].maxDatos) return responder({ ok: false, codigo: 'datosGrandes' }, 413, origen)
  if (tarea === 'libre') {
    const pregunta = pedido.datos?.pregunta
    if (typeof pregunta !== 'string' || !pregunta.trim()) return responder({ ok: false, codigo: 'sinPregunta' }, 400, origen)
    if (pregunta.length > MAX_PREGUNTA) return responder({ ok: false, codigo: 'preguntaLarga', max: MAX_PREGUNTA }, 413, origen)
  }
  // Internet solo si la persona lo pidió y la tarea lo admite.
  const internet = pedido.internet === true && TAREAS_CON_INTERNET.includes(tarea)
  // ⚠️ La prueba gratis no busca en internet (Néstor, 2026-12-15). Se dice en
  // vez de contestar sin internet a escondidas: la persona marcó la casilla.
  if (internet && esPrueba) return responder({ ok: false, codigo: 'sinInternetPrueba' }, 403, origen)
  // ⚠️ El modelo lo decide el PUENTE, nunca el teléfono: si la app pudiera
  // pedir otro, alguien podría elegir el más caro. `QWEN_MODELO` en Cloudflare
  // sirve para cambiarlo sin volver a pegar el archivo.
  const modelo = env.QWEN_MODELO || MODELOS[MODELO_ELEGIDO]

  // ── El contador ────────────────────────────────────────────────────────
  // ⚠️ Se cuenta ANTES de preguntar y se devuelve si Qwen falla. Al revés, dos
  // preguntas a la vez podrían pasar las dos por la última consulta del día.
  // El contador de Cloudflare (KV) tarda unos segundos en ponerse de acuerdo
  // consigo mismo, así que en el peor caso alguien saca una consulta de más:
  // es aceptable, y lo que no lo sería es que le faltara una que pagó.
  const dia = diaLocal(ahoraMs)
  const claveUsuario = `u:${quien.uid}:${dia}`
  // Las pruebas gratis cuentan en su propio techo (`p:`), nunca en el de
  // toda la cuenta (`t:`): así no le quitan preguntas a quien paga.
  const claveTotal = esPrueba ? `p:${dia}` : `t:${dia}`
  const techo = esPrueba ? TECHO_PRUEBA_DIARIO : TECHO_DIARIO_TOTAL
  const claveInternet = `i:${dia}`
  const usadas = Number(await env.CUENTAS.get(claveUsuario)) || 0
  const total = Number(await env.CUENTAS.get(claveTotal)) || 0
  const conInternet = internet ? Number(await env.CUENTAS.get(claveInternet)) || 0 : 0
  const limite = limiteDe(esAdmin ? quien.email : null, ficha.plan)
  // ⚠️ Infinity no existe en JSON: al teléfono le llega `null`, que la app lee
  // como «sin límite».
  const limiteJson = Number.isFinite(limite) ? limite : null

  // ── La caja: una explicación ya hecha se entrega sin contar ────────────
  // Va ANTES del límite: quien ya gastó sus 5 puede seguir leyendo las
  // explicaciones que otros pidieron, porque no cuestan nada.
  const claveCaja = tarea === 'explica' ? await claveExplicacion(pedido.datos, modelo) : null
  if (claveCaja) {
    const guardada = await env.CUENTAS.get(claveCaja)
    if (guardada) {
      return responder({ ok: true, tarea, version: VERSION, modelo, texto: guardada, guardada: true, usadas, limite: limiteJson, tokens: null }, 200, origen)
    }
  }

  if (usadas >= limite) return responder({ ok: false, codigo: 'limiteDiario', usadas, limite: limiteJson }, 429, origen)
  if (total >= techo) return responder({ ok: false, codigo: esPrueba ? 'techoPrueba' : 'techoTotal' }, 429, origen)
  if (internet && conInternet >= TECHO_INTERNET_DIARIO) return responder({ ok: false, codigo: 'techoInternet' }, 429, origen)
  const dosDias = 2 * 24 * 3600
  await env.CUENTAS.put(claveUsuario, String(usadas + 1), { expirationTtl: dosDias })
  await env.CUENTAS.put(claveTotal, String(total + 1), { expirationTtl: dosDias })
  if (internet) await env.CUENTAS.put(claveInternet, String(conInternet + 1), { expirationTtl: dosDias })

  const r = await preguntarQwen({
    llave,
    direccion: env.QWEN_DIRECCION || DIRECCIONES[0],
    modelo,
    mensajes: mensajesDe(tarea, pedido.datos, { internet }),
    // Con internet la respuesta trae además lo que encontró: algo más de sitio.
    maxTokens: TAREAS[tarea].maxTokens + (internet ? 300 : 0),
    internet,
    fetchFn,
  })

  if (!r.ok) {
    await env.CUENTAS.put(claveUsuario, String(usadas), { expirationTtl: dosDias })
    await env.CUENTAS.put(claveTotal, String(total), { expirationTtl: dosDias })
    if (internet) await env.CUENTAS.put(claveInternet, String(conInternet), { expirationTtl: dosDias })
    console.log(`Qwen falló (${modelo}): ${r.estado} ${r.detalle}`)
    return responder({ ok: false, codigo: 'qwenFallo' }, 502, origen)
  }

  if (claveCaja && sePuedeGuardar(r.contenido)) {
    await env.CUENTAS.put(claveCaja, r.contenido, { expirationTtl: DIAS_CAJA * 24 * 3600 })
  }

  // La consulta libre: la línea de la opinión se quita del texto y viaja
  // aparte, para poder medirla sin que la persona la vea dos veces.
  const { texto, opinion } = tarea === 'libre' ? extraerOpinion(r.contenido) : { texto: r.contenido, opinion: null }

  return responder(
    {
      ok: true,
      tarea,
      version: VERSION,
      modelo,
      texto,
      opinion,
      rotuloOpinion: ROTULO_OPINION,
      guardada: false,
      internet,
      fuentes: internet ? r.fuentes ?? [] : [],
      usadas: usadas + 1,
      limite: limiteJson,
      tokens: r.uso ? { entrada: r.uso.prompt_tokens ?? null, salida: r.uso.completion_tokens ?? null } : null,
    },
    200,
    origen
  )
}

export default {
  async fetch(req, env) {
    try {
      return await atender(req, env)
    } catch (e) {
      console.log(`✗ puente: ${e?.stack ?? e}`)
      return responder({ ok: false, codigo: 'interno' }, 500, req.headers.get('origin') || '')
    }
  },
}

import { PARAMS_SOMBRA, bandas, posicionDe, reglaBollinger } from './bollinger.js'
import { compresionDe, fibonacci, nivelDe, posicionEnRango, velasEstrechas } from './compresion.js'
import { matrizCorrelacion, paresQueVanJuntos, riesgoEntreSenales } from './correlacion.js'
import { huecosVivos } from './fvg.js'
import { mediasDe } from './medias.js'
import { pivoteClasico } from './analizador.js'
import { crearT } from './i18n/crearT.js'
import { IDIOMA_BASE } from './i18n/idiomas.js'
import { VENTAS_PAUSADAS } from './reglas.js'

// Cálculos del barrido, portados tal cual de los prototipos
// (Nestor Forex.dc.html / Barrido Forex Diario.dc.html).

export const CCY = ['USD', 'EUR', 'GBP', 'JPY', 'CHF', 'AUD', 'NZD', 'CAD']

export const PAIRS = [
  ['EUR', 'USD'],
  ['GBP', 'USD'],
  ['USD', 'JPY'],
  ['USD', 'CHF'],
  ['USD', 'CAD'],
  ['AUD', 'USD'],
  ['NZD', 'USD'],
  ['EUR', 'CHF'],
  ['EUR', 'CAD'],
  ['EUR', 'NZD'],
  ['GBP', 'CAD'],
  ['GBP', 'JPY'],
  ['NZD', 'CHF'],
  ['NZD', 'CAD'],
]

// Los tres indicadores se EXPORTAN solo para poder probarlos contra valores de
// referencia publicados (scripts/prueba-indicadores.mjs). Ninguna pantalla los
// usa directamente: el barrido los consume aquí dentro.
//
// Se exportan a propósito y no "por si acaso": mientras estuvieron privados
// nada comprobaba que el RSI siguiera siendo el RSI. Estaban bien, pero por
// buen trabajo, no por protección — cualquiera podía romperlos sin que nada
// avisara. Son la base de la que salen el stop, el objetivo y las señales.
// Las medias que enseña el Analizador (2026-11-15). En esta app cada vela es un
// DÍA, así que son las clásicas del gráfico diario: 20 (un mes de mercado), 50
// (un trimestre) y 200 (casi un año). ⚠️ La EMA de 200 sale vacía: haría falta
// el triple de velas de las que se bajan (ver `VECES_EMA` en `medias.js`).
//
// ⚠️ PRIMO: en Intradía las velas son HORAS y los periodos son otros. Copiar
// estos allí sería traerse días donde hay horas.
// La fuerza de cada divisa: su cambio contra cada una de las otras siete en
// tres ventanas de velas, con estos pesos, y el promedio. Se exportan para que
// el curso (módulo 4) LEA los números en vez de escribirlos. PRIMO: las
// ventanas son de cada app (velas diarias o de una hora).
export const VENTANAS_FUERZA = Object.freeze([1, 5, 20])
export const PESOS_FUERZA = Object.freeze([0.2, 0.4, 0.4])

// Cuántas velas miran el RSI y el ATR. Se exportan para que el curso (módulo
// 5) diga el número que la app usa de verdad, en vez de llevarlo escrito.
export const PERIODO_RSI = 14
export const PERIODO_ATR = 14

export const PERIODOS_MEDIAS = Object.freeze({ sma: [20, 50, 200], ema: [20, 50, 200] })

export const emaLast = (c, p) => {
  const k = 2 / (p + 1)
  let e = c.slice(0, p).reduce((a, b) => a + b) / p
  for (let i = p; i < c.length; i++) e = c[i] * k + e * (1 - k)
  return e
}

// Cuántas velas se dejan fuera para calcular el ATR «de antes» con el que se
// compara el de ahora (la compresión).
//
// ⚠️ ES EL MISMO NÚMERO QUE EN LA APP HERMANA, y por una vez eso NO rompe la
// regla de que lo medido en una app no vale en la otra: la pregunta es «el ATR
// de esta ventana contra el de la anterior», y la ventana del ATR son 14
// VELAS en las dos. Doce velas atrás es dejar la ventana anterior casi sin
// solape — y eso se cuenta en velas, no en horas de reloj.
//
// Lo que sí es distinto, y por eso los umbrales de la tarjeta son PRIMOS: un
// cociente de 0,70 en velas de un día no significa lo mismo que en velas de
// una hora.
export const VELAS_ATRAS_COMPRESION = 12

// ⚠️⚠️ LOS CORTES DE LA ETIQUETA SON DE PRESENTACIÓN: dicen QUÉ TAN RARO es un
// valor, nunca qué hacer con él.
//
// Viven aquí, en un archivo PRIMO, y no en `compresion.js`, que es GEMELO: un
// cociente de 0,87 no significa lo mismo en velas de un día que en velas de
// una hora. Lo que se comparte entre apps es la fórmula, nunca el umbral.
//
// ⚠️ AHORA SÍ SALEN DE LOS DATOS, y la primera versión NO. Hasta el
// 2026-10-30 eran fracciones redondas elegidas a mano (0,75 · 0,9 · 1,25),
// porque la única distribución disponible al escribirlas eran los 14 pares del
// barrido de HOY — y catorce números del mismo instante comparten el mercado
// entre sí: no son una distribución, son un punto. `medir-compresion.mjs`
// midió 2.496 observaciones sobre 1.337 días y salió esto:
//
//   mín 0,45 · p10 0,87 · p25 0,92 · mediana 0,99 · p75 1,06 · p90 1,17 · máx 12,64
//
// La compresión real es MUCHO más estrecha de lo que supuse, así que dos de
// las cuatro etiquetas eran decorativas: «muy apretado» pedía bajar de 0,75
// —por debajo del p10— y «más suelto» pedía pasar de 1,25, por encima del p90.
// Un par casi nunca llegaba a merecerlas.
//
// Los cortes son ahora PERCENTILES de esa distribución y no números redondos:
// p10 · p25 · p90. O sea ~10 % «muy apretado», ~15 % «algo», ~65 % normal y
// ~10 % «más suelto», con lo que cada palabra aparece y significa «esto está
// en el 10 % más estrecho de lo que hace este mercado».
//
// ⚠️ Lo que NO cambia con esto: la pantalla enseña SIEMPRE el número al lado
// de la etiqueta. La palabra orienta, el número es el dato. Y la compresión
// sigue sin decidir ni una señal en esta app — el filtro se midió el
// 2026-10-27 y NO pasó el listón (47 operaciones en el montón comprimido, y
// los márgenes se solapan).
export const UMBRALES_COMPRESION = { muy: 0.87, algo: 0.92, ancho: 1.17 }

// Qué fracción del rango mediano hace «estrecha» a una vela, para contar
// cuántas seguidas lleva el par. Mismo aviso que arriba: de presentación.
// Hasta dónde llega la barra de la tarjeta. PRIMO como los umbrales: aquí el
// ATR recorre la serie entera, así que el cociente se mueve en un rango más
// ancho que en la app hermana, donde la ventana dura de 60 velas lo aprieta.
//
// ⚠️ Baja de 2 a 1,5 el 2026-10-30, por el mismo motivo medido que movió los
// cortes: con el tope en 2, el tramo donde de verdad vive el dato (p10 0,87 a
// p90 1,17) ocupaba del 43 % al 59 % de la barra, o sea que catorce barras se
// veían casi iguales. Es el defecto que la app hermana ya tuvo y se arregló
// bajando su tope a 1,3 — aquí 1,5 porque el rango es algo más ancho.
//
// Lo que pasa de 1,5 se queda tope, a propósito: por encima del p90 el detalle
// no lo aporta la barra, lo aportan la etiqueta y el número de al lado.
export const TOPE_BARRA_COMPRESION = 1.5

export const FRACCION_VELA_ESTRECHA = 0.6

// El movimiento mínimo, en veces el ATR, para que valga la pena dibujar
// niveles de Fibonacci. Por debajo de esto los cinco niveles caen a décimas de
// pip unos de otros: eso no son niveles, es ruido con cinco etiquetas encima.
export const MIN_ATR_FIBONACCI = 2

// El ATR de siempre (Wilder), con el rango real de cada día: el mayor de
// —cuánto se movió el día, distancia del máximo al cierre anterior, distancia
// del mínimo al cierre anterior—. Los dos últimos cuentan el hueco entre
// días, que el método de abajo se pierde entero.
export const atrWilder = (highs, lows, closes, p = PERIODO_ATR) => {
  const tr = []
  for (let i = 1; i < closes.length; i++) {
    tr.push(
      Math.max(
        highs[i] - lows[i],
        Math.abs(highs[i] - closes[i - 1]),
        Math.abs(lows[i] - closes[i - 1])
      )
    )
  }
  if (tr.length < p) return 0
  let a = tr.slice(0, p).reduce((x, y) => x + y, 0) / p
  for (let i = p; i < tr.length; i++) a = (a * (p - 1) + tr[i]) / p
  return a
}

// ─────────────────────────────────────────────────────────────────────────
// MARCOS TEMPORALES: la misma serie mirada de lejos
// ─────────────────────────────────────────────────────────────────────────
//
// La idea la sugirió Néstor tras ver una app de escritorio que anuncia
// "confluencia ponderada de 15m, 1h, 4h y 1D". Aquí las velas son DIARIAS, así
// que los marcos equivalentes son diario, semanal y mensual.
//
// ⚠️ NO se aproxima multiplicando el periodo de la media (una EMA100 diaria NO
// es una EMA20 semanal). Se reagrupa la serie de verdad, quedándose con el
// último cierre de cada semana y de cada mes, y sobre ESA serie se calculan las
// medias. Es lo que ve un operador cuando cambia el gráfico a semanal.
//
// La clave de semana sale del número de semanas desde el epoch, no del día de
// la semana: así dos fechas de la misma semana caen juntas aunque falten días
// por festivos, que en Forex pasa constantemente.
const claveSemana = (d) =>
  Math.floor(Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)) / 604800000)
const claveMes = (d) => d.slice(0, 7)

// Reagrupa una serie diaria quedándose con el último cierre de cada periodo.
// Recorre hacia adelante y va pisando el último valor del grupo abierto, así
// que el cierre de un periodo a medias es el del último día que hay — que es
// exactamente lo que enseña un gráfico semanal el miércoles.
export const reagrupar = (fechas, closes, claveDe) => {
  const salida = []
  let anterior = null
  for (let i = 0; i < fechas.length; i++) {
    const clave = claveDe(fechas[i])
    if (clave !== anterior) {
      salida.push(closes[i])
      anterior = clave
    } else {
      salida[salida.length - 1] = closes[i]
    }
  }
  return salida
}

// La misma fórmula de tendencia que usa el marco diario (`tend`), aplicada a
// cualquier serie. Se comparte a propósito: si un día se cambia el criterio de
// "alcista", tiene que cambiar en los tres marcos a la vez o dirían cosas
// distintas sin que nadie lo hubiera decidido.
//
// ⚠️ Sin historia suficiente devuelve 'Rango', NO la tendencia que salga con
// cuatro datos. Es deliberado: un marco que no se puede calcular tiene que
// decir "no sé", y "no sé" nunca debe contar como confirmación. La consecuencia
// práctica es que el filtro de confluencia rechaza todo durante el
// calentamiento, y por eso el banco de pruebas lo sube a 140 días.
export const tendenciaDe = (serie, corta, larga) => {
  if (serie.length < larga) return 'Rango'
  const c = serie.at(-1)
  const ec = emaLast(serie, corta)
  const el = emaLast(serie, larga)
  return c > ec && ec > el ? 'Alcista' : c < ec && ec < el ? 'Bajista' : 'Rango'
}

// Periodos de cada marco. Los semanales son los diarios de la app (20/50)
// reducidos a la escala de la semana; los mensuales son cortos a propósito,
// porque el vigía solo descarga 300 días y eso son ~14 meses: pedir una EMA20
// mensual sería pedir una media que en producción NUNCA se podría calcular.
//
// Cuánta historia diaria necesita cada uno:
//   semanal EMA20 → 20 semanas ≈ 100 días
//   mensual EMA6  →  6 meses   ≈ 130 días
// Ambos caben de sobra en los 300 días que baja el vigía. Si algún día se
// alargan estos periodos, hay que comprobar que sigan cabiendo.
const SEMANAL = [10, 20]
const MENSUAL = [3, 6]

// El que se usaba cuando la fuente solo daba cierres. Se queda como respaldo
// para que la app no se rompa si algún día llegan datos sin máximo ni mínimo,
// pero subestima el movimiento real casi a la mitad — ver el comentario de
// `computarBarrido`.
const atrCierres = (closes) => {
  const L = closes.length - 1
  let sum = 0
  for (let i = L - 13; i <= L; i++) sum += Math.abs(closes[i] - closes[i - 1]) / closes[i - 1]
  return ((sum / 14) * closes[L])
}

export const rsi = (c, p = PERIODO_RSI) => {
  let g = 0
  let l = 0
  for (let i = 1; i <= p; i++) {
    const d = c[i] - c[i - 1]
    if (d > 0) g += d
    else l -= d
  }
  g /= p
  l /= p
  for (let i = p + 1; i < c.length; i++) {
    const d = c[i] - c[i - 1]
    g = (g * (p - 1) + Math.max(d, 0)) / p
    l = (l * (p - 1) + Math.max(-d, 0)) / p
  }
  return l === 0 ? 100 : 100 - 100 / (1 + g / l)
}

// fechas: array de strings YYYY-MM-DD ordenadas asc. rates: { [fecha]: { EUR, GBP, ... } } (base USD, sin USD).
/**
 * @param fechas    días, ordenados
 * @param rates     rates[fecha][divisa] = unidades de esa divisa por 1 USD
 * @param rangosPar rangosPar[fecha][par] = { h, l, c } reales de ese par ese
 *                  día. Opcional: sin él se cae al método viejo, que solo
 *                  tenía cierres.
 *
 * Sobre `rangosPar`: la app usó hasta 2026-08-09 los cierres del BCE, un
 * precio por día y sin máximo ni mínimo. Con eso el ATR se calculaba de
 * cierre a cierre y los soportes salían de los extremos de los CIERRES.
 * Al medirlo contra velas reales (`scripts/comparar-fuente.mjs`) resultó que
 * el movimiento real es un 96% mayor —casi el doble—, así que los stops
 * salían demasiado estrechos: en USD/CAD la app ponía el stop a 12 pips en un
 * par que se mueve 40 en un día tranquilo. Eso además inflaba la relación
 * riesgo/beneficio hasta números que no existen (15 a 1), porque el
 * denominador era ficticio.
 */
/**
 * Los cierres de un par sacados de la serie LARGA (ver `VELAS_MEDIAS` en
 * `scripts/lib/velas.mjs`), o null si no sirve.
 *
 * ⚠️ Solo sirve si termina EL MISMO DÍA que el barrido: una serie larga que
 * acabara un día antes daría una media de ayer junto al precio de hoy, y se
 * leería como de hoy. Entonces se usan los cierres de siempre.
 */
export function cierresLargos(largo, b, q, ultimaFecha) {
  const f = largo?.fechas
  if (!Array.isArray(f) || !f.length || f.at(-1) !== ultimaFecha || !largo.rates) return null
  const v = (c, d) => (c === 'USD' ? 1 : largo.rates[d]?.[c])
  const serie = f.map((d) => v(q, d) / v(b, d))
  return serie.every((x) => Number.isFinite(x)) ? serie : null
}

export function computarBarrido(fechas, rates, rangosPar = null, { largo = null } = {}) {
  const serie = {}
  CCY.forEach((c) => (serie[c] = fechas.map((d) => (c === 'USD' ? 1 : rates[d][c]))))
  const L = fechas.length - 1
  const px = (b, q, i) => serie[q][i] / serie[b][i]
  const chg = (b, q, k) => (px(b, q, L) / px(b, q, Math.max(0, L - k)) - 1) * 100

  const raw = {}
  CCY.forEach((b) => {
    let s = 0
    CCY.forEach((q) => {
      if (q !== b) s += VENTANAS_FUERZA.reduce((t, k, i) => t + PESOS_FUERZA[i] * chg(b, q, k), 0)
    })
    raw[b] = s / 7
  })
  const vals = Object.values(raw)
  const mn = Math.min(...vals)
  const mx = Math.max(...vals)
  const esc = {}
  CCY.forEach((c) => (esc[c] = ((raw[c] - mn) / (mx - mn)) * 10))

  // Los cierres completos de cada par, que NO viajan dentro de `pares` (serían
  // 300 números por par en el archivo que baja cada miembro). Se guardan aquí
  // solo el tiempo suficiente para calcular la correlación, unas líneas más
  // abajo, y se quedan en este ámbito.
  const seriesCierre = []

  const pares = PAIRS.map(([b, q]) => {
    const nombre = b + '/' + q
    const closes = fechas.map((_, i) => px(b, q, i))
    seriesCierre.push({ name: nombre, serie: closes })
    // Con velas reales, el máximo y el mínimo de cada día. Sin ellas se usa el
    // cierre como las dos cosas, que es exactamente el comportamiento viejo.
    const highs = fechas.map((d, i) => rangosPar?.[d]?.[nombre]?.h ?? closes[i])
    const lows = fechas.map((d, i) => rangosPar?.[d]?.[nombre]?.l ?? closes[i])
    const conRangos = Boolean(rangosPar)

    const c = closes[L]
    const e20 = emaLast(closes, 20)
    const e50 = emaLast(closes, 50)
    // Tendencia de fondo. No la usa ninguna pantalla todavía: está para que el
    // banco de pruebas pueda comprobar si exigir que la operación vaya a favor
    // del movimiento largo arregla las ventas, que es donde la app pierde.
    const e100 = emaLast(closes, 100)
    const atrAbs = conRangos ? atrWilder(highs, lows, closes) : atrCierres(closes)
    const atrPct = (atrAbs / c) * 100
    // La compresión: el movimiento de AHORA contra el de ANTES de las últimas
    // velas. Misma fórmula que la app hermana, que la tiene desde meses antes
    // (ver la cabecera de `compresion.js`): dos definiciones distintas con el
    // mismo nombre serían la etiqueta equivocada de siempre.
    //
    // ⚠️ Se calcula AQUÍ y se publica porque la app NO puede recalcularla: el
    // barrido solo le manda 20 máximos y mínimos, y esto necesita la serie
    // entera. Es el mismo motivo por el que `correl` sí se publica.
    const atrAntes =
      closes.length > VELAS_ATRAS_COMPRESION + 2
        ? conRangos
          ? atrWilder(
              highs.slice(0, -VELAS_ATRAS_COMPRESION),
              lows.slice(0, -VELAS_ATRAS_COMPRESION),
              closes.slice(0, -VELAS_ATRAS_COMPRESION),
            )
          : atrCierres(closes.slice(0, -VELAS_ATRAS_COMPRESION))
        : NaN
    const compresion = compresionDe(atrAbs, atrAntes)
    const tend = c > e20 && e20 > e50 ? 'Alcista' : c < e20 && e20 < e50 ? 'Bajista' : 'Rango'
    // La misma tendencia vista en semanal y en mensual. Son dos cadenas cortas
    // por par (28 en total), así que no engordan el barrido que baja cada
    // miembro — a diferencia de las series, que sí hay que quitar al publicar.
    const tendSem = tendenciaDe(reagrupar(fechas, closes, claveSemana), ...SEMANAL)
    const tendMes = tendenciaDe(reagrupar(fechas, closes, claveMes), ...MENSUAL)
    // Los soportes y resistencias van con los extremos REALES: es donde el
    // precio llegó y se devolvió, que es lo que hace que un nivel importe.
    // Con solo cierres se quedaban cortos y estrechaban el stop.
    const last20 = highs.slice(-20)
    const bajos20 = lows.slice(-20)
    const last10 = highs.slice(-10)
    const bajos10 = lows.slice(-10)
    return {
      name: b + '/' + q,
      b,
      q,
      c,
      e20,
      e50,
      e100,
      rsiV: rsi(closes.slice(-60)),
      atrPct,
      atrAbs,
      compresion,
      tend,
      tendSem,
      tendMes,
      dif: raw[b] - raw[q],
      hi20: Math.max(...last20),
      lo20: Math.min(...bajos20),
      hi10: Math.max(...last10),
      lo10: Math.min(...bajos10),
      dec: b === 'JPY' || q === 'JPY' ? 2 : 4,
      // El gráfico dibuja CIERRES, no máximos: es la línea del precio, no el
      // rango. (Antes `last20` eran los cierres y servía para las dos cosas.)
      serie20: closes.slice(-20),
      // Los máximos y mínimos de esos MISMOS 20 días, para que la pantalla de
      // detalle pueda dibujar velas de verdad en vez de una línea.
      //
      // ⚠️ SÍ se publican en `barrido.json`, al revés que `highs`/`lows`
      // completos. La diferencia es el tamaño, y está MEDIDO sobre el archivo
      // real de producción (2026-09-22): estos 20 son +3,1 KB sobre 11,3;
      // los 300 completos serían +41,4 KB. Ver el comentario de `vigia.mjs`.
      //
      // No cuestan ni un cálculo nuevo: `last20` y `bajos20` ya se calculan
      // aquí arriba para el soporte y la resistencia.
      altos20: last20,
      bajos20,
      // Las APERTURAS de esos mismos 20 días (2026-11-17), para que la gráfica
      // de la práctica dibuje velas de verdad. Solo si están las 20: con una
      // sola que falte no se publica nada, y la gráfica dibuja barras de
      // máximo-mínimo en vez de inventar la apertura que falta.
      abiertos20: (() => {
        const xs = fechas.slice(-20).map((d) => rangosPar?.[d]?.[nombre]?.o)
        return xs.length === 20 && xs.every(Number.isFinite) ? xs : undefined
      })(),
      // Las medias del Analizador, ya calculadas: necesitan la serie entera de
      // cierres y el barrido publicado solo lleva los últimos 20. Son 6 números.
      // ⚠️ Con la serie LARGA si la hay (vigía y publicador la piden en la
      // misma consulta, sin créditos de más), para que la EMA de 200 tenga las
      // 600 velas que pide. Las medias NO deciden ninguna señal: solo las lee
      // el Analizador. Todo lo demás de este par sigue saliendo de `closes`.
      medias: mediasDe(cierresLargos(largo, b, q, fechas.at(-1)) ?? closes, PERIODOS_MEDIAS),
      // Series completas, alineadas con `fechas`. Las usa scripts/lib/
      // resolver.mjs para saber si una señal llegó a su objetivo o a su stop:
      // hace falta el recorrido entero, no solo el último valor. Se exponen
      // desde aquí en vez de recalcularlas fuera para que no puedan quedar
      // desalineadas con lo que ve el barrido.
      //
      // A diferencia de la app hermana de intradía, aquí son EXACTAS en los 14
      // pares: se piden todos directamente a Twelve Data en vez de derivar los
      // cruces (ver el comentario de scripts/lib/velas.mjs).
      highs,
      lows,
    }
  })

  const ratesUSD = { USD: 1 }
  CCY.slice(1).forEach((c) => (ratesUSD[c] = rates[fechas[L]][c]))

  // Qué pares se mueven juntos. Es GESTIÓN DE RIESGO, no una predicción: no
  // dice a dónde va el precio, dice si abrir dos operaciones son dos apuestas
  // o una del doble de tamaño. Ver la cabecera de `correlacion.js`.
  //
  // Va aquí y no en el navegador porque necesita los cierres COMPLETOS, y el
  // barrido publicado solo lleva los últimos 20 de cada par. Ocupa ~2 KB (91
  // parejas de los 14 pares), contra los ~370 KB que costaría mandar 60
  // cierres por par para calcularlo allá.
  const correl = matrizCorrelacion(seriesCierre)

  return { fechas, ultima: fechas[L], raw, esc, pares, ratesUSD, correl }
}

// EL FILTRO DE "NO PERSEGUIR", APAGADO HASTA QUE SE MIDA AQUÍ.
//
// `null` = apagado, y la app se comporta EXACTAMENTE igual que sin este
// código. Con un número N, una COMPRA se rechaza si el RSI ya está en N o más,
// y una VENTA si está en 100−N o menos: no se entra cuando el movimiento ya
// se hizo.
//
// ⚠️ VIENE DE LA APP HERMANA, PERO NO SE HEREDA SU NÚMERO. En intradía se
// encendió en 70 el 2026-08-25 después de medirlo sobre 35 meses. Aquí NO
// puede copiarse esa decisión: son velas diarias y no de una hora, otras medias
// (EMA20/50 en vez de EMA9/21) y otro horizonte. El RSI de un día no significa
// lo mismo que el de una hora.
//
// Y ojo con lo que se aprendió allí: los troceos a posteriori decían que
// entrar extendido daba 12% de acierto contra 50%. Medido de frente sobre
// 7.340 operaciones el efecto era de UN punto (46% → 47%). La idea era buena
// y el número era ruido de 17 operaciones. Aquí el barrido de umbrales y las
// dos mitades del tiempo dirán qué hay, si es que hay algo.
export const RSI_MAX = null

// EL FILTRO DE CONFLUENCIA MULTI-TEMPORAL, TAMBIÉN APAGADO HASTA MEDIRLO.
//
// `null` = apagado, y la app se comporta EXACTAMENTE igual que sin este código.
// Con un número N, la señal solo pasa si al menos N de los marcos LARGOS
// —semanal y mensual— apuntan al mismo lado que el diario.
//
//   0  → no exige nada (idéntico a apagado, pero por el camino del filtro)
//   1  → al menos uno de los dos marcos largos acompaña
//   2  → los dos acompañan: confluencia total
//  −1  → CONTROL: exige que NINGUNO acompañe, o sea lo contrario del filtro.
//        Está para que la medición pueda fallar: si "confluencia" y "lo
//        contrario de confluencia" dan el mismo número, el filtro no está
//        midiendo nada y hay que decirlo.
//
// ⚠️ Y LA TRAMPA QUE YA MORDIÓ UNA VEZ EN ESTE PROYECTO: esto NO quita señales,
// las CAMBIA POR OTRAS. La app se queda con los 5 mejores por lado; cuando el
// filtro rechaza un par, el siguiente de la lista sube a ese hueco y entra en
// fechas distintas, así que cuenta como operación nueva. Con el filtro del RSI
// las operaciones SUBIERON de 1.785 a 2.108. La medición no es "la app menos
// las malas", es "la app con otras señales".
export const CONFLUENCIA_MIN = null

// CUÁNTA DIFERENCIA DE FUERZA SE EXIGE. Es la PRIMERA puerta y la única que
// ninguna señal se salta: `clasificar` no devuelve ni 'VIGILAR' sin pasarla.
//
// ⚠️ ESTABA ESCRITO A MANO EN NUEVE SITIOS (2026-10-12), y eso es un fallo
// esperando a ocurrir, no una molestia de estilo: el vigía, el reporte diario
// y el banco de pruebas llevaban cada uno su propio `0.5`. El día que alguien
// cambiara uno, la app diría una cosa, el reporte otra y el banco mediría una
// tercera — **y nada fallaría**. Es la familia de las etiquetas «(hoy)» que
// envejecieron solas el 2026-09-05, y el arreglo es el mismo: un solo sitio
// donde vive el número, y quien lo necesite lo IMPORTA.
//
// Hay una comprobación que falla si vuelve a aparecer escrito a mano.
//
// ⚠️ EN INTRADÍA ESTE MISMO NOMBRE NO VALE LO MISMO. Allí se multiplica por el
// factor de la hora (en el solape de Londres con Nueva York sube ~19 %, porque
// a esa hora todo se separa más y una divergencia pequeña significa menos).
// Aquí cada vela es un DÍA y no hay horas: el umbral efectivo ES este número.
export const UMBRAL_FUERZA = 0.5

// CUÁNTA TENDENCIA SE EXIGE PARA DEJAR PASAR UNA SEÑAL.
//
// Néstor investigó por su cuenta y trajo una observación que vale la pena
// tener escrita: los operadores con experiencia usan POCOS indicadores, y una
// de las razones es justo lo que nos pasa — apilar condiciones deja la app
// muda. Cada filtro parece razonable por separado y juntos son una pared.
//
// Este proyecto ya se dio ese golpe: en la app hermana se subió el ADX de 20 a
// 35 porque acertaba más, y salieron SIETE reportes seguidos sin una sola
// señal, incluido el solape de Londres con Nueva York. Se eligió bien según lo
// que se midió, y se midió lo que no era.
//
// Los tres niveles, de más a menos exigente:
//   'alineada' (hoy) → precio por encima de la EMA20 Y la EMA20 por encima de
//                      la EMA50. Dos condiciones.
//   'media'          → solo precio por encima de la EMA20. Una condición.
//   'ninguna'        → no se mira la tendencia: manda solo la fuerza relativa.
//
// ⚠️ AFLOJAR ESTO NO ES "MEJORARLO". Da MÁS señales, y está medido que las que
// da la app pierden dinero. Más señales de un sistema que pierde es perder más
// rápido. Lo que sí puede justificar aflojar es que la app sirva como
// herramienta de información —que hable, que enseñe qué se mueve— sin que el
// resultado por operación empeore. Son dos cosas distintas y no hay que
// confundirlas: la tabla del banco de pruebas lleva las señales/mes AL LADO
// del resultado justo para eso.
// ENCENDIDO EN 'media' EL 2026-09-04, con permiso de Néstor y después de que
// pasara la prueba que el ADX no pasó. Medido sobre 1.436 días, vara neutra
// 1:1, con costes, y PARTIDO EN DOS MITADES (2024-03-27):
//
//   exigencia            señ/mes   por 1R   1ª mitad   2ª mitad
//   alineada (antes)       27,7     −0,07     −0,10      −0,04
//   media (ahora)          36,1     −0,05     −0,07      −0,04
//   ninguna                36,2     −0,05     −0,08      −0,03
//
// Y con la geometría REAL de la app: −0,04 → −0,03, con los pips perdidos
// bajando de −19.171 a −17.374 pese a operar 548 veces MÁS.
//
// Lo que hace válido el cambio no es el promedio: es que 'media' **no es peor
// que 'alineada' en NINGUNA de las dos mitades**. El ADX se subió en su día
// mirando solo el promedio, y por eso salieron siete reportes mudos.
//
// Se eligió 'media' y no 'ninguna' aunque midan casi igual (36,1 contra 36,2):
// con 'media' queda una razón de mercado en pie —no comprar por debajo de la
// media de 20— y ocho señales de diferencia al mes no pagan renunciar a ella.
//
// ⚠️ ESTO NO CONVIERTE LA APP EN GANADORA. Sigue en −0,03 por unidad de riesgo,
// o sea perdiendo. Lo que se compró aquí es que la app HABLE más sin que cada
// señal salga peor. Si algún día se opera con dinero de verdad, el número que
// manda sigue siendo el −0,03, no las 36 señales.
export const TENDENCIA_MIN = 'media'

const cumpleTendencia = (p, lado, exigencia) => {
  if (exigencia === 'ninguna') return true
  const quiere = lado === 'COMPRA' ? 'Alcista' : 'Bajista'
  if (exigencia === 'media') {
    // Solo el precio contra la media rápida: se quita la condición de que una
    // media esté por encima de la otra, que es la que más tarda en cumplirse
    // después de un giro.
    return lado === 'COMPRA' ? p.c > p.e20 : p.c < p.e20
  }
  return p.tend === quiere
}

const clasificar = (
  p,
  thr,
  { rsiMax = RSI_MAX, confluenciaMin = CONFLUENCIA_MIN, tendenciaMin = TENDENCIA_MIN } = {}
) => {
  // "Extendido" es simétrico: comprar con el RSI arriba y vender con el RSI
  // abajo son el mismo error visto en el espejo.
  const estirado = rsiMax !== null && (p.dif > 0 ? p.rsiV >= rsiMax : p.rsiV <= 100 - rsiMax)

  // Cuántos marcos largos acompañan al lado que se está considerando. Se cuenta
  // contra el lado, no contra el diario, para que el filtro sea simétrico: si
  // solo mirara "Alcista" recortaría las compras y dejaría las ventas intactas,
  // y el resultado parecería una mejora cuando en realidad sería "la app opera
  // menos compras". Es el mismo error que ya se cometió con el ADX.
  const acompanan = (lado) => {
    const quiere = lado === 'COMPRA' ? 'Alcista' : 'Bajista'
    return (p.tendSem === quiere ? 1 : 0) + (p.tendMes === quiere ? 1 : 0)
  }
  const confluye = (lado) => {
    if (confluenciaMin === null || confluenciaMin === undefined) return true
    const n = acompanan(lado)
    // El control invierte la exigencia en vez de relajarla: cero acompañamiento.
    return confluenciaMin < 0 ? n === 0 : n >= confluenciaMin
  }

  if (p.dif > thr && cumpleTendencia(p, 'COMPRA', tendenciaMin) && !estirado && confluye('COMPRA'))
    return 'COMPRA'
  if (p.dif < -thr && cumpleTendencia(p, 'VENTA', tendenciaMin) && !estirado && confluye('VENTA'))
    return 'VENTA'
  if (Math.abs(p.dif) > thr) return 'VIGILAR'
  return '—'
}

const razon = (p, esc, t) => {
  const extra =
    p.rsiV > 70 || p.rsiV < 30
      ? t('calc_barrido.rsiExtendido')
      : p.rsiV >= 40 && p.rsiV <= 60
        ? t('calc_barrido.rsiContinuacion')
        : ''
  return t('calc_barrido.razon', {
    b: p.b,
    fb: esc[p.b].toFixed(1),
    q: p.q,
    fq: esc[p.q].toFixed(1),
    rsi: p.rsiV.toFixed(0),
    extra,
  })
}

// ---------------------------------------------------------------- reversión
//
// LA REGLA CONTRARIA A LA DE LA APP, Y POR ESO ESTÁ APAGADA.
//
// La app compra lo FUERTE y vende lo DÉBIL. Medido sobre 5 años y 3 meses de
// velas diarias reales, con la vara neutra y descontando spread, eso da −0,05
// por unidad de riesgo: pierde. Hacer lo contrario —comprar el par cuya divisa
// base está débil, cuando además el precio se estiró— da +0,07.
//
// Y no es un número suelto: se barrieron los umbrales vecinos del RSI (25, 30,
// 35, 40, 45 y 50) y TODOS salen positivos, en las dos mitades del tiempo, con
// spread. Además la tabla tiene la forma correcta: cuanto más estirado se
// exige el precio, más gana cada operación y menos operaciones hay. Un número
// ajustado a mano no se ordenaría así.
//
// Se usa 40 (y su espejo 60) y no el 35 que salió mejor en el total: 40 tiene
// casi el doble de operaciones —1.568 contra 860— y aguanta mejor la segunda
// mitad del periodo (+0,08 contra +0,07). Entre dos números buenos se elige el
// que descansa sobre más datos, no el más bonito.
//
// ⚠️⚠️ ESA SEGUNDA RAZÓN YA NO SE SOSTIENE (medido el 2026-10-23), y queda
// escrita en vez de borrada porque el número NO se cambió:
//
//                    ops     por 1R   1ª mitad   2ª mitad   +swap 0,5
//   RSI 40 (este)   1.554   +0,005     −0,046     +0,055     −0,036
//   RSI 35            856   +0,036     +0,039     +0,032     −0,007
//
// Con la rejilla limpia (2026-10-06) y el swap cobrado por noches de
// calendario, **el 40 PIERDE la primera mitad y el 35 gana las dos**. Lo del
// doble de operaciones sigue siendo verdad; lo de aguantar mejor las mitades
// es justo lo contrario de lo que decía.
//
// ⚠️ Y AUN ASÍ NO SE TOCA, por una razón que no es prudencia vacía: el vigía
// lleva anotando con 40 desde agosto. Mover el umbral convierte lo acumulado
// en el registro de OTRA regla y el contador vuelve a cero — que es exactamente
// lo que le pasó a «comprar la caída» el 2026-10-12 y costó dos meses. Néstor
// eligió la salida que no cuesta nada: dejar este 40 donde está y añadir el 35
// como regla aparte, para que los dos relojes corran en paralelo.
//
// 📌 La lección, que ya está escrita para las etiquetas «(hoy)» del banco de
// pruebas: al cambiar algo hay que mirar quién lo NOMBRA. Aquí el número no
// cambió y su justificación sí se volvió falsa, porque cambió el dato debajo.
//
// ⚠️ ARRANCA APAGADA (`incluirReversion`). Esto no es un ajuste de la app: es
// su idea al revés. Encenderla convertiría a Swing en otro producto, y esa es
// una decisión de Néstor, no una consecuencia de una medición. Por ahora el
// vigía la anota en la sombra —sin enseñarla y sin avisar a nadie— para ver
// los dos números correr en paralelo con dinero real de por medio en ninguno.
// ⚠️ Se EXPORTA, y el motivo es un fallo real del 2026-10-22. El barrido de
// umbrales de `backtest.mjs` marcaba «← el elegido» sobre el 35 **escrito a
// mano**, cuando el elegido es este 40; y la fila «M2» de `medir-bollinger.mjs`
// se calculaba con el 35 de Bollinger porque su listón lo describía como «el
// mismo de la reversión». O sea que el informe nombraba, y medía, una regla que
// NO corre. Los números estaban bien y la conclusión que inducían era falsa.
//
// Exportándolo, quien lo NOMBRA lo lee en vez de repetirlo. Es la disciplina de
// `UMBRAL_FUERZA` (2026-10-12) y de `ATR_REVERSION`, por la misma razón: al
// cambiar un umbral hay que mirar también quién lo nombra, y el código que lo
// usa se actualiza solo mientras el texto que lo describe no.
export const RSI_REVERSION = 40

// El umbral MÁS EXIGENTE con el que se compara, y que NO decide ninguna señal.
//
// Existe para una sola cosa: que la pantalla pueda partir las reversiones ya
// anotadas en «también habrían pasado con 35» y «solo pasaron por el 40», y
// enseñar los dos números del registro REAL. O sea, contestar con datos de
// verdad —hoy, no dentro de nueve meses— si exigir más estiramiento ayuda.
//
// ⚠️ NO es el 35 de `preregistro-bollinger.mjs`. Aquél es el umbral de OTRA
// regla (el toque de banda) y coinciden por casualidad; que compartan valor es
// justo lo que hizo que el 2026-10-22 la fila «M2» del informe se midiera con
// el umbral de Bollinger y describiera una regla que no corre. Dos constantes
// distintas con nombres distintos, aunque hoy valgan lo mismo.
//
// ⚠️ Y NO basta con cambiar este número para «probar la regla con 35»: el
// umbral decide QUÉ pares pasan el filtro, y la app se queda con los `topN`
// mejores por lado, así que con 35 un par que hoy queda cuarto subiría al
// hueco y entraría otro día. La partición de la pantalla son «las estiradas
// que el 40 sacó a la superficie», no «las que sacaría el 35».
export const RSI_REVERSION_ESTRICTO = 35

const clasificarReversion = (p, thr, { rsiMax = RSI_REVERSION } = {}) => {
  if (p.dif < -thr && p.rsiV <= rsiMax) return 'COMPRA'
  if (p.dif > thr && p.rsiV >= 100 - rsiMax) return 'VENTA'
  return null
}

const razonReversion = (p, esc, t) =>
  t(clasificarReversion(p, 0) === 'COMPRA' ? 'calc_barrido.reversionCompra' : 'calc_barrido.reversionVenta', {
    b: p.b,
    fb: esc[p.b].toFixed(1),
    q: p.q,
    fq: esc[p.q].toFixed(1),
    rsi: p.rsiV.toFixed(0),
  })

// ⚠️ El stop y el objetivo van a la MISMA distancia (1,5 ATR a cada lado), y
// eso es a propósito aunque dé una relación riesgo/beneficio de 1:1, que la
// app marcaría como baja.
//
// El motivo: es EXACTAMENTE la geometría con la que se midió la regla. Todos
// los números de arriba salen de una vara 1:1. Si aquí le pusiera un objetivo
// más ambicioso, lo que el vigía anote en la sombra ya no sería comparable con
// lo medido, y la espera no serviría para nada — estaríamos midiendo otra cosa
// y creyendo que confirmamos esta.
// ⚠️ Se exporta porque `scripts/lib/rejilla-diaria.mjs` tenía su propia copia
// del 1.5 escrita a mano. Es el mismo fallo que el umbral de fuerza tenía en
// nueve sitios (2026-10-12): dos copias del número que decide una geometría se
// separan sin que falle nada. Un solo sitio, y quien lo necesite lo importa.
export const ATR_REVERSION = 1.5
const nivelesSimetricos = (p, compra) => ({
  sl: compra ? p.c - ATR_REVERSION * p.atrAbs : p.c + ATR_REVERSION * p.atrAbs,
  tp: compra ? p.c + ATR_REVERSION * p.atrAbs : p.c - ATR_REVERSION * p.atrAbs,
})

// ⚠️⚠️ QUÉ REGLAS LLEVAN LA VARA SIMÉTRICA, ESCRITO POR LO QUE SON.
//
// Hasta el 2026-10-12 esto era `tipo === 'reversion'` dentro de `mkSetup`, o
// sea que **todo lo demás se llevaba la geometría de la app por descarte**. Y
// «comprar la caída» no es reversión, así que cayó ahí dentro EN SILENCIO
// durante dos meses: se aprobó midiéndola con la vara simétrica (+0,041 por 1R)
// y el vigía la anotaba con R/B 1:6.70 — stop a medio ATR, objetivo a 237 pips.
// Dos estrategias distintas con el mismo nombre, y el listón escrito para una
// juzgando a la otra.
//
// 📌 Y el propio repositorio tenía el diagnóstico escrito para ESTA regla, en
// el comentario de `simetrica` en `scripts/lib/geometrias.mjs`: «al comprar un
// par que viene cayendo, el mínimo reciente queda pegado al precio y el máximo
// de 20 días lejísimos, así que la geometría de la app infla sola el
// resultado». El mínimo de 10 días ES el de hoy por definición de la regla.
//
// ⚠️ La lista va ENUMERADA a propósito, no por descarte, y es el sexto caso de
// esa familia en este proyecto (`esSombra`, `ventasPausadas`, `esDeLaApp`,
// `filasOtras`, la regla de Firestore). Una regla de sombra NUEVA nace con la
// geometría de la app, que es la que la app sabe medir — y si su listón pide
// otra, hay que venir aquí a mano. Eso es el lado seguro: equivocarse hacia
// «mide la geometría de la app» se VE en el R/B del historial; equivocarse
// hacia «se la cambié sin querer» rompe la comparación con lo medido.
// 📌 Y `'bollinger'` se añadió el 2026-10-13 **viniendo aquí a mano**, que es
// exactamente lo que el párrafo de arriba dice que hay que hacer. Se midió con
// `geometria: simetrica` en `medir-bollinger.mjs`, y las dos
// implementaciones coinciden —1,5 × ATR a cada lado desde el precio: aquí
// `ATR_REVERSION`, allá `riesgoATR` por defecto— comprobado antes de añadirla,
// no supuesto. Sin esta línea la regla se habría anotado con la geometría de la
// app y su listón habría juzgado a otra, que es el fallo entero del 2026-10-12
// repetido al día siguiente.
export const usaVaraSimetrica = (tipo) =>
  tipo === 'reversion' || tipo === 'caida' || tipo === 'bollinger'

// La geometría de las señales de la app: stop medio ATR por fuera del extremo
// de 10 días, objetivo en el máximo de 20 días o a 2 ATR, el más lejano.
//
// ⚠️ Se exporta para que el ANALIZADOR use exactamente esta misma cuenta (el
// método «la de la app»). Una copia allí se separaría el día que alguien
// tocara una de las dos, y el Analizador diría «la geometría de la app» de
// algo que ya no lo es — sin que nada fallara.
// El cojín de ATR que se pone por fuera del extremo de 10 días. Exportado para
// que el curso (módulo 5) lo lea en vez de copiarlo.
export const COJIN_ATR_STOP = 0.5

export const nivelesApp = (p, compra) => ({
  sl: compra ? p.lo10 - COJIN_ATR_STOP * p.atrAbs : p.hi10 + COJIN_ATR_STOP * p.atrAbs,
  tp: compra ? Math.max(p.hi20, p.c + 2 * p.atrAbs) : Math.min(p.lo20, p.c - 2 * p.atrAbs),
})

// ⚠️⚠️ LOS «NIVELES RAZONABLES» (2026-12-07): EL R/B SIEMPRE ENTRE 1:1 Y 1:3.
//
// Lo pidió Néstor al ver que las señales de la app salen casi siempre con más
// riesgo que ganancia (55 de 63 por debajo de 1:1 en el registro real). El
// motivo es `nivelesApp`: la app compra lo que viene subiendo y el mínimo de
// 10 días queda lejos, mientras el objetivo tiene tope.
//
// Aquí las dos decisiones se separan:
//   · el Stop-loss a `RIESGO_ATR_RAZONABLE` × ATR (lo que el par se mueve en un
//     día normal), nunca pegado al ruido ni a una semana de distancia;
//   · el Take-profit en el nivel de estructura MÁS CERCANO en la dirección de
//     la operación (el extremo de 10 o de 20 días), SI cae entre 1 y 3 veces el
//     riesgo. Más cerca → 1:1. Más lejos (o ninguno) → … ver abajo.
//
// ⚠️ Sin nivel por delante (el precio está en su extremo de 20 días) se pone
// 1:1, no 1:3: sin estructura que lo justifique, apuntar lejos sería inventar.
//
// ⚠️ ESTO NO HACE GANAR A NADIE POR SÍ SOLO. La rejilla de 12 geometrías del
// 2026-08-25 perdió en las doce: cambiar dónde van los niveles reparte el
// resultado entre acierto y tamaño, no crea ventaja. Lo que compra es que NINGUNA
// señal arriesgue más de lo que busca ganar, que es una norma de protección del
// suscriptor y no una promesa de resultado.
export const RIESGO_ATR_RAZONABLE = ATR_REVERSION
export const RB_MIN_RAZONABLE = 1
export const RB_MAX_RAZONABLE = 3

export function nivelesRazonablesDe({ precio, atr, hi10, lo10, hi20, lo20 }, compra) {
  if (![precio, atr].every(Number.isFinite) || atr <= 0) return null
  const riesgo = RIESGO_ATR_RAZONABLE * atr
  const delante = (compra ? [hi10, hi20].filter((x) => Number.isFinite(x) && x > precio)
    : [lo10, lo20].filter((x) => Number.isFinite(x) && x < precio))
    .map((x) => Math.abs(x - precio))
  const veces = delante.length
    ? Math.min(Math.max(Math.min(...delante) / riesgo, RB_MIN_RAZONABLE), RB_MAX_RAZONABLE)
    : RB_MIN_RAZONABLE
  return {
    sl: compra ? precio - riesgo : precio + riesgo,
    tp: compra ? precio + veces * riesgo : precio - veces * riesgo,
  }
}

const nivelesRazonables = (p, compra) =>
  nivelesRazonablesDe({ precio: p.c, atr: p.atrAbs, hi10: p.hi10, lo10: p.lo10, hi20: p.hi20, lo20: p.lo20 }, compra)

/**
 * Lo que el ANALIZADOR necesita saber de un par, en la forma que entiende
 * `analizador.js` (que es GEMELO: la misma en las dos apps). Aquí se resuelve
 * lo que es propio de ESTA app: sus medias (EMA20/EMA50), su geometría y de
 * dónde sale su pivote.
 *
 * ⚠️ EL PIVOTE es el clásico de la PENÚLTIMA vela publicada, no de la última:
 * la última va a medias (se publica a las 11:20 y a las 19:20 UTC, con el día
 * sin cerrar), y un pivote calculado sobre un día a medias se movería cada vez
 * que se publica. Ver «la vela diaria de Twelve Data no cambia de fecha a
 * medianoche» en CLAUDE.md: a partir de ~20:48 UTC la última vela ya es la
 * del día siguiente, y entonces la penúltima es el día que acaba de cerrar,
 * que es justo lo que un pivote diario quiere.
 *
 * ⚠️ Sin extremos publicados (un barrido viejo) el pivote sale `null`, nunca
 * calculado sobre cierres: sería un nivel con aspecto de real.
 */
export function fichaAnalisis(p, esc = {}) {
  const n = p.serie20?.length ?? 0
  const pen = n >= 2 && p.altos20?.length === n && p.bajos20?.length === n ? n - 2 : -1
  return {
    name: p.name,
    b: p.b,
    q: p.q,
    dec: p.dec,
    precio: p.c,
    atr: p.atrAbs,
    atrPct: p.atrPct,
    rsi: Number.isFinite(p.rsiV) ? Math.round(p.rsiV) : null,
    tend: p.tend,
    emas: { corta: p.e20, larga: p.e50, nombres: ['EMA20', 'EMA50'] },
    sop: p.lo20,
    res: p.hi20,
    pivote: pen >= 0 ? pivoteClasico(p.altos20[pen], p.bajos20[pen], p.serie20[pen]) : null,
    compresion: p.compresion,
    nivelCompresion: nivelDe(p.compresion, UMBRALES_COMPRESION),
    fuerzaB: esc[p.b],
    fuerzaQ: esc[p.q],
    bollinger: posicionDe(p),
    // Las tres bandas en PRECIO (arriba, media, abajo), para que la tarjeta las
    // enseñe y no solo dónde está el precio entre ellas. 20 velas diarias.
    bandas: bandas(p.serie20),
    medias: p.medias ?? null,
    // Fibonacci del último movimiento de las 20 velas publicadas (2026-11-15),
    // con la MISMA función y el mismo mínimo que la tarjeta de Compresión, para
    // que las dos pantallas no digan niveles distintos del mismo par.
    // `null` = sin extremos («no lo sé»); `{ sinMovimiento }` = miré y el
    // movimiento es demasiado pequeño para que los niveles signifiquen algo.
    fib: Array.isArray(p.altos20) && Array.isArray(p.bajos20)
      ? (fibonacci({ altos: p.altos20, bajos: p.bajos20, atrAbs: p.atrAbs, minATR: MIN_ATR_FIBONACCI }) ?? { sinMovimiento: true })
      : null,
    // Los huecos (FVG) vivos en las 20 velas publicadas. La última va a medias
    // (se publica con el día sin cerrar), así que no puede confirmar un hueco
    // pero sí cuenta para decir si uno ya se tocó. `null` sin extremos.
    fvg: huecosVivos(p.altos20, p.bajos20, { velaEnCurso: true }),
    niveles: {
      app: { COMPRA: nivelesApp(p, true), VENTA: nivelesApp(p, false) },
      simetrica: { COMPRA: nivelesSimetricos(p, true), VENTA: nivelesSimetricos(p, false) },
    },
  }
}

const mkSetup = (p, lado, esc = {}, t, tipo = 'tendencia') => {
  const d = p.dec
  const compra = lado === 'COMPRA'
  // ⚠️ Las reglas de vara simétrica y las de niveles razonables van ENUMERADAS:
  // una regla nueva nace con la geometría de la app (ver `usaVaraSimetrica`).
  const simetrica = usaVaraSimetrica(tipo)
  const razonable = tipo === 'razonable'
  const { sl, tp } = simetrica
    ? nivelesSimetricos(p, compra)
    : razonable
      ? nivelesRazonables(p, compra)
      : nivelesApp(p, compra)
  const rr = Math.abs(tp - p.c) / Math.abs(p.c - sl)
  return {
    name: p.name,
    lado,
    tipo,
    // Los campos de abajo son texto ya armado, que es lo que consumen el
    // tablero y el reporte .md. `crudo` lleva los mismos datos sin formatear,
    // para la pantalla de detalle, que necesita dibujarlos y no solo leerlos.
    crudo: {
      b: p.b,
      q: p.q,
      dec: d,
      compra,
      precio: p.c,
      sl,
      tp,
      ema: p.e20,
      rr,
      // Distancias al stop y al objetivo, en pips (los pares con yen cotizan a
      // 2 decimales, así que ahí un pip es 0.01 y no 0.0001).
      pipRiesgo: Math.abs(p.c - sl) / (d === 2 ? 0.01 : 0.0001),
      pipBeneficio: Math.abs(tp - p.c) / (d === 2 ? 0.01 : 0.0001),
      sup: p.lo20,
      res: p.hi20,
      // Los extremos de 10 días y el ATR en precio (no en %). No los usa
      // ninguna pantalla: los necesita `scripts/lib/backtest-nucleo.mjs` para
      // poder calcular geometrías de stop y objetivo distintas a la de aquí y
      // compararlas con datos reales. Exponerlos evita que el banco de pruebas
      // los recalcule por su cuenta y acabe midiendo números que no son los
      // que ve la app.
      hi10: p.hi10,
      lo10: p.lo10,
      atrAbs: p.atrAbs,
      e50: p.e50,
      e100: p.e100,
      serie20: p.serie20,
      // Las mechas de esos mismos 20 días. Van juntos a propósito: el gráfico
      // dibuja los tres a la vez y desalinearlos pintaría velas falsas.
      altos20: p.altos20,
      bajos20: p.bajos20,
      rsi: Math.round(p.rsiV),
      atrPct: p.atrPct,
      // Cuánto se ha estrechado el movimiento del par. Va aquí para que el
      // banco de pruebas pueda partir las señales por compresión sin tener que
      // recalcularla por su cuenta — que es cómo se acaba midiendo un número
      // distinto del que ve la app.
      //
      // ⚠️ NO decide nada en esta app: no aparece en `clasificar`, ni en
      // `mkSetup`, ni en ningún filtro. Es información, y si algún día decide
      // será con su listón escrito antes.
      compresion: p.compresion,
      tend: p.tend,
      fuerzaB: esc[p.b],
      fuerzaQ: esc[p.q],
    },
    sup: p.lo20.toFixed(d),
    res: p.hi20.toFixed(d),
    entrada: t('calc_barrido.entrada', { precio: p.c.toFixed(d), ema: p.e20.toFixed(d) }),
    sl: sl.toFixed(d) + (compra ? t('calc_barrido.slCompra') : t('calc_barrido.slVenta')),
    tp: tp.toFixed(d),
    // ⚠️ EL AVISO DE «R/B BAJO» NO SE LE PONE A LAS REGLAS DE VARA SIMÉTRICA, y
    // no es un capricho: su 1:1 es DELIBERADO. Es la geometría exacta con la
    // que se midieron, y con la que el vigía las anota. Cambiarla rompería la
    // comparación con lo medido.
    //
    // Salió al mirar la pantalla en un navegador, y el build jamás lo habría
    // enseñado: las tres reversiones aparecían con «1:1.0 ⚠ por debajo de
    // 1:1.5» en ámbar, o sea marcando como defecto justo lo que la regla hace
    // a propósito. Quien lo leyera pensaría que todas sus señales están mal.
    //
    // El umbral de 1,5 sigue mandando en las señales de la app, que sí buscan
    // un objetivo más lejos que el stop.
    // ⚠️ Tampoco a los niveles razonables: van entre 1:1 y 1:3 por construcción,
    // y su 1:1 sale cuando no hay estructura que justifique apuntar más lejos.
    rr: '1:' + rr.toFixed(1) + (rr < 1.5 && !simetrica && !razonable ? t('calc_barrido.rbBajo') : ''),
    rrOk: simetrica || razonable || rr >= 1.5,
    inval: compra
      ? t('calc_barrido.invalCompra', { sl: sl.toFixed(d), b: p.b })
      : t('calc_barrido.invalVenta', { sl: sl.toFixed(d), q: p.q }),
  }
}

const porDifAbs = (a, b) => Math.abs(b.dif) - Math.abs(a.dif)

// data: salida de computarBarrido(). Devuelve todo ya formateado para las pantallas.
/**
 * @param incluirVentas  por defecto sigue a `VENTAS_PAUSADAS` (ver reglas.js).
 *                       El banco de pruebas lo pone en true a propósito: si la
 *                       medición dejara de ver las ventas, no podríamos volver
 *                       a comprobar si algún día se arreglan, y la pausa se
 *                       volvería permanente sin que nadie lo decidiera.
 * @param rsiMax       filtro de "no perseguir": rechaza la COMPRA si el RSI ya
 *                       está en `rsiMax` o más, y la VENTA si está en
 *                       `100 - rsiMax` o menos. `undefined`/`null` = apagado,
 *                       que es como corre la app hoy (ver `RSI_MAX`).
 * @param incluirReversion enciende la regla contraria a la de la app (ver
 *                       `clasificarReversion`). APAGADA por defecto: no es un
 *                       ajuste, es la idea de la app al revés, y encenderla es
 *                       una decisión de Néstor. Hoy solo la enciende el vigía,
 *                       para anotarla en la sombra sin enseñársela a nadie.
 */
/**
 * ¿PERFORA EL PAR UN EXTREMO DE LAS N VELAS ANTERIORES?
 *
 * Vive aquí, y no en `scripts/lib/patrones.mjs` donde nació, porque ahora la
 * necesitan los dos lados: el banco de pruebas (que la importa desde allí) y
 * `derivarVista`, para poder anotar la regla en la sombra. Una sola copia:
 * mantener dos iguales a mano es trabajo que la máquina puede evitar, y la
 * primera versión de aquel archivo ya se estrelló por tener dos.
 *
 * ⚠️ EL NIVEL SALE DE LAS VELAS ANTERIORES, NO INCLUYE LA DE HOY. Es el error
 * que dejaría todo en cero sin avisar: el mínimo de hoy es, por definición,
 * candidato a ser el más bajo, así que incluirlo lo compararía consigo mismo y
 * no habría señal NUNCA. Saldría cero operaciones y parecería que «el patrón
 * no ocurre».
 *
 * @param volver  true  = el precio RECUPERA al cierre (el barrido de liquidez)
 *                false = se queda fuera, o sea sigue cayendo al cerrar
 *
 *                ⚠️ `volver: false` NO es un rompimiento: el lado NO cambia.
 *                'COMPRA' con `volver: false` es comprar un mínimo nuevo que
 *                cierra abajo — comprar la caída SIN esperar el rebote.
 */
export function perforaExtremo(p, n, lado, volver = true) {
  const H = p.highs
  const L = p.lows
  if (!H || !L || H.length < n + 1) return false
  if (lado === 'COMPRA') {
    const suelo = Math.min(...L.slice(-n - 1, -1))
    const perforo = L.at(-1) < suelo
    return perforo && (volver ? p.c > suelo : p.c < suelo)
  }
  const techo = Math.max(...H.slice(-n - 1, -1))
  const perforo = H.at(-1) > techo
  return perforo && (volver ? p.c < techo : p.c > techo)
}

// ─────────────────────────────────────────────────────────────────────────
// «COMPRAR LA CAÍDA» — LA TERCERA REGLA, Y CORRE EN LA SOMBRA
// ─────────────────────────────────────────────────────────────────────────
// Comprar el par el día que hace mínimo de VENTANA_CAIDA días; vender el que
// hace máximo. Sin esperar a que rebote.
//
// Apareció el 2026-09-04 como CONTROL de otra medición y salió mejor que lo que
// se probaba: +0,09 por unidad de riesgo con 28,7 señales al mes, contra −0,05
// de la app. Se rechazó entonces a propósito, por haberla mirado DESPUÉS de ver
// la tabla.
//
// ⚠️ NO SE ENSEÑA EN NINGUNA PANTALLA Y NO DESPIERTA NINGÚN CELULAR. Solo la
// enciende el vigía, y solo para anotarla. El listón que tendría que pasar para
// dejar de estar en la sombra está escrito en `scripts/lib/preregistro.mjs`
// desde antes de medirla, y ni siquiera pasarlo la enciende: lo que hace falta
// es historial REAL, y por eso empieza a acumularlo desde hoy.
//
// Se eligió 10 días y no 20 —midieron igual— porque da más señales, y las
// señales son el cuello de botella: son los meses que hay que esperar.
export const VENTANA_CAIDA = 10

const clasificarCaida = (p) => {
  if (perforaExtremo(p, VENTANA_CAIDA, 'COMPRA', false)) return 'COMPRA'
  if (perforaExtremo(p, VENTANA_CAIDA, 'VENTA', false)) return 'VENTA'
  return null
}

export function derivarVista(
  data,
  {
    thr = UMBRAL_FUERZA,
    topN = 3,
    t = crearT(IDIOMA_BASE),
    locale,
    incluirVentas = !VENTAS_PAUSADAS,
    incluirReversion = false,
    incluirCaida = false,
    rsiMax,
    confluenciaMin,
    tendenciaMin,
  } = {}
) {
  // Un solo sitio donde se decide, para que las cuatro llamadas de abajo no
  // puedan quedar con criterios distintos entre sí.
  const cls = (p) => clasificar(p, thr, { rsiMax, confluenciaMin, tendenciaMin })
  const { esc, pares: paresRaw } = data

  const monedas = Object.keys(esc)
    .sort((a, b) => esc[b] - esc[a])
    .map((cod) => ({ cod, score: esc[cod] }))

  const pares = paresRaw.map((p) => ({
    name: p.name,
    b: p.b,
    q: p.q,
    dif: p.dif,
    sesgo: cls(p),
    tend: p.tend,
    rsi: Math.round(p.rsiV),
    atr: p.atrPct,
    precio: p.c,
    dec: p.dec,
    serie20: p.serie20,
    cambio20: ((p.serie20.at(-1) - p.serie20[0]) / p.serie20[0]) * 100,
  }))

  const cands = [...paresRaw].sort(porDifAbs)
  const comprasRaw = cands.filter((p) => cls(p) === 'COMPRA').slice(0, 5)
  // Con las ventas en pausa no se proponen operaciones de venta. El barrido
  // sigue calculando qué divisas están débiles —eso es información de mercado
  // y es correcta—; lo que se deja de hacer es sugerir la operación.
  const ventasRaw = incluirVentas ? cands.filter((p) => cls(p) === 'VENTA').slice(0, 5) : []
  const vigilanciaRaw = cands.filter((p) => cls(p) === 'VIGILAR').slice(0, 4)

  const compras = comprasRaw.map((p) => ({ name: p.name, razon: razon(p, esc, t) }))
  const ventas = ventasRaw.map((p) => ({ name: p.name, razon: razon(p, esc, t) }))
  const vigilancia = vigilanciaRaw.map((p) => ({
    name: p.name,
    razon: t('calc_barrido.vigilancia', {
      dif: (p.dif >= 0 ? '+' : '') + p.dif.toFixed(1),
      favor: p.dif > 0 ? p.b : p.q,
      tend: t(`tend.${p.tend}`).toLowerCase(),
    }),
  }))

  // Reversión. Apagada por defecto: sin `incluirReversion` esta lista queda
  // vacía y la app se comporta exactamente como antes de que existiera.
  //
  // Una reversión no puede coincidir con una compra o una venta de la app: la
  // app compra cuando `dif` es muy POSITIVA y esta compra cuando es muy
  // NEGATIVA. Son condiciones opuestas sobre el mismo número, así que el mismo
  // par no puede estar en las dos listas con el mismo lado.
  const clsRev = (p) => (incluirReversion ? clasificarReversion(p, thr) : null)
  const reversionesRaw = incluirReversion ? cands.filter((p) => clsRev(p)).slice(0, topN) : []
  const reversiones = reversionesRaw.map((p) => ({
    name: p.name,
    lado: clsRev(p),
    razon: razonReversion(p, esc, t),
  }))

  // ⚠️ LAS DOS LISTAS VAN SEPARADAS, Y NO ES COSMÉTICO.
  //
  // Hasta el 2026-09-05 las reversiones iban DENTRO de `setups`. Mientras la
  // regla corría en la sombra daba igual, porque solo el vigía la encendía.
  // Al enseñarla en la app dejó de dar igual: `TableroCompleto` pinta `setups`
  // entero, así que encenderla habría metido las reversiones en la lista de
  // señales normales sin que nada avisara. Son reglas OPUESTAS —una compra lo
  // fuerte, la otra lo débil— y mezclarlas en la misma tabla es justo lo que
  // no puede pasar.
  //
  // `setups` sigue significando lo que siempre significó: lo que hace la app.
  const setups = [
    ...comprasRaw.slice(0, topN).map((p) => mkSetup(p, 'COMPRA', esc, t)),
    ...ventasRaw.slice(0, topN).map((p) => mkSetup(p, 'VENTA', esc, t)),
  ]

  // ⚠️ Y ESTO EL VIGÍA TIENE QUE SEGUIR ANOTÁNDOLO. Antes le llegaba gratis
  // dentro de `setups`; ahora tiene que juntar las dos listas a propósito
  // (ver `vigia.mjs`). Si alguien lo olvida, el historial de la reversión deja
  // de crecer **sin dar ningún error**, y ese historial es lo único de este
  // proyecto que no se puede recuperar. Hay una comprobación que lo vigila.
  const setupsReversion = reversionesRaw.map((p) => mkSetup(p, clsRev(p), esc, t, 'reversion'))

  // «Comprar la caída», también en la sombra. Misma advertencia que arriba: si
  // el vigía deja de leer esta lista, su historial deja de crecer sin dar
  // ningún error. Hay una comprobación que exige que la lea.
  //
  // ⚠️ Y REVIENTA SI LE FALTAN LOS DATOS EN VEZ DE DEVOLVER CERO SEÑALES.
  // `barrido.json` descarta `highs` y `lows` al publicarse —son 300 números por
  // par y engordarían el archivo de 9 KB a medio mega—, así que en el navegador
  // esta regla no se puede calcular. Nadie se la pide allí; pero si algún día
  // alguien lo hiciera, tiene que enterarse. Una lista vacía se lee como «hoy
  // no hubo señales» y es indistinguible de «llevo ocho meses sin anotar nada».
  let setupsCaida = []
  if (incluirCaida) {
    if (!data.pares.some((p) => p.highs && p.lows)) {
      throw new Error(
        'derivarVista({ incluirCaida: true }) necesita `highs` y `lows`, y este barrido no los trae. ' +
          '¿Viene de `barrido.json`? Ahí se descartan al publicar. Esta regla solo se puede calcular ' +
          'donde se calculó el barrido, o sea en el vigía.'
      )
    }
    setupsCaida = cands
      .filter((p) => clasificarCaida(p))
      .slice(0, topN)
      .map((p) => mkSetup(p, clasificarCaida(p), esc, t, 'caida'))
  }

  // ── Bollinger a secas, la CUARTA de sombra (desde el 2026-10-13) ────────
  //
  // El toque de banda sin RSI y sin fuerza, con los parámetros congelados en
  // `PARAMS_SOMBRA`. Lo pidió Néstor al leer la tabla del banco de pruebas.
  //
  // ⚠️ SE CALCULA SIEMPRE, sin interruptor, y ésa es la diferencia con
  // `setupsCaida`. Aquélla necesita `highs`/`lows` —los 300 extremos, que
  // `barrido.json` descarta— así que solo se puede calcular donde se calculó
  // el barrido. Bollinger necesita 20 cierres y el RSI, y los dos **sí** viajan
  // en el archivo publicado (`serie20`, `rsiV`). O sea que se puede calcular
  // igual en el vigía y en el navegador, y por eso sus señales del día se
  // pueden enseñar en la app.
  //
  // ⚠️ Y NO REVIENTA cuando un par no tiene 20 cierres: `bandas` devuelve
  // `null` y la regla devuelve `null`, así que ese par simplemente no da señal.
  // Es la decisión contraria a `setupsCaida` y a propósito — allá una lista
  // vacía se confundiría con «hoy no hubo señales» y borraría historial; aquí
  // un par sin serie es un caso normal del primer día de un par nuevo, no un
  // dato que falte.
  const reglaBoll = reglaBollinger(PARAMS_SOMBRA)
  const setupsBollinger = cands
    .map((p) => ({ p, lado: reglaBoll(p, esc, thr) }))
    .filter(({ lado }) => lado)
    // ⚠️ Se ordena por cuánto se SALIÓ el precio de su banda, no por
    // divergencia de fuerza. Es la misma razón por la que existe
    // `ordenPorBollinger` en el banco: con el orden de la app, la fila llamada
    // «Bollinger solo» estaría midiendo «Bollinger desempatado por fuerza» —
    // otra regla con el mismo nombre, y una etiqueta equivocada es un error de
    // medición.
    .sort((a, b) => Math.abs(posicionDe(b.p) ?? 0) - Math.abs(posicionDe(a.p) ?? 0))
    .slice(0, topN)
    .map(({ p, lado }) => mkSetup(p, lado, esc, t, 'bollinger'))

  const corte = t('calc_barrido.corte', { fecha: data.ultima })

  // Las parejas que se mueven juntas, ya filtradas a las que importan. Pasa
  // tal cual desde el barrido publicado: `derivarVista` no la calcula porque
  // no tiene los cierres completos, solo la lleva a la pantalla.
  //
  // ⚠️ A diferencia de `setupsCaida`, aquí un barrido viejo SIN `correl` no
  // revienta: se devuelve lista vacía y la tarjeta no aparece. Es la decisión
  // contraria y a propósito — allá una lista vacía se confundiría con «hoy no
  // hubo señales» y borraría historial en silencio; aquí lo único que pasa es
  // que no se ve una tarjeta informativa hasta que el vigía vuelva a correr.
  const correlaciones = paresQueVanJuntos(data.correl)

  // ⚠️ Y esto es OTRA COSA, aunque salga de la misma matriz: de las señales
  // que la app propone HOY, cuáles son la misma apuesta contando la
  // dirección. La tarjeta de arriba enseña el mapa del mercado; ésta enseña
  // lo que hay que mirar antes de abrir dos de las de hoy. Ver la cabecera de
  // `riesgoEntreSenales` para por qué el lado le da la vuelta al signo.
  //
  // Solo con `setups` —las de la app—: las de la sombra no se proponen, así
  // que cruzarlas hablaría de operaciones que nadie va a abrir.
  const riesgoSenales = riesgoEntreSenales(data.correl, setups)

  // CUÁNTO SE HA ESTRECHADO EL MOVIMIENTO DE CADA PAR, DÓNDE ESTÁ EL PRECIO
  // DENTRO DE SU RANGO, Y LOS NIVELES DEL ÚLTIMO MOVIMIENTO.
  //
  // ⚠️ Es INFORMACIÓN y no decide nada: ni aparece en `clasificar`, ni en
  // `mkSetup`, ni en ningún filtro. En la app hermana la compresión SÍ decide
  // (las señales de rango), y por eso allí la tarjeta tiene que rotularlo así
  // — aquí no, y confundir las dos cosas sería afirmar algo falso.
  //
  // Se ordena por compresión, los más estrechos primero: es lo que hay que
  // mirar, porque el stop de la app sale del ATR y un ATR bajo lo deja corto.
  //
  // ⚠️ Como `correlaciones` y al revés que `setupsCaida`: un barrido viejo sin
  // `compresion` NO revienta. Esos pares salen sin etiqueta y la tarjeta se
  // queda sin ellos; lo único que se pierde es ver una tarjeta informativa
  // hasta que el vigía vuelva a correr.
  const compresionPares = paresRaw
    .map((p) => {
      const fib = fibonacci({
        altos: p.altos20,
        bajos: p.bajos20,
        atrAbs: p.atrAbs,
        minATR: MIN_ATR_FIBONACCI,
      })
      return {
        name: p.name,
        dec: p.dec,
        precio: p.c,
        compresion: p.compresion ?? null,
        nivel: nivelDe(p.compresion, UMBRALES_COMPRESION),
        posicion: posicionEnRango(p.c, p.lo20, p.hi20),
        sup: p.lo20,
        res: p.hi20,
        // ⚠️ SIN LA ÚLTIMA VELA, y esto salió MIRANDO LA CAPTURA: contándola,
        // los CATORCE pares salían con «lleva 1 vela estrecha». No era el
        // mercado — es que la última vela del barrido es la del día EN CURSO,
        // que va a medias, así que su rango es corto en casi todos los pares
        // casi siempre. Un dato bien calculado describiendo otra cosa de la
        // que decía describir, que es la familia de siempre.
        //
        // Ya hay precedente con número: `anchoDeLaVelaEnCurso` existe justo
        // para medir cuánto trae esa vela, y el 2026-10-07 salió al 104 % a
        // las 17:42 UTC — o sea que a media mañana puede traer la mitad.
        estrechas: velasEstrechas(p.altos20?.slice(0, -1), p.bajos20?.slice(0, -1), FRACCION_VELA_ESTRECHA),
        atrPips: p.atrAbs / (p.dec === 2 ? 0.01 : 0.0001),
        fib,
      }
    })
    // Un par sin compresión calculable no se enseña: una fila con un hueco
    // donde va el número se lee como que la app está rota.
    .filter((x) => Number.isFinite(x.compresion))
    .sort((a, b) => a.compresion - b.compresion)

  // HASTA DÓNDE LLEGÓ LA DIVERGENCIA DE HOY, Y CUÁNTO HACÍA FALTA.
  //
  // ⚠️ No decide nada. Es INFORMACIÓN, y existe porque sin ella un reporte sin
  // señales es un HUECO: «el mercado está plano» y «la app está atascada» se
  // ven exactamente igual en pantalla («Ninguno hoy»). Con los dos números al
  // lado, un `0,31 de 0,59` dice «mido bien y hoy no da».
  //
  // ⚠️⚠️ Y HACE FALTA PORQUE LA ESCALA 0-10 NO SIRVE PARA ESTO, que es el error
  // que me engañó a mí el 2026-10-12 teniendo el código delante: `esc` es una
  // normalización de mínimo a máximo, así que **la divisa más débil vale 0 y la
  // más fuerte 10 SIEMPRE**, por pequeña que sea la diferencia real. Un «10,0
  // contra 0,0» no dice que haya divergencia: dice cuál es la primera y cuál la
  // última, y eso es verdad todos los días del año. El número que decide es
  // `dif`, y no se enseñaba en ninguna parte.
  //
  // Sale del `dif` CRUDO de los pares, no de la escala, y ya está en la mano:
  // no cuesta un crédito ni una consulta más.
  const difs = paresRaw.map((p) => Math.abs(p.dif)).filter((d) => Number.isFinite(d))
  // ⚠️ `null` y NUNCA 0 cuando no se puede medir (barrido vacío, `dif` con
  // basura dentro). Un 0 diría «hoy no hubo ninguna divergencia», que es una
  // AFIRMACIÓN sobre el mercado; `null` dice «no lo sé» y quien lo pinte no
  // pinta nada. Misma asimetría que `pearson` y que `edadEnMinutos`.
  const difMax = difs.length ? Math.max(...difs) : null

  // LOS PARES QUE PASARON EL UMBRAL Y SE CAYERON PORQUE SU LADO ESTÁ PAUSADO.
  //
  // ⚠️⚠️ ESTO TAPABA UN HUECO QUE SE LEÍA COMO UN MERCADO PLANO, y costó un
  // error de los caros: el 2026-10-16 y el 19 el reporte de Swing decía
  // «divergencia 1,32 contra un umbral de 0,50» y debajo las CUATRO listas
  // vacías. Parecía «no destacó nada». La verdad era que destacaron cinco
  // pares, los cinco del lado de las VENTAS, y las ventas están pausadas desde
  // el 2026-08-12 (ver `reglas.js`).
  //
  // Y el agujero no es de forma: un par clasificado 'VENTA' con las ventas
  // pausadas NO cae en `vigilancia` tampoco —`vigilancia` solo recoge
  // 'VIGILAR'—, así que desaparece de TODAS las listas sin que nada falle.
  // Dos situaciones opuestas se leían idénticas:
  //
  //     «el mercado está plano, no hay nada»          ← lo que parecía
  //     «hay movimiento claro, todo al lado apagado»  ← lo que era
  //
  // ⚠️ Sale del MISMO `cls` que clasifica las listas, no de una condición
  // nueva: si se reimplementara aquí, el día que una se moviera el aviso
  // contaría pares que la app no dejó fuera. Es el fallo del umbral en nueve
  // sitios, otra vez.
  //
  // ⚠️ `null` —y nunca `{ n: 0 }`— cuando no hay ninguno: quien lo pinte no
  // escribe nada en vez de escribir «0 pares bloqueados», que es una frase
  // sobre el mercado donde no hay nada que decir. Misma asimetría que `difMax`.
  const ladosApagados = incluirVentas ? [] : ['VENTA']
  const bloqueadosRaw = ladosApagados.length
    ? cands.filter((p) => Math.abs(p.dif) > thr && ladosApagados.includes(cls(p)))
    : []
  const bloqueados = bloqueadosRaw.length
    ? { n: bloqueadosRaw.length, lado: 'VENTA', pares: bloqueadosRaw.map((p) => p.name) }
    : null

  // ⚠️ LAS VENTAS EN PAUSA, CON SUS NIVELES (2026-11-13). Lo pidió Néstor: «si
  // pasan los umbrales quiero que se vean». Hasta hoy el reporte solo decía
  // cuántas eran y la app ni eso.
  //
  // ⚠️ NO VUELVEN A SER PROPUESTAS. Van en su PROPIA lista, nunca dentro de
  // `setups`, y cada una lleva `pausada: true` para que la tarjeta lo diga
  // sola. El celular no suena por ellas: los avisos los manda el vigía, que
  // sigue marcándolas como sombra (`esSombra`).
  //
  // ⚠️ SON EXACTAMENTE LAS QUE EL VIGÍA ANOTA. El vigía llama con
  // `incluirVentas: true` y `topN: 3`, así que anota las 3 primeras de
  // `cands` que `cls` da por VENTA; aquí se cogen las mismas, con el mismo
  // `cls`, el mismo orden y la misma geometría (`mkSetup` con tipo de la app).
  // Lo que se ve y lo que se anota no pueden separarse.
  const ventasPausadasRaw = incluirVentas ? [] : cands.filter((p) => cls(p) === 'VENTA').slice(0, topN)
  const setupsPausados = ventasPausadasRaw.map((p) => ({ ...mkSetup(p, 'VENTA', esc, t), pausada: true }))

  // ⚠️ LOS NIVELES RAZONABLES, EN LA SOMBRA (2026-12-07). Las MISMAS entradas
  // que la app —los 3 primeros de cada lado según `cls`, compras Y ventas, se
  // propongan o estén en pausa—, con el R/B siempre entre 1:1 y 1:3 (ver
  // `nivelesRazonablesDe`). Así habla tanto como la app y ninguna señal arriesga
  // más de lo que busca ganar.
  //
  // ⚠️ NO depende de `incluirVentas`: el vigía llama con ventas encendidas y la
  // app con ellas en pausa, y lo que se ve y lo que se anota tienen que ser lo
  // mismo. Por eso se toman de `cands` con `cls` directamente.
  //
  // ⚠️ Va en su PROPIA lista, nunca dentro de `setups`: es un experimento y no
  // se propone. El vigía la anota con `tipo: 'razonable'` (sombra).
  const setupsRazonables = ['COMPRA', 'VENTA'].flatMap((lado) =>
    cands
      .filter((p) => cls(p) === lado && nivelesRazonables(p, lado === 'COMPRA'))
      .slice(0, topN)
      .map((p) => mkSetup(p, lado, esc, t, 'razonable'))
  )

  // Lo que necesita el Analizador, un par por ficha. Va SIN filtrar por «Mis
  // pares» (ver `prueba-cableado.mjs`): ahí la persona elige el par a mano.
  const fichas = paresRaw.map((p) => fichaAnalisis(p, esc))

  return {
    monedas,
    pares,
    fichas,
    compras,
    ventas,
    vigilancia,
    reversiones,
    setups,
    setupsReversion,
    setupsPausados,
    setupsCaida,
    setupsBollinger,
    setupsRazonables,
    correlaciones,
    riesgoSenales,
    compresionPares,
    corte,
    // El umbral EFECTIVO con el que se acaba de clasificar, no la constante:
    // si alguien llama con otro `thr`, esto dice el que se usó de verdad.
    umbral: thr,
    difMax,
    bloqueados,
  }
}

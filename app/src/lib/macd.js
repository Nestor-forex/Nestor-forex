// MACD — Moving Average Convergence Divergence
//
// Néstor pidió medirlo el 2026-12-07: «el MACD también es de tendencia y en las
// apps seguir la tendencia no ha dado resultado, por lo menos con nuestros
// cálculos… y el MACD no lo hemos medido, quién sabe si nos da mejores
// resultados». Este archivo es la matemática y la regla de entrada; el listón
// está en `scripts/lib/preregistro-macd.mjs`, escrito antes de medir.
//
// ─────────────────────────────────────────────────────────────────────────
// LAS TRES LÍNEAS (definición estándar de Gerald Appel, 12 · 26 · 9)
// ─────────────────────────────────────────────────────────────────────────
//   · línea MACD  = EMA rápida (12) − EMA lenta (26) de los cierres
//   · señal       = EMA (9) de la línea MACD
//   · histograma  = MACD − señal
//
// ⚠️ Las EMA se calculan desde el principio de la serie, empezando por la
// media simple de las primeras velas (igual que `emaLast` de la app). La EMA de
// la señal empieza cuando ya hay línea MACD. Con menos velas de las necesarias
// se devuelve `null`, nunca una línea inventada.
//
// ⚠️ Los números 12, 26 y 9 son los de siempre. Se miden también otros dos
// juegos como INFORMACIÓN (más rápido y más lento), porque Néstor quiere ver
// «otros parámetros»; pero se JUZGA solo el estándar, fijado antes de medir.

export const RAPIDA = 12
export const LENTA = 26
export const SENAL = 9

const num = (x) => typeof x === 'number' && Number.isFinite(x)

/** La EMA completa de una serie: un valor por vela, `null` hasta que hay `p`. */
export function emaSerie(serie, p) {
  const out = new Array(serie.length).fill(null)
  if (!Array.isArray(serie) || serie.length < p || !(p > 0)) return out
  let suma = 0
  for (let i = 0; i < p; i++) {
    if (!num(serie[i])) return out
    suma += serie[i]
  }
  let e = suma / p
  out[p - 1] = e
  const k = 2 / (p + 1)
  for (let i = p; i < serie.length; i++) {
    if (!num(serie[i])) return new Array(serie.length).fill(null)
    e = serie[i] * k + e * (1 - k)
    out[i] = e
  }
  return out
}

/**
 * Las tres líneas en cada vela.
 * @returns { macd, senal, hist } — tres arrays del largo de `cierres`, con
 *          `null` donde todavía no se pueden calcular.
 */
export function macdSerie(cierres, { rapida = RAPIDA, lenta = LENTA, senal = SENAL } = {}) {
  const n = Array.isArray(cierres) ? cierres.length : 0
  const vacio = { macd: new Array(n).fill(null), senal: new Array(n).fill(null), hist: new Array(n).fill(null) }
  if (!(rapida < lenta)) return vacio
  const er = emaSerie(cierres, rapida)
  const el = emaSerie(cierres, lenta)
  const macd = er.map((v, i) => (v !== null && el[i] !== null ? v - el[i] : null))
  const inicio = macd.findIndex((v) => v !== null)
  if (inicio === -1) return vacio
  const sen = emaSerie(macd.slice(inicio), senal)
  const senalFull = new Array(n).fill(null)
  sen.forEach((v, k) => (senalFull[inicio + k] = v))
  const hist = macd.map((v, i) => (v !== null && senalFull[i] !== null ? v - senalFull[i] : null))
  return { macd, senal: senalFull, hist }
}

// ═════════════════════════════════════════════════════════════════════════
// LA REGLA DE ENTRADA — MATERIAL DE MEDICIÓN
// ═════════════════════════════════════════════════════════════════════════
//
// Dos disparos, nombrados por lo que hacen:
//
//   · `cruceSenal`  la línea MACD cruza POR ENCIMA de su señal HOY (el
//                   histograma pasa de ≤ 0 a > 0) → COMPRA. Su espejo → VENTA.
//                   ← la CANDIDATA (ver el listón).
//   · `cruceCero`   la línea MACD cruza el cero (información).
//
// Y el CONTROL: el mismo disparo de la candidata, operado al revés.
//
// ⚠️ La regla NO sabe qué día es: recibe el par del barrido (`p`) y una función
// `cierresDe(p)` que le da los cierres hasta ese día. En el banco de pruebas los
// cierres completos NO viajan dentro de `p` (solo los últimos 20), así que el
// guion de medición se los pasa recortados al largo de `p.highs`, que SÍ es la
// serie entera hasta el día de la señal.

function evento(p, cierresDe, disparo, params) {
  const cierres = cierresDe?.(p)
  if (!Array.isArray(cierres) || cierres.length < 3) return null
  const { macd, hist } = macdSerie(cierres, params)
  const i = cierres.length - 1
  if (disparo === 'cruceSenal') {
    const a = hist[i - 1]
    const b = hist[i]
    if (a === null || b === null) return null
    if (a <= 0 && b > 0) return 'ALCISTA'
    if (a >= 0 && b < 0) return 'BAJISTA'
    return null
  }
  if (disparo === 'cruceCero') {
    const a = macd[i - 1]
    const b = macd[i]
    if (a === null || b === null) return null
    if (a <= 0 && b > 0) return 'ALCISTA'
    if (a >= 0 && b < 0) return 'BAJISTA'
    return null
  }
  return null
}

/**
 * La regla, con la firma que espera `generarSenales` (p, esc, thr).
 * ⚠️ No mira la fuerza relativa: sería otra regla con el mismo nombre.
 */
export const reglaMACD =
  ({ cierresDe, disparo = 'cruceSenal', lectura = 'aFavor', params = {} } = {}) =>
  (p) => {
    const e = evento(p, cierresDe, disparo, params)
    if (!e) return null
    const aFavor = e === 'ALCISTA' ? 'COMPRA' : 'VENTA'
    if (lectura === 'aFavor') return aFavor
    return aFavor === 'COMPRA' ? 'VENTA' : 'COMPRA'
  }

/**
 * Orden para el corte de los N mejores: el tamaño del histograma medido en ATR.
 * Sin esto la medición usaría el orden de la app (fuerza) y la fila diría
 * «MACD» midiendo «MACD desempatado por fuerza».
 */
export const ordenPorMACD =
  ({ cierresDe, params = {} } = {}) =>
  (p) => {
    const cierres = cierresDe?.(p)
    if (!Array.isArray(cierres) || !num(p?.atrAbs) || !(p.atrAbs > 0)) return 0
    const { hist } = macdSerie(cierres, params)
    const h = hist[hist.length - 1]
    return h === null ? 0 : Math.abs(h) / p.atrAbs
  }

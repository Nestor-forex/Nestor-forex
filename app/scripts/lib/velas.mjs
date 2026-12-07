// Descarga de velas DIARIAS desde Twelve Data, compartida por los scripts de
// Node (reporte diario, vigía y la comparación de fuentes).
//
// Se piden los 14 pares DIRECTAMENTE, no solo las 7 divisas contra el dólar.
// Es la diferencia importante con la app hermana de intradía, y la razón está
// medida: derivar un cruce como EUR/CHF a partir del euro y del franco contra
// el dólar obliga a combinar el máximo de uno con el mínimo del otro, o sea a
// dar por hecho que ambos extremos ocurrieron en el mismo instante. En velas
// de una hora ese error es pequeño; en velas de un DÍA entero se dispara —al
// medirlo daba ATR un 400% mayor del real en los cruces, que habría puesto
// stops disparatados—. Pidiéndolos directos, el máximo y el mínimo son los de
// verdad en los 14.
//
// Devuelve { fechas, rates, rangosPar }:
//   · rates[fecha][divisa]        → unidades de esa divisa por 1 USD (lo que
//                                    espera marketCalc para la fuerza relativa)
//   · rangosPar[fecha][par]       → { h, l } reales de ese par ese día

import { readFileSync } from 'node:fs'

import { limpiar } from './rejilla-limpia.mjs'
import { describirArreglo, sanearPares } from './sanear-velas.mjs'

// Los 14 que muestra la app, en el formato que usa Twelve Data.
export const PARES = [
  'EUR/USD', 'GBP/USD', 'USD/JPY', 'USD/CHF', 'USD/CAD', 'AUD/USD', 'NZD/USD',
  'EUR/CHF', 'EUR/CAD', 'EUR/NZD', 'GBP/CAD', 'GBP/JPY', 'NZD/CHF', 'NZD/CAD',
]

// De qué par sale la cotización de cada divisa contra el dólar, y si hay que
// darle la vuelta. `rates` guarda cuántas unidades de la divisa vale 1 USD:
// para USD/JPY eso es el precio tal cual; para EUR/USD es su inverso.
const DE_PAR = {
  EUR: { par: 'EUR/USD', invertir: true },
  GBP: { par: 'GBP/USD', invertir: true },
  JPY: { par: 'USD/JPY', invertir: false },
  CHF: { par: 'USD/CHF', invertir: false },
  CAD: { par: 'USD/CAD', invertir: false },
  AUD: { par: 'AUD/USD', invertir: true },
  NZD: { par: 'NZD/USD', invertir: true },
}

// DE DÓNDE SALE LA LLAVE.
//
// Primero del secreto `TWELVEDATA_KEY` del repositorio, y si no está, de
// `.env.production`.
//
// ⚠️ ESTO ESTÁ A MEDIO CAMINO, A PROPÓSITO. La llave todavía está escrita en
// `.env.production`, o sea en el repositorio. Ya NO llega al navegador —la app
// lee el barrido publicado desde el 2026-08-09— pero sigue ahí, a la vista.
//
// Y es **la misma llave que usa la app hermana de intradía**, así que las dos
// comparten los 800 créditos diarios: quien la saque de un repositorio puede
// dejar sin precios a las dos apps.
//
// PARA CERRARLO HACEN FALTA DOS PASOS, EN ESTE ORDEN:
//   1. crear el secreto TWELVEDATA_KEY EN ESTE repositorio (los secretos son
//      por repositorio: el que ya existe en intradía no sirve aquí),
//   2. y solo entonces borrar la línea de `.env.production`.
// Al revés se quedan sin precios el vigía y el reporte diario.
//
// En intradía este mismo cambio ya está terminado (su PR #35), y al hacerlo
// apareció que un workflow se había quedado sin el `env` y habría fallado. Por
// eso aquí los cuatro que llaman a estos guiones ya lo llevan: cuando se cree
// el secreto, solo quedará borrar la línea.
export function leerLlave(base = import.meta.url) {
  const delEntorno = process.env.TWELVEDATA_KEY
  if (delEntorno && delEntorno.trim()) return delEntorno.trim()

  const env = readFileSync(new URL('../../.env.production', base), 'utf8')
  const m = env.match(/^VITE_TWELVEDATA_KEY=(.+)$/m)
  if (!m || !m[1].trim()) {
    throw new Error(
      'No hay llave de Twelve Data. En GitHub Actions: falta pasarle al paso ' +
        '`env: TWELVEDATA_KEY: ${{ secrets.TWELVEDATA_KEY }}`. En un computador: ' +
        'exporta TWELVEDATA_KEY o pon VITE_TWELVEDATA_KEY en app/.env.production ' +
        '(sin subirla al repositorio).'
    )
  }
  return m[1].trim()
}

const esperar = (ms) => new Promise((res) => setTimeout(res, ms))

// El plan gratuito da 8 créditos por minuto y cada símbolo cuesta 1. Por eso
// los 14 pares van en dos tandas de 7 con una pausa en medio: pedirlos todos
// de golpe daría 429 siempre. El reintento queda igual por si algo más está
// consumiendo cuota en ese momento.
const POR_TANDA = 7
const PAUSA_MS = 65_000

// Dos fallos distintos, dos esperas distintas.
//
//   · 429 = nos pasamos de la cuota por minuto. Hay que esperar a que pase el
//     minuto entero, así que la espera es larga.
//   · 5xx o un error de red = el servidor de Twelve Data se cayó un momento.
//     Eso se pasa en segundos, y esperar un minuto sería tirar el tiempo.
//
// Hasta el 2026-08-25 SOLO se reintentaba el 429. Una corrida del banco de
// pruebas se cayó entera con un HTTP 522 (el servidor no respondió) DESPUÉS de
// haber bajado la primera tanda, o sea con créditos ya gastados y sin ningún
// número a cambio. Es exactamente el final que este archivo intenta evitar.
const ESPERAS_CORTAS_MS = [4_000, 15_000, 45_000]

async function pedir(url, reintentos = 2, intentoCorto = 0) {
  let r
  try {
    r = await fetch(url, { signal: AbortSignal.timeout(30_000) })
  } catch (e) {
    // Ni siquiera hubo respuesta: se cayó la red o venció el tiempo de espera.
    if (intentoCorto < ESPERAS_CORTAS_MS.length) {
      await esperar(ESPERAS_CORTAS_MS[intentoCorto])
      return pedir(url, reintentos, intentoCorto + 1)
    }
    throw e
  }
  if (r.status === 429 && reintentos > 0) {
    await esperar(PAUSA_MS)
    return pedir(url, reintentos - 1, intentoCorto)
  }
  if (r.status >= 500 && intentoCorto < ESPERAS_CORTAS_MS.length) {
    await esperar(ESPERAS_CORTAS_MS[intentoCorto])
    return pedir(url, reintentos, intentoCorto + 1)
  }
  if (!r.ok) throw new Error('HTTP ' + r.status + (r.status === 429 ? ' (límite de consultas por minuto)' : ''))
  return r
}

async function bajarTanda(simbolos, apiKey, velas) {
  const r = await pedir(
    `https://api.twelvedata.com/time_series?symbol=${encodeURIComponent(simbolos.join(','))}` +
      `&interval=1day&outputsize=${velas}&timezone=UTC&apikey=${apiKey}`
  )
  const j = await r.json()

  const salida = {}
  for (const sym of simbolos) {
    // Con un solo símbolo, Twelve Data responde el objeto pelado en vez de
    // envolverlo con el nombre del símbolo.
    const bloque = simbolos.length === 1 ? j : j[sym]
    if (!bloque || bloque.status === 'error' || !Array.isArray(bloque.values)) {
      throw new Error(`sin datos de ${sym}${bloque?.message ? ' — ' + bloque.message : ''}`)
    }
    const mapa = new Map()
    for (const v of bloque.values) {
      mapa.set(v.datetime, {
        c: parseFloat(v.close),
        h: parseFloat(v.high),
        l: parseFloat(v.low),
        // La apertura (2026-11-17), para que la gráfica de la práctica dibuje
        // velas de verdad. Viene en la MISMA consulta: no cuesta créditos.
        o: parseFloat(v.open),
      })
    }
    salida[sym] = mapa
  }
  return salida
}

/**
 * @param velas cuántos DÍAS se piden. 300 es lo que usan el vigía y el reporte
 *              diario, y es lo que ve la app en producción (unos 14 meses de
 *              mercado). El banco de pruebas pide muchos más.
 *
 *              No cuesta un crédito extra: Twelve Data cobra por CONSULTA, no
 *              por vela, así que pedir 1500 días vale lo mismo que pedir 300.
 *              El tope de la API son 5000, que en velas diarias son casi 20
 *              años. (En la app hermana, con velas de una hora, esos mismos
 *              5000 son solo 7 meses — por eso allí hace falta pedir por
 *              tramos de fechas y aquí no.)
 *
 * @param rejilla `'limpia'` (lo normal) o `'cruda'`. Ver abajo.
 *
 * ─────────────────────────────────────────────────────────────────────────
 * ⚠️⚠️ LA REJILLA SE LIMPIA AQUÍ, Y POR DEFECTO
 * ─────────────────────────────────────────────────────────────────────────
 * Twelve Data emite velas «diarias» de FIN DE SEMANA en la serie de Forex, y
 * el mercado está cerrado el sábado entero y abre el domingo solo a las 22:00
 * UTC. Medido sobre 300 velas reales el 2026-09-30: 44 de las 51 velas
 * estrechas caen en fin de semana, CERO en lunes y viernes, y el 81 % de los
 * sábados son estrechos — traen el 27 % del recorrido normal de su par.
 *
 * Contarlas como días completos mide el ATR DE MENOS (+18,5 % de mediana al
 * quitarlas, 12 de 14 pares por encima del umbral) y, peor, hace que «los
 * últimos 10 días» de `lo10` sean en realidad unos 14 — de ahí que el stop de
 * USD/JPY se moviera un 80 %. Eso no es una opinión sobre el mercado: es
 * aritmética sobre el dato de entrada.
 *
 * ⚠️ Y NO ES PORQUE LA APP MIDA MEJOR ASÍ. Está medido que no:
 * `medir-rejilla-swing.mjs` dio veredicto `igual` (−0,035 sucia contra −0,040
 * limpia, dentro del ruido de 0,024). Se limpia por HONESTIDAD DEL DATO, que
 * es una razón distinta y se decidió a conciencia — el listón escrito antes
 * ya decía que un resultado peor NO autoriza quedarse con datos sucios.
 *
 * ⚠️ POR DEFECTO, a propósito, y la asimetría es la de siempre: un guion nuevo
 * que se escriba mañana y se olvide de limpiar le daría a alguien un stop
 * calculado con días que no existieron; uno que pida `'cruda'` sin querer
 * compara lo mismo contra lo mismo y se ve. Los dos errores no cuestan igual,
 * así que el seguro va de serie.
 *
 * ⚠️ `'cruda'` es SOLO para los guiones que estudian la rejilla misma — los
 * que tienen que ver las dos para poder compararlas. `prueba-rejilla-limpia`
 * tiene un manifiesto de quién pide cada cosa y FALLA si aparece un guion
 * nuevo que no haya decidido, para que no se cuele por descuido.
 */
/**
 * Cuántos días de calendario se piden cuando hacen falta las MEDIAS LARGAS.
 *
 * La EMA de 200 necesita 3 veces su periodo para salir bien (`VECES_EMA` en
 * `medias.js`): 600 días de MERCADO. Con la rejilla limpia, de cada 7 días de
 * calendario quedan 5 de mercado, así que 950 dan ~678 — con margen para los
 * feriados en que algún par no cotiza.
 *
 * ⚠️ NO CUESTA NI UN CRÉDITO MÁS: Twelve Data cobra por consulta, no por vela.
 */
export const VELAS_MEDIAS = 950

/**
 * De cada par, solo los `n` días MÁS RECIENTES.
 *
 * Es lo que devuelve la API cuando se le piden `n`: por eso, al pedir más para
 * las medias, el barrido de siempre se arma con esto y sale IDÉNTICO al de
 * antes. Si el barrido cambiara, cambiarían el ATR (Wilder recorre la serie
 * entera), el stop y las señales — y el historial dejaría de describir una sola
 * cosa a mitad de camino. Hay comprobación.
 */
export function recortarUltimas(porPar, n) {
  const salida = {}
  for (const [sym, mapa] of Object.entries(porPar)) {
    const fechas = [...mapa.keys()].sort().slice(-n)
    salida[sym] = new Map(fechas.map((d) => [d, mapa.get(d)]))
  }
  return salida
}

// De los mapas por par a lo que lee `computarBarrido`.
function armar(porPar) {
  // Solo los días que trajeron dato en LOS 14, para no dejar huecos si alguno
  // no cotizó por feriado local.
  const primero = porPar[PARES[0]]
  const fechas = [...primero.keys()].filter((d) => PARES.every((p) => porPar[p].has(d))).sort()

  const rates = {}
  const rangosPar = {}
  for (const d of fechas) {
    const fila = {}
    for (const [ccy, { par, invertir }] of Object.entries(DE_PAR)) {
      const v = porPar[par].get(d).c
      fila[ccy] = invertir ? 1 / v : v
    }
    rates[d] = fila

    const filaRangos = {}
    for (const p of PARES) {
      const v = porPar[p].get(d)
      // Si un día llegara sin máximo/mínimo, se usa el cierre para ese día en
      // vez de romper todo el barrido.
      filaRangos[p] = {
        h: Number.isFinite(v.h) ? v.h : v.c,
        l: Number.isFinite(v.l) ? v.l : v.c,
        c: v.c,
        // ⚠️ Sin apertura NO se pone el cierre en su lugar: una vela con la
        // apertura inventada se dibujaría como si fuera real. Se deja fuera y
        // la gráfica cae a barras de máximo-mínimo.
        ...(Number.isFinite(v.o) ? { o: v.o } : {}),
      }
    }
    rangosPar[d] = filaRangos
  }
  return { fechas, rates, rangosPar }
}

/**
 * @param velasLargas  (opcional) si se da, se piden ESOS días en la misma
 *                     consulta y vuelven aparte, en `largo`, solo para las
 *                     medias largas. El barrido de siempre sigue saliendo de los
 *                     últimos `velas`, idéntico a antes. Ver `VELAS_MEDIAS`.
 */
export async function obtenerVelas(apiKey, { minBarras = 60, velas = 300, rejilla = 'limpia', velasLargas = null } = {}) {
  if (rejilla !== 'limpia' && rejilla !== 'cruda') {
    throw new Error(`rejilla debe ser 'limpia' o 'cruda', no ${JSON.stringify(rejilla)}`)
  }
  const pedirDias = Number.isFinite(velasLargas) && velasLargas > velas ? velasLargas : velas
  const porParTodo = {}
  for (let i = 0; i < PARES.length; i += POR_TANDA) {
    if (i > 0) await esperar(PAUSA_MS)
    Object.assign(porParTodo, await bajarTanda(PARES.slice(i, i + POR_TANDA), apiKey, pedirDias))
  }
  // ⚠️ UN EXTREMO IMPOSIBLE NO ENTRA (2026-12-07): ver `sanear-velas.mjs`.
  //
  // Se sanea POR SEPARADO lo de siempre y la serie larga, a propósito: el
  // recorrido mediano sale de la serie que se sanea, y si lo de siempre se
  // saneara con la mediana de la larga, el barrido podría cambiar según se
  // pidieran o no las medias. `prueba-medias-largas` exige que sea idéntico.
  const recortado = pedirDias > velas ? recortarUltimas(porParTodo, velas) : porParTodo
  const { porPar, arreglos } = sanearPares(recortado)
  for (const a of arreglos) console.warn('⚠️ dato roto del proveedor, corregido:\n' + describirArreglo(a))
  const { fechas, rates, rangosPar } = armar(porPar)

  const cruda = { fechas, rates, rangosPar }
  const salida = rejilla === 'cruda' ? cruda : limpiar(cruda)
  // Lo que se corrigió va también en la salida, para que el guion lo pueda
  // contar en su informe y no solo en el registro.
  salida.saneados = arreglos

  // La serie larga, con la MISMA rejilla, solo para las medias. Sin
  // `velasLargas` no existe y `computarBarrido` usa la de siempre.
  if (pedirDias > velas) {
    const saneadoLargo = sanearPares(porParTodo)
    for (const a of saneadoLargo.arreglos) {
      if (!arreglos.some((b) => b.par === a.par && b.fecha === a.fecha && b.campo === a.campo)) {
        console.warn('⚠️ dato roto del proveedor, corregido (serie larga):\n' + describirArreglo(a))
      }
    }
    const largoCrudo = armar(saneadoLargo.porPar)
    const largo = rejilla === 'cruda' ? largoCrudo : limpiar(largoCrudo)
    // `rangosPar` va también para el laboratorio (`historia.json`): las
    // medias solo leen `fechas` y `rates`, así que el barrido no cambia.
    salida.largo = { fechas: largo.fechas, rates: largo.rates, rangosPar: largo.rangosPar }
  }

  // ⚠️ EL MÍNIMO SE COMPRUEBA DESPUÉS DE LIMPIAR, no antes.
  //
  // «Suficientes días para calcular los indicadores» significa días de
  // MERCADO: un sábado no aporta nada a una EMA20. Comprobarlo antes dejaría
  // pasar una serie que parece de 60 días y en realidad trae 43 útiles.
  if (salida.fechas.length < minBarras) {
    throw new Error(
      `no hay suficientes días recientes para calcular los indicadores ` +
        `(${salida.fechas.length} de mercado, mínimo ${minBarras})`
    )
  }

  return salida
}

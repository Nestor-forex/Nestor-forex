// EL LISTÓN DE LOS «NIVELES RAZONABLES», PARA SU REGISTRO HACIA ADELANTE.
//
// Escrito el 2026-12-07, ANTES de medirlo en el banco y antes de que se anotara
// una sola operación real.
//
// ═════════════════════════════════════════════════════════════════════════
// DE DÓNDE SALE
// ═════════════════════════════════════════════════════════════════════════
//
// Néstor vio que las señales de la app salen casi siempre arriesgando más de lo
// que buscan ganar, y tenía razón: en el registro real de Swing, 55 de 63
// señales de la app y 45 de 49 ventas en pausa estaban por debajo de 1:1.
// Primero pidió una norma (no proponer nada por debajo de 1:1), y al ver que
// con esa norma la app proponía ~1 señal por semana dijo lo que manda sobre
// este experimento:
//
//   «las apps tienen que hablar pero sin mentiras ni engaños… y si ponemos
//    algo en prueba que nos hable, es decir, que nos dé recomendaciones con
//    unas métricas menos estrictas pero razonables?»
//
// Así que la regla es:
//
//   · las MISMAS entradas que la app (los 3 primeros de cada lado, compras y
//     ventas), así que habla tanto como ella;
//   · el Stop-loss a 1,5 ATR;
//   · el Take-profit en el nivel de estructura más cercano por delante (el
//     extremo de 10 o de 20 días) si cae entre 1 y 3 veces el riesgo; más
//     cerca o sin nivel → 1:1; más lejos → 1:3.
//
// La cuenta vive en `nivelesRazonablesDe` (src/lib/marketCalc.js) y el banco la
// importa: lo que se mide y lo que se anota son la misma función.
//
// ═════════════════════════════════════════════════════════════════════════
// ⚠️⚠️ LO QUE SE ESPERA, DICHO ANTES DE VERLO
// ═════════════════════════════════════════════════════════════════════════
//
// **Lo más probable es que NO gane.** La rejilla de 12 geometrías del
// 2026-08-25 perdió en las doce, con las mismas entradas. Cambiar dónde van
// los niveles reparte el resultado entre acierto y tamaño, no crea ventaja.
// Por eso este listón NO autoriza a decir «la app mejoró» si la regla habla
// más y protege mejor: eso es lo que hace POR CONSTRUCCIÓN, no un resultado.
//
// Lo que sí se puede medir y vale la pena saber:
//   1. si con el R/B acotado la pérdida por operación se queda PARECIDA a la de
//      la app (o sea, que proteger no cuesta dinero) o empeora;
//   2. y, con 150 operaciones reales, si gana.
//
// ⚠️ Si algún día un resultado queda a un pelo, la respuesta NO es aflojar un
// criterio. Éste es el momento exacto para el que se escribe un listón antes.

export const FECHA_DEL_LISTON = '2026-12-07'

/**
 * El veredicto sale de días que nadie ha mirado. El banco de pruebas solo dice
 * de dónde parte: esos cinco años ya se usaron para la rejilla del 2026-08-25.
 */
export const FUENTE_DEL_VEREDICTO = 'registro hacia adelante'

/** El mismo 150 que las demás reglas de la sombra: sale de aritmética (±8 puntos). */
export const MIN_OPS = 150

/** Gana con costes (spread por par) por al menos esto por unidad de riesgo. */
export const UMBRAL = 0.02

/** Aguanta 0,5 pips de swap por noche: el lado caro de lo normal. */
export const SWAP_EXIGIDO = 0.5

/**
 * ⚠️ El criterio que es propio de ESTA regla: tiene que HABLAR. Es el motivo
 * por el que existe. Si en la realidad diera menos de esto, no cumpliría lo que
 * se le pidió aunque ganara.
 */
export const MIN_SENALES_MES = 15

/** Ningún par aporta más del 40 % del resultado. */
export const MAX_POR_PAR = 0.4

/**
 * ⚠️ Y una comprobación de construcción, no de mercado: NINGUNA operación
 * anotada puede salir fuera de 1:1 a 1:3. Si saliera, la regla no es la que
 * dice ser y el resto de los números no describen nada.
 */
export const RB_RANGO = Object.freeze([1, 3])

/**
 * El veredicto lo CALCULA esta función. No lo argumenta nadie.
 *
 * ⚠️ Se niega a juzgar cuando falta un número, en vez de dar «no pasa» — que se
 * leería como «se midió y falló».
 *
 * @param d { ops, porRiesgo, primeraMitad, segundaMitad, conSwap,
 *            appPorRiesgo, senalesMes, maxPorPar, rbMin, rbMax }
 */
export function juzgar(d) {
  const n = (x) => typeof x === 'number' && Number.isFinite(x)
  const campos = ['ops', 'porRiesgo', 'primeraMitad', 'segundaMitad', 'conSwap', 'appPorRiesgo', 'senalesMes', 'rbMin', 'rbMax']
  const faltan = campos.filter((c) => !n(d?.[c]))
  // ⚠️ El reparto por par solo tiene sentido cuando HAY ganancia que repartir.
  // Si el total no gana, `maxPorPar` llega `null` a propósito (dividir entre
  // cero o entre una pérdida daría un número sin sentido) y el criterio sale
  // ❌ con su motivo. Si el total gana y falta el reparto, eso SÍ es un dato
  // que falta y no se juzga: un `null` nunca es un aprobado.
  if (n(d?.porRiesgo) && d.porRiesgo > 0 && !n(d?.maxPorPar)) faltan.push('maxPorPar')
  if (faltan.length) return { veredicto: null, sePudoMedir: false, faltan, criterios: [] }

  const EPS = 1e-9
  const ge = (a, b) => a >= b - EPS
  const criterios = [
    { nombre: `al menos ${MIN_OPS} operaciones reales`, pasa: d.ops >= MIN_OPS, dice: `${d.ops} operaciones` },
    {
      nombre: `todas entre 1:${RB_RANGO[0]} y 1:${RB_RANGO[1]}`,
      pasa: ge(d.rbMin, RB_RANGO[0]) && d.rbMax <= RB_RANGO[1] + EPS,
      dice: `de 1:${d.rbMin.toFixed(2)} a 1:${d.rbMax.toFixed(2)}`,
    },
    { nombre: 'gana con costes', pasa: ge(d.porRiesgo, UMBRAL), dice: `${d.porRiesgo.toFixed(3)} (hace falta ≥ ${UMBRAL})` },
    {
      nombre: 'gana en las DOS mitades',
      pasa: d.primeraMitad > 0 && d.segundaMitad > 0,
      dice: `1ª ${d.primeraMitad.toFixed(3)} · 2ª ${d.segundaMitad.toFixed(3)}`,
    },
    { nombre: `aguanta ${SWAP_EXIGIDO} de swap`, pasa: d.conSwap > 0, dice: `${d.conSwap.toFixed(3)} pagando ${SWAP_EXIGIDO} pips/noche` },
    {
      nombre: 'mide mejor que las señales de la app en el mismo periodo',
      pasa: d.porRiesgo > d.appPorRiesgo,
      dice: `${d.porRiesgo.toFixed(3)} contra ${d.appPorRiesgo.toFixed(3)}`,
    },
    { nombre: `habla: al menos ${MIN_SENALES_MES} señales al mes`, pasa: ge(d.senalesMes, MIN_SENALES_MES), dice: `${d.senalesMes.toFixed(1)} al mes` },
    {
      nombre: `ningún par aporta más del ${MAX_POR_PAR * 100} %`,
      pasa: n(d.maxPorPar) && d.maxPorPar <= MAX_POR_PAR + EPS,
      dice: n(d.maxPorPar)
        ? `el mayor aporta el ${(d.maxPorPar * 100).toFixed(0)} %`
        : 'no hay ganancia que repartir entre los pares: el total no gana',
    },
  ]
  return {
    veredicto: criterios.every((c) => c.pasa) ? 'pasa' : 'noPasa',
    sePudoMedir: true,
    faltan: [],
    criterios,
  }
}

export const QUE_HACER = Object.freeze({
  pasa:
    'Se le PROPONE a Néstor que las señales de la app usen estos niveles, con ' +
    'su propio PR, su prueba y su verificación en navegador. Lo decide él.',
  noPasa:
    'Sigue en la sombra o se apaga. Si lo único que falla es «gana», la regla ' +
    'cumplió lo que se le pidió (hablar sin arriesgar más de lo que busca) y ' +
    'lo que sigue faltando es una ENTRADA con ventaja, no otros niveles.',
  siempre:
    'Nada de esto enciende una señal por su cuenta: no despierta ningún ' +
    'celular salvo a quien encienda su aviso en «Avisos de los experimentos», ' +
    'y se enseña rotulada como prueba.',
})

// EL LISTÓN DEL MACD — escrito el 2026-12-07, ANTES de medir.
//
// ⚠️ ESTE ARCHIVO SE ESCRIBE Y SE COMMITEA ANTES DE CORRER LA MEDICIÓN. El
// historial de commits es lo que lo prueba. Si algún resultado queda a un pelo
// de un criterio, la respuesta NO es mover el criterio.

export const FECHA_DEL_LISTON = '2026-12-07'

// DE DÓNDE SALE LA PREGUNTA
//
// Néstor, el 2026-12-07, tras leer lo que contó Qwen de sus competencias:
// «el MACD también es de tendencia y en las apps seguir la tendencia no ha dado
// resultado, por lo menos con nuestros cálculos, que creo deberíamos seguir
// utilizando pero con otros parámetros; y el MACD no lo hemos medido, quién sabe
// si nos da mejores resultados».

// ⚠️⚠️ LO QUE SE DECIDE AQUÍ

/** El disparo de la candidata: la línea MACD cruza su señal. */
export const DISPARO_CANDIDATO = 'cruceSenal'

/** La candidata opera a favor del cruce; el control, el MISMO disparo al revés. */
export const LECTURA_CANDIDATA = 'aFavor'
export const LECTURA_CONTROL = 'contra'

/** Los parámetros que se JUZGAN: los estándar. */
export const PARAMS_JUZGADOS = Object.freeze({ rapida: 12, lenta: 26, senal: 9 })

/**
 * Los otros parámetros, que Néstor quiere ver. Se miden y se IMPRIMEN como
 * información; que uno salga mejor NO lo asciende: elegir el mejor de varios
 * juegos sobre los mismos días es justo el sobreajuste que este proyecto evita.
 */
export const PARAMS_INFORMACION = Object.freeze([
  Object.freeze({ nombre: 'rápido 8 · 17 · 9', rapida: 8, lenta: 17, senal: 9 }),
  Object.freeze({ nombre: 'lento 19 · 39 · 9', rapida: 19, lenta: 39, senal: 9 }),
])

export const VARIANTE_JUZGADA = 'cruce de la línea MACD con su señal, 12 · 26 · 9'

// EL PRIOR, escrito antes y EN CONTRA:
//
//   1. El MACD es una resta de dos medias exponenciales: es SEGUIR LA TENDENCIA
//      con otro nombre. En Swing todo lo que persigue el movimiento ha perdido:
//      la app (−0,04), el FVG (−0,055), el Ichimoku (−0,044).
//   2. Lo único positivo de este proyecto compra debilidad.
//   3. Hsu, Taylor y Wang (2016) y Coakley et al. (2016) no encuentran reglas
//      de medias que sobrevivan en divisas desarrolladas desde los noventa.
//
// Lo más probable es que NO pase. Se mide porque nunca se había medido.

// ─────────────────────────────────────────────────────────────────────────
// LOS CRITERIOS. Todos obligatorios.
// ─────────────────────────────────────────────────────────────────────────

/** Cuánto hay que ganar por unidad de riesgo, con costes y vara neutra 1:1. */
export const UMBRAL = 0.02

/** Señales al mes por debajo de las cuales la regla no sirve de producto. */
export const MIN_SENALES_MES = 8

/** Cuánto swap por noche tiene que aguantar y seguir ganando. */
export const SWAP_EXIGIDO = 0.5

/** Ningún par puede aportar más que esto del total de operaciones. */
export const MAX_POR_PAR = 0.4

/** Mínimo de operaciones para que un grupo pueda juzgarse siquiera. */
export const MIN_OPS = 150

/**
 * ⚠️ EL CRITERIO PROPIO: el CONTROL tiene que salir PEOR que la candidata.
 *
 * Si el mismo disparo operado al revés mide igual o mejor, la candidata no está
 * leyendo nada del indicador: está recogiendo lo que el mercado dio ese periodo a
 * cualquier operación abierta esos días.
 */
export const EXIGE_CONTROL_PEOR = true

// ─────────────────────────────────────────────────────────────────────────
// EL VEREDICTO LO CALCULA ESTA FUNCIÓN. No lo argumenta nadie.
// ─────────────────────────────────────────────────────────────────────────

/**
 * @param d  { candidata, control, candidataSwap, meses, porPar }
 *           donde cada grupo es { ops, por1R, mitad1, mitad2 }.
 *
 * ⚠️ SE NIEGA A DAR VEREDICTO si falta un número o si un grupo no llega a
 * MIN_OPS, en vez de tratar lo que falta como un cero. Un `?? 0` ya hizo PASAR
 * un criterio sobre un grupo vacío el 2026-10-12. Un falso verde es peor que
 * un rojo.
 */
export function juzgar(d) {
  const faltan = []
  const grupo = (nombre, g) => {
    if (!g || !Number.isFinite(g.por1R) || !Number.isFinite(g.mitad1) || !Number.isFinite(g.mitad2)) {
      faltan.push(`${nombre}: sin número que juzgar`)
      return
    }
    if (!Number.isFinite(g.ops) || g.ops < MIN_OPS) {
      faltan.push(`${nombre}: ${g?.ops ?? 0} operaciones, hacen falta ${MIN_OPS}`)
    }
  }
  grupo('la candidata', d?.candidata)
  grupo('el control', d?.control)
  if (!Number.isFinite(d?.candidataSwap?.por1R)) faltan.push('falta la fila del swap de la candidata')
  if (!Number.isFinite(d?.meses) || d.meses <= 0) faltan.push('falta el número de meses')
  if (!Number.isFinite(d?.porPar)) faltan.push('falta el reparto por par')

  if (faltan.length) return { pasa: false, pasados: 0, noSePudoMedir: faltan.join(' · '), detalle: [] }

  const c = d.candidata
  const detalle = [
    ['gana con costes', c.por1R >= UMBRAL - 1e-9, `${c.por1R.toFixed(3)} (hace falta ≥ ${UMBRAL})`],
    ['gana en las DOS mitades', c.mitad1 > 0 && c.mitad2 > 0, `1ª ${c.mitad1.toFixed(3)} · 2ª ${c.mitad2.toFixed(3)}`],
    [
      `aguanta ${SWAP_EXIGIDO} de swap`,
      d.candidataSwap.por1R > 0,
      `${d.candidataSwap.por1R.toFixed(3)} pagando ${SWAP_EXIGIDO} pips/noche`,
    ],
    [
      `al menos ${MIN_SENALES_MES} señales/mes`,
      c.ops / d.meses >= MIN_SENALES_MES,
      `${(c.ops / d.meses).toFixed(1)} al mes`,
    ],
    [
      'el CONTROL sale peor',
      d.control.por1R < c.por1R,
      `control ${d.control.por1R.toFixed(3)} contra ${c.por1R.toFixed(3)}`,
    ],
    [
      `ningún par aporta más del ${MAX_POR_PAR * 100} %`,
      d.porPar <= MAX_POR_PAR,
      `el mayor aporta el ${(d.porPar * 100).toFixed(0)} %`,
    ],
  ]
  const pasados = detalle.filter(([, ok]) => ok).length
  return { pasa: pasados === detalle.length, pasados, total: detalle.length, detalle }
}

// ─────────────────────────────────────────────────────────────────────────
// ⚠️ LO QUE NO AUTORIZA NINGÚN RESULTADO
// ─────────────────────────────────────────────────────────────────────────

export const QUE_HACER = {
  pasa:
    'NO se enciende nada. Pasar el listón convierte esto en CANDIDATA a correr ' +
    'en la sombra —anotarse hacia adelante sin proponerse a nadie—, y la ' +
    'decisión es de Néstor; y podría entrar en el Analizador como herramienta. Encenderla de verdad pediría 150 operaciones ' +
    'REALES, porque estos días ya se han mirado.',
  noPasa:
    'La regla se queda fuera y no se vuelve a medir sobre este mismo periodo: ' +
    'barrer ventanas o tamaños sobre estos días devuelve el mismo número por ' +
    'construcción. Y NO entra en el Analizador.',
  control:
    'Que el CONTROL gane NO lo asciende a regla: se miraría después de ver la ' +
    'tabla, que es el troceo a posteriori que este proyecto rechazó con la ' +
    'confluencia y con el barrido de liquidez.',
  siempre:
    'Nada de esto cambia una sola señal de la app. Swing sigue en ' +
    '−0,03/−0,04 por unidad de riesgo hasta que algo pase su propio registro ' +
    'hacia adelante.',
}

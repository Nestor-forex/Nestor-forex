// EL LISTÓN DEL STOP MÓVIL («TRAILING STOP»), ESCRITO ANTES DE MEDIRLO.
//
// Fecha de redacción: 2026-12-07. La primera corrida de `medir-trailing.mjs` es
// posterior a este archivo, y el historial de commits lo demuestra.
//
// ─────────────────────────────────────────────────────────────────────────
// DE DÓNDE SALE LA PREGUNTA
// ─────────────────────────────────────────────────────────────────────────
// Qwen, al contar sus competencias (2026-12-07), dijo que usaba un stop móvil
// para asegurar ganancias. Néstor pidió medirlo. Aquí nunca se había medido:
// sí el breakeven (2026-10-07), que suspendió — 0 de 5 niveles mejoraron.
//
// ⚠️ Y conviene decir lo que el stop móvil cambia, que no es lo que parece.
// La mitad que todo el mundo ve: una operación que va muy bien puede ganar
// 2, 3 o 5 veces el riesgo en vez de quedarse en 1. La mitad que casi nadie
// cuenta: muchas operaciones que habrían tocado el objetivo devuelven parte de
// lo ganado antes de salir, y algunas acaban en cero o en pérdida. Además duran
// MÁS, así que pagan más noches de swap. La pregunta medible es si lo primero
// compensa lo segundo.
//
// ─────────────────────────────────────────────────────────────────────────
// LO QUE SE DECIDE AQUÍ, ANTES DE VER UN NÚMERO
// ─────────────────────────────────────────────────────────────────────────

export const FECHA_REDACCION = '2026-12-07'

/**
 * La variante que se JUZGA: el stop sigue al mejor precio a 1 vez el riesgo, y
 * empieza a moverse desde el primer día. Con la vara neutra el stop inicial
 * está a 1,5 ATR, así que esto es un stop móvil a 1,5 ATR del máximo — de los
 * más usados.
 */
export const DISTANCIA_JUZGADA = 1
export const ACTIVAR_JUZGADO = 0

/**
 * Las vecinas, que se miden como información Y entran en un criterio (la
 * mejora tiene que aparecer en la mayoría): un solo ajuste ganador entre varios
 * perdedores es curva ajustada, no hallazgo.
 */
export const VARIANTES = Object.freeze([
  Object.freeze({ nombre: 'a 1,5 riesgos del mejor precio', distancia: 1.5, activarEn: 0 }),
  Object.freeze({ nombre: 'a 2 riesgos del mejor precio', distancia: 2, activarEn: 0 }),
  Object.freeze({ nombre: 'a 1 riesgo, solo tras ir +1 a favor', distancia: 1, activarEn: 1 }),
])

// EL PRIOR, escrito antes y EN CONTRA:
//
//   1. Un stop móvil premia las tendencias largas. Las señales de esta app
//      persiguen la tendencia y aun así pierden; si las tendencias que encuentra
//      no siguen, dejar correr las ganadoras no tiene nada que dejar correr.
//   2. El breakeven, su pariente más cercano, suspendió.
//   3. Alarga las operaciones, y en Swing el swap ya se come la mitad de la
//      única ventaja medida (la reversión).
//
// Lo más probable es que NO pase.

// ─────────────────────────────────────────────────────────────────────────
// LOS CRITERIOS. Todos obligatorios.
// ─────────────────────────────────────────────────────────────────────────

/** La mejora mínima por unidad de riesgo (el mismo umbral que el breakeven). */
export const MEJORA_MINIMA = 0.02

/** De las vecinas, cuántas tienen que mejorar también. */
export const VECINAS_QUE_DEBEN_MEJORAR = 2

/** El swap con el que tiene que seguir mejorando. */
export const SWAP_DE_CONTROL = 0.5

/** Ningún par puede aportar más de esta fracción de la mejora. */
export const CONCENTRACION_MAXIMA = 0.4

/**
 * `r` = { base, candidata, vecinas, concentracion } donde cada grupo es
 *   { ops, porRiesgo, porRiesgo1aMitad, porRiesgo2aMitad, porRiesgoConSwap }.
 *
 * ⚠️ SE NIEGA A DAR VEREDICTO si falta un número, en vez de tratarlo como cero.
 */
export function juzgar(r) {
  const fallos = []
  const num = (x) => (typeof x === 'number' && Number.isFinite(x) ? x : null)
  const b = r?.base
  const c = r?.candidata
  if (num(b?.porRiesgo) === null || num(c?.porRiesgo) === null) {
    return { pasa: false, fallos: ['falta el resultado de la base o de la candidata'] }
  }

  // 1. Mejora por encima del umbral.
  const mejora = c.porRiesgo - b.porRiesgo
  if (mejora < MEJORA_MINIMA - 1e-9) fallos.push(`la mejora es ${mejora.toFixed(3)} y hace falta ${MEJORA_MINIMA}`)

  // 2. En las DOS mitades.
  const [c1, c2, b1, b2] = [c.porRiesgo1aMitad, c.porRiesgo2aMitad, b.porRiesgo1aMitad, b.porRiesgo2aMitad].map(num)
  if ([c1, c2, b1, b2].includes(null)) fallos.push('faltan las mitades')
  else if (!(c1 > b1 && c2 > b2)) {
    fallos.push(`no mejora en las dos mitades (1ª ${c1.toFixed(3)} vs ${b1.toFixed(3)} · 2ª ${c2.toFixed(3)} vs ${b2.toFixed(3)})`)
  }

  // 3. Las MISMAS operaciones: el stop móvil no filtra señales.
  if (num(c.ops) !== num(b.ops)) fallos.push(`opera ${c.ops} donde la base opera ${b.ops}: no son las mismas`)

  // 4. La mayoría de las vecinas mejora también.
  const vecinas = Array.isArray(r.vecinas) ? r.vecinas : []
  const mejoran = vecinas.filter((v) => (num(v.porRiesgo) ?? -Infinity) - b.porRiesgo >= MEJORA_MINIMA - 1e-9).length
  if (mejoran < VECINAS_QUE_DEBEN_MEJORAR) {
    fallos.push(`solo ${mejoran} de ${vecinas.length} vecinas mejoran, y hacen falta ${VECINAS_QUE_DEBEN_MEJORAR}`)
  }

  // 5. Sigue mejorando pagando swap. ⚠️ El stop móvil ALARGA las operaciones,
  //    así que aquí el swap juega EN CONTRA, al revés que con el breakeven.
  const cs = num(c.porRiesgoConSwap)
  const bs = num(b.porRiesgoConSwap)
  if (cs === null || bs === null) fallos.push('falta el barrido de swap')
  else if (cs - bs < MEJORA_MINIMA - 1e-9) fallos.push(`pagando ${SWAP_DE_CONTROL} de swap la mejora baja a ${(cs - bs).toFixed(3)}`)

  // 6. No la aporta un solo par.
  const conc = num(r.concentracion)
  if (conc === null) fallos.push('no se pudo medir la concentración por par')
  else if (conc > CONCENTRACION_MAXIMA) {
    fallos.push(`un solo par aporta el ${(conc * 100).toFixed(0)} % de la mejora (máximo ${CONCENTRACION_MAXIMA * 100} %)`)
  }

  return { pasa: fallos.length === 0, fallos, mejora }
}

// ─────────────────────────────────────────────────────────────────────────
// ⚠️ LO QUE NO AUTORIZA NINGÚN RESULTADO
// ─────────────────────────────────────────────────────────────────────────
export const QUE_HACER = {
  pasa:
    'NO se enciende nada. Mejorar a la app NO es ganar: si la app pierde 0,04 y ' +
    'esto la deja en −0,01, sigue perdiendo. Pasar el listón lo convierte en ' +
    'candidato a enseñarse en el Analizador y el curso como forma de gestionar ' +
    'la operación, y a medirse hacia adelante. La decisión es de Néstor.',
  noPasa:
    'Se queda fuera y no se vuelve a medir sobre este periodo: barrer distancias ' +
    'sobre estos mismos días devuelve el mismo número por construcción.',
  siempre:
    'Nada de esto cambia una sola señal de la app. Swing sigue en −0,03/−0,04 ' +
    'por unidad de riesgo.',
}

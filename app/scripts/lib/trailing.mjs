// ¿SIRVE UN STOP MÓVIL («TRAILING STOP»)? — la simulación, pura y sin red.
//
// El listón está en `preregistro-trailing.mjs`, escrito antes que esto.
//
// ─────────────────────────────────────────────────────────────────────────
// QUÉ ES
// ─────────────────────────────────────────────────────────────────────────
// La operación entra igual que siempre, con su Stop-loss. Pero NO tiene
// objetivo fijo: cada vez que el precio marca un máximo nuevo a favor, el stop
// sube detrás de él a una distancia fija. La operación se cierra cuando el
// precio vuelve atrás y toca ese stop. Así una operación que va bien puede
// ganar más de 1 vez el riesgo; a cambio, muchas que habrían tocado el objetivo
// devuelven parte de lo ganado antes de salir.
//
// La distancia va en veces el riesgo inicial: con 1, el stop va siempre a 1
// riesgo por detrás del mejor precio alcanzado.
//
// ─────────────────────────────────────────────────────────────────────────
// POR QUÉ NO SE REUSA `resolver` + `medir`
// ─────────────────────────────────────────────────────────────────────────
// Igual que con el breakeven: la línea de comparación (objetivo fijo 1:1) tiene
// que salir de ESTE MISMO código con el stop móvil apagado. Si saliera de otra
// implementación, cualquier diferencia entre las dos se leería como «el stop
// móvil mejora».
//
// ─────────────────────────────────────────────────────────────────────────
// ⚠️⚠️ LA REGLA DEL ORDEN DENTRO DE UNA VELA
// ─────────────────────────────────────────────────────────────────────────
// Una vela diaria guarda máximo, mínimo y cierre, pero NO el orden. Se elige el
// PEOR CASO para quien opera, como en todo el banco de pruebas:
//
//   · dentro de una vela se mira PRIMERO si toca el stop que había al empezar;
//   · el stop solo se mueve al TERMINAR la vela, con el máximo de esa vela, y
//     cuenta desde la SIGUIENTE.
//
// O sea que si una vela sube mucho y se derrumba dentro del mismo día, el stop
// móvil NO aprovecha esa subida. Con datos de minuto saldría algo mejor.
//
// ⚠️ Y UNA LIMITACIÓN QUE VA A FAVOR, dicha para que no se olvide: la salida se
// cuenta EXACTAMENTE en el precio del stop. Si el precio abre por debajo (un
// hueco, sobre todo el lunes), en una cuenta real se saldría peor. No hay
// apertura en estas velas, así que no se puede descontar. El hueco de fin de
// semana es pequeño en los pares de la app, pero existe.

import { costeEnPips, SPREAD_PIPS } from './costes.mjs'
import { nochesEntre } from './rejilla-diaria.mjs'

const num = (x) => typeof x === 'number' && Number.isFinite(x)

/**
 * Resuelve UNA señal, con stop móvil o con objetivo fijo.
 *
 * @param distancia  veces el riesgo a la que el stop sigue al mejor precio.
 *                   `null` = SIN stop móvil: objetivo fijo `s.tp`, que es la
 *                   línea de comparación.
 * @param activarEn  el stop solo empieza a moverse cuando el precio ya fue
 *                   `activarEn` veces el riesgo a favor (0 = desde el primer día).
 * @returns { r, velaFinal } con `r` en veces el riesgo SIN costes, o `null` si
 *          no se puede juzgar (par desconocido, fuera de la serie, sigue viva).
 *          ⚠️ `null` es «no se sabe», nunca 0.
 */
export function resolverConTrailing(s, data, { distancia = null, activarEn = 0, porNombre = null } = {}) {
  const mapa = porNombre ?? new Map((data.pares ?? []).map((p) => [p.name, p]))
  const par = mapa.get(s.par)
  if (!par || !Array.isArray(par.highs) || !Array.isArray(par.lows)) return null
  const i0 = data.fechas.indexOf(s.cierre)
  if (i0 === -1) return null

  const compra = s.lado === 'COMPRA'
  const entrada = s.precio
  const riesgo = Math.abs(entrada - s.sl)
  if (!(riesgo > 0)) return null
  const conMovil = num(distancia) && distancia > 0

  let stop = s.sl
  let mejor = entrada

  for (let i = i0 + 1; i < data.fechas.length; i++) {
    const alto = par.highs[i]
    const bajo = par.lows[i]
    if (!num(alto) || !num(bajo)) return null

    // 1. El stop que había al empezar la vela, PRIMERO (peor caso).
    const tocaStop = compra ? bajo <= stop : alto >= stop
    if (tocaStop) {
      const r = ((compra ? stop - entrada : entrada - stop) / riesgo)
      return { r, velaFinal: data.fechas[i], indiceFinal: i }
    }

    if (!conMovil) {
      // La línea de comparación: objetivo fijo, igual que el resolver.
      const tocaObjetivo = compra ? alto >= s.tp : bajo <= s.tp
      if (tocaObjetivo) return { r: s.pipBeneficio / s.pipRiesgo, velaFinal: data.fechas[i], indiceFinal: i }
      continue
    }

    // 2. Al terminar la vela, el stop sigue al mejor precio (y solo hacia
    //    adelante: un stop móvil NUNCA retrocede).
    mejor = compra ? Math.max(mejor, alto) : Math.min(mejor, bajo)
    const avance = (compra ? mejor - entrada : entrada - mejor) / riesgo
    if (avance >= activarEn) {
      const nuevo = compra ? mejor - distancia * riesgo : mejor + distancia * riesgo
      stop = compra ? Math.max(stop, nuevo) : Math.min(stop, nuevo)
    }
  }
  return null // sigue viva
}

/**
 * Mide un conjunto de señales con (o sin) stop móvil.
 *
 * Devuelve el resultado, el acierto (operaciones que salieron en positivo
 * DESPUÉS de costes), las noches medias y el aporte de cada par — que es lo que
 * piden los criterios del listón. `soloClaves` limita la medición a las
 * operaciones que TODOS los métodos saben juzgar (ver `clavesComunes` en
 * `breakeven.mjs`, la misma idea por el mismo motivo: un stop móvil cierra
 * operaciones en fechas distintas y deja otras vivas al final de la serie).
 */
export function medirConTrailing(
  senales,
  data,
  { distancia = null, activarEn = 0, swapPipsNoche = 0, tablaSpread = SPREAD_PIPS, soloClaves = null } = {}
) {
  let sumaR = 0
  let ops = 0
  let positivas = 0
  let noches = 0
  let mayor = -Infinity
  const porPar = new Map()
  const clavesJuzgadas = new Set()
  let sinJuzgar = 0
  const porNombre = new Map((data.pares ?? []).map((p) => [p.name, p]))

  for (const s of senales) {
    const clave = `${s.id}@${s.vistoEl}`
    if (soloClaves && !soloClaves.has(clave)) continue
    const r = resolverConTrailing(s, data, { distancia, activarEn, porNombre })
    if (!r) {
      sinJuzgar++
      continue
    }
    clavesJuzgadas.add(clave)
    const n = nochesEntre(s.cierre, r.velaFinal) ?? 0
    const coste = costeEnPips(s.par, n, swapPipsNoche, tablaSpread) / s.pipRiesgo
    const rr = r.r - coste
    sumaR += rr
    ops++
    noches += n
    if (rr > 0) positivas++
    if (r.r > mayor) mayor = r.r
    porPar.set(s.par, (porPar.get(s.par) ?? 0) + rr)
  }

  return {
    ops,
    sinJuzgar,
    porRiesgo: ops ? sumaR / ops : null,
    neto: sumaR,
    acierto: ops ? positivas / ops : null,
    nochesMedias: ops ? noches / ops : null,
    mayorR: ops ? mayor : null,
    porPar,
    clavesJuzgadas,
  }
}

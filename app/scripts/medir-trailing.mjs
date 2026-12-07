// ¿SIRVE UN STOP MÓVIL («TRAILING STOP»)?
//
//     Actions → «¿Sirve un stop móvil?» → Run workflow
//
// ⚠️ ESTO NO TOCA NI UNA LÍNEA DE `src/`. Es una medición. El listón está en
// `lib/preregistro-trailing.mjs`, escrito ANTES de la primera corrida, y el
// veredicto lo CALCULA `juzgar()`.
//
// ⚠️ GASTA 14 CRÉDITOS de Twelve Data (las velas de los 14 pares).
//
// Se mide sobre las MISMAS señales de la app, con la vara NEUTRA (stop y
// objetivo a 1,5 ATR), y lo único que cambia entre filas es por dónde sale la
// operación. La geometría real de la app va como comprobación, igual que en el
// breakeven: allí el COT salió positivo con la real y negativo con la neutra.

import { leerLlave, obtenerVelas } from './lib/velas.mjs'
import { computarBarrido, UMBRAL_FUERZA } from '../src/lib/marketCalc.js'
import { generarSenales } from './lib/backtest-nucleo.mjs'
import { actual, simetrica } from './lib/geometrias.mjs'
import { medirConTrailing } from './lib/trailing.mjs'
import { clavesComunes, concentracionDeLaMejora } from './lib/breakeven.mjs'
import {
  ACTIVAR_JUZGADO,
  CONCENTRACION_MAXIMA,
  DISTANCIA_JUZGADA,
  FECHA_REDACCION,
  MEJORA_MINIMA,
  QUE_HACER,
  SWAP_DE_CONTROL,
  VARIANTES,
  VECINAS_QUE_DEBEN_MEJORAR,
  juzgar,
} from './lib/preregistro-trailing.mjs'

const CALENTAMIENTO = 80
// ⚠️ Importado, no escrito: lo vigila `prueba-umbral.mjs`.
const THR = UMBRAL_FUERZA
const TOP_N = 5
const VELAS = Number(process.env.VELAS || 1500)

console.log('\n╔════════════════════════════════════════════════════════════════════╗')
console.log('║  ¿SIRVE UN STOP MÓVIL (TRAILING STOP)?                             ║')
console.log('╚════════════════════════════════════════════════════════════════════╝')
console.log(`\nListón escrito el ${FECHA_REDACCION}, antes de esta corrida.`)
console.log(`Se juzga: stop a ${DISTANCIA_JUZGADA} riesgo del mejor precio, desde el primer día.`)
console.log('El veredicto lo calcula `juzgar()`, no lo argumenta nadie.\n')

const { fechas, rates, rangosPar, saneados = [] } = await obtenerVelas(leerLlave(), { velas: VELAS })
const completo = computarBarrido(fechas, rates, rangosPar)
console.log(`Días de mercado: ${fechas.length} · de ${fechas[0]} a ${fechas.at(-1)}`)
// La primera corrida (2026-12-07) salió con tres variantes positivas por UNA
// vela rota de NZD/USD. Desde entonces los extremos imposibles se corrigen al
// bajar los precios, y aquí se dice cuántos: un número que dependa de eso no
// puede leerse sin saberlo.
console.log(`Extremos imposibles corregidos al bajar los precios: ${saneados.length}` +
  (saneados.length ? ` (${saneados.map((a) => `${a.par} ${a.fecha}`).join(' · ')})` : ''))
const CORTE = fechas[Math.floor((CALENTAMIENTO + fechas.length) / 2)]
console.log(`Corte de las dos mitades: ${CORTE}\n`)

const senalesDe = (geometria) =>
  generarSenales(fechas, rates, rangosPar, { calentamiento: CALENTAMIENTO, thr: THR, topN: TOP_N, geometria })

// Una fila = un modo de salir, con sus mitades y su swap, sobre `comunes`.
function fila(senales, modo, comunes) {
  const op = { ...modo, soloClaves: comunes }
  const todo = medirConTrailing(senales, completo, op)
  const m1 = medirConTrailing(senales.filter((s) => s.cierre < CORTE), completo, op)
  const m2 = medirConTrailing(senales.filter((s) => s.cierre >= CORTE), completo, op)
  const sw = medirConTrailing(senales, completo, { ...op, swapPipsNoche: SWAP_DE_CONTROL })
  return {
    ops: todo.ops,
    acierto: todo.acierto,
    porRiesgo: todo.porRiesgo,
    porRiesgo1aMitad: m1.porRiesgo,
    porRiesgo2aMitad: m2.porRiesgo,
    porRiesgoConSwap: sw.porRiesgo,
    nochesMedias: todo.nochesMedias,
    mayorR: todo.mayorR,
    _medida: todo,
  }
}

const pct = (x) => (x == null ? '  n/d' : `${(100 * x).toFixed(0)} %`)
const n3 = (x) => (x == null ? '   n/d' : (x >= 0 ? '+' : '') + x.toFixed(3))

function tabla(nombre, geometria) {
  const senales = senalesDe(geometria)
  const modos = [
    ['OBJETIVO FIJO (la base)', { distancia: null }],
    [`MÓVIL a ${DISTANCIA_JUZGADA} riesgo ← JUZGADA`, { distancia: DISTANCIA_JUZGADA, activarEn: ACTIVAR_JUZGADO }],
    ...VARIANTES.map((v) => [`móvil ${v.nombre}`, { distancia: v.distancia, activarEn: v.activarEn }]),
  ]
  // ⚠️ Primero, qué operaciones saben juzgar TODOS los modos: un stop móvil
  // deja vivas al final de la serie operaciones que con objetivo fijo ya se
  // cerraron (y al revés). Sin esto las filas compararían montones distintos.
  const comunes = clavesComunes(modos.map(([, m]) => medirConTrailing(senales, completo, m)))

  console.log('─'.repeat(104))
  console.log(nombre)
  console.log('─'.repeat(104))
  console.log(`  (se mide sobre las ${comunes.size} operaciones que todos los modos saben juzgar)`)
  console.log('  modo                                      ops  en +   por 1R   1ª mit   2ª mit  con swap  noches  mayor R')
  const filas = modos.map(([etq, m]) => {
    const f = fila(senales, m, comunes)
    console.log(
      `  ${etq.padEnd(40)}${String(f.ops).padStart(5)} ${pct(f.acierto).padStart(5)}  ${n3(f.porRiesgo)}  ` +
        `${n3(f.porRiesgo1aMitad)}  ${n3(f.porRiesgo2aMitad)}   ${n3(f.porRiesgoConSwap)}  ` +
        `${f.nochesMedias == null ? '  n/d' : f.nochesMedias.toFixed(1).padStart(5)}   ${f.mayorR == null ? 'n/d' : f.mayorR.toFixed(1)}`
    )
    return f
  })
  console.log('')
  const [base, candidata, ...vecinas] = filas
  return { base, candidata, vecinas, concentracion: concentracionDeLaMejora(candidata._medida, base._medida) }
}

const neutra = tabla('CON LA VARA NEUTRA 1:1 — ESTA ES LA QUE DECIDE', simetrica)
const real = tabla('Con la geometría REAL de la app (comprobación, NO decide)', actual)

console.log('═'.repeat(104))
console.log('EL VEREDICTO, CALCULADO')
console.log('═'.repeat(104))
console.log(
  `\nCriterios: mejora ≥ ${MEJORA_MINIMA} · en las DOS mitades · mismas operaciones · ` +
    `≥ ${VECINAS_QUE_DEBEN_MEJORAR} de ${VARIANTES.length} vecinas mejoran ·\n` +
    `           sigue mejorando pagando ${SWAP_DE_CONTROL} de swap · ningún par aporta más del ${CONCENTRACION_MAXIMA * 100} %\n`
)
const v = juzgar(neutra)
console.log(`  base (objetivo fijo) ... ${n3(neutra.base.porRiesgo)}`)
console.log(`  stop móvil ............. ${n3(neutra.candidata.porRiesgo)}`)
console.log(`  mejora ................. ${v.mejora == null ? 'n/d' : n3(v.mejora)}   (hace falta +${MEJORA_MINIMA})`)
console.log(`  concentración .......... ${neutra.concentracion == null ? 'n/d (no hay mejora que repartir)' : pct(neutra.concentracion)}`)
console.log('')
if (v.pasa) {
  console.log('✅ PASA EL LISTÓN.')
} else {
  console.log('❌ NO PASA EL LISTÓN. Motivos:')
  for (const f of v.fallos) console.log(`   · ${f}`)
  console.log('\n⚠️ Y la respuesta NO es aflojar un criterio: para este momento se escribió antes.')
}
const vReal = juzgar(real)
console.log(
  `\nCon la geometría real de la app sería: ${vReal.pasa ? 'PASA' : 'no pasa'}. ` +
    `${vReal.pasa !== v.pasa ? '⚠️ NO COINCIDE con la vara neutra, y manda la neutra.' : 'Coincide.'}\n`
)
for (const linea of [v.pasa ? QUE_HACER.pasa : QUE_HACER.noPasa, QUE_HACER.siempre]) {
  for (const trozo of linea.match(/.{1,70}(\s|$)/g) || []) console.log(`   ${trozo.trim()}`)
  console.log('')
}

// ¿DE DÓNDE PARTEN LOS «NIVELES RAZONABLES»? Mismas entradas que la app, con
// el R/B acotado entre 1:1 y 1:3, sobre ~5 años de velas diarias reales.
//
// ⚠️ NO decide nada: el veredicto de esta regla sale del registro hacia
// adelante (`preregistro-niveles-razonables.mjs`). Esto solo dice de dónde
// parte, y si proteger cuesta dinero o no.
//
// Mismas señales en las tres filas (mismos pares, mismo lado, mismo día); lo
// ÚNICO que cambia es dónde van el stop y el objetivo.
//
// Corre en Actions (api.twelvedata.com está bloqueado en las sesiones). 14
// créditos. Solo lectura: no escribe nada en ninguna parte.

import { leerLlave, obtenerVelas } from './lib/velas.mjs'
import { computarBarrido, UMBRAL_FUERZA } from '../src/lib/marketCalc.js'
import { generarSenales, medir } from './lib/backtest-nucleo.mjs'
import { actual, simetrica, razonable } from './lib/geometrias.mjs'
import { resolver } from './lib/resolver.mjs'
import {
  FECHA_DEL_LISTON,
  FUENTE_DEL_VEREDICTO,
  MIN_SENALES_MES,
  QUE_HACER,
  RB_RANGO,
  SWAP_EXIGIDO,
  juzgar,
} from './lib/preregistro-niveles-razonables.mjs'

const CALENTAMIENTO = 80
const THR = UMBRAL_FUERZA
const TOP_N = 3
const VELAS = Number(process.env.VELAS || 1500)

console.log('\n╔════════════════════════════════════════════════════════════════════╗')
console.log('║  ¿DE DÓNDE PARTEN LOS «NIVELES RAZONABLES»? (R/B entre 1:1 y 1:3)  ║')
console.log('╚════════════════════════════════════════════════════════════════════╝')
console.log(`\nListón escrito el ${FECHA_DEL_LISTON}, antes de esta corrida.`)
console.log(`El veredicto sale del ${FUENTE_DEL_VEREDICTO}. Esto es solo el punto de partida.\n`)

const { fechas, rates, rangosPar, saneados = [] } = await obtenerVelas(leerLlave(), { velas: VELAS })
const completo = computarBarrido(fechas, rates, rangosPar)
console.log(`Días de mercado: ${fechas.length} · de ${fechas[0]} a ${fechas.at(-1)}`)
console.log(`Extremos imposibles corregidos al bajar los precios: ${saneados.length}`)
const CORTE = fechas[Math.floor((CALENTAMIENTO + fechas.length) / 2)]
console.log(`Corte de las dos mitades: ${CORTE}`)
const meses =
  (Date.parse(fechas.at(-1)) - Date.parse(fechas[CALENTAMIENTO])) / (1000 * 60 * 60 * 24 * 30.44)
console.log(`Meses medidos (de calendario): ${meses.toFixed(1)}\n`)

function correr(geometria) {
  const senales = generarSenales(fechas, rates, rangosPar, { calentamiento: CALENTAMIENTO, thr: THR, topN: TOP_N, geometria })
  const { resultados } = resolver(senales, completo)
  return { senales, porClave: new Map(resultados.map((r) => [r.clave, r])) }
}

const conCostes = { conSpread: true }
const n3 = (x) => (x == null ? '   n/d' : (x >= 0 ? '+' : '') + x.toFixed(3))
const pc = (x) => (x == null ? '  n/d' : `${x.toFixed(0)} %`)

// Reparto de cada operación por par, para el criterio de concentración.
function maxPorPar(senales, porClave) {
  const porPar = new Map()
  for (const s of senales) {
    const m = medir([s], porClave, conCostes)
    if (!m.total || m.porRiesgo == null) continue
    porPar.set(s.par, (porPar.get(s.par) ?? 0) + m.porRiesgo)
  }
  const total = [...porPar.values()].reduce((a, b) => a + b, 0)
  if (!(total > 0)) return null
  return Math.max(...[...porPar.values()].map((v) => v / total))
}

function fila(nombre, { senales, porClave }) {
  const todo = medir(senales, porClave, conCostes)
  const sin = medir(senales, porClave)
  const m1 = medir(senales.filter((s) => s.cierre < CORTE), porClave, conCostes)
  const m2 = medir(senales.filter((s) => s.cierre >= CORTE), porClave, conCostes)
  const sw = medir(senales, porClave, { conSpread: true, swapPipsNoche: SWAP_EXIGIDO })
  const rrs = senales.map((s) => s.rr).filter(Number.isFinite)
  const bajo1 = rrs.filter((x) => x < 1 - 1e-9).length
  console.log(
    `  ${nombre.padEnd(34)}${String(todo.total).padStart(6)} ${pc(todo.acierto).padStart(6)} ${pc(todo.equilibrio).padStart(7)}` +
      `  ${n3(sin.porRiesgo)}  ${n3(todo.porRiesgo)}  ${n3(m1.porRiesgo)}  ${n3(m2.porRiesgo)}  ${n3(sw.porRiesgo)}` +
      `  ${String(bajo1).padStart(5)} de ${rrs.length}`
  )
  return {
    ops: todo.total,
    porRiesgo: todo.porRiesgo,
    primeraMitad: m1.porRiesgo,
    segundaMitad: m2.porRiesgo,
    conSwap: sw.porRiesgo,
    senalesMes: todo.total / meses,
    maxPorPar: maxPorPar(senales, porClave),
    rbMin: rrs.length ? Math.min(...rrs) : null,
    rbMax: rrs.length ? Math.max(...rrs) : null,
    rrs,
  }
}

console.log('  geometría                            ops acierto  hace    sin       con      1ª mit   2ª mit   +swap   R/B por')
console.log('                                                    falta  costes   costes                       0,5    debajo de 1:1')
console.log('  ' + '─'.repeat(122))
const app = fila('A. La de la app (hoy)', correr(actual))
const raz = fila('R. Niveles razonables ← la nueva', correr(razonable))
fila('N. Vara neutra 1:1 (referencia)', correr(simetrica))
console.log('  ' + '─'.repeat(122))

// Cómo se reparte el R/B de la nueva: cuántas en 1:1, en medio y en 1:3.
const r = raz.rrs
const exacto = (x, v) => Math.abs(x - v) < 1e-6
const en1 = r.filter((x) => exacto(x, RB_RANGO[0])).length
const en3 = r.filter((x) => exacto(x, RB_RANGO[1])).length
console.log(`\nReparto del R/B de la nueva (${r.length} señales):`)
console.log(`  · justo 1:1 (nivel cerca o sin nivel por delante): ${en1}`)
console.log(`  · entre 1:1 y 1:3 (el objetivo es el nivel de verdad): ${r.length - en1 - en3}`)
console.log(`  · justo 1:3 (nivel más lejos, se acerca a 1:3): ${en3}`)
console.log(`  · fuera de 1:1-1:3: ${r.filter((x) => x < RB_RANGO[0] - 1e-9 || x > RB_RANGO[1] + 1e-9).length}  ← tiene que ser 0`)
console.log(`\nSeñales al mes: la de la app ${app.senalesMes.toFixed(1)} · la nueva ${raz.senalesMes.toFixed(1)} (el listón pide ≥ ${MIN_SENALES_MES})`)

console.log('\n' + '═'.repeat(80))
console.log('LO QUE DIRÍA EL LISTÓN SOBRE ESTE HISTÓRICO — SOLO REFERENCIA, NO DECIDE')
console.log('═'.repeat(80))
const v = juzgar({ ...raz, appPorRiesgo: app.porRiesgo, ops: raz.ops })
if (!v.sePudoMedir) console.log(`  No se pudo juzgar: faltan ${v.faltan.join(', ')}`)
for (const c of v.criterios) console.log(`  ${c.pasa ? '✅' : '❌'} ${c.nombre} — ${c.dice}`)
console.log(`\n  (El criterio de las 150 operaciones se cumple aquí por ser 5 años; en la`)
console.log(`   realidad cuenta desde cero. ${FUENTE_DEL_VEREDICTO.toUpperCase()} es lo que decide.)`)
console.log('')
for (const linea of [QUE_HACER.siempre]) {
  for (const trozo of linea.match(/.{1,70}(\s|$)/g) || []) console.log(`  ${trozo.trim()}`)
}
console.log('')

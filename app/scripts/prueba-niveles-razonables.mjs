// Comprobaciones de los «niveles razonables» (2026-12-07), sin internet.
//
// Lo que vigila, y por qué:
//   1. que el R/B salga SIEMPRE entre 1:1 y 1:3 — es la promesa entera de la
//      regla; si se rompe, el experimento mide otra cosa con el mismo nombre;
//   2. que el banco de pruebas y la app usen la MISMA cuenta;
//   3. que el experimento lleve las MISMAS entradas que la app (habla igual);
//   4. que el listón se niegue a juzgar con datos que faltan.

import {
  derivarVista,
  nivelesRazonablesDe,
  RB_MAX_RAZONABLE,
  RB_MIN_RAZONABLE,
  RIESGO_ATR_RAZONABLE,
} from '../src/lib/marketCalc.js'
import { razonable } from './lib/geometrias.mjs'
import { juzgar, MIN_OPS, RB_RANGO } from './lib/preregistro-niveles-razonables.mjs'
import { readFileSync } from 'node:fs'

let bien = 0
let mal = 0
const ok = (cond, txt) => {
  if (cond) {
    bien++
    console.log('  ✓ ' + txt)
  } else {
    mal++
    console.log('  ✗ ' + txt)
  }
}
const casi = (a, b) => Math.abs(a - b) < 1e-9
const rbDe = ({ sl, tp }, precio) => Math.abs(tp - precio) / Math.abs(precio - sl)

console.log('\n1. El Stop-loss va a 1,5 ATR')
{
  const n = nivelesRazonablesDe({ precio: 1.2, atr: 0.01, hi20: 1.23, lo20: 1.17 }, true)
  ok(casi(1.2 - n.sl, RIESGO_ATR_RAZONABLE * 0.01), 'compra: stop 1,5 ATR por debajo')
  const v = nivelesRazonablesDe({ precio: 1.2, atr: 0.01, hi20: 1.23, lo20: 1.17 }, false)
  ok(casi(v.sl - 1.2, RIESGO_ATR_RAZONABLE * 0.01), 'venta: stop 1,5 ATR por encima')
}

console.log('\n2. El objetivo es el nivel más cercano, si cae entre 1:1 y 1:3')
{
  // riesgo 0,015. hi10 a 0,03 (2×) y hi20 a 0,05 (3,3×): manda el más cercano.
  const n = nivelesRazonablesDe({ precio: 1.2, atr: 0.01, hi10: 1.23, hi20: 1.25 }, true)
  ok(casi(n.tp, 1.23), 'compra: el objetivo es el extremo de 10 días (el más cercano)')
  ok(casi(rbDe(n, 1.2), 2), '…y el R/B sale 1:2')
  // Nivel a 0,005 (0,33×): demasiado cerca → 1:1.
  const cerca = nivelesRazonablesDe({ precio: 1.2, atr: 0.01, hi10: 1.205, hi20: 1.205 }, true)
  ok(casi(rbDe(cerca, 1.2), RB_MIN_RAZONABLE), 'un nivel más cerca que el riesgo se lleva a 1:1')
  // Nivel a 0,1 (6,7×): demasiado lejos → 1:3.
  const lejos = nivelesRazonablesDe({ precio: 1.2, atr: 0.01, hi10: 1.3, hi20: 1.3 }, true)
  ok(casi(rbDe(lejos, 1.2), RB_MAX_RAZONABLE), 'un nivel más lejos que 3 riesgos se lleva a 1:3')
  // El precio en su máximo: no hay nada por delante → 1:1, NUNCA 1:3.
  const enMax = nivelesRazonablesDe({ precio: 1.2, atr: 0.01, hi10: 1.2, hi20: 1.19 }, true)
  ok(casi(rbDe(enMax, 1.2), 1), 'sin nivel por delante sale 1:1 (sin estructura no se apunta lejos)')
  // Venta: el nivel de abajo.
  const v = nivelesRazonablesDe({ precio: 1.2, atr: 0.01, lo10: 1.17, lo20: 1.15 }, false)
  ok(casi(v.tp, 1.17), 'venta: el objetivo es el mínimo de 10 días (el más cercano)')
}

console.log('\n3. El R/B NUNCA sale de 1:1 a 1:3, en miles de casos al azar')
{
  let fuera = 0
  let semilla = 7
  const azar = () => ((semilla = (semilla * 16807) % 2147483647) / 2147483647)
  for (let i = 0; i < 5000; i++) {
    const precio = 0.5 + azar() * 150
    const atr = precio * (0.001 + azar() * 0.02)
    const d = () => (azar() - 0.5) * 10 * atr
    const compra = azar() < 0.5
    const n = nivelesRazonablesDe({ precio, atr, hi10: precio + d(), lo10: precio + d(), hi20: precio + d(), lo20: precio + d() }, compra)
    const rb = rbDe(n, precio)
    if (!(rb >= RB_RANGO[0] - 1e-9 && rb <= RB_RANGO[1] + 1e-9)) fuera++
    if (compra ? !(n.sl < precio && n.tp > precio) : !(n.sl > precio && n.tp < precio)) fuera++
  }
  ok(fuera === 0, `5.000 casos: ninguno fuera de 1:1-1:3 ni con el stop del lado equivocado (fuera: ${fuera})`)
}

console.log('\n4. Espejo: con estructura simétrica, comprar y vender dan lo mismo')
{
  const c = { precio: 1.2, atr: 0.01, hi10: 1.225, lo10: 1.175, hi20: 1.24, lo20: 1.16 }
  ok(casi(rbDe(nivelesRazonablesDe(c, true), 1.2), rbDe(nivelesRazonablesDe(c, false), 1.2)), 'mismo R/B comprando que vendiendo')
}

console.log('\n5. Sin ATR no se inventa nada')
{
  ok(nivelesRazonablesDe({ precio: 1.2, atr: 0 }, true) === null, 'ATR 0 → null')
  ok(nivelesRazonablesDe({ precio: 1.2, atr: NaN }, true) === null, 'ATR roto → null')
  ok(nivelesRazonablesDe({ precio: undefined, atr: 0.01 }, true) === null, 'sin precio → null')
}

console.log('\n6. El banco usa la MISMA cuenta que la app')
{
  const crudo = { precio: 1.2, atrAbs: 0.01, hi10: 1.23, lo10: 1.18, res: 1.25, sup: 1.16 }
  const a = razonable(crudo, true)
  const b = nivelesRazonablesDe({ precio: 1.2, atr: 0.01, hi10: 1.23, lo10: 1.18, hi20: 1.25, lo20: 1.16 }, true)
  ok(casi(a.sl, b.sl) && casi(a.tp, b.tp), 'geometrias.razonable == nivelesRazonablesDe (res/sup son los extremos de 20 días)')
  const geo = readFileSync(new URL('./lib/geometrias.mjs', import.meta.url), 'utf8')
  ok(/import \{ nivelesRazonablesDe \} from '..\/..\/src\/lib\/marketCalc\.js'/.test(geo), 'geometrias.mjs la IMPORTA, no la copia')
}

console.log('\n7. El experimento lleva las MISMAS entradas que la app, en su propia lista')
{
  // Un barrido inventado mínimo, con la forma que espera derivarVista.
  const par = (name, b, q, dif, c, extra = {}) => ({
    name, b, q, dif, c, dec: 4, rsiV: 55, atrAbs: 0.01, atrPct: 0.8, tend: 'Alcista',
    e20: c - 0.01, e50: c - 0.02, e100: c - 0.03, hi10: c + 0.02, lo10: c - 0.05,
    hi20: c + 0.04, lo20: c - 0.08, compresion: 1,
    serie20: Array.from({ length: 20 }, (_, i) => c - 0.02 + i * 0.001),
    ...extra,
  })
  const venta = (name, b, q, dif, c) =>
    par(name, b, q, dif, c, { e20: c + 0.01, e50: c + 0.02, tend: 'Bajista', rsiV: 45 })
  const data = {
    fecha: '2026-12-07',
    esc: { EUR: 10, USD: 0, GBP: 8, JPY: 2, CHF: 1, CAD: 5, AUD: 4, NZD: 3 },
    pares: [
      par('EUR/USD', 'EUR', 'USD', 3, 1.2),
      par('GBP/JPY', 'GBP', 'JPY', 2.5, 190),
      par('EUR/CHF', 'EUR', 'CHF', 2, 0.93),
      venta('USD/CAD', 'USD', 'CAD', -2.2, 1.38),
      venta('CHF/AUD', 'CHF', 'AUD', -1.8, 1.8),
    ],
  }
  const t = (k) => k
  for (const conVentas of [false, true]) {
    let v
    try {
      v = derivarVista(data, { thr: 0.5, topN: 3, t, incluirVentas: conVentas })
    } catch (e) {
      ok(false, `derivarVista no revienta (${e.message})`)
      continue
    }
    const raz = v.setupsRazonables
    ok(Array.isArray(raz) && raz.length > 0, `${conVentas ? 'con' : 'sin'} ventas: hay señales razonables (${raz?.length})`)
    ok(raz.every((s) => s.tipo === 'razonable'), '…todas con tipo «razonable»')
    ok(!v.setups.some((s) => s.tipo === 'razonable'), '…y NINGUNA dentro de `setups` (no se proponen)')
    const comprasApp = v.setups.filter((s) => s.lado === 'COMPRA').map((s) => s.name).sort().join()
    const comprasRaz = raz.filter((s) => s.lado === 'COMPRA').map((s) => s.name).sort().join()
    ok(comprasApp === comprasRaz, `…las compras son las mismas que las de la app (${comprasRaz})`)
    const ventasRaz = raz.filter((s) => s.lado === 'VENTA').map((s) => s.name).sort().join()
    const ventasApp = [...v.setups, ...(v.setupsPausados ?? [])].filter((s) => s.lado === 'VENTA').map((s) => s.name).sort().join()
    ok(ventasRaz === ventasApp, `…las ventas son las mismas que las de la app o las pausadas (${ventasRaz})`)
    ok(raz.every((s) => s.crudo.rr >= 1 - 1e-9 && s.crudo.rr <= 3 + 1e-9), '…y todas con R/B entre 1:1 y 1:3')
    ok(raz.every((s) => s.rrOk === true && !s.rr.includes('rbBajo')), '…sin el aviso de «R/B bajo» (el 1:1 es deliberado)')
  }
}

console.log('\n8. El listón se niega a juzgar con datos que faltan')
{
  const r = juzgar({ ops: 200 })
  ok(r.veredicto === null && r.sePudoMedir === false && r.faltan.length > 0, 'faltan campos → no hay veredicto (no «no pasa»)')
  const base = {
    ops: MIN_OPS, porRiesgo: 0.05, primeraMitad: 0.04, segundaMitad: 0.06, conSwap: 0.02,
    appPorRiesgo: -0.04, senalesMes: 30, maxPorPar: 0.2, rbMin: 1, rbMax: 3,
  }
  ok(juzgar(base).veredicto === 'pasa', 'un caso que cumple todo pasa')
  ok(juzgar({ ...base, rbMax: 3.2 }).veredicto === 'noPasa', 'una operación fuera de 1:3 lo tumba')
  ok(juzgar({ ...base, senalesMes: 10 }).veredicto === 'noPasa', 'si no habla (menos de 15 al mes) no pasa')
  ok(juzgar({ ...base, ops: MIN_OPS - 1 }).veredicto === 'noPasa', `con menos de ${MIN_OPS} operaciones no pasa`)
  ok(juzgar({ ...base, segundaMitad: -0.01 }).veredicto === 'noPasa', 'perder en una mitad lo tumba')
  const pierde = juzgar({ ...base, porRiesgo: -0.03, maxPorPar: null })
  ok(pierde.sePudoMedir && pierde.veredicto === 'noPasa', 'si el total pierde, se juzga sin el reparto por par y no pasa')
  ok(pierde.criterios.some((c) => /reparto|repartir/.test(c.dice) && !c.pasa), 'y el criterio del reparto dice por qué no aplica')
  const sinReparto = juzgar({ ...base, maxPorPar: null })
  ok(!sinReparto.sePudoMedir && sinReparto.faltan.includes('maxPorPar'), 'si el total gana y falta el reparto, no se juzga (null no es un aprobado)')
}

console.log(`\n${mal ? '✗' : '✓'} ${bien} bien · ${mal} MAL\n`)
process.exit(mal ? 1 : 0)

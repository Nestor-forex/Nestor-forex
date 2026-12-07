// Prueba del MACD y de su listón. Sin internet:
//
//     node scripts/prueba-macd.mjs
//
// Lo que se comprueba son las formas en que esto puede mentir sin fallar:
//   1. una EMA distinta de la de la app (otro MACD con el mismo nombre);
//   2. dar líneas con menos velas de las que hacen falta, o con un dato roto;
//   3. que la candidata y el control dejen de ser el mismo disparo al revés;
//   4. que el listón dé un verde sobre un grupo vacío;
//   5. que el guion mida con otra cosa de la que dice (otros parámetros, otra
//      vara, otros cierres).

import { readFileSync } from 'node:fs'
import { LENTA, RAPIDA, SENAL, emaSerie, macdSerie, ordenPorMACD, reglaMACD } from '../src/lib/macd.js'
import { emaLast } from '../src/lib/marketCalc.js'
import {
  DISPARO_CANDIDATO,
  FECHA_DEL_LISTON,
  LECTURA_CANDIDATA,
  LECTURA_CONTROL,
  MIN_OPS,
  PARAMS_INFORMACION,
  PARAMS_JUZGADOS,
  QUE_HACER,
  juzgar,
} from './lib/preregistro-macd.mjs'

let fallos = 0
const comprobar = (que, bien) => {
  console.log(`${bien ? '  OK  ' : '  MAL '} ${que}`)
  if (!bien) fallos++
}
const cerca = (a, b, tol = 1e-9) => a != null && Math.abs(a - b) <= tol

console.log('\n1. Los parámetros son los estándar, y los juzgados también')
comprobar('12 · 26 · 9', RAPIDA === 12 && LENTA === 26 && SENAL === 9)
comprobar(
  'el listón juzga 12 · 26 · 9 (no uno de los «otros parámetros»)',
  PARAMS_JUZGADOS.rapida === 12 && PARAMS_JUZGADOS.lenta === 26 && PARAMS_JUZGADOS.senal === 9
)
comprobar(
  'los otros parámetros son distintos del juzgado',
  PARAMS_INFORMACION.length >= 2 &&
    PARAMS_INFORMACION.every((p) => p.rapida !== 12 || p.lenta !== 26 || p.senal !== 9)
)

console.log('\n2. La EMA es la MISMA que la de la app')
{
  // Un paseo determinista, sin Math.random.
  const serie = Array.from({ length: 200 }, (_, i) => 1.1 + 0.01 * Math.sin(i / 7) + 0.0003 * i)
  for (const p of [9, 12, 26]) {
    const e = emaSerie(serie, p)
    comprobar(`EMA ${p}: el último valor coincide con emaLast de la app`, cerca(e.at(-1), emaLast(serie, p), 1e-12))
    comprobar(`EMA ${p}: null antes de tener ${p} velas`, e[p - 2] === null && e[p - 1] !== null)
  }
  comprobar('un dato roto → todo null, no una EMA inventada', emaSerie([1, 2, NaN, 4, 5, 6], 3).every((v) => v === null))
}

console.log('\n3. Las líneas, contra una cuenta a mano')
{
  // En una recta que sube de 1 en 1, una EMA de periodo p va (p − 1) / 2 por
  // detrás del precio cuando ya se estabilizó. Así que MACD → (26 − 12) / 2 = 7
  // y la señal (EMA de algo constante) → 7, el histograma → 0.
  const recta = Array.from({ length: 400 }, (_, i) => i)
  const { macd, senal, hist } = macdSerie(recta)
  comprobar('en una recta, MACD → 7', cerca(macd.at(-1), 7, 1e-6))
  comprobar('…la señal → 7', cerca(senal.at(-1), 7, 1e-6))
  comprobar('…y el histograma → 0', cerca(hist.at(-1), 0, 1e-6))
  comprobar('la señal empieza cuando ya hay 9 valores de MACD (vela 25 + 8 = 33)', senal[32] === null && senal[33] !== null)
  comprobar('rápida ≥ lenta → todo null', macdSerie(recta, { rapida: 26, lenta: 12 }).macd.every((v) => v === null))
}

console.log('\n4. El disparo y su control')
{
  // Una onda: sube y baja, así que la MACD cruza su señal una y otra vez.
  // (Una recta NO sirve: ahí el histograma se queda pegado al cero, con ruido
  // de coma flotante de ±1e-16, y no hay un cruce de verdad que encontrar.)
  const cierres = Array.from({ length: 160 }, (_, i) => 100 + 5 * Math.sin(i / 8))
  const { hist } = macdSerie(cierres)
  let dia = -1
  for (let i = 60; i < cierres.length; i++) {
    if (hist[i - 1] !== null && hist[i - 1] <= 0 && hist[i] > 0) {
      dia = i
      break
    }
  }
  comprobar('(el mercado inventado tiene un cruce al alza)', dia > 0)
  const p = (i) => ({ name: 'X/Y', highs: cierres.slice(0, i + 1), atrAbs: 2 })
  const cierresDe = (par) => (Array.isArray(par?.highs) ? cierres.slice(0, par.highs.length) : null)
  const cand = reglaMACD({ cierresDe, disparo: DISPARO_CANDIDATO, lectura: LECTURA_CANDIDATA })
  const ctrl = reglaMACD({ cierresDe, disparo: DISPARO_CANDIDATO, lectura: LECTURA_CONTROL })
  comprobar('el cruce dispara COMPRA ese día', cand(p(dia)) === 'COMPRA')
  comprobar('el día anterior no dispara (es un evento, no un estado)', cand(p(dia - 1)) === null)
  comprobar('el control opera el MISMO disparo al revés', ctrl(p(dia)) === 'VENTA')
  comprobar(
    'la candidata es el cruce con la señal, a favor; el control, al revés',
    DISPARO_CANDIDATO === 'cruceSenal' && LECTURA_CANDIDATA === 'aFavor' && LECTURA_CONTROL === 'contra'
  )
  comprobar(
    '⚠️ la regla solo ve los cierres hasta el día de la señal (no mira el futuro)',
    cand({ ...p(dia - 1) }) === null && cand(p(dia)) === 'COMPRA'
  )
  comprobar('el orden es el histograma en ATR, y no revienta sin datos', ordenPorMACD({ cierresDe })(p(dia)) > 0 && ordenPorMACD({ cierresDe })({}) === 0)
  comprobar('sin velas suficientes no hay señal', cand({ highs: [1, 2, 3] }) === null)
  comprobar('sin `cierresDe` no hay señal (no revienta)', reglaMACD()({ highs: [1, 2] }) === null)
}

console.log('\n5. El listón: escrito antes, y no da verdes sobre grupos vacíos')
{
  comprobar(`fecha del listón ${FECHA_DEL_LISTON}`, FECHA_DEL_LISTON === '2026-12-07')
  const bueno = { ops: 400, por1R: 0.05, mitad1: 0.04, mitad2: 0.06 }
  const base = { candidata: bueno, control: { ops: 400, por1R: -0.05, mitad1: -0.04, mitad2: -0.06 }, candidataSwap: { por1R: 0.02 }, meses: 40, porPar: 0.15 }
  comprobar('un caso que cumple todo PASA', juzgar(base).pasa === true)
  comprobar('sin candidata → no se pudo medir', Boolean(juzgar({ ...base, candidata: null }).noSePudoMedir))
  comprobar(`con menos de ${MIN_OPS} operaciones → no se pudo medir`, Boolean(juzgar({ ...base, candidata: { ...bueno, ops: 50 } }).noSePudoMedir))
  comprobar('muerde: el control sale mejor', juzgar({ ...base, control: { ...base.control, por1R: 0.09 } }).pasa === false)
  comprobar('muerde: pierde una mitad', juzgar({ ...base, candidata: { ...bueno, mitad1: -0.01 } }).pasa === false)
  comprobar('muerde: no aguanta el swap', juzgar({ ...base, candidataSwap: { por1R: -0.01 } }).pasa === false)
  comprobar('lo que pasa si no pasa: no entra en el Analizador', /no entra en el Analizador/i.test(QUE_HACER.noPasa))
  comprobar('el control ganando NO asciende a nadie', /NO lo asciende/.test(QUE_HACER.control))
}

console.log('\n6. ⚠️ El guion de medición usa lo que dice usar')
{
  const g = readFileSync(new URL('./medir-macd.mjs', import.meta.url), 'utf8')
  comprobar('importa la regla de la librería', /from '\.\.\/src\/lib\/macd\.js'/.test(g) && !/function macdSerie/.test(g))
  comprobar('juzga el disparo y los parámetros del listón', /regla\(DISPARO_CANDIDATO, LECTURA_CANDIDATA, PARAMS_JUZGADOS\)/.test(g))
  comprobar('el control usa el MISMO disparo y los mismos parámetros', /regla\(DISPARO_CANDIDATO, LECTURA_CONTROL, PARAMS_JUZGADOS\)/.test(g))
  comprobar('vara NEUTRA y umbral importado', /geometria: simetrica/.test(g) && /UMBRAL_FUERZA/.test(g) && !/thr: 0\.5/.test(g))
  comprobar(
    '⚠️ los cierres se recortan al largo de p.highs (solo el pasado)',
    /slice\(0, n\)/.test(g) && /p\.highs\.length/.test(g)
  )
  comprobar(
    '⚠️ comprueba que sus cierres coinciden con los del barrido antes de medir',
    /serie20/.test(g) && /process\.exit\(1\)/.test(g)
  )
  comprobar(
    'el calentamiento cubre lo que pide el MACD (26 + 9) y la EMA se asienta',
    Number(g.match(/CALENTAMIENTO = (\d+)/)?.[1]) >= 35
  )
}

console.log(`\n${fallos ? `✗ ${fallos} comprobaciones fallaron` : '✓ todo bien'}`)
process.exit(fallos ? 1 : 0)

// Prueba del stop móvil y de su listón. Sin internet:
//
//     node scripts/prueba-trailing.mjs
//
// Lo que se comprueba son las formas en que esto puede mentir sin fallar:
//   1. que la base (objetivo fijo) no sea la de siempre, y la «mejora» venga de
//      comparar dos implementaciones distintas;
//   2. que el stop aproveche una subida y una caída del MISMO día (con máximo y
//      mínimo no se sabe el orden: peor caso);
//   3. que el stop retroceda;
//   4. que una operación viva o con un dato roto cuente como resultado;
//   5. que el listón dé un verde sin números, o que no muerda;
//   6. que el guion mida con otra cosa de la que dice.

import { readFileSync } from 'node:fs'
import { medirConTrailing, resolverConTrailing } from './lib/trailing.mjs'
import { resolverUna } from './lib/breakeven.mjs'
import { DISTANCIA_JUZGADA, ACTIVAR_JUZGADO, FECHA_REDACCION, QUE_HACER, VARIANTES, juzgar } from './lib/preregistro-trailing.mjs'

let fallos = 0
const comprobar = (que, bien) => {
  console.log(`${bien ? '  OK  ' : '  MAL '} ${que}`)
  if (!bien) fallos++
}
const cerca = (a, b, tol = 1e-9) => a != null && Math.abs(a - b) <= tol

// Un par inventado y sus velas (máximo, mínimo). La señal es del día 0 y entra
// a su cierre, así que el primer día que cuenta es el 1.
function montar(velas) {
  const fechas = velas.map((_, i) => `2026-01-${String(i + 1).padStart(2, '0')}`)
  return {
    fechas,
    pares: [{ name: 'EUR/USD', highs: velas.map((v) => v[0]), lows: velas.map((v) => v[1]) }],
  }
}
const compra = { par: 'EUR/USD', lado: 'COMPRA', cierre: '2026-01-01', precio: 100, sl: 99, tp: 101, pipRiesgo: 100, pipBeneficio: 100, id: 'x', vistoEl: 'a' }
const venta = { ...compra, lado: 'VENTA', sl: 101, tp: 99 }

console.log('\n1. La base es la misma que la de siempre (objetivo fijo)')
{
  const casos = [
    [[100, 100], [100.5, 99.5], [101.2, 100.2]], // gana
    [[100, 100], [100.4, 98.9]], // pierde
    [[100, 100], [101.5, 98.5]], // toca los dos el mismo día → peor caso: pierde
    [[100, 100], [100.5, 99.5]], // sigue viva
  ]
  for (const [k, v] of casos.entries()) {
    const d = montar(v)
    const a = resolverConTrailing(compra, d, { distancia: null })
    const b = resolverUna(compra, d, { armarEn: null })
    const igual = a === null ? b === null : b !== null && cerca(a.r, b.resultado === 'ganada' ? 1 : -1)
    comprobar(`caso ${k + 1}: sin stop móvil da lo mismo que el resolver del breakeven`, igual)
  }
}

console.log('\n2. El stop móvil, contra cuentas a mano')
{
  // Sube a 103 (el stop pasa a 102 al terminar la vela) y al día siguiente baja
  // a 101,5: toca 102 y sale con +2 riesgos.
  const d = montar([[100, 100], [103, 100.5], [102.5, 101.5]])
  const r = resolverConTrailing(compra, d, { distancia: 1 })
  comprobar('sube a 103, el stop sube a 102, sale con +2', cerca(r?.r, 2))
  comprobar('…sin objetivo fijo (no se cerró en 101)', r?.velaFinal === '2026-01-03')

  // ⚠️ Peor caso: el mismo día sube a 105 y baja a 98,8. El stop que había al
  // empezar el día (99) se toca PRIMERO: −1, aunque el precio llegara a 105.
  const d2 = montar([[100, 100], [105, 98.8]])
  comprobar('⚠️ sube y se derrumba el MISMO día → −1 (no aprovecha la subida)', cerca(resolverConTrailing(compra, d2, { distancia: 1 })?.r, -1))

  // Sube a 104 (stop 103); un día que no supera 104 no lo cambia, y la caída a
  // 102,9 lo toca en 103.
  const d3 = montar([[100, 100], [104, 101], [103.8, 103.2], [103.5, 102.9]])
  comprobar('sube a 104 y sale en 103 → +3', cerca(resolverConTrailing(compra, d3, { distancia: 1 })?.r, 3))

  // ⚠️ El stop NUNCA retrocede. Con distancia 2 y el precio sin avanzar, «2
  // riesgos por detrás del mejor precio» queda en 98,3, POR DEBAJO del stop
  // inicial (99). Si el stop pudiera bajar, la caída a 98,9 no lo tocaría y la
  // operación seguiría viva; bien hecho, sale en 99 con −1.
  // (El primer intento de esta comprobación NO mordía: el caso de arriba no
  // puede hacer retroceder el stop, porque el mejor precio nunca baja. Se vio
  // rompiendo el código a propósito.)
  const d6 = montar([[100, 100], [100.3, 99.5], [100.1, 98.9]])
  comprobar('⚠️ el stop no retrocede por debajo del inicial (sale en 99 → −1)', cerca(resolverConTrailing(compra, d6, { distancia: 2 })?.r, -1))

  // Activado tras +1: con activarEn = 1 y una subida a 100,8 el stop no se mueve.
  const d4 = montar([[100, 100], [100.8, 99.5], [100.5, 98.9]])
  comprobar('con activarEn = 1, una subida de +0,8 no mueve el stop → −1', cerca(resolverConTrailing(compra, d4, { distancia: 1, activarEn: 1 })?.r, -1))
  comprobar('…y sin activarEn sí lo mueve (sale en 99,8 → −0,2)', cerca(resolverConTrailing(compra, d4, { distancia: 1 })?.r, -0.2))

  // Venta, el espejo: baja a 97 → stop 98 → sube a 98,5 → sale con +2.
  const d5 = montar([[100, 100], [99.5, 97], [98.5, 97.5]])
  comprobar('venta: el espejo (+2)', cerca(resolverConTrailing(venta, d5, { distancia: 1 })?.r, 2))
}

console.log('\n3. Lo que no se sabe no cuenta')
{
  comprobar('una operación viva → null, no 0', resolverConTrailing(compra, montar([[100, 100], [101, 99.5]]), { distancia: 1 }) === null)
  comprobar('un dato roto → null', resolverConTrailing(compra, montar([[100, 100], [NaN, 99.5]]), { distancia: 1 }) === null)
  comprobar('un par desconocido → null', resolverConTrailing({ ...compra, par: 'X/Y' }, montar([[100, 100], [103, 98]]), { distancia: 1 }) === null)
  comprobar('un día que no está en la serie → null', resolverConTrailing({ ...compra, cierre: '1999-01-01' }, montar([[100, 100], [103, 98]]), { distancia: 1 }) === null)
}

console.log('\n4. La medición cobra los costes')
{
  const d = montar([[100, 100], [103, 100.5], [102.5, 101.5]])
  const sin = medirConTrailing([compra], d, { distancia: 1, tablaSpread: { 'EUR/USD': 0 } })
  const con = medirConTrailing([compra], d, { distancia: 1, tablaSpread: { 'EUR/USD': 10 } })
  comprobar('sin spread: +2', cerca(sin.porRiesgo, 2))
  comprobar('con 10 pips de spread sobre 100 de riesgo: +1,9', cerca(con.porRiesgo, 1.9))
  comprobar('`soloClaves` deja fuera lo que no está', medirConTrailing([compra], d, { distancia: 1, soloClaves: new Set() }).ops === 0)
}

console.log('\n5. El listón')
{
  comprobar(`fecha ${FECHA_REDACCION}`, FECHA_REDACCION === '2026-12-07')
  comprobar('se juzga el stop a 1 riesgo desde el primer día', DISTANCIA_JUZGADA === 1 && ACTIVAR_JUZGADO === 0)
  comprobar('las vecinas no incluyen la juzgada', VARIANTES.every((v) => !(v.distancia === 1 && v.activarEn === 0)))
  const g = (x) => ({ ops: 300, porRiesgo: x, porRiesgo1aMitad: x, porRiesgo2aMitad: x, porRiesgoConSwap: x - 0.01 })
  const base = { base: g(-0.04), candidata: g(0.01), vecinas: [g(0.0), g(-0.01), g(0.02)], concentracion: 0.2 }
  comprobar('un caso que cumple todo PASA', juzgar(base).pasa === true)
  comprobar('sin números → no pasa', juzgar({}).pasa === false)
  comprobar('muerde: mejora de 0,01', juzgar({ ...base, candidata: g(-0.03) }).pasa === false)
  comprobar('muerde: pierde en una mitad', juzgar({ ...base, candidata: { ...g(0.01), porRiesgo1aMitad: -0.05 } }).pasa === false)
  comprobar('muerde: otras operaciones', juzgar({ ...base, candidata: { ...g(0.01), ops: 250 } }).pasa === false)
  comprobar('muerde: solo una vecina mejora', juzgar({ ...base, vecinas: [g(-0.04), g(-0.05), g(0.02)] }).pasa === false)
  comprobar('muerde: el swap se come la mejora', juzgar({ ...base, candidata: { ...g(0.01), porRiesgoConSwap: -0.04 } }).pasa === false)
  comprobar('muerde: un par se lleva la mejora', juzgar({ ...base, concentracion: 0.6 }).pasa === false)
  comprobar('lo que pasa si pasa: mejorar NO es ganar', /Mejorar a la app NO es ganar/.test(QUE_HACER.pasa))
}

console.log('\n6. ⚠️ El guion de medición usa lo que dice usar')
{
  const g = readFileSync(new URL('./medir-trailing.mjs', import.meta.url), 'utf8')
  comprobar('importa la simulación de la librería', /from '\.\/lib\/trailing\.mjs'/.test(g) && !/function resolverConTrailing/.test(g))
  comprobar('decide la vara NEUTRA', /tabla\('CON LA VARA NEUTRA[^']*', simetrica\)/.test(g) && /juzgar\(neutra\)/.test(g))
  comprobar('umbral importado', /UMBRAL_FUERZA/.test(g) && !/thr: 0\.5/.test(g))
  comprobar('⚠️ mide sobre las operaciones que todos los modos saben juzgar', /clavesComunes/.test(g) && /soloClaves: comunes/.test(g))
  comprobar('la juzgada usa los números del listón', /distancia: DISTANCIA_JUZGADA, activarEn: ACTIVAR_JUZGADO/.test(g))
}

console.log(`\n${fallos ? `✗ ${fallos} comprobaciones fallaron` : '✓ todo bien'}`)
process.exit(fallos ? 1 : 0)

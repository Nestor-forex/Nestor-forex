// Prueba del filtro de extremos imposibles (`lib/sanear-velas.mjs`). Sin internet:
//
//     node scripts/prueba-sanear-velas.mjs
//
// Lo que se comprueba son las dos formas en que un filtro así puede engañar:
//   1. dejando pasar el dato roto que lo motivó (NZD/USD del 2026-04-29);
//   2. borrando un día de verdad extraordinario — el que más miedo da, porque
//      eso no se ve: se recorta en silencio.

import { readFileSync } from 'node:fs'
import {
  CIERRE_TRANQUILO, MARGEN_CRUCE, PATAS_DE_CRUCE, VECES_MEDIANA,
  cotaDeCruce, describirArreglo, sanearPares, sanearVelas,
} from './lib/sanear-velas.mjs'
import { PARES } from './lib/velas.mjs'

let fallos = 0
const comprobar = (que, bien) => {
  console.log(`${bien ? '  OK  ' : '  MAL '} ${que}`)
  if (!bien) fallos++
}

// Una serie tranquila: cierre 0,58, recorrido de 0,006 cada día.
function serie(n = 40, base = 0.58, rango = 0.006) {
  const m = new Map()
  for (let i = 0; i < n; i++) {
    const d = new Date(Date.UTC(2026, 3, 1 + i)).toISOString().slice(0, 10)
    m.set(d, { c: base, h: base + rango / 2, l: base - rango / 2, o: base })
  }
  return m
}
const dia = (m, i) => [...m.keys()].sort()[i]

console.log('\n1. El caso que lo motivó')
{
  const m = serie()
  const d = dia(m, 20)
  m.set(d, { c: 0.5829, h: 1.71632, l: 0.58165, o: 0.5885 })
  const { mapa, arreglos } = sanearVelas(m, 'NZD/USD')
  comprobar('el máximo de 1,71632 no entra', mapa.get(d).h < 0.6)
  comprobar('se lleva al cuerpo de la vela (lo único que se sabe que tocó)', mapa.get(d).h === 0.5885)
  comprobar('el mínimo, que estaba bien, no se toca', mapa.get(d).l === 0.58165)
  comprobar('el cierre no se toca nunca', mapa.get(d).c === 0.5829)
  comprobar('se cuenta: un arreglo', arreglos.length === 1 && arreglos[0].campo === 'h')
  comprobar('el registro dice el antes y el después', /1\.71632 → 0\.5885/.test(describirArreglo(arreglos[0])))
  comprobar('el mapa de entrada NO se toca', m.get(d).h === 1.71632)
}

console.log('\n2. ⚠️ Un día de verdad extraordinario NO se borra')
{
  // El franco suizo en 2015: mecha enorme Y el cierre movido un 15 %.
  const m = serie(40, 1.2, 0.004)
  const d = dia(m, 20)
  m.set(d, { c: 1.04, h: 1.2, l: 0.85, o: 1.2 })
  const { mapa, arreglos } = sanearVelas(m, 'EUR/CHF')
  comprobar('con el cierre movido, la mecha de 0,85 se queda', mapa.get(d).l === 0.85 && !arreglos.length)

  // Una mecha grande pero por debajo del umbral (el «flash crash» de la libra).
  const m2 = serie(40, 1.26, 0.01)
  const d2 = dia(m2, 20)
  m2.set(d2, { c: 1.2434, h: 1.26, l: 1.2434 - 0.07, o: 1.26 })
  const r2 = sanearVelas(m2, 'GBP/USD')
  comprobar(`una mecha de 7 veces (por debajo de ${VECES_MEDIANA}) se queda`, r2.mapa.get(d2).l === 1.2434 - 0.07 && !r2.arreglos.length)
}

console.log('\n2b. ⚠️ Una apertura rota no sirve de «cuerpo»')
{
  // EUR/CHF del 2024-01-02: abre en 0,974 con los dos cierres en 0,93.
  const m = serie(40, 0.93, 0.004)
  const d = dia(m, 20)
  m.set(d, { c: 0.93, h: 0.97885, l: 0.927, o: 0.97435 })
  const { mapa, arreglos } = sanearVelas(m, 'EUR/CHF')
  comprobar('el máximo se lleva a los cierres, no a la apertura rota', mapa.get(d).h === 0.93)
  comprobar('la apertura rota se quita, no se inventa otra', !('o' in mapa.get(d)))
  comprobar('y las dos cosas se cuentan', arreglos.some((a) => a.campo === 'o') && arreglos.some((a) => a.campo === 'h'))
  comprobar('el registro dice que se quitó', /apertura 0\.97435 quitada/.test(describirArreglo(arreglos.find((a) => a.campo === 'o'))))
  const bien = serie(40, 0.93, 0.004)
  comprobar('una apertura normal se queda', sanearVelas(bien).mapa.get(dia(bien, 20)).o === 0.93)
}

console.log('\n3. Ante la duda, no tocar')
{
  const m = serie(5)
  const primero = dia(m, 0)
  m.set(primero, { c: 0.58, h: 9, l: 0.57 })
  comprobar('el primer día (sin cierre de ayer) se deja como vino', sanearVelas(m).mapa.get(primero).h === 9)
  const vacio = sanearVelas(new Map())
  comprobar('una serie vacía no revienta', vacio.mapa.size === 0 && !vacio.arreglos.length)
  const conNaN = serie(10)
  conNaN.set(dia(conNaN, 5), { c: 0.58, h: NaN, l: 0.57 })
  comprobar('un máximo que no es número se deja (no se inventa)', Number.isNaN(sanearVelas(conNaN).mapa.get(dia(conNaN, 5)).h))
}

console.log('\n4. La cota de los cruces')
{
  // NZD/CHF del 2024-01-02, con los números de ese día.
  const legs = { 'NZD/USD': serie(10, 0.6321, 0.0078), 'USD/CHF': serie(10, 0.8413, 0.0113), 'NZD/CHF': serie(10, 0.5317, 0.0037) }
  const d = dia(legs['NZD/CHF'], 6)
  legs['NZD/USD'].set(d, { c: 0.6252, h: 0.6328, l: 0.625 })
  legs['USD/CHF'].set(d, { c: 0.8496, h: 0.8508, l: 0.8395 })
  legs['NZD/CHF'].set(d, { c: 0.5311, h: 0.55925, l: 0.5307 })
  const cota = cotaDeCruce(PATAS_DE_CRUCE['NZD/CHF'], d, legs)
  comprobar('la cota es el producto de los máximos de las patas', Math.abs(cota.alto - 0.6328 * 0.8508) < 1e-12)
  const { porPar, arreglos } = sanearPares(legs)
  comprobar('el máximo imposible del cruce no entra', porPar['NZD/CHF'].get(d).h < 0.54)
  comprobar('y se dice por qué', arreglos.some((a) => a.par === 'NZD/CHF' && a.cota != null))
  comprobar('el registro de un mínimo dice «menos», no «más»',
    /no dan menos que/.test(describirArreglo({ par: 'X', fecha: 'd', campo: 'l', antes: 1, despues: 2, cota: 3 })))

  // Un cruce que divide (EUR/NZD = EUR/USD ÷ NZD/USD): su máximo sale del MÍNIMO de NZD/USD.
  const c2 = cotaDeCruce(PATAS_DE_CRUCE['EUR/NZD'], 'd', { 'EUR/USD': new Map([['d', { h: 1.1, l: 1.0 }]]), 'NZD/USD': new Map([['d', { h: 0.6, l: 0.5 }]]) })
  comprobar('si una pata divide, su mínimo da el máximo', Math.abs(c2.alto - 1.1 / 0.5) < 1e-12 && Math.abs(c2.bajo - 1.0 / 0.6) < 1e-12)
  comprobar('sin una pata no hay cota (no se toca)', cotaDeCruce(PATAS_DE_CRUCE['EUR/CHF'], 'd', {}) === null)

  // Dentro del margen no se toca: cada par sale de un feed distinto.
  const m = { 'NZD/USD': serie(10, 0.6, 0.006), 'USD/CHF': serie(10, 0.85, 0.006), 'NZD/CHF': serie(10, 0.51, 0.004) }
  const d3 = dia(m['NZD/CHF'], 5)
  const alto = 0.603 * 0.853
  m['NZD/CHF'].set(d3, { c: 0.51, h: alto * (1 + MARGEN_CRUCE / 2), l: 0.508 })
  comprobar('pasarse menos que el margen no se toca', sanearPares(m).porPar['NZD/CHF'].get(d3).h === alto * (1 + MARGEN_CRUCE / 2))

  comprobar('los 7 cruces de la app tienen patas', PARES.filter((p) => !p.includes('USD')).every((p) => PATAS_DE_CRUCE[p]))
  comprobar('y las patas son pares de la app', Object.values(PATAS_DE_CRUCE).flat().every((x) => PARES.includes(x.par)))
}

console.log('\n5. Está enchufado donde entran los precios')
{
  const v = readFileSync(new URL('./lib/velas.mjs', import.meta.url), 'utf8')
  comprobar('velas.mjs sanea antes de armar el barrido', /sanearPares\(recortado\)/.test(v) && v.indexOf('sanearPares(recortado)') < v.lastIndexOf('armar(porPar)'))
  comprobar('y la serie larga (medias y laboratorio) también', /armar\(saneadoLargo\.porPar\)/.test(v))
  comprobar('lo corregido se imprime en el registro', /console\.warn\('⚠️ dato roto del proveedor/.test(v))
  comprobar('los umbrales son altos (no recortar días de verdad)', VECES_MEDIANA >= 8 && CIERRE_TRANQUILO <= 3 && MARGEN_CRUCE >= 0.005)
}

console.log(`\n${fallos ? `✗ ${fallos} comprobaciones fallaron` : '✓ todo bien'}`)
process.exit(fallos ? 1 : 0)

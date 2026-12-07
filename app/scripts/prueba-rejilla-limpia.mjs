// Comprobaciones de la rejilla LIMPIA de Swing y de su listón.
// SIN INTERNET y sin créditos.
//
//     node scripts/prueba-rejilla-limpia.mjs
//
// Vigila los fallos que NO dan error y que además serían perfectamente
// creíbles al leer el log:
//
//   · una vela fundida con el máximo del lunes y el CIERRE del domingo — una
//     vela que no existió, y que el informe enseñaría sin pestañear;
//   · un domingo que se funde en la vela de después sin mirar si esa vela se
//     queda (con un sábado en medio acabaría dentro de algo que se borra);
//   · un domingo al final de la serie que se queda sin lunes;
//   · una fecha ilegible que se borra por no entenderse;
//   · y un veredicto que dice «igual» cuando lo que pasó es que no se pudo
//     mirar.

import { readFileSync, readdirSync } from 'node:fs'

import { nochesEntre } from './lib/rejilla-diaria.mjs'
import {
  DOMINGO,
  SABADO,
  limpiar,
  queHacerCon,
  reparto,
} from './lib/rejilla-limpia.mjs'
import {
  APORTE_MAXIMO_DE_UN_PAR,
  FECHA_PREREGISTRO,
  LO_QUE_MIDIO_EL_DIAGNOSTICO,
  MEJORA_MINIMA,
  QUE_DICE_LA_MEDICION,
  SENAL_MINIMA_RELATIVA,
  SWAP_DE_CONTROL,
  juzgar,
} from './lib/preregistro-rejilla-swing.mjs'

let ok = 0
let mal = 0
const bien = (c, q) => (c ? (ok++, console.log(`  ✓ ${q}`)) : (mal++, console.log(`  ✗ ${q}`)))

// ─────────────────────────────────────────────────────────────────────────
// Una semana de mentira, con las fechas reales de una semana real.
//
// 2026-01-02 es viernes, así que la serie sale:
//   vie 2 · SÁB 3 · DOM 4 · lun 5 · mar 6 · mié 7 · jue 8 · vie 9 · SÁB 10
// ─────────────────────────────────────────────────────────────────────────
const SEMANA = [
  '2026-01-02',
  '2026-01-03',
  '2026-01-04',
  '2026-01-05',
  '2026-01-06',
  '2026-01-07',
  '2026-01-08',
  '2026-01-09',
  '2026-01-10',
]

// Cada día lleva un número distinto por par y por divisa, para que cualquier
// confusión de índices salte a la vista en vez de dar un número plausible.
function rejilla(fechas = SEMANA, { par = 'EUR/USD' } = {}) {
  const rates = {}
  const rangosPar = {}
  fechas.forEach((f, i) => {
    rates[f] = { EUR: 1 + i / 100, GBP: 2 + i / 100 }
    rangosPar[f] = { [par]: { h: 10 + i, l: -10 - i } }
  })
  return { fechas: [...fechas], rates, rangosPar }
}

console.log('1. QUÉ SE HACE CON CADA DÍA')
bien(queHacerCon('2026-01-03') === 'quitar', 'el sábado se QUITA')
bien(queHacerCon('2026-01-04') === 'fundir', 'el domingo se FUNDE')
bien(queHacerCon('2026-01-05') === null, 'el lunes se queda')
bien(queHacerCon('2026-01-09') === null, 'el viernes se queda')
bien(SABADO === 6 && DOMINGO === 0, 'sábado 6 y domingo 0, en UTC')
// ⚠️ La asimetría: una fecha que no se entiende SE QUEDA. Quitar una vela de
// mercado por no entender su fecha sería inventarse un hueco en el precio;
// dejar una de más solo mantiene lo que la app ya usa hoy.
bien(queHacerCon('mañana') === null, 'una fecha ilegible SE QUEDA (no se quita)')
bien(queHacerCon(undefined) === null, 'sin fecha, se queda')
bien(queHacerCon('') === null, 'fecha vacía, se queda')

console.log('')
console.log('2. LA LIMPIEZA')
const L = limpiar(rejilla())
bien(L.fechas.length === 6, `de 9 velas quedan 6 (quedaron ${L.fechas.length})`)
bien(!L.fechas.includes('2026-01-03'), 'el sábado 3 no está')
bien(!L.fechas.includes('2026-01-10'), 'el sábado 10 no está')
bien(!L.fechas.includes('2026-01-04'), 'el domingo 4 no está como vela propia')
bien(L.fechas.includes('2026-01-05'), 'el lunes 5 sí está')
bien(L.quitadas === 3, `se quitaron 3 filas de la serie (dijo ${L.quitadas})`)
bien(L.fundidas === 1, `una vela se fundió en otra (dijo ${L.fundidas})`)
bien(
  L.fechas.join(',') === '2026-01-02,2026-01-05,2026-01-06,2026-01-07,2026-01-08,2026-01-09',
  'el orden se conserva y no se repite ninguna'
)

console.log('')
console.log('3. ⚠️ EL DOMINGO SE FUNDE EN LOS EXTREMOS, PERO EL CIERRE ES DEL LUNES')
// El domingo es el índice 2 (h 12, l −12) y el lunes el 3 (h 13, l −13).
const lun = L.rangosPar['2026-01-05']['EUR/USD']
bien(lun.h === 13, `máximo = el mayor de los dos (13, dijo ${lun.h})`)
// 📌 Aquí me equivoqué al escribir la prueba y la prueba me lo cantó: puse
// −12 (el mínimo del domingo) cuando el del lunes es −13, y el menor de los
// dos es −13. El código estaba bien. Es lo que tiene que pasar.
bien(lun.l === -13, `mínimo = el menor de los dos (−13, dijo ${lun.l})`)
// ⚠️ ESTA ES LA COMPROBACIÓN QUE MÁS IMPORTA DE TODO EL ARCHIVO. Quedarse el
// cierre del domingo daría una vela con máximo de lunes y cierre de domingo:
// una vela que no existió nunca, y encima creíble en cualquier tabla.
bien(L.rates['2026-01-05'].EUR === 1.03, `el cierre es el del LUNES (1.03, dijo ${L.rates['2026-01-05'].EUR})`)
bien(L.rates['2026-01-05'].EUR !== 1.02, 'el cierre NO es el del domingo')
// Y las velas que no se funden no se tocan.
bien(L.rangosPar['2026-01-06']['EUR/USD'].h === 14, 'el martes queda intacto')
bien(L.rates['2026-01-02'].EUR === 1, 'el viernes queda intacto')

console.log('')
console.log('4. ⚠️ EL DOMINGO SE FUNDE EN EL SIGUIENTE QUE SE QUEDA, NO EN «EL DE DESPUÉS»')
// Una fuente que pusiera el sábado DESPUÉS del domingo (o dos velas seguidas
// para quitar) dejaría el domingo fundido dentro de algo que se borra, y su
// rango se perdería sin que nada fallara.
const raro = ['2026-01-02', '2026-01-04', '2026-01-03', '2026-01-05', '2026-01-06']
const R = limpiar(rejilla(raro))
bien(R.fechas.join(',') === '2026-01-02,2026-01-05,2026-01-06', 'quedan viernes, lunes y martes')
// domingo = índice 1 (h 11, l −11) · lunes = índice 3 (h 13, l −13)
bien(R.rangosPar['2026-01-05']['EUR/USD'].h === 13, 'el máximo del lunes manda')
bien(R.rangosPar['2026-01-05']['EUR/USD'].l === -13, 'y su mínimo también (−13 es menor que −11)')
bien(R.fundidas === 1, 'el domingo se fundió: su rango NO se perdió')
// Con el rango del domingo más ancho, tiene que aparecer en la vela fundida.
const ancho = rejilla(raro)
ancho.rangosPar['2026-01-04']['EUR/USD'] = { h: 99, l: -99 }
const A = limpiar(ancho)
bien(A.rangosPar['2026-01-05']['EUR/USD'].h === 99, 'un domingo más ancho SÍ ensancha la vela del lunes')
bien(A.rangosPar['2026-01-05']['EUR/USD'].l === -99, 'por los dos lados')

console.log('')
console.log('5. ⚠️ UN DOMINGO AL FINAL DE LA SERIE NO TIENE LUNES: SE QUITA')
// Y no es una excepción cómoda: es justo la vela con la que la app calcularía
// HOY, así que dejarla sería dejar el problema entero sin arreglar.
const F = limpiar(rejilla(['2026-01-08', '2026-01-09', '2026-01-10', '2026-01-11']))
bien(F.fechas.join(',') === '2026-01-08,2026-01-09', 'el sábado 10 y el domingo 11 finales desaparecen')
bien(F.fundidas === 0, 'no se fundió nada: no había dónde')
bien(F.quitadas === 2, `se quitaron las dos (dijo ${F.quitadas})`)

console.log('')
console.log('6. LOS BORDES QUE NO DEBEN REVENTAR')
bien(limpiar().fechas.length === 0, 'sin argumentos devuelve una serie vacía y no revienta')
bien(limpiar({}).fechas.length === 0, 'sin fechas, ídem')
const sinRangos = limpiar({ fechas: SEMANA, rates: rejilla().rates })
bien(sinRangos.fechas.length === 6 && sinRangos.rangosPar === undefined, 'sin rangosPar sigue limpiando fechas y cierres')
const todoFinDeSemana = limpiar(rejilla(['2026-01-03', '2026-01-10']))
bien(todoFinDeSemana.fechas.length === 0, 'una serie de solo sábados queda vacía (y quien la lea tiene que fallar)')
// Una fecha ilegible no puede arrastrar al resto.
const conBasura = limpiar(rejilla(['2026-01-02', 'nada', '2026-01-03', '2026-01-05']))
bien(conBasura.fechas.includes('nada'), 'la fecha ilegible se conserva')
bien(!conBasura.fechas.includes('2026-01-03'), 'y el sábado de al lado se quita igual')

console.log('')
console.log('7. EL REPARTO, que es el que canta si `diaDe` cambiara de convenio')
const rep = reparto(SEMANA)
bien(rep.quitar['6'] === 2, 'cuenta los 2 sábados bajo «quitar»')
bien(rep.fundir['0'] === 1, 'y el domingo bajo «fundir»')
bien(rep.queda['1'] === 1 && rep.queda['5'] === 2, 'el lunes y los dos viernes se quedan')
bien(reparto(['x']).queda.sinFecha === 1, 'una fecha ilegible sale como «sinFecha», no inventada')
bien(Object.keys(reparto(undefined).quitar).length === 0, 'sin fechas no revienta')

// ─────────────────────────────────────────────────────────────────────────
console.log('')
console.log('8. EL LISTÓN: lo escrito antes, congelado')
bien(FECHA_PREREGISTRO === '2026-09-30', 'lleva su fecha dentro')
bien(MEJORA_MINIMA === 0.02, 'el umbral es 0,02 por unidad de riesgo')
bien(SWAP_DE_CONTROL === 0.5, 'el swap de control es 0,5 pips por noche')
bien(SENAL_MINIMA_RELATIVA === 0.7, 'la app no puede bajar del 70 % de sus señales')
bien(APORTE_MAXIMO_DE_UN_PAR === 0.4, 'ningún par puede aportar más del 40 % de la mejora')
bien(Object.isFrozen(LO_QUE_MIDIO_EL_DIAGNOSTICO), 'lo que midió el diagnóstico está congelado')
bien(LO_QUE_MIDIO_EL_DIAGNOSTICO.enLunesYViernes === 0, 'y guarda el dato que decidió el arreglo: 0 en lunes y viernes')
bien(LO_QUE_MIDIO_EL_DIAGNOSTICO.enFinDeSemana === 44, 'y las 44 de fin de semana')
// ⚠️ Los cuatro resultados posibles tienen que estar escritos ANTES. Si
// alguien borra «empeora», el día que la app mida peor con datos honestos no
// habrá nada escrito que impida volver a los datos sucios.
for (const k of ['mejora', 'noPasa', 'igual', 'empeora']) {
  bien(typeof QUE_DICE_LA_MEDICION[k] === 'string' && QUE_DICE_LA_MEDICION[k].length > 40, `«${k}» está escrito antes`)
}
bien(
  /aritmética/i.test(QUE_DICE_LA_MEDICION.empeora) && /no autoriza|NO autoriza/i.test(QUE_DICE_LA_MEDICION.empeora),
  '«empeora» dice expresamente que NO autoriza volver a la rejilla sucia'
)

console.log('')
console.log('9. EL VEREDICTO SE CALCULA, nadie lo argumenta')
// Un caso que pasa los cinco criterios.
const bueno = {
  hoy: { porRiesgo: -0.04, senalesMes: 36 },
  limpia: { porRiesgo: 0.0, senalesMes: 34 },
  mitades: { hoy: [{ porRiesgo: -0.05 }, { porRiesgo: -0.03 }], limpia: [{ porRiesgo: -0.01 }, { porRiesgo: 0.01 }] },
  conSwap: { hoy: { porRiesgo: -0.09 }, limpia: { porRiesgo: -0.04 } },
  aporteMaximoDeUnPar: 0.2,
}
bien(juzgar(bueno).veredicto === 'mejora', 'los cinco criterios → «mejora»')
bien(juzgar(bueno).criterios.every((c) => c.pasa), 'y los cinco salen marcados como pasados')

// Cada criterio, roto de uno en uno.
const rompe = (cambio) => juzgar({ ...bueno, ...cambio })
bien(
  rompe({ mitades: { hoy: bueno.mitades.hoy, limpia: [{ porRiesgo: 0.05 }, { porRiesgo: -0.04 }] } }).veredicto === 'noPasa',
  'mejora mucho en una mitad y empeora en la otra → «noPasa» (es el criterio que decide)'
)
bien(
  rompe({ conSwap: { hoy: { porRiesgo: -0.09 }, limpia: { porRiesgo: -0.09 } } }).veredicto === 'noPasa',
  'si la mejora se cae al pagar swap → «noPasa»'
)
bien(rompe({ limpia: { porRiesgo: 0, senalesMes: 20 } }).veredicto === 'noPasa', 'si la app se queda muda → «noPasa»')
bien(rompe({ aporteMaximoDeUnPar: 0.8 }).veredicto === 'noPasa', 'si un par aporta el 80 % → «noPasa»')

// «igual» y «empeora» no son suspensos del listón: son respuestas distintas.
bien(
  juzgar({ ...bueno, limpia: { porRiesgo: -0.035, senalesMes: 34 } }).veredicto === 'igual',
  'un cambio por debajo del umbral → «igual», no «noPasa»'
)
bien(
  juzgar({ ...bueno, limpia: { porRiesgo: -0.09, senalesMes: 34 } }).veredicto === 'empeora',
  'un empeoramiento por encima del umbral → «empeora»'
)
// Los bordes exactos del umbral.
bien(juzgar({ ...bueno, limpia: { porRiesgo: -0.02, senalesMes: 34 } }).veredicto === 'mejora', 'justo +0,02 ya cuenta')
bien(
  juzgar({ ...bueno, limpia: { porRiesgo: -0.0201, senalesMes: 34 } }).veredicto === 'igual',
  'un pelo por debajo de +0,02 es «igual»'
)
bien(juzgar({ ...bueno, limpia: { porRiesgo: -0.06, senalesMes: 34 } }).veredicto === 'empeora', 'justo −0,02 es «empeora»')
// Una mitad que se queda EXACTAMENTE igual no es una mejora en esa mitad.
bien(
  rompe({ mitades: { hoy: bueno.mitades.hoy, limpia: [{ porRiesgo: -0.05 }, { porRiesgo: 0.05 }] } }).veredicto === 'noPasa',
  'una mitad que no se mueve no cuenta como mejora'
)

console.log('')
console.log('10. ⚠️ «NO SE PUDO MIRAR» NO ES «IGUAL»')
// Es el fallo de la sonda del sentimiento: un informe afirmó «no lo publican»
// habiendo leído cero páginas.
bien(juzgar(undefined).veredicto === null, 'sin datos devuelve null, no «igual»')
bien(juzgar({ hoy: { porRiesgo: -0.04 } }).veredicto === null, 'sin la rejilla limpia, null')
bien(juzgar({ hoy: {}, limpia: {} }).veredicto === null, 'con porRiesgo ausente, null')
bien(
  juzgar({ ...bueno, mitades: { hoy: bueno.mitades.hoy, limpia: [{ porRiesgo: 0.01 }] } }).criterios[1].detalle ===
    'no se pudo mirar',
  'una mitad que falta se dice «no se pudo mirar», no se da por buena'
)
bien(
  juzgar({ ...bueno, conSwap: {} }).criterios[2].pasa === false,
  'un swap que no se pudo medir NO pasa el criterio (no se asume que aguanta)'
)
bien(
  juzgar({ ...bueno, aporteMaximoDeUnPar: null }).criterios[4].pasa === false,
  'un aporte que no se pudo medir tampoco pasa'
)

console.log('')
console.log('11. ⚠️⚠️ QUIÉN PIDE LA REJILLA LIMPIA Y QUIÉN LA CRUDA (el manifiesto)')
// Desde el arreglo, `obtenerVelas` limpia POR DEFECTO y `rejilla: 'cruda'` es
// la salida de emergencia para los guiones que estudian la rejilla misma.
//
// ⚠️ Esto NO es una lista decorativa. Vigila los dos fallos silenciosos:
//
//   · un guion NUEVO que llame a `obtenerVelas` sin que nadie haya decidido
//     qué rejilla le toca — si se le olvida, se lleva la limpia (que es lo
//     seguro), pero nadie lo habrá pensado y puede ser justo el que necesitaba
//     la cruda;
//   · y que alguien le dé la vuelta al valor por defecto, que apagaría el
//     arreglo entero en las DOS rejillas sin romper ni una prueba.
//
// Es el mismo patrón que GEMELOS/PRIMOS: la lista va A MANO, porque una que se
// calcule sola («los que hoy piden cruda») se adapta a lo que encuentre y deja
// de comprobar nada.
const fuente = readFileSync(new URL('./lib/velas.mjs', import.meta.url), 'utf8')
bien(
  /rejilla = 'limpia'/.test(fuente),
  "el valor por defecto de `obtenerVelas` es la rejilla LIMPIA"
)
bien(
  /rejilla !== 'limpia' && rejilla !== 'cruda'/.test(fuente),
  'un valor de `rejilla` que no existe revienta en vez de pasar por limpio'
)
bien(
  fuente.includes('limpiar(cruda)'),
  '`obtenerVelas` llama de verdad a `limpiar`, no solo acepta la opción'
)
bien(
  fuente.indexOf('salida.fechas.length < minBarras') > fuente.indexOf('limpiar(cruda)'),
  'el mínimo de barras se comprueba DESPUÉS de limpiar (días de mercado, no de calendario)'
)

// Los que tienen que ver las DOS rejillas, con el motivo escrito.
const CRUDA = {
  'scripts/medir-rejilla-diaria.mjs':
    'ES el diagnóstico de la rejilla sucia: su trabajo es mirar las velas de fin de semana',
  'scripts/medir-rejilla-swing.mjs':
    'compara la app en las dos rejillas; con la limpia compararía lo mismo contra lo mismo',
}
// Los que alimentan la app o la miden, y van en limpia SIN decir nada.
const LIMPIA = [
  'scripts/vigia.mjs',
  'scripts/publicar-barrido.mjs',
  'scripts/reporte-diario.mjs',
  'scripts/publicar-oro.mjs',
  // La estacionalidad es el guion al que MÁS le importa la rejilla de todo el
  // repositorio, porque agrupa POR CALENDARIO: con velas crudas su perfil por
  // día de la semana sacaría sábado y domingo como días reales, y hundiría la
  // media de los cinco que sí existen.
  'scripts/publicar-estacionalidad.mjs',
  'scripts/backtest.mjs',
  'scripts/medir-cot.mjs',
  'scripts/comparar-fuente.mjs',
  // ⚠️ Faltaba desde el 2026-10-07, el día que se escribió la medición de
  // breakeven, y esta comprobación llevaba desde entonces en ROJO en `main`
  // sin que nadie la mirara. No era un fallo de medición —`obtenerVelas` limpia
  // por defecto, así que midió con la rejilla buena— sino del manifiesto: nadie
  // había DECIDIDO su rejilla por escrito, que es justo lo que este bloque
  // existe para exigir. Se encontró el 2026-10-12 al correr todas las pruebas.
  'scripts/medir-breakeven.mjs',
  // Los niveles razonables (2026-12-07): miden la app con otros niveles, sobre
  // la rejilla limpia en la que corre la app.
  'scripts/medir-niveles.mjs',
  // ⚠️ La sonda de los índices (2026-10-30). Va en LIMPIA aunque no mida una
  // regla: reconstruye la fuerza del dólar que la app ENSEÑA para ver si el
  // índice del dólar añade algo, y la app corre sobre la rejilla limpia. Con
  // velas crudas la fuerza saldría de días que no existieron y la correlación
  // describiría otra cosa — la familia de fallo de siempre.
  'scripts/sonda-indices.mjs',
  // Los tres del 2026-10-13. Van en limpia porque miden la app (o una regla
  // candidata) tal como existiría, y la app ya corre sobre la rejilla limpia
  // desde el PR #106: medirlas sobre la sucia sería medir otra app.
  //
  // 📌 Este bloque los cazó SOLO, el mismo día en que aparecieron, sin que
  // nadie lo llamara. Es la segunda vez que pasa (la primera fue
  // `publicar-barrido.mjs` el 2026-10-07) y conviene dejarlo escrito: cuando
  // una comprobación de este repositorio se pone roja al añadir algo, lo
  // normal es que esté haciendo su trabajo y no que estorbe.
  'scripts/medir-bollinger.mjs',
  'scripts/medir-carry.mjs',
  // Diagnóstico de la compresión. Limpia, como todos los que miden la app: lo
  // que compara son las señales que la app daría de verdad, y la app corre con
  // la rejilla limpia desde el 2026-10-06. Con la sucia, además, las velas de
  // fin de semana —el 27 % del recorrido normal— hundirían el ATR y moverían
  // justo el número que este guion parte en montones.
  'scripts/medir-compresion.mjs',
  // El FVG (2026-11-15). Limpia, como todo lo que mide una regla tal como
  // existiría: un hueco entre un viernes y un sábado sin mercado sería un
  // hueco inventado por la rejilla, no por el precio.
  'scripts/medir-fvg.mjs',
  // El Ichimoku (2026-11-15): limpia por lo mismo que el FVG — su nube sale de
  // máximos y mínimos, y un sábado sin mercado los falsearía.
  'scripts/medir-ichimoku.mjs',
  // El MACD (2026-12-07): limpia — sus medias contarían un sábado sin mercado
  // como un día más y se moverían por un precio que no existió.
  'scripts/medir-macd.mjs',
  // El stop móvil (2026-12-07): limpia — mide las señales de la app tal como
  // existen, y el stop se mueve con máximos y mínimos de días de mercado.
  'scripts/medir-trailing.mjs',
]

const llaman = readdirSync(new URL('./', import.meta.url))
  .filter((f) => f.endsWith('.mjs') && !f.startsWith('prueba-'))
  .map((f) => `scripts/${f}`)
  .filter((f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8').includes('obtenerVelas('))

bien(llaman.length >= 6, `se encontraron los guiones que llaman a obtenerVelas (${llaman.length})`)

const sinDecidir = llaman.filter((f) => !(f in CRUDA) && !LIMPIA.includes(f))
bien(
  sinDecidir.length === 0,
  sinDecidir.length
    ? `GUIONES SIN DECIDIR su rejilla: ${sinDecidir.join(', ')} — añádelos a CRUDA (con motivo) o a LIMPIA`
    : 'todos los que piden velas tienen su rejilla decidida a mano'
)

// ⚠️ SE MIRA DENTRO DE LA LLAMADA, no en el archivo entero — y esto no es
// pulcritud: la primera versión buscaba `rejilla: 'cruda'` en todo el texto y
// el COMENTARIO que explica la opción ya la satisfacía. Al quitarle el opt-out
// de verdad a `medir-rejilla-swing`, la prueba siguió en verde. Es «contar
// apariciones no es leer», otra vez.
const pideCruda = (txt) =>
  (txt.match(/obtenerVelas\([^)]*\)/g) ?? []).some((c) => /rejilla:\s*'cruda'/.test(c))

for (const [f, motivo] of Object.entries(CRUDA)) {
  const txt = readFileSync(new URL(`../${f}`, import.meta.url), 'utf8')
  bien(pideCruda(txt), `${f} pide la rejilla cruda EN LA LLAMADA (${motivo.slice(0, 38)}…)`)
}
for (const f of LIMPIA) {
  const txt = readFileSync(new URL(`../${f}`, import.meta.url), 'utf8')
  bien(!pideCruda(txt), `${f} NO pide la cruda: se lleva la limpia`)
}

console.log('')
console.log('12. ⚠️ LAS NOCHES SE CUENTAN POR CALENDARIO, NO POR VELAS')
// El swap se paga por noche real. Con la rejilla limpia un viernes→lunes es
// UNA vela y TRES noches: contar velas cobraría menos swap del real y haría
// que todas las reglas parecieran mejores.
bien(nochesEntre('2026-10-02', '2026-10-05') === 3, 'viernes a lunes son 3 noches (1 sola vela limpia)')
bien(nochesEntre('2026-10-05', '2026-10-06') === 1, 'lunes a martes, 1 noche')
bien(nochesEntre('2026-10-05', '2026-10-05') === 0, 'el mismo día, 0 noches')
bien(nochesEntre('2026-10-06', '2026-10-05') === 0, 'al revés no da negativo')
bien(nochesEntre(null, '2026-10-05') === null, 'una fecha que falta devuelve null, no 0')
bien(nochesEntre('no es fecha', '2026-10-05') === null, 'una fecha ilegible devuelve null, no 0')
bien(
  nochesEntre('2026-10-02', '2026-10-05') > 1,
  'y la cuenta vieja (1 vela) habría cobrado menos: es el error que esto cierra'
)

// ⚠️ Y que el banco de pruebas las USE. Sin esto, `nochesEntre` podría estar
// perfecta y el swap seguir cobrándose por velas sin que nada fallara.
{
  const nucleo = readFileSync(new URL('./lib/backtest-nucleo.mjs', import.meta.url), 'utf8')
  const usos = nucleo.match(/r\.noches \?\? r\.diasTardados/g) ?? []
  bien(usos.length === 2, `el banco lee \`noches\` antes que \`diasTardados\` en los dos sitios (${usos.length})`)
  bien(
    !/costeEnPips\(s\.par,\s*r\.diasTardados/.test(nucleo),
    'el coste NO se calcula con las velas a secas'
  )
  const res = readFileSync(new URL('./lib/resolver.mjs', import.meta.url), 'utf8')
  bien(/noches: nochesEntre\(/.test(res), 'el resolver escribe `noches` en cada resultado')
  bien(/diasTardados:/.test(res), 'y `diasTardados` se queda: es lo que dice su nombre y está en el historial')
}

console.log('')
console.log('13. LA VELA FUNDIDA CONSERVA LA MISMA FORMA QUE LAS DEMÁS')
// Desde que esto corre en producción, una fila con menos campos que sus
// vecinas es una trampa: alguien leería `c` y le saldría `undefined` un lunes
// de cada siete, sin error.
{
  const f = ['2026-01-04', '2026-01-05'] // domingo, lunes
  const r = limpiar({
    fechas: f,
    rates: { '2026-01-04': { EUR: 1 }, '2026-01-05': { EUR: 2 } },
    rangosPar: {
      '2026-01-04': { 'EUR/USD': { h: 9, l: 1, c: 5 } },
      '2026-01-05': { 'EUR/USD': { h: 7, l: 3, c: 6 } },
    },
  })
  const v = r.rangosPar['2026-01-05']['EUR/USD']
  bien(v.h === 9 && v.l === 1, 'máximo y mínimo de los dos días')
  bien(v.c === 6, 'el cierre es el del LUNES, nunca el del domingo')
  bien('c' in v, 'la vela fundida trae `c` igual que una sin fundir')
}

console.log('')
console.log(`${ok} bien · ${mal} MAL`)
if (mal) process.exit(1)

// Prueba de la lógica del vigía: qué cuenta como señal nueva y qué no.
//
// Corre sin internet y sin gastar cuota de Twelve Data, con señales
// inventadas. Es la parte que no se puede comprobar mirando una corrida real
// (si ese día no hay señales, no se prueba nada), y es justo de la que
// dependen los avisos: un fallo aquí significa o avisos repetidos cada hora,
// o ningún aviso nunca.
//
// Correr con: node scripts/prueba-vigia.mjs

import { mkdtempSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
import {
  compararConAnterior,
  escribir,
  esSombra,
  idDe,
  leerCotPublicado,
  leerEstado,
  separarSombra,
  yaCorrioEstaHora,
  yaCorrioHoy,
  dentroDeVentana,
  velaDeOtroDia,
  VENTANA_VIGIA_UTC,
} from './lib/vigia-nucleo.mjs'
import { PROGRAMAS, minutosDe } from '../../reloj-externo/worker.js'
import { anotacionCot, sesgoDeNetos, sesgoDeParPublicado } from '../src/lib/cot.js'

const dir = mkdtempSync(join(tmpdir(), 'vigia-'))
const ESTADO = join(dir, 'estado/vigia.json')

const setup = (name, lado, tipo = 'tendencia') => ({ name, lado, tipo })
const guardar = (actuales) => escribir(ESTADO, JSON.stringify({ senales: actuales.map((x) => x.id) }, null, 2))

let fallos = 0
const comprobar = (que, condicion) => {
  console.log(`${condicion ? '  OK  ' : '  MAL '} ${que}`)
  if (!condicion) fallos++
}

// ---------------------------------------------------------------- escenarios

console.log('\n1. Primera corrida: todo es nuevo (no hay estado previo)')
const r1 = compararConAnterior([setup('EUR/USD', 'COMPRA'), setup('USD/JPY', 'VENTA')], leerEstado(ESTADO))
comprobar('las 2 señales cuentan como nuevas', r1.nuevas.length === 2)
guardar(r1.actuales)

console.log('\n2. Misma foto una hora después: nada nuevo')
const r2 = compararConAnterior([setup('EUR/USD', 'COMPRA'), setup('USD/JPY', 'VENTA')], leerEstado(ESTADO))
comprobar('sigue habiendo 2 señales activas', r2.actuales.length === 2)
comprobar('ninguna es nueva (no se repite el aviso)', r2.nuevas.length === 0)
guardar(r2.actuales)

console.log('\n3. Aparece una tercera: solo esa es nueva')
const r3 = compararConAnterior(
  [setup('EUR/USD', 'COMPRA'), setup('USD/JPY', 'VENTA'), setup('GBP/CHF', 'COMPRA')],
  leerEstado(ESTADO)
)
comprobar('solo 1 nueva', r3.nuevas.length === 1)
comprobar('y es GBP/CHF', r3.nuevas[0].s.name === 'GBP/CHF')
guardar(r3.actuales)

console.log('\n4. El mismo par cambia de lado: es una señal distinta')
const r4 = compararConAnterior([setup('EUR/USD', 'VENTA')], leerEstado(ESTADO))
comprobar('EUR/USD VENTA cuenta como nueva aunque ya hubo EUR/USD COMPRA', r4.nuevas.length === 1)
guardar(r4.actuales)

console.log('\n5. Una señal desaparece y vuelve: cuenta como nueva otra vez')
guardar(compararConAnterior([], leerEstado(ESTADO)).actuales) // hora sin nada
const r5 = compararConAnterior([setup('EUR/USD', 'VENTA')], leerEstado(ESTADO))
comprobar('es una oportunidad de entrada distinta, así que vuelve a avisar', r5.nuevas.length === 1)

console.log('\n6. El mismo par en modo rango no es el mismo que en tendencia')
const r6 = compararConAnterior([setup('EUR/USD', 'COMPRA', 'tendencia'), setup('EUR/USD', 'COMPRA', 'rango')], { senales: [] })
comprobar('se distinguen por tipo', new Set(r6.actuales.map((x) => x.id)).size === 2)

console.log('\n7. Estado estropeado o inexistente: no tumba el vigía')
comprobar('archivo que no existe → arranca de cero', leerEstado(join(dir, 'no-existe.json')).senales.length === 0)
escribir(join(dir, 'roto.json'), '{esto no es json')
comprobar('archivo corrupto → arranca de cero', leerEstado(join(dir, 'roto.json')).senales.length === 0)

console.log('\n8. Lo que se guarda se vuelve a leer igual')
const guardado = JSON.parse(readFileSync(ESTADO, 'utf8'))
comprobar('el estado en disco tiene los ids esperados', guardado.senales.every((x) => typeof x === 'string'))
comprobar('el id se arma como par|lado|tipo', idDe(setup('EUR/USD', 'COMPRA')) === 'EUR/USD|COMPRA|tendencia')

console.log('\n9. Las ventas pausadas se anotan pero NUNCA salen hacia un celular')
{
  // Las ventas están pausadas porque se midió que perdían (−0,30 por unidad
  // de riesgo, el 87% de todo lo perdido). El vigía las sigue anotando para
  // que la pausa tenga un final posible: sin datos nuevos, no habría con qué
  // decidir nunca si vuelven. Pero no pueden llegarle a nadie.
  //
  // Si esto se rompiera no habría ningún síntoma visible: simplemente
  // empezarían a salir avisos de operaciones que la app ya no propone.
  const nuevas = [
    { id: 'a', s: setup('EUR/USD', 'COMPRA') },
    { id: 'b', s: setup('GBP/USD', 'VENTA') },
    { id: 'c', s: setup('USD/JPY', 'VENTA') },
  ]
  const { visibles, sombra } = separarSombra(nuevas)

  comprobar('las dos ventas quedan apartadas', sombra.length === 2)
  comprobar('y ninguna aparece entre las que se avisan', !visibles.some((x) => x.s.lado === 'VENTA'))
  comprobar('la compra sí se avisa', visibles.length === 1 && visibles[0].id === 'a')
  comprobar('ninguna se pierde por el camino', visibles.length + sombra.length === nuevas.length)
  comprobar('es el lado lo que manda', esSombra(setup('AUD/USD', 'VENTA')) === true)
  comprobar('y una compra nunca es sombra', esSombra(setup('AUD/USD', 'COMPRA')) === false)
  comprobar('un setup sin lado no revienta', esSombra({}) === false)
}

console.log('\n10. Las reversiones tampoco salen hacia un celular')
{
  // La reversión es la idea de la app al revés. Corre en la sombra mientras
  // se decide si vale, así que no puede avisarle a nadie — ni siquiera el día
  // que las ventas se reactiven y dejen de ser sombra por su cuenta.
  const nuevas = [
    { id: 'a', s: setup('EUR/USD', 'COMPRA') },
    { id: 'b', s: setup('GBP/USD', 'COMPRA', 'reversion') },
    { id: 'c', s: setup('USD/JPY', 'VENTA', 'reversion') },
  ]
  const { visibles, sombra } = separarSombra(nuevas)
  comprobar('las dos reversiones quedan apartadas', sombra.length === 2)
  comprobar('solo se avisa la compra normal', visibles.length === 1 && visibles[0].id === 'a')
  comprobar('una reversión de COMPRA también es sombra', esSombra(setup('X/Y', 'COMPRA', 'reversion')) === true)

  // ⚠️ EL AGUJERO QUE ESTO CIERRA, Y QUE ESTUVO A PUNTO DE PUBLICARSE.
  //
  // Al añadir «comprar la caída» el 2026-09-07, `esSombra` enumeraba las de
  // sombra (`tipo === 'reversion'`). Sus COMPRAS no encajaban en ninguna
  // condición, así que habrían salido como señales normales y HABRÍAN
  // DESPERTADO EL CELULAR con una regla sin probar.
  comprobar('una caída de COMPRA es sombra', esSombra(setup('X/Y', 'COMPRA', 'caida')) === true)
  comprobar('y una caída de VENTA también', esSombra(setup('X/Y', 'VENTA', 'caida')) === true)

  // Y la comprobación que vale para la regla que venga MAÑANA: cualquier tipo
  // desconocido nace en la sombra. Olvidarse de encender algo solo retrasa una
  // decisión; olvidarse de apagarlo manda avisos falsos a un celular.
  comprobar(
    'un tipo que nadie ha visto todavía TAMBIÉN nace en la sombra',
    esSombra(setup('X/Y', 'COMPRA', 'lo-que-inventemos-en-2027')) === true
  )
  // Y que lo de siempre siga saliendo: si esto se volviera sombra, la app
  // dejaría de avisar de nada y tampoco daría error.
  comprobar('la señal normal de la app sigue siendo visible', esSombra(setup('X/Y', 'COMPRA', 'tendencia')) === false)
  comprobar('y una sin `tipo` también, que es como las escribe Swing', esSombra(setup('X/Y', 'COMPRA')) === false)
}

console.log('\n11. El vigía sigue anotando las reversiones tras separarlas de la app')
{
  // ⚠️ ESTA ES LA COMPROBACIÓN MÁS IMPORTANTE DEL ARCHIVO, y existe por un
  // fallo que estuvo a un renglón de pasar.
  //
  // El 2026-09-05 las reversiones se sacaron de `vista.setups` a una lista
  // propia (`setupsReversion`), porque al enseñarlas en la app se habrían
  // mezclado con las señales normales en la misma tabla. Pero el vigía leía
  // `vista.setups` a secas: con ese cambio habría dejado de anotarlas **sin
  // dar un solo error**. Seguiría corriendo, seguiría publicando, y el
  // historial de la reversión simplemente dejaría de crecer.
  //
  // Y ese historial es lo único de este proyecto que NO se puede recuperar:
  // un día que no se anota, se perdió. Ya lleva 12 operaciones resueltas
  // (6 ganadas, 6 perdidas, +117 pips) y es el número que decidirá si la
  // regla se enciende de verdad algún día.
  //
  // Se comprueba leyendo el archivo del vigía, no llamándolo: arrancarlo pide
  // internet y credenciales. Es tosco a propósito — lo que hay que garantizar
  // es que ese renglón no vuelva a quedarse con una sola lista.
  const fuente = readFileSync(new URL('./vigia.mjs', import.meta.url), 'utf8')
  const juntaLasDos =
    fuente.includes('vista.setups') && fuente.includes('vista.setupsReversion')
  comprobar('el vigía lee las DOS listas, no solo la de la app', juntaLasDos)

  // ⚠️ Y DESDE EL 2026-09-07 SON TRES. «Comprar la caída» también corre en la
  // sombra, y le pasa exactamente lo mismo: si el vigía deja de leer su lista,
  // su historial deja de crecer sin un solo error. Empieza de cero hoy, así que
  // cada día que no se anote es un día más de espera para poder juzgarla.
  comprobar(
    'y también la tercera, la de «comprar la caída»',
    fuente.includes('vista.setupsCaida')
  )
  comprobar(
    'y se la pide a derivarVista, que si no viene vacía',
    /incluirCaida:\s*true/.test(fuente)
  )

  // ⚠️ Y DESDE EL 2026-09-20 SON CUATRO. «Ruptura de estructura sola» se
  // genera FUERA de `derivarVista` —lee las velas crudas, como el banco de
  // pruebas— así que el renglón que hay que vigilar es otro, pero el peligro
  // es idéntico: si el vigía deja de sumarla, deja de anotarse sin un error.
  comprobar(
    'y la cuarta, la de «ruptura de estructura sola»',
    fuente.includes('setupsLSS(') && fuente.includes('...setupsRuptura')
  )

  // ⚠️ Y DESDE EL 2026-10-13 SON CINCO. «El toque de banda solo» (Bollinger a
  // secas) sí sale de `derivarVista` —le basta `serie20` y el RSI, que viajan
  // en el barrido publicado— así que el renglón a vigilar vuelve a ser una
  // lista de la vista. Mismo peligro: si el vigía deja de sumarla, deja de
  // anotarse sin un solo error, y arranca de CERO hoy.
  comprobar(
    'y la quinta, la de «el toque de banda solo»',
    fuente.includes('vista.setupsBollinger')
  )
  // Y la sexta, desde el 2026-12-07: los niveles razonables (las mismas entradas
  // que la app con el R/B entre 1:1 y 1:3). Mismo peligro.
  comprobar(
    'y la sexta, la de los niveles razonables',
    fuente.includes('vista.setupsRazonables')
  )
  comprobar(
    '…y se anota con `vara: razonable`, para que un cambio de niveles no se promedie sin querer',
    /tipo === 'razonable' \? \{ vara: 'razonable' \}/.test(fuente)
  )
  // Y que se genere con las velas crudas, no con el barrido publicado: ahí no
  // están los máximos ni los mínimos y la regla no se puede calcular.
  comprobar(
    'y se genera con `rangosPar`, que es donde están las velas completas',
    /setupsLSS\(\s*fechas,\s*rangosPar/.test(fuente)
  )

  // ⚠️⚠️ LA COMPROBACIÓN QUE PROTEGE LO IRRECUPERABLE.
  //
  // Una regla EN OBSERVACIÓN no puede tumbar el vigía. Si `setupsLSS` revienta
  // y nadie la captura, muere la corrida entera y el historial de la APP
  // —que no se puede reconstruir— pierde el día. Perder un día de un
  // experimento sin validar solo retrasa una decisión; los dos errores no
  // cuestan lo mismo.
  comprobar(
    'la regla en observación va dentro de un try: no puede tumbar el vigía',
    /try\s*\{[\s\S]{0,200}setupsLSS\(/.test(fuente)
  )
  // Y que el fallo se GRITE. Capturarlo en silencio sería el otro error: la
  // regla se pasaría meses sin anotarse y nadie lo notaría.
  comprobar(
    'y si falla, se imprime en el log en vez de callarse',
    /catch[\s\S]{0,400}console\.error[\s\S]{0,200}NO se anotó/.test(fuente)
  )
  comprobar(
    'y lo que compara no es `vista.setups` a secas',
    /compararConAnterior\(\s*(?!vista\.setups\s*,)/.test(fuente)
  )

  // Y que `derivarVista` de verdad las separe: si volvieran a `setups`, la
  // tabla del tablero las pintaría como señales normales.
  const calc = readFileSync(new URL('../src/lib/marketCalc.js', import.meta.url), 'utf8')
  comprobar('derivarVista devuelve `setupsReversion` como lista propia', calc.includes('setupsReversion'))
  comprobar('y `setupsCaida` como otra lista propia', calc.includes('setupsCaida'))
  comprobar('y `setupsBollinger` como la quinta', calc.includes('setupsBollinger'))

  // ⚠️ Y que NINGUNA de las dos de sombra se cuele en `setups`, que es lo que
  // pinta el tablero. Son reglas OPUESTAS a la de la app —una compra lo fuerte,
  // las otras lo débil— y mezclarlas en la misma tabla es justo lo que no puede
  // pasar. Ya estuvo a punto una vez.
  const setupsNormales = calc.match(/const setups = \[[\s\S]*?\n  \]/)
  comprobar(
    'y `setups` (lo que ve el tablero) NO incluye ninguna de las dos',
    !!setupsNormales && !/reversion|[Cc]aida/.test(setupsNormales[0])
  )
}

console.log('\n12. Los tres intentos del día son UNA corrida, y la duda se resuelve CORRIENDO')
{
  // El vigía lo intenta tres veces al día porque el reloj de GitHub se salta
  // corridas. Lo que se comprueba aquí es que el guardián no se pase de listo:
  // saltarse un intento de más cuesta un día de historial que no vuelve, y
  // correr de más cuesta 14 créditos de los 800 del día.
  const hoy = new Date('2026-09-07T18:40:41.039Z')

  comprobar(
    'ya corrió hoy → el segundo intento se salta',
    yaCorrioHoy({ actualizadoEl: '2026-09-07T15:52:00.000Z' }, hoy) === true
  )
  comprobar(
    'el mismo día en UTC aunque sea a otra hora: sigue siendo hoy',
    yaCorrioHoy({ actualizadoEl: '2026-09-07T00:00:00.000Z' }, hoy) === true
  )
  comprobar(
    'corrió AYER → hay que correr (es justo el caso del viernes que se perdió)',
    yaCorrioHoy({ actualizadoEl: '2026-09-04T18:33:00.000Z' }, hoy) === false
  )

  // ⚠️ El bloque que de verdad importa. Cada uno de estos es una forma de que
  // el estado no diga nada útil, y en todas la respuesta tiene que ser CORRER.
  // Si alguna devolviera `true`, un archivo raro dejaría al vigía mudo un día
  // entero sin un solo error en pantalla.
  comprobar('sin estado previo (primera corrida) → corre', yaCorrioHoy({ senales: [] }, hoy) === false)
  comprobar('estado sin la fecha dentro → corre', yaCorrioHoy({ actualizadoEl: null }, hoy) === false)
  comprobar('fecha ilegible → corre', yaCorrioHoy({ actualizadoEl: 'el martes' }, hoy) === false)
  comprobar('fecha que no es texto → corre', yaCorrioHoy({ actualizadoEl: 20260907 }, hoy) === false)
  comprobar('estado vacío del todo → corre', yaCorrioHoy(undefined, hoy) === false)

  // Y que `leerEstado` traiga de verdad el campo, porque el guardián lo lee de
  // ahí. Antes lo descartaba: sin esto, el guardián nunca se activaría y los
  // tres intentos harían el trabajo tres veces, gastando 42 créditos al día.
  escribir(ESTADO, JSON.stringify({ actualizadoEl: '2026-09-07T15:52:00.000Z', senales: ['EUR/USD|COMPRA|tendencia'] }, null, 2))
  const leido = leerEstado(ESTADO)
  comprobar('`leerEstado` conserva `actualizadoEl`', leido.actualizadoEl === '2026-09-07T15:52:00.000Z')
  comprobar('y sigue trayendo las señales de siempre', leido.senales.length === 1)
  comprobar('con lo leído del disco, el guardián se activa', yaCorrioHoy(leido, hoy) === true)

  // ⚠️ CAMBIÓ EL 2026-11-01, y la comprobación se actualiza en vez de borrarse.
  //
  // Antes el guardián se ponía SOLO cuando el disparo era `schedule`, para que
  // el botón sirviera siempre para recuperar un día saltado. Pero desde que el
  // reloj de Cloudflare pulsa este workflow —y pulsa por `workflow_dispatch`,
  // sin mandar inputs—, esa condición dejaba el pulso del reloj SIN GUARDIÁN:
  // un pulso de más anotaría señales nuevas con la misma fecha y partiría el
  // historial, que es lo único irrecuperable del proyecto.
  //
  // Ahora el guardián va puesto por defecto y la recuperación a mano se pide
  // con la casilla `forzar`, igual que en `publicar-barrido.yml`.
  const wf = readFileSync(new URL('../../.github/workflows/vigia.yml', import.meta.url), 'utf8')
  comprobar('el workflow tiene los tres intentos', (wf.match(/- cron:/g) || []).length === 3)
  comprobar(
    'el guardián va PUESTO por defecto, también para el pulso del reloj',
    /VIGIA_SOLO_SI_FALTA:\s*\$\{\{\s*inputs\.forzar\s*&&\s*'0'\s*\|\|\s*'1'\s*\}\}/.test(wf)
  )
  // La contraria, para que nadie lo devuelva sin querer al valor viejo.
  comprobar(
    'y YA NO depende de que el disparo sea `schedule`',
    !/VIGIA_SOLO_SI_FALTA:.*github\.event_name/.test(wf)
  )
  // ⚠️ Sin la casilla no habría forma de recuperar un día saltado: el guardián
  // se saltaría la corrida y no habría manera de decirle que corra igual.
  comprobar('y existe la casilla `forzar` para recuperar un día saltado', /^\s{6}forzar:$/m.test(wf))
  // Sin `concurrency` dos intentos retrasados podrían solaparse y anotar la
  // misma señal dos veces, que es peor que no anotarla.
  comprobar('y sigue habiendo `concurrency` para que no se solapen', /concurrency:/.test(wf))
}

console.log('\n13. Lo que una regla apunta ADEMÁS de los niveles llega al historial')
{
  // ⚠️ EL FALLO QUE ESTO VIGILA YA OCURRIÓ, y no dio error ni una vez.
  //
  // `lss-sombra.mjs` calcula `huboSweep` —si la ruptura de estructura vino
  // después de un barrido de liquidez, que es justo lo que midió PEOR en el
  // histórico— y su comentario dice que queda «anotado desde el primer día».
  // No era verdad: la línea que el vigía escribe en `senales.jsonl` ENUMERA
  // sus campos, así que el dato se calculaba y se tiraba en silencio.
  //
  // Se arregló el 2026-09-22 con cero señales `lss` anotadas, o sea sin perder
  // ninguna. Sin esta comprobación, el siguiente campo que traiga una regla
  // nueva se perdería igual y tampoco fallaría nada.
  const vigia = readFileSync(new URL('./vigia.mjs', import.meta.url), 'utf8')

  // Guarda: si algún día este bloque se mueve o se renombra, que la prueba no
  // se quede en verde sin haber mirado nada.
  comprobar(
    'el vigía sigue escribiendo una línea por señal en LOG_SENALES',
    /escribir\(\s*LOG_SENALES/.test(vigia)
  )

  for (const campo of ['huboSweep', 'evento']) {
    comprobar(
      `\`${campo}\` viaja de \`crudo\` a la línea del historial`,
      new RegExp(`\\.\\.\\.\\(c\\.${campo} !== undefined \\? \\{ ${campo}: c\\.${campo} \\}`).test(vigia)
    )
  }

  // ⚠️ Y que vaya CONDICIONADO, no a pelo. Escribirlo siempre metería
  // `"huboSweep": null` en las señales de la app y de las otras dos reglas de
  // sombra, que no tienen ese concepto — un campo vacío en una regla que no lo
  // usa se lee algún día como «no hubo barrido» en vez de «aquí no aplica».
  comprobar(
    'y va solo cuando existe, así las 81 líneas ya escritas se leen igual',
    !/^\s*huboSweep: c\.huboSweep,/m.test(vigia)
  )

  // Y que el dato exista de verdad al otro lado: si `lss-sombra` dejara de
  // ponerlo en `crudo`, el campo viajaría vacío para siempre y arriba no
  // fallaría nada.
  const sombra = readFileSync(new URL('./lib/lss-sombra.mjs', import.meta.url), 'utf8')
  comprobar(
    'y la regla de sombra lo sigue poniendo en `crudo`',
    /huboSweep: ultima\.huboSweep/.test(sombra)
  )
}

console.log('\n14. ⚠️ El guardián POR HORA, que usa el publicador del barrido')
// ────────────────────────────────────────────────────────────────────────
// `publicar-barrido.mjs` corre DOS VECES AL DÍA (11:20 y 19:20 UTC), así que
// `yaCorrioHoy` le sobraría la segunda: le diría que no publique. Lo que no
// puede es repetir la MISMA hora, y eso pasa porque hay dos relojes pulsando
// el botón — los crones de GitHub y el reloj de fuera en Cloudflare. Sin esto,
// cada publicación costaría 14 créditos dos veces: 56 al día en vez de 28.
{
  const ahora = new Date('2026-10-07T11:22:00.000Z')

  comprobar(
    'misma hora → NO publica (es el caso que ahorra los créditos)',
    yaCorrioEstaHora('2026-10-07T11:20:04.000Z', ahora) === true
  )
  comprobar(
    'la hora anterior → SÍ publica',
    yaCorrioEstaHora('2026-10-07T10:59:59.000Z', ahora) === false
  )
  comprobar(
    'la SEGUNDA publicación del día es otra hora → SÍ publica',
    yaCorrioEstaHora('2026-10-07T11:20:04.000Z', new Date('2026-10-07T19:20:00.000Z')) === false
  )
  comprobar(
    'ayer a la misma hora → SÍ publica',
    yaCorrioEstaHora('2026-10-06T11:20:04.000Z', ahora) === false
  )

  // ⚠️ LA ASIMETRÍA, que es la misma de `yaCorrioHoy` y `esSombra` y se
  // resuelve hacia el mismo lado: ante cualquier duda PUBLICA. Publicar de más
  // cuesta 14 créditos de los 800 y reescribe el mismo archivo; saltarse de más
  // deja la app con el barrido viejo, que es justo lo que esto viene a
  // arreglar.
  comprobar('sin marca (primera vez) → publica', yaCorrioEstaHora(null, ahora) === false)
  comprobar('marca indefinida → publica', yaCorrioEstaHora(undefined, ahora) === false)
  comprobar('marca que no es texto → publica', yaCorrioEstaHora(1760000000000, ahora) === false)
  comprobar('fecha ilegible → publica', yaCorrioEstaHora('ayer por la tarde', ahora) === false)
  comprobar('texto vacío → publica', yaCorrioEstaHora('', ahora) === false)

  // Y que NO sea `yaCorrioHoy` con otro nombre: el mismo dato tiene que dar
  // respuestas distintas en las dos, o el publicador solo publicaría una vez.
  const tarde = new Date('2026-10-07T19:20:00.000Z')
  comprobar(
    'a las 19:20, `yaCorrioHoy` diría que no y `yaCorrioEstaHora` que sí',
    yaCorrioHoy({ actualizadoEl: '2026-10-07T11:20:04.000Z' }, tarde) === true &&
      yaCorrioEstaHora('2026-10-07T11:20:04.000Z', tarde) === false
  )
}

console.log('\n14b. ⚠️ El publicador mira el guardián ANTES de pedir precios')
// Si lo mirara después, el ahorro sería cero: los 14 créditos ya estarían
// gastados. Se lee el guion como texto, que es la única forma de comprobar el
// ORDEN sin arrancarlo con red y llave.
{
  const guion = readFileSync(fileURLToPath(new URL('./publicar-barrido.mjs', import.meta.url)), 'utf8')
  const guarda = guion.indexOf('yaCorrioEstaHora(')
  const pide = guion.indexOf('await obtenerVelas(')

  comprobar('el publicador usa el guardián', guarda !== -1)
  comprobar('…y pide velas', pide !== -1)
  comprobar('el guardián va ANTES de gastar créditos', guarda !== -1 && pide !== -1 && guarda < pide)

  // ⚠️ El `'0' || '1'` del workflow: una cadena vacía es FALSA en las
  // expresiones de GitHub, así que con `''` marcar «forzar» no forzaría nada y
  // nadie se enteraría.
  const wf = readFileSync(fileURLToPath(new URL('../../.github/workflows/publicar-barrido.yml', import.meta.url)), 'utf8')
  comprobar(
    "el workflow pasa `inputs.forzar && '0' || '1'`, no `''`",
    /SOLO_SI_FALTA_LA_HORA:\s*\$\{\{\s*inputs\.forzar\s*&&\s*'0'\s*\|\|\s*'1'\s*\}\}/.test(wf)
  )
  // Y que lleve la llave, que es el aviso del 2026-09-03: un workflow nuevo que
  // llame a los guiones de velas sin el secreto falla sin explicación.
  comprobar('el workflow le pasa TWELVEDATA_KEY', /TWELVEDATA_KEY:\s*\$\{\{\s*secrets\.TWELVEDATA_KEY\s*\}\}/.test(wf))
  // ⚠️ Y que comparta `concurrency` con el vigía: los dos escriben el MISMO
  // archivo en la misma rama.
  comprobar('comparte el grupo de concurrencia `vigia`', /group:\s*vigia\b/.test(wf))
}

console.log('\n15. ⚠️ El sesgo del COT se ANOTA, con su fecha, y no enciende nada')
{
  const vigia = readFileSync(new URL('./vigia.mjs', import.meta.url), 'utf8')

  // ── La función pura ────────────────────────────────────────────────────
  const cot = {
    fecha: '2026-11-03',
    divisas: {
      EUR: { fondosPct: 12.345, f: '2026-11-03' },
      JPY: { fondosPct: -8.2, f: '2026-10-27' },
      CHF: { fondosPct: 4, f: '2026-11-03' },
    },
  }

  // EUR/USD: el dólar vale 0, así que el sesgo ES el neto del euro.
  const eurusd = anotacionCot(cot, 'EUR/USD')
  comprobar('EUR/USD: el sesgo es el neto del euro (el dólar vale 0)', eurusd?.cotSesgo === 12.35)
  comprobar('y lleva la fecha de su informe', eurusd?.cotFecha === '2026-11-03')

  // Un cruce resta los dos netos.
  const eurjpy = anotacionCot(cot, 'EUR/JPY')
  comprobar('EUR/JPY: resta los dos netos', Math.abs(eurjpy.cotSesgo - 20.55) < 1e-9)
  // ⚠️ Y la fecha es la del informe MÁS VIEJO de los dos, no la más nueva: es
  // la que dice de cuándo es de verdad la decisión.
  comprobar('y la fecha es la del informe MÁS VIEJO de los dos', eurjpy.cotFecha === '2026-10-27')

  // USD/JPY: el dólar delante, así que el sesgo cambia de signo respecto a
  // JPY/USD. Si esto saliera al revés, el registro mediría lo contrario de lo
  // que el banco de pruebas mide, y nada fallaría.
  comprobar('USD/JPY: el signo sale del orden del par', anotacionCot(cot, 'USD/JPY').cotSesgo === 8.2)

  // ⚠️ `null`, nunca 0, cuando falta una divisa. Un 0 diría «los dos lados
  // están igual de posicionados», que es una afirmación.
  comprobar('si falta una divisa no se anota nada (NO cero)', anotacionCot(cot, 'GBP/USD') === null)
  comprobar('con un par que no es un par, nada', anotacionCot(cot, 'EURUSD') === null)
  comprobar('sin COT, nada', anotacionCot(null, 'EUR/USD') === null)
  comprobar('con un COT sin `divisas`, nada', anotacionCot({ fecha: '2026-11-03' }, 'EUR/USD') === null)

  // ⚠️⚠️ LOS DOS CAMPOS VIAJAN JUNTOS O NINGUNO. Un sesgo sin fecha se lee
  // como de hoy, y el informe llega con días de retraso.
  const sinFecha = anotacionCot({ divisas: { EUR: { fondosPct: 5 } } }, 'EUR/USD')
  comprobar('un neto sin fecha de informe NO se anota', sinFecha === null)
  const sinPct = anotacionCot({ divisas: { EUR: { f: '2026-11-03' } } }, 'EUR/USD')
  comprobar('y una fecha sin neto tampoco', sinPct === null)
  for (const par of ['EUR/USD', 'EUR/JPY', 'USD/CHF', 'GBP/USD', 'EURUSD']) {
    const a = anotacionCot(cot, par)
    comprobar(
      `${par}: o están los dos campos o no está ninguno`,
      a === null || (Number.isFinite(a.cotSesgo) && typeof a.cotFecha === 'string')
    )
  }

  // ── El convenio vive en UN sitio ───────────────────────────────────────
  //
  // ⚠️ Si el histórico y el vigía tuvieran cada uno su copia de la resta, el
  // día que alguien cambiara el signo o metiera el índice del dólar, lo que el
  // vigía ANOTA y lo que el banco MIDE dirían cosas distintas sin que nada
  // fallara — con el listón juzgando a otra regla. Es el fallo del umbral de
  // fuerza copiado en nueve guiones.
  const historia = readFileSync(new URL('./lib/cot-historia.mjs', import.meta.url), 'utf8')
  comprobar('el histórico IMPORTA el convenio de `cot.js`', /sesgoDeNetos/.test(historia))
  comprobar(
    'y ya NO tiene su propia resta escrita',
    !/sesgo:\s*a\.pct\s*-\s*b\.pct/.test(historia)
  )
  // Y que las dos vías den el MISMO número sobre los mismos netos, que es la
  // propiedad que de verdad importa.
  comprobar(
    'las dos vías dan el mismo sesgo sobre los mismos netos',
    sesgoDeNetos(12.345, -8.2) === sesgoDeParPublicado(cot, 'EUR', 'JPY').sesgo
  )

  // ── Enchufado al vigía ─────────────────────────────────────────────────
  //
  // ⚠️ `anotacionCot` podría estar escrita, probada y sin que la llame nadie:
  // es exactamente lo que pasó con `soloSeguidos` el 2026-10-31, y lo encontró
  // Néstor eligiendo tres pares y viendo los catorce.
  comprobar('el vigía lee el COT publicado', /leerCotPublicado\(COT\)/.test(vigia))
  comprobar('y lo pone en la línea del historial', /\.\.\.\(anotacionCot\(cot, s\.name\) \?\? \{\}\)/.test(vigia))

  // ⚠️⚠️ Y QUE NO DECIDA NADA. El COT como filtro se midió DOS veces y
  // suspendió las dos; la segunda vuelta dejó un candidato que SOBREVIVE a sus
  // descartes, y sobrevivir no es aprobar. Si algún día alguien quiere
  // filtrar con esto, tiene que venir a borrar esta comprobación a mano.
  const trasAnotacion = vigia.slice(vigia.indexOf('leerCotPublicado(COT)'))
  comprobar(
    'el sesgo NO se usa para descartar ni ordenar señales',
    !/(cotSesgo|anotacionCot)[^\n]*\b(filter|sort|slice)\b/.test(trasAnotacion) &&
      !/\b(filter|sort)\([^)]*cotSesgo/.test(vigia)
  )
  comprobar(
    'y no toca a quién le suena el celular',
    !/(nuevasVisibles|avisos)[^\n]*cot(Sesgo|\b)/i.test(vigia)
  )

  // Que el aviso de «sin COT» exista: si esto saliera todos los días durante
  // meses, el registro se quedaría vacío sin que nadie lo notara.
  comprobar('avisa en el log si no hay COT publicado', /Sin COT publicado/.test(vigia))
  // ⚠️ Y que un COT viejo SE ANOTE IGUAL, con su fecha dentro. No anotarlo lo
  // perdería para siempre; anotarlo con su fecha deja que quien lo mida
  // después descarte la línea. De los dos errores, el caro es el primero.
  comprobar('un COT viejo se anota igual, avisando', /Se anota igual, con su fecha/.test(vigia))

  // ── El lector del archivo ──────────────────────────────────────────────
  const dir = mkdtempSync(join(tmpdir(), 'cot-'))
  const ruta = join(dir, 'cot.json')
  comprobar('sin archivo, el lector devuelve null', leerCotPublicado(ruta) === null)
  escribir(ruta, '{ roto')
  comprobar('con el archivo roto, null', leerCotPublicado(ruta) === null)
  escribir(ruta, JSON.stringify({ fecha: '2026-11-03' }))
  comprobar('sin `divisas`, null', leerCotPublicado(ruta) === null)
  escribir(ruta, JSON.stringify(cot))
  comprobar('y con un COT bueno lo devuelve', leerCotPublicado(ruta)?.divisas?.EUR?.fondosPct === 12.345)
}

console.log('\n16. ⚠️ Un intento que llega FUERA DE HORA no trabaja ni bloquea al bueno')
{
  // Los dos casos reales, con su hora exacta. Si alguno vuelve a trabajar, el
  // historial vuelve a anotar una vela que no es la del día.
  comprobar(
    'el cron de las 15:50 que llegó a las 00:18 UTC del día siguiente → NO trabaja (2026-11-10)',
    dentroDeVentana(new Date('2026-11-10T00:18:01Z')) === false
  )
  comprobar(
    'el que llegó a las 20:50 UTC, con la vela de mañana ya abierta → NO trabaja (2026-10-08)',
    dentroDeVentana(new Date('2026-10-08T20:50:00Z')) === false
  )
  comprobar('el pulso del reloj de las 15:20 UTC → trabaja', dentroDeVentana(new Date('2026-11-12T15:20:21Z')) === true)
  comprobar('el último cron, 16:50 UTC → trabaja', dentroDeVentana(new Date('2026-11-12T16:50:00Z')) === true)
  comprobar('la revisión diaria de las 17:40 UTC → trabaja', dentroDeVentana(new Date('2026-11-12T17:40:00Z')) === true)
  comprobar('los bordes: 18:59 dentro', dentroDeVentana(new Date('2026-11-12T18:59:59Z')) === true)
  comprobar('los bordes: 19:00 fuera', dentroDeVentana(new Date('2026-11-12T19:00:00Z')) === false)
  comprobar('los bordes: 14:59 fuera', dentroDeVentana(new Date('2026-11-12T14:59:59Z')) === false)

  // ⚠️ El límite de arriba no se puede estirar: la vela del día siguiente se
  // ha visto aparecer desde las 19:30 UTC.
  comprobar('la ventana cierra a las 19:00 UTC o antes', VENTANA_VIGIA_UTC.hasta <= 19)

  // ⚠️ Y que la ventana y los horarios no se separen. Si alguien mueve un cron
  // o el pulso del reloj fuera de la ventana, ese intento dejaría de trabajar
  // en silencio — el arreglo convertido en el fallo.
  const wf = readFileSync(new URL('../../.github/workflows/vigia.yml', import.meta.url), 'utf8')
  const horasCron = [...wf.matchAll(/- cron:\s*'(\d+)\s+(\d+)\s/g)].map((m) => Number(m[2]))
  comprobar('se leyeron los tres crones del workflow', horasCron.length === 3)
  comprobar(
    `los tres crones (${horasCron.join(', ')} UTC) caen dentro de la ventana`,
    horasCron.length > 0 && horasCron.every((h) => h >= VENTANA_VIGIA_UTC.desde && h < VENTANA_VIGIA_UTC.hasta)
  )
  const prog = PROGRAMAS.find((p) => p.repo === 'Nestor-forex' && p.wf === 'vigia.yml')
  comprobar('el reloj de fuera tiene su entrada para el vigía de Swing', Boolean(prog && Array.isArray(prog.pulsar)))
  const horasPulso = (prog?.pulsar || []).map((hhmm) => Number(hhmm.slice(0, 2)))
  comprobar(
    `y sus pulsos (${(prog?.pulsar || []).join(', ')} → minuto ${minutosDe(prog).join(', ')}) caen dentro de la ventana`,
    horasPulso.length > 0 && horasPulso.every((h) => h >= VENTANA_VIGIA_UTC.desde && h < VENTANA_VIGIA_UTC.hasta)
  )

  // ── La segunda defensa: la fecha de la vela ────────────────────────────
  comprobar('la vela de hoy → sí anota', velaDeOtroDia('2026-11-12', new Date('2026-11-12T15:20:00Z')) === false)
  comprobar(
    'la vela de MAÑANA (el caso del 2026-10-08) → no anota',
    velaDeOtroDia('2026-10-09', new Date('2026-10-08T20:50:00Z')) === true
  )
  comprobar('una vela de AYER → no anota', velaDeOtroDia('2026-11-11', new Date('2026-11-12T15:20:00Z')) === true)
  // Ante la duda, trabaja: saltarse por no saber es el error caro.
  comprobar('sin fecha → trabaja', velaDeOtroDia(undefined, new Date('2026-11-12T15:20:00Z')) === false)
  comprobar('fecha ilegible → trabaja', velaDeOtroDia('el martes', new Date('2026-11-12T15:20:00Z')) === false)

  // ── El ORDEN en el guion, leído como texto ─────────────────────────────
  // La ventana tiene que mirarse ANTES de pedir precios (si no, el ahorro y la
  // protección de la marca de «hoy» se pierden) y la fecha de la vela ANTES
  // del primer `escribir(` (si no, el historial ya estaría tocado).
  const vigia = readFileSync(new URL('./vigia.mjs', import.meta.url), 'utf8')
  const iVentana = vigia.indexOf('!dentroDeVentana(ahora)')
  const iVelas = vigia.indexOf('await obtenerVelas(')
  const iVela = vigia.indexOf('velaDeOtroDia(data.ultima, ahora)')
  const iEscribir = vigia.indexOf('escribir(')
  comprobar('el guion mira la ventana', iVentana > 0)
  comprobar('…ANTES de pedir precios', iVentana > 0 && iVelas > 0 && iVentana < iVelas)
  comprobar('el guion mira la fecha de la vela', iVela > 0)
  comprobar('…ANTES de escribir nada', iVela > 0 && iEscribir > 0 && iVela < iEscribir)
  // Y que solo se aplique a los intentos automáticos: «forzar» tiene que
  // poder recuperar un día a cualquier hora.
  comprobar(
    'la ventana solo se aplica a los intentos automáticos',
    /if \(automatico && !dentroDeVentana\(ahora\)\)/.test(vigia)
  )
}

console.log(fallos === 0 ? '\nTodas las comprobaciones pasaron.\n' : `\n${fallos} comprobación(es) fallaron.\n`)
process.exit(fallos === 0 ? 0 : 1)

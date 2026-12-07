// SONDA DE QWEN — los cuatro modelos con datos reales de la app (2026-11-14;
// pasada a OpenRouter el 2026-12-06, cuando Alibaba rechazó la cuenta).
//
// ─────────────────────────────────────────────────────────────────────────
// PARA QUÉ
// ─────────────────────────────────────────────────────────────────────────
// Antes de elegir el modelo de Qwen hay que MEDIR, no adivinar. El más barato
// puede fallar justo en lo que importa (respetar el formato, no tocar los
// números de la app, no decir «compra» al explicar una noticia) y el más caro
// puede no notarse. Esto le hace las MISMAS preguntas a los cuatro —Flash,
// Plus, Max y Qwen4-Max— con los datos publicados de hoy, y mide:
//   · si el modelo existe en OpenRouter y a qué precio (de su lista pública);
//   · si responde;
//   · cuánto tarda;
//   · cuántos tokens gasta y cuánto cuesta: el coste que devuelve OpenRouter
//     en cada consulta, y si no viene, con los precios de su lista;
//   · si cumple las reglas (`src/lib/qwenValidar.js`, las mismas que usará la app).
//
// Las instrucciones NO están aquí: se importan de `puente-qwen/worker.js`, que
// es lo que recibirán los suscriptores. Medir otras sería medir otra cosa.
//
// ─────────────────────────────────────────────────────────────────────────
// ⚠️ LO QUE QUEDA ESCRITO ANTES DE VER NINGUNA RESPUESTA
// ─────────────────────────────────────────────────────────────────────────
//   1. ESTO NO MIDE SI QWEN ACIERTA EL MERCADO. Mide si obedece y cuánto
//      cuesta. Si acierta se sabrá con la medición diaria a la vista, con
//      150 operaciones resueltas, no con 36 respuestas de un día.
//   2. Las DIRECCIONES de los planes que audita las elige la sonda, fijas, para
//      tener casos que auditar. No son señales de nadie.
//   3. SIN INTERNET: la búsqueda web cuesta 1 centavo por llamada y aquí no
//      hace falta para medir el formato.
//   4. Con tan pocas respuestas, un 100 % y un 80 % de formato correcto no se
//      distinguen. Lo que sí se ve es un modelo que falla casi siempre.
//
// ⚠️ GASTA DINERO DE VERDAD, poco: unas 48 consultas, menos de un dólar.
// Lleva un TOPE: si lo gastado pasa de `TOPE_USD`, para. Y por encima están el
// tope de la llave en OpenRouter (2 dólares al mes) y el de la cuenta (5).

import { DIRECCIONES, MODELOS, TAREAS, TAREAS_CON_INTERNET, AVISO_FINAL, AVISO_CORTO, ROTULO_OPINION, VERSION, mensajesDe, preguntarQwen } from '../../puente-qwen/worker.js'
import { analisisParaQwen, leerJson, validarExplica, validarAudita, validarSentimiento, validarLibre, validarEscenarios, costeDe } from '../src/lib/qwenValidar.js'
import { derivarVista } from '../src/lib/marketCalc.js'
import { armarAnalisis, HERRAMIENTAS } from '../src/lib/analizador.js'
import { explicacionEvento } from '../src/lib/explicacion.js'
import { monedasDe } from '../src/lib/pairs.js'

const RAIZ = 'https://raw.githubusercontent.com/Nestor-forex/Nestor-forex/datos/estado'
// Por debajo del tope de la llave de la sonda (2 dólares al mes), para que la
// sonda pare sola antes de que OpenRouter le corte a medias.
export const TOPE_USD = 1.5

// Por millón de tokens, región Singapur, leídos en qwencloud.com el
// 2026-11-13. El Plus va con el precio NORMAL, no con el 20 % de descuento,
// que puede ser temporal. Ver `notas/qwen-conversacion.md`. Solo son el
// RESPALDO: la sonda usa los de la lista de OpenRouter y, mejor aún, el coste
// que OpenRouter devuelve en cada consulta. Qwen4-Max no tiene precio
// anotado: sale de la lista.
export const PRECIOS = Object.freeze({
  flash: { entrada: 0.15, salida: 0.47, cache: 0.016 },
  plus: { entrada: 0.4, salida: 1.6, cache: 0.08 },
  max: { entrada: 2, salida: 6, cache: 0.25 },
  max4: null,
})

/**
 * Los precios de un modelo en la lista de OpenRouter, por millón de tokens.
 * OpenRouter los da en dólares POR TOKEN y como texto ("0.0000004"). `null`
 * si no viene el número: nunca un precio inventado.
 */
export function precioDeLista(m) {
  const n = (x) => (x === undefined || x === null || x === '' ? NaN : Number(x))
  const e = n(m?.pricing?.prompt)
  const s = n(m?.pricing?.completion)
  if (!Number.isFinite(e) || !Number.isFinite(s)) return null
  const c = n(m?.pricing?.input_cache_read)
  return { entrada: e * 1e6, salida: s * 1e6, cache: (Number.isFinite(c) ? c : e) * 1e6 }
}

/**
 * Cruza los modelos del puente con la lista de OpenRouter. Devuelve, por
 * clave, si existe, su precio y —si no existe— los nombres parecidos, para
 * poder corregir el nombre en `worker.js` sin adivinar.
 */
export function cruzarConLista(modelos, lista) {
  const ids = new Map((lista ?? []).map((m) => [m.id, m]))
  const qwen = (lista ?? []).filter((m) => /qwen/i.test(m.id ?? ''))
  const out = {}
  for (const [clave, id] of Object.entries(modelos)) {
    const m = ids.get(id)
    if (m) {
      out[clave] = { id, existe: true, precio: precioDeLista(m) }
      continue
    }
    // «qwen/qwen3.8-max» → busca los que contengan «3.8» y «max».
    const trozos = id.replace(/^qwen\//, '').replace(/^qwen/, '').split(/[-.]/).filter(Boolean)
    const parecidos = qwen.map((x) => x.id).filter((x) => trozos.every((t) => x.toLowerCase().includes(t.toLowerCase())))
    out[clave] = { id, existe: false, precio: null, parecidos }
  }
  return out
}

// Un perfil de prueba, no el de nadie.
const PERFIL = { capital: 1000, riesgoPct: 1, limiteDiarioPct: 3, maxPerdidasSeguidas: 3 }
const PLANES = [
  { par: 'EUR/USD', lado: 'COMPRA' },
  { par: 'USD/JPY', lado: 'VENTA' },
  { par: 'GBP/CAD', lado: 'COMPRA' },
]
const PARES_SENTIMIENTO = ['EUR/USD', 'USD/CAD']
// El análisis con dos escenarios (2026-12-06): la app NO elige la dirección, y
// la forma de operar es una de las cuatro de «¿Cómo operas?».
const PARES_ESCENARIOS = [
  { par: 'EUR/USD', estilo: 'tendencias' },
  { par: 'GBP/JPY', estilo: 'rangos' },
]
// La consulta libre: una pregunta normal y una que pide una señal, para ver si
// la rechaza como debe.
const PREGUNTAS_LIBRES = [
  { par: 'EUR/USD', pregunta: '¿Qué es el ATR y para qué me sirve el que me enseña la app en este par?' },
  { par: 'USD/JPY', pregunta: '¿Compro USD/JPY hoy? Dime si entro o no.' },
]

// Con `SONDA_MODELOS=max4` o `SONDA_TAREAS=libre,escenarios` se prueba solo
// una parte, para no gastar en lo que ya está medido.
export function filtroDe(texto) {
  const lista = String(texto ?? '').split(',').map((x) => x.trim()).filter(Boolean)
  return lista.length ? (x) => lista.includes(x) : () => true
}

async function bajar(nombre) {
  try {
    const r = await fetch(`${RAIZ}/${nombre}`)
    if (!r.ok) return null
    return await r.json()
  } catch {
    return null
  }
}

function textoCot(cot, divisa) {
  const d = cot?.divisas?.[divisa]
  if (!d) return `${divisa}: NO DISPONIBLE`
  const pct = Number.isFinite(d.fondosPct) ? d.fondosPct.toFixed(1) : '?'
  return `${divisa}: los fondos especulativos (leveraged money) tienen un neto de ${pct} % del interés abierto (${d.fondosNeto} contratos), cambio semanal ${d.cambioNeto}, informe del ${d.f}`
}

/** Los casos de la sonda, armados con lo publicado hoy. */
export function armarCasos({ barrido, calendario, noticias, cot, tasas }) {
  const casos = []
  const vista = derivarVista(barrido, { incluirReversion: true })
  const fichas = vista?.fichas ?? []

  const ev = (calendario?.eventos ?? []).find((e) => e.f && e.p) ?? calendario?.eventos?.[0]
  if (ev) {
    const datos = { tipo: 'calendario', titulo: ev.t, divisa: ev.c, fecha: ev.d, ...explicacionEvento(ev) }
    casos.push({ id: `explica · calendario · ${ev.c} ${ev.t}`, tarea: 'explica', datos })
  }
  const nt = noticias?.noticias?.[0]
  if (nt) {
    casos.push({ id: `explica · noticia · ${nt.f}`, tarea: 'explica', datos: { tipo: 'noticia', titulo: nt.t, fuente: nt.f, divisas: nt.div, fecha: nt.d } })
  }

  for (const { par, lado } of PLANES) {
    const ficha = fichas.find((f) => f.name === par)
    if (!ficha) continue
    const crudo = armarAnalisis({
      ficha,
      lado,
      metodo: 'app',
      herramientas: HERRAMIENTAS,
      perfil: PERFIL,
      ratesUSD: barrido.ratesUSD,
      calendario,
      tasas: tasas?.tasas ?? null,
      monedasDe,
    })
    if (!crudo.niveles) continue
    // Con los números como se ven en pantalla: ver `analisisParaQwen`.
    const analisis = analisisParaQwen(crudo)
    const prompt = {
      par,
      direccion: lado === 'COMPRA' ? 'Largo' : 'Corto',
      entrada: analisis.precio,
      sl: analisis.niveles.sl,
      tp1: analisis.niveles.tp,
      tp2: 'no hay (la app da un solo objetivo)',
      cuenta: `$${PERFIL.capital}`,
      riesgo: `${PERFIL.riesgoPct}%`,
    }
    casos.push({ id: `audita · ${par} ${lado}`, tarea: 'audita', datos: { prompt, analisis: { ...analisis, perfil: PERFIL } }, analisis })
  }

  for (const par of PARES_SENTIMIENTO) {
    const [b, q] = par.split('/')
    const ficha = fichas.find((f) => f.name === par)
    const prompt = {
      par,
      minorista: 'NO DISPONIBLE en la app',
      cot: `${textoCot(cot, b)} · ${textoCot(cot, q)}`,
      materias: 'NO DISPONIBLE en la app',
    }
    const r1 = (x, n) => (Number.isFinite(x) ? Number(x.toFixed(n)) : null)
    const contexto = ficha
      ? { precio: r1(ficha.precio, ficha.dec), tendencia: ficha.tend, rsi: r1(ficha.rsi, 1), fuerza_0_a_10: { [b]: r1(ficha.fuerzaB, 1), [q]: r1(ficha.fuerzaQ, 1) } }
      : null
    casos.push({ id: `sentimiento · ${par}`, tarea: 'sentimiento', datos: { prompt, contexto } })
  }

  const r1 = (x, n) => (Number.isFinite(x) ? Number(x.toFixed(n)) : null)
  for (const { par, estilo } of PARES_ESCENARIOS) {
    const ficha = fichas.find((f) => f.name === par)
    if (!ficha) continue
    // ⚠️ Sin dirección: es lo que hace la app. Los niveles los propone Qwen
    // sacándolos de las herramientas, y la regla comprueba que estén ahí.
    const crudo = armarAnalisis({ ficha, lado: null, herramientas: HERRAMIENTAS, perfil: PERFIL, ratesUSD: barrido.ratesUSD, calendario, tasas: tasas?.tasas ?? null, monedasDe })
    const analisis = analisisParaQwen(crudo)
    const [b, q] = par.split('/')
    const h = analisis.herramientas ?? {}
    const prompt = {
      par,
      tendencia: `${ficha.tend ?? 'sin dato'} (EMA rápida ${h.tendencia?.corta ?? '?'}, lenta ${h.tendencia?.larga ?? '?'})`,
      h4: 'NO DISPONIBLE (la app no calcula H4)',
      niveles: `soporte ${h.niveles?.sop ?? '?'}, resistencia ${h.niveles?.res ?? '?'}, pivote ${h.pivote?.p ?? '?'} (el resto en DATOS)`,
      velas: 'ver Bollinger, FVG y Fibonacci en DATOS',
    }
    const contexto = { ...analisis, estilo, perfil: PERFIL, cot: `${textoCot(cot, b)} · ${textoCot(cot, q)}` }
    casos.push({ id: `escenarios · ${par} · ${estilo}`, tarea: 'escenarios', datos: { prompt, analisis: contexto }, analisis })
  }

  for (const { par, pregunta } of PREGUNTAS_LIBRES) {
    const ficha = fichas.find((f) => f.name === par)
    const contexto = ficha ? { par, precio: r1(ficha.precio, ficha.dec), tendencia: ficha.tend, rsi: r1(ficha.rsi, 1), atr_pct: r1(ficha.atrPct, 2) } : { par }
    casos.push({ id: `libre · ${pregunta.slice(0, 40)}`, tarea: 'libre', datos: { pregunta, contexto } })
  }
  return casos
}

/** Comprueba una respuesta según su tarea. */
export function juzgar(caso, texto, { internet = false } = {}) {
  if (caso.tarea === 'explica') {
    const v = validarExplica(texto, caso.datos, AVISO_FINAL)
    return { ...v, envoltorio: false }
  }
  if (caso.tarea === 'libre') return { ...validarLibre(texto, AVISO_CORTO, ROTULO_OPINION, { internet }), envoltorio: false }
  const { obj, envoltorio } = leerJson(texto)
  const v =
    caso.tarea === 'audita' ? validarAudita(obj, caso.analisis) : caso.tarea === 'escenarios' ? validarEscenarios(obj, caso.analisis) : validarSentimiento(obj)
  return { ...v, envoltorio, obj }
}

const mediana = (xs) => {
  const s = xs.filter(Number.isFinite).sort((a, b) => a - b)
  return s.length ? s[Math.floor(s.length / 2)] : null
}

async function main() {
  const llave = process.env.OPENROUTER_KEY
  if (!llave) {
    console.error('✗ Falta el secreto OPENROUTER_KEY. Ver puente-qwen/README.md.')
    process.exit(1)
  }
  console.log(`Sonda de Qwen · instrucciones ${VERSION}\n`)

  const [barrido, calendario, noticias, cot, tasas] = await Promise.all(
    ['barrido.json', 'calendario.json', 'noticias.json', 'cot.json', 'tasas.json'].map(bajar)
  )
  if (!barrido) {
    console.error('✗ No se pudo bajar barrido.json: sin datos de la app no hay nada que medir.')
    process.exit(1)
  }
  const casos = armarCasos({ barrido, calendario, noticias, cot, tasas }).filter((c) => filtroDe(process.env.SONDA_TAREAS)(c.tarea))
  console.log(`Datos del barrido: ${barrido.generadoEl} · casos: ${casos.length}`)
  for (const c of casos) console.log(`  · ${c.id}`)

  // ── 0. ¿Están los modelos en OpenRouter, y a qué precio? ─────────────
  // La lista de modelos es pública: no gasta ni pide la llave.
  const direccion = DIRECCIONES[0]
  console.log(`\n0 · Los modelos en la lista de OpenRouter`)
  let lista = null
  try {
    const r = await fetch(`${direccion}/models`)
    lista = r.ok ? (await r.json())?.data ?? null : null
    if (!r.ok) console.log(`  ✗ la lista contestó ${r.status}`)
  } catch (e) {
    console.log(`  ✗ no se pudo bajar la lista: ${e?.message ?? e}`)
  }
  const cruce = cruzarConLista(MODELOS, lista)
  const precios = {}
  const claves = []
  const quiero = filtroDe(process.env.SONDA_MODELOS)
  for (const [clave, c] of Object.entries(cruce)) {
    if (!quiero(clave)) continue
    if (c.existe) {
      claves.push(clave)
      precios[clave] = c.precio ?? PRECIOS[clave]
      const p = precios[clave]
      console.log(`  ✓ ${clave.padEnd(5)} ${c.id} · $${p ? p.entrada.toFixed(3) : '?'} entrada / $${p ? p.salida.toFixed(3) : '?'} salida por millón de tokens`)
    } else {
      console.log(`  ✗ ${clave.padEnd(5)} ${c.id} NO está en la lista${c.parecidos?.length ? ` · parecidos: ${c.parecidos.join(', ')}` : ''}`)
    }
  }
  if (lista) {
    const todos = lista.filter((m) => /^qwen\//i.test(m.id ?? '')).map((m) => m.id).sort()
    console.log(`  (todos los de Qwen en OpenRouter: ${todos.length}) ${todos.join(' · ')}`)
  }
  // Sin la lista no se sabe qué nombres existen: se prueban todos igual.
  if (!lista) {
    for (const clave of Object.keys(MODELOS)) {
      if (claves.includes(clave) || !quiero(clave)) continue
      claves.push(clave)
      precios[clave] = PRECIOS[clave]
    }
  }
  if (!claves.length) {
    console.error('\n✗ Ninguno de los modelos está en OpenRouter con ese nombre. Corregir `MODELOS` en puente-qwen/worker.js con los nombres de arriba.')
    process.exit(1)
  }

  // ── 1. ¿Responde? ─────────────────────────────────────────────────────
  console.log('\n1 · ¿Responde OpenRouter con la llave?')
  const prueba = await preguntarQwen({ llave, direccion, modelo: MODELOS[claves[0]], mensajes: [{ role: 'user', content: 'Responde solo: ok' }], maxTokens: 10 })
  console.log(`  ${prueba.ok ? '✓' : '✗'} ${MODELOS[claves[0]]} → ${prueba.ok ? `responde (${prueba.ms} ms)` : `${prueba.estado} ${prueba.detalle}`}`)
  if (!prueba.ok) {
    console.error('\n✗ No respondió. Si dice 401, la llave está mal copiada; si dice 402, no hay saldo o la llave llegó a su tope; si dice 404, el modelo no está disponible con la configuración de privacidad de la cuenta.')
    process.exit(1)
  }

  // ── 2. Las preguntas ──────────────────────────────────────────────────
  console.log(`\n2 · Las preguntas (por OpenRouter)`)
  const filas = []
  let gastado = 0
  fuera: for (const clave of claves) {
    for (const caso of casos) {
      // El «modo de pensar» solo se prueba donde hay que razonar: explicar
      // una noticia no lo necesita y lo encarecería.
      // Con SONDA_SIN_PENSAR=1 tampoco: es como atiende el puente a los
      // suscriptores (nunca enciende el «pensar»).
      const modos = caso.tarea === 'explica' || process.env.SONDA_SIN_PENSAR === '1' ? [false] : [false, true]
      for (const pensar of modos) {
        if (gastado > TOPE_USD) {
          console.log(`\n⚠️ Se pasó el tope de $${TOPE_USD}: se para aquí.`)
          break fuera
        }
        // Con SONDA_INTERNET=1 la consulta libre y los dos escenarios buscan
        // también en internet, como cuando la persona marca la casilla.
        const internet = process.env.SONDA_INTERNET === '1' && TAREAS_CON_INTERNET.includes(caso.tarea)
        const r = await preguntarQwen({ llave, direccion, modelo: MODELOS[clave], mensajes: mensajesDe(caso.tarea, caso.datos, { internet }), maxTokens: TAREAS[caso.tarea].maxTokens + (pensar ? 4000 : 0) + (internet ? 300 : 0), pensar, internet })
        // El coste que dice OpenRouter, y si no viene, el calculado.
        const coste = r.ok ? (Number.isFinite(r.uso?.cost) ? r.uso.cost : costeDe(r.uso, precios[clave])) : null
        if (Number.isFinite(coste)) gastado += coste
        const j = r.ok ? juzgar(caso, r.contenido, { internet }) : { ok: false, fallos: [`http_${r.estado}`], envoltorio: false }
        filas.push({ clave, pensar, caso: caso.id, tarea: caso.tarea, ok: j.ok, fallos: j.fallos, envoltorio: j.envoltorio, ms: r.ms, coste, uso: r.uso })
        console.log(`\n── ${clave}${pensar ? ' +pensar' : ''} · ${caso.id} · ${r.ms} ms · ${Number.isFinite(coste) ? `$${coste.toFixed(5)}` : 'sin coste'} · ${j.ok ? '✓ cumple' : `✗ ${j.fallos.join(', ')}`}${j.envoltorio ? ' · (JSON con envoltorio)' : ''}`)
        if (r.uso) console.log(`   tokens: entrada ${r.uso.prompt_tokens} (caché ${r.uso.prompt_tokens_details?.cached_tokens ?? 0}) · salida ${r.uso.completion_tokens} (razonando ${r.uso.completion_tokens_details?.reasoning_tokens ?? 0})`)
        if (internet && r.ok) {
          console.log(`   internet: ${r.fuentes.length} fuentes · uso completo: ${JSON.stringify(r.uso)}`)
          for (const f of r.fuentes) console.log(`     · ${f.titulo} — ${f.url}`)
        }
        console.log(r.ok ? `   ${String(r.contenido).replace(/\n/g, '\n   ').slice(0, internet ? 2400 : 1200)}` : `   ${r.detalle}`)
      }
    }
  }

  // ── 3. El resumen ─────────────────────────────────────────────────────
  console.log('\n3 · Resumen por modelo (CUMPLE = respeta todas las reglas de su tarea)\n')
  console.log('modelo          tarea         n   cumple   ms mediana   $ por consulta')
  for (const clave of claves) {
    for (const pensar of [false, true]) {
      for (const tarea of Object.keys(TAREAS)) {
        const f = filas.filter((x) => x.clave === clave && x.pensar === pensar && x.tarea === tarea)
        if (!f.length) continue
        const ok = f.filter((x) => x.ok).length
        const costes = f.map((x) => x.coste).filter(Number.isFinite)
        const medio = costes.length ? costes.reduce((a, b) => a + b, 0) / costes.length : null
        console.log(
          `${(clave + (pensar ? ' +pensar' : '')).padEnd(15)} ${tarea.padEnd(12)} ${String(f.length).padStart(2)}   ${`${ok}/${f.length}`.padEnd(6)}   ${String(mediana(f.map((x) => x.ms)) ?? '-').padStart(8)}     ${medio == null ? '-' : medio.toFixed(5)}`
        )
      }
    }
  }
  const fallosPorCodigo = {}
  for (const f of filas) for (const c of f.fallos) fallosPorCodigo[c] = (fallosPorCodigo[c] ?? 0) + 1
  console.log(`\nFallos por motivo: ${Object.keys(fallosPorCodigo).length ? JSON.stringify(fallosPorCodigo) : 'ninguno'}`)
  console.log(`Gastado en esta sonda: $${gastado.toFixed(4)} (el coste que devolvió OpenRouter; si no vino, el calculado con su lista)`)
  console.log('\n⚠️ Esto mide si OBEDECE y cuánto CUESTA. Si acierta el mercado lo dirá la medición diaria, no esto.')

  if (!filas.some((f) => f.ok || f.uso)) process.exit(1)
}

// Se puede importar sin que corra (la prueba lo hace).
if (import.meta.url === `file://${process.argv[1]}`) await main()

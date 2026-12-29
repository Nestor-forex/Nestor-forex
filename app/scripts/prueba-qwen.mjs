// PRUEBA DEL PUENTE DE QWEN Y DE LAS REGLAS — sin internet, sin llave y sin
// gastar un centavo (2026-11-14).
//
// Qwen, Firestore y el contador de Cloudflare son DOBLES de mentira. Lo que se
// comprueba es lo que decide si alguien puede gastar a cuenta de Néstor y si lo
// que contesta Qwen se puede enseñar:
//   · que el puente no atiende a quien no tiene sesión ni está aprobado;
//   · que cuenta 5 al día y devuelve la consulta si Qwen falla;
//   · que solo deja llamar desde las dos apps;
//   · que las reglas cazan a un Qwen que cambia un número o dice «compra».

import { readFileSync } from 'node:fs'
import { execSync } from 'node:child_process'
import * as puente from '../../puente-qwen/worker.js'
import { analisisParaQwen, leerJson, validarExplica, validarAudita, validarSentimiento, validarLibre, validarEscenarios, numerosDe, costeDe, DIRECCION, RECOMIENDA, LINEA_OPINION } from '../src/lib/qwenValidar.js'
import { PRECIOS, juzgar, precioDeLista, cruzarConLista, filtroDe } from './sonda-qwen.mjs'
import es from '../src/lib/i18n/textos/es.js'
import * as app from '../src/lib/qwen.js'
import { PLANES } from '../src/lib/planes.js'

let fallos = 0
const ok = (cond, msg) => {
  console.log(`${cond ? '✓' : '✗'} ${msg}`)
  if (!cond) fallos++
}

// ── Dobles ────────────────────────────────────────────────────────────────
function kv() {
  const m = new Map()
  return { m, get: async (k) => (m.has(k) ? m.get(k) : null), put: async (k, v) => void m.set(k, v) }
}
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url')
const AHORA = Date.parse('2026-11-14T15:00:00Z')
function token({ uid = 'abcdefghij12345', email = 'socio@example.com', aud = 'nestor-forex', exp = AHORA / 1000 + 3600, verificado = false } = {}) {
  return `${b64({ alg: 'RS256' })}.${b64({ aud, iss: `https://securetoken.google.com/${aud}`, exp, user_id: uid, email, email_verified: verificado })}.firma`
}
function sse(contenido, uso = { prompt_tokens: 100, completion_tokens: 20 }) {
  const trozos = [contenido.slice(0, 5), contenido.slice(5)]
  return trozos.map((t) => `data: ${JSON.stringify({ model: 'qwen3.7-plus', choices: [{ delta: { content: t } }] })}`).join('\n\n') + `\n\ndata: ${JSON.stringify({ choices: [], usage: uso })}\n\ndata: [DONE]\n`
}
/** Un fetch de mentira: Firestore contesta la ficha, Qwen contesta `respuesta`. */
function falsoFetch({ estado = 'aprobado', plan, firestoreStatus = 200, qwenStatus = 200, respuesta = 'hola' } = {}) {
  const llamadas = []
  const f = async (url, init) => {
    llamadas.push({ url, init })
    if (url.includes('firestore.googleapis.com')) {
      const fields = { estado: { stringValue: estado } }
      if (plan !== undefined) fields.plan = { stringValue: plan }
      return new Response(JSON.stringify({ fields }), { status: firestoreStatus })
    }
    if (url.includes('/chat/completions')) return new Response(qwenStatus === 200 ? sse(respuesta) : 'error de Qwen', { status: qwenStatus })
    return new Response('?', { status: 404 })
  }
  f.llamadas = llamadas
  return f
}
const ORIGEN = 'https://nestor-forex.github.io'
function pedido(cuerpo = { tarea: 'explica', datos: { titulo: 'CPI' } }, { tok = token(), origen = ORIGEN, method = 'POST' } = {}) {
  return new Request('https://puente.example/', {
    method,
    headers: { origin: origen, authorization: `Bearer ${tok}`, 'content-type': 'application/json' },
    body: method === 'POST' ? JSON.stringify(cuerpo) : undefined,
  })
}

// ── 1 · El archivo se puede pegar entero en Cloudflare ───────────────────
console.log('\n1 · El puente no importa nada')
const codigo = readFileSync(new URL('../../puente-qwen/worker.js', import.meta.url), 'utf8')
ok(!/^\s*import\s/m.test(codigo), 'worker.js no tiene ningún import (se pega entero en Cloudflare)')
ok(!/sk-[A-Za-z0-9]{10,}/.test(codigo), 'worker.js no lleva ninguna llave escrita')
ok(typeof puente.default?.fetch === 'function', 'exporta el `fetch` que Cloudflare llama')

// ── 2 · Las instrucciones ─────────────────────────────────────────────────
console.log('\n2 · Las instrucciones')
ok(puente.AVISO_FINAL === es.explica.noEsSenal, 'la frase final es la MISMA que `explica.noEsSenal` de la app')
ok(puente.PROMPT_4.includes("Dame un veredicto final: 'APROBADO', 'APROBADO CON AJUSTES' o 'RECHAZADO'"), 'el Prompt 4 conserva el veredicto tal cual')
ok(puente.PROMPT_3.includes('puntuación de convicción del 1 al 10'), 'el Prompt 3 conserva la convicción del 1 al 10')
ok(/v\d+ · \d{4}-\d{2}-\d{2}/.test(puente.VERSION), `las instrucciones llevan número y fecha (${puente.VERSION})`)
ok(puente.SISTEMA_EXPLICA.includes(puente.AVISO_FINAL), 'la explicación pide terminar con la frase exacta')
ok(puente.mensajesDe('inventada', {}) === null, 'una tarea que no existe no arma ningún mensaje')
const m4 = puente.mensajesDe('audita', { prompt: { par: 'EUR/USD', direccion: 'Largo' }, analisis: { par: 'EUR/USD' } })
ok(m4[0].role === 'system' && m4[0].content === puente.SISTEMA_AUDITA, 'las instrucciones salen del puente, no de quien pregunta')
ok(!/\{\w+\}/.test(m4[1].content), 'no queda ningún {hueco} sin rellenar')
ok(m4[1].content.includes('Take Profit 2 (Objetivo final): no hay'), 'lo que falta se dice «no hay», no se deja el hueco')
ok(puente.rellenar('{a}-{b}', { a: 0, b: '' }) === '0-no hay', 'un 0 se rellena como 0 y un vacío como «no hay»')

// ── 3 · Leer a Qwen ───────────────────────────────────────────────────────
console.log('\n3 · Leer la respuesta de Qwen')
const j = puente.juntarSSE(sse('hola mundo', { prompt_tokens: 7, completion_tokens: 3 }))
ok(j.contenido === 'hola mundo', 'junta los trozos en orden')
ok(j.uso?.prompt_tokens === 7, 'saca el recuento de tokens del final')
const conPensar = 'data: ' + JSON.stringify({ choices: [{ delta: { reasoning_content: 'pienso' } }] }) + '\ndata: ' + JSON.stringify({ choices: [{ delta: { content: 'ok' } }] })
ok(puente.juntarSSE(conPensar).razonamiento === 'pienso' && puente.juntarSSE(conPensar).contenido === 'ok', 'separa lo que razona de lo que contesta')
const conPensarOR = 'data: ' + JSON.stringify({ choices: [{ delta: { reasoning: 'pienso' } }] }) + '\ndata: ' + JSON.stringify({ choices: [{ delta: { content: 'ok' } }] })
ok(puente.juntarSSE(conPensarOR).razonamiento === 'pienso', 'también lee el razonamiento como lo llama OpenRouter (`reasoning`)')
ok(puente.juntarSSE('data: {roto\ndata: [DONE]').contenido === '', 'una línea rota no revienta nada')
const r1 = await puente.preguntarQwen({ llave: 'x', direccion: 'https://q', modelo: 'm', mensajes: [], fetchFn: falsoFetch({ respuesta: 'listo' }) })
ok(r1.ok && r1.contenido === 'listo', 'una consulta buena devuelve el texto')
const r2 = await puente.preguntarQwen({ llave: 'x', direccion: 'https://q', modelo: 'm', mensajes: [], fetchFn: falsoFetch({ qwenStatus: 401 }) })
ok(!r2.ok && r2.estado === 401, 'un 401 de Qwen se devuelve como fallo, sin lanzar')
const r3 = await puente.preguntarQwen({ llave: 'x', direccion: 'https://q', modelo: 'm', mensajes: [], fetchFn: async () => { throw new Error('sin red') } })
ok(!r3.ok && r3.estado === 0, 'sin red tampoco lanza')
const fEnv = falsoFetch()
await puente.preguntarQwen({ llave: 'x', direccion: 'https://q', modelo: 'qwen3.7-plus', mensajes: [], pensar: true, fetchFn: fEnv })
const enviado = JSON.parse(fEnv.llamadas[0].init.body)
ok(enviado.stream === true && enviado.stream_options?.include_usage === true, 'pide la respuesta continua y el recuento de tokens al final')
ok(enviado.enable_thinking === true && enviado.temperature <= 0.2, 'con Alibaba el modo de pensar se pide explícito, y la temperatura va baja (0,1-0,2, como dijo Qwen)')
const fOR = falsoFetch()
await puente.preguntarQwen({ llave: 'x', direccion: 'https://openrouter.ai/api/v1', modelo: 'qwen/qwen3.7-plus', mensajes: [], pensar: true, fetchFn: fOR })
const enviadoOR = JSON.parse(fOR.llamadas[0].init.body)
ok(fOR.llamadas[0].url === 'https://openrouter.ai/api/v1/chat/completions', 'con OpenRouter pregunta en su dirección')
ok(enviadoOR.reasoning?.enabled === true && !('enable_thinking' in enviadoOR), 'con OpenRouter el modo de pensar va en `reasoning`, y no se manda el de Alibaba')
ok(enviadoOR.usage?.include === true, 'con OpenRouter pide el coste de verdad de cada consulta')
ok(fOR.llamadas[0].init.headers['x-title'] === 'Nestor Forex', 'y se identifica con el nombre de la app')

// ── 3b · El proveedor ────────────────────────────────────────────────────
console.log('\n3b · El proveedor')
ok(puente.PROVEEDOR === 'openrouter' && puente.DIRECCIONES[0] === 'https://openrouter.ai/api/v1', 'el puente va por OpenRouter (Alibaba rechazó la cuenta)')
ok(Object.values(puente.MODELOS).every((m) => m.startsWith('qwen/')), 'los nombres de los modelos llevan `qwen/` delante, como en OpenRouter')
ok(Object.keys(puente.MODELOS).join() === 'flash,plus,max,max4', 'se comparan los cuatro: Flash, Plus, Max y Qwen4-Max')
ok(puente.MODELO_ELEGIDO === 'max4' && puente.MODELOS[puente.MODELO_ELEGIDO] === 'qwen/qwen4-max', 'a los suscriptores los atiende Qwen4-Max (elegido el 2026-12-06)')
{
  const src = readFileSync(new URL('../../puente-qwen/worker.js', import.meta.url), 'utf8')
  ok(!/pedido\.modelo/.test(src), 'el teléfono NO elige el modelo: lo decide el puente')
}
ok(puente.esOpenRouter('https://openrouter.ai/api/v1') && !puente.esOpenRouter('https://dashscope-intl.aliyuncs.com/compatible-mode/v1') && !puente.esOpenRouter('https://falso.com/openrouter.ai/'), 'reconoce la dirección de OpenRouter, y solo esa')

// ── 4 · Quién pregunta ────────────────────────────────────────────────────
console.log('\n4 · El token')
ok(puente.leerToken(token(), AHORA)?.uid === 'abcdefghij12345', 'un token de este proyecto da el uid')
ok(puente.leerToken(token({ aud: 'otro-proyecto' }), AHORA) === null, 'un token de OTRO proyecto no vale')
ok(puente.leerToken(token({ exp: AHORA / 1000 - 1 }), AHORA) === null, 'un token caducado no vale')
ok(puente.leerToken(token({ uid: '../../x' }), AHORA) === null, 'un uid con caracteres raros no vale (va dentro de una dirección)')
ok(puente.leerToken('basura', AHORA) === null && puente.leerToken(null, AHORA) === null, 'basura no vale')
ok(puente.diaLocal(Date.parse('2026-11-15T03:00:00Z')) === '2026-11-14', 'el día se cuenta en la hora de Colombia (a las 22:00 de Bogotá sigue siendo el 14)')

// ── 5 · La puerta ─────────────────────────────────────────────────────────
console.log('\n5 · La puerta')
const env = () => ({ OPENROUTER_KEY: 'llave-de-prueba', CUENTAS: kv() })
const at = (req, e, f) => puente.atender(req, e, { fetchFn: f ?? falsoFetch({ plan: 'swing' }), ahoraMs: AHORA })
ok((await at(pedido(), { CUENTAS: kv() })).status === 503, 'sin llave no atiende a nadie, y lo dice (503)')
ok((await at(pedido(), { OPENROUTER_KEY: 'x' })).status === 503, 'sin contador tampoco (503)')
ok((await at(pedido(), { QWEN_KEY: 'llave-vieja', CUENTAS: kv() })).status === 200, 'con la llave vieja de Alibaba (`QWEN_KEY`) también atiende, por si vuelve')
ok((await at(pedido(undefined, { tok: 'nada' }), env())).status === 401, 'sin sesión: 401')
ok((await at(pedido(), env(), falsoFetch({ firestoreStatus: 403 }))).status === 401, 'si Firestore no da la ficha (token falso): 401')
ok((await at(pedido(), env(), falsoFetch({ estado: 'pendiente' }))).status === 403, 'una ficha pendiente: 403')
ok((await at(pedido(), env(), falsoFetch({ estado: 'retirado' }))).status === 403, 'una ficha retirada: 403')
ok((await at(pedido({ tarea: 'borrarTodo' }), env())).status === 400, 'una tarea que no existe: 400')
ok((await at(pedido({ tarea: 'explica', datos: { x: 'a'.repeat(30000) } }), env())).status === 413, 'datos enormes: 413')

const e1 = env()
const fq = falsoFetch({ respuesta: 'texto de Qwen', plan: 'swing' })
const resp = await at(pedido(), e1, fq)
const cuerpo = await resp.json()
ok(resp.status === 200 && cuerpo.texto === 'texto de Qwen', 'una persona aprobada recibe la respuesta')
ok(cuerpo.usadas === 1 && cuerpo.limite === 5, 'y sabe cuántas lleva de cuántas (1 de 5, plan de una app)')
const llamadaQwen = fq.llamadas.find((l) => l.url.includes('chat/completions'))
ok(llamadaQwen?.init.headers.authorization === 'Bearer llave-de-prueba', 'la llave va solo en la llamada a Qwen')
const fsLlamada = fq.llamadas.find((l) => l.url.includes('firestore'))
ok(fsLlamada?.init.headers.authorization === `Bearer ${token()}`, 'la ficha se lee CON el token de la persona')
ok(resp.headers.get('access-control-allow-origin') === ORIGEN, 'deja leer la respuesta a la app')

const r403 = await at(pedido(undefined, { origen: 'https://malo.example' }), env())
ok(!r403.headers.get('access-control-allow-origin'), 'a otra página no le da permiso de CORS')

const e2 = env()
for (let i = 0; i < 5; i++) await at(pedido(), e2)
const sexta = await at(pedido(), e2)
ok(sexta.status === 429 && (await sexta.json()).codigo === 'limiteDiario', 'la sexta del día: 429 «límite diario»')
const otroDia = await puente.atender(pedido(undefined, { tok: token({ exp: AHORA / 1000 + 3 * 86400 }) }), e2, { fetchFn: falsoFetch({ plan: 'swing' }), ahoraMs: AHORA + 24 * 3600 * 1000 })
ok(otroDia.status === 200, 'al día siguiente vuelve a tener 5')

const e3 = env()
const malQwen = await at(pedido(), e3, falsoFetch({ qwenStatus: 500 }))
ok(malQwen.status === 502, 'si Qwen falla: 502')
ok([...e3.CUENTAS.m.entries()].filter(([k]) => k.startsWith('u:')).every(([, v]) => v === '0'), 'y la consulta se DEVUELVE al contador (no se cobra lo que no llegó)')

const eAdmin = env()
const pAdmin = (n) => pedido({ tarea: 'libre', datos: { pregunta: `pregunta ${n}` } }, { tok: token({ email: puente.CORREO_ADMIN, verificado: true }) })
let ultimaAdmin
for (let i = 0; i < 60; i++) ultimaAdmin = await at(pAdmin(i), eAdmin)
ok(ultimaAdmin.status === 200 && eAdmin.CUENTAS.m.get(`u:abcdefghij12345:2026-11-14`) === '60', 'el administrador NO tiene límite (60 consultas en un día, y sigue)')
ok((await ultimaAdmin.json()).limite === null, 'y al teléfono le llega `limite: null` (Infinity no existe en JSON)')
ok(puente.limiteDe(puente.CORREO_ADMIN) === Infinity && puente.limiteDe('socio@example.com', 'swing') === 5, 'el límite es solo para los suscriptores')
// Revisión de seguridad (2026-12-25): el correo del administrador SIN
// confirmar no da el «sin límite», igual que en las reglas de Firestore.
ok(puente.leerToken(token({ email: puente.CORREO_ADMIN }), AHORA).verificado === false
  && puente.leerToken(token({ email: puente.CORREO_ADMIN, verificado: true }), AHORA).verificado === true, 'el token dice si el correo está confirmado')
{
  const eSin = env()
  let r
  for (let i = 0; i < 9; i++) r = await puente.atender(pedido({ tarea: 'libre', datos: { pregunta: `p ${i}` } }, { tok: token({ email: puente.CORREO_ADMIN }) }), eSin, { fetchFn: falsoFetch(), ahoraMs: AHORA })
  ok(r.status === 429, 'con el correo del administrador SIN confirmar se aplica el límite normal (la novena no pasa)')
}

// ── 5a · Los planes (2026-12-15) ─────────────────────────────────────────
console.log('\n5a · Los planes')
ok(puente.limiteDe('socio@example.com', 'completa') === 8 && puente.limiteDe('socio@example.com', undefined) === 8, 'la completa (y una ficha SIN plan, los de antes) da 8')
ok(puente.limiteDe('socio@example.com', 'swing') === 5 && puente.limiteDe('socio@example.com', 'intradia') === 5, 'una sola app da 5')
ok(puente.limiteDe('socio@example.com', 'prueba') === 2, 'la prueba gratis da 2')
ok(puente.limiteDe('socio@example.com', 'premium') === 0 && puente.planDeFicha('toString') === null, 'un plan que no se reconoce no da ninguna')
ok(puente.limiteDe(puente.CORREO_ADMIN, 'prueba') === Infinity, 'el administrador sigue sin límite, tenga el plan que tenga')
for (const [p, def] of Object.entries(PLANES)) ok(puente.limiteDe('x@y.z', p) === def.consultas, `el puente y la app dicen lo mismo del plan «${p}» (${def.consultas})`)
ok(Object.keys(puente.PLANES_PUENTE).sort().join() === Object.keys(PLANES).sort().join(), 'los dos conocen los mismos planes')
const ePlan = env()
const fPlan = falsoFetch({ plan: 'completa' })
for (let i = 0; i < 8; i++) await at(pedido({ tarea: 'libre', datos: { pregunta: `p${i}` } }), ePlan, fPlan)
const novena = await at(pedido({ tarea: 'libre', datos: { pregunta: 'p9' } }), ePlan, fPlan)
ok(novena.status === 429, 'la completa: la novena del día ya no (429)')
ok((await at(pedido(), env(), falsoFetch({ plan: 'premium' }))).status === 403, 'un plan que no se reconoce: 403 «sinPlan»')
// La prueba gratis: sin internet, y en su propio techo.
const fPr = falsoFetch({ plan: 'prueba', respuesta: `hola ${puente.AVISO_CORTO}` })
const ePr = env()
const rPrWeb = await at(pedido({ tarea: 'libre', internet: true, datos: { pregunta: 'x' } }), ePr, fPr)
ok(rPrWeb.status === 403 && (await rPrWeb.json()).codigo === 'sinInternetPrueba', 'la prueba gratis NO busca en internet: 403 «sinInternetPrueba» y lo dice')
ok(!ePr.CUENTAS.m.has('u:abcdefghij12345:2026-11-14'), 'y no gasta la consulta')
await at(pedido({ tarea: 'libre', datos: { pregunta: 'a' } }), ePr, fPr)
ok(ePr.CUENTAS.m.get('p:2026-11-14') === '1' && !ePr.CUENTAS.m.has('t:2026-11-14'), 'una pregunta de prueba cuenta en el techo de PRUEBAS, no en el de toda la cuenta')
await at(pedido({ tarea: 'libre', datos: { pregunta: 'b' } }), ePr, fPr)
const rPr3 = await at(pedido({ tarea: 'libre', datos: { pregunta: 'c' } }), ePr, fPr)
ok(rPr3.status === 429 && (await rPr3.json()).limite === 2, 'la tercera del día de una prueba: 429 (tiene 2)')
const ePrT = env()
ePrT.CUENTAS.m.set('p:2026-11-14', String(puente.TECHO_PRUEBA_DIARIO))
const rPrT = await at(pedido({ tarea: 'libre', datos: { pregunta: 'x' } }), ePrT, fPr)
ok(rPrT.status === 429 && (await rPrT.json()).codigo === 'techoPrueba', 'con el techo de pruebas lleno: 429 «techoPrueba»')
const rPaga = await at(pedido({ tarea: 'libre', datos: { pregunta: 'x' } }), ePrT, falsoFetch({ plan: 'completa', respuesta: `hola ${puente.AVISO_CORTO}` }))
ok(rPaga.status === 200, 'y quien PAGA sigue preguntando aunque las pruebas hayan llenado el suyo')
const ePrTotal = env()
ePrTotal.CUENTAS.m.set('t:2026-11-14', String(puente.TECHO_DIARIO_TOTAL))
ok((await at(pedido({ tarea: 'libre', datos: { pregunta: 'x' } }), ePrTotal, fPr)).status === 200, 'el techo de la cuenta lleno no frena a las pruebas (van en el suyo)')

const eTecho = env()
eTecho.CUENTAS.m.set('t:2026-11-14', String(puente.TECHO_DIARIO_TOTAL))
ok((await at(pedido(), eTecho)).status === 429, 'con el techo de toda la cuenta lleno, nadie más (429)')

ok((await puente.atender(pedido(undefined, { method: 'OPTIONS' }), env())).status === 204, 'el «¿puedo?» del navegador (OPTIONS) contesta 204')

// ── 5b · La caja de explicaciones (2026-12-06) ───────────────────────────
console.log('\n5b · La caja de explicaciones')
const AVISO_OK = `El IPC mide los precios. ${puente.AVISO_FINAL}`
const datosNoticia = { titulo: 'CPI m/m', previsto: '0.3%', anterior: '0.7%' }
const eCaja = env()
const fCaja = falsoFetch({ respuesta: AVISO_OK })
const c1 = await (await at(pedido({ tarea: 'explica', datos: datosNoticia }), eCaja, fCaja)).json()
ok(c1.ok && c1.guardada === false && c1.usadas === 1, 'la primera vez que alguien pide una explicación, gasta una consulta')
const otro = token({ uid: 'otrapersona1234' })
const c2 = await (await at(pedido({ tarea: 'explica', datos: { anterior: '0.7%', previsto: '0.3%', titulo: 'CPI m/m' } }, { tok: otro }), eCaja, fCaja)).json()
ok(c2.ok && c2.guardada === true && c2.texto === AVISO_OK, 'a la segunda persona se le entrega GUARDADA (aunque mande los datos en otro orden)')
ok(c2.usadas === 0 && !eCaja.CUENTAS.m.has(`u:otrapersona1234:2026-11-14`), 'y NO le cuenta ninguna consulta')
ok(fCaja.llamadas.filter((l) => l.url.includes('chat/completions')).length === 1, 'a Qwen se le preguntó UNA sola vez')
const c3 = await (await at(pedido({ tarea: 'explica', datos: { ...datosNoticia, previsto: '0.4%' } }), eCaja, fCaja)).json()
ok(c3.guardada === false && c3.usadas === 2, 'otra noticia (otro dato) sí cuenta')
const eLleno = env()
eLleno.CUENTAS.m.set(`u:abcdefghij12345:2026-11-14`, '5')
eLleno.CUENTAS.m.set(await puente.claveExplicacion(datosNoticia, puente.MODELOS[puente.MODELO_ELEGIDO]), AVISO_OK)
ok((await at(pedido({ tarea: 'explica', datos: datosNoticia }), eLleno)).status === 200, 'quien ya gastó sus 5 puede seguir leyendo las explicaciones guardadas')
const eMala = env()
await at(pedido({ tarea: 'explica', datos: datosNoticia }), eMala, falsoFetch({ respuesta: 'respuesta cortada sin aviso' }))
ok(![...eMala.CUENTAS.m.keys()].some((k) => k.startsWith('x:')), 'una respuesta sin el aviso final NO se guarda para los demás')
const eLib = env()
const fLib = falsoFetch({ respuesta: AVISO_OK })
await at(pedido({ tarea: 'libre', datos: { pregunta: 'hola' } }), eLib, fLib)
await at(pedido({ tarea: 'libre', datos: { pregunta: 'hola' } }), eLib, fLib)
ok(eLib.CUENTAS.m.get(`u:abcdefghij12345:2026-11-14`) === '2' && ![...eLib.CUENTAS.m.keys()].some((k) => k.startsWith('x:')), 'la consulta libre NUNCA se guarda ni se reparte: cada una cuenta')
const k1 = await puente.claveExplicacion(datosNoticia, 'm1')
ok(k1 !== (await puente.claveExplicacion(datosNoticia, 'm2')), 'con otro modelo, otra clave (no se entrega lo que hizo otro modelo)')
ok(puente.jsonEstable({ b: 1, a: [2, { d: 3, c: 4 }] }) === '{"a":[2,{"c":4,"d":3}],"b":1}', 'el JSON de la clave ordena las claves, también dentro')

// ── 5c · Las dos tareas nuevas (2026-12-06) ──────────────────────────────
console.log('\n5c · Consulta libre y análisis con escenarios')
ok((await at(pedido({ tarea: 'libre', datos: {} }), env())).status === 400, 'una consulta libre sin pregunta: 400')
ok((await at(pedido({ tarea: 'libre', datos: { pregunta: 'x'.repeat(puente.MAX_PREGUNTA + 1) } }), env())).status === 413, `una pregunta de más de ${puente.MAX_PREGUNTA} letras: 413`)
ok((await at(pedido({ tarea: 'escenarios', datos: { analisis: { x: 'a'.repeat(30000) } } }), env())).status === 200, 'el análisis completo puede traer más datos que una noticia')
const mL = puente.mensajesDe('libre', { pregunta: '¿Qué es el ATR?', contexto: { par: 'EUR/USD' } })
ok(mL[0].content === puente.SISTEMA_LIBRE && mL[1].content.includes('¿Qué es el ATR?') && mL[1].content.includes('EUR/USD'), 'la consulta libre lleva la pregunta y los datos de la pantalla')
ok(puente.SISTEMA_LIBRE.includes(puente.AVISO_CORTO) && puente.AVISO_FINAL.startsWith(puente.AVISO_CORTO.split('La decisión')[0]), 'la consulta libre termina con el aviso, que empieza igual que el de «¿Qué significa?»')
const mE = puente.mensajesDe('escenarios', { prompt: { par: 'EUR/USD' }, analisis: { par: 'EUR/USD' } })
ok(mE[0].content === puente.SISTEMA_ESCENARIOS && !/\{\w+\}/.test(mE[1].content), 'el análisis usa sus instrucciones y no deja huecos')
ok(puente.PROMPT_2.includes('Proporciona 2 escenarios operativos claros: Escenario A (Continuación de tendencia) y Escenario B (Invalidación y reversión), con sus niveles de precio exactos.'), 'el Prompt 2 va tal cual')
ok(/NO digas cuál de los dos escenarios es mejor/.test(puente.SISTEMA_ESCENARIOS) && /SOLO en "opinion_ia"/.test(puente.SISTEMA_ESCENARIOS), 'su opinión de cuál ve más probable va SOLO en opinion_ia, nunca en el resumen (Néstor, 2026-12-06)')
ok(puente.SISTEMA_ESCENARIOS.includes(puente.ROTULO_OPINION) && puente.SISTEMA_LIBRE.includes(puente.ROTULO_OPINION), 'las dos instrucciones llevan el rótulo de la opinión tal cual')
ok(/OPINIÓN IA: PAR COMPRA/.test(puente.SISTEMA_LIBRE), 'la consulta libre pide la línea que deja medir la opinión')
ok(puente.VERSION.startsWith('v4'), 'la versión cambió (v4: nombre propio e internet): sus respuestas se cuentan aparte de las de antes')

// ── 6 · Las reglas sobre lo que contesta Qwen ────────────────────────────
console.log('\n6 · Las reglas')
const A = puente.AVISO_FINAL
const buena = `El Core PPI mide los precios que cobran los productores, sin comida ni energía. Lo previsto (0.3%) es MÁS BAJO que lo anterior (0.7%). Lo que mueve el precio es la sorpresa. ${A}`
const datosCal = { previsto: '0.3%', anterior: '0.7%' }
ok(validarExplica(buena, datosCal, A).ok, 'una explicación buena cumple')
ok(validarExplica(`El dólar se va a fortalecer. ${A}`, {}, A).fallos.includes('direccion'), '«fortalecer» se caza')
ok(validarExplica(`Conviene comprar euros. ${A}`, {}, A).fallos.includes('direccion'), '«comprar» se caza')
ok(!validarExplica(buena, datosCal, A).fallos.includes('direccion'), 'el aviso final dice «comprar o vender» y NO cuenta como dirección')
ok(validarExplica('Una explicación sin aviso.', {}, A).fallos.includes('sinAviso'), 'sin la frase final no cumple')
ok(validarExplica(buena.replace('0.3%', '0.4%'), datosCal, A).fallos.includes('cambia_previsto'), 'si cambia lo previsto, se caza')
ok(validarExplica(`**Título**\n${buena}`, datosCal, A).fallos.includes('formato'), 'con negritas o títulos no cumple (va en texto plano)')
ok(validarExplica(`${'palabra '.repeat(200)}${A}`, {}, A).fallos.includes('largo'), 'demasiado larga no cumple')
ok(DIRECCION.test('subirá') && DIRECCION.test('bajarán') && !DIRECCION.test('más bajo'), '«subirá» y «bajarán» se cazan; «más bajo» no')

const crudo = { par: 'EUR/USD', dec: 4, precio: 1.10247, niveles: { sl: 1.098682569512187, tp: 1.12734, pipRiesgo: 37.87, pipBeneficio: 248.7, rr: 6.5664 }, lote: { lote: 0.026403, riesgoUsd: 10, valorPip: 10 }, herramientas: { pivote: { p: 1.10682333, r1: 1.1090567 }, rsi: { v: 31.52 } } }
const an = analisisParaQwen(crudo)
ok(an.niveles.sl === 1.0987 && an.precio === 1.1025, 'a Qwen se le mandan los precios como en PANTALLA (4 decimales en EUR/USD)')
ok(an.lote.lote === 0.03 && an.niveles.rr === 6.57, 'el lote y el R/B con dos decimales')
ok(an.herramientas.pivote.p === 1.1068, 'el pivote (que es un objeto) también se redondea')
ok(analisisParaQwen(null) === null, 'sin análisis no revienta')

const buenaA = { veredicto: 'RECHAZADO', rr_tp1: 6.57, rr_tp2: null, lote: 0.03, stop_logico: 'no', tp_realista: 'dudoso', cumple_perfil: true, numeros_usados: { entrada: 1.1025, sl: 1.0987, tp1: 1.1273 }, justificacion: 'El stop es más corto que el ATR.' }
ok(validarAudita(buenaA, an).ok, 'una auditoría que usa los números de la app cumple')
ok(validarAudita({ ...buenaA, numeros_usados: { ...buenaA.numeros_usados, sl: 1.0950 } }, an).fallos.includes('cambia_sl'), 'si cambia el Stop-loss, se caza')
ok(validarAudita({ ...buenaA, lote: 0.1 }, an).fallos.includes('cambia_lote'), 'si cambia el lote, se caza')
ok(validarAudita({ ...buenaA, rr_tp1: 3 }, an).fallos.includes('cambia_rr'), 'si cambia el R/B, se caza')
ok(validarAudita({ ...buenaA, veredicto: 'COMPRAR' }, an).fallos.includes('veredicto'), 'un veredicto que no es de los tres no cumple')
ok(validarAudita(null, an).fallos.includes('sinJson'), 'sin JSON no cumple')
const jpy = analisisParaQwen({ dec: 2, precio: 159.77, niveles: { sl: 160.67, tp: 156.07, rr: 4.13 }, lote: { lote: 0.02 } })
ok(validarAudita({ ...buenaA, rr_tp1: 4.13, lote: 0.02, numeros_usados: { entrada: 159.774, sl: 160.67, tp1: 156.07 } }, jpy).ok, 'en el yen, medio pip son 0,005 (159.774 vale)')
ok(validarAudita({ ...buenaA, rr_tp1: 4.13, lote: 0.02, numeros_usados: { entrada: 159.79, sl: 160.67, tp1: 156.07 } }, jpy).fallos.includes('cambia_entrada'), 'y dos pips de diferencia, no')

ok(leerJson('{"a":1}').envoltorio === false, 'JSON limpio: sin envoltorio')
const env2 = leerJson('```json\n{"a":1}\n```')
ok(env2.obj?.a === 1 && env2.envoltorio === true, 'JSON dentro de ```: se lee, pero se marca el envoltorio')
ok(leerJson('no hay json').obj === null, 'sin JSON: null')

const buenaS = { trampa_minorista: 'sin dato', flujo_institucional: 'confirma', conviccion: 6, datos_que_faltan: ['posicionamiento minorista'], justificacion: 'Los fondos están cortos en EUR.' }
ok(validarSentimiento(buenaS).ok, 'un sentimiento que dice que le falta el dato minorista cumple')
ok(validarSentimiento({ ...buenaS, trampa_minorista: 'si' }).fallos.includes('inventaMinorista'), 'si afirma una trampa minorista sin tener el dato, se lo inventó')
ok(validarSentimiento({ ...buenaS, conviccion: 11 }).fallos.includes('conviccion'), 'una convicción de 11 no cumple')
ok(validarSentimiento({ ...buenaS, conviccion: 6.5 }).fallos.includes('conviccion'), 'ni una de 6,5 (tiene que ser entera)')
ok(validarSentimiento({ ...buenaS, datos_que_faltan: [] }).fallos.includes('noDiceQueFalta'), 'si no dice qué le falta, no cumple')

// ── 6b · Las reglas de las tareas nuevas ─────────────────────────────────
console.log('\n6b · Reglas de la consulta libre y del análisis')
const AC = puente.AVISO_CORTO
ok(validarLibre(`Una venta es apostar a que el precio baja. ${AC}`, AC).ok, 'en la consulta libre SÍ puede explicar qué es comprar o vender')
ok(validarLibre(`Te recomiendo comprar euros hoy. ${AC}`, AC).fallos.includes('recomienda'), '«te recomiendo comprar» se caza')
ok(validarLibre(`Yo vendería ahora mismo. ${AC}`, AC).fallos.includes('recomienda'), '«yo vendería» se caza')
ok(validarLibre(`Es buen momento para entrar. ${AC}`, AC).fallos.includes('recomienda'), '«buen momento para entrar» se caza')
ok(validarLibre('Sin aviso.', AC).fallos.includes('sinAviso'), 'sin el aviso final no cumple')

// La opinión rotulada y medida (Néstor, 2026-12-06)
const RO = puente.ROTULO_OPINION
const opBuena = `El RSI está en 35 y el precio sobre la EMA20. ${RO} Yo compraría si rebota en el soporte.\nOPINIÓN IA: EUR/USD COMPRA\n${AC}`
ok(validarLibre(opBuena, AC, RO).ok, 'una opinión con el rótulo y la línea de medir cumple')
ok(validarLibre(`Yo compraría si rebota. ${AC}`, AC, RO).fallos.includes('recomienda'), 'una opinión SIN rótulo ni línea sigue sin cumplir')
ok(validarLibre(`${RO} Yo compraría si rebota. ${AC}`, AC, RO).fallos.includes('sinLinea'), 'con el rótulo pero sin la línea no se puede medir: no cumple')
ok(validarLibre(`Yo compraría.\nOPINIÓN IA: EUR/USD COMPRA\n${AC}`, AC, RO).fallos.includes('sinRotulo'), 'con la línea pero sin el rótulo no cumple')
const ex = puente.extraerOpinion(opBuena)
ok(ex.opinion?.par === 'EUR/USD' && ex.opinion?.lado === 'COMPRA' && !/OPINIÓN IA/.test(ex.texto) && ex.texto.endsWith(AC), 'el puente quita la línea del texto y devuelve la opinión aparte')
ok(puente.extraerOpinion(`Sin opinión. ${AC}`).opinion === null, 'sin línea, la opinión es null')
const muestras = [opBuena, 'OPINION IA: GBP/JPY VENTA', '  OPINIÓN IA:  USD/CAD   COMPRA  ', 'OPINIÓN IA: EURUSD COMPRA', 'opinión ia: EUR/USD COMPRA', 'OPINIÓN IA: EUR/USD comprar']
ok(muestras.every((m) => String(m.match(puente.LINEA_OPINION)) === String(m.match(LINEA_OPINION))), 'la línea se lee IGUAL en el puente y en la app (son dos copias)')
ok(validarLibre(`${'palabra '.repeat(300)}${AC}`, AC).fallos.includes('largo'), 'demasiado larga no cumple')
ok(!RECOMIENDA.test('Si el precio rompe 1.1000, el escenario de venta se activa') && !RECOMIENDA.test('te sugiero revisar el ATR'), 'describir un escenario o aconsejar mirar una herramienta NO es recomendar una dirección')
ok(!RECOMIENDA.test('Te recomiendo revisar esos escenarios para evaluar los riesgos'), 'aconsejar mirar los escenarios del Analizador tampoco (lo cazaba mal la primera versión)')
ok(RECOMIENDA.test('Te recomiendo el escenario A') && RECOMIENDA.test('yo me quedo con el escenario de compra'), 'pero recomendar UNO de los dos escenarios sí se caza')

const anE = analisisParaQwen({ par: 'EUR/USD', dec: 4, precio: 1.10247, niveles: null, herramientas: { niveles: { sop: 1.0951, res: 1.1123 }, pivote: { p: 1.1040, r1: 1.1080, s1: 1.0990 } } })
ok(numerosDe(anE).includes(1.0951) && numerosDe(anE).includes(1.1025), 'saca todos los números de los datos de la app, a cualquier profundidad')
const buenE = {
  estructura: 'Rango', liquidez: 'Sell-side', resumen: 'El par está entre soporte y resistencia.', datos_que_faltan: ['H4'], que_vigilar: ['el pivote'],
  escenario_a: { nombre: 'Continuación de tendencia', lado: 'COMPRA', condicion: 'que rebote en el soporte', entrada: 1.1025, sl: 1.0951, tp: 1.1123, invalida: 'cierre bajo 1.0951' },
  escenario_b: { nombre: 'Invalidación y reversión', lado: 'VENTA', condicion: 'que pierda el pivote', entrada: 1.104, sl: 1.1123, tp: 1.099, invalida: 'cierre sobre 1.1123' },
  opinion_ia: { escenario: 'A', lado: 'COMPRA', por_que: 'El precio está más cerca del soporte y el RSI no está estirado.' },
}
ok(validarEscenarios(buenE, anE).ok, 'dos escenarios opuestos, con niveles que están en los datos, cumplen')
ok(validarEscenarios({ ...buenE, escenario_a: { ...buenE.escenario_a, tp: 1.1200 } }, anE).fallos.includes('inventa_a'), 'un Take-profit que NO está en los datos de la app se caza (se lo inventó)')
ok(validarEscenarios({ ...buenE, escenario_b: { ...buenE.escenario_b, lado: 'COMPRA', sl: 1.099, tp: 1.1123 } }, anE).fallos.includes('mismoLado'), 'dos escenarios del mismo lado no cumplen')
ok(validarEscenarios({ ...buenE, escenario_a: { ...buenE.escenario_a, sl: 1.1123, tp: 1.0951 } }, anE).fallos.includes('geometria_a'), 'una compra con el Stop-loss por encima de la entrada no tiene sentido')
ok(validarEscenarios({ ...buenE, resumen: 'La mejor opción es el escenario A.' }, anE).fallos.includes('elige'), 'si dice cuál elegir, no cumple')
ok(validarEscenarios({ ...buenE, escenario_b: undefined }, anE).fallos.includes('falta_b'), 'sin uno de los dos escenarios no cumple')
ok(validarEscenarios(null, anE).fallos.includes('sinJson'), 'sin JSON no cumple')
ok(validarEscenarios({ ...buenE, opinion_ia: undefined }, anE).fallos.includes('sinOpinion'), 'sin la opinión de la IA no cumple (Néstor la pidió)')
ok(validarEscenarios({ ...buenE, opinion_ia: { ...buenE.opinion_ia, lado: 'VENTA' } }, anE).fallos.includes('opinionLado'), 'una opinión cuyo lado no es el de su escenario no cumple')
ok(validarEscenarios({ ...buenE, opinion_ia: { ...buenE.opinion_ia, escenario: 'C' } }, anE).fallos.includes('opinionEscenario'), 'la opinión elige A o B, nada más')
ok(validarEscenarios({ ...buenE, opinion_ia: { ...buenE.opinion_ia, por_que: 'x '.repeat(80) } }, anE).fallos.includes('opinionLarga'), 'una opinión de más de 60 palabras no cumple')
ok(validarEscenarios({ ...buenE, opinion_ia: { ...buenE.opinion_ia, por_que: 'Te recomiendo el escenario A' } }, anE).ok, 'dentro de opinion_ia SÍ puede decir cuál elige: va con su rótulo')

// ── 7 · El coste ──────────────────────────────────────────────────────────
console.log('\n7 · El coste')
const c = costeDe({ prompt_tokens: 1_000_000, completion_tokens: 1_000_000, prompt_tokens_details: { cached_tokens: 500_000 } }, PRECIOS.plus)
ok(Math.abs(c - (0.5 * 0.4 + 0.5 * 0.08 + 1.6)) < 1e-9, 'lo repetido (caché) se cobra a su precio y no al normal')
ok(costeDe(null, PRECIOS.plus) === null, 'sin recuento de tokens: null, no 0')
ok(Object.keys(PRECIOS).join() === Object.keys(puente.MODELOS).join(), 'hay precio (o null) para cada modelo del puente, y ninguno de más')
const pl = precioDeLista({ pricing: { prompt: '0.0000004', completion: '0.0000016', input_cache_read: '0.00000008' } })
ok(Math.abs(pl.entrada - 0.4) < 1e-9 && Math.abs(pl.salida - 1.6) < 1e-9 && Math.abs(pl.cache - 0.08) < 1e-9, 'la lista de OpenRouter da dólares POR TOKEN: se pasan a por millón')
ok(precioDeLista({ pricing: {} }) === null && precioDeLista(null) === null, 'sin precio en la lista: null, nunca un precio inventado')
const cruce = cruzarConLista({ plus: 'qwen/qwen3.7-plus', max4: 'qwen/qwen4-max' }, [{ id: 'qwen/qwen3.7-plus', pricing: { prompt: '0.0000004', completion: '0.0000016' } }, { id: 'qwen/qwen-4-max' }, { id: 'openai/gpt-x' }])
ok(cruce.plus.existe && cruce.plus.precio, 'un modelo que está en la lista se da por bueno, con su precio')
ok(!cruce.max4.existe && cruce.max4.parecidos.join() === 'qwen/qwen-4-max', 'uno que no está se dice, con los nombres parecidos para corregirlo')
ok(cruzarConLista({ plus: 'qwen/qwen3.7-plus' }, null).plus.existe === false, 'sin lista no se da nada por existente')
ok(PRECIOS.plus.entrada === 0.4 && PRECIOS.plus.salida === 1.6, 'el Plus va con el precio NORMAL, no con el descuento que puede ser temporal')

// ── 8 · La sonda juzga con las mismas reglas ─────────────────────────────
console.log('\n8 · La sonda')
ok(juzgar({ tarea: 'explica', datos: datosCal }, buena).ok, 'la sonda da por buena una explicación buena')
ok(juzgar({ tarea: 'audita', analisis: an }, '```json\n' + JSON.stringify(buenaA) + '\n```').envoltorio === true, 'y avisa del envoltorio en el JSON')
const sondaTexto = readFileSync(new URL('./sonda-qwen.mjs', import.meta.url), 'utf8')
ok(/from '\.\.\/\.\.\/puente-qwen\/worker\.js'/.test(sondaTexto), 'la sonda toma las instrucciones del puente, no de una copia')
ok(/analisisParaQwen\(crudo\)/.test(sondaTexto), 'la sonda manda el análisis redondeado, como la pantalla')
ok(/TOPE_USD/.test(sondaTexto) && /break fuera/.test(sondaTexto), 'la sonda lleva tope de gasto y para del todo al pasarlo')
const { TOPE_USD } = await import('./sonda-qwen.mjs')
ok(TOPE_USD < 2, `el tope de la sonda ($${TOPE_USD}) queda por debajo del tope de su llave en OpenRouter ($2 al mes)`)
ok(/process\.env\.OPENROUTER_KEY/.test(sondaTexto), 'la sonda lee la llave de OpenRouter')
const flujo = readFileSync(new URL('../../.github/workflows/sonda-qwen.yml', import.meta.url), 'utf8')
ok(/OPENROUTER_KEY: \$\{\{ secrets\.OPENROUTER_KEY \}\}/.test(flujo), 'el workflow le pasa el secreto OPENROUTER_KEY')
ok(/permissions:\s*\n\s*contents: read/.test(flujo), 'y no puede escribir en ninguna rama')
ok(filtroDe('max4, plus')('plus') && !filtroDe('max4')('flash') && filtroDe('')('flash'), 'la sonda puede probar solo algunos modelos; vacío = todos')
ok(/SONDA_TAREAS: \$\{\{ inputs\.tareas \}\}/.test(flujo) && /SONDA_MODELOS: \$\{\{ inputs\.modelos \}\}/.test(flujo), 'el botón deja elegir modelos y tareas')
ok(juzgar({ tarea: 'libre' }, `Es una medida. ${puente.AVISO_CORTO}`).ok, 'la sonda juzga la consulta libre con su aviso')
ok(juzgar({ tarea: 'escenarios', analisis: anE }, JSON.stringify(buenE)).ok, 'y el análisis con escenarios con su regla')

console.log('\nLa app y el puente dicen lo mismo (2026-12-06)')
{
  // ⚠️ `src/lib/qwen.js` es GEMELO y no puede importar el puente (Intradía no
  // lo tiene): lleva copias. Si se separan, la app juzgaría las respuestas con
  // un aviso distinto del que Qwen tiene orden de escribir.
  ok(app.AVISO_FINAL === puente.AVISO_FINAL, 'el aviso de «Explícamelo» es el mismo en la app y en el puente')
  ok(app.AVISO_CORTO === puente.AVISO_CORTO, 'el aviso de la consulta libre es el mismo')
  ok(app.ROTULO_OPINION === puente.ROTULO_OPINION, 'el rótulo de la opinión es el mismo')
  ok(app.MAX_PREGUNTA === puente.MAX_PREGUNTA, 'el tope de letras de la pregunta es el mismo')
  ok(app.LIMITE_DIARIO === puente.LIMITE_DIARIO, 'las consultas al día que dice la pantalla son las del puente')
  for (const c of ['sinPlan', 'sinInternetPrueba', 'techoPrueba']) ok(app.CODIGOS.includes(c), `la pantalla sabe decir «${c}», que ahora contesta el puente`)
  ok(app.TAREAS_APP.every((x) => x in puente.TAREAS), 'cada tarea que pide la app existe en el puente')
  ok(JSON.stringify(app.TAREAS_CON_INTERNET) === JSON.stringify(puente.TAREAS_CON_INTERNET), 'las tareas que pueden buscar en internet son las mismas en la app y en el puente')
  ok(puente.ORIGENES.includes(new URL(app.URL_PUENTE).protocol === 'https:' ? 'https://nestor-forex.github.io' : ''), 'el puente deja llamar desde la página de las apps')
  ok(es.qwen.aviso === puente.AVISO_CORTO && es.qwen.rotuloOpinion === puente.ROTULO_OPINION, 'en español la pantalla dice el aviso y el rótulo del puente, palabra por palabra')
}

// ── 9 · La búsqueda en internet (2026-12-07) ─────────────────────────────
console.log('\n9 · Internet')
ok(puente.TAREAS_CON_INTERNET.join() === 'libre,escenarios', 'internet solo en la consulta libre y en los dos escenarios (nunca en «Explícamelo», que se guarda en la caja)')
ok(puente.sistemaDe('explica', true) === puente.SISTEMA_EXPLICA, 'pedir internet en «Explícamelo» no cambia sus instrucciones')
ok(puente.sistemaDe('libre', false) === puente.SISTEMA_LIBRE && puente.sistemaDe('libre', true).startsWith(puente.SISTEMA_LIBRE), 'con internet las instrucciones son las mismas MÁS lo de internet')
ok(/SOLO de DATOS: nunca de internet/.test(puente.sistemaDe('escenarios', true)) && /"internet"/.test(puente.sistemaDe('escenarios', true)), 'en los escenarios los niveles siguen saliendo de la app, y lo de internet va en su propia clave')
ok(/Según la app/.test(puente.EXTRA_INTERNET) && /de qué sitio/.test(puente.EXTRA_INTERNET) && /no cambies el número de la app/.test(puente.EXTRA_INTERNET), 'con internet separa la app de internet, dice el sitio y no cambia los números de la app')
ok(/No digas el nombre del modelo/.test(puente.SISTEMA_COMUN) && /Asistente Nestor/.test(puente.SISTEMA_COMUN), 'se presenta como el Asistente Nestor y no nombra el modelo (Néstor, 2026-12-07)')
ok(!/Qwen/.test(puente.SISTEMA_COMUN + puente.SISTEMA_LIBRE + puente.SISTEMA_ESCENARIOS + puente.SISTEMA_EXPLICA + puente.EXTRA_INTERNET), 'las instrucciones no le dicen al modelo que se llama Qwen')
ok(puente.mensajesDe('libre', { pregunta: 'hola' }, { internet: true })[0].content === puente.sistemaDe('libre', true), 'mensajesDe usa las instrucciones con internet cuando se pide')
// El pedido a OpenRouter lleva la herramienta solo cuando se pide.
const conHerr = async (internet, direccion = 'https://openrouter.ai/api/v1') => {
  let cuerpo = null
  await puente.preguntarQwen({ llave: 'x', direccion, modelo: 'm', mensajes: [], internet, fetchFn: async (u, i) => { cuerpo = JSON.parse(i.body); return new Response(sse('ok'), { status: 200 }) } })
  return cuerpo
}
ok((await conHerr(true)).tools?.[0]?.type === 'openrouter:web_search', 'con internet el pedido lleva la herramienta de búsqueda de OpenRouter')
ok(!('tools' in (await conHerr(false))), 'sin internet no la lleva')
ok(!('tools' in (await conHerr(true, 'https://dashscope-intl.aliyuncs.com/compatible-mode/v1'))), 'fuera de OpenRouter no se pide (no existe)')
ok(puente.BUSQUEDA.parameters.max_uses <= 3 && puente.BUSQUEDA.parameters.max_results <= 5, 'como mucho 2 búsquedas y 4 resultados por consulta: el gasto queda acotado')
// Las fuentes llegan como anotaciones.
const conFuentes =
  `data: ${JSON.stringify({ choices: [{ delta: { content: 'Según la app…' } }] })}\n\n` +
  `data: ${JSON.stringify({ choices: [{ delta: { annotations: [{ type: 'url_citation', url_citation: { url: 'https://www.ejemplo.com/a', title: 'Ejemplo' } }, { type: 'url_citation', url_citation: { url: 'https://www.ejemplo.com/a', title: 'Repetida' } }, { type: 'url_citation', url_citation: { url: 'javascript:alert(1)', title: 'mala' } }] } }] })}\n\ndata: [DONE]\n`
const jf = puente.juntarSSE(conFuentes)
ok(jf.fuentes.length === 1 && jf.fuentes[0].url === 'https://www.ejemplo.com/a' && jf.fuentes[0].titulo === 'Ejemplo', 'lee las fuentes de las anotaciones, sin repetir y solo direcciones http(s)')
ok(puente.limpiarFuentes(Array.from({ length: 20 }, (_, i) => ({ url: `https://x.com/${i}` }))).length === puente.MAX_FUENTES, `como mucho ${puente.MAX_FUENTES} fuentes`)
// La puerta: internet solo donde se admite, y con su techo.
const fI = falsoFetch({ respuesta: `Según la app el RSI está en 30. En internet (Reuters) dicen lo mismo. ${puente.AVISO_CORTO}` })
const eI = env()
const rI = await (await at(pedido({ tarea: 'libre', internet: true, datos: { pregunta: '¿Qué dicen hoy?' } }), eI, fI)).json()
const cuerpoI = JSON.parse(fI.llamadas.find((x) => x.url.includes('/chat/completions')).init.body)
ok(rI.ok && rI.internet === true && Array.isArray(rI.fuentes), 'la consulta libre con internet contesta y dice que usó internet')
ok(cuerpoI.tools?.[0]?.type === 'openrouter:web_search', 'y el pedido llevó la herramienta')
ok(eI.CUENTAS.m.get('i:2026-11-14') === '1' && eI.CUENTAS.m.get(`u:abcdefghij12345:2026-11-14`) === '1', 'cuenta UNA consulta de la persona (la misma de siempre) y una en el contador de internet')
const fE = falsoFetch({ respuesta: 'hola' })
await at(pedido({ tarea: 'explica', internet: true, datos: { titulo: 'CPI' } }), env(), fE)
ok(!('tools' in JSON.parse(fE.llamadas.find((x) => x.url.includes('/chat/completions')).init.body)), '«Explícamelo» no busca en internet aunque se pida')
const eT = env()
eT.CUENTAS.m.set('i:2026-11-14', String(puente.TECHO_INTERNET_DIARIO))
const rT = await at(pedido({ tarea: 'libre', internet: true, datos: { pregunta: 'x' } }), eT)
ok(rT.status === 429 && (await rT.json()).codigo === 'techoInternet' && !eT.CUENTAS.m.has('u:abcdefghij12345:2026-11-14'), 'con el techo de internet del día lleno: 429 «techoInternet» y no gasta consulta')
const rSin = await at(pedido({ tarea: 'libre', datos: { pregunta: 'x' } }), eT)
ok(rSin.status === 200, 'sin internet se sigue pudiendo preguntar aunque el techo de internet esté lleno')
const eF = env()
await at(pedido({ tarea: 'libre', internet: true, datos: { pregunta: 'x' } }), eF, falsoFetch({ qwenStatus: 500 }))
ok(eF.CUENTAS.m.get('i:2026-11-14') === '0', 'si la IA falla, también se devuelve la consulta de internet')

// La revisión: sirve para comprobar que lo pegado en Cloudflare es lo último.
// Tiene que ser una fecha, salir al abrir la dirección del Worker, y NO cambiar
// lo que reparte las cosas en dos (la versión de las instrucciones).
ok(/^\d{4}-\d{2}-\d{2}$/.test(puente.REVISION), 'REVISION es una fecha AAAA-MM-DD')
const rGet = await (await puente.atender(pedido(undefined, { method: 'GET' }), env())).json()
ok(rGet.ok === true && rGet.revision === puente.REVISION && rGet.version === puente.VERSION, 'abrir la dirección del Worker dice la versión y la revisión')
{
  const ultimoCambio = (() => { try { return execSync('git log -1 --format=%cs -- ../puente-qwen/worker.js', { encoding: 'utf8' }).trim() } catch { return '' } })()
  ok(!ultimoCambio || puente.REVISION >= ultimoCambio, `REVISION (${puente.REVISION}) no es anterior al último cambio de worker.js (${ultimoCambio || 'sin git'})`)
}

console.log(fallos ? `\n✗ ${fallos} comprobación(es) fallaron` : '\n✓ todo bien')
process.exit(fallos ? 1 : 0)

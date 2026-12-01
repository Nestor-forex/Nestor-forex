// La parte con red de HeyGen. Corre SOLO en GitHub Actions (workflow
// «Videos con HeyGen»); desde las sesiones de programación heygen.com está
// bloqueado. Cuatro acciones:
//
//   docs       lee la documentación pública de HeyGen. Sin llave, sin gasto.
//   comprobar  con la llave: saldo, y la lista de presentadores y voces en
//              español. Listar no genera nada.
//   ensayo     revisa un guion y enseña lo que se mandaría. Sin red.
//   generar    GASTA CRÉDITOS. Solo con CONFIRMO=SI-GASTAR y un guion que pase.
//
// ⚠️ La llave va en una CABECERA, nunca en la dirección ni en el log.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import {
  API, RUTAS, CONFIRMACION, claveUnica, cuerpoHeygen, puedeGastar, revisar, rutaVideo, segundosEstimados,
} from './heygen.mjs'

const accion = process.argv[2]
const LLAVE = process.env.HEYGEN_KEY || ''

function salir(msg) { console.error(`\n✗ ${msg}`); process.exit(1) }

async function pedir(ruta, { metodo = 'GET', cuerpo, extra = {} } = {}) {
  if (!LLAVE) salir('falta el secreto HEYGEN_KEY en GitHub (Settings → Secrets and variables → Actions)')
  const r = await fetch(`${API}${ruta}`, {
    method: metodo,
    headers: { 'X-Api-Key': LLAVE, Accept: 'application/json', ...(cuerpo ? { 'Content-Type': 'application/json' } : {}), ...extra },
    body: cuerpo ? JSON.stringify(cuerpo) : undefined,
  })
  const texto = await r.text()
  let json = null
  try { json = JSON.parse(texto) } catch { /* se enseña el texto crudo */ }
  if (!r.ok) salir(`HeyGen respondió ${r.status} en ${ruta}: ${texto.slice(0, 400)}`)
  return json ?? texto
}

// Enseña la FORMA de una respuesta (claves y tipos), que es lo que hace falta
// para confirmar que el programa lee los campos correctos.
function forma(x, nivel = 0) {
  if (Array.isArray(x)) return `[${x.length}] ${x.length ? forma(x[0], nivel + 1) : ''}`
  if (x && typeof x === 'object') {
    if (nivel > 2) return '{…}'
    return `{ ${Object.entries(x).map(([k, v]) => `${k}: ${forma(v, nivel + 1)}`).join(', ')} }`
  }
  return typeof x
}

async function docs() {
  const fuentes = ['https://developers.heygen.com/llms.txt', 'https://developers.heygen.com/docs/reference/create-video.md']
  const claves = /\/v[0-9]\/|sunset|X-Api-Key|credit|price|pricing|\$\s?\d|per minute|free|trial|watermark|aspect_ratio|voice_settings|script/i
  for (const u of fuentes) {
    console.log(`\n=== ${u}`)
    try {
      const r = await fetch(u, { headers: { 'User-Agent': 'nestor-forex-sonda/1.0' } })
      console.log(`HTTP ${r.status}`)
      const t = (await r.text()).replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<[^>]+>/g, ' ')
      const lineas = t.split(/\n|(?<=\.)\s{2,}/).map((l) => l.replace(/\s+/g, ' ').trim()).filter((l) => l && claves.test(l))
      console.log(lineas.slice(0, 150).join('\n') || '(nada que coincida)')
    } catch (e) { console.log(`no se pudo leer: ${e.message}`) }
  }
}

async function comprobar() {
  // ⚠️ /v3/users/me trae también el correo y el nombre del dueño de la cuenta.
  // El repositorio es público y sus logs también: solo se imprime el saldo.
  const yo = (await pedir(RUTAS.cuenta))?.data || {}
  console.log('Cuenta de HeyGen:')
  console.log(`  tipo de cobro: ${yo.billing_type ?? '(no dice)'}`)
  if (yo.wallet) console.log(`  saldo: ${yo.wallet.remaining_balance ?? '?'} ${yo.wallet.currency ?? ''}`)
  if (yo.subscription) console.log(`  plan: ${yo.subscription.plan ?? '?'} · créditos: ${JSON.stringify(yo.subscription.credits ?? {}).slice(0, 300)}`)
  if (yo.usage_based) console.log(`  gastado: ${yo.usage_based.spending_current_usd ?? '?'} USD · tope: ${yo.usage_based.spending_cap_usd ?? 'sin tope'}`)

  const av = await pedir(RUTAS.avatares)
  console.log(`\nForma de la lista de presentadores: ${forma(av).slice(0, 600)}`)
  const looks = Array.isArray(av?.data) ? av.data : []
  // Los propios primero: el avatar que la persona hizo de sí misma suele ser el que quiere.
  const lp = await pedir(RUTAS.avataresPropios)
  const propios = Array.isArray(lp?.data) ? lp.data : []
  console.log(`Presentadores PROPIOS: ${propios.length}. El «id» es lo que va en «avatar»:`)
  for (const a of propios) console.log(`  ${a.id} · ${a.name || ''} · ${a.avatar_type || ''} · estado ${a.status || ''}`)
  console.log(`Presentadores de HeyGen: ${looks.length} en esta página:`)
  for (const a of looks) console.log(`  ${a.id} · ${a.name || ''} · ${a.gender || ''} · ${a.avatar_type || ''}`)

  const vo = await pedir(RUTAS.voces)
  console.log(`\nForma de la lista de voces: ${forma(vo).slice(0, 600)}`)
  const voces = Array.isArray(vo?.data) ? vo.data : []
  console.log(`Voces públicas en español: ${voces.length} en esta página. El «voice_id» es lo que va en «voz»:`)
  for (const v of voces) console.log(`  ${v.voice_id} · ${v.name || ''} · ${v.gender || ''} · ${v.language || ''}`)

  // Las voces propias (si alguna vez se clonó la voz de la persona).
  const vp = await pedir(RUTAS.vocesPropias)
  const propias = Array.isArray(vp?.data) ? vp.data : []
  console.log(`\nVoces PROPIAS: ${propias.length}`)
  for (const v of propias) console.log(`  ${v.voice_id} · ${v.name || ''} · ${v.language || ''} · ${v.status || ''}`)
}

function leerGuion() {
  const ruta = process.env.GUION || process.argv[3]
  if (!ruta) salir('falta la ruta del guion (campanas/guiones/<algo>.json)')
  let g
  try { g = JSON.parse(readFileSync(ruta, 'utf8')) } catch (e) { salir(`no se pudo leer ${ruta}: ${e.message}`) }
  const p = revisar(g)
  console.log(`Guion: ${ruta} · «${g?.titulo}» · ${g?.formato} · unos ${segundosEstimados(g)} s`)
  if (p.length) salir(`el guion no pasa la revisión:\n  - ${p.join('\n  - ')}`)
  console.log('✓ el guion pasa la revisión')
  return g
}

async function generar() {
  const g = leerGuion()
  if (!puedeGastar(process.env.CONFIRMO)) salir(`para gastar créditos hay que escribir exactamente ${CONFIRMACION} en la casilla «confirmo»`)
  const fecha = new Date().toISOString().slice(0, 10)
  const r = await pedir(RUTAS.generar, { metodo: 'POST', cuerpo: cuerpoHeygen(g), extra: { 'Idempotency-Key': claveUnica(g, fecha) } })
  const id = r?.data?.video_id
  if (!id) salir(`HeyGen no devolvió video_id: ${JSON.stringify(r).slice(0, 400)}`)
  console.log(`Encargado: ${id}. Esperando a que termine…`)
  const fin = Date.now() + 40 * 60 * 1000
  let url = null
  while (Date.now() < fin) {
    await new Promise((ok) => setTimeout(ok, 20000))
    const e = (await pedir(`${RUTAS.estado}/${encodeURIComponent(id)}`))?.data || {}
    console.log(`  estado: ${e.status}`)
    if (e.status === 'completed') { url = e.video_url; break }
    if (e.status === 'failed') salir(`HeyGen dice que falló: ${e.failure_code || ''} ${e.failure_message || ''}`)
  }
  if (!url) salir('no terminó en 40 minutos (el encargo sigue en HeyGen; se puede bajar desde su página)')
  const destino = `salida/${rutaVideo(g, fecha)}`
  const v = await fetch(url)
  if (!v.ok) salir(`no se pudo bajar el video: HTTP ${v.status}`)
  mkdirSync(dirname(destino), { recursive: true })
  writeFileSync(destino, Buffer.from(await v.arrayBuffer()))
  writeFileSync(destino.replace(/\.mp4$/, '.json'), JSON.stringify({ guion: g, video_id: id, fecha }, null, 1))
  console.log(`✓ guardado en ${destino}`)
}

const acciones = { docs, comprobar, ensayo: async () => {
  const g = leerGuion()
  console.log('\nLo que se mandaría a HeyGen (no se manda nada):')
  console.log(JSON.stringify(cuerpoHeygen(g), null, 1))
}, generar }

if (!acciones[accion]) salir(`acción desconocida «${accion}». Usa: ${Object.keys(acciones).join(', ')}`)
await acciones[accion]()

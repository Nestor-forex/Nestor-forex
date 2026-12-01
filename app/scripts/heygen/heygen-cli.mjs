// La parte con red de HeyGen. Corre SOLO en GitHub Actions (workflow
// «Videos con HeyGen»); desde las sesiones de programación heygen.com está
// bloqueado. Cuatro acciones:
//
//   docs       lee la documentación pública de HeyGen. Sin llave, sin gasto.
//   comprobar  con la llave: créditos que quedan y la lista de presentadores y
//              voces en español. Listar NO gasta créditos (a confirmar con `docs`).
//   ensayo     revisa un guion y enseña lo que se mandaría. Sin red.
//   generar    GASTA CRÉDITOS. Solo con CONFIRMO=SI-GASTAR y un guion que pase.
//
// ⚠️ La llave va en una CABECERA, nunca en la dirección ni en el log.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import {
  API, RUTAS, CONFIRMACION, cuerpoHeygen, puedeGastar, revisar, rutaVideo, segundosEstimados,
} from './heygen.mjs'

const accion = process.argv[2]
const LLAVE = process.env.HEYGEN_KEY || ''

function salir(msg) { console.error(`\n✗ ${msg}`); process.exit(1) }

async function pedir(ruta, { metodo = 'GET', cuerpo } = {}) {
  if (!LLAVE) salir('falta el secreto HEYGEN_KEY en GitHub (Settings → Secrets and variables → Actions)')
  const r = await fetch(`${API}${ruta}`, {
    method: metodo,
    headers: { 'X-Api-Key': LLAVE, Accept: 'application/json', ...(cuerpo ? { 'Content-Type': 'application/json' } : {}) },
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
  const fuentes = ['https://docs.heygen.com/llms.txt', 'https://www.heygen.com/api-pricing']
  const claves = /video\/generate|video_status|avatars|voices|quota|X-Api-Key|credit|crédit|price|pricing|\$\s?\d|per minute|free|trial|watermark|test/i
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
  console.log('Créditos que quedan:')
  const cuota = await pedir(RUTAS.cuota)
  console.log(JSON.stringify(cuota, null, 1).slice(0, 800))

  const av = await pedir(RUTAS.avatares)
  console.log(`\nForma de la lista de presentadores: ${forma(av).slice(0, 600)}`)
  const avatares = av?.data?.avatars || []
  console.log(`Presentadores: ${avatares.length}. Los primeros 25:`)
  for (const a of avatares.slice(0, 25)) console.log(`  ${a.avatar_id} · ${a.avatar_name || ''} · ${a.gender || ''}`)

  const vo = await pedir(RUTAS.voces)
  console.log(`\nForma de la lista de voces: ${forma(vo).slice(0, 600)}`)
  const voces = vo?.data?.voices || []
  const es = voces.filter((v) => /spanish|español|^es\b/i.test(`${v.language || ''} ${v.locale || ''}`))
  console.log(`Voces: ${voces.length} en total, ${es.length} en español:`)
  for (const v of es.slice(0, 60)) console.log(`  ${v.voice_id} · ${v.name || ''} · ${v.gender || ''} · ${v.language || ''}`)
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
  const r = await pedir(RUTAS.generar, { metodo: 'POST', cuerpo: cuerpoHeygen(g) })
  const id = r?.data?.video_id
  if (!id) salir(`HeyGen no devolvió video_id: ${JSON.stringify(r).slice(0, 400)}`)
  console.log(`Encargado: ${id}. Esperando a que termine…`)
  const fin = Date.now() + 40 * 60 * 1000
  let url = null
  while (Date.now() < fin) {
    await new Promise((ok) => setTimeout(ok, 20000))
    const e = await pedir(`${RUTAS.estado}?video_id=${encodeURIComponent(id)}`)
    const estado = e?.data?.status
    console.log(`  estado: ${estado}`)
    if (estado === 'completed') { url = e?.data?.video_url; break }
    if (estado === 'failed') salir(`HeyGen dice que falló: ${JSON.stringify(e?.data?.error || e).slice(0, 400)}`)
  }
  if (!url) salir('no terminó en 40 minutos (el encargo sigue en HeyGen; se puede bajar desde su página)')
  const fecha = new Date().toISOString().slice(0, 10)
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

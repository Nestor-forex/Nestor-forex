// Resuelve las operaciones del modo práctica de las DOS apps (punto 5 del plan,
// 2026-11-16). Corre en el workflow de los avisos, cada 15 minutos.
//
// Desde el 2026-12-06 resuelve también las OPINIONES DE LA IA (con las mismas
// reglas) y publica su resumen en `publico/opinionesIA`, sin decir de quién es
// cada una. Ver `src/lib/opinionesIA.js`.
//
//   node scripts/resolver-practica.mjs            solo mira
//   node scripts/resolver-practica.mjs --aplicar  escribe los resultados
//
// No gasta ni un crédito de Twelve Data: lee los barridos que ya se publican en
// la rama de cada app en el repositorio privado de los datos (`datos-privados.mjs`).

import { abrir, leerCuentaDeServicio } from './lib/firestore-rest.mjs'
import { resolverColeccionPlana, resolverTodas, resumenPublico, resumenPublicoAgente } from './lib/practica-robot.mjs'
import { contarFundadores, FUNDADORES_MAX } from '../src/lib/planes.js'
import { pedirDatoPrivado } from './lib/datos-privados.mjs'

const APLICAR = process.argv.includes('--aplicar')
// [app, ruta] dentro del repositorio privado de los datos (`datos-privados.mjs`).
const FUENTES = {
  swing: ['swing', 'estado/barrido.json'],
  intradia: ['intradia', 'estado/barrido.json'],
}

async function bajar(fuente, queEs) {
  try {
    const r = await pedirDatoPrivado(...fuente)
    if (!r.ok) {
      console.log(`  ⚠️ ${queEs}: HTTP ${r.status}`)
      return null
    }
    return await r.json()
  } catch (e) {
    console.log(`  ⚠️ ${queEs}: ${e?.message || e}`)
    return null
  }
}

console.log(`\nModo práctica — ${APLICAR ? 'APLICANDO' : 'solo mirar'}\n`)

const cuenta = leerCuentaDeServicio(process.env)
if (!cuenta) {
  console.log('Sin configurar: falta FIREBASE_SERVICE_ACCOUNT.\n')
  process.exit(0)
}

const [swing, intradia] = await Promise.all([bajar(FUENTES.swing, 'barrido de Swing'), bajar(FUENTES.intradia, 'barrido de Intradía')])
console.log(`  barrido Swing:     ${swing?.generadoEl || '—'} · velas con fecha: ${swing?.fechas20 ? 'sí' : 'NO'}`)
console.log(`  barrido Intradía:  ${intradia?.generadoEl || '—'} · velas con fecha: ${intradia?.fechas20 ? 'sí' : 'NO'}`)
// ⚠️ Sin los dos barridos no hay nada que decidir, y no es un fallo nuestro: se
// sale en verde. Con uno solo se sigue: las operaciones de la otra app esperan.
if (!swing && !intradia) {
  console.log('\nNo llegó ningún barrido: nada que decidir en esta vuelta.\n')
  process.exit(0)
}

const bd = await abrir(cuenta)
const fichas = await bd.listar('users')
const r = await resolverTodas({ bd, fichas, barridos: { swing, intradia }, aplicar: APLICAR })

console.log(`\n  personas con operaciones abiertas: ${r.personas} · abiertas: ${r.abiertas}`)
console.log(`  ganadas ${r.ganadas} · perdidas ${r.perdidas} · caducadas ${r.caducadas} · inválidas ${r.invalidas}`)
console.log(`  siguen abiertas con más velas revisadas: ${r.avanzadas} · sin velas todavía: ${r.sinVelas}`)

// ── Las opiniones de la IA ────────────────────────────────────────────────
const todas = []
const o = await resolverTodas({ bd, fichas, barridos: { swing, intradia }, aplicar: APLICAR, coleccion: 'opinionesIA', soloAprobados: false, todas })
const resumen = resumenPublico(todas)
console.log(`\n  opiniones de la IA anotadas: ${todas.length} · abiertas: ${o.abiertas}`)
console.log(`  acertadas ${o.ganadas} · falladas ${o.perdidas} · caducadas ${o.caducadas} · inválidas ${o.invalidas} (en esta vuelta)`)
for (const app of ['swing', 'intradia']) {
  const x = resumen[app]
  console.log(`  ${app}: ${x.anotadas} anotadas · ${x.ganadas} acertadas · ${x.perdidas} falladas · ${x.abiertas} abiertas · ${x.sumaR} R`)
}
let fallosResumen = 0
if (APLICAR) {
  try {
    const ok = await bd.actualizar(`projects/${cuenta.project_id}/databases/(default)/documents/publico/opinionesIA`, resumen)
    if (!ok) fallosResumen++
  } catch (e) {
    console.log(`  ⚠️ no se pudo publicar el resumen: ${e?.message || e}`)
    fallosResumen++
  }
}
// ── El agente de IA que decide solo (2026-12-07) ──────────────────────────
// Sus operaciones no son de nadie: viven en `agenteIA`, y sus días (también
// los que decidió no operar) en `agenteIA_dias`. Se resuelven con las MISMAS
// reglas que la práctica y las opiniones.
const opsAgente = []
const a = await resolverColeccionPlana({ bd, coleccion: 'agenteIA', barridos: { swing, intradia }, aplicar: APLICAR, todas: opsAgente })
let diasAgente = []
try {
  diasAgente = await bd.listar('agenteIA_dias')
} catch (e) {
  console.log(`  ⚠️ no se pudieron leer los días del agente: ${e?.message || e}`)
  a.fallos++
}
const resumenAg = resumenPublicoAgente(opsAgente, diasAgente)
console.log(`\n  agente de IA: ${diasAgente.length} días · ${opsAgente.length} operaciones · abiertas: ${a.abiertas}`)
for (const app of ['swing', 'intradia']) {
  const x = resumenAg[app]
  console.log(`  ${app}: ${x.dias} días (${x.diasSinOperar} sin operar) · ${x.ganadas} acertadas · ${x.perdidas} falladas · ${x.abiertas} abiertas · ${x.sumaR} R`)
}
// ⚠️ Solo se publica si se pudieron leer los días: un resumen con cero días
// escrito encima del bueno se leería como «el agente nunca decidió nada».
if (APLICAR && diasAgente.length) {
  try {
    const ok = await bd.actualizar(`projects/${cuenta.project_id}/databases/(default)/documents/publico/agenteIA`, resumenAg)
    if (!ok) a.fallos++
  } catch (e) {
    console.log(`  ⚠️ no se pudo publicar el resumen del agente: ${e?.message || e}`)
    a.fallos++
  }
}

// ── Las plazas de fundador (2026-12-19) ────────────────────────────────────
// La página web enseña cuántas quedan. Sale de las MISMAS fichas y con la MISMA
// cuenta que la pestaña Miembros (`contarFundadores`): el número de la web no
// puede ser distinto del que ve el administrador. Solo dice cuántas: ni quién
// ni cuándo. Si no se pudieron leer las fichas no se llega aquí, así que nunca
// se escribe un cero que no es verdad.
const tomadas = contarFundadores(fichas)
console.log(`\n  plazas de fundador: ${tomadas} de ${FUNDADORES_MAX}`)
if (APLICAR) {
  try {
    const ok = await bd.actualizar(`projects/${cuenta.project_id}/databases/(default)/documents/publico/fundadores`, { tomadas, max: FUNDADORES_MAX, el: new Date() })
    if (!ok) fallosResumen++
  } catch (e) {
    console.log(`  ⚠️ no se pudieron publicar las plazas de fundador: ${e?.message || e}`)
    fallosResumen++
  }
}

r.fallos += o.fallos + fallosResumen + a.fallos
if (r.fallos) {
  console.log(`\n⚠️ ${r.fallos} escrituras o lecturas fallaron. Se reintentan en la vuelta siguiente.\n`)
  process.exit(1)
}
console.log('')

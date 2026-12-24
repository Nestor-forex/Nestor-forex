// Los días de regalo por opinar (2026-12-24): quien está en la prueba gratis y
// deja una opinión con calificación recibe 2 días más, una sola vez. Y de paso
// publica el promedio de estrellas para la página web.
//
// Corre cada 15 minutos dentro de «Mandar los avisos de los usuarios»
// (`avisos.yml`). Solo en la app de Swing: las dos apps comparten las fichas de
// `users`, y dos robots darían el regalo dos veces.
//
// La decisión es de `bonosPorOpinion` (`src/lib/comunidad.js`, gemelo y con
// pruebas). Aquí solo se lee, se escribe y se cuenta.
//
//   node scripts/bono-opinion.mjs            → solo mira
//   node scripts/bono-opinion.mjs --aplicar  → escribe
//
// ⚠️ La fecha nueva y la marca `bonoOpinion` van en LA MISMA escritura: no
// puede quedar el regalo dado sin la marca (se daría otra vez) ni la marca sin
// el regalo.

import { abrir, leerCuentaDeServicio } from './lib/firestore-rest.mjs'
import { bonosPorOpinion, DIAS_BONO_OPINION, resumenCalificaciones } from '../src/lib/comunidad.js'
import { hoyUTC } from '../src/lib/vencimientos.js'

const APLICAR = process.argv.includes('--aplicar')
console.log(`Días de regalo por opinar — ${APLICAR ? 'aplicando' : 'solo mirar'}\n`)

const cuenta = leerCuentaDeServicio(process.env)
if (!cuenta) {
  console.log('Sin configurar: falta FIREBASE_SERVICE_ACCOUNT.\n')
  process.exit(0)
}

const bd = await abrir(cuenta)
const [fichas, opiniones] = await Promise.all([bd.listar('users'), bd.listar('opiniones')])
const hoy = hoyUTC()
const bonos = bonosPorOpinion(fichas, opiniones, hoy)
console.log(`  fichas: ${fichas.length} · opiniones: ${opiniones.length} · regalos para dar: ${bonos.length}`)

let fallos = 0
for (const { ficha, venceEl } of bonos) {
  // ⚠️ El registro es público: ni nombre ni correo, solo el id.
  console.log(`  ${ficha.id}: ${ficha.venceEl} → ${venceEl} (+${DIAS_BONO_OPINION} días)`)
  if (!APLICAR) continue
  try {
    await bd.actualizar(ficha.ruta, { venceEl, bonoOpinion: hoy })
  } catch (e) {
    console.log(`  ⚠️ no se pudo dar el regalo a ${ficha.id}: ${e?.message || e}`)
    fallos++
  }
}
// ── El promedio de estrellas para la página web (2026-12-24) ─────────────────
// De TODAS las calificaciones, no solo de las publicadas (ver
// `resumenCalificaciones`). Solo números.
const cal = resumenCalificaciones(opiniones)
console.log(`\n  calificaciones: ${cal.n} · media ${cal.media ?? '—'}`)
if (APLICAR) {
  try {
    await bd.actualizar(`projects/${cuenta.project_id}/databases/(default)/documents/publico/calificaciones`, { n: cal.n, media: cal.media, por: cal.por, el: new Date() })
  } catch (e) {
    console.log(`  ⚠️ no se pudo publicar el promedio: ${e?.message || e}`)
    fallos++
  }
}
if (fallos) {
  console.log(`\n✗ ${fallos} escrituras fallaron.\n`)
  process.exit(1)
}
console.log('\n✓ Listo.\n')

// El robot de las cuentas abandonadas (2026-12-29).
//
//     node scripts/borrar-abandonadas.mjs            ← solo mira y cuenta
//     node scripts/borrar-abandonadas.mjs --aplicar  ← además borra (si está encendido)
//
// La Política de privacidad promete que una cuenta sin pago y sin entrar
// durante 24 meses se borra con todos sus datos, avisando por correo 30 días
// antes. Néstor eligió la opción A: el aviso lo manda él a mano desde el
// correo de soporte y lo anota en la pestaña Miembros («Avisado»). Este robot
// borra SOLO lo que ya se avisó hace 30 días o más. Lo decide
// `estadoAbandono` (`src/lib/abandono.js`), la MISMA cuenta que usa la
// pantalla.
//
// ⚠️⚠️ BORRAR NO TIENE VUELTA ATRÁS. Tres llaves, y hacen falta las tres:
// 1. `BORRADO_ENCENDIDO` en este archivo. Nace en `false`: Néstor pidió que
//    primero funcione una temporada en modo «solo mirar». Para encenderlo
//    hay que venir aquí, cambiarlo y fusionarlo. Nada lo enciende solo.
// 2. `--aplicar` en la orden.
// 3. que la cuenta esté en `borrar` (avisada hace 30 días o más, y con los 24
//    meses cumplidos después de esa última actividad).
//
// ⚠️ NO IMPRIME CORREOS NI NOMBRES. Los registros de GitHub Actions de este
// repositorio son PÚBLICOS. Se identifica cada cuenta por su número de
// suscriptor o por el principio de su `uid`.
//
// ⚠️ LAS DOS APPS COMPARTEN LA COLECCIÓN `users`. Este robot vive solo en
// Swing, como el de vencimientos.

import { readFileSync } from 'node:fs'
import { abrir, leerCuentaDeServicio, pedirToken } from './lib/firestore-rest.mjs'
import { adminDeEnv, hoyUTC } from './lib/vencimientos.mjs'
import { estadoAbandono } from '../src/lib/abandono.js'
import { SUBCOLECCIONES_BORRAR, planDeBorrado, registroDeBorrado } from './lib/borrar-cuenta.mjs'

/** ⚠️ La llave principal. Se enciende a mano, después de la temporada de «solo mirar». */
const BORRADO_ENCENDIDO = false

const APLICAR = process.argv.includes('--aplicar')
const AMBITO_AUTH = 'https://www.googleapis.com/auth/identitytoolkit'

const quien = (u) => (typeof u?.numero === 'string' ? u.numero : `uid ${String(u?.id ?? '').slice(0, 6)}…`)

const leerAdminEmail = () =>
  adminDeEnv(readFileSync(new URL('../.env.production', import.meta.url), 'utf8'))

// Borra la cuenta de inicio de sesión (Firebase Auth). Otra API, otro permiso.
// Una cuenta que ya no existe (USER_NOT_FOUND) cuenta como borrada.
async function borrarCuentaAuth(cuenta, uid) {
  const token = await pedirToken(cuenta, AMBITO_AUTH)
  const r = await fetch(`https://identitytoolkit.googleapis.com/v1/projects/${cuenta.project_id}/accounts:delete`, {
    method: 'POST',
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body: JSON.stringify({ localId: uid }),
    signal: AbortSignal.timeout(10_000),
  })
  if (r.ok) return true
  const texto = await r.text()
  if (/USER_NOT_FOUND/.test(texto)) return true
  throw new Error(`Firebase Auth respondió ${r.status}`)
}

async function main() {
  const hoy = hoyUTC()
  const admin = leerAdminEmail()
  const borraDeVerdad = BORRADO_ENCENDIDO && APLICAR

  console.log(`\n🗑️  Cuentas abandonadas — ${hoy} (UTC)`)
  console.log(borraDeVerdad
    ? '   MODO: BORRANDO de verdad'
    : `   MODO: solo mirar (${BORRADO_ENCENDIDO ? 'falta --aplicar' : 'BORRADO_ENCENDIDO = false'}). No se borra nada.`)

  if (!admin) {
    console.error('✗ No se pudo leer VITE_ADMIN_EMAIL de .env.production. Sin saber quién es el administrador, no se toca nada.')
    process.exit(1)
  }

  const cuenta = leerCuentaDeServicio()
  if (!cuenta) {
    console.error('✗ Falta el secreto FIREBASE_SERVICE_ACCOUNT.')
    process.exit(1)
  }

  const db = await abrir(cuenta)
  const usuarios = await db.listar('users')
  console.log(`   Fichas leídas: ${usuarios.length}`)

  const porEstado = {}
  const aBorrar = []
  for (const u of usuarios) {
    const e = estadoAbandono(u, hoy, admin)
    const clave = e.estado === 'protegida' ? `protegida (${e.motivo})` : e.estado
    porEstado[clave] = (porEstado[clave] ?? 0) + 1
    if (e.estado === 'borrar') aBorrar.push({ u, e })
  }
  console.log(`   Reparto: ${Object.entries(porEstado).map(([k, v]) => `${k}: ${v}`).join(' · ')}`)

  const porAvisar = usuarios.filter((u) => estadoAbandono(u, hoy, admin).estado === 'avisar')
  if (porAvisar.length) {
    console.log(`\n✉️  Por avisar (${porAvisar.length}): mira la pestaña Miembros → «Cuentas que se borran pronto».`)
  }

  if (!aBorrar.length) {
    console.log('\n✓ Hoy no hay ninguna cuenta para borrar.')
    return
  }

  console.log(`\n🗑️  Listas para borrar: ${aBorrar.length}`)
  for (const { u, e } of aBorrar) console.log(`   · ${quien(u)} — última actividad ${e.ultima}, avisada el ${e.avisoEl}`)

  if (!borraDeVerdad) {
    console.log('\n   (no se borró nada)')
    return
  }

  const base = `projects/${cuenta.project_id}/databases/(default)/documents`
  // Lo que se lee una sola vez para todas.
  const [pushSubs, muro, opiniones, votaciones] = await Promise.all([
    db.listar('pushSubs'), db.listar('muro'), db.listar('opiniones'), db.listar('votaciones'),
  ])

  let borradas = 0
  let fallidas = 0
  for (const { u } of aBorrar) {
    const uid = u.id
    try {
      const sub = {}
      for (const s of SUBCOLECCIONES_BORRAR) sub[s] = (await db.listar(`users/${uid}/${s}`)).map((d) => d.ruta)
      const soporte = (await db.listar(`soporte/${uid}/mensajes`)).map((d) => d.ruta)
      const { rutas, ficha } = planDeBorrado(uid, base, {
        sub, soporte, pushSubs, muro, opiniones, votaciones: votaciones.map((v) => v.id),
      })

      let fallos = 0
      for (const r of rutas) if (!(await db.borrar(r))) fallos++
      if (fallos) throw new Error(`${fallos} documento(s) no se pudieron borrar; se reintenta mañana`)

      await borrarCuentaAuth(cuenta, uid)
      // El registro mínimo, ANTES de borrar la ficha: si esto falla, la ficha
      // sigue y mañana se reintenta todo.
      await db.actualizar(`${base}/borrados/${uid}`, registroDeBorrado(u, hoy))
      if (!(await db.borrar(ficha))) throw new Error('no se pudo borrar la ficha; se reintenta mañana')
      borradas++
      console.log(`   ✓ borrada ${quien(u)} (${rutas.length} documento(s) más la ficha y su inicio de sesión)`)
    } catch (err) {
      fallidas++
      console.error(`   ✗ ${quien(u)}: ${err.message}`)
    }
  }
  console.log(`\n   Borradas: ${borradas}${fallidas ? ` · fallaron: ${fallidas}` : ''}`)
  if (fallidas) process.exit(1)
}

main().catch((e) => {
  console.error(`✗ ${e.message}`)
  process.exit(1)
})

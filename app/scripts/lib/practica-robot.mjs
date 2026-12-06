// El bucle que resuelve las operaciones del modo práctica, sin red ni
// credenciales: recibe la base de datos y los barridos por parámetro, así que
// `prueba-practica.mjs` lo corre entero con dobles.
//
// Vive en Swing y sirve a las DOS apps (comparten la colección `users`), igual
// que el robot de vencimientos y el de los avisos: dos programas resolviendo lo
// mismo se pisarían.

import { APPS } from '../../src/lib/alertas.js'
import { resolverPractica, velasDelPar } from '../../src/lib/practica.js'
import { resumenOpiniones } from '../../src/lib/opinionesIA.js'

// Lo que dura una vela en cada app. Solo se usa para no aceptar una entrada con
// un precio viejo (ver `resolverPractica`).
export const PERIODO_MS = Object.freeze({ swing: 86_400_000, intradia: 3_600_000 })

/**
 * @param bd        { listar(coleccion), actualizar(ruta, campos) }
 * @param fichas    los documentos de `users`
 * @param barridos  { swing, intradia }: los barridos publicados (o null)
 * @param aplicar   sin esto no se escribe nada
 * @param coleccion 'practica' (por defecto) u 'opinionesIA' (2026-12-06): las
 *                  opiniones de la IA se resuelven con las MISMAS reglas
 * @param soloAprobados  la práctica solo de quien tiene la puerta abierta; las
 *                  opiniones de la IA de todos, porque lo que se mide es a la
 *                  IA y no a la persona (una retirada no borra lo que dijo)
 * @param todas     si se pasa una lista, se le añaden TODAS las fichas leídas
 *                  con su resultado ya puesto, para armar el resumen público
 */
export async function resolverTodas({ bd, fichas, barridos, aplicar = false, ahora = Date.now(), coleccion = 'practica', soloAprobados = true, todas = null }) {
  const r = { personas: 0, abiertas: 0, ganadas: 0, perdidas: 0, caducadas: 0, invalidas: 0, avanzadas: 0, sinVelas: 0, fallos: 0 }
  for (const f of fichas || []) {
    // Solo quien tiene la puerta abierta: las reglas tampoco le dejan crear
    // operaciones de práctica a nadie más.
    if (!f?.id || (soloAprobados && f.estado !== 'aprobado')) continue
    let ops
    try {
      ops = await bd.listar(`users/${f.id}/${coleccion}`)
    } catch {
      r.fallos++
      continue
    }
    if (todas) todas.push(...ops)
    const abiertas = ops.filter((o) => !o.estado)
    if (!abiertas.length) continue
    r.personas++
    for (const op of abiertas) {
      r.abiertas++
      // ⚠️ Una app que no conocemos no se adivina: se espera.
      if (!APPS.includes(op.app)) {
        r.sinVelas++
        continue
      }
      const velas = velasDelPar(barridos?.[op.app], op.par)
      if (!velas) {
        r.sinVelas++
        continue
      }
      const d = resolverPractica(op, velas, { periodoMs: PERIODO_MS[op.app] })
      if (!d.cambio) continue

      const campos = {}
      if (d.estado) {
        campos.estado = d.estado
        campos.resueltaEnMs = ahora
        if (d.vela) campos.velaResuelta = d.vela
        if (typeof d.r === 'number') campos.r = d.r
        if (d.motivo) campos.motivo = d.motivo
        const k = { ganada: 'ganadas', perdida: 'perdidas', caducada: 'caducadas', invalida: 'invalidas' }[d.estado]
        r[k]++
      } else {
        campos.revisadoHasta = d.revisadoHasta
        r.avanzadas++
      }
      // Lo que se publica en el resumen lleva ya el resultado de esta vuelta.
      if (todas) Object.assign(op, campos)
      if (!aplicar) continue
      try {
        const ok = await bd.actualizar(op.ruta, campos)
        if (!ok) r.fallos++
      } catch {
        r.fallos++
      }
    }
  }
  return r
}

/**
 * El resumen PÚBLICO de las opiniones de la IA (2026-12-06), una parte por app.
 * No lleva de quién es cada opinión: `resumenOpiniones` no copia el `uid` ni la
 * ruta. Lo lee cualquier miembro en `publico/opinionesIA`.
 */
export function resumenPublico(todas, ahora = Date.now()) {
  const salida = { actualizadoEl: new Date(ahora).toISOString() }
  for (const app of APPS) salida[app] = resumenOpiniones(todas, app)
  return salida
}

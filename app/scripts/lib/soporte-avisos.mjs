// LOS AVISOS AL CELULAR DEL SOPORTE (2026-12-15). Solo Swing: vive aquí el
// programa que manda los avisos de las dos apps (`mandar-avisos.mjs`), que
// corre cada 15 minutos.
//
// · Alguien escribe a soporte → `avisoAdmin: true` en `soporte/{uid}` → aviso
//   a los aparatos del administrador.
// · El administrador contesta → `avisoUsuario: true` → aviso a los aparatos de
//   esa persona, en su idioma. Si ya lo leyó en la app, la propia app apaga la
//   marca antes y no le suena nada.
//
// ⚠️ SE MARCA ANTES DE MANDAR, y si la marca falla no se manda. Al revés, un
// fallo al escribir dejaría la marca puesta y el mismo aviso sonaría cada 15
// minutos para siempre. Marcar y que el envío falle pierde UN aviso, y el
// mensaje sigue en la app. Misma decisión que en `avisos-usuario.mjs`.
//
// ⚠️ SIN APARATO NO SE MARCA: si la persona no tiene los avisos activados, la
// marca se queda y el aviso le llega el día que los active. El mensaje no se
// pierde nunca: está en la app.
//
// ⚠️ A los aparatos de TODAS las apps de esa persona: un mensaje de soporte es
// de la persona, no de una app (como «Mis avisos»).

import { radicadoDe, resumenDe } from '../../src/lib/soporte.js'

/** Qué avisos tocan en esta vuelta. Puro: no habla con nadie. */
export function avisosDeSoporte({ conversaciones, fichas, adminEmail }) {
  const admin = String(adminEmail || '').trim().toLowerCase()
  const adminUid = admin ? (fichas ?? []).find((f) => String(f?.email || '').trim().toLowerCase() === admin)?.id ?? null : null
  const fichaDe = new Map((fichas ?? []).map((f) => [f.id, f]))
  const salida = []
  for (const c of conversaciones ?? []) {
    if (!c?.ruta) continue
    const uid = c.uid || c.id
    if (c.avisoAdmin === true && adminUid) {
      const f = fichaDe.get(uid)
      // Con el número de radicado al lado: así el aviso ya dice a qué solicitud va.
      const quien = [f?.numero || c.email || '', radicadoDe(c)].filter(Boolean).join(' · ')
      salida.push({ ruta: c.ruta, campo: 'avisoAdmin', destino: adminUid, para: 'admin', quien, texto: resumenDe(c.ultimoTexto, 120) })
    }
    if (c.avisoUsuario === true) {
      salida.push({ ruta: c.ruta, campo: 'avisoUsuario', destino: uid, para: 'usuario', quien: '', texto: resumenDe(c.ultimoTexto, 120) })
    }
  }
  return { avisos: salida, sinAdmin: !adminUid }
}

/** El mensaje de la notificación, en el idioma de quien la recibe. */
export function armarMensajeSoporte(t, aviso) {
  return {
    titulo: aviso.para === 'admin' ? t('soporte.notiAdmin', { quien: aviso.quien }) : t('soporte.notiUsuario'),
    cuerpo: aviso.texto,
    tag: `soporte|${aviso.ruta.split('/').pop()}|${aviso.para}`,
    url: './?tab=soporte',
    en: new Date().toISOString(),
  }
}

/**
 * Manda los avisos. `marcar(ruta, campos)` devuelve true si Firestore confirmó;
 * `enviar(sub, mensaje)` devuelve 'ok', 'muerta' o 'fallo'.
 */
export async function mandarSoporte({ avisos, subsPorUid, aplicar, marcar, enviar, t, seAcabaEn = Infinity }) {
  const r = { candidatos: avisos.length, enviados: 0, sinAparato: 0, noSeMarco: 0, sinTiempo: 0, muertas: [] }
  for (const a of avisos) {
    const subs = subsPorUid.get(a.destino) ?? []
    if (!subs.length) {
      r.sinAparato++
      continue
    }
    if (!aplicar) continue
    if (Date.now() > seAcabaEn) {
      r.sinTiempo++
      continue
    }
    let marcado = false
    try {
      marcado = await marcar(a.ruta, { [a.campo]: false })
    } catch {
      marcado = false
    }
    if (!marcado) {
      r.noSeMarco++
      continue
    }
    for (const sub of subs) {
      const res = await enviar(sub, armarMensajeSoporte(t(sub.idioma || 'es'), a))
      if (res === 'ok') r.enviados++
      else if (res === 'muerta' && sub.ruta) r.muertas.push(sub.ruta)
    }
  }
  return r
}

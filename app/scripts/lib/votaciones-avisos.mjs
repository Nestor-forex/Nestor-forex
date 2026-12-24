// El aviso al celular de una votación nueva (2026-12-24). Solo Swing: aquí
// vive el programa que manda los avisos de las dos apps (`mandar-avisos.mjs`).
//
// Cuando el administrador abre una votación, el documento nace con
// `avisar: true`. En la vuelta siguiente (cada 15 minutos) este programa avisa
// a quienes pueden votar (`puedeVotar`: planes de pago, fundadores incluidos) y
// apaga la marca.
//
// ⚠️ SE MARCA ANTES DE MANDAR, y si la marca falla no se manda: al revés, un
// fallo al escribir haría sonar el mismo aviso cada 15 minutos para siempre.
// Marcar y que el envío falle pierde un aviso, y la votación sigue en la app.

import { puedeVotar } from '../../src/lib/votaciones.js'

/** Qué votaciones hay que avisar y a quién. Puro: no habla con nadie. */
export function avisosDeVotaciones({ votaciones, fichas }) {
  const destinos = (fichas ?? []).filter(puedeVotar).map((f) => f.id)
  return (votaciones ?? [])
    .filter((v) => v?.ruta && v.avisar === true && v.abierta === true)
    .map((v) => ({ ruta: v.ruta, titulo: String(v.titulo || ''), destinos }))
}

/** El mensaje, en el idioma de quien lo recibe. */
export function armarMensajeVotacion(t, aviso) {
  return {
    titulo: t('votacion.noti', { titulo: aviso.titulo }),
    cuerpo: t('votacion.notiCuerpo'),
    tag: `votacion|${aviso.ruta.split('/').pop()}`,
    url: './?tab=comunidad',
    en: new Date().toISOString(),
  }
}

/** Manda los avisos. Misma forma que `mandarSoporte`. */
export async function mandarVotaciones({ avisos, subsPorUid, aplicar, marcar, enviar, t, seAcabaEn = Infinity }) {
  const r = { votaciones: avisos.length, enviados: 0, noSeMarco: 0, sinTiempo: 0, muertas: [] }
  for (const a of avisos) {
    if (!aplicar) continue
    if (Date.now() > seAcabaEn) {
      r.sinTiempo++
      continue
    }
    let marcado = false
    try {
      marcado = await marcar(a.ruta, { avisar: false })
    } catch {
      marcado = false
    }
    if (!marcado) {
      r.noSeMarco++
      continue
    }
    for (const uid of a.destinos) {
      for (const sub of subsPorUid.get(uid) ?? []) {
        const res = await enviar(sub, armarMensajeVotacion(t(sub.idioma || 'es'), a))
        if (res === 'ok') r.enviados++
        else if (res === 'muerta' && sub.ruta) r.muertas.push(sub.ruta)
      }
    }
  }
  return r
}

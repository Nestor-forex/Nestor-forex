// Qué se borra de una cuenta abandonada, y qué se guarda (2026-12-29).
//
// Pura, sin red: recibe lo que el robot ya leyó de Firestore y devuelve la
// lista de rutas a borrar y el registro mínimo que se guarda. Así se puede
// comprobar sin tocar nada de verdad (`prueba-borrar-abandonadas.mjs`).
//
// ⚠️ LO QUE SE BORRA es «la cuenta con todos sus datos», como dice la
// Política de privacidad:
// - la ficha `users/{uid}` y sus subcolecciones de la persona: el diario de las
//   dos apps (`trades`, `trades_intradia`), la práctica y las reglas del
//   laboratorio;
// - la conversación de soporte (`soporte/{uid}` y sus mensajes);
// - los aparatos para avisos (`pushSubs` con su `uid`);
// - lo que publicó en el muro y sus opiniones, con la copia pública de la web;
// - sus votos en las votaciones;
// - y la cuenta de inicio de sesión (Firebase Auth), que la borra el robot
//   aparte porque es otra API.
//
// ⚠️ LO QUE NO SE BORRA: las opiniones de la IA que esa persona pidió
// (`users/{uid}/opinionesIA`). Son la medición de la IA, no datos de la
// persona: no llevan nombre ni correo, y al borrar la ficha y la cuenta de
// inicio de sesión su `uid` ya no lleva a nadie. Borrarlas cambiaría el
// acierto publicado de la IA hacia atrás.
//
// ⚠️ LO QUE SE GUARDA (`borrados/{uid}`): la prueba que la Privacidad dice que
// se conserva por ley —el número de suscriptor, el plan, la versión y la fecha
// del aviso aceptado, el alta y el día del borrado—, SIN correo ni nombre.
// Ningún teléfono puede leer esa colección (no tiene regla). Que el abogado
// confirme qué hay que guardar y cuánto tiempo.

/** Subcolecciones de `users/{uid}` que se borran. `opinionesIA` NO está, a propósito. */
export const SUBCOLECCIONES_BORRAR = Object.freeze(['trades', 'trades_intradia', 'practica', 'reglas'])

/** Subcolecciones que se dejan (la medición de la IA). */
export const SUBCOLECCIONES_GUARDAR = Object.freeze(['opinionesIA'])

const idDe = (ruta) => String(ruta ?? '').split('/').pop()

/**
 * Las rutas a borrar de una cuenta.
 * `base` es el prefijo `projects/…/databases/(default)/documents`.
 * `leido` trae lo que el robot ya leyó: `sub` (subcolección → lista de rutas),
 * `soporte` (rutas de los mensajes), `pushSubs`, `muro`, `opiniones` (todas,
 * con su `uid`) y `votaciones` (ids de las votaciones).
 * La ficha va AL FINAL: si algo falla antes, el robot no la borra y lo
 * reintenta al día siguiente.
 */
export function planDeBorrado(uid, base, leido = {}) {
  if (!uid || typeof uid !== 'string' || uid.includes('/')) throw new Error('uid no válido')
  const rutas = []
  for (const sub of SUBCOLECCIONES_BORRAR) for (const r of leido.sub?.[sub] ?? []) rutas.push(r)
  for (const r of leido.soporte ?? []) rutas.push(r)
  rutas.push(`${base}/soporte/${uid}`)
  for (const d of leido.pushSubs ?? []) if (d?.uid === uid) rutas.push(d.ruta)
  for (const d of leido.muro ?? []) if (d?.uid === uid) rutas.push(d.ruta)
  for (const d of leido.opiniones ?? []) {
    if (d?.uid !== uid) continue
    rutas.push(d.ruta)
    rutas.push(`${base}/opinionesPublicas/${idDe(d.ruta)}`)
  }
  for (const vid of leido.votaciones ?? []) rutas.push(`${base}/votaciones/${vid}/votos/${uid}`)
  // Nunca se toca la medición de la IA.
  const limpias = rutas.filter((r) => r && !SUBCOLECCIONES_GUARDAR.some((s) => r.includes(`/users/${uid}/${s}/`)))
  return { rutas: limpias, ficha: `${base}/users/${uid}` }
}

/** El registro mínimo que se guarda: sin correo ni nombre. */
export function registroDeBorrado(ficha, hoy) {
  const r = { borradoEl: hoy }
  if (typeof ficha?.numero === 'string') r.numero = ficha.numero
  if (typeof ficha?.plan === 'string') r.plan = ficha.plan
  if (ficha?.fundador === true) r.fundador = true
  if (typeof ficha?.aviso?.version === 'string') r.avisoVersion = ficha.aviso.version
  if (ficha?.aviso?.el) r.avisoEl = String(ficha.aviso.el)
  if (ficha?.creado) r.creado = String(ficha.creado)
  if (typeof ficha?.venceEl === 'string') r.venceEl = ficha.venceEl
  return r
}

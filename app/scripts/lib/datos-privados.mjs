// DE DÓNDE LEEN LOS DATOS LOS PROGRAMAS QUE CORREN EN GITHUB.
//
// Hasta el 2026-12-25 los datos de las dos apps (el barrido, el historial, la
// historia del laboratorio, el precio del puente…) vivían en la rama `datos`
// de cada repositorio PÚBLICO, y cualquiera podía bajarlos de
// raw.githubusercontent.com sin suscribirse. Desde la opción B, parte 3, viven
// en un repositorio PRIVADO, una rama por app:
//
//   Nestor-forex/nestor-forex-datos
//     swing               lo que escribía la rama `datos` de Swing
//     intradia            lo que escribía la rama `datos` de Intradía
//     respaldos-swing     las copias semanales del historial de Swing
//     respaldos-intradia  las de Intradía
//
// Los programas lo leen con la llave `DATOS_TOKEN` (secreto de GitHub, Contents
// de lectura y escritura SOLO sobre ese repositorio). Se pide por la API de
// contenidos con `Accept: application/vnd.github.raw`, que es la forma
// documentada de bajar un archivo de un repositorio privado con una llave de
// grano fino; raw.githubusercontent.com no promete aceptarla.
//
// ⚠️ Sin la llave NO se cae a la rama pública: esa rama deja de actualizarse
// con la parte 3, así que leerla daría datos viejos con cara de buenos. Mejor
// que el programa diga «falta DATOS_TOKEN».

export const REPO_DATOS = 'Nestor-forex/nestor-forex-datos'

export const RAMAS_DATOS = Object.freeze({
  swing: 'swing',
  intradia: 'intradia',
})

export const RAMAS_RESPALDO = Object.freeze({
  swing: 'respaldos-swing',
  intradia: 'respaldos-intradia',
})

export function urlDatoPrivado(app, ruta) {
  const rama = RAMAS_DATOS[app]
  if (!rama) throw new Error(`App desconocida para los datos: ${app}`)
  const limpia = String(ruta ?? '').replace(/^\/+/, '')
  if (!limpia || limpia.split('/').includes('..')) throw new Error(`Ruta de datos no válida: ${ruta}`)
  const camino = limpia.split('/').map(encodeURIComponent).join('/')
  return `https://api.github.com/repos/${REPO_DATOS}/contents/${camino}?ref=${rama}`
}

// Devuelve el `Response` de fetch, igual que `fetch` de siempre, para que los
// programas que ya leían de la rama pública solo cambien una línea.
export async function pedirDatoPrivado(app, ruta, { token = process.env.DATOS_TOKEN, limiteMs = 15_000 } = {}) {
  if (!token) throw new Error('Falta el secreto DATOS_TOKEN (la llave del repositorio privado de los datos).')
  return fetch(urlDatoPrivado(app, ruta), {
    signal: AbortSignal.timeout(limiteMs),
    cache: 'no-cache',
    headers: {
      Accept: 'application/vnd.github.raw',
      Authorization: `Bearer ${token}`,
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'nestor-forex-programas',
    },
  })
}

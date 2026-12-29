// Los datos de quien presta el servicio (artículo 50 de la Ley 1480 de 2011).
//
// ⚠️⚠️ NO VIVEN EN EL REPOSITORIO, que es PÚBLICO. Néstor los escribe una sola
// vez en Cloudflare, como variables del build (Workers & Pages →
// nestor-forex-web → Settings → Build → Variables and secrets), y Cloudflare se
// los da a este build. Así salen en la página publicada —donde la ley exige que
// estén— y en ningún otro sitio: ni en git, ni en el chat, ni en los registros
// públicos de GitHub.
//
// En una construcción local (sin las variables) la página enseña un
// «[Pendiente: …]», y `revisar-textos.mjs` NO deja publicar en Cloudflare una
// página que lo tenga.

const leer = (k: string) => (process.env[k] ?? '').trim()

export const RESPONSABLE = {
  nombre: leer('RESPONSABLE_NOMBRE'),
  nit: leer('RESPONSABLE_NIT'),
  ciudad: leer('RESPONSABLE_CIUDAD'),
  direccion: leer('RESPONSABLE_DIRECCION'),
  telefono: leer('RESPONSABLE_TELEFONO'),
}

// Los nombres de las variables, para el texto de «pendiente» y para la prueba.
export const VARIABLES_RESPONSABLE = [
  'RESPONSABLE_NOMBRE', 'RESPONSABLE_NIT', 'RESPONSABLE_CIUDAD',
  'RESPONSABLE_DIRECCION', 'RESPONSABLE_TELEFONO',
]

export const RESPONSABLE_COMPLETO = Object.values(RESPONSABLE).every(Boolean)

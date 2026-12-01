// HeyGen: videos con presentador para las campañas (2026-12-01). Solo Swing.
//
// Las cuentas puras, SIN red: leer un guion, revisarlo y armar lo que se le
// manda a HeyGen. La red vive en `heygen-cli.mjs`, que corre en GitHub Actions
// con la llave como secreto `HEYGEN_KEY`.
//
// ⚠️ NO GASTA NADA SOLO. Néstor lo pidió así: dejarlo listo y no generar ni un
// video hasta que la web y las apps estén para promocionarse. Generar exige
// escribir a mano «SI-GASTAR» en el botón, y el guion tiene que pasar `revisar`.
//
// ⚠️ API v3. Leída en developers.heygen.com el 2026-12-01: la v1 y la v2
// pasaron su fecha de cierre (31 de octubre de 2026) y HeyGen las está quitando.
// La primera versión de este archivo usaba v2 porque se escribió sin poder leer
// la documentación; la acción `docs` del workflow lo destapó. Si HeyGen vuelve
// a cambiar algo, se cambia aquí y en ningún otro sitio.
export const API = 'https://api.heygen.com'
export const RUTAS = Object.freeze({
  generar: '/v3/videos',                               // POST, type: 'avatar'
  estado: '/v3/videos',                                // GET /v3/videos/{video_id}
  // Se piden POR SEPARADO: sin `ownership` la lista mezcla los dos y los públicos
  // llevan `status` igual que los propios, así que no se pueden distinguir, y la
  // primera página de 50 se llena de públicos sin llegar al avatar de Néstor.
  avatares: '/v3/avatars/looks?ownership=public&limit=50',
  avataresPropios: '/v3/avatars/looks?ownership=private&limit=50',
  voces: '/v3/models/audio/voices?type=public&language=es&limit=50',
  vocesPropias: '/v3/models/audio/voices?type=private&limit=50',
  cuenta: '/v3/users/me',                              // saldo y plan
})

// Proporción del video. HeyGen renderiza a 720p si no se pide otra cosa.
export const FORMATOS = Object.freeze({
  vertical: '9:16',   // reels, TikTok, historias
  horizontal: '16:9', // YouTube, la web
  cuadrado: '1:1',    // publicaciones de Instagram y Facebook
})

// Topes, para que un guion largo por error no se coma los créditos de un golpe.
export const MAX_ESCENAS = 10
export const MAX_CARACTERES_ESCENA = 1500
export const MAX_SEGUNDOS = 120
// Español hablado: unas 2,5 palabras por segundo a velocidad normal.
export const PALABRAS_POR_SEGUNDO = 2.5

// Lo que un anuncio de estas apps NO puede decir. Cada regla lleva su motivo,
// que es lo que se le enseña a Néstor si un guion no pasa.
// El nombre del bróker va en base64 por lo mismo que en las otras pruebas:
// escribirlo para vigilar que no se escriba sería justo lo que se vigila.
const BROKER = new RegExp(Buffer.from('YXZhXHMqdHJhZGV8YXZhLXJlYWw=', 'base64').toString('utf8'), 'i')
export const PROHIBIDO = Object.freeze([
  { re: BROKER, motivo: 'nombra al bróker del desarrollador (nunca se le hace publicidad)' },
  { re: /\bIA\s+integrada\b/i, motivo: '«IA integrada» no se anuncia hasta que Qwen funcione' },
  { re: /garantiz/i, motivo: 'promete un resultado: nada en el trading está garantizado' },
  { re: /\bsin\s+riesgo/i, motivo: 'dice «sin riesgo»: operar en Forex siempre tiene riesgo' },
  { re: /\d+\s*%\s*(de\s+)?(acierto|efectividad|ganancia)/i, motivo: 'da una cifra de acierto o de ganancia que no está verificada' },
  { re: /\b(gana|ganar[áa]s?|ganes)\b[^.]{0,30}\b(dinero|d[óo]lares|USD|al\s+d[ií]a|al\s+mes)/i, motivo: 'promete ganar dinero' },
  { re: /hazte\s+rico|libertad\s+financiera|ingresos?\s+pasivos?/i, motivo: 'promete riqueza' },
  { re: /se[ñn]ales?\s+(ganadoras|que\s+ganan|seguras|infalibles)/i, motivo: 'vende las señales como ganadoras' },
  { re: /\bcopia\s+(y\s+gana|las\s+se[ñn]ales)/i, motivo: 'invita a copiar señales: las apps no venden señales para copiar' },
])

// Todo video tiene que decir que operar tiene riesgo. Lo exigen los anuncios
// financieros de Meta y Google, y es lo que la app dice en todas partes.
export const AVISO_RIESGO = /riesgo/i

const esSlug = (s) => typeof s === 'string' && /^[a-z0-9][a-z0-9-]{1,60}$/.test(s)

export function palabras(texto) {
  return String(texto || '').trim().split(/\s+/).filter(Boolean).length
}

// Segundos aproximados que dura el video hablado.
export function segundosEstimados(guion) {
  const v = Number(guion?.velocidad) > 0 ? Number(guion.velocidad) : 1
  const total = (guion?.escenas || []).reduce((s, e) => s + palabras(e?.texto), 0)
  return Math.round(total / PALABRAS_POR_SEGUNDO / v)
}

// Revisa un guion antes de mandarlo. Devuelve la lista de problemas; vacía
// quiere decir que se puede mandar. Nunca corrige nada por su cuenta: un
// guion con un problema se le devuelve a quien lo escribió.
export function revisar(guion) {
  const p = []
  if (!guion || typeof guion !== 'object') return ['el guion no es un objeto JSON']
  if (!esSlug(guion.id)) p.push('«id» tiene que ser corto, en minúsculas y con guiones (ej. presentacion-analizador)')
  if (!guion.titulo || typeof guion.titulo !== 'string') p.push('falta «titulo»')
  if (!FORMATOS[guion.formato]) p.push(`«formato» tiene que ser uno de: ${Object.keys(FORMATOS).join(', ')}`)
  if (!guion.avatar || typeof guion.avatar !== 'string') p.push('falta «avatar» (el código del presentador; lo da la acción «comprobar»)')
  if (!guion.voz || typeof guion.voz !== 'string') p.push('falta «voz» (el código de la voz; lo da la acción «comprobar»)')
  if (/^PONER/i.test(guion.avatar || '') || /^PONER/i.test(guion.voz || '')) p.push('el presentador o la voz siguen con el texto de ejemplo: hay que poner los códigos reales')
  if (guion.velocidad !== undefined && !(Number(guion.velocidad) >= 0.5 && Number(guion.velocidad) <= 1.5)) p.push('«velocidad» va de 0.5 a 1.5')
  const escenas = Array.isArray(guion.escenas) ? guion.escenas : []
  if (!escenas.length) p.push('no hay «escenas»')
  if (escenas.length > MAX_ESCENAS) p.push(`demasiadas escenas (${escenas.length}; máximo ${MAX_ESCENAS})`)
  escenas.forEach((e, i) => {
    const t = e?.texto
    if (!t || typeof t !== 'string' || !t.trim()) p.push(`la escena ${i + 1} no tiene texto`)
    else if (t.length > MAX_CARACTERES_ESCENA) p.push(`la escena ${i + 1} es demasiado larga (${t.length} caracteres; máximo ${MAX_CARACTERES_ESCENA})`)
  })
  const todo = [guion.titulo, ...escenas.map((e) => e?.texto)].filter(Boolean).join('\n')
  for (const { re, motivo } of PROHIBIDO) if (re.test(todo)) p.push(`no se puede publicar: ${motivo}`)
  if (escenas.length && !AVISO_RIESGO.test(escenas.map((e) => e?.texto).join('\n'))) p.push('ninguna escena dice que operar tiene riesgo')
  const s = segundosEstimados(guion)
  if (s > MAX_SEGUNDOS) p.push(`dura unos ${s} s y el máximo es ${MAX_SEGUNDOS} s`)
  return p
}

// Lo que se le manda a HeyGen (POST /v3/videos). En v3 un video de presentador
// es UN guion: las escenas se juntan en párrafos, con el mismo presentador y la
// misma voz. ⚠️ HeyGen rechaza cualquier campo que no conozca
// (additionalProperties: false), así que aquí no se añade nada «por si acaso».
export function cuerpoHeygen(guion) {
  const velocidad = Number(guion.velocidad) > 0 ? Number(guion.velocidad) : 1
  return {
    type: 'avatar',
    title: guion.titulo,
    avatar_id: guion.avatar,
    voice_id: guion.voz,
    script: guion.escenas.map((e) => e.texto.trim()).join('\n\n'),
    aspect_ratio: FORMATOS[guion.formato],
    voice_settings: { speed: velocidad },
  }
}

// Clave para que, si se reintenta el mismo encargo el mismo día, HeyGen
// devuelva el video ya pedido en vez de cobrarlo otra vez.
export const claveUnica = (guion, fecha) => `nf-${fecha}-${guion.id}`

// La palabra exacta que hay que escribir para gastar créditos. Sin ella, la
// acción «generar» no manda nada.
export const CONFIRMACION = 'SI-GASTAR'
export const puedeGastar = (texto) => String(texto || '').trim() === CONFIRMACION

// Dónde se guarda cada video en la rama `campanas`.
export function rutaVideo(guion, fecha) {
  return `videos/${fecha}-${guion.id}.mp4`
}

// Comprobaciones de HeyGen, sin red y sin llave (2026-12-01). Solo Swing.
import { readFileSync } from 'node:fs'
import {
  CONFIRMACION, FORMATOS, MAX_SEGUNDOS, RUTAS, claveUnica, cuerpoHeygen, puedeGastar, revisar, rutaVideo, segundosEstimados,
} from './heygen/heygen.mjs'

let mal = 0, bien = 0
const ok = (c, m) => { if (c) bien++; else { mal++; console.log(`✗ ${m}`) } }

const base = () => ({
  id: 'prueba-uno', titulo: 'Prueba', formato: 'vertical', avatar: 'av1', voz: 'vz1',
  escenas: [{ texto: 'La app ordena el mercado cada día.' }, { texto: 'Operar tiene riesgo; esto es información, no asesoría.' }],
})

// 1. Un guion correcto pasa.
ok(revisar(base()).length === 0, `un guion correcto pasa (${revisar(base()).join(' | ')})`)

// 2. Lo que un anuncio no puede decir, uno por uno.
const frases = [
  ['Te garantizamos resultados.', 'garantiz'],
  ['Opera sin riesgo con nosotros.', 'sin riesgo'],
  ['Señales con 87% de acierto.', 'acierto'],
  ['Gana 500 dólares al día.', 'ganar dinero'],
  ['Hazte rico con Forex.', 'riqueza'],
  ['Nuestras señales ganadoras.', 'señales ganadoras'],
  ['Copia las señales y listo.', 'copiar señales'],
  ['Con IA integrada.', 'IA integrada'],
  [Buffer.from('Q29uIEF2YSBUcmFkZSB0YW1iacOpbi4=', 'base64').toString('utf8'), 'nombre del bróker'],
]
for (const [frase, que] of frases) {
  const g = base(); g.escenas.unshift({ texto: frase })
  ok(revisar(g).some((p) => p.startsWith('no se puede publicar')), `bloquea: ${que}`)
}
// …y no se pasa de listo: «ganar tiempo» o «el riesgo» no son promesas.
{ const g = base(); g.escenas.unshift({ texto: 'Vas a ganar tiempo cada mañana.' }); ok(revisar(g).length === 0, '«ganar tiempo» no es una promesa de dinero') }

// 3. Sin aviso de riesgo, no pasa.
{ const g = base(); g.escenas = [{ texto: 'La app ordena el mercado.' }]; ok(revisar(g).some((p) => /riesgo/.test(p)), 'exige decir que operar tiene riesgo') }

// 4. Los datos que faltan o son de ejemplo.
{ const g = base(); g.avatar = 'PONER-AQUI'; ok(revisar(g).some((p) => /ejemplo/.test(p)), 'no deja mandar el presentador de ejemplo') }
{ const g = base(); g.formato = 'panoramico'; ok(revisar(g).some((p) => /formato/.test(p)), 'formato desconocido no pasa') }
{ const g = base(); g.id = 'Con Espacios'; ok(revisar(g).some((p) => /id/.test(p)), 'id raro no pasa') }
{ const g = base(); g.escenas = []; ok(revisar(g).some((p) => /escenas/.test(p)), 'sin escenas no pasa') }
ok(revisar(null).length === 1, 'algo que no es un guion no pasa')

// 5. El tope de duración.
{ const g = base(); g.escenas = [{ texto: Array(400).fill('palabra').join(' ') + ' riesgo' }]
  ok(segundosEstimados(g) > MAX_SEGUNDOS && revisar(g).some((p) => /dura/.test(p)), 'un video demasiado largo no pasa') }
{ const g = base(); g.velocidad = 2; ok(revisar(g).some((p) => /velocidad/.test(p)), 'velocidad fuera de rango no pasa') }

// 6. Lo que se le manda a HeyGen.
{ const c = cuerpoHeygen(base())
  ok(c.type === 'avatar' && c.avatar_id === 'av1' && c.voice_id === 'vz1', 'video de presentador con su presentador y su voz')
  ok(c.script.split('\n\n').length === 2, 'las escenas llegan como párrafos de un solo guion')
  ok(c.aspect_ratio === '9:16', 'el formato vertical llega como 9:16')
  ok(c.script.includes('riesgo'), 'el texto llega tal cual')
  // HeyGen rechaza campos desconocidos: solo se mandan los que su documentación nombra.
  const permitidos = ['type', 'title', 'avatar_id', 'voice_id', 'script', 'aspect_ratio', 'voice_settings']
  ok(Object.keys(c).every((k) => permitidos.includes(k)), `solo campos que HeyGen conoce (${Object.keys(c).join(', ')})`) }

// 6b. Solo la API v3: la v1 y la v2 cerraron el 31 de octubre de 2026.
ok(Object.values(RUTAS).every((r) => r.startsWith('/v3/')), 'todas las direcciones son de la API v3')
ok(claveUnica(base(), '2026-12-01') === 'nf-2026-12-01-prueba-uno' && /^[A-Za-z0-9_:.-]{1,255}$/.test(claveUnica(base(), '2026-12-01')), 'la clave que evita cobrar dos veces tiene el formato que pide HeyGen')

// 6c. El log es público: «comprobar» no puede imprimir el correo de la cuenta.
{ const cli = readFileSync(new URL('./heygen/heygen-cli.mjs', import.meta.url), 'utf8')
  ok(!/\b(yo|data|cuenta)\??\.(email|first_name|last_name)/.test(cli) && !/JSON\.stringify\(\s*yo\s*[,)]/.test(cli), 'no imprime el correo ni el nombre del dueño de la cuenta') }

// 7. No gasta sin la palabra exacta.
ok(puedeGastar(CONFIRMACION) && !puedeGastar('si') && !puedeGastar('') && !puedeGastar(undefined), 'solo gasta con «SI-GASTAR»')
ok(rutaVideo(base(), '2026-12-01') === 'videos/2026-12-01-prueba-uno.mp4', 'ruta del video')

// 8. El workflow no puede gastar en una corrida de PR ni sin confirmar.
{ const wf = readFileSync(new URL('../../.github/workflows/heygen.yml', import.meta.url), 'utf8')
  ok(/CONFIRMO:\s*\$\{\{\s*inputs\.confirmo/.test(wf), 'el workflow pasa la confirmación escrita a mano')
  ok(/pull_request[\s\S]*docs/.test(wf) && !/pull_request[\s\S]{0,400}generar/.test(wf.split('jobs:')[0]), 'en un PR solo corre lo que no gasta')
  ok(!/HEYGEN_KEY\s*:\s*['"]?[A-Za-z0-9]{10}/.test(wf), 'la llave no está escrita en el workflow') }

// 9. El ejemplo existe y solo falla por los códigos de ejemplo.
{ const g = JSON.parse(readFileSync(new URL('../../campanas/guiones/ejemplo.json', import.meta.url), 'utf8'))
  const p = revisar(g)
  ok(p.length === 1 && /ejemplo/.test(p[0]), `el ejemplo solo falla por los códigos de ejemplo (${p.join(' | ')})`) }

console.log(`\nprueba-heygen: ${bien} bien, ${mal} mal`)
process.exit(mal ? 1 : 0)

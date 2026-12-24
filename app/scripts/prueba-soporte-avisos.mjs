// Comprueba los avisos al celular del soporte (`lib/soporte-avisos.mjs`).
// Solo Swing. Sin internet: `node scripts/prueba-soporte-avisos.mjs`.
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { armarMensajeSoporte, avisosDeSoporte, mandarSoporte } from './lib/soporte-avisos.mjs'

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..')
let fallos = 0
const ok = (c, m) => {
  console.log(`${c ? '✓' : '✗'} ${m}`)
  if (!c) fallos++
}

const fichas = [
  { id: 'adm', email: 'jefe@x.com' },
  { id: 'u1', email: 'a@x.com', numero: 'NS0003' },
  { id: 'u2', email: 'b@x.com' },
]
const conversaciones = [
  { ruta: 'r/soporte/u1', id: 'u1', uid: 'u1', email: 'a@x.com', avisoAdmin: true, ultimoTexto: 'no me abre' },
  { ruta: 'r/soporte/u2', id: 'u2', uid: 'u2', email: 'b@x.com', avisoUsuario: true, ultimoTexto: 'ya está' },
  { ruta: 'r/soporte/u3', id: 'u3', uid: 'u3', email: 'c@x.com', avisoAdmin: false, avisoUsuario: false },
]

console.log('— 1. Qué toca —')
const { avisos, sinAdmin } = avisosDeSoporte({ conversaciones, fichas, adminEmail: ' JEFE@x.com' })
ok(!sinAdmin, 'encuentra al administrador por su correo')
ok(avisos.length === 2, 'solo las marcadas')
const alAdmin = avisos.find((a) => a.para === 'admin')
ok(alAdmin?.destino === 'adm' && alAdmin.quien === 'NS0003', 'al administrador, con el número de suscriptor de quien escribió')
ok(avisos.find((a) => a.para === 'usuario')?.destino === 'u2', 'la respuesta, a la persona')
const conRadicado = avisosDeSoporte({
  conversaciones: [{ ...conversaciones[0], radicadoN: 12, radicadoAnio: 2026 }],
  fichas,
  adminEmail: 'jefe@x.com',
}).avisos[0]
ok(conRadicado?.quien === 'NS0003 · PQR-2026-000012', 'y con el número de radicado de la solicitud, si lo tiene')
ok(avisosDeSoporte({ conversaciones, fichas, adminEmail: '' }).avisos.every((a) => a.para !== 'admin'), 'sin administrador encontrado no se le manda a nadie en su lugar')

console.log('— 2. El mensaje —')
const t = (idioma) => (k, p) => `${idioma}:${k}${p ? JSON.stringify(p) : ''}`
const m = armarMensajeSoporte(t('es'), alAdmin)
ok(m.url === './?tab=soporte', 'al tocarlo abre el soporte')
ok(m.titulo.includes('soporte.notiAdmin') && m.titulo.includes('NS0003'), 'el título dice de quién es')

console.log('— 3. Marcar antes de mandar —')
const subs = new Map([
  ['adm', [{ ruta: 's1', idioma: 'es' }]],
  ['u2', [{ ruta: 's2', idioma: 'en' }]],
])
const orden = []
let r = await mandarSoporte({
  avisos,
  subsPorUid: subs,
  aplicar: true,
  t,
  marcar: async (ruta, campos) => (orden.push(`marca ${ruta} ${Object.keys(campos)}`), true),
  enviar: async (sub) => (orden.push(`envía ${sub.ruta}`), 'ok'),
})
ok(r.enviados === 2, 'manda los dos')
ok(orden[0].startsWith('marca') && orden[1].startsWith('envía'), 'marca ANTES de mandar')
ok(orden.some((o) => o.includes('avisoAdmin')) && orden.some((o) => o.includes('avisoUsuario')), 'apaga la marca que corresponde')

r = await mandarSoporte({ avisos, subsPorUid: subs, aplicar: true, t, marcar: async () => false, enviar: async () => 'ok' })
ok(r.enviados === 0 && r.noSeMarco === 2, 'si la marca falla, NO se manda (si no, sonaría cada 15 minutos para siempre)')

let marcadas = 0
r = await mandarSoporte({ avisos, subsPorUid: new Map(), aplicar: true, t, marcar: async () => (marcadas++, true), enviar: async () => 'ok' })
ok(r.sinAparato === 2 && marcadas === 0, 'sin aparato no se marca: le llega el día que active los avisos')

marcadas = 0
r = await mandarSoporte({ avisos, subsPorUid: subs, aplicar: false, t, marcar: async () => (marcadas++, true), enviar: async () => 'ok' })
ok(r.enviados === 0 && marcadas === 0, 'en modo «solo mirar» no escribe ni manda')

r = await mandarSoporte({ avisos, subsPorUid: subs, aplicar: true, t, marcar: async () => true, enviar: async () => 'muerta' })
ok(r.muertas.length === 2, 'las suscripciones muertas se devuelven para borrarlas')

console.log('— 4. Cableado —')
const guion = readFileSync(join(raiz, 'scripts/mandar-avisos.mjs'), 'utf8')
ok(/avisosDeSoporte\(\{ conversaciones: await bd\.listar\('soporte'\)/.test(guion), 'el programa de cada 15 minutos lee las conversaciones')
ok(/\.\.\.soporte\.muertas/.test(guion), 'y limpia las suscripciones muertas también por aquí')
ok(/try \{[\s\S]*avisosDeSoporte[\s\S]*\} catch \(e\) \{\s*console\.log\(`  ⚠️ soporte/.test(guion), 'un fallo del soporte no tumba los demás avisos')

console.log(fallos ? `\n✗ ${fallos} comprobaciones fallaron` : '\n✓ todo bien')
process.exit(fallos ? 1 : 0)

// Revisa la página YA CONSTRUIDA (`dist/`) contra las reglas del brief v4.
// Corre después de `astro build`, y si algo falla, el build falla.
//
// ⚠️ Mira el HTML que va a ver la gente, no los archivos fuente: así caza
// también lo que llegue por un componente, una variable o un número del código
// de las apps.
//
// Comprueba:
//   1. que ninguna página diga «señales» (ni «señal»);
//   2. que no aparezcan el bróker del desarrollador ni empresas o modelos de IA;
//   3. que no haya promesas de ganancias ni las palabras de la columna «Evitar»;
//   4. que TODAS las páginas lleven la franja de riesgo, fija y sin botón de cerrar,
//      y el enlace a la SIC en el pie (artículo 50 de la Ley 1480);
//   5. que cada imagen sea una captura REVISADA a mano (la lista de abajo) y
//      lleve su texto alternativo;
//   6. que los números de Intradía escritos a mano en `src/datos.ts` sigan
//      siendo los de su `marketCalc.js`, cuando el clon está al lado;
//   7. que en Cloudflare (donde se publica) no quede ningún «[Pendiente: …]»:
//      los datos del responsable los exige la ley y salen de las variables del
//      build (`src/responsable.ts`). En una construcción local solo avisa.

import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'

const DIST = new URL('../dist/', import.meta.url).pathname

function html(dir) {
  const out = []
  for (const n of readdirSync(dir)) {
    const p = join(dir, n)
    if (statSync(p).isDirectory()) out.push(...html(p))
    else if (n.endsWith('.html')) out.push(p)
  }
  return out
}

// Texto visible: sin etiquetas, sin <script> ni <style>. Los atributos que la
// gente sí lee (alt, aria-label, title, placeholder) se añaden aparte.
function visible(src) {
  const sinCodigo = src.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ')
  const atributos = [...sinCodigo.matchAll(/\s(?:alt|aria-label|title|placeholder|content)="([^"]*)"/gi)].map((m) => m[1])
  const texto = sinCodigo.replace(/<[^>]+>/g, ' ')
  return `${texto} ${atributos.join(' ')}`.replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ')
}

import { PROHIBIDAS } from './prohibidas.mjs'

// Las capturas que se revisaron A MANO antes de ponerlas (2026-12-19): son de
// la app de verdad, con un usuario de ejemplo, sin el bróker, sin el correo de
// nadie, y sin listas de pares con dirección que se lean como operaciones para
// copiar. Una captura nueva se mira antes de añadirla aquí.
const REVISADAS = [
  's-tablero.webp', 's-analizador.webp', 's-freno.webp', 's-calendario.webp', 's-spread.webp',
  's-cot.webp', 's-tasas.webp', 's-curso.webp', 's-practica.webp', 's-pasoapaso.webp',
  's-experimentos.webp', 'i-tablero.webp', 'i-analizador.webp', 'i-estacionalidad.webp',
  'i-experimentos.webp',
]

const FRANJA = 'Operar forex tiene un riesgo alto y puedes perder tu capital. Nestor Forex es información y formación, no asesoría financiera.'

let fallos = 0
const mal = (pagina, que) => { fallos++; console.log(`  ✗ ${pagina}: ${que}`) }

const paginas = html(DIST)
if (paginas.length < 4) mal('dist', `solo hay ${paginas.length} páginas; se esperaban al menos 4 (¿falló el build?)`)

for (const p of paginas) {
  const nombre = p.slice(DIST.length) || 'index.html'
  const src = readFileSync(p, 'utf8')
  const txt = visible(src)

  for (const [re, que] of PROHIBIDAS) {
    const m = txt.match(re)
    if (m) mal(nombre, `aparece ${que}: «…${txt.slice(Math.max(0, m.index - 40), m.index + 40)}…»`)
  }

  // El enlace a la SIC (artículo 50 de la Ley 1480), en el pie de TODAS las páginas.
  if (!/<a[^>]*href="https:\/\/www\.sic\.gov\.co\/"[^>]*data-sic/.test(src)) mal(nombre, 'falta el enlace a la Superintendencia de Industria y Comercio (SIC) en el pie')

  // La franja: presente, con su texto, dentro del bloque fijo y sin cerrar.
  const franja = src.match(/<div[^>]*data-riesgo[^>]*>([\s\S]*?)<\/div>/)
  if (!franja) mal(nombre, 'falta la franja de riesgo')
  else {
    if (!visible(franja[1]).includes(FRANJA)) mal(nombre, 'la franja de riesgo no dice el texto del brief')
    if (/<button/i.test(franja[1])) mal(nombre, 'la franja de riesgo tiene un botón (no se puede cerrar)')
    const antes = src.slice(0, franja.index)
    if (!/class="[^"]*sticky top-0[^"]*"[^>]*>\s*$/.test(antes)) mal(nombre, 'la franja de riesgo no está dentro del bloque fijo de arriba')
  }

  for (const m of src.matchAll(/<img\b[^>]*>/gi)) {
    const ruta = m[0].match(/\ssrc="([^"]*)"/)?.[1] ?? ''
    const archivo = ruta.split('/').pop()
    if (!REVISADAS.includes(archivo)) mal(nombre, `imagen sin revisar: ${ruta}`)
    if (!/\salt="[^"]{10,}"/.test(m[0])) mal(nombre, `imagen sin texto alternativo: ${ruta}`)
  }
  if (!txt.includes('puedes perder todo el capital invertido')) mal(nombre, 'falta el aviso de riesgo completo en el pie')
}

// Los números de Intradía escritos a mano: se comparan con su código si el
// repositorio hermano está clonado al lado (en las sesiones de trabajo lo está).
try {
  const mc = readFileSync(new URL('../../../nestor-forex-intradia/app/src/lib/marketCalc.js', import.meta.url), 'utf8')
  const fuerza = mc.match(/VENTANAS_FUERZA = Object\.freeze\(\[([^\]]*)\]\)/)?.[1].replace(/\s/g, '')
  const ema = mc.match(/ema: \[(\d+), (\d+)/)
  const datos = readFileSync(new URL('../src/datos.ts', import.meta.url), 'utf8')
  if (fuerza && !datos.includes(`intradia: { fuerza: [${fuerza.split(',').join(', ')}]`)) mal('datos.ts', `las ventanas de fuerza de Intradía ya no son las de su código (${fuerza})`)
  if (ema && !datos.includes(`ema: [${ema[1]}, ${ema[2]}]`)) mal('datos.ts', `las EMA de Intradía ya no son las de su código (${ema[1]}/${ema[2]})`)
} catch { console.log('  (sin el clon de Intradía al lado: no se comparan sus números)') }

// El correo de soporte de la página es el MISMO de las apps (`soporte.js`).
// Dos copias que se separan dejarían a la gente escribiendo a un buzón muerto.
{
  const leerCorreo = (txt) => txt.match(/CORREO_SOPORTE = '([^']*)'/)?.[1]
  const web = leerCorreo(readFileSync(new URL('../src/datos.ts', import.meta.url), 'utf8'))
  const app = leerCorreo(readFileSync(new URL('../../app/src/lib/soporte.js', import.meta.url), 'utf8'))
  if (web === undefined || app === undefined) mal('datos.ts', 'no se encontró CORREO_SOPORTE en la web o en las apps')
  else if (web !== app) mal('datos.ts', `el correo de soporte de la página (${web || 'vacío'}) no es el de las apps (${app || 'vacío'})`)
}

// Las plazas de fundador (2026-12-24): con las plazas llenas la página pasa
// SOLA a los precios normales. Para eso cada tarjeta trae los dos precios y el
// guion de la página tiene que cambiarlos. Si falta uno, al llenarse se seguiría
// anunciando un precio de fundador que ya no se puede dar.
{
  const src = readFileSync(join(DIST, 'index.html'), 'utf8')
  const sec = src.match(/<section[^>]*id="precios"[\s\S]*?<\/section>/)?.[0] ?? ''
  const fund = (sec.match(/data-fundador/g) || []).length
  const norm = (sec.match(/data-normal/g) || []).length
  if (fund < 4 || fund !== norm) mal('index.html', `precios de fundador y normales sin pareja (${fund} contra ${norm})`)
  if (!/tomadas >= max/.test(src) || !/\[data-normal\]'\)\.forEach\(\(e\) => \(e\.hidden = false\)\)/.test(src)) mal('index.html', 'el guion ya no cambia a los precios normales al llenarse las plazas')
}

// 7. Nada pendiente en lo que se publica. Cloudflare marca su build con
// WORKERS_CI; NF_PUBLICAR=1 sirve para comprobarlo a mano.
const publicando = Boolean(process.env.WORKERS_CI || process.env.NF_PUBLICAR)
const pendientes = paginas.filter((p) => /\[Pendiente\b|data-pendiente/.test(readFileSync(p, 'utf8'))).map((p) => p.slice(DIST.length))
if (pendientes.length) {
  if (publicando) for (const n of pendientes) mal(n, 'tiene un «[Pendiente: …]». En Términos y Privacidad faltan los datos del responsable: ponlos en Cloudflare → Settings → Build → Variables and secrets (RESPONSABLE_NOMBRE, RESPONSABLE_NIT, RESPONSABLE_CIUDAD, RESPONSABLE_DIRECCION, RESPONSABLE_TELEFONO)')
  else console.log(`  ⚠ construcción local: ${pendientes.join(', ')} tiene(n) un «[Pendiente: …]». En Cloudflare esto no se publicaría.`)
}

if (fallos) {
  console.log(`\n✗ ${fallos} problema(s) en la página. No se publica así.`)
  process.exit(1)
}
console.log(`✓ Revisadas ${paginas.length} páginas: ninguna palabra prohibida, y la franja de riesgo está fija en todas.`)

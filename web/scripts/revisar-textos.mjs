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
//   4. que TODAS las páginas lleven la franja de riesgo, fija y sin botón de cerrar;
//   5. que no haya imágenes (por ahora la página no lleva ninguna: si se
//      añaden capturas, se revisan a mano y se quita esta comprobación).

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

// El nombre del bróker va codificado: escribirlo aquí para vigilar que no se
// escriba sería justo lo que se vigila. Es la misma expresión que usan las
// pruebas de las apps.
const BROKER = new RegExp(Buffer.from('YXZhXHMqdHJhZGV8YXZhLXJlYWw=', 'base64').toString('utf8'), 'i')

const PROHIBIDAS = [
  [/señal/i, 'la palabra «señal/señales»'],
  [BROKER, 'el nombre del bróker del desarrollador'],
  [/\b(qwen|alibaba|openrouter|openai|chatgpt|gpt-?\d|anthropic|claude|gemini|deepseek|llama)\b/i, 'el nombre de una empresa o modelo de IA'],
  [/gan[oóa]\s+(las\s+)?competencias?/i, '«ganó competencias» o parecido'],
  [/\b(gana|ganar|ganarás|ganes)\s+dinero\b/i, 'una promesa de ganar dinero'],
  [/rentabilidad/i, '«rentabilidad»'],
  [/m[aá]s rentable/i, '«más rentable»'],
  [/libertad financiera/i, '«libertad financiera»'],
  [/sin riesgo/i, '«sin riesgo»'],
  [/(es|son|100\s*%)\s+segur[oa]s?\b/i, '«seguro» como promesa'],
  [/cop(ia|iar)\s+(las\s+)?operaciones/i, '«copia operaciones»'],
  [/alertas?\s+de\s+(compra|venta)/i, '«alertas de compra o venta»'],
  [/%\s*de\s+acierto/i, 'un porcentaje de acierto como ventaja'],
  [/ia avanzada/i, '«IA avanzada»'],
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

  // La franja: presente, con su texto, dentro del bloque fijo y sin cerrar.
  const franja = src.match(/<div[^>]*data-riesgo[^>]*>([\s\S]*?)<\/div>/)
  if (!franja) mal(nombre, 'falta la franja de riesgo')
  else {
    if (!visible(franja[1]).includes(FRANJA)) mal(nombre, 'la franja de riesgo no dice el texto del brief')
    if (/<button/i.test(franja[1])) mal(nombre, 'la franja de riesgo tiene un botón (no se puede cerrar)')
    const antes = src.slice(0, franja.index)
    if (!/class="[^"]*sticky top-0[^"]*"[^>]*>\s*$/.test(antes)) mal(nombre, 'la franja de riesgo no está dentro del bloque fijo de arriba')
  }

  if (/<img\b/i.test(src)) mal(nombre, 'tiene imágenes: revisar a mano que no enseñen dinero, lujo, «señales» ni el bróker')
  if (!txt.includes('puedes perder todo el capital invertido')) mal(nombre, 'falta el aviso de riesgo completo en el pie')
}

if (fallos) {
  console.log(`\n✗ ${fallos} problema(s) en la página. No se publica así.`)
  process.exit(1)
}
console.log(`✓ Revisadas ${paginas.length} páginas: ninguna palabra prohibida, y la franja de riesgo está fija en todas.`)

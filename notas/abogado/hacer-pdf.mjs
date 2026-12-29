// Arma los PDF para el abogado y el contador.
//
// Uso (desde la raíz del repositorio): node notas/abogado/hacer-pdf.mjs
//
// El documento del abogado junta tres cosas: su texto, y los Términos y la
// Política de datos COPIADOS de `notas/terminos-y-privacidad-propuesta.md`
// (tercera parte). Se copian al armar, no a mano: si se corrige la propuesta,
// el PDF sale con la corrección sin tener dos copias del texto.
//
// Necesita pandoc (Markdown → HTML) y el Chromium preinstalado (HTML → PDF).
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { join, dirname } from 'node:path'
import { tmpdir } from 'node:os'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'

const aqui = dirname(fileURLToPath(import.meta.url))
const raiz = join(aqui, '..', '..')
const require = createRequire(join(process.cwd(), 'x.js'))
const { chromium } = require('playwright')

function anexos() {
  const p = readFileSync(join(raiz, 'notas', 'terminos-y-privacidad-propuesta.md'), 'utf8')
  const ini = p.indexOf('## TÉRMINOS Y CONDICIONES DE USO')
  const fin = p.indexOf('# CUARTA PARTE')
  if (ini < 0 || fin < 0 || fin < ini) throw new Error('No encontré la tercera parte de la propuesta')
  let t = p.slice(ini, fin)
  // Los números entre llaves ({7}, {150}…) son los que la página lee del código.
  t = t.replace(/\{(\d+)\}/g, '$1')
  const priv = t.indexOf('## POLÍTICA DE TRATAMIENTO DE DATOS PERSONALES')
  if (priv < 0) throw new Error('No encontré la Política de datos')
  const terminos = t.slice(0, priv).replace('## TÉRMINOS Y CONDICIONES DE USO', '## Anexo A — Términos y condiciones de uso (propuesta)')
  const datos = t.slice(priv).replace('## POLÍTICA DE TRATAMIENTO DE DATOS PERSONALES', '## Anexo B — Política de tratamiento de datos personales (propuesta)')
  return `${terminos.trim().replace(/\n---\s*$/, '')}\n\n${datos.trim().replace(/\n---\s*$/, '')}\n\n`
}

const CSS = `
@page { size: A4; margin: 18mm 16mm 18mm 16mm; }
body { font-family: 'DejaVu Sans', Arial, sans-serif; font-size: 10.5pt; line-height: 1.45; color: #111; }
h1 { font-size: 15pt; border-bottom: 2px solid #0b5d7a; padding-bottom: 4px; margin-top: 22px; }
h2 { font-size: 12.5pt; color: #0b5d7a; margin-top: 18px; }
h3 { font-size: 11pt; margin-top: 12px; }
table { border-collapse: collapse; width: 100%; margin: 8px 0; font-size: 9.5pt; }
th, td { border: 1px solid #bbb; padding: 4px 6px; vertical-align: top; text-align: left; }
th { background: #eef5f8; }
blockquote { border-left: 3px solid #0b5d7a; margin: 8px 0; padding: 2px 10px; background: #f6f9fa; }
code { font-size: 9.5pt; }
hr { border: 0; border-top: 1px solid #ccc; margin: 14px 0; }
h1, h2 { page-break-after: avoid; }
`

async function pdf(md, salida, titulo) {
  const dir = mkdtempSync(join(tmpdir(), 'pdf-'))
  const mdArch = join(dir, 'doc.md')
  const htmlArch = join(dir, 'doc.html')
  writeFileSync(mdArch, md)
  execFileSync('pandoc', [mdArch, '-f', 'markdown', '-t', 'html5', '-s', '--metadata', `title=${titulo}`, '-o', htmlArch])
  let html = readFileSync(htmlArch, 'utf8')
  html = html.replace('</head>', `<style>${CSS}</style></head>`).replace(/<header[\s\S]*?<\/header>/, '')
  writeFileSync(htmlArch, html)
  const nav = await chromium.launch()
  const pag = await nav.newPage()
  await pag.goto('file://' + htmlArch)
  await pag.pdf({ path: salida, format: 'A4', printBackground: true, displayHeaderFooter: true,
    headerTemplate: '<span></span>',
    footerTemplate: '<div style="font-size:8px;width:100%;text-align:center;color:#777"><span class="pageNumber"></span> / <span class="totalPages"></span></div>',
    margin: { top: '16mm', bottom: '16mm', left: '14mm', right: '14mm' } })
  await nav.close()
  console.log('✓', salida)
}

const abogado = readFileSync(join(aqui, 'documento-para-el-abogado.md'), 'utf8')
const corte = abogado.indexOf('## Anexo C')
if (corte < 0) throw new Error('No encontré el Anexo C')
const docAbogado = abogado.slice(0, corte) + anexos() + abogado.slice(corte)
await pdf(docAbogado, join(aqui, 'consulta-legal-nestor-forex.pdf'), 'Consulta legal')
await pdf(readFileSync(join(aqui, 'preguntas-para-el-contador.md'), 'utf8'), join(aqui, 'preguntas-contador-nestor-forex.pdf'), 'Preguntas para el contador')

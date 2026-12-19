// Sube el curso de PAGO a Firebase (2026-12-18, la caja fuerte A).
//
//     node scripts/publicar-curso.mjs <app>=<curso.json>[,<carpeta de videos>] … [--aplicar]
//
// Por ejemplo, desde el workflow «Publicar el curso cerrado»:
//     node scripts/publicar-curso.mjs swing=/tmp/swing.json,privado/videos/swing \
//                                     intradia=/tmp/intradia.json,privado/videos/intradia --aplicar
//
// Cada `curso.json` lo escribe `evaluar-curso.mjs` dentro de la app que toca.
// Aquí se hacen dos cosas por app:
//   1. Firestore `curso/{app}`: las lecciones de pago (`json`), cuántas son y
//      cuándo se publicaron. Lo lee la app con `useLeccionesPago.js`.
//   2. Storage `curso/{app}/videos/`: los videos cerrados de la carpeta. Solo
//      se sube el que cambió (se compara su huella MD5 con la que ya está).
//
// ⚠️ DESDE EL 2026-12-19 LO QUE SE ABRE EN LA PRUEBA GRATIS VA APARTE
// (`curso.js`, `PRUEBA_EXTRA` y `videoDePrueba`): sus lecciones a Firestore
// `cursoPrueba/{app}` y sus videos (con los de las herramientas) a Storage
// `cursoPrueba/{app}/videos/`. Las reglas dejan leer eso a cualquier aprobado y
// lo de `curso/` solo a quien tiene un plan de pago.
//
// ⚠️ SIN `--aplicar` NO ESCRIBE NADA, igual que las reglas y el robot de
// vencimientos: dice lo que haría.
//
// ⚠️ NO IMPRIME NINGÚN TEXTO DE UNA LECCIÓN: este guion corre en un repositorio
// PÚBLICO y su registro lo ve cualquiera. Solo nombres de archivo y cuentas.
//
// ⚠️ Un video de una lección GRATIS no se sube aunque esté en la carpeta (esos
// van en la página pública), y uno cerrado que falte se AVISA: la lección lo
// pediría y diría que no está publicado.
//
// Solo en el repositorio de Swing.

import { createHash, randomUUID } from 'node:crypto'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { abrir, leerCuentaDeServicio, pedirToken } from './lib/firestore-rest.mjs'

const APLICAR = process.argv.includes('--aplicar')
const AMBITO_STORAGE = 'https://www.googleapis.com/auth/devstorage.read_write'
const RUTA_ENV = new URL('../.env.production', import.meta.url)
// Firestore no acepta un documento de más de 1 MiB. Con margen.
export const MAX_BYTES_DOC = 900 * 1024
const TIPOS = Object.freeze({ webm: 'video/webm', mp4: 'video/mp4' })

/** `swing=/a.json,/videos` → { app, json, videos } */
export function leerArgumento(x) {
  const m = /^(swing|intradia)=([^,]+)(?:,(.+))?$/.exec(x)
  return m ? { app: m[1], json: m[2], videos: m[3] ?? null } : null
}

/** La huella MD5 en base64, que es como la guarda Google. */
export const md5 = (buf) => createHash('md5').update(buf).digest('base64')

/** Qué archivos de la carpeta se suben, cuáles se saltan y cuáles faltan. */
export function planVideos(archivos, cerrados, publicos) {
  const nombres = new Set(archivos.map((a) => a.replace(/\.(webm|mp4)$/, '')))
  const subir = archivos.filter((a) => /\.(webm|mp4)$/.test(a) && cerrados.includes(a.replace(/\.(webm|mp4)$/, '')))
  const publicosEnCarpeta = archivos.filter((a) => publicos.includes(a.replace(/\.(webm|mp4)$/, '')))
  const desconocidos = archivos.filter((a) => !subir.includes(a) && !publicosEnCarpeta.includes(a))
  const faltan = cerrados.filter((v) => !nombres.has(v))
  return { subir, publicosEnCarpeta, desconocidos, faltan }
}

/** `cursoPrueba` si el video se abre en la prueba gratis; si no, `curso`. */
export const carpetaDeVideo = (archivo, deLaPrueba) => (deLaPrueba.includes(archivo.replace(/\.(webm|mp4)$/, '')) ? 'cursoPrueba' : 'curso')

function almacen() {
  const m = readFileSync(RUTA_ENV, 'utf8').match(/^VITE_FIREBASE_STORAGE_BUCKET=(.+)$/m)
  return m ? m[1].trim() : null
}

async function subirVideo(token, bucket, ruta, buf, tipo) {
  const enc = encodeURIComponent(ruta)
  const cab = { authorization: `Bearer ${token}` }
  const ya = await fetch(`https://storage.googleapis.com/storage/v1/b/${bucket}/o/${enc}`, { headers: cab })
  if (ya.ok) {
    const meta = await ya.json()
    if (meta.md5Hash === md5(buf)) return 'igual'
  } else if (ya.status !== 404) {
    throw new Error(`no se pudo mirar ${ruta} (${ya.status}): ${(await ya.text()).slice(0, 200)}`)
  }
  if (!APLICAR) return 'subiría'

  // Subida en una sola petición: los metadatos y el archivo, separados por una
  // frontera. La «ficha de descarga» es la que usa `getDownloadURL` en la app.
  const frontera = `nf${randomUUID()}`
  const metadatos = { name: ruta, contentType: tipo, metadata: { firebaseStorageDownloadTokens: randomUUID() } }
  const cuerpo = Buffer.concat([
    Buffer.from(`--${frontera}\r\ncontent-type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(metadatos)}\r\n--${frontera}\r\ncontent-type: ${tipo}\r\n\r\n`),
    buf,
    Buffer.from(`\r\n--${frontera}--`),
  ])
  const r = await fetch(`https://storage.googleapis.com/upload/storage/v1/b/${bucket}/o?uploadType=multipart`, {
    method: 'POST',
    headers: { ...cab, 'content-type': `multipart/related; boundary=${frontera}` },
    body: cuerpo,
  })
  if (!r.ok) throw new Error(`no se pudo subir ${ruta} (${r.status}): ${(await r.text()).slice(0, 300)}`)
  return 'subido'
}

async function main() {
  const objetivos = process.argv.slice(2).filter((a) => !a.startsWith('--')).map(leerArgumento)
  if (!objetivos.length || objetivos.some((o) => !o)) {
    console.error('✗ Uso: publicar-curso.mjs swing=<curso.json>[,<videos>] intradia=<curso.json>[,<videos>] [--aplicar]')
    process.exit(1)
  }
  console.log(`\n🔒 Publicar el curso cerrado`)
  console.log(APLICAR ? '   MODO: publicar de verdad' : '   MODO: solo mirar (sin --aplicar no se escribe nada)')

  const cuenta = leerCuentaDeServicio()
  if (!cuenta) {
    console.error('✗ Falta el secreto FIREBASE_SERVICE_ACCOUNT.')
    process.exit(1)
  }
  const bucket = almacen()
  if (!bucket) {
    console.error('✗ No encuentro VITE_FIREBASE_STORAGE_BUCKET en app/.env.production.')
    process.exit(1)
  }
  const fs = await abrir(cuenta)
  const tokenStorage = await pedirToken(cuenta, AMBITO_STORAGE)
  let malos = 0

  for (const o of objetivos) {
    const datos = JSON.parse(readFileSync(o.json, 'utf8'))
    if (datos.app !== o.app) {
      console.error(`✗ ${o.json} es de «${datos.app}», no de «${o.app}».`)
      process.exit(1)
    }
    if (typeof datos.jsonPrueba !== 'string' || !Array.isArray(datos.videosPrueba)) {
      console.error(`✗ ${o.json} no trae la parte de la prueba gratis: es de un evaluar-curso.mjs viejo.`)
      process.exit(1)
    }
    const documentos = [
      { coleccion: 'curso', json: datos.json, lecciones: datos.lecciones, que: 'solo de pago' },
      { coleccion: 'cursoPrueba', json: datos.jsonPrueba, lecciones: datos.leccionesPrueba, que: 'también en la prueba' },
    ]
    console.log(`\n── ${o.app}`)
    for (const d of documentos) {
      const bytes = Buffer.byteLength(d.json, 'utf8')
      console.log(`   ${d.coleccion}/${o.app}: ${d.lecciones} lecciones ${d.que} · ${Math.round(bytes / 1024)} KB`)
      if (bytes > MAX_BYTES_DOC) {
        console.error(`✗ Pasa de ${MAX_BYTES_DOC / 1024} KB: Firestore no lo guardaría. Hay que partirlo.`)
        process.exit(1)
      }
      if (APLICAR) {
        const ruta = `projects/${cuenta.project_id}/databases/(default)/documents/${d.coleccion}/${o.app}`
        const ok = await fs.actualizar(ruta, { json: d.json, lecciones: d.lecciones, publicadoEl: new Date() })
        if (!ok) {
          console.error(`✗ Firestore no confirmó la escritura de ${d.coleccion}/${o.app}.`)
          process.exit(1)
        }
        console.log(`   ✓ Firestore ${d.coleccion}/${o.app} escrito`)
      } else {
        console.log(`   (escribiría Firestore ${d.coleccion}/${o.app})`)
      }
    }

    if (!o.videos) {
      console.log('   (sin carpeta de videos: no se tocan)')
      continue
    }
    if (!existsSync(o.videos)) {
      console.error(`   ⚠️ No existe la carpeta ${o.videos}: no se sube ningún video de ${o.app}.`)
      malos++
      continue
    }
    const archivos = readdirSync(o.videos).filter((a) => !a.startsWith('.')).sort()
    const plan = planVideos(archivos, [...datos.videosCerrados, ...datos.videosPrueba], datos.videosPublicos)
    if (plan.publicosEnCarpeta.length) console.log(`   ℹ️ ${plan.publicosEnCarpeta.length} archivos de lecciones GRATIS en la carpeta: no se suben (van en la página pública).`)
    if (plan.desconocidos.length) console.log(`   ⚠️ No sé de qué lección son, no se suben: ${plan.desconocidos.join(', ')}`)
    if (plan.faltan.length) {
      console.log(`   ⚠️ Faltan ${plan.faltan.length} videos cerrados: ${plan.faltan.join(', ')}`)
      malos++
    }

    const cuenta2 = { igual: 0, subiría: 0, subido: 0 }
    for (const a of plan.subir) {
      const ext = a.split('.').pop()
      const carpeta = carpetaDeVideo(a, datos.videosPrueba)
      const estado = await subirVideo(tokenStorage, bucket, `${carpeta}/${o.app}/videos/${a}`, readFileSync(join(o.videos, a)), TIPOS[ext])
      cuenta2[estado]++
    }
    console.log(`   Videos: ${cuenta2.subido} subidos · ${cuenta2.subiría} se subirían · ${cuenta2.igual} ya estaban iguales`)
  }

  if (malos) {
    console.error(`\n✗ Terminó con ${malos} aviso(s): mira arriba.`)
    process.exit(1)
  }
  console.log(APLICAR ? '\n✅ Curso cerrado publicado.' : '\n(no se escribió nada: falta --aplicar)')
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((e) => {
    console.error(`\n✗ ${e.message}`)
    process.exit(1)
  })
}

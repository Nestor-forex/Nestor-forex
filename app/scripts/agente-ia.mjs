// EL AGENTE DE IA QUE DECIDE SOLO — el programa que le pregunta cada día.
//
//     node scripts/agente-ia.mjs              solo mira (pregunta, NO guarda)
//     node scripts/agente-ia.mjs --aplicar    pregunta y guarda en Firestore
//
// Ver `src/lib/agenteIA.js` para qué es y las decisiones que no se ablandan.
//
// Una vez al día y por app: lee el barrido PUBLICADO de cada app (no gasta
// créditos de Twelve Data), le da la tabla a la IA (sin internet), comprueba la
// respuesta y guarda:
//   · `agenteIA/{id}`       una ficha por operación, que resuelve el robot de
//                           la práctica con las mismas reglas que las opiniones;
//   · `agenteIA_dias/{id}`  el día, también si decidió no operar o si la
//                           respuesta no valió.
//
// ⚠️ Vive en Swing y sirve a las DOS apps (lee los dos barridos), igual que el
// robot de la práctica: dos programas decidiendo lo mismo se pisarían.
//
// ⚠️ UNA DECISIÓN POR APP Y DÍA. Antes de preguntar mira si ese día ya tiene su
// documento; si lo tiene, no pregunta. Así varios disparos del mismo día no
// gastan dos veces ni deciden dos veces.

import { abrir, leerCuentaDeServicio } from './lib/firestore-rest.mjs'
import { DIRECCIONES, MODELOS, MODELO_ELEGIDO, preguntarQwen } from '../../puente-qwen/worker.js'
import { leerJson } from '../src/lib/qwenValidar.js'
import { APPS_AGENTE, fichaOperacionAgente, idDiaAgente, idOperacionAgente, tablaParaAgente, validarDecision } from '../src/lib/agenteIA.js'
import { mensajesAgente, VERSION_AGENTE } from './lib/agente-ia-instrucciones.mjs'
import { pedirDatoPrivado } from './lib/datos-privados.mjs'

const APLICAR = process.argv.includes('--aplicar')
// [app, ruta] dentro del repositorio privado de los datos (`datos-privados.mjs`).
const FUENTES = {
  swing: ['swing', 'estado/barrido.json'],
  intradia: ['intradia', 'estado/barrido.json'],
}
// Cuántas horas puede tener el barrido para decidir con él. Son los mismos que
// usa la pantalla para pintar «foto vieja» (`HORAS_VIEJO` de cada
// `useMarketData.js`): Swing publica dos veces al día, Intradía cada hora.
// Decidir con un barrido viejo sería decidir sobre otro mercado.
export const HORAS_MAX = Object.freeze({ swing: 26, intradia: 2 })

const MODELO = MODELOS[MODELO_ELEGIDO]

async function bajar(fuente, queEs) {
  try {
    const r = await pedirDatoPrivado(...fuente)
    if (!r.ok) {
      console.log(`  ⚠️ ${queEs}: HTTP ${r.status}`)
      return null
    }
    return await r.json()
  } catch (e) {
    console.log(`  ⚠️ ${queEs}: ${e?.message || e}`)
    return null
  }
}

console.log(`\nEl agente de IA que decide solo — ${APLICAR ? 'GUARDANDO' : 'solo mirar (no guarda nada)'}`)
console.log(`Modelo: ${MODELO} · instrucciones: ${VERSION_AGENTE} · sin internet\n`)

const llave = process.env.OPENROUTER_KEY || process.env.QWEN_KEY
if (!llave) {
  console.log('Sin configurar: falta el secreto OPENROUTER_KEY.\n')
  process.exit(0)
}
const cuenta = leerCuentaDeServicio(process.env)
if (APLICAR && !cuenta) {
  console.log('Sin configurar: falta FIREBASE_SERVICE_ACCOUNT, y sin eso no se puede guardar.\n')
  process.exit(1)
}
const bd = cuenta ? await abrir(cuenta) : null
const raiz = cuenta ? `projects/${cuenta.project_id}/databases/(default)/documents` : null

// Los días que ya están, para no decidir dos veces.
let diasHechos = new Set()
if (bd) {
  try {
    diasHechos = new Set((await bd.listar('agenteIA_dias')).map((d) => d.id))
  } catch (e) {
    console.log(`⚠️ No se pudo leer qué días ya están: ${e?.message || e}. No se pregunta nada, para no decidir dos veces.\n`)
    process.exit(1)
  }
}

let fallos = 0
const ahora = Date.now()
for (const app of APPS_AGENTE) {
  console.log(`── ${app === 'swing' ? 'Swing' : 'Intradía'} ──`)
  const idDia = idDiaAgente(app, ahora)
  if (diasHechos.has(idDia)) {
    console.log(`  hoy ya decidió (${idDia}). Nada que hacer.\n`)
    continue
  }
  const barrido = await bajar(FUENTES[app], `barrido de ${app}`)
  const edadH = barrido?.generadoEl ? (ahora - Date.parse(barrido.generadoEl)) / 3_600_000 : null
  if (!barrido || edadH === null || !Number.isFinite(edadH) || edadH > HORAS_MAX[app]) {
    console.log(`  barrido ${barrido ? `de hace ${edadH?.toFixed(1)} h` : 'no disponible'} (máximo ${HORAS_MAX[app]} h): hoy no se decide con datos viejos.\n`)
    continue
  }
  const tabla = tablaParaAgente(barrido, app)
  if (!tabla?.vela) {
    console.log('  el barrido no trae pares o vela: no se decide.\n')
    continue
  }
  console.log(`  vela ${tabla.vela} · ${tabla.pares.length} pares · barrido de hace ${edadH.toFixed(1)} h`)

  const r = await preguntarQwen({ llave, direccion: DIRECCIONES[0], modelo: MODELO, mensajes: mensajesAgente(tabla), maxTokens: 800, pensar: false, temperatura: 0.15 })
  if (!r.ok) {
    console.log(`  ⚠️ la IA no contestó (HTTP ${r.estado}): ${r.detalle}\n`)
    fallos++
    continue
  }
  // ⚠️ `preguntarQwen` devuelve el texto en `contenido` y el coste que manda
  // OpenRouter en `uso.cost` (en dólares).
  const { obj } = leerJson(r.contenido)
  const v = validarDecision(obj, tabla.pares.map((p) => p.par))
  const coste = typeof r.uso?.cost === 'number' ? r.uso.cost : null
  console.log(`  coste: ${coste != null ? `${(coste * 100).toFixed(2)} centavos` : 'n/d'} · ${r.ms} ms`)
  if (!v.valida) {
    console.log(`  ⚠️ respuesta NO VÁLIDA (${v.error}). Se anota el día sin operaciones.`)
    console.log(`     ${String(r.contenido).slice(0, 300).replace(/\s+/g, ' ')}`)
  } else if (!v.operaciones.length) {
    console.log('  decidió NO operar hoy.')
  } else {
    for (const o of v.operaciones) console.log(`  · ${o.par} ${o.lado} — ${o.motivo}`)
  }
  if (v.resumen) console.log(`  resumen: ${v.resumen}`)

  const fichas = v.operaciones.map((d) => fichaOperacionAgente({ app, decision: d, barrido, modelo: MODELO, version: VERSION_AGENTE }))
  if (fichas.some((f) => !f)) {
    console.log('  ⚠️ no se pudieron poner los niveles de alguna operación: el día queda como no válido.')
  }
  const valida = v.valida && fichas.every(Boolean)

  if (!APLICAR) {
    console.log('  (solo mirar: no se guarda)\n')
    continue
  }
  // ⚠️ Primero las operaciones y DESPUÉS el día. Si se cayera a medias, el día
  // no estaría marcado y el siguiente disparo volvería a preguntar; las
  // operaciones repetidas tienen el mismo identificador y no se duplican.
  try {
    const creado = new Date(ahora)
    if (valida) {
      for (const f of fichas) {
        const ok = await bd.actualizar(`${raiz}/agenteIA/${idOperacionAgente(f)}`, { ...f, creado })
        if (!ok) throw new Error('Firestore no confirmó una operación')
      }
    }
    const ok = await bd.actualizar(`${raiz}/agenteIA_dias/${idDia}`, {
      app,
      dia: idDia.slice(app.length + 1),
      vela: tabla.vela,
      n: valida ? fichas.length : 0,
      valida,
      error: valida ? '' : v.error || 'niveles',
      resumen: v.resumen,
      modelo: MODELO,
      version: VERSION_AGENTE,
      creado,
    })
    if (!ok) throw new Error('Firestore no confirmó el día')
    console.log('  ✓ guardado.\n')
  } catch (e) {
    console.log(`  ⚠️ no se pudo guardar: ${e?.message || e}\n`)
    fallos++
  }
}

if (fallos) {
  console.log(`⚠️ ${fallos} app(s) con fallo. El siguiente disparo del día lo reintenta.\n`)
  process.exit(1)
}

// Comprobaciones del robot de las cuentas abandonadas, sin internet.
// Solo Swing (el robot vive aquí). Lo que no se puede romper: nunca se toca la
// medición de la IA, la ficha va al final, el registro no lleva correo ni
// nombre, y el borrado nace APAGADO.

import { readFileSync } from 'node:fs'
import { planDeBorrado, registroDeBorrado, SUBCOLECCIONES_BORRAR, SUBCOLECCIONES_GUARDAR } from './lib/borrar-cuenta.mjs'

let fallos = 0
const ok = (cond, msg) => { if (cond) console.log(`  ✓ ${msg}`); else { fallos++; console.log(`  ✗ ${msg}`) } }
const B = 'projects/p/databases/(default)/documents'

console.log('\n1. Qué se borra')
const plan = planDeBorrado('u1', B, {
  sub: { trades: [`${B}/users/u1/trades/a`], practica: [`${B}/users/u1/practica/b`], opinionesIA: [`${B}/users/u1/opinionesIA/c`] },
  soporte: [`${B}/soporte/u1/mensajes/m1`],
  pushSubs: [{ uid: 'u1', ruta: `${B}/pushSubs/s1` }, { uid: 'otro', ruta: `${B}/pushSubs/s2` }],
  muro: [{ uid: 'u1', ruta: `${B}/muro/p1` }, { uid: 'otro', ruta: `${B}/muro/p2` }],
  opiniones: [{ uid: 'u1', ruta: `${B}/opiniones/o1` }],
  votaciones: ['v1'],
})
const r = plan.rutas
ok(r.includes(`${B}/users/u1/trades/a`) && r.includes(`${B}/users/u1/practica/b`), 'el diario y la práctica')
ok(r.includes(`${B}/soporte/u1/mensajes/m1`) && r.includes(`${B}/soporte/u1`), 'la conversación de soporte')
ok(r.includes(`${B}/pushSubs/s1`) && !r.includes(`${B}/pushSubs/s2`), 'solo SUS aparatos')
ok(r.includes(`${B}/muro/p1`) && !r.includes(`${B}/muro/p2`), 'solo SUS publicaciones del muro')
ok(r.includes(`${B}/opiniones/o1`) && r.includes(`${B}/opinionesPublicas/o1`), 'su opinión y la copia de la web')
ok(r.includes(`${B}/votaciones/v1/votos/u1`), 'sus votos')

console.log('\n2. ⚠️ Lo que NO se toca')
ok(!r.some((x) => x.includes('/opinionesIA/')), 'la medición de la IA')
ok(!SUBCOLECCIONES_BORRAR.includes('opinionesIA') && SUBCOLECCIONES_GUARDAR.includes('opinionesIA'), 'opinionesIA está en la lista de lo que se guarda')
ok(!r.includes(plan.ficha) && plan.ficha === `${B}/users/u1`, 'la ficha va aparte, al final')
let lanzo = false
try { planDeBorrado('a/b', B, {}) } catch { lanzo = true }
ok(lanzo, 'un uid con «/» no se acepta (no puede apuntar a otra ruta)')

console.log('\n3. El registro que se guarda')
const reg = registroDeBorrado({ email: 'x@y.co', nombre: 'Ana', numero: 'NF0001', plan: 'completa', aviso: { version: 'v', el: '2026-01-01T00:00:00Z' }, creado: '2025-01-01T00:00:00Z' }, '2028-01-01')
ok(!('email' in reg) && !('nombre' in reg) && !JSON.stringify(reg).includes('x@y.co'), 'sin correo ni nombre')
ok(reg.numero === 'NF0001' && reg.plan === 'completa' && reg.avisoVersion === 'v' && reg.borradoEl === '2028-01-01', 'con el número, el plan, el aviso aceptado y la fecha')

console.log('\n4. El robot')
const robot = readFileSync(new URL('./borrar-abandonadas.mjs', import.meta.url), 'utf8')
ok(/^const BORRADO_ENCENDIDO = false$/m.test(robot), 'nace APAGADO (temporada de «solo mirar»)')
ok(/BORRADO_ENCENDIDO && APLICAR/.test(robot), 'borra solo con las dos llaves')
ok(/estadoAbandono/.test(robot), 'usa la misma cuenta que la pantalla')
ok(!/console\.(log|error)\([^\n]*\.(email|nombre)\b/.test(robot), 'no imprime correos ni nombres')
const cv = readFileSync(new URL('./cerrar-vencidos.mjs', import.meta.url), 'utf8')
ok(!/console\.(log|error)\([^\n]*\.(email|nombre)\b/.test(cv) && !/protegido: \$\{admin\}/.test(cv), 'el robot de vencimientos tampoco imprime correos ni nombres (registro público)')
const wf = readFileSync(new URL('../../.github/workflows/abandonadas.yml', import.meta.url), 'utf8')
ok(/contents:\s*read/.test(wf), 'el workflow solo lee el repositorio')
ok(/FIREBASE_SERVICE_ACCOUNT/.test(wf), 'y usa la cuenta de servicio')

console.log(fallos ? `\n✗ ${fallos} comprobación(es) fallaron` : '\n✓ todo bien')
process.exit(fallos ? 1 : 0)

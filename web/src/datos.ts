// Los números de la página.
//
// ⚠️ Los que ya existen en el código de las apps se IMPORTAN de allí, no se
// copian: si un día cambian los días de prueba, las preguntas al Asistente, las
// lecciones o el listón de 150 operaciones, la página cambia sola. Una cifra
// escrita a mano dos veces se separa en silencio (ya pasó: «55 %» en un texto
// durante meses mientras la medición decía otra cosa).
//
// Lo que NO vive en las apps (los precios, que los cobrará la pasarela, y las
// direcciones) se escribe aquí, en UN solo sitio.

import { DIAS_PRUEBA, FUNDADORES_MAX, PLANES } from '../../app/src/lib/planes.js'
import { OPS_PARA_CREER } from '../../app/src/lib/sombra.js'
import { margen } from '../../app/src/lib/diagnostico.js'
import { MODULOS, GRATIS } from '../../app/src/lib/curso.js'

export { DIAS_PRUEBA, FUNDADORES_MAX, OPS_PARA_CREER }

export const MODULOS_CURSO = MODULOS.length
export const LECCIONES_CURSO = MODULOS.reduce((s, m) => s + m.lecciones.length, 0)
export const LECCIONES_GRATIS = GRATIS.length

export const PREGUNTAS = {
  completa: PLANES.completa.consultas,
  una: PLANES.swing.consultas,
  prueba: PLANES.prueba.consultas,
}
export const PRUEBA_CON_INTERNET = PLANES.prueba.internet

// El ejemplo del margen de error, calculado con la MISMA cuenta que la app
// (`margen` de diagnostico.js), nunca un número inventado.
export const EJEMPLO_OPS = 15
export const EJEMPLO_PCT = 87
export const EJEMPLO_MARGEN = margen(EJEMPLO_OPS)

// Precios decididos el 2026-12-14 (USD al mes). Los cobra la pasarela, que
// todavía no está elegida.
export const PRECIOS = {
  completa: { normal: '24,99', fundador: '18,99' },
  una: { normal: '16,99', fundador: '12,99' },
}
export const ANOS_FUNDADOR = 2

// ⚠️ Mientras no haya pasarela de cobro, el botón principal lleva a la app de
// Swing, donde se crea la cuenta (la prueba abre las dos apps). Cuando exista
// el dominio y el cobro, se cambia AQUÍ y en ningún otro sitio.
export const URL_SWING = 'https://nestor-forex.github.io/Nestor-forex/'
export const URL_INTRADIA = 'https://nestor-forex.github.io/Nestor-forex-intradia/'
export const URL_PRUEBA = URL_SWING

// ⚠️ Vacío a propósito hasta que exista el correo de soporte del dominio
// propio. Mientras esté vacío, la página NO enseña ningún correo.
export const CORREO_SOPORTE = ''

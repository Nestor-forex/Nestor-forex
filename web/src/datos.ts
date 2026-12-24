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
import { MODULOS, GRATIS, EN_PRUEBA } from '../../app/src/lib/curso.js'

export { DIAS_PRUEBA, FUNDADORES_MAX, OPS_PARA_CREER }

export const MODULOS_CURSO = MODULOS.length
export const LECCIONES_CURSO = MODULOS.reduce((s, m) => s + m.lecciones.length, 0)
export const LECCIONES_GRATIS = GRATIS.length
// Las que se abren en la prueba gratis (las gratis y seis más, 2026-12-19).
export const LECCIONES_PRUEBA = EN_PRUEBA.length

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

// El correo de soporte del dominio propio (Zoho Mail, 2026-12-24). Es el MISMO
// de `app/src/lib/soporte.js`, y `revisar-textos.mjs` falla si se separan.
// Si se vacía, la página deja de enseñar un correo.
export const CORREO_SOPORTE = 'soporte@nestorforexdesk.com'

// ── Lo que cambia entre las dos apps (2026-12-19) ──────────────────────────
// Swing se lee de su propio código. Intradía vive en OTRO repositorio y este
// build no lo tiene, así que sus números van escritos a mano y los compara
// `scripts/revisar-textos.mjs` contra su `marketCalc.js` cuando el clon está
// al lado (como en las sesiones de trabajo).
import { VENTANAS_FUERZA, PERIODOS_MEDIAS } from '../../app/src/lib/marketCalc.js'
export const PARAMETROS = {
  swing: { fuerza: VENTANAS_FUERZA, ema: PERIODOS_MEDIAS.ema.slice(0, 2), unidad: 'días' },
  intradia: { fuerza: [1, 4, 24], ema: [9, 21], unidad: 'horas' },
}

// Los módulos del curso, con cuáles se pueden ver gratis.
export const MODULOS_LISTA = MODULOS.map((m) => ({
  titulo: m.titulo,
  lecciones: m.lecciones.length,
  gratis: m.lecciones.filter((id) => GRATIS.includes(id)).length,
}))

// Las capturas: TODAS son de la app de verdad, con los datos de mercado
// publicados ese día y un usuario de EJEMPLO (nunca la cuenta de nadie). Se
// sacan con el banco de grabación de los videos. Si se cambian, cambiar la
// fecha: la página la dice al lado de cada una.
export const FECHA_CAPTURAS = '19 de diciembre de 2026'

// Lo que se compara con TradingView sale de su página de precios. La fecha va
// en la página: si cambian sus planes, la comparación se tiene que revisar.
export const TRADINGVIEW = { indicadoresBasic: 2, consultado: '19 de diciembre de 2026', url: 'https://www.tradingview.com/pricing/' }

// El contador de plazas de fundador lo lee el navegador de aquí (lo escribe el
// robot de la práctica cada 15 minutos). Si no responde, la página no enseña
// ningún número: nunca uno inventado.
export const URL_FUNDADORES = 'https://firestore.googleapis.com/v1/projects/nestor-forex/databases/(default)/documents/publico/fundadores'

// Las opiniones que el desarrollador publicó (sin correo ni uid). Las lee cualquiera, sin sesión.
export const URL_OPINIONES = 'https://firestore.googleapis.com/v1/projects/nestor-forex/databases/(default)/documents/opinionesPublicas'

// El promedio de TODAS las calificaciones (lo publica el robot cada 15 minutos). Solo números.
export const URL_CALIFICACIONES = 'https://firestore.googleapis.com/v1/projects/nestor-forex/databases/(default)/documents/publico/calificaciones'

// La autoridad de protección al consumidor de Colombia (artículo 50 de la Ley
// 1480). El pie de TODAS las páginas lleva este enlace; revisar-textos.mjs lo exige.
export const URL_SIC = 'https://www.sic.gov.co/'

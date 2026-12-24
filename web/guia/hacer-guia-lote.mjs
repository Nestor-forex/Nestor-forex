// LA GUÍA GRATIS EN PDF: «Cómo calcular el lote para no vaciar tu cuenta»
// (2026-12-24). Es el «imán de clientes» que aprobó Néstor: se regala a cambio
// del correo en la página web, cuando la web y su política de privacidad lo
// permitan.
//
// Cómo se hace (desde `web/`):  npm run guia
// Sale en `guia/guia-lote.pdf`.
//
// ⚠️ LOS NÚMEROS NO SE ESCRIBEN A MANO. Salen del MISMO código de las apps:
// `calcularLote` (la calculadora y el Analizador), `aciertoDeEquilibrio` (el
// laboratorio), `LOTE_MINIMO`, los frenos sugeridos del perfil de riesgo y el
// ejemplo de la lección m2-3 (`ACIERTOS_LOTE`). Si un día cambia una cuenta en
// la app, la guía cambia al volver a hacerla.
//
// ⚠️ Lo único inventado son DOS PRECIOS DE EJEMPLO (USD/JPY y el euro contra
// el dólar), para enseñar que el valor del pip depende del precio. La guía los
// rotula como ejemplo.
//
// ⚠️ La guía pasa por la MISMA lista de palabras prohibidas que la página web
// (`scripts/prohibidas.mjs`): nada de «señales», ni el bróker, ni empresas de
// IA, ni promesas. Si aparece una, no se hace el PDF.
//
// ⚠️ La guía NO dice hacia dónde operar ni qué par elegir. Enseña una cuenta.

import { writeFileSync, mkdirSync, copyFileSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { createRequire } from 'node:module'

import { calcularLote, pipUSD, LOTE_MINIMO } from '../../app/src/lib/calc.js'
import { aciertoDeEquilibrio } from '../../app/src/lib/laboratorio.js'
import { SUGERIDO, frenoEnDolares, operacionesHastaElFreno } from '../../app/src/lib/perfilRiesgo.js'
import { ACIERTOS_LOTE } from '../../app/src/lib/curso/base.js'
import { CORREO_SOPORTE } from '../../app/src/lib/soporte.js'
import { DIAS_PRUEBA } from '../../app/src/lib/planes.js'
import { PROHIBIDAS } from '../scripts/prohibidas.mjs'

// Playwright viene instalado en la máquina, no en este proyecto: `require` lo
// encuentra y `import` no.
const { chromium } = createRequire(import.meta.url)('playwright')

const AQUI = dirname(fileURLToPath(import.meta.url))
const SALIDA = join(AQUI, 'guia-lote.pdf')
// La copia que se descarga desde el Curso de las apps (2026-12-24). La de
// Intradía se copia de aquí a mano (`app/public/curso/guia-lote.pdf` de su
// repositorio) y `prueba-curso.mjs` avisa si quedan distintas.
const COPIAS = [
  join(AQUI, '../../app/public/curso/guia-lote.pdf'),
  join(AQUI, '../../../nestor-forex-intradia/app/public/curso/guia-lote.pdf'),
]
const FECHA = 'Diciembre de 2026'
const DOMINIO = 'nestorforexdesk.com'
const FRANJA = 'Operar forex tiene un riesgo alto y puedes perder tu capital. Nestor Forex es información y formación, no asesoría financiera.'

// ── Números en español: coma decimal, punto de miles ──────────────────────
const num = (n, d = 2) => n.toLocaleString('es-CO', { minimumFractionDigits: d, maximumFractionDigits: d })
const usd = (n, d = 2) => `${num(n, d)} USD`
const pct = (n, d = 0) => `${num(n * 100, d)} %`

// ── 1. El ejemplo de la lección m2-3: acertar más y perder ────────────────
const FALLOS_LOTE = 10 - ACIERTOS_LOTE
const GANADO = ACIERTOS_LOTE * 10
const PERDIDO = FALLOS_LOTE * 30
if (!(ACIERTOS_LOTE > FALLOS_LOTE && GANADO < PERDIDO)) throw new Error('el ejemplo ya no enseña «acertar más y perder»')

// ── 2. Diez pérdidas seguidas, y lo que cuesta recuperar ──────────────────
const CAPITAL = 1000
const RACHA = 10
const racha = [0.01, 0.02, 0.05, 0.1].map((r) => ({ r, queda: CAPITAL * (1 - r) ** RACHA }))
const recuperar = [0.1, 0.2, 0.3, 0.5].map((p) => ({ p, hace: p / (1 - p) }))

// ── 3. El valor del pip ───────────────────────────────────────────────────
// Precios de EJEMPLO, rotulados así en la guía. `tasas[c]` = unidades de c por dólar.
const TASAS_EJEMPLO = { JPY: 150, CAD: 1.4, EUR: 0.86 }
const pipEurUsd = pipUSD('EUR/USD', TASAS_EJEMPLO)
const pipUsdJpy = pipUSD('USD/JPY', TASAS_EJEMPLO)
const pipUsdCad = pipUSD('USD/CAD', TASAS_EJEMPLO)
const enEuros = calcularLote({ capital: CAPITAL, riesgoPct: 1, pips: 25, par: 'EUR/USD', tasas: TASAS_EJEMPLO, moneda: 'EUR' })

// ── 4. La fórmula con números, y la tabla ─────────────────────────────────
const lote = (capital, riesgoPct, pips, par = 'EUR/USD', tasas = TASAS_EJEMPLO) => calcularLote({ capital, riesgoPct, pips, par, tasas })
const ej25 = lote(CAPITAL, 1, 25)
const ej50 = lote(CAPITAL, 1, 50)
const ejJpy = lote(CAPITAL, 1, 25, 'USD/JPY')
if (!(ej25.ok && ej50.ok && ejJpy.ok)) throw new Error('calcularLote no dio el ejemplo')
const CAPITALES = [500, 1000, 5000, 10000]
const STOPS = [20, 40, 80, 150]
const celdaLote = (r) => (r.bajoMinimo ? `<span class="bajo">&lt; 0,01</span>` : num(r.lote))

// ── 5. El lote mínimo ─────────────────────────────────────────────────────
const minimo = lote(500, 1, 150)
if (!minimo.bajoMinimo) throw new Error('el ejemplo del lote mínimo ya no cae por debajo de 0,01')

// ── 6. R/B y acierto para no perder (la cuenta del laboratorio) ───────────
const rbs = [0.5, 1, 1.5, 2, 3].map((rb) => ({ rb, eq: aciertoDeEquilibrio(rb) }))

// ── 7. El freno del día (los que sugiere «Mi perfil de riesgo») ───────────
const frenoUsd = frenoEnDolares({ capital: CAPITAL, limiteDiarioPct: SUGERIDO.limiteDiarioPct })
const hastaFreno = operacionesHastaElFreno({ riesgoPct: 1, limiteDiarioPct: SUGERIDO.limiteDiarioPct })
if (!(frenoUsd > 0 && hastaFreno > 0)) throw new Error('el freno del día no salió')

// ── El documento ──────────────────────────────────────────────────────────
const pie = (n) => `<footer><span>${FRANJA}</span><span class="n">${n}</span></footer>`

const html = `<!doctype html>
<html lang="es"><head><meta charset="utf-8">
<title>Cómo calcular el lote para no vaciar tu cuenta</title>
<style>
  @page { size: A4; margin: 0; }
  * { box-sizing: border-box; }
  body { margin: 0; font-family: "Inter", sans-serif; color: #1F2937; font-size: 10.5pt; line-height: 1.5; }
  .pag { width: 210mm; height: 297mm; padding: 20mm 18mm 26mm; position: relative; page-break-after: always; overflow: hidden; }
  .pag:last-child { page-break-after: auto; }
  h1, h2, h3 { font-family: "Inter Display", "Inter", sans-serif; color: #0B1F3A; line-height: 1.2; margin: 0 0 4mm; }
  h2 { font-size: 20pt; }
  h3 { font-size: 12.5pt; margin-top: 6mm; }
  p { margin: 0 0 3mm; }
  .paso { font-size: 9pt; font-weight: 700; letter-spacing: .12em; text-transform: uppercase; color: #0F766E; margin-bottom: 2mm; }
  .caja { border-radius: 3mm; padding: 4mm 5mm; margin: 4mm 0; }
  .clave { background: #E6F7F5; border-left: 1.5mm solid #14B8A6; }
  .ojo { background: #FEF3C7; border-left: 1.5mm solid #F59E0B; color: #78350F; }
  .formula { background: #0B1F3A; color: #fff; font-size: 13pt; text-align: center; padding: 6mm; border-radius: 3mm; margin: 5mm 0; }
  .formula small { display: block; font-size: 10pt; color: #99F6E4; margin-top: 2mm; }
  table { width: 100%; border-collapse: collapse; margin: 3mm 0 4mm; font-size: 10pt; }
  th { background: #0B1F3A; color: #fff; font-weight: 600; text-align: left; padding: 2mm 3mm; }
  td { padding: 2mm 3mm; border-bottom: .3mm solid #E5E7EB; }
  td.num, th.num { text-align: right; font-variant-numeric: tabular-nums; }
  .bajo { color: #B45309; font-weight: 600; }
  ul { margin: 0 0 3mm; padding-left: 5mm; }
  li { margin-bottom: 1.5mm; }
  footer { position: absolute; left: 18mm; right: 18mm; bottom: 10mm; display: flex; gap: 6mm; justify-content: space-between; align-items: flex-end; font-size: 7.5pt; color: #78350F; background: #FEF3C7; padding: 2mm 3mm; border-radius: 1.5mm; }
  footer .n { color: #0B1F3A; font-weight: 700; white-space: nowrap; }
  /* Portada */
  .portada { background: #0B1F3A; color: #fff; display: flex; flex-direction: column; justify-content: space-between; }
  .portada h1 { color: #fff; font-size: 34pt; margin-top: 30mm; }
  .portada .sub { font-size: 14pt; color: #99F6E4; max-width: 150mm; }
  .portada .marca { font-size: 12pt; font-weight: 700; letter-spacing: .08em; }
  .portada .marca span { color: #14B8A6; }
  .portada footer { position: static; margin-top: 8mm; }
  .linea { height: 1mm; width: 40mm; background: #14B8A6; margin: 6mm 0; }
  /* Hoja de trabajo */
  .campo { display: flex; align-items: flex-end; gap: 3mm; margin: 5mm 0; font-size: 11pt; }
  .campo b { white-space: nowrap; }
  .campo span.l { flex: 1; border-bottom: .4mm solid #9CA3AF; height: 6mm; }
  .check li { list-style: none; margin-left: -5mm; }
  .check li::before { content: "☐  "; color: #0F766E; font-weight: 700; }
  .dos { display: grid; grid-template-columns: 1fr 1fr; gap: 6mm; }
</style></head><body>

<!-- 1 · Portada -->
<section class="pag portada">
  <div>
    <div class="marca">NESTOR <span>FOREX</span> DESK</div>
    <h1>Cómo calcular el lote para no vaciar tu cuenta</h1>
    <div class="linea"></div>
    <p class="sub">Una guía gratis, paso a paso, para que cada operación que sale mal te cueste exactamente lo que decidiste, y nada más.</p>
  </div>
  <div>
    <p>Guía gratis · ${FECHA} · ${DOMINIO}</p>
    <footer><span>${FRANJA}</span></footer>
  </div>
</section>

<!-- 2 · Por qué importa -->
<section class="pag">
  <div class="paso">Antes de empezar</div>
  <h2>Puedes acertar más veces de las que fallas y aun así perder dinero</h2>
  <p>Mucha gente cree que en forex lo único que importa es acertar la dirección. No es así. Un lote mal calculado te puede vaciar la cuenta aunque aciertes más de lo que fallas. Un lote bien calculado hace que cada error te cueste exactamente lo que decidiste.</p>
  <div class="caja ojo">
    <b>Un ejemplo con números.</b> Haces 10 operaciones. Aciertas ${ACIERTOS_LOTE} y en cada una ganas 10 USD. Pero las ${FALLOS_LOTE} que fallas las abriste con un lote tres veces más grande, sin calcularlo, y en cada una pierdes 30 USD.
    <table>
      <tr><td>${ACIERTOS_LOTE} aciertos × 10 USD</td><td class="num">+${usd(GANADO, 0)}</td></tr>
      <tr><td>${FALLOS_LOTE} fallos × 30 USD</td><td class="num">−${usd(PERDIDO, 0)}</td></tr>
      <tr><td><b>Resultado</b></td><td class="num"><b>−${usd(PERDIDO - GANADO, 0)}</b></td></tr>
    </table>
    Acertaste ${ACIERTOS_LOTE} de cada 10 y perdiste dinero. El problema no fue la dirección: fue el tamaño.
  </div>
  <h3>Lo que vas a aprender</h3>
  <ul>
    <li><b>Paso 1.</b> Decidir cuánto dinero arriesgas en cada operación.</li>
    <li><b>Paso 2.</b> Medir a cuántos pips está tu Stop-loss.</li>
    <li><b>Paso 3.</b> Saber cuánto vale un pip en el par que operas.</li>
    <li><b>Paso 4.</b> Juntarlo todo en una cuenta y sacar el lote.</li>
  </ul>
  <p>Al final tienes una hoja de trabajo para imprimir, los errores más comunes y lo que esta guía no te dice.</p>
  <div class="caja clave"><b>Lo que necesitas:</b> una calculadora (la del teléfono sirve), tu capital y tu plataforma de operar abierta para ver dónde pondrías el Stop-loss.</div>
  ${pie(2)}
</section>

<!-- 3 · Paso 1 -->
<section class="pag">
  <div class="paso">Paso 1</div>
  <h2>Decide cuánto arriesgas, en porcentaje y siempre el mismo</h2>
  <p>El riesgo de una operación es lo que pierdes si el precio toca tu Stop-loss. Quien empieza piensa en cuánto puede ganar; quien dura en el mercado piensa primero en cuánto puede perder.</p>
  <p>La costumbre más extendida es arriesgar entre el 1 % y el 2 % del capital en cada operación, y que sea siempre el mismo porcentaje. El porcentaje lo decides tú; lo importante es que no cambie según el humor del día.</p>
  <h3>Por qué pequeño: las malas rachas pasan aunque lo hagas todo bien</h3>
  <p>Esto queda de ${usd(CAPITAL, 0)} después de ${RACHA} pérdidas seguidas, según cuánto arriesgues cada vez:</p>
  <table>
    <tr><th>Riesgo por operación</th><th class="num">Te queda</th><th class="num">Perdiste</th></tr>
    ${racha.map(({ r, queda }) => `<tr><td>${pct(r)}</td><td class="num">${usd(queda, 0)}</td><td class="num">${pct(1 - queda / CAPITAL)}</td></tr>`).join('')}
  </table>
  <h3>Y recuperar cuesta más que perder</h3>
  <table>
    <tr><th>Si pierdes…</th><th class="num">para volver al principio tienes que ganar…</th></tr>
    ${recuperar.map(({ p, hace }) => `<tr><td>${pct(p)}</td><td class="num">${pct(hace, hace * 100 % 1 ? 1 : 0)}</td></tr>`).join('')}
  </table>
  <div class="formula">dinero que arriesgas = capital × porcentaje<small>${usd(CAPITAL, 0)} × 1 % = ${usd(CAPITAL * 0.01, 0)}</small></div>
  ${pie(3)}
</section>

<!-- 4 · Pasos 2 y 3 -->
<section class="pag">
  <div class="paso">Paso 2</div>
  <h2>Mide a cuántos pips está tu Stop-loss</h2>
  <p>El Stop-loss es el precio en el que la operación se cierra perdiendo. Se pone <b>antes</b> de abrir, cuando todavía estás tranquilo. La distancia entre tu entrada y el Stop-loss, contada en pips, es lo que necesitas para la cuenta.</p>
  <ul>
    <li>En casi todos los pares, un pip es el <b>cuarto decimal</b>: de 1,1000 a 1,1025 hay 25 pips.</li>
    <li>En los pares con el yen (USD/JPY, EUR/JPY…), es el <b>segundo decimal</b>: de 150,00 a 150,25 hay 25 pips.</li>
  </ul>
  <div class="caja ojo">El Stop-loss <b>no</b> se pone donde te sale un lote cómodo. Se pone donde tu análisis dice que la idea dejó de valer, teniendo en cuenta cuánto se mueve el par normalmente. Primero el Stop-loss, después el lote. Nunca al revés.</div>

  <div class="paso" style="margin-top:8mm">Paso 3</div>
  <h2>Averigua cuánto vale un pip</h2>
  <p>El valor del pip es cuánto ganas o pierdes por cada pip con <b>un lote entero</b> (100.000 unidades). Depende del par y de la moneda de tu cuenta.</p>
  <table>
    <tr><th>Par (cuenta en dólares)</th><th class="num">Valor de 1 pip por lote</th></tr>
    <tr><td>EUR/USD, GBP/USD, AUD/USD… (dólar al final)</td><td class="num">${usd(pipEurUsd)}, siempre</td></tr>
    <tr><td>USD/JPY con el precio en ${num(TASAS_EJEMPLO.JPY, 0)} (ejemplo)</td><td class="num">${usd(pipUsdJpy)}</td></tr>
    <tr><td>USD/CAD con el precio en ${num(TASAS_EJEMPLO.CAD)} (ejemplo)</td><td class="num">${usd(pipUsdCad)}</td></tr>
  </table>
  <p>Con el dólar al final, el pip vale lo mismo siempre. En los demás pares cambia con el precio: los de arriba son <b>precios de ejemplo</b>, no los de hoy.</p>
  <div class="caja clave"><b>¿Tu cuenta está en euros?</b> Entonces el pip se pasa a euros. Con un precio de ejemplo de 1 dólar = ${num(TASAS_EJEMPLO.EUR)} euros, un pip de EUR/USD vale ${num(enEuros.pip)} EUR por lote en vez de 10 USD.</div>
  <p>Tu plataforma de operar o tu bróker te dicen el valor exacto del pip en cada par. Si dudas, úsalo de ahí.</p>
  ${pie(4)}
</section>

<!-- 5 · Paso 4 -->
<section class="pag">
  <div class="paso">Paso 4</div>
  <h2>Junta todo y saca el lote</h2>
  <div class="formula">lote = dinero que arriesgas ÷ (pips del Stop-loss × valor del pip)<small>${usd(CAPITAL * 0.01, 0)} ÷ (25 × ${num(pipEurUsd, 0)}) = ${num(ej25.lote)} lotes</small></div>
  <h3>El mismo riesgo con dos Stop-loss distintos</h3>
  <p>Capital ${usd(CAPITAL, 0)}, riesgo del 1 % (${usd(ej25.riesgoUsd, 0)}), EUR/USD:</p>
  <table>
    <tr><th>Stop-loss</th><th class="num">Cuenta</th><th class="num">Lote</th><th class="num">Si toca el Stop-loss pierdes</th></tr>
    <tr><td>25 pips</td><td class="num">${num(ej25.riesgoUsd, 0)} ÷ (25 × 10)</td><td class="num">${num(ej25.lote)}</td><td class="num">${usd(ej25.riesgoUsd, 0)}</td></tr>
    <tr><td>50 pips</td><td class="num">${num(ej50.riesgoUsd, 0)} ÷ (50 × 10)</td><td class="num">${num(ej50.lote)}</td><td class="num">${usd(ej50.riesgoUsd, 0)}</td></tr>
  </table>
  <p><b>Con el Stop-loss lejos, el lote baja. Con el Stop-loss cerca, sube. Lo que se queda igual es lo que arriesgas.</b> Ese es todo el secreto.</p>
  <p>En USD/JPY (precio de ejemplo ${num(TASAS_EJEMPLO.JPY, 0)}), con el mismo riesgo y 25 pips: ${num(ejJpy.riesgoUsd, 0)} ÷ (25 × ${num(pipUsdJpy)}) = ${num(ejJpy.lote)} lotes.</p>
  <h3>Tabla rápida: EUR/USD, arriesgando el 1 %</h3>
  <table>
    <tr><th>Capital</th>${STOPS.map((s) => `<th class="num">SL ${s} pips</th>`).join('')}</tr>
    ${CAPITALES.map((c) => `<tr><td>${usd(c, 0)}</td>${STOPS.map((s) => `<td class="num">${celdaLote(lote(c, 1, s))}</td>`).join('')}</tr>`).join('')}
  </table>
  <p style="font-size:9pt">Lote redondeado al centésimo más cercano (al abrir, mejor hacia abajo: ver la página siguiente). «&lt; 0,01» quiere decir que el lote que arriesga el 1 % es más pequeño que el mínimo que deja abrir un bróker (ver la página siguiente).</p>
  ${pie(5)}
</section>

<!-- 6 · Lote mínimo y redondeo -->
<section class="pag">
  <div class="paso">Dos detalles que casi nadie cuenta</div>
  <h2>El lote mínimo y el redondeo</h2>
  <h3>1. Hay un lote mínimo: ${num(LOTE_MINIMO)}</h3>
  <p>La mayoría de los brókeres no dejan abrir menos de ${num(LOTE_MINIMO)} lotes (un microlote). Si tu cuenta te da un número más pequeño, <b>no lo puedes abrir así</b>.</p>
  <div class="caja ojo">
    <b>Ejemplo:</b> capital de 500 USD, riesgo del 1 % (${usd(minimo.riesgoUsd, 0)}), Stop-loss a 150 pips en EUR/USD. La cuenta da ${num(minimo.lote, 4)} lotes. Con el mínimo de ${num(LOTE_MINIMO)} lotes estarías arriesgando ${usd(minimo.riesgoMinimoUsd)}, o sea el ${pct(minimo.riesgoMinimoUsd / 500, 1)} de tu capital, no el 1 % que querías.
  </div>
  <p>¿Qué hacer? Eso lo decides tú, pero conviene saber las opciones: no abrir esa operación, buscar una idea con el Stop-loss más cerca (si tu análisis lo justifica, no para que el lote cuadre), o aceptar conscientemente que esa vez arriesgas más. Lo que no conviene es abrir el mínimo sin darte cuenta de lo que arriesgas.</p>
  <h3>2. El lote se redondea, y eso mueve el riesgo un poco</h3>
  <p>Los lotes van de ${num(LOTE_MINIMO)} en ${num(LOTE_MINIMO)}. Si la cuenta te da 0,037, abrirás 0,03 o 0,04. Redondear <b>hacia abajo</b> arriesga un poco menos de lo que decidiste; hacia arriba, un poco más. Con capitales pequeños, esa diferencia pesa más.</p>
  <div class="caja clave"><b>Regla práctica:</b> si dudas, redondea hacia abajo. Arriesgar un poco menos nunca te saca del juego.</div>
  <h3>3. Lo que la cuenta no incluye</h3>
  <p>El <b>spread</b> (lo que cobra el bróker al abrir) y el <b>swap</b> (lo que se paga o se cobra por dejar la operación abierta de noche) se suman a lo que arriesgas. Con Stop-loss cortos, el spread pesa más.</p>
  ${pie(6)}
</section>

<!-- 7 · R/B y freno -->
<section class="pag">
  <div class="paso">Para ir más allá</div>
  <h2>El tamaño no basta: también cuenta cuánto buscas ganar</h2>
  <p>La relación riesgo/beneficio (R/B) compara la distancia al Take-profit con la distancia al Stop-loss. 1:2 quiere decir que puedes ganar el doble de lo que arriesgas. De ahí sale cuántas veces hace falta acertar para no perder (sin contar costes):</p>
  <table>
    <tr><th>R/B</th><th class="num">Hace falta acertar para quedar igual</th></tr>
    ${rbs.map(({ rb, eq }) => `<tr><td>1:${num(rb, rb % 1 ? 1 : 0)}</td><td class="num">${eq} %</td></tr>`).join('')}
  </table>
  <div class="formula">acierto para no perder = 1 ÷ (1 + R/B)<small>con 1:2 → 1 ÷ 3 = ${aciertoDeEquilibrio(2)} %</small></div>
  <div class="caja ojo">Un R/B alto no hace ganar por sí solo: reparte el resultado entre cuántas veces aciertas y cuánto ganas cuando aciertas. Cuanto más lejos el Take-profit, menos veces llega.</div>
  <h3>Y un freno para el día</h3>
  <p>Además del riesgo por operación, mucha gente se pone un límite de pérdida diaria. Con ${usd(CAPITAL, 0)} y un freno del ${num(SUGERIDO.limiteDiarioPct, 0)} %, el día se acaba al perder ${usd(frenoUsd, 0)}: arriesgando el 1 %, eso son ${hastaFreno} operaciones perdidas. También sirve parar después de ${SUGERIDO.maxPerdidasSeguidas} pérdidas seguidas. Los números los eliges tú; lo que importa es decidirlos antes de empezar el día, no en caliente.</p>
  ${pie(7)}
</section>

<!-- 8 · Hoja de trabajo -->
<section class="pag">
  <div class="paso">Para imprimir</div>
  <h2>Tu hoja de trabajo, antes de cada operación</h2>
  <div class="campo"><b>Par:</b><span class="l"></span><b>Fecha:</b><span class="l"></span></div>
  <div class="campo"><b>Capital:</b><span class="l"></span><b>Riesgo (%):</b><span class="l"></span></div>
  <div class="campo"><b>1. Dinero que arriesgo (capital × %):</b><span class="l"></span></div>
  <div class="campo"><b>2. Pips hasta el Stop-loss:</b><span class="l"></span></div>
  <div class="campo"><b>3. Valor de 1 pip por lote:</b><span class="l"></span></div>
  <div class="campo"><b>4. Lote = (1) ÷ ((2) × (3)):</b><span class="l"></span></div>
  <div class="campo"><b>Lote que abro (redondeado):</b><span class="l"></span><b>¿≥ ${num(LOTE_MINIMO)}?</b><span class="l"></span></div>
  <div class="campo"><b>Si toca el Stop-loss pierdo:</b><span class="l"></span><b>R/B:</b><span class="l"></span></div>
  <h3>Los cinco errores más comunes</h3>
  <ul class="check">
    <li>Usar siempre el mismo lote, sin mirar dónde está el Stop-loss.</li>
    <li>Mover el Stop-loss para que el lote «salga bonito».</li>
    <li>Subir el porcentaje después de una pérdida para recuperar rápido.</li>
    <li>Olvidar que en los pares sin el dólar al final el valor del pip cambia con el precio.</li>
    <li>Abrir el lote mínimo sin darse cuenta de que así se arriesga más de lo decidido.</li>
  </ul>
  ${pie(8)}
</section>

<!-- 9 · Lo que no dice, aviso, y la app -->
<section class="pag">
  <div class="paso">Para terminar</div>
  <h2>Lo que esta guía no te dice</h2>
  <ul>
    <li><b>No te dice si una operación es buena.</b> Solo que, si sale mal, pierdes lo que decidiste.</li>
    <li><b>No te dice hacia dónde va el precio</b>, ni qué par operar, ni cuándo entrar.</li>
    <li><b>No garantiza ningún resultado.</b> Calcular bien el lote no hace ganar: evita que un error te saque del juego.</li>
  </ul>
  <div class="caja ojo"><b>Aviso de riesgo.</b> Operar forex tiene un riesgo alto y puedes perder todo tu capital. Esta guía es formación, no asesoría financiera ni una recomendación de operar. Los ejemplos usan números y precios inventados para enseñar la cuenta. Las decisiones de operar, y sus resultados, son tuyos.</div>
  <h3>Si no quieres hacer esta cuenta a mano</h3>
  <p>Las apps <b>Nestor Forex Swing</b> y <b>Nestor Forex Intradía</b> hacen esta cuenta por ti. Pones tu capital y tu porcentaje una vez en «Mi perfil de riesgo», y la calculadora y el Analizador te dan el lote para cada Stop-loss, en dólares o en euros, y te avisan cuando el lote queda por debajo de ${num(LOTE_MINIMO)}. También llevan un freno del día y un curso con esta lección y muchas más.</p>
  <p>Son apps de información y formación: te ahorran tiempo de análisis y te dicen la verdad sobre sus propios números. No eligen la dirección por ti.</p>
  <div class="caja clave">Pruébalas ${DIAS_PRUEBA} días gratis en <b>${DOMINIO}</b>.<br>¿Preguntas? Escríbenos a <b>${CORREO_SOPORTE}</b>.</div>
  ${pie(9)}
</section>

</body></html>`

// ── Las palabras prohibidas, sobre el texto que va a leer la gente ────────
const texto = html.replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&lt;/g, '<').replace(/\s+/g, ' ')
const fallos = PROHIBIDAS.filter(([re]) => re.test(texto)).map(([, que]) => que)
if (fallos.length) {
  console.error(`✗ La guía dice algo que no puede decir: ${fallos.join(', ')}`)
  process.exit(1)
}

mkdirSync(AQUI, { recursive: true })
const navegador = await chromium.launch()
const pagina = await navegador.newPage()
await pagina.setContent(html, { waitUntil: 'load' })
await pagina.pdf({ path: SALIDA, format: 'A4', printBackground: true, preferCSSPageSize: true })
await navegador.close()
console.log(`✓ Guía hecha: ${SALIDA} (sin palabras prohibidas)`)
for (const c of COPIAS) {
  if (!existsSync(dirname(c))) continue
  copyFileSync(SALIDA, c)
  console.log(`  copiada al Curso: ${c}`)
}

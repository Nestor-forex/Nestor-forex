import { useIdioma } from '../lib/i18n'
import AvisoSombra from './AvisoSombra'
import ReglaDestacada from './ReglaDestacada'
import OpinionesIA from './OpinionesIA'
import AgenteIA from './AgenteIA'
import SenalesSombra from './SenalesSombra'
import TarjetaPlegable from './TarjetaPlegable'
import { useHistorial } from '../lib/useHistorial'
import { MEDICION } from '../lib/medicion'
import { fmtFecha } from '../lib/format'
import { partirPorRsi } from '../lib/historialCalc'
// Los dos umbrales se LEEN de donde vive la regla, nunca se escriben aquí: el
// texto que describe un número se queda viejo cuando el código que lo usa se
// actualiza solo. Es la disciplina de `UMBRAL_FUERZA` y `ATR_REVERSION`.
import { RSI_REVERSION, RSI_REVERSION_ESTRICTO } from '../lib/marketCalc'
import { margen } from '../lib/diagnostico'

// La pantalla que responde la única pregunta que importa: ¿esto acierta?
//
// Los datos salen de la rama `datos` del repositorio, donde el vigía va
// anotando cada señal y, cuando el precio llega al objetivo o al stop, cómo
// terminó. Ver `lib/useHistorial.js`.

const COLOR = {
  ganada: 'var(--green)',
  perdida: 'var(--red)',
  abierta: 'var(--text-muted)',
  caducada: 'var(--text-muted)',
}

export default function HistorialTab() {
  const { t, locale } = useIdioma()
  const { cargando, error, senales, filasReversion, filasCaida, filasTodas, resumen } = useHistorial()

  if (cargando) return <Aviso>{t('historial.cargando')}</Aviso>
  if (error) return <Aviso ambar>{t('historial.error')}</Aviso>

  return (
    <>
      <div>
        <h2 className="section-title" style={{ marginBottom: 4 }}>
          {t('historial.titulo')}
        </h2>
        <p style={{ ...TEXTO, margin: 0 }}>{t('historial.intro')}</p>
      </div>

      {!filasTodas.length ? (
        <div className="card">
          <div style={{ fontSize: 13.5, fontWeight: 600, marginBottom: 8 }}>
            {t('historial.vacio')}
          </div>
          <p style={{ ...TEXTO, margin: 0 }}>{t('historial.vacioLargo')}</p>
        </div>
      ) : (
        <>
          {/* ⚠️ LOS NÚMEROS VAN POR REGLA, Y ESO NO SE MEZCLA NUNCA.
              Las filas sí se juntan abajo —Néstor quiere leer la historia
              seguida— pero cada porcentaje tiene que seguir respondiendo SU
              pregunta. Un promedio de las dos reglas no responde ninguna: la
              app acierta más y pierde, la reversión acierta menos y gana; el
              punto medio no describe a ninguna de las dos. */}
          {/* ⚠️ ESTE BLOQUE NECESITA SU PROPIO TÍTULO, y el motivo está medido.
              Los otros dos experimentos sí lo llevaban, así que el primero se
              leía como «el total de todo» cuando en realidad cuenta SOLO las
              señales que la app propuso: deja fuera las dos reglas de sombra y
              las ventas pausadas. El 2026-09-15, un operador externo leyendo
              esta pantalla confundió el número con otra cosa — y confundirlo
              es gratis mientras el bloque no diga de quién es. */}
          {/* «Comprar la caída», arriba de todo y destacada (2026-11-14). Lo
              pidió Néstor: es la única regla que va en positivo en el registro
              real. Ver `ReglaDestacada.jsx` — «va primera» lo CALCULA la app, y
              la tarjeta dice antes de cualquier número que es un experimento. */}
          <ReglaDestacada resumen={resumen} filas={filasCaida} />

          <div style={{ fontSize: 12.5, fontWeight: 600 }}>{t('historial.appTitulo')}</div>
          <Resumen resumen={resumen} porRiesgo={resumen.porRiesgo?.app} t={t} />
          {/* La esperanza, explicada UNA vez, debajo del primer bloque que la enseña. */}
          <p style={{ ...TEXTO, margin: 0, fontSize: 12 }}>{t('historial.esperanzaNota')}</p>

          {resumen.reversion.total > 0 && (
            <div style={{ ...BLOQUE_EXPERIMENTO }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <span style={{ fontSize: 12.5, fontWeight: 600 }}>{t('historial.reversionTitulo')}</span>
                <Etiqueta>{t('historial.esReversion')}</Etiqueta>
              </div>
              <Resumen resumen={{ todas: resumen.reversion }} porRiesgo={resumen.porRiesgo?.reversion} t={t} />
              <AvisoSombra ops={resumen.reversion.total} />
              <p style={{ ...TEXTO, margin: 0 }}>{t('historial.reversionIntro')}</p>
              <PorRsi filas={filasReversion} t={t} />
            </div>
          )}

          {/* «Comprar la caída» ya no va aquí: subió arriba, a su tarjeta
              destacada (`ReglaDestacada.jsx`), con su cuenta, sus operaciones
              abiertas y las de la geometría vieja. Dos bloques con los mismos
              números en la misma pantalla se separarían el día que se tocara
              uno solo. */}

          {/* ⚠️ La cuarta, desde el 2026-09-21. Néstor pidió verla —el
              2026-09-20 se decidió esconderla, y él cambió de idea— y esto es
              lo que se puede enseñar sin mentir: SUS NÚMEROS, no sus señales.
              Su texto dice de frente que está en observación y sin validar,
              porque una regla puesta en una pantalla se lee como aprobada por
              el solo hecho de estar ahí. Aparece solo cuando tiene algo
              resuelto, igual que las otras dos. */}
          {resumen.ruptura.total > 0 && (
            <div style={{ ...BLOQUE_EXPERIMENTO }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <span style={{ fontSize: 12.5, fontWeight: 600 }}>{t('historial.rupturaTitulo')}</span>
                <Etiqueta>{t('historial.esRuptura')}</Etiqueta>
              </div>
              <Resumen resumen={{ todas: resumen.ruptura }} porRiesgo={resumen.porRiesgo?.ruptura} t={t} />
              <AvisoSombra ops={resumen.ruptura.total} />
              <p style={{ ...TEXTO, margin: 0 }}>{t('historial.rupturaIntro')}</p>
            </div>
          )}

          {/* La CUARTA de sombra, desde el 2026-10-13: el toque de banda solo.
              Lo pidió Néstor al leer la tabla del banco de pruebas — «veo que
              da todo en positivo, pongámosla a prueba pero que podamos ver sus
              movimientos y resultados».

              ⚠️ Y su texto dice lo que el listón dice: que esta variante se
              eligió DESPUÉS de ver los resultados y que su histórico YA medía
              negativo pagando swap. Sin eso, un número positivo en esta
              pantalla se leería como una regla que funciona, cuando lo único
              que hay todavía es una promesa a comprobar. */}
          {resumen.bollinger.total > 0 && (
            <div style={{ ...BLOQUE_EXPERIMENTO }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <span style={{ fontSize: 12.5, fontWeight: 600 }}>{t('historial.bollingerTitulo')}</span>
                <Etiqueta>{t('historial.esBollinger')}</Etiqueta>
              </div>
              <Resumen resumen={{ todas: resumen.bollinger }} porRiesgo={resumen.porRiesgo?.bollinger} t={t} />
              <AvisoSombra ops={resumen.bollinger.total} />
              <p style={{ ...TEXTO, margin: 0 }}>{t('historial.bollingerIntro')}</p>
            </div>
          )}

          {/* La SEXTA de sombra, desde el 2026-12-07: los niveles razonables.
              Las mismas entradas que la app, con el R/B siempre entre 1:1 y 1:3.
              Lo pidió Néstor: que la app hable sin arriesgar más de lo que busca
              ganar. Se compara con el bloque de la app de arriba: mismas
              entradas, otros niveles. */}
          {resumen.razonable.total > 0 && (
            <div style={{ ...BLOQUE_EXPERIMENTO }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <span style={{ fontSize: 12.5, fontWeight: 600 }}>{t('historial.razonableTitulo')}</span>
                <Etiqueta>{t('historial.esRazonable')}</Etiqueta>
              </div>
              <Resumen resumen={{ todas: resumen.razonable }} porRiesgo={resumen.porRiesgo?.razonable} t={t} />
              <AvisoSombra ops={resumen.razonable.total} />
              <p style={{ ...TEXTO, margin: 0 }}>{t('historial.razonableIntro')}</p>
            </div>
          )}

          <MedicionLarga t={t} locale={locale} />

          {/* Lo que señalaron las reglas en pruebas el último día que
              señalaron. Va AQUÍ —entre las mediciones y la lista histórica— y
              no en el Barrido a propósito: el Barrido es donde está lo que la
              app PROPONE, y esto no se propone. Ver `SenalesSombra.jsx`. */}
          <SenalesSombra senales={senales} />

          {/* Las opiniones de la IA, medidas y a la vista (2026-12-06). Van
              junto a las reglas en pruebas porque son lo mismo: algo que se
              anota y se resuelve con precios reales, y que todavía no es una
              señal. Ver `OpinionesIA.jsx`. */}
          <OpinionesIA />

          {/* El agente de IA que decide solo (2026-12-07): cada día elige él
              solo en qué pares entraría, o en ninguno, y se mide igual que las
              opiniones. Ver `AgenteIA.jsx`. */}
          <AgenteIA />

          {/* Una sola lista, en orden de fecha. Cada reversión lleva su
              etiqueta: sin ella, dos reglas OPUESTAS se leerían como si fueran
              lo mismo, que es el único error grave posible en esta pantalla. */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {filasTodas.map((f) => (
              <Fila key={`${f.id}@${f.vistoEl}`} f={f} t={t} locale={locale} />
            ))}
          </div>

          {/* ⚠️⚠️ ESTE PIE NO ES UN ADORNO LEGAL: dice por dónde cojea el
              número que se acaba de leer, y cojea por los DOS lados.

              · OPTIMISTA en los costes. Los pips salen del objetivo y el stop
                que puso la app (`resolver.mjs`: «pips: ganada ? pipBeneficio :
                −pipRiesgo»), sin restar spread ni swap. En una cuenta real eso
                pesa: en el informe de Néstor del 2026-09-14 hay una sola
                operación con −23 dólares SOLO de swap.
              · PESIMISTA en el orden. Si un mismo día se toca el stop y el
                objetivo se cuenta como PERDIDA, porque la vela diaria no
                guarda cuál pasó primero.

              Enseñar el porcentaje sin decir estas dos cosas sería justo lo
              que esta app dice no hacer. Va DESPUÉS de los números y no antes
              —al revés que en la actividad o en las tasas— porque aquí no es
              una advertencia sobre cómo leer el dato: es la letra pequeña de
              cómo está calculado, y delante de la tabla estorbaría sin que
              nadie supiera todavía de qué habla. */}
          <p style={{ ...TEXTO, margin: 0 }}>{t('historial.pie')}</p>
        </>
      )}
      {!filasTodas.length && <MedicionLarga t={t} locale={locale} />}
    </>
  )
}

// Lo medido sobre cinco años, dentro de la app.
//
// Va colapsado porque no es lo que se mira todos los días, pero va SIEMPRE —
// también cuando el historial está vacío, que es justo cuando alguien nuevo
// necesita saber sobre qué se apoya lo que está leyendo.
//
// ⚠️ EL ORDEN DE LAS DOS FILAS ES DELIBERADO. Primero el 55% de acierto y
// después el «por cada dólar arriesgado, se pierden 3 centavos». Puesto al
// revés, el acierto se lee como la conclusión y es exactamente el número con
// el que se engaña la gente en este sector: con el objetivo más cerca que el
// stop se acierta mucho y se pierde igual.
function MedicionLarga({ t, locale }) {
  const { app, neutra, reversion } = MEDICION

  const signo = (x) => (x >= 0 ? '+' : '') + x.toFixed(2)
  const color = (x) => (x >= 0 ? 'var(--green)' : 'var(--red)')

  return (
    // ⚠️ SIGLA «BACKTEST» Y NOMBRE COMPLETO, y no es cosmética. El título
    // anterior era «¿Y a largo plazo? Lo que medimos sobre 5 años»: una
    // pregunta, no el nombre de nada. Quien opera conoce la palabra
    // BACKTEST —probar una regla sobre el pasado— y esa palabra le dice de
    // una vez qué es esto; la pregunta no se lo decía.
    //
    // Néstor lo pidió así el 2026-09-15 para TODAS las herramientas: «que
    // lleven los nombres tal cual como se conocen en el trading, con
    // abreviatura y nombre completo, pero también con lo que las describen».
    <TarjetaPlegable
      sigla="BACKTEST"
      titulo={t('medicion.titulo')}
      desc={t('medicion.desc')}
      paraQue={t('medicion.paraQue')}
      // El adelanto: el número, visible sin abrir. Ver `TarjetaPlegable`.
      //
      // ⚠️ VA SIN SIGNO Y SOLO SI SE PIERDE. La frase dice «pierde», así que
      // pasarle el valor con su signo daba «pierde −0.03» — un doble negativo
      // que se lee como lo contrario. Y si algún día midiera POSITIVO la frase
      // sería falsa, así que entonces no se pinta: equivocarse hacia «falta un
      // adelanto» cuesta un adelanto; hacia «se afirma que pierde cuando gana»
      // cuesta la credibilidad, que es lo único que este proyecto vende. Misma
      // asimetría que `esSombra` y `yaCorrioHoy`.
      avance={
        app.porRiesgo < 0
          ? t('medicion.avance', {
              acierto: app.acierto,
              valor: Math.abs(app.porRiesgo).toFixed(2),
            })
          : null
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <p style={{ ...TEXTO, margin: 0 }}>
            {t('medicion.intro', {
              dias: MEDICION.dias,
              desde: fmtFecha(MEDICION.desde, locale),
              hasta: fmtFecha(MEDICION.hasta, locale),
            })}
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <Linea
              t={t}
              nombre={t('medicion.laApp')}
              ops={app.operaciones}
              acierto={app.acierto}
              valor={signo(app.porRiesgo)}
              color={color(app.porRiesgo)}
            />
            <Linea
              t={t}
              nombre={t('medicion.varaNeutra')}
              ops={neutra.operaciones}
              acierto={neutra.acierto}
              valor={signo(neutra.porRiesgo)}
              color={color(neutra.porRiesgo)}
            />
            <Linea
              t={t}
              nombre={t('medicion.reversion')}
              ops={reversion.operaciones}
              acierto={reversion.acierto}
              valor={signo(reversion.porRiesgo)}
              color={color(reversion.porRiesgo)}
            />
          </div>

          {/* Lee el acierto de MEDICION en vez de llevarlo escrito. Ver el
              comentario del adelanto, arriba: así lo hacen `hoySi` y las
              etiquetas «(hoy)» del banco de pruebas, por la misma razón. */}
          <p style={{ ...TEXTO, margin: 0 }}>
            {t('medicion.queSignifica', { acierto: app.acierto })}
          </p>
          <p style={{ ...TEXTO, margin: 0 }}>{t('medicion.porQueLoContamos')}</p>
          <p style={{ ...TEXTO, margin: 0, color: 'var(--text-muted)', fontSize: 11.5 }}>
            {t('medicion.fechado', { fecha: fmtFecha(MEDICION.fecha, locale) })}
          </p>
      </div>
    </TarjetaPlegable>
  )
}

function Linea({ t, nombre, ops, acierto, valor, color }) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'baseline',
        justifyContent: 'space-between',
        gap: 10,
        paddingBottom: 6,
        borderBottom: '1px solid var(--border)',
      }}
    >
      <div style={{ minWidth: 0 }}>
        <div style={{ fontSize: 12.5, fontWeight: 600 }}>{nombre}</div>
        <div className="mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
          {t('medicion.pieLinea', { ops, acierto })}
        </div>
      </div>
      <div className="mono" dir="ltr" style={{ fontSize: 15, fontWeight: 700, color, whiteSpace: 'nowrap' }}>
        {valor}
      </div>
    </div>
  )
}

// La marca que distingue una reversión de una señal normal. Vive aparte
// porque la usan dos sitios —el encabezado del resumen y cada fila— y si se
// escribiera dos veces, un día dirían cosas distintas.
function Etiqueta({ children }) {
  return (
    <span
      className="mono"
      style={{
        fontSize: 9.5,
        fontWeight: 600,
        letterSpacing: '.06em',
        padding: '1px 5px',
        borderRadius: 3,
        color: 'var(--amber)',
        border: '1px solid var(--amber)',
        whiteSpace: 'nowrap',
      }}
    >
      {children}
    </span>
  )
}

// ¿LAS REVERSIONES MÁS ESTIRADAS VAN MEJOR? CON EL REGISTRO REAL, NO CON EL
// BANCO DE PRUEBAS.
//
// Néstor, 2026-10-23: «si de alguna manera mejoraría esa señal pues hagamos
// otro tablero con esa medición».
//
// El banco de pruebas dice que exigir RSI 35 en vez de 40 mide siete veces
// mejor (+0,036 contra +0,005) y gana en las dos mitades, mientras el 40
// pierde la primera. La tentación era cambiar el umbral — y eso pone el
// contador de la sombra a cero, porque lo anotado desde agosto pasaría a ser
// el registro de otra regla. Le pasó a «comprar la caída» el 2026-10-12.
//
// 📌 LA SALIDA QUE NO CUESTA NADA: el vigía YA escribe el `rsi` de cada señal,
// así que el registro real se puede partir hoy mismo, con las operaciones que
// ya hay, sin tocar ni un umbral y sin reiniciar ningún contador.
//
// ⚠️⚠️ Y LO QUE NO ES, que va EN PANTALLA y no solo aquí: estas son las
// señales estiradas que el umbral de HOY sacó a la superficie, no las que
// sacaría un umbral estricto. La app se queda con los `topN` mejores por lado,
// así que con 35 un par que hoy queda cuarto subiría al hueco y entraría otro
// día, a otro precio. Es exactamente la diferencia entre el +0,066 y el +0,073
// del corte dólar/cruces, y presentarlo como el veredicto de esa regla sería
// el mismo error.
//
// ⚠️ Los dos márgenes van pegados a su porcentaje. Partir en dos hace las
// muestras pequeñas, y un porcentaje de una muestra pequeña se lee como un
// diagnóstico cuando no distingue nada.
function PorRsi({ filas, t }) {
  const { estiradas, resto } = partirPorRsi(filas, RSI_REVERSION_ESTRICTO)
  // Sin los dos lados no hay comparación que enseñar, y un solo porcentaje
  // suelto con un rótulo de «más estiradas» se leería como un veredicto.
  if (!estiradas.total || !resto.total) return null

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div style={{ fontSize: 12, fontWeight: 600 }}>{t('historial.rsiTitulo')}</div>
      {/* ⚠️ EL AVISO VA ANTES DE LOS DOS NÚMEROS. Aquí lo caro no es leer mal
          un dato: es creer que esto dice qué daría la regla con el umbral
          estricto. */}
      <p style={{ ...TEXTO, margin: 0, color: 'var(--amber)' }}>{t('historial.rsiAviso')}</p>
      <FilaRsi t={t} etiqueta={t('historial.rsiEstiradas', { u: RSI_REVERSION_ESTRICTO })} c={estiradas} />
      <FilaRsi t={t} etiqueta={t('historial.rsiResto', { u: RSI_REVERSION_ESTRICTO, v: RSI_REVERSION })} c={resto} />
    </div>
  )
}

function FilaRsi({ etiqueta, c, t }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 10 }}>
      <span style={{ ...TEXTO, flex: 1 }}>{etiqueta}</span>
      {/* `ltr` fijo: son datos sueltos, no una frase traducida. El acierto NO
          se pinta de color —está medido en esta app que se puede acertar más y
          perder dinero— y los pips SÍ, porque significan algo en plata. */}
      {/* Sin `nowrap`: con el rótulo de operaciones dentro, en un teléfono de
          390 px la línea puede necesitar dos renglones, y forzarla a uno
          obligaría a desplazar la pantalla de lado. */}
      <span className="mono" dir="ltr" style={{ fontSize: 12.5, textAlign: 'right' }}>
        {c.acierto}% ±{margen(c.total)} · {c.total} {t('corte.ops')} ·{' '}
        <strong style={{ color: c.pips >= 0 ? 'var(--green)' : 'var(--red)' }}>
          {c.pips >= 0 ? '+' : ''}
          {c.pips}
        </strong>{' '}
        <span style={{ color: 'var(--text-muted)' }}>{t('historial.pips')}</span>
      </span>
    </div>
  )
}

// ⚠️ LA ESPERANZA (2026-12-07), lo que junta acierto y tamaño: cuánto se gana o
// se pierde de media por cada 1 arriesgado (ganada = su R/B, perdida = −1). Lo
// pidió Néstor: «lo que protege es el R/B junto con el acierto, ¿cómo logramos
// eso?». Sale de `porRiesgoDe`, la MISMA cuenta con la que `ReglaDestacada`
// decide qué regla va primera: dos cuentas se separarían sin que nada fallara.
// Sin costes (como los pips de al lado). `null` = no se puede calcular → «—».
function Resumen({ resumen, porRiesgo, t }) {
  const { todas } = resumen
  const er = porRiesgo?.porRiesgo

  return (
    <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', gap: 12, textAlign: 'center' }}>
        <Dato
          valor={todas.acierto === null ? '—' : `${todas.acierto}%`}
          etiqueta={t('historial.acierto')}
        />
        <Dato valor={todas.total || '—'} etiqueta={t('historial.operaciones')} />
        {porRiesgo !== undefined && (
          <Dato
            valor={typeof er === 'number' && Number.isFinite(er) ? `${er >= 0 ? '+' : ''}${er.toFixed(2)}` : '—'}
            etiqueta={t('historial.esperanza')}
            color={typeof er === 'number' && Number.isFinite(er) ? (er >= 0 ? 'var(--green)' : 'var(--red)') : undefined}
          />
        )}
        <Dato
          valor={todas.total ? `${todas.pips >= 0 ? '+' : ''}${todas.pips}` : '—'}
          etiqueta={t('historial.pips')}
          color={todas.total ? (todas.pips >= 0 ? 'var(--green)' : 'var(--red)') : undefined}
        />
      </div>

      {!todas.total && <p style={{ ...TEXTO, margin: 0 }}>{t('historial.sinJuzgar')}</p>}

    </div>
  )
}

function Dato({ valor, etiqueta, color }) {
  return (
    <div style={{ flex: 1 }}>
      <div className="mono" dir="ltr" style={{ fontSize: 20, fontWeight: 700, color: color || 'var(--text)' }}>
        {valor}
      </div>
      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{etiqueta}</div>
    </div>
  )
}

function Fila({ f, t, locale }) {
  const estado = f.resultado
  const fecha = new Date(f.vistoEl).toLocaleString(locale, {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })

  return (
    <div className="card" style={{ padding: '10px 12px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
          {/* ⚠️ `ltr` fijo: el código de par y BUY/SELL son jerga invariante,
              no idioma. Sin esto, en árabe «EUR/USD BUY» se lee al revés. */}
          <span className="mono" dir="ltr" style={{ fontSize: 13.5, fontWeight: 700 }}>
            {f.par} {t('lado.' + f.lado)}
          </span>
          {/* Solo las reversiones se marcan. Las normales se quedan como
              estaban: son la mayoría y lo excepcional es lo que hay que
              señalar, no al revés. */}
          {f.tipo === 'reversion' && <Etiqueta>{t('historial.esReversion')}</Etiqueta>}
          {f.tipo === 'caida' && <Etiqueta>{t('historial.esCaida')}</Etiqueta>}
          {f.tipo === 'lss' && <Etiqueta>{t('historial.esRuptura')}</Etiqueta>}
          {/* ⚠️ Faltaba, y por eso una señal de Bollinger salía SIN etiqueta
              —o sea igual que una de la app— desde que la regla entró en la
              sombra. Ver `useHistorial.js`. */}
          {f.tipo === 'bollinger' && <Etiqueta>{t('historial.esBollinger')}</Etiqueta>}
          {f.tipo === 'razonable' && <Etiqueta>{t('historial.esRazonable')}</Etiqueta>}
        </div>
        <div style={{ fontSize: 12, fontWeight: 700, color: COLOR[estado] }}>
          {t('historial.' + estado)}
          {typeof f.pips === 'number' && (
            <span className="mono" dir="ltr" style={{ marginInlineStart: 6 }}>
              {f.pips >= 0 ? '+' : ''}
              {f.pips}
            </span>
          )}
        </div>
      </div>
      <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>
        {fecha} · R/B 1:{f.rr}
      </div>
    </div>
  )
}

function Aviso({ children, ambar }) {
  return (
    <div className="card" style={ambar ? { borderColor: 'var(--amber)' } : undefined}>
      <p style={{ ...TEXTO, margin: 0 }}>{children}</p>
    </div>
  )
}

// ⚠️ LA RAYA DE ARRIBA NO ES DECORACIÓN. Con tres bloques de porcentajes
// seguidos —la app, la reversión y «comprar la caída»— y sin nada que los
// separe, los números se leen como una lista corrida y deja de verse de quién
// es cada uno. Confundir el acierto de una regla con el de otra es el único
// error grave que puede cometer esta pantalla: son reglas OPUESTAS.
//
// Se vio al revisarla en un navegador de verdad; compilando no se ve.
const BLOQUE_EXPERIMENTO = {
  display: 'flex',
  flexDirection: 'column',
  gap: 10,
  paddingTop: 14,
  borderTop: '1px solid rgba(255,255,255,.10)',
}

const TEXTO = { fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.55 }

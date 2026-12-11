import { useIdioma } from '../lib/i18n'
import TarjetaPlegable from './TarjetaPlegable'
import SelectorHistorial from './SelectorHistorial'
import { Aviso, Fila, Resumen } from './HistorialPiezas'
import { TEXTO } from '../lib/historialEstilos'
import { useHistorial } from '../lib/useHistorial'
import { MEDICION } from '../lib/medicion'
import { fmtFecha } from '../lib/format'

// La pantalla que responde la única pregunta que importa: ¿esto acierta?
//
// Los datos salen de la rama `datos` del repositorio, donde el vigía va
// anotando cada señal y, cuando el precio llega al objetivo o al stop, cómo
// terminó. Ver `lib/useHistorial.js`.
//
// ⚠️ DESDE EL 2026-12-07 ESTA VISTA ENSEÑA SOLO LO DE LA APP. Néstor: «para mí
// es un poco confuso ver todos los experimentos». Las reglas en pruebas, sus
// señales de hoy, la IA y sus avisos viven juntos en «Experimentos»
// (`ExperimentosTab.jsx`), a un toque con el selector de arriba. Aquí quedan
// las señales que la app SÍ propuso, su BACKTEST y su lista.

export default function HistorialTab({ onTab }) {
  const { t, locale } = useIdioma()
  const { cargando, error, filas, resumen } = useHistorial()

  if (cargando) return <><SelectorHistorial tab="historial" onTab={onTab} /><Aviso>{t('historial.cargando')}</Aviso></>
  if (error) return <><SelectorHistorial tab="historial" onTab={onTab} /><Aviso ambar>{t('historial.error')}</Aviso></>

  return (
    <>
      <SelectorHistorial tab="historial" onTab={onTab} />
      <div>
        <h2 className="section-title" style={{ marginBottom: 4 }}>
          {t('historial.titulo')}
        </h2>
        <p style={{ ...TEXTO, margin: 0 }}>{t('historial.intro')}</p>
      </div>

      {!filas.length ? (
        <div className="card">
          <div style={{ fontSize: 13.5, fontWeight: 600, marginBottom: 8 }}>
            {t('historial.vacio')}
          </div>
          <p style={{ ...TEXTO, margin: 0 }}>{t('historial.vacioLargo')}</p>
        </div>
      ) : (
        <>
          {/* ⚠️ ESTE BLOQUE NECESITA SU PROPIO TÍTULO, y el motivo está medido.
              El 2026-09-15 un operador externo leyendo esta pantalla confundió
              el número con «el total de todo»: cuenta SOLO las señales que la
              app propuso, sin las reglas en pruebas ni las ventas en pausa. */}
          <div style={{ fontSize: 12.5, fontWeight: 600 }}>{t('historial.appTitulo')}</div>
          <Resumen resumen={resumen} porRiesgo={resumen.porRiesgo?.app} t={t} />
          {/* La esperanza, explicada UNA vez, debajo del bloque que la enseña. */}
          <p style={{ ...TEXTO, margin: 0, fontSize: 12 }}>{t('historial.esperanzaNota')}</p>

          <MedicionLarga t={t} locale={locale} />

          {/* Solo las señales de la app. Las de las reglas en pruebas tienen su
              propia lista en «Experimentos», con su etiqueta. */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {filas.map((f) => (
              <Fila key={`${f.id}@${f.vistoEl}`} f={f} t={t} locale={locale} />
            ))}
          </div>

          {/* ⚠️⚠️ ESTE PIE NO ES UN ADORNO LEGAL: dice por dónde cojea el
              número que se acaba de leer, y cojea por los DOS lados.
              · OPTIMISTA en los costes: los pips salen del objetivo y el stop,
                sin restar spread ni swap.
              · PESIMISTA en el orden: si un mismo día se toca el stop y el
                objetivo se cuenta como PERDIDA, porque la vela diaria no
                guarda cuál pasó primero.
              Va DESPUÉS de los números: es la letra pequeña de cómo está
              calculado, no una advertencia sobre cómo leer el dato. */}
          <p style={{ ...TEXTO, margin: 0 }}>{t('historial.pie')}</p>
        </>
      )}
      {!filas.length && <MedicionLarga t={t} locale={locale} />}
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


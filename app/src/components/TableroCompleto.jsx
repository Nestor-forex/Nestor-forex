import { useMemo } from 'react'
import { limitaciones } from '../lib/fakeData'
import { sesgoColor, tendColor, rsiColor, fmtDif } from '../lib/display'
import { fmtFechaHoy, fmtFecha, claveSesionActiva } from '../lib/format'
import { useIdioma } from '../lib/i18n'
import { MEDICION } from '../lib/medicion'
import { VENTAS_PAUSADAS } from '../lib/reglas'
import { useResumenReal } from '../lib/useHistorial'
import { generarReporteMd, descargarMd } from '../lib/reporte'
import BarraFuerza from './BarraFuerza'
import Sparkline from './Sparkline'
import Glosario from './Glosario'
import Frescura from './Frescura'
import FuentePrecio from './FuentePrecio'
import ClimaMercado from './ClimaMercado'
import Correlacion from './Correlacion'
import Compresion from './Compresion'
import RiesgoSenales from './RiesgoSenales'
import AvisoSombra from './AvisoSombra'
import MidePositivo from './MidePositivo'

function Chip({ children, color }) {
  return (
    <span
      className="mono"
      style={{
        fontSize: 12,
        fontWeight: 600,
        padding: '3px 10px',
        borderRadius: 4,
        color: 'oklch(0.15 0.01 255)',
        background: color,
      }}
    >
      {children}
    </span>
  )
}

// Una tarjeta de señal. Vive aparte porque la pintan DOS secciones: las
// señales de la app y las de la regla contraria. Duplicarla habría dejado dos
// copias que se separan en cuanto alguien toque una — el mismo problema que
// las dos apps hermanas, en pequeño.
// Las reglas en pruebas que tienen nombre traducido. Lo que NO esté aquí
// sigue etiquetándose con su nombre crudo — ver el comentario de la pastilla.
const ETIQUETA_REGLA = {
  reversion: 'historial.esReversion',
  bollinger: 'historial.esBollinger',
  razonable: 'historial.esRazonable',
}

function SetupCard({ s, t, onVerSetup }) {
  // De la app es lo que ES de la app; todo lo demás es una regla en pruebas y
  // lleva su etiqueta sí o sí.
  const esDeLaApp = !s.tipo || s.tipo === 'tendencia'
  // Una venta en pausa ES de la app (misma regla, misma geometría) pero la app
  // no la propone: lleva su propia etiqueta, o se leería como una señal normal.
  const etiquetaRegla = s.pausada
    ? t('setup.pausada')
    : esDeLaApp
      ? null
      : ETIQUETA_REGLA[s.tipo]
        ? t(ETIQUETA_REGLA[s.tipo])
        : s.tipo.toUpperCase()
  return (
    <div className="card">
      {/* ⚠️ LA TARJETA SE IDENTIFICA SOLA, y no basta con el título de la
          sección. `SetupCard` la pintan las DOS reglas, así que una reversión
          se veía EXACTAMENTE igual que una señal normal: solo las separaba el
          encabezado, que queda arriba y se pierde al desplazarse.
          Néstor lo encontró en el peor caso posible: GBP/JPY salía VENTA en la
          tabla del clima y COMPRA en una tarjeta, y no había forma de ver que
          esa tarjeta era de la regla contraria. No era un error de cálculo
          —son reglas opuestas y ese par es el ejemplo perfecto— pero la
          pantalla lo hacía parecer una contradicción. */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, gap: 8 }}>
        <span style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
          <span className="mono" dir="ltr" style={{ fontWeight: 600, fontSize: 16 }}>
            {s.name}
          </span>
          {/* ⚠️⚠️ LA ETIQUETA SE DECIDE POR LO QUE LA TARJETA ES, NO POR UNA
              LISTA DE REGLAS. Hasta el 2026-10-20 esto decía
              `s.tipo === 'reversion'`, así que al enseñar el toque de banda las
              tarjetas de Bollinger salían SIN NINGUNA ETIQUETA — justo el fallo
              que el comentario de arriba dice que ya mordió una vez, y con los
              mismos pares: ese día la app proponía GBP/JPY y GBP/USD en COMPRA
              y Bollinger los sacaba en VENTA.

              Es la familia de siempre (`esSombra`, `ventasPausadas`,
              `esDeLaApp`): una condición que ENUMERA se traga en silencio lo
              que venga después. Ahora de la app es solo lo que ES de la app, y
              todo lo demás se etiqueta.

              ⚠️ Y una regla que nadie haya traducido todavía enseña su nombre
              crudo en vez de una pastilla VACÍA: un `t()` sin clave no da
              error, sale en blanco — y una tarjeta sin etiqueta se lee como
              una señal de la app, que es el error caro. */}
          {etiquetaRegla && (
            <span
              className="mono"
              dir="ltr"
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
              {etiquetaRegla}
            </span>
          )}
        </span>
        <Chip color={s.lado === 'COMPRA' ? 'var(--green)' : 'var(--red)'}>{t(`lado.${s.lado}`)}</Chip>
      </div>
      <div className="mono" style={{ display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '6px 12px', fontSize: 12.5 }}>
        <span style={{ color: 'var(--text-muted)' }}>{t('setup.soporte')}</span>
        <span dir="ltr">{s.sup}</span>
        <span style={{ color: 'var(--text-muted)' }}>{t('setup.resistencia')}</span>
        <span dir="ltr">{s.res}</span>
        <span style={{ color: 'var(--text-muted)' }}>{t('setup.entrada')}</span>
        <span dir="ltr">{s.entrada}</span>
        <span style={{ color: 'var(--text-muted)' }}>{t('setup.stopLoss')}</span>
        <span dir="ltr">{s.sl}</span>
        <span style={{ color: 'var(--text-muted)' }}>{t('setup.takeProfit')}</span>
        <span dir="ltr">{s.tp}</span>
        <span style={{ color: 'var(--text-muted)' }}>{t('setup.rb')}</span>
        <span dir="ltr" style={{ color: s.rrOk ? 'var(--green)' : 'var(--amber)' }}>{s.rr}</span>
      </div>
      <p style={{ margin: '12px 0 0', fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
        {t('setup.invalida')} {s.inval}
      </p>
      {onVerSetup && (
        <button type="button" className="btn" style={{ marginTop: 12, width: '100%' }} onClick={() => onVerSetup(s)}>
          {t('setup.verDetalle')}
        </button>
      )}
    </div>
  )
}

function RazonList({ items, emptyText }) {
  if (!items.length) {
    return <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>{emptyText}</div>
  }
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {items.map((it) => (
        <div key={it.name} style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <span className="mono" dir="ltr" style={{ fontWeight: 600 }}>
            {it.name}
          </span>
          <span style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.45 }}>{it.razon}</span>
        </div>
      ))}
    </div>
  )
}

export default function TableroCompleto({ onVolver, onVerSetup, filtro = null, loading, error, stale, guardadoEl, monedas, pares, compras, ventas, vigilancia, setups, setupsReversion = [], setupsPausados = [], setupsBollinger = [], setupsRazonables = [], correlaciones = [], riesgoSenales = [], compresionPares = [], corte, fp = null, mt5Hora = null, generadoEl, horasViejo, costePorAntiguedad }) {
  const { t, locale } = useIdioma()
  // Cómo le va de verdad a la regla de reversión, contado en vivo. Ver el
  // porqué en `useResumenReal`: este número estuvo escrito a mano y se quedó
  // viejo enseñando una pérdida como ganancia.
  const real = useResumenReal()
  const fecha = useMemo(() => fmtFechaHoy(locale), [locale])
  const sesion = t(claveSesionActiva())

  const descargar = () => {
    const md = generarReporteMd({ fecha, sesion, corte, monedas, pares, compras, ventas, vigilancia, setups, limitaciones })
    descargarMd(md, `reporte-forex-${new Date().toISOString().slice(0, 10)}.md`)
  }

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
      <header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 5,
          background: 'var(--bg-surface)',
          borderBottom: '1px solid var(--border)',
          padding: '10px 18px',
          display: 'flex',
          alignItems: 'center',
          gap: 10,
        }}
      >
        <button onClick={onVolver} className="btn-ghost" style={{ padding: '0 12px', minHeight: 36, fontSize: 13, flexShrink: 0 }}>
          {t('tablero.volver')}
        </button>
        <div className="mono" style={{ fontSize: 12, color: 'var(--text-secondary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {t('barrido.tituloLargo')}
        </div>
      </header>

      <main className="nf-main" style={{ flex: 1, padding: '20px 18px 48px', '--nf-gap': '32px' }}>
        {/* El mismo control que en la pestaña Barrido, y con el mismo estado:
            quien filtra allí llega aquí filtrado, y lo ve dicho. Si el
            contador solo saliera en una de las dos pantallas, la otra
            enseñaría tres filas de catorce sin explicar por qué. */}
        {filtro}

        <section>
          <h1 style={{ margin: '0 0 6px', fontSize: 22, fontWeight: 700 }}>{fecha}</h1>
          <div className="mono" style={{ fontSize: 12.5, color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: 3 }}>
            <div>
              {t('tablero.sesionActiva')} <span style={{ color: 'var(--text)' }}>{sesion}</span>
            </div>
            <div>{loading ? '…' : corte}</div>
            <FuentePrecio fp={fp} actualizadoEl={mt5Hora} style={{ fontSize: 12.5 }} />
            {/* Cuándo se CALCULÓ, que no es la fecha de la vela. Ver `Frescura`. */}
            <Frescura generadoEl={generadoEl} horasViejo={horasViejo} costePorAntiguedad={costePorAntiguedad} style={{ fontSize: 12.5 }} />
          </div>
        </section>

        <Glosario />

        {/* Debajo del glosario a proposito: es contexto de RIESGO, no una
            senal. Va antes de las tablas para que se lea al decidir cuantas
            operaciones abrir, no despues de haberlas elegido. */}
        <Correlacion correlaciones={correlaciones} />

        {/* Debajo de la correlación y por el mismo criterio: es contexto de
            RIESGO, no una señal, y va ANTES de las tablas para que se lea al
            decidir, no después de haber elegido. La correlación dice si dos
            operaciones son la misma apuesta; ésta, si el par viene apretado y
            el stop va a salir corto. */}
        <Compresion pares={compresionPares} />

        {stale && (
          <div style={{ padding: '12px 14px', border: '1px solid var(--amber)', borderRadius: 6, color: 'var(--amber)', fontSize: 13, lineHeight: 1.5 }}>
            {t('barrido.sinConexion', { fecha: fmtFecha(guardadoEl, locale) })}
          </div>
        )}

        {error && (
          <div style={{ padding: '14px 18px', border: '1px solid oklch(0.62 0.13 25)', borderRadius: 6, color: 'oklch(0.8 0.1 25)', fontSize: 14 }}>
            {error}
          </div>
        )}
        {loading && (
          <div className="mono" style={{ fontSize: 14, color: 'var(--text-muted)' }}>
            {t('barrido.descargandoLargo')}
          </div>
        )}

        {!loading && !error && (
        <>
        <section>
          <h2 className="section-title">{t('tablero.fuerzaRelativa')}</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {monedas.map((m) => (
              <BarraFuerza key={m.cod} cod={m.cod} score={m.score} />
            ))}
          </div>
          <p style={{ margin: '14px 0 0', fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.5 }}>
            {t('tablero.pieFuerza')}</p>
        </section>

        <section>
          <h2 className="section-title">{t('tablero.pares')}</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {pares.map((p) => (
              <div key={p.name} className="card" style={{ padding: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 10 }}>
                  <span className="mono" dir="ltr" style={{ fontWeight: 600, fontSize: 14 }}>
                    {p.name}
                  </span>
                  {/* El clima va junto al sesgo y no en una fila propia: son
                      la misma pregunta («¿qué pasa hoy con este par?») dicha
                      en dibujo y en palabra. */}
                  <span style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <ClimaMercado par={p} />
                    <span className="mono" style={{ fontSize: 11.5, fontWeight: 700, color: sesgoColor(p.sesgo) }}>
                      {t(`sesgo.${p.sesgo}`)}
                    </span>
                  </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                  <Sparkline values={p.serie20} />
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                    <span className="mono" dir="ltr" style={{ fontSize: 16, fontWeight: 700 }}>
                      {p.precio.toFixed(p.dec)}
                    </span>
                    <span className="mono" dir="ltr" style={{ fontSize: 12, fontWeight: 600, color: p.cambio20 >= 0 ? 'var(--green)' : 'var(--red)' }}>
                      {p.cambio20 >= 0 ? '+' : ''}
                      {p.cambio20.toFixed(2)}% · {t('tablero.sufijoVelas')}
                    </span>
                  </div>
                </div>
                <div className="mono" style={{ marginTop: 10, fontSize: 11.5, color: 'var(--text-secondary)', display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                  <span>
                    {t('tablero.dif')} <bdi dir="ltr">{fmtDif(p.dif)}</bdi>
                  </span>
                  <span style={{ color: tendColor(p.tend) }}>{t(`tend.${p.tend}`)}</span>
                  <span dir="ltr" style={{ color: rsiColor(p.rsi) }}>RSI {p.rsi}</span>
                  <span dir="ltr">{t('tablero.atrPorHora', { v: p.atr.toFixed(2) })}</span>
                </div>
              </div>
            ))}
          </div>
          <p style={{ margin: '12px 0 0', fontSize: 12, color: 'var(--text-muted)' }}>
            {t('tablero.pieParesGrafico')}</p>
        </section>

        <section className="card" style={{ borderColor: 'oklch(0.32 0.05 155)' }}>
          <h2 className="section-title" style={{ color: 'var(--green)', marginBottom: 12 }}>
            {t('tablero.mejoresComprar')}
          </h2>
          <RazonList items={compras} emptyText={t('tablero.sinCompras')} />
        </section>

        <section className="card" style={{ borderColor: 'oklch(0.35 0.06 25)' }}>
          <h2 className="section-title" style={{ color: 'var(--red)', marginBottom: 12 }}>
            {t('tablero.mejoresVender')}
          </h2>
          {/* Con las ventas en pausa se explica el porqué en vez de dejar la
              sección vacía: un hueco sin explicación se lee como "la app está
              rota", y además el usuario tiene derecho a saber que dejamos de
              sugerir ventas porque medimos que perdían. */}
          {VENTAS_PAUSADAS ? (
            <>
              <p style={{ margin: 0, fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.55 }}>
                {t('tablero.ventasPausadas')}
              </p>
              {/* ⚠️ LAS QUE PASARON EL UMBRAL HOY, CON SUS NIVELES (2026-11-13).
                  Néstor: «si pasan los umbrales quiero que se vean». Van aquí
                  y no en «Setups del top», que es lo que la app PROPONE: cada
                  tarjeta lleva la etiqueta de pausa y el aviso va ANTES de
                  ellas, que es cuando sirve. Son las mismas que anota el vigía. */}
              {setupsPausados.length > 0 && (
                <>
                  <p style={{ margin: '10px 0 12px', fontSize: 12.5, color: 'var(--amber)', lineHeight: 1.55 }}>
                    {t('tablero.ventasPausadasHoy')}
                  </p>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    {setupsPausados.map((s) => (
                      <SetupCard key={s.name + s.lado} s={s} t={t} onVerSetup={onVerSetup} />
                    ))}
                  </div>
                </>
              )}
            </>
          ) : (
            <RazonList items={ventas} emptyText={t('tablero.sinVentas')} />
          )}
        </section>

        {vigilancia.length > 0 && (
          <section className="card" style={{ borderColor: 'oklch(0.4 0.06 85)' }}>
            <h2 className="section-title" style={{ color: 'var(--amber)', marginBottom: 12 }}>
              {t('tablero.enVigilancia')}
            </h2>
            <RazonList items={vigilancia} emptyText="" />
          </section>
        )}

        <section>
          <h2 className="section-title">{t('tablero.setups')}</h2>
          {/* ⚠️ VA ANTES DE LA LISTA, NO DESPUÉS, Y NO ES ESTÉTICA. El aviso
              sirve para decidir CUÁLES de estas señales abrir; leído después
              de haberlas visto todas llega cuando la decisión ya está tomada.
              Es el mismo criterio que en la actividad y en las tasas: lo
              primero que se lee es lo que se recuerda. */}
          <RiesgoSenales riesgo={riesgoSenales} />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {setups.map((s) => (
              <SetupCard key={s.name + s.lado} s={s} t={t} onVerSetup={onVerSetup} />
            ))}
          </div>
        </section>
        </>
        )}

        {/* ⚠️ LA REGLA CONTRARIA VA EN SU PROPIA SECCIÓN, NUNCA EN LA DE ARRIBA.
            La app compra lo fuerte; esto compra lo débil. Son reglas opuestas,
            y mezclarlas en la misma tabla sería el peor error posible aquí:
            nadie podría saber cuál está mirando. Por eso la lista llega
            separada desde `derivarVista` y no se concatena en ningún sitio. */}
        {!loading && !error && setupsReversion.length > 0 && (
          <section style={{ marginTop: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <h2 className="section-title" style={{ margin: 0 }}>{t('reversion.titulo')}</h2>
              <Chip color="var(--amber)">{t('reversion.marca')}</Chip>
            </div>
            <p style={{ margin: '10px 0 0', fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
              {t('reversion.explica')}
            </p>
            {/* La frase que evita la confusión que tuvo Néstor: ver el mismo
                par con dirección opuesta en dos sitios de la misma pantalla. */}
            <p style={{ margin: '8px 0 0', fontSize: 13, color: 'var(--amber)', lineHeight: 1.6 }}>
              {t('reversion.ojoContrario')}
            </p>

            <div
              className="mono"
              style={{
                margin: '14px 0 0',
                padding: '12px 14px',
                border: '1px solid var(--border)',
                borderRadius: 6,
                fontSize: 12.5,
                display: 'grid',
                gridTemplateColumns: '1fr auto',
                gap: '7px 14px',
                alignItems: 'baseline',
              }}
            >
              <span style={{ color: 'var(--text-muted)' }}>{t('reversion.enBanco')}</span>
              <span dir="ltr">
                {MEDICION.reversion.operaciones} ops · {MEDICION.reversion.acierto}% ·{' '}
                <strong style={{ color: 'var(--green)' }}>
                  +{MEDICION.reversion.porRiesgo.toFixed(3)}
                </strong>
              </span>
              {/* ⚠️ Si no se pudo contar, esta fila NO SE PINTA — ni la
                  etiqueta. Antes había aquí un número escrito a mano que hacía
                  de respaldo, y ese respaldo es justo lo que se quedó viejo
                  enseñando una pérdida como ganancia. Una fila que falta se
                  nota y se pregunta; un número que favorece al experimento se
                  cree. */}
              {!real.error && (
                <>
                  <span style={{ color: 'var(--text-muted)' }}>{t('reversion.enReal')}</span>
                  <span dir="ltr">
                    {real.cargando || !real.resumen ? (
                      '…'
                    ) : (
                      <>
                        {real.resumen.reversion.total} ops · {real.resumen.reversion.ganadas}–
                        {real.resumen.reversion.perdidas} ·{' '}
                        <strong
                          style={{ color: real.resumen.reversion.pips >= 0 ? 'var(--green)' : 'var(--red)' }}
                        >
                          {real.resumen.reversion.pips >= 0 ? '+' : ''}
                          {real.resumen.reversion.pips} pips
                        </strong>
                      </>
                    )}
                  </span>
                </>
              )}
            </div>

            <p style={{ margin: '10px 0 14px', fontSize: 12.5, color: 'var(--amber)', lineHeight: 1.5 }}>
              {t('reversion.aviso')}
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {setupsReversion.map((s) => (
                <SetupCard key={s.name + s.lado} s={s} t={t} onVerSetup={onVerSetup} />
              ))}
            </div>
          </section>
        )}

        {/* ⚠️ EL TOQUE DE BANDA, LA QUINTA REGLA EN PRUEBAS (2026-10-20).
            Lo pidió Néstor: «TOCA LO DE BOLLINGER». Hasta hoy se calculaba y
            no llegaba a ninguna pantalla — el descuido del tick volume, que
            estuvo un día entero llegando a la nada.

            ⚠️ VA EN SU PROPIA SECCIÓN Y POR UN MOTIVO MÁS FUERTE QUE LA
            REVERSIÓN. La reversión mira la fuerza al revés que la app, así que
            nunca puede coincidir con ella en par+lado. Bollinger NO MIRA LA
            FUERZA, así que sí puede: el 2026-10-20 sacó GBP/USD VENTA y
            GBP/JPY VENTA mientras la app proponía esos dos mismos pares en
            COMPRA. Mezclarlas en la tabla de arriba sería ilegible.

            ⚠️ NO LLEVA NÚMEROS DEL BANCO DE PRUEBAS ESCRITOS A MANO, y es
            deliberado: aquí vivía `MEDICION.reversion` y en este repositorio
            hay DOS casos escritos de un número a mano que envejeció enseñando
            una pérdida como ganancia. Lo que esta regla midió —un poco a favor
            con solo spread y EN CONTRA pagando swap— va contado con palabras
            en `explica`, que no caduca, y lo real lo cuenta `AvisoSombra`
            leyendo el historial en vivo. */}
        {!loading && !error && setupsBollinger.length > 0 && (
          <section style={{ marginTop: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <h2 className="section-title" style={{ margin: 0 }}>{t('bandas.titulo')}</h2>
              <Chip color="var(--amber)">{t('reversion.marca')}</Chip>
            </div>
            <p style={{ margin: '10px 0 0', fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
              {t('bandas.explica')}
            </p>
            {/* La misma frase que evitó la confusión con la reversión, y aquí
                hace más falta: son los MISMOS pares con el lado al revés. */}
            <p style={{ margin: '8px 0 0', fontSize: 13, color: 'var(--amber)', lineHeight: 1.6 }}>
              {t('bandas.ojoContrario')}
            </p>
            {/* Cuántas operaciones reales lleva y cuánto puede moverse su
                número por casualidad. Lo cuenta en vivo del historial: ni un
                número escrito a mano que pueda quedarse viejo. */}
            <div style={{ margin: '12px 0 14px' }}>
              <AvisoSombra ops={real.resumen?.bollinger?.total ?? null} />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {setupsBollinger.map((s) => (
                <SetupCard key={s.name + s.lado} s={s} t={t} onVerSetup={onVerSetup} />
              ))}
            </div>
          </section>
        )}

        {/* ⚠️ LOS NIVELES RAZONABLES, LA SEXTA REGLA EN PRUEBAS (2026-12-07).
            Lo pidió Néstor: las señales de la app casi siempre arriesgan más
            de lo que buscan ganar, y «las apps tienen que hablar pero sin
            mentiras ni engaños». Son las MISMAS entradas que la app con el R/B
            siempre entre 1:1 y 1:3, así que pueden repetir par y lado con la
            sección de arriba: la diferencia son los niveles, y el texto lo dice.

            ⚠️ Como con Bollinger, ningún número del banco escrito a mano: lo
            real lo cuenta `AvisoSombra` leyendo el historial en vivo. */}
        {!loading && !error && setupsRazonables.length > 0 && (
          <section style={{ marginTop: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <h2 className="section-title" style={{ margin: 0 }}>{t('razonable.titulo')}</h2>
              <Chip color="var(--amber)">{t('reversion.marca')}</Chip>
            </div>
            <p style={{ margin: '10px 0 0', fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
              {t('razonable.explica')}
            </p>
            <p style={{ margin: '8px 0 0', fontSize: 13, color: 'var(--amber)', lineHeight: 1.6 }}>
              {t('razonable.ojo')}
            </p>
            <div style={{ margin: '12px 0 14px' }}>
              <AvisoSombra ops={real.resumen?.razonable?.total ?? null} />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {setupsRazonables.map((s) => (
                <SetupCard key={s.name + s.lado} s={s} t={t} onVerSetup={onVerSetup} />
              ))}
            </div>
          </section>
        )}

        {/* ⚠️ EL CORTE PARES CON DÓLAR / CRUCES, DEBAJO DE LAS TRES LISTAS Y
            PLEGADO (2026-10-23). Lo pidió Néstor: «quiero ver como señales
            aparte las señales que dan positivo».

            Va aquí abajo y no arriba a propósito. Estas señales YA están en
            pantalla, cada una en la sección de su regla; aquí se repiten
            agrupadas por el montón en que caen. Puesto arriba, una partición
            encontrada A POSTERIORI —sobre los mismos días con los que se
            encontró— se leería como «lo bueno» y las secciones de verdad
            pasarían a parecer el relleno.

            No apaga ni cambia ninguna señal: la app sigue con sus 14 pares,
            que es lo que Néstor pidió expresamente («no quites nada»). */}
        {!loading && !error && (
          <MidePositivo
            setups={setups}
            setupsReversion={setupsReversion}
            setupsBollinger={setupsBollinger}
          />
        )}

        <section style={{ borderTop: '1px solid var(--border)', paddingTop: 20, display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.6, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div>
              <strong style={{ color: 'var(--text)' }}>{t('tablero.riesgoTitulo')}</strong> {t('tablero.riesgoTexto')}</div>
            <div>
              <strong style={{ color: 'var(--text)' }}>{t('tablero.limitacionesTitulo')}</strong> {t('tablero.limitaciones')}
            </div>
            <div>{t('tablero.educativo')}</div>
          </div>
          {!loading && !error && (
            <button
              onClick={descargar}
              className="mono"
              style={{
                fontSize: 13,
                fontWeight: 600,
                padding: '10px 18px',
                borderRadius: 6,
                border: '1px solid oklch(0.45 0.05 155)',
                background: 'oklch(0.24 0.03 155)',
                color: 'oklch(0.85 0.08 155)',
                cursor: 'pointer',
              }}
            >
              {t('tablero.descargarMd')}
            </button>
          )}
        </section>
      </main>
    </div>
  )
}

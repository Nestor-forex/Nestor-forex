import { useMemo } from 'react'
import { limitaciones } from '../lib/fakeData'
import { sesgoColor, tendColor, rsiColor, fmtDif } from '../lib/display'
import { fmtFechaHoy, fmtFecha, claveSesionActiva } from '../lib/format'
import { useIdioma } from '../lib/i18n'
import { VENTAS_PAUSADAS } from '../lib/reglas'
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
import SetupCard from './SetupCard'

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

export default function TableroCompleto({ onVolver, onVerSetup, filtro = null, loading, error, stale, guardadoEl, monedas, pares, compras, ventas, vigilancia, setups, setupsPausados = [], onIrExperimentos = null, correlaciones = [], riesgoSenales = [], compresionPares = [], corte, fp = null, mt5Hora = null, generadoEl, horasViejo, costePorAntiguedad }) {
  const { t, locale } = useIdioma()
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
              {/* Las que pasaron el umbral hoy, con sus niveles, viven desde el
                  2026-12-07 en Historial → Experimentos: son un experimento (la
                  app las anota y no las propone). Aquí solo se dice cuántas son. */}
              {setupsPausados.length > 0 && (
                <p style={{ margin: '10px 0 0', fontSize: 12.5, color: 'var(--amber)', lineHeight: 1.55 }}>
                  {t('experimentos.pausadasEnExperimentos', { n: setupsPausados.length })}
                </p>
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

        {/* ⚠️ LOS EXPERIMENTOS SE MUDARON (2026-12-07). Aquí vivían las
            señales de hoy de la reversión, Bollinger, los niveles razonables y
            «Lo que mide positivo». Néstor: «es confuso ver todos los
            experimentos». Ahora todo lo que está en pruebas vive junto en
            Historial → Experimentos, y este tablero se queda con lo que la app
            de verdad mira y propone. Queda un enlace para que nadie los busque
            aquí y crea que se perdieron. */}
        {!loading && !error && onIrExperimentos && (
          <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <h2 className="section-title" style={{ margin: 0 }}>{t('experimentos.enlaceTitulo')}</h2>
            <p style={{ margin: 0, fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.55 }}>
              {t('experimentos.enlaceTablero')}
            </p>
            <button type="button" className="btn" onClick={onIrExperimentos}>
              {t('experimentos.verExperimentos')}
            </button>
          </section>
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

import { partirPorRsi } from '../lib/historialCalc'
// Los dos umbrales se LEEN de donde vive la regla, nunca se escriben aquí: el
// texto que describe un número se queda viejo cuando el código que lo usa se
// actualiza solo. Es la disciplina de `UMBRAL_FUERZA` y `ATR_REVERSION`.
import { RSI_REVERSION, RSI_REVERSION_ESTRICTO } from '../lib/marketCalc'
import { margen } from '../lib/diagnostico'
import { TEXTO } from '../lib/historialEstilos'

// Las piezas que comparten las dos vistas del Historial —«Señales de la app» y
// «Experimentos»— desde el 2026-12-07. Viven aquí para que el mismo bloque de
// números, la misma etiqueta y la misma fila no existan dos veces.

const COLOR = {
  ganada: 'var(--green)',
  perdida: 'var(--red)',
  abierta: 'var(--text-muted)',
  caducada: 'var(--text-muted)',
}

// La marca que distingue una reversión de una señal normal. Vive aparte
// porque la usan dos sitios —el encabezado del resumen y cada fila— y si se
// escribiera dos veces, un día dirían cosas distintas.
export function Etiqueta({ children }) {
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
export function PorRsi({ filas, t }) {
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

export function FilaRsi({ etiqueta, c, t }) {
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
export function Resumen({ resumen, porRiesgo, t }) {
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

export function Dato({ valor, etiqueta, color }) {
  return (
    <div style={{ flex: 1 }}>
      <div className="mono" dir="ltr" style={{ fontSize: 20, fontWeight: 700, color: color || 'var(--text)' }}>
        {valor}
      </div>
      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{etiqueta}</div>
    </div>
  )
}

export function Fila({ f, t, locale }) {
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

export function Aviso({ children, ambar }) {
  return (
    <div className="card" style={ambar ? { borderColor: 'var(--amber)' } : undefined}>
      <p style={{ ...TEXTO, margin: 0 }}>{children}</p>
    </div>
  )
}

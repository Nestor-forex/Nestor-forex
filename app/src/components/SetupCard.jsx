// Una tarjeta de señal, con su etiqueta de regla. Vive en su propio archivo
// desde el 2026-12-07 porque la pintan DOS pantallas: el tablero completo (las
// señales de la app) y «Experimentos» (las reglas en pruebas). Dos copias se
// separarían en cuanto alguien tocara una.

export function Chip({ children, color }) {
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

export default function SetupCard({ s, t, onVerSetup }) {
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

import { useIdioma } from '../lib/i18n'
import AvisoSombra from './AvisoSombra'
import ReglaDestacada from './ReglaDestacada'
import OpinionesIA from './OpinionesIA'
import AgenteIA from './AgenteIA'
import SenalesSombra from './SenalesSombra'
import MidePositivo from './MidePositivo'
import SelectorHistorial from './SelectorHistorial'
import SetupCard, { Chip } from './SetupCard'
import { Aviso, Etiqueta, Fila, PorRsi, Resumen } from './HistorialPiezas'
import { BLOQUE_EXPERIMENTO, TEXTO } from '../lib/historialEstilos'
import { useHistorial } from '../lib/useHistorial'
import { MEDICION } from '../lib/medicion'
// El listón se LEE de donde vive, nunca se escribe en el texto.
import { OPS_PARA_CREER } from '../lib/sombra'

// «EXPERIMENTOS»: TODO LO QUE ESTÁ EN PRUEBAS, EN UN SOLO SITIO (2026-12-07).
//
// Néstor: «para mí es un poco confuso ver todos los experimentos incluyendo
// los nuevos… que opinas si todo lo que es experimentos se encuentren en un
// solo lugar». Antes estaban repartidos en tres pantallas: las señales de hoy
// de cada regla en el tablero completo (justo al lado de las de la app), sus
// resultados en el Historial y sus avisos en el Barrido. Ahora:
//
//   1. el aviso de que NADA de esto es una señal, ANTES de cualquier número;
//   2. los resultados de cada regla, con cuántas operaciones lleva de las 150;
//   3. lo que cada regla señala HOY, con sus niveles;
//   4. lo último que anotó cada una, la IA (opiniones y agente) y la lista;
//   5. al final, qué experimentos le suenan a cada persona.
//
// ⚠️ NO CAMBIA NADA DE CÓMO FUNCIONAN. Ni una señal, ni una medición, ni un
// aviso: solo dónde se ven. Y el tablero se queda con lo que la app propone,
// que era el motivo de fondo — un experimento al lado de una señal de la app
// se lee como una señal más, que es justo lo que la app dice no hacer.
//
// Las señales de hoy llegan por props desde `App.jsx` (salen del barrido, como
// las de la app); los resultados, de `useHistorial`. Los avisos llegan ya
// armados en `avisos`, para que la tarjeta siga montándose en un solo sitio.
export default function ExperimentosTab({
  onTab,
  onVerSetup,
  cargandoMercado = false,
  setupsReversion = [],
  setupsBollinger = [],
  setupsRazonables = [],
  setupsPausados = [],
  setupsApp = [],
  avisos = null,
}) {
  const { t, locale } = useIdioma()
  const { cargando, error, senales, filas, filasReversion, filasCaida, filasTodas, resumen } = useHistorial()

  // La lista de abajo: solo lo que NO es de la app. Las señales de la app
  // tienen su propia lista en «Señales de la app».
  const deLaApp = new Set(filas.map((f) => `${f.id}@${f.vistoEl}`))
  const filasExperimentos = filasTodas.filter((f) => !deLaApp.has(`${f.id}@${f.vistoEl}`))
  const hayHoy = setupsReversion.length + setupsBollinger.length + setupsRazonables.length + setupsPausados.length > 0

  return (
    <>
      <SelectorHistorial tab="experimentos" onTab={onTab} />
      <div>
        <h2 className="section-title" style={{ marginBottom: 4 }}>
          {t('experimentos.titulo')}
        </h2>
        <p style={{ ...TEXTO, margin: 0 }}>{t('experimentos.intro')}</p>
      </div>

      {/* ⚠️ EL AVISO VA ANTES DE CUALQUIER NÚMERO. Aquí lo caro no es leer
          mal un dato: es creer que una regla en pruebas es lo que la app
          propone. Mismo criterio que las tasas, el COT y la actividad. */}
      <div className="card" style={{ borderColor: 'var(--amber)' }}>
        <p style={{ ...TEXTO, margin: 0, color: 'var(--amber)' }}>{t('experimentos.aviso', { liston: OPS_PARA_CREER })}</p>
      </div>

      {cargando ? (
        <Aviso>{t('historial.cargando')}</Aviso>
      ) : error ? (
        <Aviso ambar>{t('historial.error')}</Aviso>
      ) : (
        <>
          <h3 style={SUBTITULO}>{t('experimentos.resultadosTitulo')}</h3>
          {/* ⚠️ LOS NÚMEROS VAN POR REGLA, Y ESO NO SE MEZCLA NUNCA.
              Las filas sí se juntan abajo —Néstor quiere leer la historia
              seguida— pero cada porcentaje tiene que seguir respondiendo SU
              pregunta. Un promedio de las dos reglas no responde ninguna: la
              app acierta más y pierde, la reversión acierta menos y gana; el
              punto medio no describe a ninguna de las dos. */}
          {/* «Comprar la caída», arriba de todo y destacada (2026-11-14). Lo
              pidió Néstor: es la única regla que va en positivo en el registro
              real. Ver `ReglaDestacada.jsx` — «va primera» lo CALCULA la app, y
              la tarjeta dice antes de cualquier número que es un experimento. */}
          <ReglaDestacada resumen={resumen} filas={filasCaida} />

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

          {/* La esperanza, explicada UNA vez en esta vista. */}
          <p style={{ ...TEXTO, margin: 0, fontSize: 12 }}>{t('historial.esperanzaNota')}</p>
        </>
      )}

      {/* ⚠️ LAS SEÑALES DE HOY, CADA REGLA EN SU SECCIÓN. Vivían en el tablero
          completo, al lado de las de la app (desde el 2026-12-07 ya no). Cada
          tarjeta lleva la etiqueta de su regla, así que se reconoce sola. */}
      <div style={{ ...BLOQUE_EXPERIMENTO }}>
        <h3 style={SUBTITULO}>{t('experimentos.hoyTitulo')}</h3>
        <p style={{ ...TEXTO, margin: 0 }}>{t('experimentos.hoyIntro')}</p>
        {cargandoMercado && <p style={{ ...TEXTO, margin: 0 }}>…</p>}
        {!cargandoMercado && !hayHoy && <p style={{ ...TEXTO, margin: 0 }}>{t('experimentos.hoyVacio')}</p>}
      </div>

          {/* ⚠️ LA REGLA CONTRARIA VA EN SU PROPIA SECCIÓN, NUNCA EN LA DE ARRIBA.
              La app compra lo fuerte; esto compra lo débil. Son reglas opuestas,
              y mezclarlas en la misma tabla sería el peor error posible aquí:
              nadie podría saber cuál está mirando. Por eso la lista llega
              separada desde `derivarVista` y no se concatena en ningún sitio. */}
          {!cargandoMercado && setupsReversion.length > 0 && (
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
                {!error && (
                  <>
                    <span style={{ color: 'var(--text-muted)' }}>{t('reversion.enReal')}</span>
                    <span dir="ltr">
                      {cargando || !resumen ? (
                        '…'
                      ) : (
                        <>
                          {resumen.reversion.total} ops · {resumen.reversion.ganadas}–
                          {resumen.reversion.perdidas} ·{' '}
                          <strong
                            style={{ color: resumen.reversion.pips >= 0 ? 'var(--green)' : 'var(--red)' }}
                          >
                            {resumen.reversion.pips >= 0 ? '+' : ''}
                            {resumen.reversion.pips} pips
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
          {!cargandoMercado && setupsBollinger.length > 0 && (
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
                <AvisoSombra ops={resumen?.bollinger?.total ?? null} />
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
          {!cargandoMercado && setupsRazonables.length > 0 && (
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
                <AvisoSombra ops={resumen?.razonable?.total ?? null} />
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
          {!cargandoMercado && (
            <MidePositivo
              setups={setupsApp}
              setupsReversion={setupsReversion}
              setupsBollinger={setupsBollinger}
            />
          )}

          {/* ⚠️ LAS VENTAS EN PAUSA QUE PASARON EL UMBRAL HOY (2026-11-13).
              Néstor: «si pasan los umbrales quiero que se vean». Son señales de
              la app que la app NO propone: el vigía las anota como experimento.
              El aviso va ANTES de las tarjetas, que es cuando sirve. */}
          {!cargandoMercado && setupsPausados.length > 0 && (
            <section style={{ marginTop: 8 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <h2 className="section-title" style={{ margin: 0 }}>{t('experimentos.pausadasTitulo')}</h2>
                <Chip color="var(--amber)">{t('reversion.marca')}</Chip>
              </div>
              <p style={{ margin: '10px 0 0', fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                {t('tablero.ventasPausadas')}
              </p>
              <p style={{ margin: '8px 0 14px', fontSize: 12.5, color: 'var(--amber)', lineHeight: 1.55 }}>
                {t('tablero.ventasPausadasHoy')}
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {setupsPausados.map((s) => (
                  <SetupCard key={s.name + s.lado} s={s} t={t} onVerSetup={onVerSetup} />
                ))}
              </div>
            </section>
          )}


      {!cargando && !error && (
        <>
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

          {filasExperimentos.length > 0 && (
            <>
              <h3 style={SUBTITULO}>{t('experimentos.listaTitulo')}</h3>
              {/* Una sola lista, en orden de fecha, cada fila con la etiqueta
                  de su regla: sin ella, dos reglas OPUESTAS se leerían como si
                  fueran lo mismo. */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {filasExperimentos.map((f) => (
                  <Fila key={`${f.id}@${f.vistoEl}`} f={f} t={t} locale={locale} />
                ))}
              </div>
              <p style={{ ...TEXTO, margin: 0 }}>{t('historial.pie')}</p>
            </>
          )}
        </>
      )}

      {/* Al final: qué experimentos le suenan a cada uno. Vivía en el Barrido
          (hasta el 2026-12-07); en el Barrido queda un enlace hasta aquí. */}
      {avisos}
    </>
  )
}

const SUBTITULO = { margin: '6px 0 0', fontSize: 14, fontWeight: 700 }

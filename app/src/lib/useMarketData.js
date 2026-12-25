import { useEffect, useState } from 'react'
import { pedirDato } from './datosApp.js'
import { derivarVista } from './marketCalc'
import { useT } from './i18n'

// De dónde salen los precios.
//
// Hasta 2026-08-09 la app le pedía los cierres directamente a Frankfurter
// (BCE), que es gratis e ilimitado. Ahora usa velas diarias reales de Twelve
// Data —con máximo y mínimo, no solo el cierre—, y esa fuente sí tiene tope:
// 8 consultas por minuto y 800 al día. Si cada persona que abre la app pidiera
// los 14 pares, con un puñado de miembros se acabaría la cuota, y con dos
// abriéndola a la vez fallaría.
//
// Por eso la consulta se hace UNA vez al día, en el vigía, y lo que la app
// baja es el barrido ya calculado. Sale igual de fresco (las velas diarias
// cambian una vez al día) y aguanta los miembros que hagan falta.
//
// El archivo lo escribe app/scripts/vigia.mjs en la rama `datos`.
// Desde el 2026-12-25 se lee de Firebase Storage con la sesión del miembro
// (`datosApp.js`), no del repositorio público: una copia de la rama `datos`.

const CACHE_KEY = 'nf_market_cache_v2'
const LIMITE_MS = 15_000

// A partir de cuántas horas el barrido se enseña en ámbar («esto ya está
// viejo»). Ver `frescura.js` para por qué el número NO vive allí.
//
// DERIVADO, no copiado de la app hermana: aquí el vigía corre UNA VEZ AL DÍA
// (15:50 UTC, con tres intentos) y las velas diarias cambian una vez al día,
// así que un barrido de hace 20 horas es perfectamente normal y marcarlo en
// ámbar sería una alarma que suena siempre. Lo anormal es que pase un día
// entero sin publicarse: 24 h + 2 de holgura para el retraso del reloj de
// GitHub (medido: hasta 6 h 24 min antes del reloj externo).
//
// ⚠️ En Intradía el mismo número es 2, porque allí el vigía corre cada hora.
// Un dato de 3 horas es viejo allí y normal aquí — hay una comprobación
// dedicada a eso en `prueba-frescura.mjs`.
const HORAS_VIEJO = 26

// ⚠️ AQUÍ NO HAY TABLA, Y ES UNA DECISIÓN, NO UN OLVIDO.
//
// En Intradía está MEDIDO cuántas señales dejan de poder tomarse cuando el
// barrido envejece (19.899 velas de una hora, el 2026-10-07). Aquí NO se ha
// medido: una vela es un día, el retraso equivalente es «el barrido de ayer» y
// eso es otra pregunta con otro umbral.
//
// Copiar el número de la hermana sería inventar un dato sobre esta app, que es
// exactamente lo que esta app dice no hacer — y la lección de `barridoSwap` y
// la del ATR. Con `null`, `costeDeLaAntiguedad` devuelve `null` y la pantalla
// no afirma nada.
//
// Si algún día se mide aquí, el guion equivalente sería el de Intradía con los
// retrasos en DÍAS y el umbral derivado del spread de Swing (1,3 % del stop, o
// sea 0,02), no copiado.
const COSTE_POR_ANTIGUEDAD = null

function leerCache() {
  try {
    const cache = JSON.parse(localStorage.getItem(CACHE_KEY))
    if (cache?.barrido?.pares && cache.guardadoEl) return cache
  } catch {
    // caché corrupta o bloqueada, se ignora
  }
  return null
}

// Baja el barrido del día. Si no hay internet, reutiliza la última copia
// guardada —aunque sea de días atrás— marcándola como vieja, para que la app
// siga sirviendo de algo en el avión o sin señal.
async function obtenerBarrido() {
  try {
    const r = await pedirDato('swing', 'estado/barrido.json', { limiteMs: LIMITE_MS })
    if (!r.ok) throw new Error('HTTP ' + r.status)
    const barrido = await r.json()
    if (!barrido?.pares?.length) throw new Error('barrido vacío')

    const guardadoEl = new Date().toISOString().slice(0, 10)
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify({ guardadoEl, barrido }))
    } catch {
      // Sin espacio o en modo privado: da igual, es solo la copia de respaldo.
    }
    return { barrido, guardadoEl, stale: false }
  } catch (e) {
    const cache = leerCache()
    if (cache) return { barrido: cache.barrido, guardadoEl: cache.guardadoEl, stale: true }
    throw e
  }
}

// Baja (o reutiliza la caché) y arma la vista del barrido.
// thr = umbral de diferencial para clasificar sesgo, topN = setups por lado.
export function useMarketData({ thr = 0.5, topN = 3 } = {}) {
  const t = useT()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [data, setData] = useState(null)
  const [stale, setStale] = useState(false)
  const [guardadoEl, setGuardadoEl] = useState(null)

  useEffect(() => {
    let cancelado = false
    setLoading(true)
    setError(null)

    obtenerBarrido()
      .then(({ barrido, guardadoEl, stale }) => {
        if (cancelado) return
        setData(barrido)
        setStale(stale)
        setGuardadoEl(guardadoEl)
      })
      .catch((e) => {
        if (cancelado) return
        setError('No se pudieron obtener los precios (' + e.message + '). Revisa la conexión y recarga.')
      })
      .finally(() => {
        if (!cancelado) setLoading(false)
      })

    return () => {
      cancelado = true
    }
  }, [])

  // `derivarVista` se sigue ejecutando aquí y no en el vigía porque necesita
  // el idioma de cada persona, y eso el servidor no lo sabe.
  // `incluirReversion` ENCENDIDO el 2026-09-05, a petición de Néstor.
  //
  // Hasta hoy solo la encendía el vigía, que la anotaba en la sombra sin
  // enseñarla. Lleva 12 operaciones reales resueltas (6 ganadas, 6 perdidas,
  // +117 pips) contra las de la app (17 resueltas, 65 % de acierto y −462
  // pips), así que ya no contradice lo medido en el banco de pruebas.
  //
  // ⚠️ Sale en su PROPIA lista (`setupsReversion`), nunca dentro de `setups`.
  // Son reglas opuestas —la app compra lo fuerte, esta compra lo débil— y
  // mezclarlas en la misma tabla sería el peor error posible aquí.
  const vista = data ? derivarVista(data, { thr, topN, t, incluirReversion: true }) : null

  return {
    loading,
    error,
    stale,
    guardadoEl,
    // Cuándo CALCULÓ el vigía este barrido. ⚠️ No es lo mismo que `ultima`,
    // que es la fecha de la VELA, ni que `guardadoEl`, que es cuándo lo bajó
    // este teléfono (o sea «hoy» casi siempre). Ver `frescura.js` para por qué
    // hacía falta un tercer dato y no bastaba con los dos que ya había.
    generadoEl: data?.generadoEl ?? null,
    horasViejo: HORAS_VIEJO,
    costePorAntiguedad: COSTE_POR_ANTIGUEDAD,
    ultima: data?.ultima ?? null,
    // Las velas tal como se publicaron, para la gráfica del modo práctica: las
    // MISMAS 20 con las que el programa decide si ganó o perdió.
    velasPractica: data ? { fechas20: data.fechas20, pares: data.pares } : null,
    ratesUSD: data?.ratesUSD ?? null,
    monedas: vista?.monedas ?? [],
    pares: vista?.pares ?? [],
    // Lo que necesita el Analizador (fase 3, 2026-11-13): una ficha por par,
    // con la geometría y el pivote propios de esta app ya resueltos.
    fichas: vista?.fichas ?? [],
    compras: vista?.compras ?? [],
    ventas: vista?.ventas ?? [],
    vigilancia: vista?.vigilancia ?? [],
    setups: vista?.setups ?? [],
    setupsReversion: vista?.setupsReversion ?? [],
    // Las ventas en pausa con sus niveles (2026-11-13), en su propia lista y
    // marcadas `pausada`: se enseñan, no se proponen ni hacen sonar el celular.
    setupsPausados: vista?.setupsPausados ?? [],
    // El toque de banda de Bollinger, la quinta regla en pruebas (2026-10-13).
    // Lo pidió Néstor el 2026-10-20: «TOCA LO DE BOLLINGER».
    //
    // ⚠️ Se calcula SIEMPRE y sin interruptor, al revés que `setupsCaida`: solo
    // necesita los 20 cierres y el RSI, y los dos viajan en `barrido.json`.
    // `setupsCaida` necesita los 300 extremos, que el barrido descarta al
    // publicarse, así que ésa no se puede calcular aquí y sigue fuera.
    //
    // ⚠️ VA EN SU PROPIA LISTA, nunca dentro de `setups`. Y aquí el motivo es
    // MÁS fuerte que con la reversión: Bollinger no mira la fuerza, así que
    // puede proponer el MISMO par que la app con el lado CONTRARIO el mismo día
    // — el 2026-10-20 sacó GBP/USD VENTA y GBP/JPY VENTA mientras la app
    // proponía las dos en COMPRA. Mezclarlas sería ilegible.
    setupsBollinger: vista?.setupsBollinger ?? [],
    // Los niveles razonables (2026-12-07): las mismas entradas que la app con el
    // R/B entre 1:1 y 1:3, en su propia sección del tablero. Es un experimento.
    setupsRazonables: vista?.setupsRazonables ?? [],
    // ⚠️ ESTAS DOS FALTABAN, y por eso sus tarjetas NO SE VEÍAN en la app
    // publicada (encontrado el 2026-10-07). `derivarVista` las calculaba,
    // `App.jsx` las pasaba y `TableroCompleto` las recibía con `= []` por
    // defecto, así que `Correlacion` y `RiesgoSenales` devolvían `null` sin que
    // nada fallara. Lo vigila ahora `scripts/prueba-cableado.mjs`.
    correlaciones: vista?.correlaciones ?? [],
    // Compresión, posición en el rango y niveles del último movimiento.
    // Pasa por el hook desde el primer día, que es la lección del 2026-10-07:
    // dos tarjetas estuvieron MESES sin pintarse porque `derivarVista` las
    // calculaba y el hook no las devolvía, y nada fallaba.
    compresionPares: vista?.compresionPares ?? [],
    riesgoSenales: vista?.riesgoSenales ?? [],
    corte: vista?.corte ?? '…',
  }
}

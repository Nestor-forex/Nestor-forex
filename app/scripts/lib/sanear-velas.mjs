// UN MÁXIMO O UN MÍNIMO IMPOSIBLE NO ENTRA (2026-12-07).
//
// Twelve Data entrega a veces una vela con un extremo roto. El caso que lo
// destapó: NZD/USD del 2026-04-29 trae un máximo de 1,71632 cuando el par
// estaba en 0,58 y cerró en 0,5829. Ese día no pasó nada en el mercado: es un
// dato roto del proveedor. Y no falla nada: se lee como una vela más.
//
// Lo que hacía, sin dar ningún error:
//   · el banco de pruebas del stop móvil «ganó» 131 veces lo arriesgado en UNA
//     operación, y tres variantes salieron positivas por esa sola vela;
//   · la tarjeta de Estacionalidad decía que NZD/USD se mueve 1,62 veces más en
//     abril y 1,46 veces más los miércoles (el 29 de abril fue miércoles);
//   · el laboratorio «prueba tu propia regla» habría dado una ganancia falsa en
//     cualquier regla que pasara por esa vela.
//
// ⚠️ LA REGLA, Y POR QUÉ ASÍ
//
// Una mecha (lo que el máximo pasa del cuerpo, o el mínimo baja de él) se
// sustituye por el cuerpo SOLO si se cumplen LAS DOS cosas:
//
//   1. la mecha mide más de `VECES_MEDIANA` veces el recorrido mediano diario
//      de ese par (h − l, sobre toda la serie pedida);
//   2. y el CIERRE apenas se movió respecto al de ayer: menos de
//      `CIERRE_TRANQUILO` veces ese mismo recorrido mediano.
//
// La segunda es la que separa un dato roto de un día de verdad extraordinario.
// El 15 de enero de 2015, cuando el Banco Nacional Suizo soltó el franco, la
// mecha de EUR/CHF fue enorme — y el CIERRE se movió un 15 %. Una mecha gigante
// con el cierre de siempre es lo que deja un tick malo, no el mercado.
//
// ⚠️ Y el umbral es ALTO a propósito, porque los dos errores no cuestan igual:
// dejar pasar un dato roto lo canta el registro de abajo y se ve en una tabla
// rara; recortar un extremo de verdad lo borra en silencio. Con 8 veces la
// mediana, el «flash crash» de la libra de octubre de 2016 (una mecha de ~7
// veces, de verdad) se queda como estaba.
//
// ⚠️ NO SE INVENTA NADA: el extremo pasa a ser el máximo (o el mínimo) entre el
// cierre de ayer, la apertura y el cierre de hoy — lo único que se SABE que el
// precio tocó. Y cada arreglo se devuelve para imprimirlo: un filtro callado es
// un filtro que nadie revisa.

/** La mecha tiene que medir más que esto, en recorridos medianos del par. */
export const VECES_MEDIANA = 8

/** Y el cierre moverse menos que esto respecto al de ayer, en las mismas unidades. */
export const CIERRE_TRANQUILO = 3

function mediana(xs) {
  if (!xs.length) return null
  const s = [...xs].sort((a, b) => a - b)
  return s[Math.floor(s.length / 2)]
}

const finito = Number.isFinite

/**
 * @param mapa  Map(fecha → { c, h, l, o? }) de UN par.
 * @param sym   el nombre del par, solo para el registro.
 * @returns { mapa, arreglos } — un Map NUEVO (el de entrada no se toca) y la
 *          lista de lo que se cambió, con el valor de antes y el de después.
 */
export function sanearVelas(mapa, sym = '') {
  const fechas = [...mapa.keys()].sort()
  const rangos = []
  for (const d of fechas) {
    const v = mapa.get(d)
    if (finito(v.h) && finito(v.l) && v.h > v.l) rangos.push(v.h - v.l)
  }
  const med = mediana(rangos)
  const salida = new Map()
  const arreglos = []

  let cAyer = null
  for (const d of fechas) {
    let v = mapa.get(d)
    let { h, l } = v
    // Sin recorrido mediano o sin cierre de ayer no hay contra qué comparar:
    // se deja como vino. Ante la duda, no tocar.
    if (med && finito(cAyer) && finito(v.c)) {
      const tranquilo = Math.abs(v.c - cAyer) < CIERRE_TRANQUILO * med
      // ⚠️ LA APERTURA TAMBIÉN PUEDE VENIR ROTA (EUR/CHF del 2024-01-02 abre en
      // 0,974 con los dos cierres en 0,93). Si fuera parte del «cuerpo», el
      // máximo roto se llevaría a OTRO número roto. Una apertura imposible se
      // QUITA — sin ella la gráfica cae a barras de máximo-mínimo, que es lo
      // honesto — y no se inventa otra.
      if (tranquilo && finito(v.o) &&
        (v.o - Math.max(cAyer, v.c) > VECES_MEDIANA * med || Math.min(cAyer, v.c) - v.o > VECES_MEDIANA * med)) {
        arreglos.push({ par: sym, fecha: d, campo: 'o', antes: v.o, despues: null, veces: +(Math.abs(v.o - v.c) / med).toFixed(1) })
        const { o: _quitada, ...sinApertura } = v
        v = sinApertura
      }
      const cuerpo = [cAyer, v.c, ...(finito(v.o) ? [v.o] : [])]
      const arriba = Math.max(...cuerpo)
      const abajo = Math.min(...cuerpo)
      if (tranquilo && finito(h) && h - arriba > VECES_MEDIANA * med) {
        arreglos.push({ par: sym, fecha: d, campo: 'h', antes: h, despues: arriba, veces: +((h - arriba) / med).toFixed(1) })
        h = arriba
      }
      if (tranquilo && finito(l) && abajo - l > VECES_MEDIANA * med) {
        arreglos.push({ par: sym, fecha: d, campo: 'l', antes: l, despues: abajo, veces: +((abajo - l) / med).toFixed(1) })
        l = abajo
      }
    }
    salida.set(d, { ...v, h, l })
    if (finito(v.c)) cAyer = v.c
  }
  return { mapa: salida, arreglos }
}

// ─────────────────────────────────────────────────────────────────────────
// LA SEGUNDA PRUEBA, SOLO PARA LOS CRUCES: una cota que no es una opinión
// ─────────────────────────────────────────────────────────────────────────
//
// El mismo 2024-01-02 que rompió EUR/CHF trae NZD/CHF con un máximo de 0,55925.
// Esa mecha mide 7,5 veces el recorrido mediano: por debajo del umbral de 8, así
// que la primera prueba la deja pasar. Y es imposible: ese día NZD/USD no pasó
// de 0,6328 ni USD/CHF de 0,8508, y 0,6328 × 0,8508 = 0,5384. Un cruce NO puede
// subir más que lo que dan los máximos de sus dos patas contra el dólar,
// multiplicados (o divididos por el mínimo de la otra, si va al revés).
//
// Esa cota no se elige: es aritmética. Lo único elegido es el margen
// (`MARGEN_CRUCE`), porque cada par sale de un feed distinto del proveedor y
// pueden diferir un poco. Pasada la cota más el margen, el extremo se lleva al
// cuerpo de la vela, igual que en la primera prueba.
//
// ⚠️ Las patas se sanean ANTES que los cruces: si no, el máximo roto de NZD/USD
// del 2026-04-29 inflaría la cota de NZD/CHF y NZD/CAD y la prueba no vería nada.

/** Cuánto puede pasarse un cruce de la cota de sus patas antes de tocarlo. */
export const MARGEN_CRUCE = 0.01

/**
 * Cómo se arma cada cruce con sus patas contra el dólar. `div: true` es que esa
 * pata va DIVIDIENDO (EUR/NZD = EUR/USD ÷ NZD/USD), así que su mínimo da el
 * máximo del cruce.
 */
export const PATAS_DE_CRUCE = {
  'EUR/CHF': [{ par: 'EUR/USD' }, { par: 'USD/CHF' }],
  'EUR/CAD': [{ par: 'EUR/USD' }, { par: 'USD/CAD' }],
  'EUR/NZD': [{ par: 'EUR/USD' }, { par: 'NZD/USD', div: true }],
  'GBP/CAD': [{ par: 'GBP/USD' }, { par: 'USD/CAD' }],
  'GBP/JPY': [{ par: 'GBP/USD' }, { par: 'USD/JPY' }],
  'NZD/CHF': [{ par: 'NZD/USD' }, { par: 'USD/CHF' }],
  'NZD/CAD': [{ par: 'NZD/USD' }, { par: 'USD/CAD' }],
}

/** La cota de un cruce ese día, o null si falta alguna pata. */
export function cotaDeCruce(patas, fecha, porPar) {
  let alto = 1
  let bajo = 1
  for (const { par, div } of patas) {
    const v = porPar[par]?.get(fecha)
    if (!v || !finito(v.h) || !finito(v.l) || v.l <= 0) return null
    if (div) { alto /= v.l; bajo /= v.h } else { alto *= v.h; bajo *= v.l }
  }
  return { alto, bajo }
}

/**
 * Sanea los 14 pares: primero cada uno por su cuenta (primera prueba) y después
 * los cruces contra sus patas ya saneadas (segunda prueba).
 *
 * @param porPar { [par]: Map(fecha → vela) }
 * @returns { porPar, arreglos } — mapas NUEVOS; los de entrada no se tocan.
 */
export function sanearPares(porPar) {
  const salida = {}
  const arreglos = []
  for (const [sym, mapa] of Object.entries(porPar)) {
    const r = sanearVelas(mapa, sym)
    salida[sym] = r.mapa
    arreglos.push(...r.arreglos)
  }
  for (const [cruce, patas] of Object.entries(PATAS_DE_CRUCE)) {
    const mapa = salida[cruce]
    if (!mapa) continue
    const fechas = [...mapa.keys()].sort()
    let cAyer = null
    for (const d of fechas) {
      let v = mapa.get(d)
      const cota = cotaDeCruce(patas, d, salida)
      if (cota && finito(cAyer) && finito(v.c)) {
        // Una apertura fuera de la cota tampoco puede ser: se quita (ver arriba).
        if (finito(v.o) && (v.o > cota.alto * (1 + MARGEN_CRUCE) || v.o < cota.bajo * (1 - MARGEN_CRUCE))) {
          arreglos.push({ par: cruce, fecha: d, campo: 'o', antes: v.o, despues: null, cota: +(v.o > cota.alto ? cota.alto : cota.bajo).toPrecision(6) })
          const { o: _quitada, ...sinApertura } = v
          v = sinApertura
          mapa.set(d, v)
        }
        const cuerpo = [cAyer, v.c, ...(finito(v.o) ? [v.o] : [])]
        let { h, l } = v
        if (finito(h) && h > cota.alto * (1 + MARGEN_CRUCE) && h > Math.max(...cuerpo)) {
          arreglos.push({ par: cruce, fecha: d, campo: 'h', antes: h, despues: Math.max(...cuerpo), cota: +cota.alto.toPrecision(6) })
          h = Math.max(...cuerpo)
        }
        if (finito(l) && l < cota.bajo * (1 - MARGEN_CRUCE) && l < Math.min(...cuerpo)) {
          arreglos.push({ par: cruce, fecha: d, campo: 'l', antes: l, despues: Math.min(...cuerpo), cota: +cota.bajo.toPrecision(6) })
          l = Math.min(...cuerpo)
        }
        if (h !== v.h || l !== v.l) mapa.set(d, { ...v, h, l })
      }
      if (finito(v.c)) cAyer = v.c
    }
  }
  return { porPar: salida, arreglos }
}

/** Una línea por arreglo, para el registro del workflow. */
export function describirArreglo(a) {
  if (a.campo === 'o') {
    return `   ${a.par} ${a.fecha}: apertura ${a.antes} quitada (imposible con los cierres de ese día y del anterior)`
  }
  const que = a.campo === 'h' ? 'máximo' : 'mínimo'
  const porque = a.cota != null
    ? `sus dos patas contra el dólar no dan ${a.campo === 'h' ? 'más' : 'menos'} que ${a.cota}`
    : `la mecha medía ${a.veces} veces el recorrido mediano`
  return `   ${a.par} ${a.fecha}: ${que} ${a.antes} → ${a.despues} (${porque})`
}

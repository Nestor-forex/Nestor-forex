// Los textos de la página, en español. Para corregir una frase se cambia AQUÍ,
// sin tocar el diseño. Cuando llegue otro idioma, se copia este archivo
// (`en.ts`, …) y se traduce.
//
// ⚠️ Reglas que valen para cada línea de este archivo (brief v4):
//   · nunca la palabra «señales»: información, análisis, experimentos;
//   · ningún número de acierto como ventaja;
//   · ni el bróker del desarrollador ni la empresa o el modelo de la IA;
//   · ninguna promesa de ganancias.
// `scripts/revisar-textos.mjs` lo comprueba sobre la página ya construida y
// hace fallar el build si algo se cuela.
//
// Los números NO se escriben aquí: llegan de `src/datos.ts`, que los lee del
// código de las apps. Por eso varias frases son funciones.

import {
  DIAS_PRUEBA, FUNDADORES_MAX, OPS_PARA_CREER, MODULOS_CURSO, LECCIONES_CURSO,
  LECCIONES_GRATIS, PREGUNTAS, PRECIOS, ANOS_FUNDADOR, EJEMPLO_OPS, EJEMPLO_PCT,
  EJEMPLO_MARGEN,
} from '../datos'

export const t = {
  meta: {
    titulo: 'Nestor Forex · Información y formación en forex',
    descripcion:
      'Dos apps de información y formación en forex, Swing e Intradía. Te dicen qué mirar, en qué orden y cuánto arriesgas. Con números honestos y sin promesas.',
  },

  riesgo: {
    corto:
      'Operar forex tiene un riesgo alto y puedes perder tu capital. Nestor Forex es información y formación, no asesoría financiera.',
    enlace: 'Aviso completo',
    linea: 'Operar forex tiene un riesgo alto de pérdida. Esto es información y formación, no asesoría financiera.',
    completo:
      'Nestor Forex ofrece información y formación. No es asesoría financiera, de inversión ni recomendación personalizada. Operar divisas y CFD con apalancamiento tiene un riesgo alto y puedes perder todo el capital invertido. Los resultados de los experimentos son pasados y no garantizan resultados futuros. El Asistente Nestor es una IA y puede equivocarse. Opera solo con dinero que puedas permitirte perder.',
  },

  menu: {
    incluye: 'Qué incluye',
    honestidad: 'Honestidad',
    precios: 'Precios',
    preguntas: 'Preguntas',
    abrir: 'Abrir el menú',
  },

  cta: {
    prueba: `Prueba ${DIAS_PRUEBA} días gratis`,
    planes: 'Ver planes',
  },

  portada: {
    eyebrow: 'Nestor Forex Swing · Nestor Forex Intradía',
    titular: 'Lo que te tomaría una hora de gráficos, en una sola pantalla.',
    subtitulo:
      'Dos apps de información y formación, Swing e Intradía, que te dicen qué mirar, en qué orden y cuánto arriesgas. Sin operaciones para copiar y sin promesas.',
    nota: 'Se abre en el navegador del celular y la puedes instalar como app. No hay que descargar nada.',
    capturaAlt: 'Ilustración del barrido diario: la fuerza de las 8 divisas, ordenada',
  },

  honestidad: {
    titulo: 'Honestidad que puedes comprobar',
    intro: 'Esto es lo que nos distingue de casi todo el mercado, y lo puedes ver dentro de la app.',
    puntos: [
      {
        titulo: 'Te enseñamos nuestros números, también los malos.',
        texto: `Las reglas que estamos probando se publican con sus resultados reales, día a día, hasta llegar a ${OPS_PARA_CREER} operaciones. Hoy ninguna ha demostrado ser rentable después de costes, y la app lo dice en su pantalla.`,
      },
      {
        titulo: 'Cada porcentaje lleva su margen de error.',
        texto: `Un porcentaje alto con pocas operaciones no demuestra nada: un ${EJEMPLO_PCT} % sobre ${EJEMPLO_OPS} operaciones lleva un margen de ±${EJEMPLO_MARGEN} puntos, así que todavía no es concluyente. La app te enseña ese ± al lado de cada número, para que no te engañe nadie, tampoco nosotros.`,
      },
      {
        titulo: 'No ganamos nada porque operes más.',
        texto: 'Ningún bróker nos paga por tus operaciones. No tenemos ningún interés en que abras más de las que tú decidas.',
      },
      {
        titulo: 'Para quien empieza, una lista corta y en orden.',
        texto: 'Hay plataformas con todas las herramientas y ninguna guía de cuál usar. Aquí te decimos qué mirar primero y qué después.',
      },
    ],
    capturaAlt: 'Ilustración de la pantalla de Experimentos: cada regla con sus operaciones, su resultado y su margen de error',
    capturaPie: `Experimentos a la vista: cada regla en prueba con sus operaciones reales, su margen de error y cuántas le faltan para llegar a ${OPS_PARA_CREER}.`,
  },

  problema: {
    titulo: 'Una hora al día de gráficos. Y no saber qué mirar.',
    texto:
      'Fuerza de las divisas, noticias, tasas, costes de la operación, pares que se mueven juntos… Revisarlo todo puede tomarte una hora al día. Y si empiezas, ni siquiera sabes qué mirar primero.',
    solucion: 'Nestor Forex lo reúne en un solo sitio y en orden. La decisión sigue siendo tuya.',
  },

  incluye: {
    titulo: 'Qué incluye',
    intro: 'Las dos apps traen las mismas herramientas. Cambian el horizonte de las operaciones y las velas que usan.',
    bloques: [
      {
        id: 'mirar',
        titulo: 'Qué mirar hoy',
        texto: 'La fuerza de las 8 divisas, las noticias que vienen y lo que hacen los grandes fondos.',
        lista: ['Barrido diario de la fuerza de las divisas', 'Calendario económico', 'Tasas de interés', 'Posiciones de los grandes fondos (COT)', 'Correlación entre pares', 'Estacionalidad', 'Oro'],
      },
      {
        id: 'planifica',
        titulo: 'Planifica tu operación',
        texto: 'Tú eliges par y dirección; la app calcula Stop‑loss, Take-profit, lote y riesgo.',
        lista: ['Analizador de la operación', '«Paso a paso» para quien empieza'],
      },
      {
        id: 'protege',
        titulo: 'Protege tu cuenta',
        texto: 'Tú pones tu pérdida máxima del día y «Tu freno de hoy» te avisa cuando llegas.',
        lista: ['Mi perfil de riesgo', '«Tu freno de hoy»', 'Diario de operaciones, con importación desde MetaTrader 4 y 5'],
      },
      {
        id: 'practica',
        titulo: 'Practica y prueba tus ideas',
        texto: 'Opera sin dinero o prueba tu propia regla sobre datos pasados.',
        lista: ['Modo práctica sin dinero, con spread y swap', 'Laboratorio para probar tu propia regla', 'Experimentos a la vista'],
      },
      {
        id: 'aprende',
        titulo: 'Aprende',
        texto: `Curso de ${MODULOS_CURSO} módulos y ${LECCIONES_CURSO} lecciones, y un asistente que te explica lo que no entiendas.`,
        lista: [`${LECCIONES_CURSO} lecciones con video y voz`, 'Asistente Nestor'],
      },
    ],
    ademas: 'Además: avisos al celular, comunidad, soporte dentro de la app y 13 idiomas.',
    capturaAlt: (titulo: string) => `Ilustración del bloque «${titulo}»`,
  },

  apps: {
    titulo: 'Swing o Intradía',
    pregunta: '¿Puedes mirar el mercado durante el día?',
    texto:
      'Si no, empieza con Swing: velas diarias, operaciones de horas a días. Si sí, Intradía: velas de una hora, operaciones que se cierran el mismo día. ¿Quieres comparar? La plataforma completa trae las dos.',
    filas: { quien: 'Para quién', duracion: 'Duración de las operaciones', velas: 'Velas' },
    swing: {
      nombre: 'Nestor Forex Swing',
      etiqueta: 'Swing',
      quien: 'Quien revisa el mercado una vez al día',
      duracion: 'De horas a días',
      velas: 'Diarias',
      abrir: 'Abrir Swing',
    },
    intradia: {
      nombre: 'Nestor Forex Intradía',
      etiqueta: 'Intradía',
      quien: 'Quien puede seguir la sesión',
      duracion: 'Abren y cierran el mismo día',
      velas: 'De una hora',
      abrir: 'Abrir Intradía',
    },
  },

  empieza: {
    titulo: 'Para quien empieza',
    texto:
      '«Paso a paso» te lleva de la mano: de la fuerza de las divisas a una operación armada, en el orden en que se usan las herramientas. La dirección la eliges tú, y «Hoy no opero» es una salida tan válida como las demás.',
    curso: `Y el curso trae ${LECCIONES_GRATIS} lecciones gratis para empezar, con video y voz.`,
  },

  asistente: {
    titulo: 'Asistente Nestor',
    texto:
      'Una IA integrada en las apps que te explica cada herramienta, responde tus dudas y puede buscar en internet. No te dice qué comprar ni qué vender.',
    hace: ['Te explica cada herramienta y cada noticia en palabras sencillas', 'Responde tus dudas sobre lo que ves en la app', 'Puede buscar también en internet y te dice de dónde lo sacó'],
    noHace: ['No te dice qué comprar ni qué vender', 'No cambia los números de la app', 'Puede equivocarse: es una IA'],
    haceTitulo: 'Lo que hace',
    noHaceTitulo: 'Lo que no hace',
  },

  precios: {
    titulo: 'Precios',
    intro: `Para los primeros ${FUNDADORES_MAX} suscriptores, precio de fundador.`,
    moneda: 'USD/mes',
    recomendado: 'Recomendado',
    fundador: 'Precio de fundador',
    normal: 'Precio normal',
    planes: {
      completa: {
        nombre: 'Plataforma completa',
        detalle: 'Swing + Intradía',
        precio: PRECIOS.completa,
        preguntas: `${PREGUNTAS.completa} preguntas al día al Asistente`,
        extra: 'Las dos apps, el curso completo y todas las herramientas.',
      },
      una: {
        nombre: 'Una sola app',
        detalle: 'Swing o Intradía',
        precio: PRECIOS.una,
        preguntas: `${PREGUNTAS.una} preguntas al día al Asistente`,
        extra: 'Una app, el curso completo y todas sus herramientas.',
      },
      prueba: {
        nombre: 'Prueba gratis',
        detalle: `${DIAS_PRUEBA} días`,
        gratis: '0',
        preguntas: `${PREGUNTAS.prueba} preguntas al día al Asistente, sin búsqueda en internet`,
        extra: `${DIAS_PRUEBA} días gratis con las funciones básicas y las lecciones gratuitas del curso.`,
      },
    },
    garantiaFundador: `Precio de fundador garantizado ${ANOS_FUNDADOR} años. Después, siempre por debajo del precio normal.`,
    permanencia: 'Sin permanencia: si no renuevas, el servicio se suspende al día siguiente del vencimiento.',
    reembolso:
      'Puedes pedir el reembolso durante la primera hora después del pago. Pasada esa hora, se considera tiempo de uso y no se reembolsa.',
  },

  faq: {
    titulo: 'Preguntas frecuentes',
    items: [
      { p: '¿La app me dice cuándo entrar?', r: 'No. Te da información y calcula el riesgo de la operación que tú eliges.' },
      { p: '¿Qué son los Experimentos a la vista?', r: 'Reglas en prueba publicadas con todos sus resultados, buenos y malos. No son recomendaciones.' },
      { p: '¿Necesito experiencia?', r: 'No. «Paso a paso» y las lecciones gratis están pensadas para empezar.' },
      { p: '¿Funciona con mi bróker?', r: 'La información no depende del bróker. El diario importa informes de MetaTrader 4 y 5.' },
      {
        p: '¿Qué incluye la prueba gratis?',
        r: `${DIAS_PRUEBA} días con las funciones básicas, las lecciones gratuitas del curso y ${PREGUNTAS.prueba} preguntas al día al Asistente, sin búsqueda en internet.`,
      },
      { p: '¿Hay que instalar algo?', r: 'No. Se abre en el navegador del celular y, si quieres, la instalas como app.' },
      {
        p: '¿Cómo cancelo?',
        r: 'No tienes que hacer nada: si no renuevas el pago, el servicio se suspende automáticamente al día siguiente del vencimiento. No hay permanencia.',
      },
      {
        p: '¿Pierdo mi historial si me voy?',
        r: 'No. Al suscribirte recibes un número único anclado a tu correo. Si vuelves con el mismo correo, encuentras tu diario y tu historial tal como los dejaste.',
      },
      {
        p: '¿Quién puede ver mis operaciones?',
        r: 'Ningún otro suscriptor. El desarrollador, como administrador del sistema, puede acceder técnicamente a tu cuenta, y solo lo hace para resolver un problema tuyo. Tu contraseña no la puede ver nadie.',
      },
      {
        p: `¿Qué pasa con el precio de fundador después de ${ANOS_FUNDADOR} años?`,
        r: 'Sube, pero siempre queda por debajo del precio normal.',
      },
      {
        p: '¿Hay reembolso?',
        r: 'Sí, si lo pides durante la primera hora después del pago. Pasada esa hora, se considera tiempo de uso. Antes de pagar ya habrás tenido los días de prueba gratis.',
      },
    ],
  },

  final: {
    titulo: `Prueba Nestor Forex ${DIAS_PRUEBA} días, sin pagar.`,
    texto: 'Si no te ahorra tiempo, no te quedes.',
  },

  pie: {
    legales: 'Legal',
    aviso: 'Aviso de riesgo',
    terminos: 'Términos y condiciones',
    privacidad: 'Política de privacidad',
    soporte: 'Soporte',
    soporteApp: 'Escríbenos desde la pestaña Soporte, dentro de las apps.',
    idioma: 'Idioma',
    idiomaPronto: 'Más idiomas, pronto',
    derechos: 'Nestor Forex',
  },

  legal: {
    provisional: 'Texto provisional, pendiente de revisión legal antes de publicar.',
    volver: 'Volver al inicio',
  },
}

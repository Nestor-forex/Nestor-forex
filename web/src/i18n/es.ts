// Los textos de la página, en español. Para corregir una frase se cambia AQUÍ,
// sin tocar el diseño. Cuando llegue otro idioma, se copia este archivo
// (`en.ts`, …) y se traduce.
//
// ⚠️ Reglas que valen para cada línea de este archivo (brief v4):
//   · nunca la palabra prohibida del brief (se dice «información»,
//     «análisis», «experimentos», «operaciones para copiar»);
//   · ningún número de acierto como ventaja;
//   · ni el bróker del desarrollador ni la empresa o el modelo de la IA;
//   · ninguna promesa de ganancias.
// `scripts/revisar-textos.mjs` lo comprueba sobre la página ya construida y
// hace fallar el build si algo se cuela.
//
// Los números NO se escriben aquí: llegan de `src/datos.ts`, que los lee del
// código de las apps. Por eso varias frases son funciones.
//
// La segunda versión (2026-12-19) usa el material que se fue guardando en la
// memoria del proyecto para esta página: las explicaciones «para
// suscriptores» (el volumen, el margen de error, la rejilla, la
// estacionalidad, la diferencia de tasas y el swap, la plataforma de
// gráficos…). Cada comparación dice cómo comprobarla.

import {
  DIAS_PRUEBA, FUNDADORES_MAX, OPS_PARA_CREER, MODULOS_CURSO, LECCIONES_CURSO,
  LECCIONES_GRATIS, LECCIONES_PRUEBA, PREGUNTAS, PRECIOS, ANOS_FUNDADOR, EJEMPLO_OPS, EJEMPLO_PCT,
  EJEMPLO_MARGEN, PARAMETROS, FECHA_CAPTURAS, TRADINGVIEW,
} from '../datos'

const lista = (xs: readonly number[]) => xs.join(', ').replace(/, (\d+)$/, ' y $1')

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
    incluye: 'Herramientas',
    comparar: 'Comparar',
    honestidad: 'Honestidad',
    opiniones: 'Opiniones',
    precios: 'Precios',
    preguntas: 'Preguntas',
    abrir: 'Abrir el menú',
  },

  cta: {
    prueba: `Prueba ${DIAS_PRUEBA} días gratis`,
    planes: 'Ver planes',
    herramientas: 'Ver las herramientas',
  },

  captura: {
    pie: (app: string) => `Captura real de ${app} · datos de mercado del ${FECHA_CAPTURAS} · usuario de ejemplo`,
  },

  portada: {
    eyebrow: 'Nestor Forex Swing · Nestor Forex Intradía',
    titular: 'Tu análisis de forex de cada día, ordenado en una sola pantalla.',
    subtitulo:
      'Qué divisas mandan hoy, qué noticias vienen, cuánto te cuesta abrir y mantener la operación, cuánto lote usar y cuándo parar. Dos apps de información y formación que te ahorran más de una hora de gráficos al día y te dicen la verdad sobre sus propios números.',
    nota: 'Se abre en el navegador del celular o del computador, y la puedes instalar como app. No hay que descargar nada de una tienda.',
    datos: [
      ['2', 'apps: Swing e Intradía'],
      ['25+', 'herramientas en una pantalla'],
      [String(LECCIONES_CURSO), 'lecciones con video y voz'],
      ['13', 'idiomas'],
    ] as [string, string][],
    altSwing: 'Captura de Nestor Forex Swing: el tablero del día con la fuerza relativa de las 8 divisas',
    altIntra: 'Captura de Nestor Forex Intradía: el Analizador con Stop-loss, Take-profit, R/B y lote calculados',
  },

  ahorro: {
    titulo: 'Más de una hora de revisión, en una sola pantalla',
    intro: 'Esta es la lista de un operador cuidadoso antes de abrir una operación. Sin la app, cada línea es otra página, otra pestaña u otra cuenta, y hacerla a mano para 14 pares (18 en Intradía) se lleva fácilmente más de una hora cada día.',
    estimacion: 'La hora es una estimación nuestra, no una medición: haz tu rutina a mano un día y cuéntala tú.',
    columnas: ['Lo que hay que revisar', 'Sin Nestor Forex', 'Con Nestor Forex'],
    filas: [
      ['¿Qué divisa está fuerte y cuál débil?', 'Abrir 8 gráficos y compararlos a ojo', 'Un ranking de las 8, cada una contra las otras 7, ya calculado'],
      ['¿Hay noticias que puedan sacudir el precio?', 'Un calendario aparte, en inglés y en otra hora', 'Las de las próximas 48 h, en tu hora, con «¿Qué significa?»'],
      ['¿Cuánto me cuesta entrar?', 'Mirar el spread en la plataforma del bróker', 'El spread de una cuenta real, al segundo cuando su puente está encendido'],
      ['¿Cuánto me cuesta mantenerla de noche?', 'Buscar las tasas de 8 bancos centrales', 'La diferencia de tasas y de qué lado suele jugar el swap'],
      ['¿Qué lote uso para arriesgar lo que decidí?', 'Hacer la cuenta a mano (y equivocarse)', 'Calculado con tu capital, tu % y tu Stop‑loss, en USD o EUR'],
      ['¿Ya tengo una apuesta igual abierta?', 'Acordarse', 'Te avisa de las operaciones que comparten divisa o se mueven juntas'],
      ['¿Ya perdí lo que me permito perder hoy?', 'Llevar la cuenta en la cabeza', '«Tu freno de hoy» lleva la cuenta y te avisa'],
    ] as [string, string, string][],
    cierre: 'La decisión sigue siendo tuya. Lo que cambia es que la tomas con todo delante, en el mismo sitio y en orden.',
  },

  puente: {
    titulo: 'El precio al segundo, y cuándo lo tienes',
    intro: 'Hay dos fuentes de datos en las apps. Saber cuál estás viendo te dice qué tan fresco es el número.',
    queEs: {
      titulo: 'Qué es «el puente»',
      texto:
        'Un pequeño programa que corre en el computador del desarrollador, junto a MetaTrader 5 con una cuenta real. Cada segundo lee el precio de compra (BID), el de venta (ASK) y el spread de los pares de las apps y los manda a la app. Solo lee: no abre, no cierra ni toca ninguna operación.',
      sirve: 'Para ti significa ver el precio y lo que cuesta entrar (el spread) casi en vivo, y que el Analizador calcule tu entrada con el precio de compra o de venta real en vez de con el cierre de una vela.',
    },
    horario: {
      titulo: 'Cuándo está encendido',
      filas: [
        ['Lunes a jueves', '5:00 a. m. a 7:00 p. m.'],
        ['Viernes', '5:00 a. m. a 4:00 p. m.'],
        ['Sábado y domingo', 'Apagado'],
      ] as [string, string][],
      zona: 'Hora de Colombia. Depende de que el computador del desarrollador esté encendido: si un día no lo está, la app lo dice.',
      mercado:
        'El mercado de forex abre el domingo por la tarde y cierra el viernes por la tarde (hora de Colombia). Los sábados no se opera, y el viernes el puente se apaga a las 4:00 p. m. por el cierre del mercado.',
    },
    alSegundo: 'Al segundo es el PRECIO y el SPREAD. El resto del análisis (la fuerza de las divisas, el RSI, el ATR, las medias, los soportes) sale siempre de las velas, haya puente o no.',
    comparar: {
      titulo: 'Precio al segundo contra Twelve Data',
      columnas: ['', 'Precio al segundo (puente)', 'Twelve Data'],
      filas: [
        ['De dónde sale', 'Una cuenta real del desarrollador en MetaTrader 5', 'Twelve Data, el proveedor de velas de las apps'],
        ['Cada cuánto se actualiza', 'Cada segundo', 'Swing: dos veces al día. Intradía: cada hora'],
        ['Qué trae', 'Precio de compra, de venta y spread', 'El cierre de la última vela, sin spread'],
        ['Cuándo lo ves', 'Con el puente encendido', 'Siempre; es la base del análisis'],
      ] as [string, string, string][],
    },
    operar: {
      titulo: '¿Se puede operar con los datos de Twelve Data?',
      texto:
        'Sí, para el análisis: todo el análisis de las apps sale de esas velas, con puente o sin él. Lo que cambia es el precio de entrada: el cierre de una vela puede tener minutos u horas, así que antes de abrir mira el precio en tu plataforma. La app siempre te dice qué fuente ves y de qué hora es el dato.',
      tuBroker: 'Y en los dos casos, el precio que manda es el de tu bróker en el momento de entrar: el del puente es de una cuenta real, pero no es la tuya.',
    },
  },

  dudas: {
    titulo: '¿No entiendes algo? Pregúntale al Asistente Nestor.',
    texto:
      'Si algo de esta página o de las apps te confunde, no te quedes con la duda: el Asistente Nestor está dentro de las apps para eso. Le escribes tu pregunta como se la harías a una persona y te contesta en palabras sencillas.',
    donde: [
      ['En el Analizador', '«Pregúntale al Asistente»: cualquier duda sobre la app, una herramienta o algo que leíste aquí.'],
      ['En cada noticia, tasa y dato del COT', '«¿Qué significa?» te lo explica gratis, y «Explícamelo» lo amplía con el Asistente.'],
      ['Si es un problema de la app', 'La pestaña Soporte te lleva directo al desarrollador.'],
    ] as [string, string][],
    prueba: `En la prueba gratis tienes ${PREGUNTAS.prueba} preguntas al día al Asistente. Úsalas para lo que no entiendas.`,
    noHace: 'El Asistente explica; no te dice qué comprar ni qué vender, y puede equivocarse: es una IA.',
  },

  voz: {
    titulo: 'Las apps también son tuyas: pide, sugiere y califica',
    intro:
      'Puedes dejar peticiones, sugerencias, opiniones y calificaciones desde la pestaña Comunidad de cada app o desde esta página, entrando con Google. El desarrollador las lee todas.',
    reglas: [
      ['Tu precio no sube sin tu permiso', 'Ninguna mejora te sube la mensualidad si no la pides. Nadie tiene que irse por no estar de acuerdo con una mejora.'],
      ['Si no cuesta dinero', 'Toda mejora o actualización que no genere gastos llega a todos los suscriptores, sin pagar nada más.'],
      ['Si cuesta y se puede dar a cada uno', 'Es un complemento opcional: lo tiene y lo paga solo quien lo pide. Se hace solo si lo piden suficientes personas para cubrir su costo; si no se llega, no se hace y nadie paga nada.'],
      ['Si cuesta y cambia lo que ven todos', 'Nunca le sube la mensualidad a quien ya está suscrito. O la paga el desarrollador, o solo la pagan quienes entren después (los de hoy conservan su precio), o se espera a tener suficientes suscriptores para pagarla sin subirle el precio a nadie.'],
      ['Si eres fundador', 'Recibes todas las mejoras y actualizaciones. Si una cuesta dinero, el aumento es mínimo y solo se te cobra si lo aceptas.'],
      ['Si estás en la prueba gratis', 'Deja tu opinión con una calificación y recibes 2 días más de prueba gratis, una sola vez. Cuenta igual si la opinión es buena o mala.'],
    ] as [string, string][],
    votar: {
      titulo: 'Cómo se vota',
      pasos: [
        'Cuando una mejora cuesta dinero, a todos los suscriptores les llega un aviso al celular.',
        'En la pestaña Comunidad de la app ves qué hace la mejora, qué NO hace y quién la paga.',
        'Si es un complemento, tocar «La quiero» es apuntarte. Si es una mejora para todos, tu voto decide qué se hace primero, no quién paga.',
        'Puedes cambiar tu voto mientras esté abierta, y todos ven cuántos votaron cada cosa, nunca quién.',
      ],
      nota: 'Votan los suscriptores con un plan de pago, fundadores incluidos. Al explicar una mejora se dice qué hace y qué no; nunca se promete que haga ganar más.',
    },
    publicacion:
      'Las opiniones cuyos autores lo autorizan aparecen en esta página después de que el desarrollador las revisa, con la firma que cada uno eligió y nunca su correo.',
  },

  opiniones: {
    titulo: 'Lo que dicen quienes las usan',
    aviso: 'Algunas son de personas en la prueba gratis, que recibieron 2 días más por opinar, fuera buena o mala la opinión.',
    promedio: (media: string, n: number) => `${media} de 5 · ${n} ${n === 1 ? 'calificación' : 'calificaciones'}`,
    promedioNota: 'El promedio sale de TODAS las calificaciones que han dejado, no solo de las que se publican aquí.',
    vacio: 'Todavía no hay opiniones publicadas.',
    tipos: { sugerencia: 'Sugerencia', recomendacion: 'Recomendación', felicitacion: 'Felicitación', resena: 'Reseña' } as Record<string, string>,
    apps: { swing: 'Swing', intradia: 'Intradía' } as Record<string, string>,
    estrellas: (n: number) => `${n} de 5 estrellas`,
  },

  opinar: {
    titulo: 'Deja tu opinión',
    explica: 'Entra con la misma cuenta de Google con la que usas las apps. Solo pueden opinar quienes usan las apps (en prueba o suscritos).',
    entrar: 'Entrar con Google',
    salir: 'Salir',
    app: '¿De qué app?',
    tipo: 'Tipo',
    estrellas: 'Calificación (de 1 a 5)',
    sinEstrellas: 'Sin calificación',
    firma: 'Tu firma (nombre o seudónimo)',
    texto: 'Tu opinión, sugerencia o petición',
    correo: 'Tu correo (opcional, solo lo ve el desarrollador)',
    autoriza: 'Autorizo que se publique en esta página con mi firma',
    enviar: 'Enviar',
    enviando: 'Enviando…',
    ok: 'Gracias. El desarrollador la lee y, si la autorizaste, la revisa para publicarla aquí.',
    errores: {
      permiso: 'No pudimos guardarla: solo pueden opinar quienes usan las apps con esa cuenta de Google, y la cuenta tiene que estar aprobada.',
      revisar: 'Revisa los campos: falta la firma, el texto o algo no cuadra.',
      google: 'No se pudo entrar con Google. Inténtalo otra vez.',
      otro: 'No se pudo enviar. Inténtalo otra vez en un momento.',
    },
  },

  honestidad: {
    titulo: 'Honestidad que puedes comprobar',
    intro: 'Esto es lo que nos distingue de casi todo el mercado, y lo ves dentro de la app, no en una promesa.',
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
    capturaAlt: 'Captura de la pantalla Experimentos: una regla en prueba con su margen de error y su resultado negativo, a la vista',
    capturaPie: `Así se ve: una regla en prueba con su margen de error al lado y su resultado por unidad arriesgada, aunque sea negativo. Le faltan operaciones para llegar a ${OPS_PARA_CREER}, y la app lo dice.`,
  },

  dia: {
    titulo: 'Un día con Nestor Forex, paso a paso',
    intro: 'Si empiezas, no tienes que adivinar por dónde. «Paso a paso» te lleva por las herramientas en el orden en que se usan. El par y la dirección los eliges tú.',
    pasos: [
      ['¿Puedo operar hoy?', 'Antes de nada, tu freno del día: si ya perdiste lo que te permites, hoy no se opera.'],
      ['¿Qué divisas mandan?', 'La fuerza de las 8, cada una contra las otras siete.'],
      ['¿Con cuál la combino?', 'Una fuerte con una débil. La app te enseña los pares posibles; tú eliges.'],
      ['¿Viene alguna noticia?', 'Las de esas dos divisas en las próximas 48 horas.'],
      ['¿Cuánto cuesta?', 'El spread para entrar y el lado del swap para mantenerla.'],
      ['¿Qué dice el gráfico?', 'Tendencia, RSI, ATR, soportes y resistencias del par elegido.'],
      ['¿Ya tengo una apuesta igual?', 'Tus operaciones abiertas que comparten divisa.'],
      ['Armar la operación', 'Eliges compra o venta; la app calcula Stop‑loss, Take-profit y lote.'],
      ['Decidir', 'Practicar sin dinero, anotarla en tu diario… o «Hoy no opero», que es tan válido como lo demás.'],
    ] as [string, string][],
    alt: 'Captura del modo Paso a paso: el aviso de que la app no elige por ti y la fuerza de las 8 divisas',
  },

  herramientas: {
    titulo: 'Las herramientas, una por una',
    intro: 'Cada una con lo que hace y, al lado, lo que NO te dice. Esa segunda línea es la que casi nadie escribe.',
    noDice: 'Lo que no te dice',
    items: [
      {
        id: 'tablero', img: 's-tablero', app: 'Swing',
        titulo: 'Barrido y tablero del día',
        texto: 'Al abrir, la fuerza de las 8 divisas ordenada de 0 a 10, cada una contra las otras siete, y debajo los 14 pares de Swing (18 en Intradía) con su tendencia, su RSI y su ATR. Arriba dice siempre de cuándo son los datos y hace cuánto se calcularon.',
        no: 'El 10 y el 0 salen todos los días: la escala es un orden, no una medida de cuánta diferencia hay. Por eso la app enseña aparte la diferencia real y el umbral que pide.',
      },
      {
        id: 'analizador', img: 's-analizador', app: 'Swing',
        titulo: 'El Analizador: tu operación, con todo delante',
        texto: 'Eliges par y dirección y en una sola tarjeta tienes entrada, Stop‑loss, Take-profit, R/B, lote y riesgo en dinero con tu perfil, más las herramientas que quieras encender: soportes y resistencias, pivote, medias móviles, RSI, ATR, Bollinger, Fibonacci, huecos de precio, correlación, COT, estacionalidad, spread y tu propio diario. Guardas tus combinaciones favoritas como plantillas.',
        no: 'No elige la dirección. Sin que tú pongas compra o venta, no hay niveles ni lote.',
      },
      {
        id: 'freno', img: 's-freno', app: 'Swing',
        titulo: 'Tu freno de hoy',
        texto: 'Pones una vez tu capital, tu % por operación, tu pérdida máxima del día y cuántas pérdidas seguidas aguantas. La app lleva la cuenta: «$20 de $30», «2 de 3». Ámbar cuando queda poco, rojo cuando lo tocaste.',
        no: 'No bloquea nada: la app no está conectada a tu bróker, y fingir que te protege sería peor. Te recuerda tu propia regla en el momento en que más cuesta cumplirla.',
      },
      {
        id: 'calendario', img: 's-calendario', app: 'Swing',
        titulo: 'Calendario económico y «¿Qué significa?»',
        texto: 'Las noticias de las próximas 48 horas que pueden mover el precio, en la hora de tu teléfono, con lo previsto y lo anterior. Si no entiendes una, «¿Qué significa?» te la explica en palabras sencillas: qué mide, por qué la mira el banco central y que lo que mueve el precio es la sorpresa. Debajo, las notas de prensa de los bancos centrales, tal cual.',
        no: 'Si un dato sale alto, la app dice que sale alto, nunca si eso es para comprar o vender. El calendario dice CUÁNDO puede haber sacudida, no hacia dónde.',
      },
      {
        id: 'spread', img: 's-spread', app: 'Swing',
        titulo: 'Lo que cuesta abrir la operación: el spread real',
        texto: 'Precio de compra, de venta y spread de una cuenta real del desarrollador, por par, al segundo mientras su puente con MetaTrader 5 está encendido. Cuando no lo está, la app lo dice y usa el precio de su proveedor de datos, con la hora. Al lado, la actividad de cada par: dónde hay gente ahora mismo.',
        no: 'No es tu spread si tu bróker es otro: es una referencia real, rotulada de quién es. Y la actividad no dice hacia dónde ni cuánto: cuenta veces.',
      },
      {
        id: 'tasas', img: 's-tasas', app: 'Swing',
        titulo: 'Tasas de interés y swap',
        texto: 'La tasa de los 8 bancos centrales (del Banco de Pagos Internacionales), la diferencia en cada par y de qué lado suele jugar el swap si dejas la operación abierta de noche. Con la fecha de cada dato y cómo cambió la última vez.',
        no: 'La diferencia de tasas no es el swap que te cobra tu bróker: él le suma un margen que no publica nadie. Te da el signo y el tamaño aproximado, no la cifra.',
      },
      {
        id: 'cot', img: 's-cot', app: 'Swing',
        titulo: 'Lo que tienen comprado los grandes (COT)',
        texto: 'El informe oficial de la CFTC sobre los fondos especulativos en futuros de divisas: cuánto están comprados o vendidos en cada divisa, cuánto cambió esta semana y cómo se compara con sus últimos tres años.',
        no: 'No dice qué par operar ni cuándo. Lo medimos como filtro sobre cinco años y no mejoró nada: por eso está como información, con su fecha y su retraso.',
      },
      {
        id: 'estacionalidad', img: 'i-estacionalidad', app: 'Intradía',
        titulo: 'Estacionalidad, con su margen al lado',
        texto: 'Cuánto suele moverse el par a cada hora (en Intradía), cada día de la semana y cada mes, sacado de miles de velas. Y la tabla de cuántos meses cerraron en verde, que es la que venden por ahí, con su ± pegado.',
        no: 'Mide CUÁNTO se mueve, no HACIA DÓNDE. Y con 14 años de datos, la tabla por mes lleva un margen de unos ±26 puntos: un 70 % y un 48 % son el mismo número.',
      },
      {
        id: 'practica', img: 's-practica', app: 'Swing',
        titulo: 'Modo práctica, con lo que cuesta de verdad',
        texto: 'Armas la operación en el Analizador y la app la sigue sola con precios reales hasta que toca el Stop‑loss o el Take-profit. El resultado va en R (cuántas veces lo arriesgado) y en dinero, descontando el spread y el swap de cada noche. Con su gráfica de velas reales y lo que tenías encendido.',
        no: 'Practicar no es operar con dinero: la cabeza no se comporta igual. Y con pocas operaciones, el ± te dice cuánto puede ser suerte.',
      },
      {
        id: 'curso', img: 's-curso', app: 'Swing',
        titulo: `Curso de ${MODULOS_CURSO} módulos dentro de la app`,
        texto: `${LECCIONES_CURSO} lecciones cortas con video y voz, cada una con lo que NO te dice, preguntas para comprobar que la entendiste y, en algunas, un ejercicio con los datos de hoy. Desde el lenguaje del forex hasta medir tus propios números.`,
        no: 'No te enseña «la estrategia que gana». Te enseña a usar las herramientas y a no engañarte con los números.',
      },
    ] as { id: string; img: string; app: string; titulo: string; texto: string; no: string }[],
    alt: (titulo: string, app: string) => `Captura de Nestor Forex ${app}: ${titulo}`,
  },

  ademas: {
    titulo: 'Y además',
    items: [
      ['Asistente Nestor', 'Una IA integrada que te explica cada herramienta y cada noticia, responde tus dudas y, si se lo pides, busca en internet y te dice de dónde lo sacó.'],
      ['Diario con tus números por grupos', 'Cruces contra pares con dólar, compras contra ventas, por par… cada porcentaje con su ±.'],
      ['Importar de MetaTrader 4 y 5', 'Subes el informe del bróker y entran tus operaciones con su resultado neto (spread, swap y comisión descontados). Sin conectar tu cuenta ni dar contraseñas.'],
      ['Mis avisos', 'Hasta 20 avisos al celular con tus niveles de precio, RSI o Bollinger. El nivel lo pones tú.'],
      ['Mis pares', 'Si operas tres pares, ves tres. Un toque y vuelves a ver todos.'],
      ['Correlación entre pares', 'Qué pares se mueven igual (o al revés), para no abrir la misma apuesta dos veces.'],
      ['El oro', 'Su precio y cuánto se ha movido con cada par en las últimas 60 sesiones.'],
      ['Laboratorio', 'Prueba tu propia regla sobre velas pasadas, con costes, y te avisa del riesgo de sobreajustar.'],
      ['Comunidad y soporte', 'Un muro revisado y un canal directo con el desarrollador, dentro de la app.'],
      ['Tu cuenta en USD o EUR', 'Lote, riesgo y frenos en la moneda de tu cuenta.'],
      ['Vertical u horizontal', 'Cómoda en el celular y en el computador.'],
      ['13 idiomas', 'Español, inglés, portugués, francés, alemán, italiano, árabe, chino, japonés, coreano, ruso, turco e hindi.'],
    ] as [string, string][],
  },

  comparar: {
    titulo: 'Compáranos. Y compruébalo tú.',
    intro: 'No hay que creernos: cada fila se puede comprobar abriendo la otra opción. Y donde la otra opción es mejor, lo decimos.',
    columnas: ['', 'Nestor Forex', 'Plataforma de gráficos, plan gratuito*', 'Canal típico de operaciones para copiar', 'Academia «gratis» a través de un bróker'],
    filas: [
      ['Te dice qué mirar y en qué orden', 'Sí, «Paso a paso»', 'No: todas las herramientas, ninguna guía', 'No: te da la operación hecha', 'Depende del curso'],
      ['Calcula tu lote con tu capital y tu % de riesgo', 'Sí, en cada análisis', 'Sí, con su herramienta de posición', 'No', 'A veces'],
      ['Freno de pérdida diaria con tus números', 'Sí', 'No', 'No', 'No'],
      ['Enseña sus propios resultados, también los malos, con su margen de error', 'Sí, en pantalla', 'No aplica: es una herramienta', 'Suele enseñar los buenos, sin margen', 'Rara vez'],
      ['Te dice qué comprar o vender', 'No, a propósito', 'No', 'Sí', 'A menudo'],
      ['Gana más si operas más', 'No: ningún bróker nos paga', 'No', 'A veces, con enlaces de bróker', 'Sí: suele cobrar comisión del bróker por cada operación'],
      ['Indicadores por gráfico en el plan gratuito', 'Todos los de la app', String(TRADINGVIEW.indicadoresBasic), '—', '—'],
      ['Gráficos y pruebas históricas avanzadas', 'Básicos (laboratorio)', 'Sí, mejores que los nuestros', '—', '—'],
    ] as string[][],
    nota: `*Comparación con el plan gratuito de TradingView según su página de precios, consultada el ${TRADINGVIEW.consultado}. Puede cambiar: compruébalo en su página. Las otras dos columnas describen modelos de negocio comunes en el sector, no una empresa en concreto.`,
    enlace: 'Página de precios de TradingView',
    cierre: 'Si ya dominas una plataforma de gráficos y tienes una hora al día, quizá no nos necesites. Si no tienes la hora, o no sabes qué mirar primero, esto es para ti.',
  },

  compruebalo: {
    titulo: 'Cuatro cosas que puedes comprobar tú en un minuto',
    intro: 'Son las que más dinero cuestan cuando se ignoran, y la app está construida alrededor de ellas.',
    pruebaTitulo: 'Cómo comprobarlo',
    items: [
      {
        titulo: 'El azar también «encuentra» patrones',
        texto: 'Inventamos un mercado al azar, sin ninguna estacionalidad dentro por construcción, y le sacamos la tabla de meses en verde: «febrero sube el 71 %, julio el 29 %». 42 puntos de diferencia en datos donde no hay nada. Eso le pasa a cualquier tabla con pocas observaciones; la nuestra lleva el margen al lado.',
        prueba: 'Repítelo con una hoja de cálculo y una moneda al aire.',
      },
      {
        titulo: '7 de 10 no es lo mismo que 280 de 400',
        texto: 'Es el mismo 70 %. Con 10 operaciones el margen es de unos ±31 puntos: un 40 % y un 70 % son el mismo número. Con 400, de ±5. Por eso cada porcentaje de la app lleva su ±, y por eso un experimento necesita 150 operaciones antes de que su número signifique algo.',
        prueba: 'Tira una moneda 10 veces, varias veces. Verás más «7 caras» de las que esperas.',
      },
      {
        titulo: 'En forex no existe un volumen real',
        texto: 'No hay una bolsa central que apunte cada operación: es una red de bancos. Lo que otras plataformas llaman «volumen» es cuántas veces cambió el precio en un solo bróker. La app lo llama actividad, y te dice para qué sirve y para qué no.',
        prueba: 'Abre dos plataformas a la misma hora: te darán «volúmenes» distintos.',
      },
      {
        titulo: 'La diferencia de tasas no es tu swap',
        texto: 'El banco central pone la referencia; tu bróker le suma un margen que no publica nadie y que es desigual: en una dirección pagas, en la otra a veces cobras, pero casi nunca lo mismo. La app te da el signo y el tamaño, y te avisa de que la cifra la pone tu bróker.',
        prueba: 'Compara la diferencia de tasas de un par con el swap que te muestra tu plataforma.',
      },
    ],
  },

  historias: {
    titulo: 'Cuando nos equivocamos, lo contamos',
    intro: 'Dos casos con fecha. Son la mejor razón para creernos cuando decimos que algo funciona, o que no.',
    items: [
      {
        fecha: 'Agosto de 2026',
        titulo: 'Stop‑loss de 12 pips en un par que se mueve 40',
        texto: 'La fuente de datos de entonces daba un solo precio por día, y el Stop‑loss salía demasiado cerca: 12 pips en USD/CAD. Lo medimos, cambiamos a velas diarias completas y los Stop‑loss pasaron a ser casi el doble. Consecuencia visible para quien usa la app: con el Stop‑loss más lejos, el lote baja para arriesgar lo mismo.',
      },
      {
        fecha: 'Octubre de 2026',
        titulo: 'Lo arreglamos aunque midió peor',
        texto: 'El proveedor de precios contaba sábados y domingos como días de mercado, y la medida del movimiento salía un 18,5 % corta. Prometimos medirlo y contar el resultado fuera cual fuera. La versión corregida midió un poco peor en cinco años de datos. La cambiamos igual: un sistema que solo «funciona» con un número mal calculado no funciona; funciona el error.',
      },
    ],
  },

  apps: {
    titulo: 'Swing o Intradía',
    pregunta: '¿Puedes mirar el mercado durante el día?',
    texto:
      'Si no, empieza con Swing: velas diarias, operaciones de horas a días. Si sí, Intradía: velas de una hora, operaciones que se cierran el mismo día. ¿Quieres comparar? La plataforma completa trae las dos.',
    filas: {
      quien: 'Para quién',
      duracion: 'Duración de las operaciones',
      velas: 'Velas',
      fuerza: 'La fuerza de las divisas, medida en',
      medias: 'Medias de tendencia',
      solo: 'Solo en esta app',
    },
    swing: {
      nombre: 'Nestor Forex Swing',
      etiqueta: 'Swing',
      quien: 'Quien revisa el mercado una vez al día',
      duracion: 'De horas a días',
      velas: 'Diarias',
      fuerza: `${lista(PARAMETROS.swing.fuerza)} ${PARAMETROS.swing.unidad}`,
      medias: `EMA ${PARAMETROS.swing.ema.join(' y ')}`,
      solo: 'COT de los grandes fondos, el oro y la correlación entre pares',
      abrir: 'Abrir Swing',
      alt: 'Captura de Nestor Forex Swing: el tablero del día',
    },
    intradia: {
      nombre: 'Nestor Forex Intradía',
      etiqueta: 'Intradía',
      quien: 'Quien puede seguir la sesión',
      duracion: 'Abren y cierran el mismo día',
      velas: 'De una hora',
      fuerza: `${lista(PARAMETROS.intradia.fuerza)} ${PARAMETROS.intradia.unidad}`,
      medias: `EMA ${PARAMETROS.intradia.ema.join(' y ')}`,
      solo: 'Estacionalidad por hora y pivotes de sesión',
      abrir: 'Abrir Intradía',
      alt: 'Captura de Nestor Forex Intradía: el tablero de la hora',
    },
    nota: 'Lo que se mide en una app no vale para la otra: cada una está medida por separado, con sus velas, sus pares y sus costes.',
  },

  curso: {
    titulo: 'El curso que viene dentro',
    intro: `${MODULOS_CURSO} módulos y ${LECCIONES_CURSO} lecciones con video y voz, pensados para quien empieza y útiles para quien ya opera. ${LECCIONES_GRATIS} lecciones se pueden ver gratis.`,
    lecciones: (n: number) => `${n} ${n === 1 ? 'lección' : 'lecciones'}`,
    gratis: (n: number, total: number) => (n === total ? 'gratis' : `${n} gratis`),
  },

  asistente: {
    titulo: 'Asistente Nestor',
    texto:
      'Una IA integrada en las apps que te explica cada herramienta, responde tus dudas y puede buscar en internet. No te dice qué comprar ni qué vender.',
    hace: ['Te explica cada herramienta y cada noticia en palabras sencillas', 'Responde tus dudas sobre lo que ves en la app', 'Puede buscar también en internet y te dice de dónde lo sacó', 'Arma dos escenarios opuestos con los niveles de la app, para que veas los dos lados'],
    noHace: ['No te dice qué comprar ni qué vender', 'No cambia los números de la app', 'Puede equivocarse: es una IA'],
    haceTitulo: 'Lo que hace',
    noHaceTitulo: 'Lo que no hace',
  },

  precios: {
    titulo: 'Precios',
    intro: `Para los primeros ${FUNDADORES_MAX} suscriptores, precio de fundador.`,
    introLleno: `Las ${FUNDADORES_MAX} plazas de fundador ya se tomaron: estos son los precios normales.`,
    plazas: {
      van: (tomadas: number, max: number, quedan: number) => `Van ${tomadas} de ${max} fundadores · quedan ${quedan} ${quedan === 1 ? 'plaza' : 'plazas'}`,
      lleno: (max: number) => `${max} de ${max} fundadores`,
      llenoTexto: 'Se alcanzó el número promocional de fundadores. Desde ahora rigen los precios normales.',
      nota: 'Número real, contado por el sistema cada 15 minutos.',
    },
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
        extra: `${DIAS_PRUEBA} días gratis con todas las herramientas diarias, ${LECCIONES_PRUEBA} de las ${LECCIONES_CURSO} lecciones del curso y todos los videos de las herramientas.`,
      },
    },
    garantiaFundador: `Precio de fundador garantizado ${ANOS_FUNDADOR} años. Después, siempre por debajo del precio normal.`,
    garantiaFundadorLleno: `Quienes ya son fundadores conservan su precio ${ANOS_FUNDADOR} años, y después siempre por debajo del precio normal.`,
    permanencia: 'Sin permanencia: si no renuevas, el servicio se suspende al día siguiente del vencimiento.',
    reembolso:
      'Puedes pedir el reembolso completo durante las primeras 48 horas después de tu primer pago, una sola vez. Pasado ese plazo, se considera tiempo de uso y no se reembolsa.',
  },

  faq: {
    titulo: 'Preguntas frecuentes',
    items: [
      { p: '¿La app me dice cuándo entrar?', r: 'No. Te da información y calcula el riesgo de la operación que tú eliges.' },
      { p: '¿Qué son los Experimentos a la vista?', r: `Reglas en prueba publicadas con todos sus resultados, buenos y malos, hasta llegar a ${OPS_PARA_CREER} operaciones reales. No son recomendaciones.` },
      { p: '¿Necesito experiencia?', r: 'No. «Paso a paso» y las lecciones gratis están pensadas para empezar.' },
      { p: '¿Y si no entiendo algo?', r: 'Pregúntale al Asistente Nestor, dentro de las apps: te lo explica en palabras sencillas, sea de la app o de esta página. En cada noticia, tasa y dato del COT tienes además «¿Qué significa?». Si es un problema de la app, escríbele al desarrollador desde Soporte.' },
      { p: '¿El precio es en tiempo real?', r: 'El precio y el spread llegan al segundo mientras el puente del desarrollador está encendido: lunes a jueves de 5:00 a. m. a 7:00 p. m. y viernes hasta las 4:00 p. m. (hora de Colombia). Fuera de ese horario ves el precio de Twelve Data, con la hora de cada dato. El análisis sale siempre de las velas.' },
      { p: '¿Puedo pedir mejoras?', r: 'Sí, desde la pestaña Comunidad o desde esta página. Lo que no cuesta dinero llega a todos sin pagar más. Ninguna mejora te sube la mensualidad si no la pides: un complemento lo tiene y lo paga solo quien lo pide, y una mejora para todos nunca le sube el precio a quien ya está suscrito. En la app se vota qué se hace primero. Los fundadores reciben todo, y el aumento mínimo solo se les cobra si lo aceptan.' },
      { p: '¿En qué se diferencia de una plataforma de gráficos gratuita?', r: 'Ésas tienen todas las herramientas y ninguna guía; aquí está todo calculado, en orden y con tu riesgo. Si ya dominas una y tienes tiempo, quizá no nos necesites. Para gráficos y pruebas históricas avanzadas, ellas son mejores.' },
      { p: '¿Funciona con mi bróker?', r: 'La información no depende del bróker. El diario importa informes de MetaTrader 4 y 5. El spread que ves es de una cuenta real del desarrollador: si tu bróker es otro, el tuyo será distinto, y la app lo dice.' },
      {
        p: '¿Qué incluye la prueba gratis?',
        r: `${DIAS_PRUEBA} días con todas las herramientas diarias, ${LECCIONES_PRUEBA} de las ${LECCIONES_CURSO} lecciones del curso (las demás se abren al suscribirte), todos los videos de las herramientas y ${PREGUNTAS.prueba} preguntas al día al Asistente, sin búsqueda en internet.`,
      },
      { p: '¿Hay que instalar algo?', r: 'No. Se abre en el navegador del celular o del computador y, si quieres, la instalas como app.' },
      { p: '¿En qué idiomas está?', r: 'En 13: español, inglés, portugués, francés, alemán, italiano, árabe, chino, japonés, coreano, ruso, turco e hindi.' },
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
        r: 'Sí, si lo pides durante las primeras 48 horas después de tu primer pago, una sola vez. Pasado ese plazo, se considera tiempo de uso. Antes de pagar ya habrás tenido los días de prueba gratis.',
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
    // Artículo 50 de la Ley 1480 (parágrafo): un enlace visible a la autoridad
    // de protección al consumidor de Colombia, en toda la página.
    consumidor: 'Protección al consumidor',
    sic: 'Superintendencia de Industria y Comercio (SIC)',
    sicNota: 'Si tienes una queja que no resolvimos, puedes acudir a la autoridad de protección al consumidor de Colombia.',
  },

  legal: {
    provisional: 'Texto provisional, pendiente de revisión legal antes de publicar.',
    volver: 'Volver al inicio',
  },
}

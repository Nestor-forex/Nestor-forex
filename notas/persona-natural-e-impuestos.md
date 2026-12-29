# Vender las apps como persona natural: qué hay que registrar y qué impuestos hay (2026-12-29)

Néstor: «yo ya tengo el RUT de la DIAN. No creo que tenga que registrarme como
empresa. Averigua de qué manera puedo registrar mis apps como desarrollador
independiente y cuáles serían mis ventajas. Creo que estaría exento de
impuestos, sobre todo porque no sabemos si mis apps me generen ganancias
reales». Pidió investigarlo a fondo.

⚠️ **No es asesoría tributaria.** Sale de las normas y de fuentes leídas el
2026-12-29. Lo que va marcado «confirmar» se le pregunta al contador (están en
`notas/abogado/preguntas-para-el-contador.md`).

## Lo corto

1. **No existe una figura legal de «desarrollador independiente».** En
   Colombia se vende como **persona natural con RUT**, y eso ya lo tiene. No
   hace falta crear una empresa (S.A.S.).
2. **No está «exento»**, pero su intuición tiene una parte cierta y grande:
   **como persona natural se paga impuesto sobre la GANANCIA, no sobre lo que
   entra, y los primeros pesos de ganancia del año pagan 0 %**. Si las apps
   no dejan ganancia, no hay impuesto. Una S.A.S., en cambio, paga el 35 %
   desde el primer peso de ganancia.
3. **Lo que sí puede tocarle aunque no pague nada:** declarar renta si pasa
   ciertos topes, quizá inscribirse en la Cámara de Comercio y en el impuesto
   municipal (ICA), y tener el RUT bien puesto.

## 1. El impuesto de renta de una persona natural

Se paga sobre la **renta líquida gravable**: lo que entró, **menos los costos
y gastos del negocio** (la comisión de la plataforma, Twelve Data, la IA, el
dominio, la voz de los videos…) y menos lo exento. Con eso se aplica una tabla
por tramos, y **el primer tramo paga 0 %**.

UVT de 2026: **52.374 pesos** (Resolución DIAN 000238 de 2025).

| | hoy (año 2026) | con la reforma (si se sanciona; desde 2027) |
|---|---|---|
| tramo al 0 % | hasta **1.090 UVT ≈ 57,1 millones al año** (≈ 4,76 millones al mes) de ganancia | hasta **720 UVT ≈ 37,7 millones al año** (≈ 3,14 millones al mes) |
| siguiente tramo | 19 % sobre lo que pase de 1.090 UVT | **9 %** entre 720 y 1.090 UVT; 19 % desde 1.090 |

⚠️ **La reforma («Ley de Rescate Económico») la concilió el Congreso el
2026-12-21 y pasó a sanción presidencial.** El 2026-12-29 no estaba confirmado
que estuviera sancionada ni desde qué año rige cada artículo. Confirmar con el
contador.

**Comparación con una S.A.S.:** paga el **35 %** de la ganancia desde el primer
peso (más una sobretasa para empresas muy grandes), y además lo que se reparta
como dividendo vuelve a pagar impuesto. Por eso, **mientras la ganancia sea
pequeña o incierta, la persona natural sale mucho mejor.**

### ⚠️ Lo que NO es cierto

- **No hay ninguna exención especial para el software.** La de «economía
  naranja» (art. 235-2 num. 1 del Estatuto) era para sociedades y la derogó la
  Ley 2277 de 2022.
- **El 25 % exento de los trabajadores** se aplica a las rentas de trabajo
  (salarios, honorarios, servicios personales). Lo que pague una plataforma por
  vender las apps **puede no ser renta de trabajo**: podría ser renta de
  capital (las licencias de software la DIAN las trata como regalías, art. 338)
  o renta no laboral. **Confirmar con el contador**, porque cambia qué se puede
  restar. Las tres van a la misma cédula general, así que el tramo al 0 % vale
  igual.

## 2. Declarar no es pagar

Hay que **presentar la declaración de renta** si en el año se pasa **uno solo**
de estos topes (año 2026, con la UVT de 2026; se declara en 2027):

| tope | UVT | pesos (aprox.) |
|---|---:|---:|
| ingresos brutos del año (lo que entra, sin restar gastos) | 1.400 | 73,3 millones |
| patrimonio bruto al 31 de diciembre | 4.500 | 235,7 millones |
| consignaciones o depósitos en el año | 1.400 | 73,3 millones |
| compras y consumos, o con tarjeta de crédito | 1.400 | 73,3 millones |
| ser responsable de IVA | — | siempre |

**Se puede estar obligado a declarar y pagar 0 pesos.** Declarar es contarle a
la DIAN lo que entró y lo que se gastó.

## 3. El IVA

- Una persona natural es **«no responsable de IVA»** (no cobra IVA, no lo
  declara) mientras cumpla todos los requisitos del art. 437, parágrafo 3. El
  principal: **ingresos brutos menores a 3.500 UVT** (≈ 183,3 millones en 2026)
  en el año anterior y en el actual.
- **Con una plataforma revendedora (Merchant of Record), el IVA de cada cliente
  lo cobra y lo paga la plataforma.** Néstor le vende a ella, que es una empresa
  del exterior. Eso puede ser **exportación de servicios** (art. 481, lit. c):
  exenta de IVA, pero pide inscribirse como exportador de servicios en el RUT
  (casilla 56, código 2) y guardar el contrato. **Confirmar con el contador**
  si a un no responsable de IVA le conviene o le hace falta.

## 4. Qué más puede tener que registrar

| | qué es | ¿le toca? |
|---|---|---|
| **RUT** | ✅ ya lo tiene | revisar con el contador que la **actividad (código CIIU)** y las **responsabilidades** cuadren con vender suscripciones de software y formación |
| **Cámara de Comercio** (matrícula mercantil como persona natural) | no es crear una empresa: es inscribirse como comerciante, con su nombre | **depende**: las profesiones liberales no se matriculan (art. 23 del Código de Comercio), pero vender licencias o suscripciones de forma habitual se parece más a un comercio. **Confirmar** |
| **ICA** (impuesto municipal de industria y comercio) | lo cobra el municipio donde vive, sobre los ingresos | toda persona que preste servicios o comercie en un municipio debe inscribirse (RIT). En Bogotá, Hacienda dice que la exportación de servicios **no** está exenta. **Confirmar** en su municipio |
| **Contabilidad** | libros del negocio | para impuestos, el no responsable de IVA en principio no está obligado; el Código de Comercio sí se la pide al comerciante. **Confirmar** |
| **Factura electrónica** | | el art. 616-2 libera a algunos no responsables de IVA; hay fuentes que dicen otra cosa. **Confirmar** |

## 5. El régimen simple (RST), y por qué ahora no conviene

Es otra forma de pagar: un **porcentaje sobre lo que entra** (no sobre la
ganancia), del 1,2 % al 14,5 % según la actividad y los ingresos, y obliga a
facturar electrónicamente. Para un negocio que **todavía no sabe si deja
ganancia, es peor**: pagaría aunque perdiera dinero. En el régimen ordinario,
con ganancia baja, paga 0 %.

## 6. Las ventajas de seguir como persona natural

- **0 % sobre la ganancia hasta el tope** (hoy 57,1 millones al año); una
  S.A.S. paga 35 % desde el primer peso.
- **Se restan los gastos del negocio**: si no hay ganancia, no hay impuesto.
- **Nada que constituir**: ya tiene el RUT. Una S.A.S. pide escritura en la
  Cámara de Comercio, renovación anual, contabilidad y contador obligatorios.
- **Menos papeleo** mientras sea no responsable de IVA.
- Se puede **pasar a una S.A.S. después**, si crece, sin cambiar de plataforma
  de cobro (solo los datos de la cuenta).

**Las desventajas:** responde con sus bienes personales (la S.A.S. limita la
responsabilidad); si gana mucho, la tabla llega al 39 %; y algunas
plataformas de cobro prefieren empresas.

## 7. Su residencia fiscal

Quien pasa **más de 183 días** en Colombia en un año es residente fiscal y
declara aquí **todo** lo que gana en el mundo. Con el PPT y viviendo aquí, lo
es.

## Fuentes (2026-12-29)

- UVT 2026: normograma.dian.gov.co/DIAN/compilacion/docs/resolucion_dian_0238_2025.htm
- Reforma («Ley de Rescate Económico», texto conciliado el 2026-12-21): cambiocolombia.com/economia/articulo/2026/12/abc-reforma-tributaria-de-la-espriella-como-quedo-ley-rescate-economico · actualicese.com/tabla-renta-personas-naturales-ley-rescate-economico/
- No responsables de IVA 2026: actualicese.com/montos-para-ser-no-responsables-de-iva-en-2026/ · accounter.co (no responsables del IVA, año gravable 2026)
- Topes para declarar: gerencie.com/quienes-estan-obligados-a-declarar-renta.html · siigo.com/blog/obligaciones-fiscales/nuevos-topes-para-declarar-renta/
- Exportación de servicios: gerencie.com/exencion-del-iva-en-la-exportacion-de-servicios.html · DIAN, concepto 987 de 2024 y oficio 5846 de 2024
- Economía naranja derogada: normograma.dian.gov.co/dian/compilacion/docs/oficio_dian_1385_2023.htm
- Software como regalía: normograma.dian.gov.co/dian/compilacion/docs/oficio_dian_904834_2022.htm
- Cámara de Comercio y profesiones liberales: gerencie.com/los-proponentes-de-profesiones-liberales-no-estan-obligados-a-matricularse-en-las-camaras-de-comercio.html
- ICA: haciendabogota.gov.co/es/impuestos/impuesto-de-industria-y-comercio-ica · accounter.co (concepto 3911401 SHD de 2023)
- Régimen simple: rsm.global/colombia/es/insights/regimen-simple-de-tributacion-2026-llego-el-momento-de-revisar-tus-requisitos

# Plataformas para cobrar las suscripciones, sin la restricción de Paddle (2026-12-15)

Néstor: «busca e investiga plataformas como las de Paddle que nos permitan
ofrecer nuestras apps sin esas restricciones».

Paddle prohíbe «Investment or financial advice, including trading signals and
strategies». La pregunta para cada plataforma es la misma: **¿deja vender una
app de información y formación de Forex que enseña experimentos con
dirección, Stop-loss y Take-profit, a un vendedor persona natural en
Colombia?**

⚠️ Todo lo de abajo sale de las páginas de cada empresa leídas el
2026-12-15. **Ninguna aprobación está garantizada**: hay que preguntarles por
escrito antes de construir nada, como se hizo con Paddle.

## Las que sirven o pueden servir

| plataforma | ¿qué es? | ¿Colombia? | ¿trading? | comisión |
|---|---|---|---|---|
| **FastSpring** | Merchant of Record completo (cobra, factura y paga los impuestos) | ✅ acepta vendedores de Colombia | **no lo nombra**. Prohíbe los instrumentos (CFD, opciones de forex, criptomonedas) y «hazte rico rápido», no la educación ni las señales | se negocia con ventas |
| **Creem** | Merchant of Record completo | ✅ (en Colombia el banco puede tener que ser cuenta personal; sirve para persona natural) | **restringido, no prohibido**: acepta comunidades, señales, cursos y educación que no ejecuten operaciones, si publican el método y un **registro con fecha que no se pueda editar** | 3,9 % + 0,40 USD; retiro 1 % (mín. 7 USD) |
| **Whop** | Plataforma de cobro; es «merchant of record» **solo para las tarjetas**: los impuestos son tuyos, salvo que pagues 2 % para que los remita Whop | ✅ paga a Colombia; cobra con PSE, Nequi, Bancolombia, Efecty y tarjetas | **no lo prohíbe**; muchas comunidades de trading venden ahí. Prohíbe empresas de fondeo (prop firms) y servicios financieros sin registro | 2,9 % + 0,30 USD en Colombia, más extras |
| **FlyThePay** | Merchant of Record para negocios «de alto riesgo» | ✅ dice contratar con LATAM; cobra con PSE y Mercado Pago | ✅ **lo dice en su portada**: señales y academias de trading | a medida, con reserva; **empresa nueva: investigarla bien antes** |
| **Wompi** (Bancolombia) | Pasarela colombiana, **no** Merchant of Record (los impuestos son tuyos) | ✅ solo comercios en Colombia | no lo nombra. Prohíbe las **casas de cambio** y la compraventa de divisas como negocio, no la educación. Una app colombiana de proyecciones de metales (METIQ) cobra su suscripción con Wompi | ~2,65 % + 700 COP + IVA |

## Las que NO sirven, con su frase

| plataforma | lo que dicen |
|---|---|
| Paddle | «Investment or financial advice, including trading signals and strategies» |
| Dodo Payments | «unlicensed financial tools, investment strategies, wealth-building courses» |
| Polar | «financial advice content… trading signals, or investment strategies» |
| Kelviq | «Investment advice, trading signals, or financial planning services» |
| Onflay (acepta Colombia) | «inversión, valores, corretaje, trading, señales…» |
| Waffo, Ruba, Fungies | prohíben las señales de trading |
| Eduzz (Brasil) | «Sala de sinais» prohibida |
| Hotmart | ya descartada: exclusividad y Venezuela (OFAC) |
| Stripe / Lemon Squeezy | Stripe no está en Colombia; Lemon Squeezy cierra el 31-03-2027 |

## Lo que hay que tener listo antes de escribirles

1. **Un dominio propio.** Creem no acepta `github.io` y casi todas miran el
   sitio. Es el mismo pendiente de «nombre, dominio y marca».
2. **La página de venta** con precios, términos, privacidad y un correo de
   soporte que coincida.
3. **La frase de qué es**: plataforma de información y formación; los
   experimentos se enseñan como lo que son, con su registro público.

📌 **Lo que juega a favor con Creem:** su condición para las señales es justo
lo que estas apps ya tienen. El historial de cada experimento se escribe solo,
hacia adelante, con fecha, en la rama `datos`, y no se puede cambiar. Pero
piden además un historial previo de cobros, y aquí no lo hay: es lo que más
puede frenar.

## Recomendación

Escribir **a FastSpring, Creem y Whop** la misma pregunta, por escrito, y
quedarse con la que conteste que sí. Wompi como segunda vía para Colombia
(pesos, PSE y Nequi), sabiendo que ahí los impuestos los lleva el contador.
FlyThePay solo si las otras dicen que no, y después de averiguar quién está
detrás.

## Fuentes (leídas el 2026-12-15)

- Paddle: https://www.paddle.com/help/start/intro-to-paddle/what-am-i-not-allowed-to-sell-on-paddle
- FastSpring: https://fastspring.com/terms-use/ y https://www.theinternets.money/providers/fastspring/in/colombia
- Creem: https://docs.creem.io/merchant-of-record/account-reviews/account-reviews y https://docs.creem.io/merchant-of-record/supported-countries
- Whop: https://docs.whop.com/trust-and-safety/trust-safety-overview/what-is-not-allowed-on-whop, https://whop.com/seller-terms/, https://docs.whop.com/payments-and-billing/fees/regional-fees
- FlyThePay: https://flythepay.com/
- Wompi: https://wompi.co/assets/downloadble/reglamento-Comercios-Colombia.pdf
- Dodo: https://docs.dodopayments.com/miscellaneous/merchant-acceptance
- Comparativa: https://paymentpick.com/accepts/trading-education/

## Otras que se propusieron después, y por qué no (2026-12-15)

Néstor trajo una lista hecha por otra IA. Comprobadas en sus propias páginas:

| propuesta | qué es de verdad | por qué no sirve hoy |
|---|---|---|
| **Soar Payments** | cuenta mercantil de alto riesgo (EE. UU.) | **prohíbe «Forex and unregulated financial products»** y **solo acepta empresas de EE. UU. con dueño con número de seguro social** (soarpay.com/faq) |
| **PaymentCloud** | cuenta mercantil de alto riesgo (EE. UU.) | trabaja **solo con bancos de EE. UU.** y pide licencia de negocio, EIN o SSN y cuenta bancaria de allá; las señales y la educación de forex no las nombra |
| **Sellix** | tienda que se conecta a TU Stripe/PayPal/cripto; **no es Merchant of Record** | los impuestos y los contracargos son tuyos; Stripe no está en Colombia; y **su web principal fue incautada en agosto de 2025** («Operation Talent»). Hoy sellix.gg es solo cripto |
| FinBridge / EMS (cuentas «offshore») | procesadores fuera de tu país | según PaymentCloud, una cuenta offshore cuesta **4,5-12 % por cobro y retiene 10-20 %** de lo vendido durante 90-180 días, y muchas piden una empresa local. No se leyeron sus páginas |
| NowPayments / cripto | pasarela cripto | sirve como **segunda vía**, no como la principal: deja fuera a quien no usa cripto, y los impuestos son tuyos |

⚠️ **Lo que NO se hace de esa lista:** «cambiar la semántica» para que el
revisor no vea lo que la app enseña. La pantalla de Experimentos tiene
dirección, Stop-loss y Take-profit; si el procesador lo descubre después, cierra
la cuenta y retiene el dinero. Se describe la app tal como es (información y
formación, experimentos medidos a la vista), que además es lo que Creem pide.

✅ **Lo que SÍ vale de esa lista:** aceptar el aviso con una casilla al entrar
por primera vez (hoy la bienvenida lo dice, pero no se acepta).

## Whop, Creem y FastSpring de cerca (2026-12-16)

Néstor trajo un texto de Qwen que vendía Whop como «un Paddle con tienda y
afiliados que además paga los impuestos en todo el mundo». Se comprobó contra
las páginas oficiales. Y como no tiene experiencia con impuestos, se
compararon las tres por lo que más le importa: **quién paga el IVA de cada
venta**.

### Lo de Qwen sobre Whop, comprobado

| lo que dijo | es | fuente |
|---|---|---|
| tiene una tienda propia (Whop Discover) y una categoría de trading grande | ✅ cierto. Aparecer es gratis, y desde mayo de 2025 ya no cobran el 30 % por venta de la tienda. Whop dice «más de 300 millones de USD en comunidades de trading el año pasado» (cifra suya) | whop.com/blog/whop-changelog, whop.com/blog/start-a-trading-community |
| afiliados incluidos, que Whop paga solos | ✅ cierto. Comisión por defecto 30 %, se cambia. Con un afiliado concreto se elige «cada mes» o «solo el primer pago». Se paga 14-30 días después | docs.whop.com/manage-your-business/growth-marketing/affiliate-program |
| **paga el IVA en EE. UU., UE, Reino Unido «y otras regiones»** | ❌ **falso.** En sus condiciones (§1 y §6) el vendedor es el responsable del IVA. Por 2 % extra Whop lo cobra y lo paga solo en **18 estados de EE. UU., Reino Unido y la UE**. En Latinoamérica es tuyo | whop.com/seller-terms, docs.whop.com/payments-and-billing/fees/taxes |
| «tus posibilidades de venta son altas» | ❌ sin base. Una guía independiente: la mayoría vende con sus propios enlaces, no por la tienda | digitalsellerguide.com/guides/whop-discover-marketplace |

⚠️ **Lo que no dijo:** al aparecer en la tienda, **cualquier afiliado de Whop
puede promocionar el producto por el 30 %** («global affiliates») si no se
cambia. La página no dice si esa comisión es mensual o única.

⚠️ **La «excepción» de los impuestos:** lo que se vende DENTRO de la tienda de
Whop sí lo maneja Whop, pero solo donde Whop está registrado (EE. UU., Reino
Unido, UE), y solo desde el 2026-03-01. Lo que entra por el enlace propio
(web, redes) va por las tres opciones de arriba.

⚠️ **El público de la tienda:** la guía de Whop les aconseja a los vendedores
de trading abrir un foro de «señales» con entrada y Stop-loss y enseñar
capturas de operaciones ganadoras. Las apps hacen lo contrario. Y Whop vigila
las promesas de ganancias: si las ve, puede cerrar la cuenta y retener el
dinero.

### Las tres, lado a lado

| | **Whop** | **Creem** | **FastSpring** |
|---|---|---|---|
| ¿quién es el vendedor ante el IVA? | **tú** (salvo EE. UU./UE/Reino Unido pagando 2 %) | **Creem** (revendedor legal, cláusula 3.2 y 9 de sus condiciones) | **FastSpring** (revendedor legal) |
| IVA en Latinoamérica | **tuyo** | dice que lo paga en «190+ países»; no publica la lista país por país | **registrado en Colombia (19 %), Chile, México y Perú**, con sus números. En Brasil no cobra IVA |
| impuesto sobre la renta en Colombia | tuyo | tuyo (cláusula 9.5) | tuyo |
| comisión | 2,9 % + 0,30 USD (Colombia); 2,7 % + 0,30 con tarjetas de EE. UU./UE (+1,5 % si son de fuera de EE. UU.) | **3,9 % + 0,40 USD**, con el IVA incluido | **no publicada**: se negocia con ventas |
| pagos de la gente | tarjetas, **PSE, Nequi, Bancolombia, Efecty** | tarjetas (cobra en USD o EUR) | tarjetas, PayPal y métodos locales |
| cómo te pagan | según país | transferencia (Wise) el 1 y el 15, comisión 1 % (mín. 7 USD), mínimo 50 USD. **En Colombia puede tener que ser cuenta personal** | Payoneer **no**; Hyperwallet (PayPal, transferencia SWIFT); mínimo 100 USD; cuenta de persona natural con cédula |
| trading | no lo prohíbe | **restringido**: método publicado + registro con fecha que no se pueda editar + historial de cobros | no lo nombra; prohíbe instrumentos (CFD, opciones de forex) y «hazte rico rápido» |
| afiliados | incluidos (30 % por defecto) | +2 % por venta | incluidos |
| tienda propia | ✅ Whop Discover | no | no |

Cuentas sobre una suscripción de **24,99 USD**:
- Paddle (5 % + 0,50 USD): te quedan **~23,24**. Paga los impuestos.
- Creem (3,9 % + 0,40 USD): te quedan **~23,62**, menos el 1 % al retirar. Paga los impuestos.
- Whop con tarjeta colombiana (2,9 % + 0,30 USD): te quedan **~23,97**. **Los impuestos de Latinoamérica son tuyos.** El 2 % extra no los cubre allí.

### Qué significa «vender servicios financieros sin licencia» (lo prohíbe Whop)

Manejar el dinero de otros (gestión de cuentas o carteras), vender productos
de inversión, operar por cuenta del cliente, custodiar fondos, prestar dinero.
**Las apps no hacen nada de eso**: dan información y formación, y no tocan el
dinero de nadie. El riesgo sería presentarlas como «asesoría de inversión
personalizada», y por eso la página de venta nunca lo puede decir.

### La recomendación, para alguien sin experiencia en impuestos

**Creem o FastSpring antes que Whop.** Las dos son el vendedor legal: cobran y
pagan el IVA de cada país, y a Néstor le pagan a él como a un proveedor. Lo
único que le queda es declarar en Colombia lo que recibe, con su RUT y un
contador, y eso es igual con cualquier plataforma, también con Paddle.

Con Whop tendría que averiguar, país por país, si debe registrarse para cobrar
el IVA de los servicios digitales (México, Chile, Colombia, Perú tienen esas
reglas). Justo lo que no sabe hacer.

Whop queda como **segunda opción** si Creem y FastSpring dicen que no, o
**como tienda extra** más adelante, sabiendo lo de los impuestos.

⚠️ Antes de nada: **preguntarles por escrito** (ver arriba) y **hablar con un
contador** del RUT y de cómo declarar los pagos del exterior.

Fuentes (2026-12-16): whop.com/seller-terms ·
docs.whop.com/payments-and-billing/fees/taxes · docs.whop.com/fees ·
docs.whop.com/affiliates/setup-global ·
docs.whop.com/manage-your-business/growth-marketing/affiliate-program ·
whop.com/blog/whop-changelog · whop.com/blog/whop-store-page ·
creem.io/terms · creem.io/pricing · docs.creem.io/merchant-of-record/finance/payouts ·
docs.creem.io/merchant-of-record/supported-countries ·
developer.fastspring.com/docs/about-vat-and-sales-tax · fastspring.com/pricing ·
theinternets.money/providers/fastspring

## Creem y FastSpring: lo que piden de verdad (2026-12-16, tarde)

Néstor preguntó si Creem y FastSpring son como Whop, si se pueden usar las
dos a la vez y cuál conviene. Leídas sus reglas y condiciones completas.

### No son como Whop: no venden por ti

Whop es una plataforma de cobro **con tienda** llena de comunidades de
trading. **Creem y FastSpring son solo cajas registradoras**: no tienen
tienda ni público de traders, y no le muestran las apps a nadie. El cliente
llega por la página web propia. Tener las dos no da «dos vendedores», da dos
cajas.

### Lo que piden para algo de trading

**Creem** (docs.creem.io/merchant-of-record/account-reviews/account-reviews):
- Prohíbe lo que EJECUTA operaciones (bots, EAs, copy trading).
- Pone como **restringidas** las comunidades, grupos de señales, cursos y
  educación que no ejecutan: deben publicar el método y un registro de
  señales con fecha que no se pueda editar. Las apps lo cumplen.
- ⚠️ **Toda categoría restringida pide además el procesador de pago
  anterior, la tasa de reembolsos y contracargos, y el motivo del cambio:
  «se requiere un historial establecido y comprobado».** Aquí no hay
  historial de cobros, así que **lo más probable hoy es un rechazo**, y un
  rechazo de Creem es definitivo para esa tienda.
- Pide **dominio propio** (no acepta `github.io` ni páginas de Whop),
  términos y privacidad en la web, precios visibles y **un correo de soporte
  con la marca del producto** (soporte@marca.com, no un Gmail), que coincida
  con el de la web y los recibos. Responder a los clientes en 3 días hábiles
  o Creem puede reembolsar por su cuenta.
- Hace una compra de prueba durante la revisión.

**FastSpring** (fastspring.com/terms-use, «Restricted Business Types»):
- No nombra la educación ni las señales.
- Restringe «inversiones de alto riesgo»: CFD, apuestas por diferencial,
  ICO, opciones de Forex, opciones de criptomonedas y una línea ambigua,
  **«Trading and purchases»**, que solo ellos pueden aclarar.
- Prohíbe «hazte rico rápido».
- Está pensada para empresas de software (y estas apps lo son).

### ¿Las dos a la vez?

- **Creem no pide exclusividad**: en sus condiciones no hay cláusula de
  exclusividad; solo pide declarar todas las páginas donde se usa (6.4.3) y
  una sola cuenta por vendedor (5.2).
- **FastSpring no publica su contrato** de vendedor: hay que preguntarlo.
- Recomendación: **una sola para empezar**. Dos son dos conexiones con las
  apps, dos sitios donde se cancelan suscripciones y dos informes para el
  contador.

### Si es una, cuál

**FastSpring, hoy**: Creem pide un historial de cobros que no hay, y
FastSpring publica sus registros de IVA en Colombia, México, Chile y Perú.
Contras: precio no publicado (hay que pedirlo) y pago desde 100 USD
acumulados. **Creem queda de segunda**, con precio claro (3,9 % + 0,40 USD).

⚠️ **Lo que cambia por esto:** el correo de soporte conviene crearlo **con el
dominio propio**, no en Gmail. Primero el dominio, después el correo.

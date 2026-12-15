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

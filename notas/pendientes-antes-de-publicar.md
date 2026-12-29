# Lo que dejamos para el final — NO SE PUBLICA SIN ESTO (2026-11-19)

Néstor lo pidió con estas palabras: *«haz una lista de todo lo que estamos
dejando de último para cuando terminemos lo que estamos haciendo me lo
recuerdes porque las apps no van a salir al público si no tienen esa caja
fuerte activada y tú no lo puedes olvidar»*.

⚠️ **CUÁNDO RECORDÁRSELO:** cada vez que termine una tarea grande y antes de
cualquier paso hacia publicar las apps o la web. Se le recuerda la lista
entera, no solo la caja fuerte.

---

## 1. ⚠️⚠️ LA CAJA FUERTE — OBLIGATORIA ANTES DE PUBLICAR

✅ **2026-12-18: eligió y se construyó la opción A** (el curso de pago cerrado; ver `CLAUDE.md`, «La caja fuerte A»). Falta que él cree `CURSO_TOKEN`, active Storage y se publique. Lo de abajo es la historia.

Decidió **opción C por ahora** (dejarlo como está mientras se construye), y
que **las apps NO salen al público sin la caja fuerte activada**. Cuando
vayamos a activarla, **recordarle las opciones A y B**:

| opción | qué protege | cuánto cuesta |
|---|---|---|
| **A · el curso** | Las lecciones y los videos pasan a un sitio cerrado de Firebase que solo abre quien está aprobado. El texto original queda en un repositorio PRIVADO de GitHub (gratis). Un no suscriptor no puede leer las lecciones aunque mire el código. | 1-2 días de trabajo, casi sin costo |
| **B · todo** | Lo de A, y además los datos de las apps (barrido, señales, historial, calendario, tasas, COT…) solo se leen con sesión de suscriptor aprobado. | varios días de trabajo en las dos apps y un pequeño costo mensual de lecturas en Firebase |

Lo que hay que volver a explicarle en ese momento: **el programa de una app
web siempre se puede ver** desde el navegador (pasa con cualquier app web);
lo que se protege es el CONTENIDO.

## 2. Qwen (la IA) — después del 2026-11-20

- ✅ **Cuenta nueva abierta el 2026-11-20** (la vieja se cerró ese día, con
  correo de confirmación): Cuenta **personal**, país Colombia, mismo correo y
  celular, tarjeta puesta, información fiscal **omitida** (el RUT sigue con la
  dirección vieja).
- ⏳ **Verificación de identidad enviada el 2026-11-20** con la licencia de
  conducir. Alibaba responde en máximo 3 días hábiles, por correo. Hasta que
  la aprueben no se activa Model Studio ni se crean llaves: la vez pasada, sin
  verificar, todo lo de pago daba 403.
- ❌ **Rechazada el 2026-12-01**: el extracto de la tarjeta (ARQ) no traía el
  número de la tarjeta. La tarjeta registrada sí está bien (cobro de prueba de
  1 USD el 20 de noviembre, devuelto), pero ARQ no da un documento con el
  número y el cobro juntos. Néstor le preguntó al soporte de Alibaba si
  aceptan dos capturas; si no, se agrega la tarjeta de Bancolombia y se usa su
  extracto. Nunca mandar extractos al chat.
- Otra IA le pasó el «Token Plan» de Alibaba (precio fijo desde ~3 USD al
  mes, con Qwen4-Max, DeepSeek, GLM y Wan). Antes de usarlo: comprobarlo en
  la página oficial, leer si deja que una APP lo use para sus clientes (son
  planes para herramientas de programación) y si el plan personal entrena con
  los datos. No salta la verificación de identidad.
- `QWEN_KEY` de GitHub es de la cuenta vieja (cerrada): habrá que cambiarla.
- Después: Model Studio en Singapur, Budgets 5 USD al mes (nivel Account),
  mirar si existe Qwen4-Max (nombre y precio), y solo entonces las llaves.
- Dos llaves separadas: `QWEN_KEY` en GitHub (sonda) y otra en Cloudflare
  (puente). Nunca en el chat.
- Lanzar la sonda, elegir el modelo, montar el puente.
- **El botón «Explícamelo con Qwen» en CADA noticia** de los bancos
  centrales, y en el calendario, las tasas y el COT. Nunca compra/vende.
- Analizador con Qwen (fase 5), 5 consultas al día por suscripción.
- Medición de Qwen a la vista, con todos los pares.
- Todo lo que dijo Néstor está en `notas/qwen-conversacion.md`.

### Lo de Qwen, al día del 2026-12-06

- **Va por OpenRouter** (Alibaba rechazó la cuenta dos veces). Modelo:
  **Qwen4-Max**. La cuenta de **Alibaba ya no hace falta**: quitarle la tarjeta
  y cerrarla (no vale la pena ponerle la verificación en dos pasos).
- **El puente ya tiene** (en el repositorio, sin montar en Cloudflare): la
  consulta libre, el análisis con dos escenarios (Prompt 2), la opinión de la IA
  rotulada y medible, la caja de explicaciones (una explicación ya hecha no
  cuenta) y el administrador sin límite.
- ⚠️ **Antes de cobrar, preguntar a Paddle por escrito** si la opinión de la IA
  (rotulada «sin medir: no es una señal de la app») entra en su prohibición de
  vender «trading signals». Sin su respuesta, no se cobra con esa función
  encendida.
- ✅ **El puente está montado** en Cloudflare (Néstor, 2026-12-06):
  `nf-qwen.nesdian2204.workers.dev`, con el contador `CUENTAS` y el secreto
  `OPENROUTER_KEY` (llave «puente-cloudflare», 3 USD/mes, reinicio mensual).
- ✅ **Los botones están en las dos apps** (2026-12-06): «Explícamelo con Qwen»
  en el calendario, las tasas, el COT y cada noticia; «Analizar con Qwen» (dos
  escenarios) y «Pregúntale a Qwen» en el Analizador.
- ✅ **Las opiniones de la IA ya se anotan y se miden** (2026-12-06): con la
  vara neutra 1:1, las resuelve el robot de la práctica cada 15 min y el
  resumen sale en el Historial («Opiniones de la IA (Qwen)»). ⚠️ Hay que
  publicar las reglas de Firestore después de fusionar.
- ✅ **Comprobado por Néstor (2026-12-12):** el Asistente Nestor y «Buscar también en internet» funcionan bien desde la app publicada.
- ✅ **Internet a pedido** (2026-12-07): casilla «Buscar también en internet»
  en el Analizador; sus opiniones se miden aparte. ⚠️ Hay que **pegar otra vez
  el `worker.js` v4 en Cloudflare** y, si se usa mucho, **subir el tope de la
  llave `puente-cloudflare`** (3 USD/mes ≈ 200 consultas con internet).
- ✅ **En pantalla se llama «Asistente Nestor»**: no se nombra el modelo.

## 3. «IA integrada» en la web

Solo como vista previa interna. **La web no se publica con ese sello si Qwen
no está instalada y funcionando.**

## 4. Los módulos gratis del curso

Se discuten **de último**. Recordárselo.

## 5. El curso completo

✅ **Hecho (2026-11-21):** los 13 módulos (0 a 12, 39 lecciones), un video
por lección y por herramienta en CADA app (60 en Swing, 57 en Intradía), y
todos con la voz Studio-B que eligió Néstor. Si se añade una herramienta o una
lección nueva, lleva su video con voz.

✅ **El recorrido de bienvenida, hecho (2026-12-02)** en las dos apps: seis
pantallas la primera vez (qué es la app, que nada es una señal, las pestañas,
el perfil de riesgo, el Paso a paso y el curso). Se vuelve a ver desde el
curso.

## 6. La página web de venta (landing) — va la última

- Cada característica de las DOS apps, descrita una por una, presentadas
  juntas.
- Tutorial con imágenes (base: `notas/guia-herramientas-suscriptores.md`).
- Las 16 explicaciones para suscriptores de `CLAUDE.md`.
- Aviso de riesgo, política de privacidad y condiciones de uso.
- ⚠️ Ningún número de acierto verificado, ninguna promesa de señales,
  nunca el nombre del bróker, cada número con su fecha.
- 📌 **Una guía gratis en PDF a cambio del correo** («imán de clientes»).
  Néstor la aprobó el 2026-12-24 y pidió que se la recuerde **antes de
  publicar**. Salió de ver cómo SAP le dio una guía gratis a cambio de sus
  datos. Tema propuesto: «Cómo calcular el lote para no vaciar tu cuenta»
  (sale de la lección m2-3; sin señales ni promesas, con el aviso de riesgo).
  Antes hacen falta tres cosas: el dominio propio ✅, el correo de soporte ✅ y
  que la política de privacidad diga qué se hace con esos correos.
  ✅ **La guía ya está hecha (2026-12-24):** `web/guia/guia-lote.pdf`, 9
  páginas, con sus números sacados del código de las apps (`npm run guia`
  desde `web/`). Falta el formulario de la web que la entrega a cambio del
  correo, y que la Privacidad diga qué se hace con esos correos.
- 📌 **Opinar desde la web con Google (2026-12-24):** para que funcione
  publicada, añadir el dominio de la web en Firebase → Authentication →
  Settings → Authorized domains. Y la votación de las mejoras que cuestan
  dinero (la mayoría de los suscriptores que votan) todavía no tiene una
  herramienta dentro de la app: hay que decidir cómo se vota antes de la
  primera.
- Precios **decididos el 2026-12-14** (ver `notas/plan-herramientas-nuevas.md`,
  «Precios DECIDIDOS»): completa 24,99, una app 16,99, fundador 18,99 / 12,99,
  ~~14~~ **7 días gratis** (cambiado el 2026-12-15) y los fundadores con una
  semana más de uso. Falta la forma de pago (Paddle dijo que no a las señales;
  Stripe y Lemon Squeezy no aceptan negocios de Colombia).

## 7. Cobros y suscripciones

- **FastSpring, pregunta ENVIADA el 2026-12-28** por su formulario de ventas,
  desde `soporte@nestorforexdesk.com`. Esperando respuesta en el buzón de
  Zoho. Carta y lo que sigue: `notas/correo-fastspring.md`. Creem todavía no;
  Whop de reserva (`notas/plataformas-de-pago.md`).
- La pregunta a Mercado Pago (persona natural en Colombia cobrando a México,
  Argentina, Chile y Perú) y las otras dos de `CLAUDE.md`.
- Que el robot de vencimientos también ABRA cuando haya un pago confirmado.
- Venezuela, siempre manual (Binance / Pago Móvil).
- El servicio de seguimiento hacia adelante (3 USD/mes) se cobra a mano.
- **Paddle, APLAZADO hasta el lanzamiento** (Néstor, 2026-11-22: «dejemos lo
  de Paddle para cuando ya lancemos las apps»). Todo lo averiguado está en
  `notas/correo-paddle.md`: por qué Mercado Pago no le convence (impuestos al
  vender en otros países), lo que prohíbe la política de Paddle, la carta
  lista y cómo se manda. Cuando pregunte por los pagos, se retoma desde ahí.

## 8. Cierres parciales al importar del bróker

Esperando un informe real de MT5 con un cierre parcial (camino 1).

## 9. Permisos de las fuentes de noticias

Los 5 correos de `notas/correos-permiso-noticias.md` los manda Néstor. Sin
respuesta escrita no se añade ninguna de esas fuentes.

## 10. Seguridad de las cuentas y derechos de autor

📌 **Néstor (2026-11-20): «esta configuración de seguridad vamos a dejarla
para último… en realidad quiero es blindar son la web y las apps».** O sea:
lo que de verdad le importa proteger es la caja fuerte del punto 1; el
blindaje de las cuentas va al final.

**Alibaba Cloud, pendiente** (Centro de cuentas → Configuración de seguridad;
la contraseña y el celular ya quedaron configurados el 2026-11-20):
- **TOTP**: activarlo con Google Authenticator o Microsoft Authenticator, y
  apuntar en papel la clave que muestre. Nunca mandar foto del QR.
- **Protección de la cuenta**: encender.
- **Protección de operaciones**: encender.
- **Estado de inicio de sesión**: bajar de 48 horas a 2-4 horas.
- NO tocar: máscara de inicio de sesión (la IP de casa cambia y lo dejaría
  fuera), segundo factor universal (pide llave física), vinculación de
  terceros.

Y lo demás:

`notas/seguridad-y-proteccion.md`: segundo factor en GitHub, Cloudflare,
Firebase, Gmail y la cuenta nueva de Qwen; topes de presupuesto; registro de
derechos de autor.

📌 **Néstor (2026-12-02): «dejemos esto para último… por ahora no tenemos
suscriptores y solamente tú y yo vemos la plataforma».** Se le explicó y queda
para antes de publicar, junto con la caja fuerte:

- **Segundo factor también en HeyGen** (y en Alibaba, arriba).
- **Alerta de presupuesto en Google/Firebase**: el plan ya es de pago por el
  precio al segundo, y muchas lecturas o registros falsos subirían la factura.
- **Los suscriptores:** añadir **«Entrar con Google»** (sin contraseña nueva;
  los protege el segundo factor de Google) y **confirmar el correo** antes de
  aprobar. El segundo factor dentro de la app cuesta dinero (SMS): solo si él
  lo pide.
- ⚠️ **La cuenta de administrador de la app** se reconoce por el correo: quien
  entre con ese correo y su contraseña aprueba y retira miembros. Contraseña
  larga y única, o mejor «Entrar con Google».
- **Una revisión de seguridad completa de las dos apps** antes de elegir A o
  B, y decidir con ella si se cierran los repositorios (las apps leen hoy sus
  datos de los repositorios públicos: cerrarlos va con la opción B, y GitHub
  cobra por publicar páginas desde repositorios privados; mirar el precio).
- Lo que ya protege hoy: cada persona solo ve lo suyo, nadie entra sin
  aprobación, las llaves viven como secretos y la app nunca pide datos del
  bróker.

## 11. Fechas que vencen solas

- **La llave de GitHub del puente de MT5 vence el 2027-12-01** (la de antes,
  del 2027-11-17, se cambió el 2026-11-30): ese día el puente deja de
  publicar en silencio. Hay un recordatorio programado para el 2027-11-10.
- El token del reloj de Cloudflare también caduca: lo canta `puntualidad.yml`
  en rojo.

## 12. La comunidad (2026-12-12)

- ✅ **Construida en las dos apps:** el muro (todo lo aprueba Néstor antes de
  que se vea; la app frena al momento lo que parece una operación para copiar)
  y «Tu opinión sobre la app» (sugerencias, recomendaciones, felicitaciones y
  reseñas, firmadas con nombre o seudónimo; el correo es privado).
- ⚠️ **Hay que publicar las reglas de Firestore** (Actions → «Publicar las
  reglas de Firestore», casilla «aplicar») o enviar dice «falta activar el
  permiso».
- Las opiniones que él publica salen hoy en la página del curso
  («Lo que dicen los suscriptores»). Cuando exista la página de venta, van ahí.
- Solo pueden escribir los miembros aprobados. Si algún día se quieren
  opiniones de visitantes de la web sin cuenta, hace falta un antispam.

## 13. El nombre, la marca y la parte legal (revisado el 2026-12-14)

⚠️ **Néstor pidió que se lo recuerde cuando las apps estén listas para
publicarse:** antes de salir hay que registrar todo esto. Nada está comprado
ni radicado todavía.

### El nombre propuesto: «Nestor Forex Desk»

Revisado por él mismo con capturas, el 2026-12-14:

| dónde | resultado |
|---|---|
| dominio `nestorforexdesk` | ✅ libre en .com y en todas las terminaciones (Namecheap y GoDaddy) |
| marcas de Colombia (SIC, SIPI) | ✅ 0 «Nestor Forex». Con «NESTOR» salen 5: dos caducadas (clases 35 y 36), una negada (34), y dos vigentes que no tocan el negocio (hamburguesas, clase 43; ropa, clase 25) |
| marcas de Estados Unidos (USPTO) | ✅ 0 «nestor forex» |
| marcas del mundo (OMPI) | ⚠️ 788 marcas «NESTOR» vigentes, algunas en clases que sí tocan el negocio: Canadá (EspaceProprio, 9 y 36), Francia (NILE, 9-38-42; otras en 42), Indonesia (42), Reino Unido y UE (41), España (RACC, 9). La búsqueda exacta «NESTOR FOREX» se quedó cargando y no terminó |

Lectura (no es consejo legal): «Nestor» solo está muy usado, así que la marca
tiene que ser el nombre completo. En Colombia no choca nada. Si algún día se
vende en Canadá o en Europa, que lo mire un abogado de marcas allí.

**Su cuenta de la SIC (SIPI) ya existe**, usuario NestorMM, persona natural
con su PPT (en la lista sale como «Documento Temporal»). La vinculación de la
persona quedó pendiente de revisión por la SIC desde el 2026-12-14. El
buscador gratis está en Signos Distintivos → Buscar Signos Distintivos →
Búsqueda Avanzada → casilla «Denominación».

### El dominio

~~Namecheap~~ → **Cloudflare Registrar** (cambiado el 2026-12-24): `.com` a
11,17 USD al año, también al renovar (Namecheap sube a ~16). Y la página web
va a vivir en Cloudflare, que exige que el dominio use sus servidores de
nombres: comprarlo allí ahorra un paso. Pasos: `notas/dominio-y-correo.md`.

✅ **Comprado el 2026-12-24: `nestorforexdesk.com`** (Cloudflare, 11,17 USD/año,
renovación automática, vence el 2027-12-24). ✅ **Correo de soporte listo el
mismo día: `soporte@nestorforexdesk.com`**, alias del buzón
`nestor@nestorforexdesk.com` en Zoho Mail gratis, probado en las dos
direcciones (llega a Zoho y la respuesta llega a Gmail sin caer en spam). Ya
sale en las dos apps y en la web. Falta: verificación en dos pasos de Zoho
(desde el computador, con Google Authenticator) y el registro DMARC.

⏸️ **La verificación en dos pasos de TODAS las cuentas queda APLAZADA hasta
después del lanzamiento** (Néstor, 2026-12-29: «si después de lanzarla veo que
es sumamente necesario hacer estos pasos te lo comento»). Su duda era qué pasa
si pierde el teléfono o cambia de número; se le explicó: app de códigos (no
SMS), códigos de respaldo en papel y un segundo camino de recuperación. No
volver a insistir sin que él lo saque; sí recordarlo en la lista de pendientes.
Términos y Privacidad: `notas/terminos-y-privacidad-propuesta.md`.
📄 **Listos para llevar (2026-12-29):** `notas/abogado/consulta-legal-nestor-forex.pdf`
(22 preguntas + Términos, Privacidad, aviso de entrada y aviso de riesgo) y
`notas/abogado/preguntas-contador-nestor-forex.pdf` (13 preguntas). Se rehacen
con `node notas/abogado/hacer-pdf.mjs` (desde `app/`); los Términos y la
Privacidad se copian solos de la propuesta.

### Registrar la marca en la SIC (tarifas 2026, Resolución 6167)

- Lo hace una **persona natural sin empresa**; no exige abogado.
- **Primera clase: 1.347.500 COP en línea**; cada clase adicional, 673.500.
  Para 2027 suben un 6,96 %.
- **Descuento del 25 %** si antes se recibe orientación de un **CATI** (centros
  gratuitos de la SIC, casi siempre en universidades) o del CIGEPI. Confirmar
  si aplica a persona natural sin matrícula.
- El descuento de microempresa exige estar inscrito en el registro mercantil.
- Clases que le tocan: **9** (apps), **41** (el curso), **42** (software en
  línea). La **36** (servicios financieros) se decide con el abogado. Se puede
  empezar con una sola clase para gastar menos.
- Tarda 6-8 meses si nadie se opone y protege 10 años. Una vez radicada, la
  solicitud y sus datos son públicos.

### Impuestos y registro: el camino más barato y legal (investigado el 2026-12-14)

Néstor teme pagar impuestos por algo que quizá no le dé dinero. Lo que se
averiguó (fuentes de prensa y firmas contables, **no consejo legal**: un
contador tiene que confirmarlo antes de cobrar):

- **El impuesto es sobre lo que se gana, no sobre estar registrado.** Tener
  RUT no cuesta nada.
- **RUT** como persona natural, gratis en la DIAN. Con PPT se puede sacar.
- **No responsable de IVA** mientras los ingresos del año estén por debajo de
  **3.500 UVT** (unos 183 millones de pesos en 2026, con la UVT de $52.374).
- **Renta:** se **declara** solo si los ingresos brutos del año pasan de
  **1.400 UVT** (unos 73 millones en 2026). Y se **paga** solo por la renta
  líquida por encima de **1.090 UVT** (unos 57 millones): por debajo, la tabla
  es 0 %.
- **Cámara de Comercio:** el Código de Comercio obliga a matricularse a quien
  ejerce el comercio de forma profesional (art. 10, 19 y 20). Las profesiones
  liberales no lo son (art. 23, num. 5), pero una plataforma de suscripciones
  probablemente sí cuenta como «empresa de servicios» (art. 20, num. 14). **Lo
  confirma la Cámara de Comercio de su ciudad o un contador.** Si hace falta,
  la matrícula de persona natural se paga según los activos y se renueva cada
  año antes del 31 de marzo; con ella podrían venir el impuesto municipal ICA
  y la contabilidad.
- **No hace falta una S.A.S. para empezar**: sale más cara (contabilidad,
  contador, declaraciones) aunque no se venda nada.
- **Paddle como «Merchant of Record»** cobra al cliente y le factura él, y
  después le paga a Néstor. Qué cuenta como «exportación de servicios» y cómo
  se prueba ante la DIAN lo confirma el contador.
- **Factura electrónica:** las fuentes no coinciden sobre si un no
  responsable de IVA por debajo de 3.500 UVT tiene que facturar. Lo confirma
  el contador.

Recomendación que se le dio: arrancar como **persona natural con RUT**,
preguntar a la Cámara de Comercio si hace falta la matrícula, cobrar por
Paddle, registrar la marca en **una clase** con el descuento CATI, y pagar
**una sola consulta a un contador** antes de cobrar la primera suscripción.

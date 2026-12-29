# El puente de Qwen

**Desde el 2026-12-06 va por OpenRouter**, no directo con Alibaba: Alibaba
rechazó dos veces la verificación de identidad de la cuenta. OpenRouter vende
los mismos modelos de Qwen (por dentro siguen pasando por Alibaba), cobra lo
mismo y no pide esa verificación.

Dos piezas, y cada una lleva **su propia llave de OpenRouter**:

| pieza | dónde corre | para qué | la llave va en |
|---|---|---|---|
| **la sonda** (`app/scripts/sonda-qwen.mjs`) | GitHub Actions, a mano | elegir el modelo midiendo los cuatro | secreto de GitHub `OPENROUTER_KEY` |
| **el puente** (`puente-qwen/worker.js`) | Cloudflare | atender a los suscriptores desde la app | secreto de Cloudflare `OPENROUTER_KEY` |

**Por qué dos llaves y no una:** si una se escapa o se pone a gastar por un
fallo, se borra esa sola y la otra sigue funcionando. Y cada llave lleva **su
propio tope de gasto** en OpenRouter.

⚠️ **Ninguna llave se pega en un chat, en un correo ni en un archivo del
repositorio.** Los dos repositorios son públicos. La llave se copia de
OpenRouter y se pega directamente en GitHub o en Cloudflare, y nada más.

---

## Cómo quedó la cuenta de OpenRouter (2026-12-06)

- **Saldo:** 5 dólares, recargados con la tarjeta de ARQ (pagó 5,80 con la
  comisión de 0,80). **Sin recarga automática**, a propósito.
- **Tope de gasto de la cuenta:** 5 dólares al mes (Panel de control →
  Configuración → Presupuestos y datos).
- **Privacidad** (Cuenta → Privacidad):
  - **Entrenamiento con nuestras preguntas: los cuatro interruptores APAGADOS.**
    Es lo que de verdad importa.
  - **«Retención de datos cero»: APAGADO.** Con él encendido, los modelos de
    Qwen de Alibaba desaparecían de la lista, porque Alibaba guarda las
    preguntas un tiempo. Lo que le mandamos a Qwen son datos del mercado, nada
    personal. ⚠️ Para el proyecto de verificación de candidatos, que sí lleva
    datos personales, esto NO vale: allí hará falta cero retención.
- **Claves:**
  - `pruebas-github`: tope de 2 dólares al mes, vence en un año. Guardada como
    secreto `OPENROUTER_KEY` en GitHub.
  - La que OpenRouter creó sola al abrir la cuenta (tope de 100 dólares, sin
    nombre): **borrada por Néstor el 2026-12-06**.
  - La del puente (`puente-cloudflare`) todavía no existe: se crea cuando la
    app tenga el botón.

---

## A · La llave de la sonda (en GitHub) — HECHO el 2026-12-06

1. En OpenRouter: **Panel de control** → **Claves** → crear.
2. Nombre **`pruebas-github`**, caducidad **1 año**, límite de crédito **2
   dólares**, restablecer **mensual**.
3. Antes de pulsar «Crear», dejar abierta otra pestaña en
   `github.com/Nestor-forex/Nestor-forex/settings/secrets/actions` →
   **New repository secret** → Name **`OPENROUTER_KEY`**.
4. Crear, copiar la llave (sale una sola vez), pegarla en GitHub y **Add
   secret**.

### Lanzar la sonda

1. En el repositorio, arriba: **Actions**.
2. A la izquierda: **Sonda de Qwen (cuatro modelos)**.
3. A la derecha: **Run workflow** → **Run workflow**.
4. Tarda unos minutos y gasta menos de un dólar (lleva un tope de 1,5 dólares
   dentro, y por encima están el de la llave y el de la cuenta).

Lo primero que hace es mirar en la lista pública de OpenRouter si los cuatro
modelos existen con ese nombre y a qué precio. Si alguno no está, lo dice y
enseña los nombres parecidos, para corregir `MODELOS` en `worker.js`.

Si sale en rojo en «1 · ¿Responde?»: un **401** es que la llave quedó mal
pegada; un **402**, que no hay saldo o la llave llegó a su tope; un **404**,
que el modelo no está disponible con la configuración de privacidad.

---

## B · El puente en Cloudflare — MONTADO el 2026-12-06

Néstor lo montó el 2026-12-06: Worker **`nf-qwen`** en
`https://nf-qwen.nesdian2204.workers.dev` (contesta `{"ok":true,"version":"…"}`),
con el KV `nf-qwen-cuentas` conectado como `CUENTAS` y el secreto
`OPENROUTER_KEY` (llave «puente-cloudflare», 3 USD al mes con reinicio mensual y
sin caducidad). La app lo llama desde `app/src/lib/qwen.js` (`URL_PUENTE`).

📌 Lo que la interfaz de Cloudflare enseña distinto de lo de abajo: el botón se
llama «Create application» → «Start with Hello World!»; la variable se añade con
«+ Add variable» y una casilla «Secret»; en OpenRouter, «Restablecer límite»
puede seguir diciendo «N/A» aunque «Mensual» esté marcado (manda el texto de
debajo del límite).

Los pasos, por si hay que volver a hacerlo:

1. Cloudflare → **Workers & Pages** → **Create** → **Create Worker** →
   nombre **`nf-qwen`** → **Deploy**.
2. **Edit code** → borra lo que haya → pega **entero** `puente-qwen/worker.js`
   → **Deploy**.
3. **El contador de consultas** (las 5 al día): **Storage & Databases** →
   **KV** → **Create** → nombre **`nf-qwen-cuentas`**. Luego, en el Worker:
   **Settings** → **Bindings** → **Add** → **KV namespace** → nombre de la
   variable **`CUENTAS`** (exacto, en mayúsculas) → elige `nf-qwen-cuentas`.
4. **La llave:** crea en OpenRouter **otra** llave, con el nombre
   **`puente-cloudflare`** y su propio tope. En el Worker: **Settings** →
   **Variables and Secrets** → **Add** → tipo **Secret** → nombre
   **`OPENROUTER_KEY`** → pega la llave → **Deploy**.
5. Comprobar: abre la dirección del Worker (`…workers.dev`) en el navegador.
   Tiene que contestar `{"ok":true,"version":"…"}`. Si contesta otra cosa,
   mándame captura.

⚠️ **El contador (KV) gratis aguanta unas 1.000 escrituras al día**, y cada
consulta que cuenta escribe dos veces. Con el techo de 400 consultas al día se
podría llegar. Si algún día el puente contesta «interno» con muchos
suscriptores, es eso: el plan de pago de Workers (5 dólares al mes) lo sube.

⚠️ **Igual que el reloj:** el Worker vive pegado en Cloudflare. Si
`worker.js` cambia en el repositorio, **no cambia allí solo**: hay que volver a
pegarlo.

### ⚠️ La versión v4 (2026-12-07) HAY QUE PEGARLA

Desde el 2026-12-07 el puente se presenta como el **Asistente Nestor** (no dice
el nombre del modelo) y puede **buscar en internet** cuando la persona marca la
casilla. Para que funcione, **pegar otra vez `worker.js` entero** (paso 2 de
arriba) y **Deploy**. La dirección del Worker tiene que contestar
`"version":"v4 · 2026-12-07"`. Mientras no se pegue, la app sigue funcionando
sin internet (el puente viejo no ve la casilla) y esas opiniones se cuentan como
«sin internet».

⚠️ **Con internet cada consulta cuesta más**: medido el 2026-12-07 con la sonda,
entre **1,1 y 1,6 centavos de dólar** por consulta (contra 0,2-0,5 sin internet).
La llave `puente-cloudflare` tiene un tope de 3 USD al mes, así que da para unas
200 consultas con internet. Si se usa mucho, hay que subirle el tope en
OpenRouter (Keys → la llave → límite).

### ⚠️ Cómo saber si lo pegado es lo último: `revision` (2026-12-29)

`version` es la de las INSTRUCCIONES de Qwen y no cambió con los planes
(2026-12-15) ni con la revisión de seguridad (2026-12-25): abriendo la
dirección no se podía saber si el Worker tenía esos cambios. Desde el
2026-12-29 la dirección contesta además `"revision":"2026-12-29"`, la fecha del
último cambio del código. Si sale otra fecha (o no sale), lo pegado es viejo.
`prueba-qwen.mjs` falla si `worker.js` cambia y nadie sube `REVISION`.

### Lo que el puente hace solo

- Solo atiende a quien tiene sesión en la app **y** está **aprobado**.
- **5 consultas al día** por suscriptor, contadas en la hora de Colombia. El
  **administrador no tiene límite** (Néstor, 2026-12-06). Si Qwen falla, la
  consulta se devuelve.
- **La caja de explicaciones:** la explicación de una noticia, de una tasa o de
  una fila del COT es la misma para todos. La primera persona que la pide gasta
  una consulta; a las demás se les entrega guardada (30 días) y **no les
  cuenta**. Lo eligió Néstor el 2026-12-06.
- **Cinco tareas:** `explica` (el botón «Explícamelo»), `libre` (la pregunta que
  quiera la persona, hasta 1.000 letras), `escenarios` (el análisis completo con
  todas las herramientas y dos escenarios opuestos), `audita` (Prompt 4) y
  `sentimiento` (Prompt 3).
- **La opinión de la IA, rotulada y medida** (Néstor, 2026-12-06): en el
  análisis, Qwen dice cuál de los dos escenarios ve más probable, pero solo en
  `opinion_ia`. En la consulta libre puede opinar sobre la dirección si se lo
  piden. Las dos van siempre con el rótulo «Opinión de la IA, sin medir: no es
  una señal de la app». En la libre, el puente devuelve la opinión aparte
  (`opinion: { par, lado }`) para que la app la anote y la mida a la vista.
- Un techo de **400 consultas al día para toda la cuenta**, por si algo se pone
  a repetir.
- **Internet, solo a pedido** (2026-12-07): en `libre` y `escenarios`, si la
  app manda `internet: true`. Usa la herramienta `openrouter:web_search` (Exa,
  2 búsquedas y 4 resultados como mucho). Devuelve `internet: true` y las
  páginas que leyó (`fuentes`). Techo aparte: **150 consultas con internet al
  día** para toda la cuenta. Nunca en `explica`.
- Solo deja llamarlo desde la app publicada (`nestor-forex.github.io`).
- Las instrucciones de Qwen salen del puente, nunca del teléfono: nadie puede
  quitarle a Qwen sus reglas desde la app (el rótulo de la opinión incluido).

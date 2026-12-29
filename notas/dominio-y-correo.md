# El dominio propio y el correo de soporte (2026-12-24)

Néstor: «hagamos lo del dominio propio, dame el paso a paso. ¿El correo de
soporte lo hago con lo del dominio?».

## ✅ Lo que ya está hecho (2026-12-24)

- **Dominio `nestorforexdesk.com`** comprado en Cloudflare Registrar: 11,17 USD,
  renovación automática encendida, vence el 2027-12-24. Contacto a nombre de
  Néstor como persona («Personal», sin organización).
- **Zoho Mail gratis** con el dominio: buzón `nestor@nestorforexdesk.com`
  (superadministrador) y el alias **`soporte@nestorforexdesk.com`** («Soporte
  Nestor Forex»), que cae en la misma bandeja.
- **DNS en Cloudflare, puestos a mano** (no se le dio a Zoho entrada a la
  cuenta de Cloudflare): TXT de verificación de Zoho, MX `mx.zoho.com` 10,
  `mx2.zoho.com` 20, `mx3.zoho.com` 50, SPF `v=spf1 include:zohomail.com ~all`
  y DKIM en `zmail._domainkey`. Zoho los dio todos por buenos.
- **Probado en las dos direcciones**: Gmail → soporte llegó; la respuesta como
  «Soporte Nestor Forex» llegó a Gmail en Recibidos, no en spam.
- `CORREO_SOPORTE` puesto en las dos apps (`soporte.js`) y en la web
  (`datos.ts`); `revisar-textos.mjs` falla si se separan.

**Falta:** el registro DMARC (`_dmarc`, TXT `v=DMARC1; p=none;`), la
verificación en dos pasos de Zoho desde el computador con Google
Authenticator, y la app de Zoho Mail en el celular (no se pudo bajar de Play
Store; se usa `mail.zoho.com/zm` desde Chrome). Para entrar en el celular:
`accounts.zoho.com` (la portada de Zoho solo ofrece registrarse).

## Lo que queda decidido

- **El dominio se compra en Cloudflare**, que ya tiene cuenta (el reloj y el
  puente del Asistente viven ahí). Cobra el precio de costo y no sube la
  renovación: `.com` a **11,17 USD al año** (precio del 2026-12-24). Oculta los
  datos del dueño sin cobrar.
- **La página web se publica en Cloudflare** (Workers con archivos estáticos).
  Cloudflare la construye sola cada vez que algo se fusiona en `main`, así que
  **las mejoras se siguen haciendo desde aquí igual que hoy**. La
  configuración está en `web/wrangler.jsonc`.
- **Las apps se quedan donde están** (`nestor-forex.github.io/...`). Moverlas
  rompería los íconos instalados y las sesiones guardadas de quien ya las usa.
  Más adelante se pueden pasar a `app.<dominio>`, con calma.
- **El correo de soporte sí va con el dominio** (`soporte@<dominio>`).

## ⚠️ El orden importa

1. Comprar el dominio. **Ahora.**
2. Crear el correo de soporte. **Ahora.**
3. Rellenar los datos del responsable en Términos y Privacidad
   (`notas/terminos-y-privacidad-propuesta.md`). Sin eso la página no se puede
   publicar: la ley (art. 50 de la Ley 1480) pide nombre, NIT, dirección y
   teléfono de quien vende.
4. **Solo entonces** conectar la página web al dominio. Desde ese momento es
   pública.
5. Con la página publicada, escribirle a la plataforma de cobro.

## Paso 1 — Comprar el dominio

1. Entra a **dash.cloudflare.com** con tu cuenta.
2. En el menú de la izquierda, **Domains** (Dominios) → **Buy a domain**
   (Comprar un dominio). En algunas cuentas se llama **Domain Registration →
   Register Domains**.
3. Escribe el nombre (por ejemplo `nestorforexdesk.com`) y pulsa **Search**.
4. Si sale disponible, pulsa **Purchase** (Comprar).
5. Rellena los datos de contacto. Cloudflare **los oculta** al público.
6. Deja marcada la **renovación automática** (Auto-renew). Si un dominio se
   vence, cualquiera lo puede comprar.
7. Paga con tu tarjeta.

Mándame foto si alguna pantalla no se parece a esto.

## Paso 2 — El correo de soporte

**Recomendado: Zoho Mail, plan gratis** (hasta 5 buzones de 5 GB, envía y
recibe desde tu dominio, por su página o su app del celular). Lo malo: no deja
leerlo en otros programas de correo, y Zoho solo lo ofrece en algunos países.

1. Entra a **zoho.com/mail** → **Pricing** → abajo, el recuadro **Forever
   Free Plan** → **Sign up now**.
2. Escribe tu dominio y crea tu cuenta de administrador.
3. Zoho te pide **comprobar que el dominio es tuyo** con un registro «TXT».
   - En Cloudflare: tu dominio → **DNS** → **Records** → **Add record**.
   - Tipo **TXT**, nombre **@**, y el valor que te da Zoho. **Save**.
4. Crea el buzón **soporte@tu-dominio**.
5. Zoho te da tres cosas más para el DNS, en el mismo sitio de Cloudflare:
   - **MX** (dos o tres registros), para recibir correo;
   - **SPF** (TXT), para que tus correos no lleguen como basura;
   - **DKIM** (TXT), la firma de tus correos.
   Copia cada uno tal cual te lo da Zoho.
6. Instala la app **Zoho Mail** en el celular.

⚠️ **La contraseña del correo no se la des a nadie, tampoco a mí.**

**Si Zoho no ofrece el plan gratis desde Colombia:** Google Workspace (unos 7-8
USD al mes por buzón), que se ve como Gmail. Me avisas y te paso los pasos.

Cuando tengas el correo, **dímelo y lo pongo en las apps**
(`CORREO_SOPORTE`) y en la página.

## Paso 3 — Conectar la página web (cuando los Términos estén listos)

1. En Cloudflare: **Workers & Pages** → **Create application**.
2. **Import a repository** → **GitHub**. Cloudflare te pide permiso en GitHub:
   - elige la organización **Nestor-forex**;
   - **Only select repositories** → solo **Nestor-forex**;
   - **Install & Authorize**.
3. Elige el repositorio **Nestor-forex** y rellena:
   - **Project name:** `nestor-forex-web`
   - **Production branch:** `main`
   - **Root directory** (carpeta raíz, a veces en «Advanced»): `web`
   - **Build command:** `npm run build`
   - **Deploy command:** `npx wrangler deploy`
4. **Save and Deploy**. ⚠️ **La primera vez va a FALLAR, y está bien**: sin
   tus datos de responsable el build se niega a publicar (lo dice el registro:
   «faltan los datos del responsable»).
5. **Tus datos de responsable (2026-12-29).** No van en el repositorio (es
   público) ni en el chat: los escribes tú en Cloudflare. En el proyecto
   `nestor-forex-web` → **Settings** → **Build** → **Variables and secrets** →
   **Add**. Uno por uno, tipo **Secret**:

   | nombre (tal cual) | qué escribes |
   |---|---|
   | `RESPONSABLE_NOMBRE` | tu nombre completo, como en la cédula |
   | `RESPONSABLE_NIT` | tu NIT con el dígito de verificación (el del RUT), ej. `12345678-9` |
   | `RESPONSABLE_CIUDAD` | la ciudad, ej. `Bogotá` |
   | `RESPONSABLE_DIRECCION` | la dirección donde de verdad recibes notificaciones |
   | `RESPONSABLE_TELEFONO` | el teléfono para el negocio, ej. `+57 300 000 0000` |
   | `NF_PUBLICAR` | `1` (es el seguro: con esto el build nunca publica sin los datos) |

   **Save**. Luego **Deployments** → el último → **Retry build** (o
   «Volver a construir»). Ahora sí te da la dirección `….workers.dev`: ábrela,
   entra a **Términos** y mira que salen tus datos bien escritos.
   ⚠️ Estos datos quedan **a la vista en la página** (los exige el art. 50 de
   la Ley 1480). Si no quieres que se vea tu casa, usa una dirección de
   notificaciones distinta (oficina virtual), como dice la nota de Términos.
6. **Settings** → **Domains & Routes** → **Add** → **Custom domain** → escribe
   `nestorforexdesk.com` → **Add domain**. Repite con `www.nestorforexdesk.com`.

## Paso 4 — Avisarle a Firebase del dominio nuevo

Sin esto, «Opinar con Google» desde la página web no funciona.

1. **console.firebase.google.com** → proyecto **nestor-forex**.
2. **Authentication** → **Settings** → **Authorized domains** → **Add domain**.
3. Escribe tu dominio → **Add**. Repite con `www.tu-dominio`.

(`site` en `web/astro.config.mjs` ya dice `https://nestorforexdesk.com` desde el 2026-12-29.)

## Lo que cuesta

| | al año |
|---|---:|
| dominio `.com` | 11,17 USD |
| correo Zoho gratis | 0 |
| página web en Cloudflare | 0 |
| (si hiciera falta) Google Workspace | ~90 USD |

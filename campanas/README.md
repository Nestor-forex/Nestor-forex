# Campañas: videos con presentador (HeyGen)

Listo desde el 2026-12-01 y **sin gastar nada** hasta que Néstor lo pida: la
web y las apps tienen que estar listas para promocionarse antes del primer
video.

## Cómo se usa (cuando llegue el momento)

1. Néstor dice en el chat qué video quiere («30 segundos presentando el
   Analizador, vertical para Instagram»).
2. Claude escribe el guion en `campanas/guiones/<nombre>.json` y se lo enseña.
3. Néstor lo aprueba. Claude corre «ensayo» (no gasta) y después «generar»
   escribiendo `SI-GASTAR`.
4. El video queda en la rama `campanas`, carpeta `videos/`, y Claude se lo manda.

## Lo que el programa NO deja publicar

Lo revisa `app/scripts/heygen/heygen.mjs` (`revisar`) antes de gastar:

- el nombre del bróker del desarrollador;
- «IA integrada» (hasta que Qwen funcione);
- promesas: «garantizado», «sin riesgo», cifras de acierto o de ganancia,
  «gana X dólares», «hazte rico», «señales ganadoras», «copia las señales»;
- un video que no diga en ninguna parte que operar tiene riesgo;
- un video de más de 2 minutos.

## La llave (una sola vez, cuando Néstor tenga la cuenta)

1. Entrar en **platform.heygen.com/api-keys** (el panel de la API de HeyGen,
   que es distinto de la página para hacer videos a mano) y crear una llave.
2. Copiarla. **No pegarla en el chat, ni en un correo, ni en una foto.**
3. GitHub → repositorio **Nestor-forex** → **Settings** → **Secrets and
   variables** → **Actions** → **New repository secret**.
4. **Name:** `HEYGEN_KEY` · **Secret:** pegar la llave · **Add secret**.
5. Avisar a Claude, que corre «comprobar» (no genera nada) para ver el saldo,
   los presentadores y las voces en español.

⚠️ **La API se paga APARTE del plan de la página web.** Según la
documentación de HeyGen (leída el 2026-12-01), una llave cobra de un **saldo
prepagado en dólares** («wallet»), y los precios por operación solo se ven
entrando en **platform.heygen.com/pricing**. Revisarlos con Claude antes de
poner la tarjeta. La suscripción de la página web NO sirve para la API.

## Lo que cambió de la API (2026-12-01)

La primera versión usaba la API v2. La acción `docs` leyó la documentación y
destapó que **la v1 y la v2 cerraron el 31 de octubre de 2026**. Todo va ahora
por la **v3**: `POST /v3/videos` (un solo guion por video, las escenas se
juntan en párrafos), `GET /v3/videos/{id}`, `GET /v3/avatars/looks`,
`GET /v3/models/audio/voices` y `GET /v3/users/me`. Se quitaron el fondo de
color y los subtítulos del guion: la v3 rechaza cualquier campo que no conozca.

⚠️ `GET /v3/users/me` trae también el correo del dueño de la cuenta. Los logs
de este repositorio son públicos, así que «comprobar» solo imprime el saldo.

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

1. Entrar en HeyGen → **Settings** → **API** (o «Subscriptions & API»).
2. Copiar la llave («API token»). **No pegarla en el chat ni en un correo.**
3. GitHub → repositorio **Nestor-forex** → **Settings** → **Secrets and
   variables** → **Actions** → **New repository secret**.
4. **Name:** `HEYGEN_KEY` · **Secret:** pegar la llave · **Add secret**.
5. Avisar a Claude, que corre «comprobar» (no gasta) para ver créditos,
   presentadores y voces en español.

⚠️ En HeyGen la API se paga **aparte** del plan de la página web. Revisar los
precios con Claude antes de poner la tarjeta.

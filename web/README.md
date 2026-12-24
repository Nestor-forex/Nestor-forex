# Página web de Nestor Forex

Página de venta de las dos apps, con Astro y Tailwind. **Vive aparte de las
apps** (`../app/`): no comparte build ni despliegue. **Todavía no se publica**:
espera al dominio propio.

```bash
npm install
npm run dev      # ver la página en el navegador mientras se edita
npm run build    # construye en dist/ y REVISA los textos
```

- **Los textos** están en `src/i18n/es.ts`. Para cambiar una frase, se cambia ahí.
- **Los números** (días de prueba, preguntas al Asistente, lecciones, el listón
  de 150 operaciones) se leen del código de las apps en `src/datos.ts`. Los
  precios y las direcciones se escriben ahí, en un solo sitio.
- **`npm run build` falla** si alguna página dice «señales», nombra al bróker o
  a una empresa de IA, promete ganancias o se queda sin la franja de riesgo
  (`scripts/revisar-textos.mjs`).
- Las páginas legales llevan **texto provisional**, pendiente de un abogado.
- Las imágenes de celular son **ilustraciones**: las capturas reales se ponen
  cuando Néstor las revise.

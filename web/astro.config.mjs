// La página de venta de Nestor Forex (2026-12-19).
//
// ⚠️ Vive aparte de las apps: no comparte build ni despliegue con `app/`.
// Solo LEE algunos números del código de las apps (lecciones, días de prueba,
// preguntas al Asistente, el listón de 150 operaciones), para que la página
// no pueda decir una cifra distinta de la que la app hace de verdad.
//
// Se publica en Cloudflare, en https://nestorforexdesk.com (ver notas/dominio-y-correo.md).
import { defineConfig } from 'astro/config'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  site: 'https://nestorforexdesk.com',
  vite: {
    plugins: [tailwindcss()],
    // La configuración pública de Firebase (no es secreta) se lee del mismo
    // archivo que usan las apps, para no tener dos copias que se separen.
    envDir: '../app',
    envPrefix: ['PUBLIC_', 'VITE_FIREBASE_'],
    // Para poder importar números desde ../app/src/lib.
    server: { fs: { allow: ['..'] } },
  },
})

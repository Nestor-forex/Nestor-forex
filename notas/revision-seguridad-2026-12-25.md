# Revisión de seguridad de las dos apps (2026-12-25)

Néstor la eligió de la lista de pendientes. Se miraron las reglas de Firebase
(Firestore y Storage), el puente del Asistente, el reloj de Cloudflare, los
workflows de GitHub, los enlaces que vienen de fuera y si había alguna llave
escrita en los repositorios. La anterior fue la del 2026-12-16; esta es la
segunda vuelta.

## 1. Lo que estaba mal y ya se arregló (PR de Swing y de Intradía)

| | qué pasaba | cómo quedó |
|---|---|---|
| **Opiniones de la IA** | Un miembro podía escribir «opiniones» a mano, hablando con Firebase, con el Take-profit a un pip y el Stop-loss a mil, o la misma cien veces con nombres inventados. Así inflaba el acierto de la IA que ven todos. | Las reglas exigen la vara 1:1 (con un 5 % por el redondeo) y que el nombre del documento sea el de siempre. El robot, además, no cuenta una opinión con los lados desiguales. |
| **Puente del Asistente** | El «sin límite» del administrador se daba con el correo, sin mirar si estaba confirmado (las reglas de Firebase ya lo miran desde el 2026-12-18). | Ahora pide el correo confirmado también. ⚠️ **Hay que volver a pegar `puente-qwen/worker.js` en Cloudflare** para que valga. |
| **Enlaces de las noticias** | La app abría el enlace tal cual venía del archivo. El publicador ya lo comprueba, pero la app no se fiaba de nada más. | Solo abre direcciones `http(s)`; cualquier otra cosa sale como texto. |
| **Workflows de GitHub** | Diez workflows no decían qué permisos tenían, y uno (HeyGen) pegaba un texto escrito a mano dentro de un comando. | Los diez quedan en «solo leer». El de HeyGen pasa ese texto por una variable. |

Cada arreglo tiene su comprobación, y se comprobó que falla si se deshace.

## 2. Lo que se revisó y está bien

- Nadie se aprueba a sí mismo ni se regala fecha de vencimiento, plan, número
  de suscriptor o el servicio de seguimiento: la ficha solo deja cambiar una
  lista de campos permitidos, cada uno con su tope.
- El administrador se reconoce por su correo **confirmado**.
- El curso de pago (lecciones en Firestore y videos en Storage) solo se abre
  con un plan de pago. Comprobado el 2026-12-18 con cuentas de prueba.
- El Diario, la práctica, las reglas del laboratorio y las opiniones son de
  cada uno. Los resultados solo los escribe el robot.
- No hay ninguna llave escrita en los dos repositorios. La configuración de
  Firebase que sí está es pública por diseño.
- El Asistente: el teléfono no puede elegir el modelo, hay tope de tamaño, un
  límite diario por persona, un techo diario para toda la cuenta y solo
  contesta a las dos apps.
- La app no mete texto de fuera como HTML: todo se pinta como texto.

## 3. Lo que queda para decidir o hacer (Néstor)

1. **Limitar la llave de Firebase a las APIs de Firebase** (Google Cloud →
   Credenciales). Por sitio web NO, porque el puente de MT5 de tu PC usa la
   misma llave y dejaría de funcionar.
2. **App Check (reCAPTCHA) contra cuentas falsas en masa.** Hoy cualquiera
   puede crear cuentas y escribir al soporte sin límite, y te suena el celular
   con cada mensaje. Es gratis hasta 10.000 comprobaciones al mes. Es más o
   menos un día de trabajo en las dos apps.
3. **El puente de MT5 se reconoce por su correo.** Sería más seguro por su UID.
   Para eso tienes que copiar el UID de esa cuenta en Firebase →
   Authentication; nunca hace falta la contraseña.
4. **Con el plan Swing se pueden ver las lecciones y los videos de pago de
   Intradía, y al revés.** Puede quedarse así o cerrarse por app. Decides tú.
5. **La alerta de presupuesto en Google Cloud**: está en la lista desde el
   2026-12-02.
6. **El segundo factor en las cuentas** (punto 10 de la lista de pendientes).
7. Un miembro aprobado podría crear miles de prácticas o de reglas y subir lo
   que gasta el robot en lecturas. Son centavos al día, pero conviene vigilarlo.

## 4. La opción B: que los datos de las apps solo se lean con sesión

Néstor la pidió el 2026-12-25, junto con la A, que ya está hecha.

**Lo que pasa hoy.** El barrido, el historial de señales, los experimentos, el
calendario, las tasas, el COT, el oro, las noticias y el precio del puente se
publican en la rama `datos`, que es pública. La app los lee de
`raw.githubusercontent.com` (10 lectores en Swing y 8 en Intradía). Cualquiera
sin cuenta puede verlos.

**Lo que haría la B:**

1. Los programas (vigía, publicadores y robot) escribirían cada archivo
   también en un sitio cerrado de Firebase: Storage, con la misma regla que los
   videos del curso.
2. La app los leería de ahí, con la sesión del miembro aprobado.
3. Los programas que hoy leen la rama `datos` leerían también de Firebase, o
   de la rama mientras se pasa todo.
4. Después se deja de escribir en la rama pública.

**El cuidado más grande es el historial.** Es lo único que no se puede volver a
fabricar, así que se copia, se comprueba contra la copia de seguridad y solo
entonces se deja de escribir en la rama.

**Lo que no se arregla.** Lo publicado hasta ese día sigue en el historial de
git del repositorio público, igual que pasó con la A. Para borrarlo habría que
poner el repositorio en privado, y entonces GitHub Pages pide un plan de pago.

**Cuánto cuesta:**

- **Trabajo:** varios días en las dos apps.
- **Dinero:** pocos dólares al mes como mucho. Cada miembro baja ~50-100 KB al
  abrir la app, y la descarga gratis de Storage es amplia.
- **Velocidad:** la app tarda algo más en enseñar los datos la primera vez.

**Lo que se pierde.** Hoy cualquiera puede comprobar el historial de señales sin
cuenta. Con la B solo lo ven los miembros. La web no enlaza a esos datos, así
que no rompe nada de lo publicado.

## 5. La opción B, en marcha (Néstor: «Fusiona y empieza la B», 2026-12-25)

Se hace en tres partes, cada una con su PR:

1. ✅ **El espejo** (fusionado el 2026-12-25). Cada vez que termina un programa que escribe en
   la rama `datos`, el workflow «Espejo de los datos en Firebase» copia a
   `datos/{app}/` de Storage lo que cambió. Solo lo lee un miembro aprobado o
   el administrador. La rama no se toca. Los datos NO llevan «ficha de
   descarga»: la app los bajará con la sesión de la persona, así que las reglas
   se comprueban en cada descarga.
2. ✅ **Las apps leen de Storage** en vez de GitHub (PR del 2026-12-25). Las
   diez cosas que la app bajaba de la rama (el barrido, el historial, la
   historia del laboratorio, el calendario, las noticias, las tasas, el COT, el
   oro, la estacionalidad y el precio del puente) ahora se piden con la sesión
   de la persona. Sin sesión de un miembro aprobado, Firebase contesta «no»
   (comprobado con una cuenta temporal, que se borró). Si algo falla, cada
   tarjeta hace lo mismo que antes sin internet: enseña la copia guardada o
   dice qué falló.
3. **Se deja de escribir en la rama pública** (PR del 2026-12-25, sin fusionar).
   Los datos pasan al repositorio PRIVADO `Nestor-forex/nestor-forex-datos`,
   una rama por app (`swing`, `intradia`) y las copias de seguridad en
   `respaldos-swing` y `respaldos-intradia`. Todos los programas que escriben
   (vigía, publicador, calendario, tasas, COT, oro, noticias, estacionalidad,
   reporte, respaldo) lo hacen ahí con la llave `DATOS_TOKEN`, y su token de
   Actions queda en solo lectura. Los que leen desde GitHub (avisos, práctica,
   seguimiento, agente, sonda) piden por la API de contenidos con esa llave
   (`app/scripts/lib/datos-privados.mjs`); sin llave dicen que falta, nunca
   leen la rama vieja. El puente de MT5 escribe en la rama `swing`.

   **El orden, porque el historial no se puede perder:**
   1. Néstor crea el repositorio privado VACÍO y la llave, y la guarda como
      secreto `DATOS_TOKEN` en los DOS repositorios públicos. Edita también la
      llave del puente para que incluya el repositorio privado.
   2. Se copian las ramas públicas `datos` y `respaldos` de las dos apps al
      privado **con toda su historia** (mismos commits, así que los mismos
      identificadores: se comprueba comparándolos).
   3. Se fusionan los dos PR y, enseguida, se vuelve a copiar lo que se haya
      escrito en la rama pública entre medias (avance rápido).
   4. Néstor cambia `bridge_mt5.py` en su computador. Mientras no lo haga, el
      precio cada 5 minutos se queda quieto en la app (el precio al segundo
      sigue, porque va por Firebase).
   5. Borrar las ramas públicas, **solo con su permiso**, después de unos días
      comprobando que todo corre. Lo publicado hasta hoy sigue en la historia
      vieja de git.

Se eligió Storage y no Firestore porque el historial de señales crece sin
parar (135 KB a los 4,5 meses): en Firestore habría que partirlo en trozos de
menos de 1 MB.

⚠️ **Lo que hay que mirar justo después de fusionar la parte 2:** abrir las dos
apps y comprobar que el Barrido, el Historial y el calendario cargan. Desde aquí
no se puede abrir la página publicada ni entrar con una cuenta aprobada. Si
algo no carga, se deshace con un clic (revertir el PR) y la app vuelve a leer
de la rama.

**Mientras no se haga la parte 3, la rama `datos` sigue pública**: la parte 2
hace que la app no la necesite, pero cualquiera la puede seguir leyendo en
GitHub. Los programas que corren en GitHub (los avisos, la práctica, el
reporte, el agente) también la siguen leyendo; se cambian en la parte 3.

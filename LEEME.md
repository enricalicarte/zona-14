# Web de Zona 14

La web entera es esta carpeta. Se sube tal cual a GitHub Pages (o a cualquier alojamiento): no hay que compilar nada.

- `index.html`, `estilo.css` y `web.js`: la página, los estilos y lo que hace cada botón.
- `3d/`: el mundo 3D ya empaquetado. El código está en `codigo-3d/mundo.js`; las paradas de la cámara están en `PARADAS`, al principio. Van en el mismo orden que las secciones de `index.html` (inicio, vídeos, juego, zona 14, ciudad); si cambias una cosa, cambia la otra. Al rehacerlo, sube el número de `3d/mundo.js?2` en `web.js` para que nadie se quede con el viejo. Para rehacerlo: `cd codigo-3d && npm install && npm run build`.
- `videos.json` y `mini/`: los vídeos y sus miniaturas. **Se actualizan solos**: `.github/workflows/videos.yml` mira el canal cada hora y añade los nuevos, Shorts y largos. El tema de cada uno se decide por el título; si uno queda mal, cámbialo a mano en `videos.json` (`decide`, `posicion`, `reglas`, `entreno`, `sala` o `familias`) y ya no se toca.
- `portadas/`: la portada de cada vídeo, una escena 3D con los avatares y un titular. **También se hacen solas** cuando entra un vídeo nuevo (`herramientas/portadas/haz.mjs`): el titular sale del título y la escena, del tema. Para elegirlos tú, apúntalo en `herramientas/portadas/a-mano.json` y ejecuta `node herramientas/portadas/haz.mjs ID`. El código de las escenas está en `herramientas/portadas/codigo/`.
- `juego/`: el videojuego (`zona14.html` y su código, `zona14.js`) y la página que lo abre a pantalla completa con el botón de volver. Para cambiar de versión: `node herramientas/parte-juego.mjs ruta/al/index.html`.
- **Firebase:** la dirección pública es https://futbol-zona14.web.app. `.github/workflows/firebase.yml` la publica con cada cambio y sin claves: el permiso se da una vez con `herramientas/prepara-firebase.sh`. Ahí va solo lo ligero; el 3D, las miniaturas, el motor de las guías y los PDF cifrados se cargan desde GitHub Pages, que tiene que seguir activo.
- **Tienda:** `tienda/catalogo.json` manda en todo: precios, frases, `abierta` (sí o no) y `bizum` (sí o no). Después de tocarlo, `node herramientas/guias.mjs`. `tienda/titular.json` lleva los datos de quien vende; sin ellos no se deja abrir. `tienda/nucleo.js` crea el pago y entrega la guía preguntando siempre a Stripe: no hay base de datos. `tienda/sello.js` pone el correo del comprador en cada página de su PDF al descargarlo.
  - Secretos en GitHub: `STRIPE_KEY`, `CLAVE_GUIAS` y, para mandar correos, `CORREO_USUARIO` y `CORREO_CLAVE`. Ninguno va nunca en los archivos.
  - `impuesto` es el tipo de producto para el IVA. Está puesto el general de servicios digitales; si un gestor confirma que cuenta como libro digital, sería `txcd_10302000`.
  - Ensayo sin cobrar: `herramientas/ensayo/` tiene un Stripe y un buzón de mentira y las compras de prueba.
- **Probar una compra sin abrir la tienda:** con la clave de prueba de Stripe en `STRIPE_KEY`, `node herramientas/enlace-ensayo.mjs <clave maestra>` da un enlace privado que enseña botones de compra de prueba. Con una clave de prueba nadie más puede comprar, aunque `abierta` diga que sí; con la clave real, el enlace deja de servir.
- **Del vídeo a su guía:** `SUYA`, en `web.js`, dice qué guía sale debajo de cada vídeo. Los nuevos la llevan solos si son de fútbol sala o si el título empieza por «Si eres central», «Si juegas en banda»…
- `guias/`, `gracias/`, `legal/`: el catálogo, la entrega y los textos legales (los escribe `herramientas/guias.mjs`). `central/`, `portero/`…: las jugadas en 3D; las que se venden van cifradas en `jugadas.bin`. `pdf/`: los PDF, cifrados.
- `fondos/`: fotos fijas para la carga y para navegadores sin 3D, y la imagen que sale al compartir el enlace (`compartir.jpg`).

Para probarla en tu ordenador hace falta un servidor (`python3 -m http.server` en esta carpeta): abriendo `index.html` con doble clic no cargan ni los vídeos ni el 3D.

# Per a tu · versión a medida de mamá (con Els peluts)

**Dos formas de verla:**
- **Con los peluts** (así se abre la primera vez): arriba salen el gato y el perro, con los botones de desayuno, jugar y dormir. La carta del día se la da la gata. El roser queda más abajo.
- **Sin los peluts**: si pulsa «🙈 Amagar els peluts», todo queda como la versión de antes. El roser va arriba y la carta sale del sobre. Abajo a la derecha aparece una patita 🐾 para volver a sacarlos.

La app recuerda la forma que eligió la última vez.

También incluye:
- La tarjeta de bona nit a partir de las 21:00.
- El tiempo en Carcaixent y la cuenta atrás.
- El rasca en las fechas especiales.
- «Com estàs hui?» con WhatsApp.
- Las cartas anteriores.
- La primera vez le pide los nombres del gato y el perro.

Editar: `missatges.js` (`CONFIG.whatsapp`, los nombres por defecto `gat`/`gos`, las cartas, `RASQUES`).
Subir: un repo público → subir todos los archivos → Settings → Pages → main / root.
Probar: `?dia=2026-12-25&hora=9`, `?dia=2026-12-25&hora=22`, `?dia=2027-07-21&hora=11`.

## Cambios de la v3 (pulida)
- Gato y perro redibujados con más detalle (sombras, ojos verdes medio cerrados, oreja doblada, bichón con moño), con animaciones suaves al tocarlos, al comer y al jugar. De noche duermen en sus camitas.
- La habitación es nueva: ventana con cortinas y cielo según la hora, cuadro con corazón, tele y árbol de Navidad o guirnalda en el cumple.
- El roser tiene rosas con pétalos, empieza pequeño junto a la maceta y crece hacia arriba.
- Bugs arreglados:
  - Al volver a abrir la app otro día desde el iPhone se recarga sola (antes podía quedarse la carta de ayer).
  - El service worker ya no borra la caché de las otras apps del mismo github.io.
  - Los nombres de los peluts no pueden romper el dibujo.
  - No se puede pulsar «jugar» dos veces seguidas.
  - Las gafas de sol solo salen de día.
  - El título no deja el emoji solo en una línea.
  - «Dies junts» no hace crecer los datos guardados sin límite.

## Cambios de la v4 (roser con mensajes)
- Las rosas salen cerradas (capullo). Al tocar una se abre y debajo aparece su mensaje; al tocarla otra vez se cierra y el mensaje se esconde. Si tocas otra, la anterior se cierra.
- Cada rosa tiene siempre el mismo mensaje: la rosa número N usa la frase N de `SORPRESES` (en orden, en `missatges.js`). Nunca se repite una frase.
- Sigue saliendo una rosa nueva cada semana. Al llegar a la rosa 31 el roser vuelve a empezar con 1 rosa (y sigue con las frases siguientes).
- Cuando la rosa que toca ya no tiene frase nueva, en vez del roser sale «Pensant frases noves... (avisa a Francesc)». Para arreglarlo basta con añadir más frases al final de `SORPRESES`.
- Probar: `?dia=2027-01-01&hora=11` (2 rosas), `?dia=2027-03-19&hora=11` (ahora hay 30 frases; el aviso saldría con la rosa 31, unos 30 semanas después).
- Hay 30 frases en `SORPRESES`. Para ver el roser lleno de prueba: en `CONFIG` de `missatges.js` añade `provaRoserPle: true` (quítalo antes de dárselo).
- Las dos peluts son hembras: «la gateta» y «la gosseta» (por defecto «Nala» y «Nera»). En los textos se las nombra por su nombre, salvo en los mensajes de «t'espera» o «t'ha trobat a faltar»: ahí solo sale la gata.
- Nera ya no está: no se la nombra en cosas del día a día (comer, jugar, dormir, traer la carta). Sus frases al tocarla son de recuerdo, tipo «Nera hui et recomana descansar i vore 9-1-1». Las actividades van con Nala.
- Nera lleva siempre un gorro de marinero (también dormida) y en Navidad, además, bufanda roja.

## Cambios de la v5 (els peluts en 3D)
- Nala, Nera y la habitación ahora son 3D de verdad (three.js), con pelo, luz y sombras. Se mantiene todo lo decidido: oreja doblada de Nala, gorro de marinero de Nera siempre, bufandas en Navidad, gafas en verano, flor en primavera y gorro de fiesta de Nala en el cumple.
- Animaciones nuevas: caminan hasta el cuenco y comen, se pasan la pelota, se tumban en sus camitas a dormir y reaccionan a las caricias. Cuando están tranquilas parpadean, miran alrededor y Nala se lava la patita.
- Arrastrando de lado sobre la habitación se ve un poco desde otro ángulo.
- Archivos nuevos que **hay que subir también**: `peluts3d.js` (los modelos y las animaciones) y la carpeta `lib/` (three.js r188, licencia MIT). Funciona sin conexión.
- Si el móvil va justo, baja la calidad sola; si no puede con el 3D, sale el dibujo de la v4. Con «Reducir movimiento» activado en el iPhone, el 3D sale quieto.
- No ha cambiado nada de `missatges.js`: si ya lo habías editado, puedes conservar el tuyo.

## Cambios de la v6 (más fluidez y ojos de Nala)
- Nala tiene los ojos verdes bien abiertos y redondos, con las pupilas grandes (también en el dibujo de reserva).
- Movimientos más suaves: arrancan y frenan poco a poco, nunca se quedan congeladas y comer, jugar y dormir van con más calma.
- La escena es mucho más ligera para el móvil. Si no llega a buen ritmo, ajusta la calidad sola.
- Si ya habías subido la v5: sube todo otra vez. `lib/three-r188.min.js` ya no se usa (ahora es `lib/three-r188b.min.js`) y puedes borrarlo.

## Cambios de la v6.1
- La carta la lleva Nala en la boca (antes la llevaba Nera), en el 3D y en el dibujo de reserva.

## Cambios de la v6.2
- Arreglado: con el WhatsApp puesto, al volver a abrir la app después de leer la carta no salían los peluts ni el roser.
- Si el iPhone cierra el 3D en segundo plano, al volver sale el dibujo de reserva y el 3D se monta otra vez solo.

## Cambios de la v7 (los juegos de mamá)
- Nueva tarjeta «Els teus jocs» debajo de la carta, con tres juegos según su encuesta: **Unir-ne tres**, **Encaixar blocs** y **Sopa de lletres**. Todos tienen niveles sin final, empiezan fáciles y se complican. No hay reloj ni anuncios, y nunca se pierde: si se atasca, Nala da pistas, regala movimientos o hace sitio.
- El progreso se guarda solo, también a mitad de nivel. Los sonidos son flojitos y se quitan con la campana 🔔.
- Nala acompaña en los juegos. Nera solo aparece con consejos de recuerdo («Nera et recomana descansar...») y con su gorro de marinero como ficha.
- Archivos nuevos: `jocs.js`, `jocs.css` y `jocs-paraules.js`. En este último se pueden cambiar las palabras de la sopa y las frases. `missatges.js` no ha cambiado.

## Cambios de la v7.1 (botón «Més difícil»)
- Cada juego tiene un botón «🔥 Més difícil». Mientras está activo, los niveles son más difíciles; al desactivarlo se vuelve al modo normal, con el tablero que había. El nivel es el mismo en los dos modos y cada juego recuerda su botón.
- Tampoco se pierde en el modo difícil: Nala sigue ayudando.

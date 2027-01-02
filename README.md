# Mandarina Extrema

La web de [Mandarina Extrema](https://mandarinaextrema.com.ar): un living ilustrado, en 3D, donde casi todo se puede tocar.

Este archivo sirve tanto para una persona como para una IA que vaya a tocar el proyecto. Lo que suele hacer falta está primero; las reglas que no se deducen del código, en [Antes de cambiar algo](#antes-de-cambiar-algo).

Lo que leímos para decidir cómo se le muestra a la gente qué puede hacer está en [docs/referencias.md](docs/referencias.md).

## Arrancar

```sh
npm install
npm run dev       # http://localhost:4321
npm run build     # deja la web en dist/
npm run tipos     # revisa los tipos (el build no lo hace)
npm test          # tests rápidos: contenido y lógica (medio segundo)
npm run test:navegador  # compila, abre la web en Chrome y la juega (unos 5 minutos)
```

Con cada push a `main` corren dos grupos de pruebas a la vez (`.github/workflows/deploy.yml`):

- **Las rápidas** (`rapidas.yml`, unos 4 minutos): tipos, lógica y memoria. Si pasan, el push se copia a la rama `publicada`, que es la que publica Cloudflare (Workers Builds). Si no, la web queda como estaba.
- **Las largas** (`pruebas.yml`, entre 9 y 17 minutos): todo lo demás, en el navegador. No frenan la publicación; si fallan, avisan.

Para que Cloudflare espere, en su panel la rama de producción tiene que ser `publicada` (Workers & Pages → mandarinaweb → Settings → Build → Branch control). Mientras diga `main`, publica cada push sin esperar. Nadie escribe a mano en `publicada`. GitHub Pages guarda una copia, si pasan las dos.

Las otras ramas no se publican, pero corren las mismas pruebas.

Astro 5, React 19, Tailwind 4, three.js y Rapier (física).

## Cambios comunes

| Quiero… | Dónde |
| --- | --- |
| Cambiar el pizarrón (shows, links) | `src/data/pizarron.ts`. Con `fecha`, el show se tacha solo al día siguiente |
| Sumar un disco o un tema | `src/data/discos.json`, la tapa en `public/tapas/<id del álbum en Spotify>.jpg` (después, `node arte/tapas.mjs` hace la chica) y [el audio](#música) |
| Que un disco tenga "Ver video" | El campo `video` del tema, en `discos.json` |
| Sumar una letra | `src/data/letras/<cancion>.txt` |
| Cambiar los libros | `src/data/libros.json` y `public/libros/` |
| Sumar o cambiar un escrito (bollos de papel y libro de las mandarinas) | Un `.txt` por texto en `src/data/escritos/`. Si tiene título, va en la primera línea con `# ` adelante. Salen en el orden de los archivos: en los bollos, uno distinto cada vez |
| Cambiar las primeras hojas del libro | `src/data/libro.ts` |
| Cambiar con qué canción se entra | `PRIMERA`, en `src/components/habitacion/radio.ts`. Después suenan las demás mezcladas; al volver, arranca la última que se escuchó (`localStorage`, clave `mandarina:musica:v1`) |
| Cambiar lo que dicen los frascos | `src/data/cepas.ts` |
| Cambiar la imagen que sale al compartir el link | `npm run foto`, en `arte/` (deja `public/compartir.jpg`) |
| Cambiar los premios de la mandarina grande | `src/data/premios.ts` y `public/premios/` |
| Sumar un gajo | `src/data/logros.ts` ([cómo](#gajos)) |

**Letras.** El nombre del archivo es el campo `cancion` del tema en `discos.json`. La primera línea es el título; las estrofas se separan con una línea vacía. Dos versiones de una misma canción llevan el mismo `cancion`. Si el tema no está en `discos.json`, la letra no aparece.

## Música

La web usa audio propio, sin Spotify ni YouTube de por medio: temas enteros, para todos y sin iniciar sesión.

- **Los originales** van en `masters/`, que git ignora: **nunca se suben**. Alcanza con tenerlos en la compu de quien haga las copias.
- **Las copias livianas** están en `public/musica/*.m4a` (AAC, 160 kbps, 2 a 5 MB cada una). Son las que suenan y sí van al repo.

Para sumar un tema: poner el original en `masters/`, agregarlo a `TEMAS` en `arte/musica-web.mjs` y a `discos.json` (con `id` de Spotify y `youtube`, el id en YouTube Music) y correr `node arte/musica-web.mjs`. Recorta los silencios de las puntas, empareja el volumen (solo bajando) y escribe `audio` y `ms` en `discos.json`. Hace falta ffmpeg en una Mac.

Cómo se comporta:

- **Al entrar** el plato está vacío, porque el navegador no deja sonar nada hasta el primer toque, que es el de la puertita. Con ese toque el estuche sale del mueble, muestra la tapa, larga el disco, baja el brazo, el disco gira unos segundos con el ruido del surco vacío y arranca la canción. Los tiempos están en `PASOS` (`vivo/cuarto.ts`) y `VACIO` (`musica.ts`). Si el cuarto no carga o va muy lento, la música no lo espera.
- **El estuche del disco que suena** queda a la vista al lado del tocadiscos, tapando el que está pintado en el fondo, y cambia con cada disco.
- **Carga:** el audio se pide recién cuando el cuarto ya está listo, al tocar la puertita, y cada canción se baja entera antes de sonar: Cloudflare no entrega archivos por partes, y sin eso no se puede adelantar ni reproducir en iPhone. La canción que sigue se baja cuando faltan 25 segundos.
- **Tocar el tocadiscos** abre el reproductor; "Escuchar otra" abre las tapas.
- **Al elegir un disco** va hasta el tocadiscos de la habitación, y la vista vuelve sola a los 5 segundos.
- **Con la guitarra o el teclado**, la música queda bajita. **En el viaje** suena la misma canción, apagada, flotando y con eco (`deformar`, en `musica.ts`). Si alguien se va a ver un video, para, y al volver sigue.
- **El botón de silencio** calla todo lo que suena en la página: cualquier sonido nuevo tiene que salir por `salida()` (`vivo/guitarra.ts`), no por `destination`. Se recuerda en `localStorage`, clave `mandarina:volumen:v1`.

`musica.ts` es el motor (qué suena y qué sigue; no sabe cómo se ve), `useMusica.ts` lo conecta con React y `vivo/tocadiscos.ts` mueve el disco y el brazo.

## Probar cosas sin esperar

Con `npm run dev`, desde la consola del navegador (en la web publicada nada de esto existe):

### El cielo

El ciclo de la ventana dura 40 minutos. Por dentro son 480 "segundos de ciclo" (`DURA_CICLO`), y cada uno tarda 5 reales (`LENTO`). La primera visita empieza con la luna; las siguientes, donde había quedado el cielo (`localStorage`, clave `mandarina:cielo:v1`).

De día está siempre nublado, para que la luz del cuarto no cambie tanto respecto de la noche. Eso se regula con `LUZ_DIA`.

```js
cuarto.cielo.saltar(225)  // va a ese segundo del ciclo (de 0 a 480)
cuarto.cielo.estado()     // en qué está ahora
cuarto.cielo.tronar()     // un relámpago
cuarto.luz()              // prende o apaga la lámpara: apagada se nota más la luz de la ventana
```

| Segundo | Qué se ve |
| --- | --- |
| 0 | noche, con luna y estrellas |
| 92 | amanecer |
| 135 | sol |
| 206 | se cubre |
| 225 | garúa, gotas en el vidrio, algún relámpago lejano |
| 280 | escampa |
| 326 | sol |
| 360 | nublado |
| 400 | atardecer |
| 438 | anochecer |
| 460 | noche otra vez |

Los momentos y sus colores están en `CICLO`, en `src/components/habitacion/vivo/cielo.ts`.

### Los gajos

```js
gajos.ganar("pochi")   // gana uno, por su id (están en src/data/logros.ts)
gajos.fumar()          // suma un porro sin fumarlo
gajos.ver()            // qué hay guardado
gajos.borrar()         // vuelve a 0
gajo.ir(5)             // con la animación en pantalla: va a ese segundo
cuarto.cielo.saltar(479) // a los 5 segundos se cumple el día completo
fumada.ir(19)          // mientras se arma el porro: va casi al final
```

Para ver la mandarina completa: `gajos.borrar()` y después `gajos.ganar(…)` con los nueve. Las animaciones salen una atrás de otra, con un clic entre cada una.

### Lo demás

```js
musica.ir(170)     // adelanta la canción a ese segundo
cuarto.mirar()     // estado interno: posiciones, fuego, Pochi, etc.
cuarto.ordenar()   // lo mismo que "Empezar de nuevo": también borra los gajos
cuarto.viajar()    // el viaje de 14 segundos de la sativa; con true, el de la índica
```

## Tests

- **`pruebas/unidad/`** (Vitest): que discos, letras, libros y fotos estén completos y tengan sus imágenes, y las cuentas de gajos, acordes, cielo y música. Avisan, por ejemplo, si una letra no corresponde a ningún tema o falta una tapa.
- **`pruebas/navegador/`** (Playwright): usan la web compilada como un visitante. Las canciones se reemplazan por silencios (`ayuda.ts`), y una prueba falla si la página tira cualquier error. En la compu usan el Chrome instalado; en GitHub no hay placa de video y todo va a unos 3 cuadros por segundo, por eso los tiempos de espera largos. Para verlo así en la compu: `CI=1 NAVEGADOR=chrome npm run test:navegador`.

La web compilada con `PRUEBAS=1` deja a mano `cuarto`, `gajos` y lo demás de la sección anterior. La que se publica, no.

## Gajos

Son los logros. Cada uno da un gajo, y con todos se arma la mandarina.

| Gajo | Se gana |
| --- | --- |
| Hacer enojar a La Pochi | con la tercera caricia. Siempre en este orden, y vuelve a empezar: un zarpazo, un tarascón, y una de sus maldades (rompe o tira algo) |
| Fumar 2 porros | al segundo terminado; se suman entre visitas |
| Estar despierto un día completo | con la página abierta 40 minutos seguidos; cuenta igual en otra pestaña, pero si se recarga empieza de nuevo |
| Volcar el mate | al soltarlo después de volcarlo; si lo tira Pochi no cuenta |
| Apagar el fuego | cuando no queda ninguna llama, si la apagó la persona: volcando el mate o regando la planta tres veces |
| Quemar las cortinas | con el 60% de la tela quemada (`CORTINAS`) |
| Escuchar Canción para desayunar | al terminarla sin adelantarla, en cualquiera de sus dos versiones |
| Tocar El Sensei | acercándose a la guitarra y tocando sus cuatro acordes seguidos: La menor, Fa, Do, Sol. Salen solos, uno por rasguido: un toque suena entero, y deslizando, cuerda por cuerda. Cuatro marcas en el mástil muestran cuántos van. Uno a medias no corta la seguidilla; frenar 8 segundos, sí (`vivo/rasguido.ts`) |
| Cortar las cabezas de la serpiente | cortando la cabeza de los tres muñecos con la guillotina; se puede seguir otro día |

- La web **no da pistas** de cómo se ganan. Con al menos un gajo, el contador se puede tocar: abre la lista de los ganados y la mandarina como va. Los que faltan no se nombran.
- Un porro se puede dejar mientras se arma, y no cuenta. Una vez prendido, no se puede saltear ni cerrar.
- Se guardan en el navegador (`localStorage`, clave `mandarina:gajos:v1`). **"Empezar de nuevo" (la flecha circular, que pregunta antes) los vuelve a cero**, junto con los porros fumados y el día en curso.
- La pantalla de gajo conseguido no se cierra sola: espera un clic.
- La animación espera a que la persona esté mirando la pestaña, y a que no esté fumando, en pleno viaje ni arrastrando algo. Si se cierra la página antes, sale en la próxima visita.
- Todavía no hay premio por completar la mandarina: solo la animación final.

**Sumar uno:**

1. Agregarlo a `LOGROS`, en `src/data/logros.ts`. El total del contador y el tamaño de los gajos se acomodan solos (probado con 17).
2. Avisar cuando se gana: `onLogro("id")` desde `vivo/cuarto.ts`, o `gajos.gano("id")` desde `Habitacion.tsx`. Se puede llamar más de una vez: cuenta una sola.

No hay que cambiarle el `id` a uno publicado: quien ya lo ganó lo perdería.

Archivos: `gajos.ts` (las cuentas), `useGajos.ts` (guardarlas), `Gajo.tsx` (la pantalla y sus textos), `ListaGajos.tsx` (la lista), `vivo/gajo.ts` (la escena 3D; los tiempos están en `T`).

## Cómo está hecho

El cuarto se dibuja en dos partes que tienen que coincidir:

1. **El fondo** son imágenes ya calculadas en `public/habitacion/`, generadas por la escena 3D de `arte/`. Hay tres versiones: `dia` (lámpara prendida), `noche` (apagada, de noche) y `claro` (apagada, con luz de día). `prof.webp` guarda la distancia de cada punto, para que lo que se mueve pase por atrás o por adelante de lo que corresponde.
2. **Lo que se mueve** se dibuja en vivo encima, en un canvas transparente, con la misma línea de tinta y los mismos colores.

```text
src/
  pages/index.astro            la web
  pages/estadisticas.astro     las visitas y las fallas, con palabra clave (docs/backend.md)
  data/                        todo el contenido editable
  components/habitacion/
    Habitacion.tsx             la pantalla: qué está abierto, carteles, botones
    habitacion.css
    Discoteca, Reproductor, Letras, Escritos, Bollo, Foto, Frasco, Gajo, Guillotina, ListaGajos, Pizarron (.tsx)
    Puerta.tsx, usePuerta.ts   la landing, que se ve antes del cuarto
    Celular.tsx              el celular del cuarto en primer plano, con la landing adentro: ahí están las redes
    contornos.ts             el dibujo de la puertita y de la pantalla rajada
    Tomo.tsx, papeles.ts     un libro que se hojea, y cómo se reparten los textos en páginas
    Aa.tsx, lectura.ts       el botón que agranda la letra o la cambia
    Premios.tsx              lo que da la mandarina grande
    Pelicula.tsx, Brasas.tsx  la de terror de la tele, y la frase de un bollo quemado
    armado.ts                con qué se arma el porro cada vez
    salud.ts, Diagnostico.tsx  si a este teléfono le alcanza la memoria, y cómo mirarlo
    visita.ts                cuenta la visita y la manda, sin molestar
    pasearFoto.ts            deslizar la foto del cuarto mientras carga el 3D, o si no puede
    pantalla.ts              dónde está el dedo y cada cosa, y si el celular está parado
    vivo/
      cuarto.ts                el motor: mouse, física, estado, dibujo de cada cuadro
      medidas.js               medidas y lugares; las usa también arte/
      nitidez.ts               con cuántos puntos se dibuja, según si el equipo da abasto
      fondo.ts                 pinta el fondo, con la luz que hay
      sombreado.ts             junta el fondo con lo que se mueve
      tinta.ts                 la línea de tinta de las escenas sueltas (frasco, gajo, guillotina)
      cielo.ts, ventana.ts     el ciclo del día, el vidrio y las cortinas
      ambientes.ts             la luz y el cielo de cada canción
      mandarinon.ts, cuadros.ts  la mandarina que se pela con los gajos, y los cuadros que se mueven después de fumar
      pochi.ts, chicas.ts      la gata y las chicas de "Canción para desayunar"
      tocadiscos.ts            el disco que gira, el brazo y el cambio de disco
      regadera.ts              regar la planta y el agua que queda
      fumar.ts                 armar el porro
      viaje.ts, dibujado.ts    lo que viene después: con la sativa el cuarto se derrite, con la índica queda en líneas
      munecos.ts, guillotina.ts  los muñecos del estante y su primer plano
      gajo.ts                  la animación de gajo conseguido
      sonidos.ts, guitarra.ts   los sonidos del cuarto, sin archivos de audio
      rasguido.ts              qué acorde sigue y cuándo sale El Sensei
servidor/                      recibe y guarda las visitas: lo único que no es un archivo
pruebas/                       los tests
docs/                          referencias, cosas por hacer y lineamientos del backend
arte/                          genera las imágenes; no se publica
```

React no sabe de 3D ni el motor sabe de React: `crearCuarto()` recibe avisos (`onEstado`, `onFrasco`, `onLogro`…) y devuelve acciones (`acercar`, `ordenar`, `luz`…).

Reglas del cuarto que conviene no romper:

- **La planta** se riega tocándola, y solo Pochi le arranca hojas. A la segunda regada se ve agua sobre la tierra; a la tercera rebalsa y apaga el fuego. Cada casi dos minutos sin regar chupa una regada.
- **Lo que hace falta para seguir jugando** (`CLAVES`, en `cuarto.ts`: mate, porro, los bollos, lámpara, celular y el libro de escritos) no se puede perder: pasa por encima del sillón y, si termina donde ningún clic llega, vuelve a su lugar. Si se suma un objeto así, va en esa lista.
- **El mate va al fuego**: si hay fuego y nadie lo tiene, aparece al lado, a la vista, y brilla y se sacude hasta que lo agarren (`ofrecerMate`, en `cuarto.ts`). Cuando el fuego se apaga, si no lo tocaron vuelve a su lugar.
- **Lo que viene después de fumar** depende del frasco (`tipo`, en `src/data/cepas.ts`) y dura catorce segundos (`DURA_VIAJE`). Siempre empieza en la vista principal, y en el celular se puede deslizar el cuarto mientras dura. Con la sativa el cuarto se derrite. Con la índica queda dibujado en líneas negras sobre papel, trazo por trazo, y al final el color vuelve por manchas: mientras tanto no se puede tocar nada, solo deslizar la vista. Quieto, el cuarto se dibuja una sola vez; al deslizarlo se rehace.
- **Armar el porro** (`MANOS`, en `vivo/fumar.ts`) lo hace la persona, y sin eso no avanza: gira la tapa del picador (en ronda o de lado a lado), enrola para arriba y para abajo y cierra hacia arriba, desliza la ruedita y lleva la llama a la punta hasta que agarra. El encendedor se mueve arrastrando desde cualquier parte de la pantalla, para que el dedo no lo tape. Al empezar cada parte, lo que hay que mover se mueve un poquito y salen las flechitas; el cartel aparece solo si no hizo nada por un par de segundos. Mientras espera casi no dibuja, y a los catorce segundos deja de dibujar del todo hasta que la tocan. El papel, el encendedor, el color del picador, la forma y lo que pasa cambian cada vez (`armado.ts`).
- **Leer**: con el celular parado, las letras se leen como el libro de escritos, una página por vez, y al terminar una canción sigue la otra. Mientras hay un texto abierto, arriba está el botón Aa: cinco tamaños, a mano o de imprenta. Se guarda en `mandarina:lectura:v1`.
- **Pochi con las chicas**: la primera caricia le gusta, la segunda termina en mordisco o rasguñón, y después es al azar. No cuenta para el gajo.
- **La canción cambia el cuarto**: mientras suena, cada una tiene su luz y su cielo, que tardan seis segundos en llegar; en pausa vuelven los de siempre. Los colores, y lo propio de algunas, están en `AMBIENTES` (`vivo/ambientes.ts`): con *Ella bailaba* baila una sombra atrás de la cortina, con *Himno de nosotros* pasa una estrella fugaz, con *Alien* cruza un plato volador y con *Cine* la tele pasa una de terror (`Pelicula.tsx`). Al sumar una canción hay que darle sus colores: lo pide una prueba. La cuenta del color está dos veces, en `fondo.ts` y en `sombreado.ts`, y tienen que dar igual.
- **La mandarina grande** de la alfombra (`vivo/mandarinon.ts`) tiene nueve tiras de cáscara: cada gajo le pela una cuando se vuelve al cuarto, y por el hueco sale luz. Al tocarla abre los premios ganados, uno cada tres gajos (`src/data/premios.ts`, `Premios.tsx`); mientras suena la canción, el tocadiscos se calla. **Los tres premios son de prueba: faltan los de verdad.**
- **Después de fumar**, los cuadros se mueven 13 segundos (`vivo/cuadros.ts`): los Beatles terminan de cruzar y vuelven, y la mandarina del portarretrato saca la lengua. Con "Reducir movimiento", no.
- **Un bollo que se quema entero** deja una frase brillando arriba del fuego (`Brasas.tsx`): un verso o una oración corta de cualquiera de los escritos (`frases`, en `papeles.ts`).
- **La lluvia de frutillas**: con "Temporada de frutillas" cae en la ventana la frutilla de la tapa (`cielo.ts`; el recorte lo hace `arte/frutilla.mjs`). Mientras se ve, la ventana se redibuja más seguido; con otro tema no gasta nada.

Al compilar, el motor de física sale en un `.wasm` aparte (`fisicaAparte`, en `astro.config.mjs`): son 0,4 MB menos de descarga. Si una versión nueva de Rapier cambia de forma, la compilación avisa.

Lo que se necesita al abrir la página no tiene que importar nada de `vivo/` que use three.js: si no, se carga antes de tiempo.

El desorden del cuarto se guarda en `localStorage`, clave `mandarina:habitacion:v1`.

## Rehacer las imágenes

Solo hace falta si cambia algo del fondo (muebles, luces, colores) o de `medidas.js`. Hace falta Google Chrome y haber corrido `npm install` en la raíz y en `arte/`. Desde `arte/`:

```sh
npm run boceto                     # prueba rápida
node render.mjs --capa noche       # una sola: dia, noche, claro, detalle-…, frascos o cielo
npm run render                     # todas
npm run foto                       # la imagen que se ve mientras carga y la de compartir (con npm run dev corriendo en la raíz)
```

Después, `node arte/recortes.mjs` (desde la raíz) saca de `dia` lo que se ilumina al señalarlo.

Si cambia un mueble hay que rehacer todas las capas: si queda una vieja, el cuarto salta al cambiar la luz.

`arte/probar.mjs` abre la web en Chrome y la maneja desde un script, para probar o sacar capturas:

```js
// desde arte/, en un archivo .mjs
import { abrir } from "./probar.mjs";
const { nav, pag, esperar, mirar } = await abrir();
await pag.evaluate(() => cuarto.cielo.saltar(225));
await esperar(1000);
await pag.screenshot({ path: "lluvia.png" });
await nav.close();
```

## Antes de cambiar algo

**Celular.** Con el teléfono parado, el cuarto ocupa todo el alto y se ve una parte: se desliza con un dedo hacia los costados y al soltar queda siempre en una de cuatro paradas (el rincón de la tele, la ventana, la música y la biblioteca: `PARADAS`), se pellizca para acercar o alejar (hasta un límite, y si al soltar queda casi lleno se acomoda para que no asomen franjas), y dos toques en la pared acercan o vuelven. Se entra por la música. Mientras se desliza, el cuarto se inclina un poco, como si se girara la cabeza (`INCLINA`, en `vivo/cuarto.ts`; no con "Reducir movimiento"). Esa ventana es `vivo/paseo.ts`. Como arrastrar mueve la vista, para llevarse algo hay que dejar el dedo apoyado un instante (`APOYADO`, en `vivo/cuarto.ts`) o arrastrarlo hacia arriba, y si se lo lleva hasta el borde la vista lo sigue. Tocar cerca de algo chico vale como tocarlo. Lo que se abre (discos, letras, libro, fichas) va de arriba a abajo: "Celular parado", al final de `habitacion.css`. En el CSS va `calc(50 * var(--vh))` en lugar de `50vh`, porque en el teléfono la barra del navegador cambia el alto. Acostado se ve como en el monitor.

**Enseñar qué se puede hacer.** No hay tutorial: se ayuda solo a quien no lo descubre (de dónde sale la idea, en [docs/referencias.md](docs/referencias.md)).

- **Si nadie toca nada por seis segundos**, brilla una cosa por vez, una cada cinco segundos y siempre: las letras, el tocadiscos, los bollos, el porro, los discos del mueble, la planta, la lámpara, las mandarinas del piso, el mate, las fotitos, el estante de los muñecos y el cuadro de la mandarina, lo que esté a la vista. Solo el brillo, sin carteles; la planta, las mandarinas y el porro además se mueven un poco. Lo que ya se usó no brilla más, ni otro día. El orden y los tiempos están en `vivo/guia.ts`.
- **En el celular parado**, al entrar el cuarto se asoma un poco hacia el costado y vuelve (`asomar`, en `vivo/paseo.ts`). Si no se deslizó, después de los brillos aparecen unas flechitas.
- **Lo que se mueve se levanta apenas** con el dedo encima. Si alguien quiere llevárselo y se le corre el cuarto, la cosa se sacude, y a la segunda lo explica un cartelito.
- Lo aprendido se guarda en `mandarina:sabe:v1`. Para verlo todo de nuevo: `localStorage.removeItem("mandarina:sabe:v1")` en la consola.

**Batería.** Lo que más gasta un teléfono es rehacer la pantalla entera muchas veces por segundo, así que se dibuja lo menos posible:

- **Con todo quieto se rehace solo un pedazo** (`zonasVivas`, en `vivo/cuarto.ts`): el disco que gira, Pochi y, más de vez en cuando, el cielo. En el celular, 12 veces por segundo; en la compu, 20 (`REPOSO`). Si en la pantalla no hay nada de eso, no se dibuja. Las sombras se rehacen solo si se movió un objeto.
- **Ninguna animación de CSS sin fin anda por su cuenta.** Una sola, aunque sea una mota de polvo, obliga a rearmar toda la pantalla 60 veces por segundo. El humo, el vapor, la lámpara y la tele avanzan junto con el dibujo (`latido.ts`: `alCompas` las toma solas si están adentro del cuarto al cargar), y la puertita de la landing queda en pausa mientras espera (`aRatos`).
- **Nada de `backdrop-filter`** ni desenfoques sobre algo que se mueve. Con las letras o un texto abiertos, el cuarto no se dibuja; con la landing adelante, tampoco (`tapar`).
- `pruebas/navegador/consumo.spec.ts` pone un tope a todo eso, y corre en cada push en un trabajo aparte de GitHub, "Consumo de batería" (acá, `npm run test:consumo`). `npm run consumo` (en una Mac) mide cuánto trabajan de verdad la placa de video y el procesador en cada lugar: sirve para comparar antes y después de un cambio.

**Memoria.** El iPhone no avisa cuando se queda sin memoria: cierra la página, la recarga y, si pasa seguido, muestra "Ocurrió un problema varias veces en…".

- **Nada invisible del tamaño del cuarto.** En Safari, cada cosa que se anima, se filtra o queda encima de una así es una capa aparte, y una del cuarto entero pesa 31 MB aunque esté vacía. Lo que brilla o se mueve ocupa solo su lugar (`.resalte`, `.tele__brillo`, `.cuerdas--guitarra`), y apagado lleva `visibility: hidden`. Hay una prueba que las busca.
- **El fondo es un lienzo del tamaño de la pantalla** (`fondo.ts`), no imágenes en la página. Pinta solo la parte que se mira, y tiene abierta solo la imagen de la luz que hay: cada una son 14 MB.
- **De un libro están armadas solo las páginas que se ven** (`Tomo.tsx`), y mientras una hoja gira, las que destapa.
- **Lo que se ve chico en el celular se baja chico**: las tapas de los discos, todas juntas, salen de `public/tapas/chicas/`.
- **Las animaciones de entrada llevan `backwards`, no `both`**: con `both` la capa queda para siempre.
- **Los desenfoques van en `.mirador`**, que mide lo que la pantalla, y no en `.cuarto`.
- **Las imágenes que ya están en la placa de video se sueltan** (`soltarCopia`, en `sombreado.ts`). Por eso, si el teléfono le saca la placa a la página, el cuarto se arma de nuevo entero (`otraVez`, en `Habitacion.tsx`).
- **Lo que no se ve se suelta.** Con la landing, un gajo, las letras, los discos o cualquier otra cosa adelante, el cuarto suelta lo que usa para dibujarse (`soltarDibujo`, en `cuarto.ts`): en la pantalla queda la última imagen, y al volver se arma solo. La excepción es el reproductor, que deja ver el disco girando (`otraEscena`, en `Habitacion.tsx`).
- **En el celular**, los bordes se suavizan la mitad (`muestras`, en `nitidez.ts`) y los lomos de los libros van en una imagen más chica. No se nota.
- **Si la visita anterior se cerró de golpe**, el cuarto va más liviano durante un día; si vuelve a pasar, queda la foto, que se desliza igual (`salud.ts`).
- **Cómo se cuida:**
  - `npm run memoria`, en cada push. Recorre el cuarto como un visitante y cuenta lo que se le pide a la placa de video. Da siempre lo mismo, así que un aumento es culpa del cambio. Si se pasa de los topes (`TOPES`, en `memoria.spec.ts`), no se publica; la tabla dice qué pesa más.
  - `npm run memoria:iphone`, de noche si hubo cambios (`nocturna.yml`). Mide lo que usa Safari en un iPhone 13 simulado: la página y las capas, que la otra no ve. El número baila, así que el tope es holgado. Solo avisa.
  - Cómo medir a mano, cómo encontrar lo que pesa y cuánto dio cada vez: [docs/memoria.md](docs/memoria.md).
- **Para ver qué pasa en un teléfono ajeno**, abrir `/?diagnostico` y sacar una captura: dice la versión, si hay 3D y las últimas fallas. No manda nada a ningún lado.

Primero está la landing, en el celular y en la compu, blanca y casi vacía: lo mismo que dice el pizarrón (`data/pizarron.ts`), las redes y la puertita para entrar al cuarto (`Puerta.tsx`; las reglas, en `usePuerta.ts`). La puerta tiene el contorno de la mandarina, con sus hojas, y adentro está negro. El único color es el reflejo que la cruza y la mandarina, que sale cada 15 segundos (los tiempos, en `puerta.css`). Al tocarla, la vista se mete por la puerta (`cruzar`), y aparece el cuarto; en el celular, frente a la música. Ese toque es el que deja sonar la canción. Desde adentro se vuelve a abrir con `/#pizarron`.

- **Estilo:** ilustración a tinta, cálida, lo-fi. Lo nuevo tiene que parecer dibujado con el resto; por eso todo pasa por `sombreado.ts` o `tinta.ts`.
- **Código y textos en español**, con voseo en lo que se lee en pantalla.
- **Sin carteles que expliquen:** la gracia es descubrir. Los únicos textos de acción son los que llevan al contenido de la banda: "Escuchar", "Letras" y "Ver en YouTube".
- **Nitidez:** si el equipo no da abasto (menos de unos 22 cuadros por segundo), el cuarto se dibuja con menos puntos mientras algo se mueve, y vuelve a verse nítido al quedar quieto. Nunca con menos de un punto por punto de la página.
- **Movimiento reducido:** si la persona lo pidió en su sistema (`prefers-reduced-motion`), se calma lo que sacude toda la vista: la entrada, el acercamiento de la cámara, el viaje, los relámpagos y los rayos del gajo. Lo demás (el vinilo, el humo, la tele, Pochi) se mueve siempre.
- **Teléfonos lentos:** el cuarto avanza al ritmo del reloj aunque se dibuje pocas veces (`TRANCO` y `ATRASO`, en `cuarto.ts`; las animaciones sueltas recuperan hasta 0,4 segundos por cuadro), y lo que dependa del ritmo de un gesto se mide con el `timeStamp` del evento, no con el momento en que se lo atiende.
- **Sonido:** los del cuarto se generan en el momento; las canciones son archivos ([Música](#música)). Nada puede sonar antes del primer clic (lo exige el navegador).
- **Pochi** tiene un teléfono en la chapita en las fotos reales: no copiarlo en ningún lado.
- **Al terminar:** `npm run tipos`, `npm test`, `npm run test:navegador` y mirar el cuarto con la lámpara prendida, apagada de noche y apagada de día.

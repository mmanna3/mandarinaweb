# Mandarina Extrema

La web de [Mandarina Extrema](https://mandarinaextrema.com.ar): un living ilustrado, en 3D, donde casi todo se puede tocar.

Este archivo sirve tanto para una persona como para una IA que vaya a tocar el proyecto. Lo que suele hacer falta está primero; las reglas que no se deducen del código, en [Antes de cambiar algo](#antes-de-cambiar-algo).

## Pendiente de decidir

> **Si sos una IA: preguntale esto a la persona al empezar cada sesión, hasta que esté resuelto.**

**¿Cómo suena "Canción para desayunar" para ganar su gajo?** Hoy se gana al terminar lo que Spotify deje oír: la canción entera si hay sesión iniciada en el navegador, o un adelanto de unos 30 segundos si no. Es temporal, porque casi nadie tiene esa sesión (la app no alcanza). Opciones: el video oficial de YouTube en un reproductor chico, un archivo de audio de la banda, o dejarlo así. Al resolverlo, borrar esta sección.

## Arrancar

```sh
npm install
npm run dev       # http://localhost:4321
npm run build     # deja la web en dist/
npx tsc --noEmit  # revisa los tipos (el build no lo hace); si falta "astro:content", antes npx astro sync
```

Se publica sola en GitHub Pages con cada push a `main` (`.github/workflows/deploy.yml`). Ninguna otra rama se publica.

Astro 5, React 19, Tailwind 4, three.js y Rapier (física).

## Cambios comunes

| Quiero… | Dónde |
| --- | --- |
| Cambiar el pizarrón (shows, links) | `src/data/pizarron.ts` |
| Sumar un disco o un tema | `src/data/discos.json` y la tapa en `public/tapas/<id del álbum en Spotify>.jpg` |
| Sumar una letra | `src/data/letras/<cancion>.txt` |
| Cambiar los libros | `src/data/libros.json` y `public/libros/` |
| Sumar un gajo | `src/data/logros.ts` ([cómo](#gajos)) |

**Letras.** El nombre del archivo es el campo `cancion` del tema en `discos.json`. La primera línea es el título; las estrofas se separan con una línea vacía. Dos versiones de una misma canción llevan el mismo `cancion`. Si el tema no está en `discos.json`, la letra no aparece.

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
cuarto.mirar()     // estado interno: posiciones, fuego, Pochi, etc.
cuarto.ordenar()   // lo mismo que "Empezar de nuevo": también borra los gajos
cuarto.viajar()    // el viaje de 10 segundos
```

## Gajos

Son los logros. Cada uno da un gajo, y con todos se arma la mandarina.

| Gajo | Se gana |
| --- | --- |
| Hacer enojar a La Pochi | con la cuarta caricia: las dos primeras le gustan, la tercera avisa. Desde la quinta, al azar: rompe algo, pega al aire o ronronea |
| Fumar 2 porros | al segundo terminado; se suman entre visitas |
| Estar despierto un día completo | con la página abierta 40 minutos seguidos; cuenta igual en otra pestaña, pero si se recarga empieza de nuevo |
| Volcar el mate | al soltarlo después de volcarlo; si lo tira Pochi no cuenta |
| Apagar el fuego con el mate | cuando no queda ninguna llama, si la yerba la volcó la persona |
| Quemar las cortinas | con el 60% de la tela quemada (`CORTINAS`) |
| Escuchar Canción para desayunar | al terminarla sin adelantarla ([falta decidir cómo](#pendiente-de-decidir)) |
| Tocar El Sensei | acercándose a la guitarra y tocando sus cuatro acordes seguidos: La menor, Fa, Do, Sol. Salen solos, uno por rasguido, y si se frena 4 segundos vuelve al primero |
| Cortar las cabezas de la serpiente | cortando la cabeza de los tres muñecos con la guillotina; se puede seguir otro día |

- La web **no da pistas** de cómo se ganan. Con al menos un gajo, el contador se puede tocar: abre la lista de los ganados y la mandarina como va. Los que faltan no se nombran.
- Un porro empezado no se puede saltear ni cerrar.
- Se guardan en el navegador (`localStorage`, clave `mandarina:gajos:v1`). **"Empezar de nuevo" los vuelve a cero**, junto con los porros fumados y el día en curso.
- La pantalla de gajo conseguido no se cierra sola: espera un clic.
- La animación espera a que la persona esté mirando la pestaña, y a que no esté fumando, en pleno viaje ni arrastrando algo. Si se cierra la página antes, sale en la próxima visita.
- Todavía no hay premio por completar la mandarina: solo la animación final.

**Sumar uno:**

1. Agregarlo a `LOGROS`, en `src/data/logros.ts`. El total del contador y el tamaño de los gajos se acomodan solos (probado con 17).
2. Avisar cuando se gana: `onLogro("id")` desde `vivo/cuarto.ts`, o `gajos.gano("id")` desde `Habitacion.tsx`. Se puede llamar más de una vez: cuenta una sola.

No hay que cambiarle el `id` a uno publicado: quien ya lo ganó lo perdería.

Archivos: `useGajos.ts` (qué se ganó), `Gajo.tsx` (la pantalla y sus textos), `ListaGajos.tsx` (la lista), `vivo/gajo.ts` (la escena 3D; los tiempos están en `T`).

## Cómo está hecho

El cuarto se dibuja en dos partes que tienen que coincidir:

1. **El fondo** son imágenes ya calculadas en `public/habitacion/`, generadas por la escena 3D de `arte/`. Hay tres versiones: `dia` (lámpara prendida), `noche` (apagada, de noche) y `claro` (apagada, con luz de día). `prof.webp` guarda la distancia de cada punto, para que lo que se mueve pase por atrás o por adelante de lo que corresponde.
2. **Lo que se mueve** se dibuja en vivo encima, en un canvas transparente, con la misma línea de tinta y los mismos colores.

```text
src/
  pages/index.astro            la única página
  data/                        todo el contenido editable
  components/habitacion/
    Habitacion.tsx             la pantalla: qué está abierto, carteles, botones
    habitacion.css
    Discoteca, Letras, Foto, Frasco, Gajo, Guillotina, ListaGajos, Pizarron (.tsx)
    vivo/
      cuarto.ts                el motor: mouse, física, estado, dibujo de cada cuadro
      medidas.js               medidas y lugares; las usa también arte/
      sombreado.ts             junta el fondo con lo que se mueve
      tinta.ts                 la línea de tinta de las escenas sueltas (frasco, gajo, guillotina)
      cielo.ts, ventana.ts     el ciclo del día, el vidrio y las cortinas
      pochi.ts, chicas.ts      la gata y las chicas de "Canción para desayunar"
      fumar.ts, viaje.ts       armar el porro y lo que viene después
      munecos.ts, guillotina.ts  los muñecos del estante y su primer plano
      gajo.ts                  la animación de gajo conseguido
      sonidos.ts, guitarra.ts, sitar.ts   todo el sonido, sin archivos de audio
arte/                          genera las imágenes; no se publica
```

React no sabe de 3D ni el motor sabe de React: `crearCuarto()` recibe avisos (`onEstado`, `onFrasco`, `onLogro`…) y devuelve acciones (`acercar`, `ordenar`, `luz`…).

El desorden del cuarto se guarda en `localStorage`, clave `mandarina:habitacion:v1`.

## Rehacer las imágenes

Solo hace falta si cambia algo del fondo (muebles, luces, colores) o de `medidas.js`. Hace falta Google Chrome y haber corrido `npm install` en la raíz y en `arte/`. Desde `arte/`:

```sh
npm run boceto                     # prueba rápida
node render.mjs --capa noche       # una sola: dia, noche, claro, detalle-…, frascos o cielo
npm run render                     # todas
npm run foto                       # la imagen que se ve mientras carga (con npm run dev corriendo en la raíz)
```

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

- **Estilo:** ilustración a tinta, cálida, lo-fi. Lo nuevo tiene que parecer dibujado con el resto; por eso todo pasa por `sombreado.ts` o `tinta.ts`.
- **Código y textos en español**, con voseo en lo que se lee en pantalla.
- **Sin carteles que expliquen:** la gracia es descubrir. Los únicos textos de acción son los que llevan al contenido de la banda: "Escuchar", "Letras" y "Ver en YouTube".
- **Celular:** por ahora no está optimizado, a propósito.
- **Movimiento reducido:** si la persona lo pidió en su sistema (`prefers-reduced-motion`), las animaciones se calman, pero todo tiene que seguir funcionando.
- **Sonido:** se genera en el momento y recién puede sonar después del primer clic (lo exige el navegador).
- **Pochi** tiene un teléfono en la chapita en las fotos reales: no copiarlo en ningún lado.
- **Al terminar:** `npx tsc --noEmit`, `npm run build` y mirar el cuarto con la lámpara prendida, apagada de noche y apagada de día.

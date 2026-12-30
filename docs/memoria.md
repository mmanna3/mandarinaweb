# La memoria: cómo se mide y cuánto da

El iPhone cierra la página cuando se queda sin memoria, y no avisa. Esto es RAM, no lo que se baja: entrar al cuarto baja unos 7 MB sin comprimir, más la canción. Las reglas para no volver a subirla están en "Memoria", en el [README](../README.md#antes-de-cambiar-algo).

## Qué se mide

| Parte | Qué es | Con qué se mira |
|---|---|---|
| **Placa** | Texturas, mallas y superficies de dibujo del 3D | `npm run memoria` |
| **Capas** | Cada pedazo de página que Safari guarda ya dibujado | `npm run memoria:iphone` |
| **Página** | El programa, el motor de física, los sonidos y el propio Safari | `npm run memoria:iphone` |

Una capa pesa ancho × alto × 4 bytes, en puntos de la pantalla (en un iPhone 13, 3 × 3 por cada punto de la página):

- Una pantalla entera: 9,8 MB. El cuarto entero, que en el celular mide más de tres pantallas: 31 MB.
- Una imagen de 2560 × 1440 abierta: 14,7 MB, aunque el archivo pese 300 KB.
- Safari con una página vacía: unos 46 MB.

## Cómo se mide

```sh
npm run memoria                       # cuenta lo que se le pide a la placa; da siempre lo mismo
npm run memoria:iphone                # Safari en un iPhone 13 simulado; hace falta una Mac con Xcode
npm run memoria:iphone -- --capas     # además, qué capas pesan más en cada momento
```

Para comparar con otra versión, compilarla con `PRUEBAS=1 npx astro build --outDir CARPETA` y correr `node pruebas/memoria-iphone.mjs CARPETA`.

La placa y las capas dan casi igual siempre. La página baila unos 40 MB. En el simulador, las texturas las guarda otro programa, así que la "placa" de `memoria:iphone` **no** las incluye: el total de un teléfono de verdad es más alto. Sirve para comparar, no para saber cuánto usa un iPhone.

### Encontrar qué pesa

Con el simulador abierto y la página en el momento que interesa:

```sh
python3 pruebas/capas.py              # cada capa: cuánto pesa, de quién es y por qué existe
python3 pruebas/capas.py booted --quien ".cuarto__camara > *" cuarto__camara
```

Lo segundo muestra los elementos de a uno y dice cuál hace pesar a esa capa. Sirve cuando una capa grande parece vacía: siempre hay algo chico, a veces invisible, que la obliga a existir. La página tiene que ser una de pruebas: esconde cosas mientras mira.

### Trampas

- **`footprint` engaña con las capas.** Su renglón `IOSurface` muestra las que el sistema ya puede tirar. Las que están en uso se ven con `vmmap PID`: las regiones `IOSurface` con `PURGE=N`, del proceso `WebKit.GPU`.
- **El peso que da el inspector** es ancho × alto. En un lienzo que la página estira, da el tamaño estirado.
- **Chrome no sirve para las capas**: arma otras.

## Qué hace que Safari guarde de más

Todo esto pasó en el cuarto:

- **`opacity: 0` no alcanza.** Un dibujo transparente del tamaño del cuarto hace guardar el cuarto entero. Apagado va con `visibility: hidden`; un botón que pierde así su texto necesita `aria-label`.
- **Un elemento chico sin capa propia, lejos de la vista**, estira la capa de su contenedor. Con `will-change: transform` guarda solo lo suyo (`.titulo-cuaderno`, `.pizarron`, `.controles`). Ojo: pasa a tapar como un bloque, también para el dedo.
- **`animation-fill-mode: both`** deja la capa para siempre. Va `backwards`.
- **Un degradé grande y borroso** se dibuja en 128 puntos y se estira con `scale` (`.brillo-lampara`): de 12 MB a casi nada.
- **Un fondo que ya pone otro**: `.habitacion` repetía el color de la página y costaba 9,8 MB.
- **Una imagen que ya está en la placa** sigue ocupando lugar en la página hasta que se la suelta (`soltarCopia`).
- **Cuando varias cosas dejan de animarse, Safari las junta en una capa** y puede cortar las sombras de `filter`. Se arregla haciéndola pintar de nuevo (`repintar`, en `.hojas`).
- **Dos escenas 3D a la vez**: con algo adelante, el cuarto no se vuelve a dibujar aunque algo lo despierte (`suelto`, en `cuarto.ts`).

## Cuánto dio

iPhone 13 simulado, iOS 26.5, 30 de diciembre de 2026, en MB. "Antes" es la versión `a272d72`.

| Momento | Total antes | Total después | Capas antes | Capas después |
|---|---:|---:|---:|---:|
| La landing | 349 | 274 | 99 | 46 |
| El cuarto | 380 | 298 | 124 | 56 |
| La ventana, con Pochi | 372 | 289 | 108 | 50 |
| Las letras | 402 | 306 | 132 | 49 |
| **Una letra abierta** | **599** | **340** | **323** | **81** |
| El tocadiscos, de cerca | 448 | 355 | 143 | 92 |
| Todas las tapas | 467 | 356 | 144 | 102 |
| Un disco | 467 | 344 | 166 | 89 |
| Un gajo | 436 | 378 | 147 | 105 |

Lo que se le pide a la placa (`npm run memoria`):

| Momento | Antes | Después |
|---|---:|---:|
| La landing | 50 | 35 |
| Con las letras abiertas | no se soltaba | 46 |
| Lo más de todo el paseo | 130 | 104 |

El consumo de batería (`npm run consumo`) no cambió.

De lo que queda, unos 170 MB son de la página: el programa, la física y Safari. Hasta ahí llega lo fácil. Lo próximo sería el pico al cargar, que pasa los 300 MB por un momento, y el suavizado de bordes del 3D (26 MB).

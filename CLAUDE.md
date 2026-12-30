# Mandarina Extrema

La web de la banda: un living ilustrado en 3D donde casi todo se puede tocar. El [README](README.md) explica cómo está hecho, dónde se cambia cada cosa y las reglas de cada objeto: leé la parte que toque antes de editar. Acá va lo que hay que saber siempre.

## Para qué es

- Primero, conocer la intimidad del proyecto: canciones, letras, escritos, dibujos. Los juegos (gajos) son para entretenerse en el camino.
- Cada contenido nuevo vive en un objeto del cuarto, para descubrirlo. Sin menús ni carteles que expliquen.
- La música suena con audio propio, dentro del cuarto. Sin reproductores embebidos ni inicio de sesión.
- Poca carga visual. Nada de sonidos agudos o invasivos.

## Cómo trabajar

- Hablar y escribir todo en español rioplatense: la web, el código, los commits y los documentos.
- Idea abierta ("¿cómo podríamos…?"): plantear opciones en multiple choice antes de programar. Pedido concreto: hacerlo directo.
- Se trabaja en `main`, sin ramas, salvo que se pida otra cosa.
- **Un push a `main` publica la web** si pasan las pruebas rápidas (tipos, lógica y memoria); las largas avisan después. Commit y push, solo cuando se pide.
- El repositorio es público: ningún dato personal, y nada de `masters/`, que son los audios originales.

## No tocar sin que lo pidan

- El formato del libro de escritos, sobre todo en el celular. El botón Aa puede agrandarlo; el tamaño de siempre queda como está.
- El efecto del bollo de papel al desarrugarse.
- Pochi, al tocarla, hace siempre lo mismo y en este orden: zarpazo, tarascón y tirar algo. No ronronea ni cierra los ojos.

## Batería y rendimiento

- Quieto, el cuarto casi no dibuja: solo se rehace la zona que cambia (`zonasVivas`, en `vivo/cuarto.ts`). Devolver `mueve = true` redibuja todo; usarlo solo mientras algo se mueve de verdad.
- Nada de animaciones CSS sin fin, `backdrop-filter`, ni `:has()` sobre el cuarto.
- Nada invisible del tamaño del cuarto: en el iPhone cada capa entera son 31 MB, y sin memoria Safari cierra la página ("Memoria", en el README). Cómo medirlo, qué pesa y cuánto dio cada vez: [docs/memoria.md](docs/memoria.md); leerlo antes de tocar capas, imágenes o algo que tape el cuarto.
- Si se suma una imagen, una escena 3D o algo que tape el cuarto, correr `npm run memoria`: si se pasa del tope, no se publica.
- Si se suma algo que se mueve solo, medirlo con `npm run consumo` antes y después.

## Probar antes de dar algo por terminado

```sh
npm run tipos
npm test                  # medio segundo
npm run test:navegador    # unos 5 minutos; correrlo de fondo
```

- Para una sola prueba: `npx playwright test -g "parte del nombre"`.
- Mirarlo siempre en la compu y con el celular parado (390 × 760). La mayoría entra desde el celular.
- **El iPhone usa WebKit, también en Chrome**, y ahí fallan cosas que en Chrome de escritorio andan: caras 3D encimadas, símbolos que salen como emoji, audio que espera un toque. Lo visual delicado se revisa en el simulador de iPhone.
- Un error arreglado se queda con su prueba.
- Con `npm run dev` hay atajos en la consola (`cuarto`, `gajos`, `musica`, `fumada`): están en el README.
- Después de publicar, revisar https://mandarinaextrema.com.ar y que los tests de GitHub hayan pasado.

## Código

- React no sabe de 3D y el motor no sabe de React: se hablan por los avisos y acciones de `crearCuarto()`.
- Nombres y comentarios en español. Comentar el porqué, corto.
- Sin código muerto. Si cambia una regla del cuarto, actualizar el README en el mismo commit.
- En el CSS, `calc(50 * var(--vh))` en lugar de `50vh`.

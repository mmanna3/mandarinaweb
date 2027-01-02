# Backend: lineamientos

Lo decidido el 1/1/2027. Está programada la primera parte: fallas, visitas, dispositivos, lugares y quién vuelve. Falta lo que la gente hace en el cuarto.

| Dónde | Qué |
|---|---|
| `src/components/habitacion/visita.ts` | junta el resumen y lo manda |
| `servidor/index.ts` | lo recibe, y comprueba la palabra clave |
| `servidor/visita.ts` | revisa lo que llega y reconoce el aparato |
| `servidor/base.ts` | las tablas (se arman solas) y las consultas |
| `src/pages/estadisticas.astro`, `src/components/estadisticas/` | la página |
| `wrangler.jsonc` | lo que Cloudflare publica |

## Para qué

1. **Fallas.** Saber cuándo a alguien se le cierra la página o no le arranca el 3D. Es la única forma de enterarse de lo que pasa en teléfonos reales.
2. **Estadísticas.** Cuántas veces se abrió la web, en qué tipos de dispositivo y qué hizo la gente adentro.

## Reglas

- **El cuarto va primero.** Las estadísticas nunca compiten por la red con la música ni con las imágenes, ni demoran un cuadro.
- **Pocos envíos y chicos.** Todo se junta en memoria y sale en resúmenes, nunca toque por toque.
- **Si falla, no pasa nada.** Sin reintentos insistentes ni mensajes. Sin conexión o con el backend caído, la web anda igual.
- **Sin datos personales.** Ni nombre, ni mail, ni dirección IP, ni el navegador completo. Lo único que une dos visitas es un código al azar guardado en el navegador (ver "Quién vuelve").
- **Nada de terceros.** Ni Google Analytics ni parecidos.
- **El repositorio es público:** las claves van en la configuración del servicio, nunca acá.

## Qué se manda

Un resumen, no una lista de cada toque. Como meta, menos de 1 KB.

| Dato | Ejemplo |
|---|---|
| Versión de la web | fecha de compilación |
| Dispositivo | celular o compu; iOS 18, Android 15; navegador |
| Pantalla | ancho, alto y densidad, redondeados |
| Cómo anduvo | 3D completo, liviano o solo la foto; cuánto tardó en cargar |
| Cuánto duró | en tramos: menos de 1 minuto, de 1 a 5, más de 5 |
| Música | qué canciones empezó, terminó o salteó; qué discos abrió |
| Letras y escritos | qué letras, textos y dibujos abrió; si salió hacia YouTube |
| Cuarto y gajos | qué objetos tocó; qué gajos empezó y ganó |
| Lugar | país, provincia y ciudad, estimados por Cloudflare al recibir; la IP no se guarda. La ciudad es aproximada, sobre todo con datos móviles |
| Fallas | qué pasó y en qué momento (cuarto, gajo, letras) |

`salud.ts` ya detecta los cierres bruscos y guarda las últimas fallas en el teléfono: el aviso sale de ahí.

## Cuándo se manda

- **Siempre, al ocultarse la página** (`visibilitychange`), con `navigator.sendBeacon`: cambiar de aplicación, bloquear el teléfono o irse. En el celular el aviso de cierre muchas veces no llega; este es el más confiable. `pagehide` queda de respaldo.
- **Además, en momentos clave**: al entrar al cuarto, al terminar una canción y al ganar un gajo, con un mínimo de 30 segundos entre uno y otro. Si la página se corta de golpe, se pierde muy poco.
- **Sin contar doble.** Cada envío lleva el resumen completo hasta ahí, un número de visita y un orden. El backend se queda con el de orden más alto, aunque lleguen cruzados.
- **Una pestaña que queda abierta** no es una visita eterna: si vuelve después de 30 minutos oculta y sin música, empieza otra.
- Una falla brusca queda anotada y sale con la visita siguiente.

## Quién vuelve

- Un código al azar en una cookie propia, que pone el Worker (`HttpOnly`, `Secure`, `SameSite=Lax`) y renueva en cada visita por 400 días, el máximo habitual de los navegadores.
- Tiene que ponerla el servidor: lo que guarda la propia página, Safari lo puede borrar tras 7 días de uso sin entrar a la web. Comprobarlo en un iPhone.
- No es un hash del dispositivo y la conexión: confunde equipos iguales y cambia con la red.
- Cuenta navegadores, no personas: el celular y la compu de alguien son dos, y quien borra los datos o entra en modo privado parece nuevo.

## La página /estadisticas

- Se entra con una palabra clave. La comprueba el Worker, que no entrega ningún dato sin ella y limita los intentos. Vive como secreto en Cloudflare, **nunca en este repositorio**.
- Sin enlaces desde la web y con `noindex`.
- Totales por día: música, letras y escritos, objetos, gajos, dispositivos, lugares, si vuelven y fallas.
- "No contar mis visitas desde acá" deja de contar ese navegador: para la banda.
- "Volvieron otro día" no cuenta a quien recarga la página. Cada recarga sí es una visita.
- "Descargar esta página" baja lo que se está viendo en un solo archivo, que se abre sin conexión. "Descargar la planilla completa" baja un CSV con todas las visitas y las fallas.
- "Siempre" muestra todo; con más de 120 días, las barras van por mes.
- Historial por visitante: cada navegador con un apodo ("Visitante 27"), cuántas veces vino, cuándo, desde qué ciudad, con qué teléfono y qué hizo. El código de la cookie no se muestra.

## Con qué

Un Worker de Cloudflare con una base D1: el dominio ya está ahí y no suma otro proveedor. El plan gratis publica 100.000 pedidos y 100.000 filas escritas por día; revisarlo al empezar.

Del lado del backend:

- Una sola dirección que recibe el resumen, en el mismo dominio.
- Rechaza lo que venga de otro sitio, pese demasiado o no tenga la forma esperada, y limita cuántos envíos acepta.
- No borra nada. Cada visita ocupa menos de 1 KB y la base gratis es de 500 MB: entran cientos de miles.

## Mensajes de quienes visitan (más adelante)

Comentarios y recomendaciones de libros o discos irán en **otra base**, `mandarina-mensajes`, con el mismo Worker. Las estadísticas son muchas y se pueden perder; los mensajes son pocos y hay que cuidarlos. Separadas, limpiar o restaurar una no toca la otra. Cada mensaje puede llevar el número de visitante, para saber de quién vino.

## Ponerlo en marcha

Una sola vez, en el panel de Cloudflare. **Sin el paso 1 la publicación falla** (la web queda como estaba):

1. Storage & Databases → D1 → Create: `mandarina-estadisticas`. Su *Database ID* va en `wrangler.jsonc`; no es secreto. **Hecho.**
2. Workers & Pages → mandarinaweb → Settings → Build: el comando de compilación tiene que ser `npm run build` y el de publicación `npx wrangler deploy`. Si al publicar se queja de permisos, sumarle *D1: Edit* al token de esa pantalla.
3. Publicar. Después, en Settings → Variables and Secrets, sumar un *Secret* `CLAVE` con la palabra para entrar. **Hecho.**

Para cambiar la palabra, se edita ese secreto: a quien ya había entrado se le vuelve a pedir.

## Probarlo en la compu

Con `CLAVE="la que sea"` en un archivo `.dev.vars` (git lo ignora):

```sh
npm run build && npx wrangler dev   # la web con su servidor y una base local, en http://localhost:8787
```

Con `npm run dev` y en las pruebas no se cuenta nada, salvo con `/?contar`. Un Chrome sin ventana a veces pierde el envío al irse; uno común, no.

## Por definir

- Si las fallas avisan al momento o alcanza con mirarlas cada tanto.

## Orden

1. Fallas, visitas y dispositivos. **Hecho.**
2. Música, letras y escritos, cuarto y gajos. De paso, el envío al terminar una canción y al ganar un gajo.

Cada paso se mide con `npm run memoria` antes y después: no tiene que notarse.

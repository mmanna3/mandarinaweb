# Backend: lineamientos

Todavía no hay nada programado. Esto es lo que tiene que cumplir cuando se haga.

## Para qué

1. **Fallas.** Saber cuándo a alguien se le cierra la página o no le arranca el 3D. Es la única forma de enterarse de lo que pasa en teléfonos reales.
2. **Estadísticas.** Cuántas veces se abrió la web, en qué tipos de dispositivo y qué hizo la gente adentro.

## Reglas

- **El cuarto va primero.** Las estadísticas nunca compiten por la red con la música ni con las imágenes, ni demoran un cuadro.
- **Un solo envío por visita, siempre que se pueda.** Todo se junta en memoria y sale junto al final.
- **Si falla, no pasa nada.** Sin reintentos insistentes ni mensajes. Sin conexión o con el backend caído, la web anda igual.
- **Anónimo.** Sin cookies, sin identificar a nadie, sin guardar la dirección IP ni el navegador completo. No se sabe si dos visitas son de la misma persona: se cuentan visitas, no personas.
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
| Qué hizo | cuántas veces abrió letras, discos, escritos; qué canciones escuchó; qué gajos ganó |
| Fallas | qué pasó y en qué momento (cuarto, gajo, letras) |

`salud.ts` ya detecta los cierres bruscos y guarda las últimas fallas en el teléfono: el aviso sale de ahí.

## Cuándo se manda

- Al irse o al pasar a otra aplicación (`visibilitychange`), con `navigator.sendBeacon`: el navegador lo manda por su cuenta y no demora la salida.
- En el celular se puede ir y volver varias veces. Cada envío lleva el resumen completo hasta ahí y un número al azar de esa visita, que no se guarda en el teléfono: el backend se queda con el último.
- Si la página se cierra de golpe, no llega a avisar. La falla queda anotada y sale con el envío de la visita siguiente.

## Con qué

A decidir. La opción natural es un Worker de Cloudflare con una base D1: el dominio ya está ahí y no suma otro proveedor. Antes de elegir, revisar los límites y precios del momento.

Del lado del backend:

- Una sola dirección que recibe el resumen, en el mismo dominio.
- Rechaza lo que venga de otro sitio, pese demasiado o no tenga la forma esperada, y limita cuántos envíos acepta.
- Guarda totales por día. Los resúmenes sueltos se borran a los 90 días.

## Por definir

- Dónde se miran los números: una página privada o un resumen por mail.
- Si conviene avisar en la landing que se cuentan visitas anónimas, y qué pide la ley.
- Si las fallas avisan al momento o alcanza con mirarlas cada tanto.

## Orden

1. El aviso de fallas.
2. Visitas y dispositivos.
3. Qué hace la gente en el cuarto.

Cada paso se mide con `npm run memoria` antes y después: no tiene que notarse.

/** Dónde está el dedo o el mouse. */
export const punto = (e: { clientX: number; clientY: number }): [number, number] => [e.clientX, e.clientY];

/** Dónde está un elemento y cuánto mide. */
export const caja = (el: Element) => { const { left, top, width, height } = el.getBoundingClientRect(); return { x: left, y: top, ancho: width, alto: height }; };

/** El tamaño de la página. */
export const tamanio = () => { const h = document.querySelector<HTMLElement>(".habitacion")!; return [h.offsetWidth, h.offsetHeight]; };

/** El celular parado: del cuarto se ve una parte, y lo que se abre va de arriba a abajo. Lo mismo que en "Celular parado", en habitacion.css. */
export const parada = () => matchMedia("(orientation: portrait) and (max-width: 600px)").matches;

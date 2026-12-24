// En el celular parado, la página entera se dibuja girada un cuarto de vuelta (ver "Celular" en habitacion.css): así entra
// el cuarto completo, como en el monitor, y se mira con el teléfono acostado. El navegador sigue dando las posiciones sin girar;
// esto las pasa a las de la página.

let parado: MediaQueryList | null = null;
const girada = () => (parado ??= matchMedia("(orientation: portrait) and (pointer: coarse) and (max-width: 600px)")).matches;

/** Dónde está el dedo o el mouse. */
export const punto = (e: { clientX: number; clientY: number }): [number, number] => (girada() ? [e.clientY, innerWidth - e.clientX] : [e.clientX, e.clientY]);

/** Dónde está un elemento y cuánto mide. */
export const caja = (el: Element) => {
  const { left, top, right, width, height } = el.getBoundingClientRect();
  return girada() ? { x: top, y: innerWidth - right, ancho: height, alto: width } : { x: left, y: top, ancho: width, alto: height };
};

/** El tamaño de la página. */
export const tamanio = () => { const h = document.querySelector<HTMLElement>(".habitacion")!; return [h.offsetWidth, h.offsetHeight]; };

import { useSyncExternalStore } from "react";

/** Dónde está el dedo o el mouse. */
export const punto = (e: { clientX: number; clientY: number }): [number, number] => [e.clientX, e.clientY];

/** Dónde está un elemento y cuánto mide. */
export const caja = (el: Element) => { const { left, top, width, height } = el.getBoundingClientRect(); return { x: left, y: top, ancho: width, alto: height }; };

/** El tamaño de la página. */
export const tamanio = () => { const h = document.querySelector<HTMLElement>(".habitacion")!; return [h.offsetWidth, h.offsetHeight]; };

/** El celular parado: del cuarto se ve una parte, y lo que se abre va de arriba a abajo. Lo mismo que en "Celular parado", en habitacion.css. */
const PARADA = "(orientation: portrait) and (max-width: 600px)";
export const parada = () => matchMedia(PARADA).matches;
/** Lo mismo, y avisa si lo giran. */
export const useParada = () => useSyncExternalStore((f) => { const m = matchMedia(PARADA); m.addEventListener("change", f); return () => m.removeEventListener("change", f); }, parada, () => false);

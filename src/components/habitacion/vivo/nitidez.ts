/** Se maneja con los dedos: un teléfono o una tableta. */
export const conDedos = () => matchMedia("(pointer: coarse)").matches;
/** Cuántas veces se mira cada punto para suavizar los bordes. En una pantalla de teléfono, tan densa, con la mitad alcanza, y son 26 MB menos. */
export const muestras = () => (conDedos() ? 2 : 4);

/** Un cuadro es lento si tarda más que esto, en milisegundos. Muchos teléfonos van a 30 por segundo (33 ms) para ahorrar batería: eso no es ir lento. */
const LENTO = 45;
/** Cuántos cuadros lentos hacen falta para bajar, cuánto se baja por vez, y hasta dónde. */
const CUADROS = 25, ESCALON = 0.15, PISO = 0.7;
/** Con todo quieto este rato, en milisegundos, vuelve la nitidez completa. */
const DESCANSO = 400;

/**
 * Con cuántos puntos se dibuja el cuarto, de 0 a 1. Si el equipo no da abasto baja un poco mientras algo se mueve, y al quedar quieto vuelve.
 * Nunca usa menos de un punto por cada punto de la página: más abajo se ve pixelado.
 */
export function crearNitidez() {
  let nivel = 1, lentos = 0, quieto = 0;
  return {
    nivel: () => nivel,
    /** Un cuadro más: cuánto tardó, si algo se movía, y los puntos por punto de la pantalla. Devuelve si cambió el nivel. */
    cuadro(ms: number, movia: boolean, puntos: number) {
      const antes = nivel;
      if (!movia) {
        lentos = 0;
        if ((quieto += ms) >= DESCANSO) nivel = 1;
      } else {
        quieto = 0;
        if (ms < 200) lentos = Math.max(0, lentos + (ms > LENTO ? 1 : -1)); // más largo es una pausa, no lentitud
        if (lentos > CUADROS) { lentos = 0; nivel = Math.max(PISO, 1 / puntos, nivel - ESCALON); }
      }
      return nivel !== antes;
    },
  };
}

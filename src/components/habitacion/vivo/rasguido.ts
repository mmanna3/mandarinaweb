/** Los acordes de "El Sensei", en orden: cada rasguido nuevo pasa al siguiente. Son notas MIDI, de la cuerda más grave a la más aguda. */
export const ACORDES = [
  [45, 52, 57, 60, 64, 69], // La menor
  [41, 48, 53, 57, 60, 65], // Fa
  [48, 52, 55, 60, 64, 67], // Do
  [43, 47, 50, 55, 59, 67], // Sol
];
/** Cuántas cuerdas distintas hay que tocar para que el acorde cuente. */
const ENTERO = 3;

/** Lleva la cuenta de qué acorde va y si se tocaron los cuatro seguidos. */
export function crearRasguido() {
  let acorde = -1, ultimo = -Infinity, sonaron = new Set<number>(), racha = true;
  return (cuerdas: number[], ahora: number) => {
    // Si se deja de tocar un rato, se empieza de nuevo por el primero.
    if (ahora - ultimo > 4000) acorde = -1;
    if (ahora - ultimo > 550) {
      racha = acorde < 0 || acorde === ACORDES.length - 1 || (racha && sonaron.size >= ENTERO);
      acorde = (acorde + 1) % ACORDES.length;
      sonaron = new Set();
    }
    const antes = sonaron.size;
    for (const c of cuerdas) sonaron.add(c);
    ultimo = ahora;
    return { notas: ACORDES[acorde], completo: racha && acorde === ACORDES.length - 1 && antes < ENTERO && sonaron.size >= ENTERO };
  };
}

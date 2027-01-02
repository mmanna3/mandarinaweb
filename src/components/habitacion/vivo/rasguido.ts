/** Los acordes de "El Sensei", en orden: cada rasguido nuevo pasa al siguiente. Son notas MIDI, de la cuerda más grave a la más aguda. */
export const ACORDES = [
  [45, 52, 57, 60, 64, 69], // La menor
  [41, 48, 53, 57, 60, 65], // Fa
  [48, 52, 55, 60, 64, 67], // Do
  [43, 47, 50, 55, 59, 67], // Sol
];
/** Cuántas cuerdas distintas hay que tocar para que el acorde cuente. */
const ENTERO = 3;
/** Milésimas. Con una pausa de `PAUSA` ya es otro rasguido; yendo y viniendo sin parar, cada acorde dura al menos `DURA`; y después de `ESPERA` sin tocar se empieza de nuevo. */
const PAUSA = 550, DURA = 450;
export const ESPERA = 8000;

/** Lleva la cuenta de qué acorde va y cuántos se tocaron seguidos. Uno a medias no corta nada: se queda ahí hasta que salga entero. */
export function crearRasguido() {
  let acorde = 0, empezo = -Infinity, ultimo = -Infinity, sonaron = new Set<number>();
  return (cuerdas: number[], ahora: number) => {
    const otraVuelta = cuerdas.some((c) => sonaron.has(c)) && ahora - empezo >= DURA;
    if (ahora - ultimo > ESPERA) { acorde = 0; sonaron.clear(); }
    else if (sonaron.size >= ENTERO && (ahora - ultimo > PAUSA || otraVuelta)) { acorde = (acorde + 1) % ACORDES.length; sonaron.clear(); }
    if (!sonaron.size) empezo = ahora;
    const antes = sonaron.size;
    for (const c of cuerdas) sonaron.add(c);
    ultimo = ahora;
    const entero = sonaron.size >= ENTERO;
    return { notas: ACORDES[acorde], /** Cuántos acordes seguidos van. */ van: acorde + +entero, completo: acorde === ACORDES.length - 1 && antes < ENTERO && entero };
  };
}

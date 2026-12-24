export interface Avance { isPaused: boolean; position: number; duration: number }

/** Sigue lo que avisa Spotify de un tema: si suena, si terminó y si se escuchó entero. */
export function crearEscucha() {
  let ultimo = 0, oido = 0, cuando = 0, termino = false;
  return {
    /** Se puso otro tema. No borra `termino`: pueden seguir llegando avisos del anterior. */
    empezar(ahora: number) { ultimo = oido = 0; cuando = ahora; },
    /** `fin` es verdadero una sola vez por tema; `entera`, si además se lo oyó de punta a punta. */
    avanza({ isPaused, position, duration }: Avance, ahora: number) {
      // Al terminar, Spotify no avisa "pausado": repite la posición final (o vuelve a 0 en pausa).
      const llego = duration > 0 && position >= duration - 60, rebobino = isPaused && position === 0 && ultimo > duration - 1500 && ultimo > 0;
      // Se suma solo lo que avanzó al ritmo del reloj: un salto adelante no cuenta como escuchado.
      const avance = position - ultimo;
      if (!termino && avance > 0 && avance < ahora - cuando + 1500) oido += avance;
      cuando = ahora;
      ultimo = position;
      if (!llego && !rebobino) { if (position > 0) termino = false; return { fin: false, entera: false, repetido: false }; }
      if (termino) return { fin: false, entera: false, repetido: true };
      termino = true;
      const entera = oido > duration * 0.9;
      oido = 0;
      return { fin: true, entera, repetido: false };
    },
  };
}

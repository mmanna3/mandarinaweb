/** Sigue cuánto se oyó de verdad de un tema, para saber si se lo escuchó entero. */
export function crearEscucha() {
  let ultimo = 0, oido = 0, cuando = 0;
  return {
    /** Se puso otro tema, o el mismo desde el principio. */
    empezar(ahora: number) { ultimo = oido = 0; cuando = ahora; },
    /** Por dónde va el tema. Se suma solo lo que avanzó al ritmo del reloj: un salto adelante no cuenta como escuchado. */
    avanza(posicion: number, ahora: number) {
      const avance = posicion - ultimo;
      if (avance > 0 && avance < ahora - cuando + 1500) oido += avance;
      cuando = ahora;
      ultimo = posicion;
    },
    entera: (dura: number) => oido > dura * 0.9,
  };
}

/** Lo que da la mandarina grande al tocarla: uno cada tres gajos. Los archivos van en public/premios/. */
export type Premio = { tipo: "dibujo" | "cancion"; archivo: string; titulo: string; alt?: string };
export const CADA_CUANTOS = 3;

// PENDIENTE: estos tres son de prueba. Faltan los de verdad (docs/pendientes.md).
export const PREMIOS: Premio[] = [
  { tipo: "dibujo", archivo: "dibujo-1.webp", titulo: "Pochi toma mate (de prueba)", alt: "Una gata blanca y negra abraza un mate" },
  { tipo: "dibujo", archivo: "dibujo-2.webp", titulo: "Serenata (de prueba)", alt: "Una mandarina con los ojos en cruz toca la guitarra sentada en la luna" },
  { tipo: "cancion", archivo: "inedita.m4a", titulo: "Inédita (de prueba)" },
];
/** Los que ya se pueden ver con tantos gajos. */
export const abiertos = (gajos: number) => PREMIOS.slice(0, Math.floor(gajos / CADA_CUANTOS));

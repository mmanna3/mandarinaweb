export interface Renglon {
  texto: string;
  detalle?: string;
  /** Sin link, el renglón se ve pero no es clickeable. */
  link?: string;
  /** Para las fechas que ya pasaron. */
  tachado?: boolean;
}

/** Lo que está escrito en el pizarrón de la habitación. Entran cómodos tres renglones. */
export const PIZARRON: Renglon[] = [
  { texto: "Mr Jones 20/11", detalle: "(Ramos Mejía)", tachado: true }, // falta el link de Passline
  { texto: "Sesión en vivo", detalle: "ver en YouTube", link: "https://www.youtube.com/watch?v=215Ypt76O8A" },
  { texto: "26/12 Show", detalle: "en Salas Abraxas" },
];

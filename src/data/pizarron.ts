export interface Renglon {
  texto: string;
  detalle?: string;
  /** Sin link, el renglón se ve pero no es clickeable. */
  link?: string;
  /** El día del show (AAAA-MM-DD): al día siguiente se tacha solo. */
  fecha?: string;
}

/** Lo que está escrito en el pizarrón de la habitación. Entran cómodos tres renglones. */
export const PIZARRON: Renglon[] = [
  { texto: "Mr Jones 20/11", detalle: "(Ramos Mejía)", fecha: "2026-11-20" }, // falta el link de Passline
  { texto: "Sesión en vivo", detalle: "ver en YouTube", link: "https://www.youtube.com/watch?v=215Ypt76O8A" },
  { texto: "26/12 Show", detalle: "en Salas Abraxas", fecha: "2026-12-26" },
];

/** Si esa fecha ya pasó, para quien mira la página ese día. */
export const yaPaso = (fecha: string | undefined, hoy: Date) => {
  if (!fecha) return false;
  const [a, m, d] = fecha.split("-").map(Number);
  return hoy >= new Date(a, m - 1, d + 1);
};

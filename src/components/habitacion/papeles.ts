import { PRIMERAS } from "../../data/libro";

/** Un texto propio: poema, letra o lo que sea. Aparecen en el bollo de papel y en el libro. */
export interface Papel {
  titulo?: string;
  /** Una lista de versos por estrofa. Un párrafo es una estrofa de un solo verso largo. */
  estrofas: string[][];
}

/** Si la primera línea empieza con "# ", es el título. */
export function leer(texto: string): Papel {
  const [, titulo, cuerpo] = /^(?:# (.*)\n)?([\s\S]*)$/.exec(texto.trim())!;
  return { titulo, estrofas: cuerpo.trim().split(/\n\s*\n/).map((e) => e.split("\n").map((v) => v.trim())) };
}

const archivos = import.meta.glob<string>("../../data/escritos/*.txt", { query: "?raw", import: "default", eager: true });
/** En el orden de los archivos. */
export const PAPELES: Papel[] = Object.keys(archivos).sort().map((ruta) => leer(archivos[ruta]));

/** Pasa el texto a renglones de hasta `ancho` letras. Entre estrofas va uno vacío. */
export function tipear({ estrofas }: Papel, ancho: number): string[] {
  return estrofas.flatMap((versos, i) => [
    ...(i ? [""] : []),
    ...versos.flatMap((v) => {
      const r: string[] = [], sangria = versos.length > 1 ? "  " : ""; // el verso que no entra sigue más adentro
      let linea = "";
      for (const p of v.split(" ")) {
        if (linea.trim() && linea.length + 1 + p.length > ancho) { r.push(linea); linea = sangria + p; }
        else linea = linea ? `${linea} ${p}` : p;
      }
      return [...r, linea];
    }),
  ]);
}

export interface Pagina { titulo?: string; renglones: string[]; /** Va sola en el medio de la página. */ centrada?: boolean }
/** Cuántas letras entran en un renglón del libro, y cuántos renglones en una página. */
export const LIBRO = { ancho: 40, alto: 23 };

/** Reparte cada texto en páginas, sin dejar una estrofa partida si entra en la siguiente. */
export function paginar(papeles: Papel[], { ancho, alto } = LIBRO): Pagina[] {
  return papeles.flatMap((p) => {
    const paginas: Pagina[] = [];
    let resto = tipear(p, ancho);
    while (resto.length) {
      const titulo = paginas.length ? undefined : p.titulo, entran = alto - (titulo ? 2 : 0);
      let corte = Math.min(entran, resto.length);
      if (corte < resto.length) { const b = resto.lastIndexOf("", corte); if (b > entran * 0.55) corte = b; }
      paginas.push({ titulo, renglones: resto.slice(0, corte) });
      resto = resto.slice(corte);
      while (resto[0] === "") resto.shift();
    }
    return paginas;
  });
}

/** Las hojas del libro, con lo que dice cada cara. Las primeras tienen el dorso en blanco. */
export const HOJAS: [Pagina, Pagina?][] = [
  ...PRIMERAS.map((t): [Pagina] => [{ renglones: tipear(leer(t), 26), centrada: true }]),
  ...paginar(PAPELES).reduce<[Pagina, Pagina?][]>((h, p, i) => { if (i % 2) h[h.length - 1][1] = p; else h.push([p]); return h; }, []),
];

/** Qué papel toca, según lo guardado: el que sigue al último que se leyó. */
export const cualToca = (guardado: string | null, total: number) => {
  const n = Number(guardado ?? 0);
  return Number.isInteger(n) && n > 0 ? n % total : 0;
};

const CLAVE = "mandarina:bollo:v2";
/** El bollo es siempre el mismo, pero cada vez que se lo abre dice otra cosa. También entre visitas. */
export function sacarPapel() {
  let guardado: string | null = null;
  try { guardado = localStorage.getItem(CLAVE); } catch { /* sin memoria, empieza por el primero */ }
  const i = cualToca(guardado, PAPELES.length);
  try { localStorage.setItem(CLAVE, String(i + 1)); } catch { /* idem */ }
  return PAPELES[i];
}

import { PRIMERAS } from "../../data/libro";
import type { Lectura } from "./lectura";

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

export interface Pagina {
  titulo?: string;
  /** Chiquito, al lado del título. */
  nota?: string;
  renglones: string[];
  /** Va sola en el medio de la página. */
  centrada?: boolean;
  /** De qué texto es (su lugar en la lista) y en qué parte empieza, de 0 a 1: así no se pierde por dónde se iba al agrandar la letra. */
  de: number;
  va: number;
}
/** Lo que dice cada cara de una hoja. */
export type Hoja = [Pagina, Pagina?];
/** Cuántas letras entran en un renglón del libro, y cuántos renglones en una página. */
export const LIBRO = { ancho: 42, alto: 23 };
/** Lo mismo con la letra `k` veces más grande. La de imprenta es un poco más ancha. */
export const entra = (k: number, tipo: Lectura["tipo"]) => ({ ancho: Math.floor((tipo === "mano" ? LIBRO.ancho : 36) / k), alto: Math.floor(25.9 / k) - 2 });

/** Reparte cada texto en páginas, sin dejar una estrofa partida si entra en la siguiente. */
export function paginar(papeles: Papel[], { ancho, alto } = LIBRO): Pagina[] {
  return papeles.flatMap((p, de) => {
    const paginas: Pagina[] = [], todos = tipear(p, ancho);
    let resto = todos;
    while (resto.length) {
      const titulo = paginas.length ? undefined : p.titulo, entran = alto - (titulo ? 2 : 0), va = 1 - resto.length / todos.length;
      let corte = Math.min(entran, resto.length);
      if (corte < resto.length) { const b = resto.lastIndexOf("", corte); if (b > entran * 0.55) corte = b; else while (corte > 1 && resto[corte].startsWith("  ")) corte--; } // un verso que siguió abajo no se parte
      paginas.push({ titulo, renglones: resto.slice(0, corte), de, va });
      resto = resto.slice(corte);
      while (resto[0] === "") resto = resto.slice(1);
    }
    return paginas;
  });
}
/** Las páginas, de a dos por hoja. */
export const enHojas = (paginas: Pagina[]) => paginas.reduce<Hoja[]>((h, p, i) => { if (i % 2) h[h.length - 1][1] = p; else h.push([p]); return h; }, []);

/** Las hojas del libro. Las primeras tienen el dorso en blanco. */
export const hojasDelLibro = (k = 1, tipo: Lectura["tipo"] = "mano"): Hoja[] => [
  ...PRIMERAS.map((t, i): Hoja => [{ renglones: tipear(leer(t), Math.min(26, Math.floor(entra(k, tipo).ancho / 1.4))), centrada: true, de: i - PRIMERAS.length, va: 0 }]),
  ...enHojas(paginar(PAPELES, entra(k, tipo))),
];
export const HOJAS = hojasDelLibro();

/** Qué papel toca, según lo guardado: el que sigue al último que se leyó. */
export const cualToca = (guardado: string | null, total: number) => {
  const n = Number(guardado ?? 0);
  return Number.isInteger(n) && n > 0 ? n % total : 0;
};

/** Un pedacito de un texto que se entiende solo: un verso, o una oración corta. */
export function frases({ estrofas }: Papel) {
  return estrofas.flatMap((e) => (e.length > 1 ? e : e[0].split(/(?<=[.?!])\s+/))).map((f) => f.trim()).filter((f) => f.length >= 16 && f.length <= 80 && !/^[(…]|[,(:]$/.test(f));
}

const CLAVE = "mandarina:bollo:v2";
/** El bollo es siempre el mismo, pero cada vez que se lo abre dice otra cosa. También entre visitas. */
export function sacarPapel() {
  let guardado: string | null = null;
  try { guardado = localStorage.getItem(CLAVE); } catch { /* sin memoria, empieza por el primero */ }
  const i = cualToca(guardado, PAPELES.length);
  try { localStorage.setItem(CLAVE, String(i + 1)); } catch { /* idem */ }
  return PAPELES[i];
}

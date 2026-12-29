import { useSyncExternalStore } from "react";

/** Cómo se leen los textos largos: las letras, el bollo y el libro. Se elige con el botón Aa y queda para la próxima. */
export interface Lectura { /** Un lugar de `TAMANIOS`. */ tamanio: number; tipo: "mano" | "imprenta" }

/** Cuánto se agranda la letra. La primera es la de siempre. */
export const TAMANIOS = [1, 1.15, 1.3, 1.5, 1.75];
const CLAVE = "mandarina:lectura:v1", DE_SIEMPRE: Lectura = { tamanio: 0, tipo: "mano" };

export function entender(guardado: string | null): Lectura {
  try {
    const { tamanio, tipo } = JSON.parse(guardado ?? "null") ?? {};
    return { tamanio: Number.isInteger(tamanio) && TAMANIOS[tamanio] ? tamanio : 0, tipo: tipo === "imprenta" ? "imprenta" : "mano" };
  } catch { return DE_SIEMPRE; }
}

let actual: Lectura | null = null;
const oyentes = new Set<() => void>();
const leer = () => { if (!actual) { let g: string | null = null; try { g = localStorage.getItem(CLAVE); } catch { /* sin memoria */ } actual = entender(g); } return actual; };
export function elegirLectura(x: Partial<Lectura>) {
  actual = { ...leer(), ...x };
  try { localStorage.setItem(CLAVE, JSON.stringify(actual)); } catch { /* vale hasta que se vaya */ }
  for (const f of oyentes) f();
}
export function useLectura() {
  const l = useSyncExternalStore((f) => { oyentes.add(f); return () => { oyentes.delete(f); }; }, leer, () => DE_SIEMPRE);
  return { ...l, k: TAMANIOS[l.tamanio] };
}

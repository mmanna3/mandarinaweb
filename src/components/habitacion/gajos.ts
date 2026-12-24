import { LOGROS, PORROS, type Logro } from "../../data/logros";

/** Las cuentas de los gajos, sin React ni navegador: las usa useGajos.ts y se prueban solas. */
export interface Guardado {
  /** Los gajos ganados, en orden. */
  ganados: Logro[];
  /** De esos, cuántos ya se mostraron. Los demás esperan su animación, aunque se haya cerrado la página. */
  vistos: number;
  porros: number;
}
export const VACIO: Guardado = { ganados: [], vistos: 0, porros: 0 };

/** Lee lo guardado. Lo que esté roto, repetido o ya no exista se descarta. */
export function interpretar(texto: string | null): Guardado {
  try {
    const d = JSON.parse(texto ?? "null"), n = (x: unknown, tope: number) => (Number.isInteger(x) ? Math.min(tope, Math.max(0, x as number)) : 0);
    const ganados = Array.isArray(d?.ganados) ? [...new Set(d.ganados as Logro[])].filter((id) => LOGROS.some((l) => l.id === id)) : [];
    return { ganados, vistos: n(d?.vistos, ganados.length), porros: n(d?.porros, 1e6) };
  } catch { return VACIO; }
}
export const conGajo = (d: Guardado, id: Logro): Guardado => (d.ganados.includes(id) ? d : { ...d, ganados: [...d.ganados, id] });
export const conPorro = (d: Guardado): Guardado => { const n = { ...d, porros: d.porros + 1 }; return n.porros >= PORROS ? conGajo(n, "porros") : n; };
export const conVisto = (d: Guardado): Guardado => ({ ...d, vistos: Math.min(d.ganados.length, d.vistos + 1) });

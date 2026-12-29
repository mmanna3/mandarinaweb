/** Con qué se arma el porro cada vez. La primera es siempre la clásica; después va cambiando, y nunca sale dos veces seguidas igual. */
export const PAPELES_DE_ARMAR = [{ color: "#f3e7c9" }, { color: "#c79d66" }, { color: "#f0b7b3" }, { color: "#f6d489", mandarinas: true }, { color: "#a9c3a0" }] as const;
export const ENCENDEDORES = ["#c8401f", "#2f7d6d", "#e0a024", "#5b4a9c", "#d9738a"] as const;
export const METALES = ["#a39a86", "#b98a3c", "#6d8a62", "#8a5f7d"] as const;
/** El radio en la boca y en la punta. */
export const FORMAS = { derecho: [0.074, 0.1], cono: [0.06, 0.14], finito: [0.052, 0.064], gordo: [0.1, 0.138] } as const;
/** Lo que puede pasar: Pochi tira la tapa del frasco, el encendedor falla la primera, o el humo sale con forma de mandarina. */
export type Sorpresa = "pochi" | "chispa" | "mandarina";
const SORPRESAS: readonly Sorpresa[] = ["pochi", "mandarina", "chispa"], NOMBRES = ["derecho", "cono", "finito", "gordo"] as const;

export interface Armado { papel: (typeof PAPELES_DE_ARMAR)[number]; encendedor: string; metal: string; forma: keyof typeof FORMAS; sorpresa: Sorpresa | null }
/** `n`: cuántos ya se armaron. */
export function armado(n: number): Armado {
  return { papel: PAPELES_DE_ARMAR[n % 5], encendedor: ENCENDEDORES[(n * 2) % 5], metal: METALES[n % 4], forma: NOMBRES[(n * 3) % 4], sorpresa: n ? SORPRESAS[(n - 1) % 3] : null };
}

const CLAVE = "mandarina:armados:v1";
export const cuantosArmados = () => { try { const n = Number(localStorage.getItem(CLAVE)); return Number.isInteger(n) && n > 0 ? n : 0; } catch { return 0; } };
export const contarArmado = () => { try { localStorage.setItem(CLAVE, String(cuantosArmados() + 1)); } catch { /* sin memoria, sale siempre el clásico */ } };

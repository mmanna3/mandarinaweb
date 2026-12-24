import type { CSSProperties } from "react";

const azar = (i: number, k: number) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };

/** Un renglón escrito a mano: cada palabra sale con otra fuerza y apenas corrida. `n` es el número de renglón. */
export function Tinta({ texto, n }: { texto: string; n: number }) {
  return texto.split(/( +)/).map((p, i) => (p.trim() ? (
    <span key={i} className="tinta" style={{ "--fuerza": (0.8 + azar(n * 31 + i, 1) * 0.2).toFixed(2), "--salta": `${((azar(n * 31 + i, 2) - 0.5) * 0.09).toFixed(3)}em` } as CSSProperties}>{p}</span>
  ) : p));
}

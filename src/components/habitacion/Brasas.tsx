import { useEffect, type CSSProperties } from "react";

export interface Quemado { frase: string; x: number; y: number }
/** Lo que dura, en milésimas: lo mismo que la animación `brasa`, más lo que tarda la última palabra en prender. */
const DURA = 7200;

/** La frase que queda brillando donde se quemó un bollo, palabra por palabra, como brasas que se apagan. */
export function Brasas({ quemado: { frase, x, y }, onFin }: { quemado: Quemado; onFin: () => void }) {
  useEffect(() => { const t = setTimeout(onFin, DURA); return () => clearTimeout(t); }, []);
  const palabras = frase.split(" ");
  return <p className="brasas" role="status" style={{ "--x": `${x}px`, top: y } as CSSProperties}>{palabras.map((p, i) => <span key={i} style={{ animationDelay: `${(i / palabras.length) * 1.3}s` }}>{p} </span>)}</p>;
}

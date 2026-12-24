import { useEffect, useRef, useState } from "react";
import { LOGROS, type Logro } from "../../data/logros";

interface Props {
  logro: Logro;
  /** Cuántos gajos había antes de este. */
  habia: number;
  total: number;
  /** El gajo se juntó con los demás: recién ahí sube el contador. */
  onEncaja: () => void;
  onFin: () => void;
}
const letras = (t: string) => t.split(" ").map((p, i) => <span key={i} className="gajo__palabra">{[...p].map((l, j) => <i key={j} style={{ animationDelay: `${0.05 + (i * 5 + j) * 0.035}s` }}>{l}</i>)}</span>);

/** La pantalla de "Gajo conseguido". No se puede tocar nada mientras dura; al final espera un clic, por si no había nadie mirando. */
export function Gajo({ logro, habia, total, onEncaja, onFin }: Props) {
  const lienzo = useRef<HTMLCanvasElement>(null), avisos = useRef({ onEncaja, onFin }), titulo = useRef<HTMLDivElement>(null);
  const [completa, setCompleta] = useState(false), [seVa, setSeVa] = useState(false), [listo, setListo] = useState(false);
  const yaListo = useRef(false), seguir = useRef(() => {});
  avisos.current = { onEncaja, onFin };
  const nombre = LOGROS.find((l) => l.id === logro)!.nombre;

  useEffect(() => {
    let cancelado = false, escena: { destruir: () => void } | null = null;
    const relojes: number[] = [], luego = (ms: number, f: () => void) => relojes.push(window.setTimeout(f, ms));
    const terminar = () => { yaListo.current = true; setListo(true); };
    seguir.current = () => { if (!yaListo.current) return; yaListo.current = false; setSeVa(true); luego(500, () => avisos.current.onFin()); };
    import("./vivo/gajo")
      .then(({ crearGajo }) => {
        if (cancelado) return;
        const g = crearGajo({ lienzo: lienzo.current!, habia, total, quieto: matchMedia("(prefers-reduced-motion: reduce)").matches, onEncaja: () => avisos.current.onEncaja(), onCompleta: () => setCompleta(true), onFin: terminar });
        escena = g;
        if (import.meta.env.DEV) Object.assign(window, { gajo: g });
      })
      // Sin 3D, igual se avisa qué se ganó.
      .catch((e) => { console.error("No se pudo dibujar el gajo:", e); if (!cancelado) { luego(1500, () => { avisos.current.onEncaja(); setCompleta(habia + 1 >= total); }); luego(2500, terminar); } });
    return () => { cancelado = true; relojes.forEach(clearTimeout); escena?.destruir(); };
  }, []);

  // Mientras dura, el teclado tampoco hace nada en lo que quedó atrás.
  useEffect(() => {
    const antes = document.activeElement as HTMLElement | null, frenar = (e: KeyboardEvent) => { if (e.metaKey || e.ctrlKey || e.altKey) return; e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat && ["Enter", " ", "Escape"].includes(e.key)) seguir.current(); };
    titulo.current?.focus({ preventScroll: true });
    window.addEventListener("keydown", frenar, true);
    return () => { window.removeEventListener("keydown", frenar, true); antes?.focus?.({ preventScroll: true }); };
  }, []);

  return (
    <div className={`gajo${seVa ? " se-va" : ""}${completa ? " esta-completa" : ""}${listo ? " esta-listo" : ""}`} onClick={() => seguir.current()}>
      <div className="gajo__rayos" aria-hidden="true" />
      <canvas ref={lienzo} aria-hidden="true" />
      <div ref={titulo} className="gajo__texto" role="status" tabIndex={-1}>
        <h2 key={String(completa)} aria-label={completa ? "¡Mandarina completa!" : "Gajo conseguido"}><span aria-hidden="true">{letras(completa ? "¡Mandarina completa!" : "Gajo conseguido")}</span></h2>
        <p className="gajo__logro">{nombre}</p>
        {listo && <button type="button" className="gajo__seguir">Tocá para seguir</button>}
      </div>
    </div>
  );
}

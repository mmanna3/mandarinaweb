import { useEffect, useRef } from "react";
import { LOGROS, type Logro } from "../../data/logros";

/** Los gajos ganados y cómo va la mandarina. Solo nombra los que ya se ganaron. */
export function ListaGajos({ ganados, total, onCerrar }: { ganados: Logro[]; total: number; onCerrar: () => void }) {
  const lienzo = useRef<HTMLCanvasElement>(null), cerrar = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    let cancelado = false, escena: { destruir: () => void } | null = null;
    import("./vivo/gajo")
      .then(({ crearGajo }) => { if (!cancelado) escena = crearGajo({ lienzo: lienzo.current!, habia: ganados.length - 1, total, quieto: matchMedia("(prefers-reduced-motion: reduce)").matches, mirar: true }); })
      .catch((e) => console.error("No se pudo dibujar la mandarina:", e));
    const tecla = (e: KeyboardEvent) => e.key === "Escape" && onCerrar();
    window.addEventListener("keydown", tecla);
    cerrar.current?.focus({ preventScroll: true });
    return () => { cancelado = true; escena?.destruir(); window.removeEventListener("keydown", tecla); };
  }, []);
  return (
    <div className="gajo gajo--lista" role="dialog" aria-modal="true" aria-label={`Gajos: ${ganados.length} de ${total}`} onClick={(e) => { if (!(e.target as Element).closest("section")) onCerrar(); }}>
      <canvas ref={lienzo} aria-hidden="true" />
      <section className="lista-gajos">
        <h2>{ganados.length === total ? "¡Mandarina completa!" : `gajos ${ganados.length}/${total}`}</h2>
        <ul>{ganados.map((id) => <li key={id}>{LOGROS.find((l) => l.id === id)!.nombre}</li>)}</ul>
        <button ref={cerrar} type="button" onClick={onCerrar}>Volver</button>
      </section>
    </div>
  );
}

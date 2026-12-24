import { useEffect, useRef, useState } from "react";
import type { EscenaGuillotina } from "./vivo/guillotina";

interface Props {
  /** Cuántas cabezas ya se cortaron. */
  cortados: number;
  onCorte: (n: number) => void;
  /** Pone "Frases y fresas". */
  onCancion: () => void;
  onCerrar: () => void;
}

/** La guillotina del estante, en primer plano. */
export function Guillotina({ cortados, onCorte, onCancion, onCerrar }: Props) {
  const lienzo = useRef<HTMLCanvasElement>(null), escena = useRef<EscenaGuillotina>(null), corte = useRef(onCorte), principal = useRef<HTMLButtonElement>(null);
  const [listo, setListo] = useState(false), [cortando, setCortando] = useState(false), [n, setN] = useState(cortados);
  corte.current = onCorte;

  useEffect(() => {
    let cancelado = false;
    import("./vivo/guillotina")
      .then(({ crearGuillotina }) => {
        if (cancelado) return;
        escena.current = crearGuillotina({ lienzo: lienzo.current!, cortados, quieto: matchMedia("(prefers-reduced-motion: reduce)").matches, onCorte: (x) => corte.current(x), onListo: () => { setN((x) => x + 1); setCortando(false); } });
        setListo(true);
      })
      .catch((e) => { console.error("No se pudo abrir la guillotina:", e); if (!cancelado) onCerrar(); });
    return () => { cancelado = true; escena.current?.destruir(); escena.current = null; };
  }, []);
  useEffect(() => { if (listo && !cortando) principal.current?.focus({ preventScroll: true }); }, [listo, cortando]);
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => e.key === "Escape" && !cortando && onCerrar();
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [cortando, onCerrar]);

  const usar = () => { setCortando(true); escena.current?.cortar(); };
  return (
    <div className={`frasco fumando${listo ? " esta-listo" : ""}`} role="dialog" aria-modal="true" aria-label="La guillotina de los muñecos">
      <canvas ref={lienzo} />
      {listo && !cortando && (
        <section className="libro-mano guillotina__ficha">
          {n === 0 ? (
            <>
              <p><button ref={principal} type="button" onClick={usar}>Usar</button> escuchando <button type="button" className="frasco__guardar" onClick={onCancion}>Frases y fresas</button></p>
              <button type="button" className="frasco__guardar" onClick={onCerrar}>Volver</button>
            </>
          ) : (
            <>
              {n < 3 && <><h2>¿Seguir?</h2><button ref={principal} type="button" onClick={usar}>Seguir</button>{" "}</>}
              <button ref={n < 3 ? undefined : principal} type="button" className={n < 3 ? "frasco__guardar" : undefined} onClick={onCerrar}>Listo, ya está</button>
            </>
          )}
        </section>
      )}
    </div>
  );
}

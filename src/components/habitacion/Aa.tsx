import { useEffect, useRef, useState } from "react";
import { elegirLectura, TAMANIOS, useLectura } from "./lectura";

/** El botón Aa: agranda la letra de lo que se está leyendo, y la cambia por una de imprenta. */
export function Aa() {
  const { tamanio, tipo } = useLectura(), [abierto, setAbierto] = useState(false), todo = useRef<HTMLDivElement>(null);

  // Un toque afuera o Escape cierran el panel, y nada más: lo que se está leyendo sigue abierto.
  useEffect(() => {
    if (!abierto) return;
    const vivo = new AbortController(), o = { capture: true, signal: vivo.signal };
    window.addEventListener("click", (e) => { if (todo.current?.contains(e.target as Node)) return; e.stopPropagation(); e.preventDefault(); setAbierto(false); }, o);
    window.addEventListener("keydown", (e) => { if (e.key !== "Escape") return; e.stopImmediatePropagation(); setAbierto(false); }, o);
    return () => vivo.abort();
  }, [abierto]);

  const mover = (n: number) => elegirLectura({ tamanio: tamanio + n });
  return (
    <div ref={todo} className="aa">
      <button type="button" className="aa__boton" aria-label="Tamaño y tipo de letra" aria-expanded={abierto} onClick={() => setAbierto(!abierto)}><small>A</small>a</button>
      {abierto && (
        <div className="aa__panel" role="group" aria-label="Tamaño y tipo de letra">
          <div className="aa__fila">
            <button type="button" className="aa__menos" aria-label="Achicar la letra" disabled={!tamanio} onClick={() => mover(-1)}>A</button>
            <span className="aa__puntos" role="status" aria-label={`Tamaño ${tamanio + 1} de ${TAMANIOS.length}`}>{TAMANIOS.map((t, i) => <i key={t} data-va={i <= tamanio} />)}</span>
            <button type="button" className="aa__mas" aria-label="Agrandar la letra" disabled={tamanio === TAMANIOS.length - 1} onClick={() => mover(1)}>A</button>
          </div>
          <div className="aa__fila">
            <button type="button" className="aa__mano" aria-pressed={tipo === "mano"} onClick={() => elegirLectura({ tipo: "mano" })}>a mano</button>
            <button type="button" className="aa__imprenta" aria-pressed={tipo === "imprenta"} onClick={() => elegirLectura({ tipo: "imprenta" })}>de imprenta</button>
          </div>
        </div>
      )}
    </div>
  );
}

import { useCallback, useEffect, useState, type CSSProperties } from "react";
import { HOJAS, type Pagina } from "./papeles";
import { Tinta } from "./Tinta";

const Cara = ({ pagina: p }: { pagina?: Pagina }) => p && (
  <div className={`tomo__texto${p.centrada ? " tomo__texto--centro" : ""}`}>
    {p.titulo && <h2><Tinta texto={p.titulo} n={0} /></h2>}
    {p.renglones.map((v, i) => <span key={i} className="renglon"><Tinta texto={v} n={i + 1} />{"\n"}</span>)}
  </div>
);

/** El libro de los escritos propios. La hoja 0 es la tapa, que se abre sola. */
export function Escritos({ onCerrar }: { onCerrar: () => void }) {
  const [vueltas, setVueltas] = useState(0), ultima = HOJAS.length + (HOJAS[HOJAS.length - 1][1] ? 1 : 0);
  const pasar = useCallback((n: number) => setVueltas((v) => Math.min(ultima, Math.max(1, v + n))), [ultima]);
  useEffect(() => { const t = setTimeout(() => setVueltas((v) => Math.max(1, v)), 650); return () => clearTimeout(t); }, []);
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => { if (e.key === "Escape") onCerrar(); else if (e.key === "ArrowRight") pasar(1); else if (e.key === "ArrowLeft") pasar(-1); };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [onCerrar, pasar]);

  return (
    <div className="escritos" role="dialog" aria-modal="true" aria-label="Libro de escritos" onClick={(e) => e.target === e.currentTarget && onCerrar()}>
      <button type="button" className="redondo" onClick={() => pasar(-1)} disabled={vueltas < 2} aria-label="Hoja anterior">‹</button>
      <div className={`tomo${vueltas ? " tomo--abierto" : ""}`}>
        <div className="tomo__contratapa" />
        {/* La hoja `i` se da vuelta sobre el lomo; las que ya pasaron quedan apiladas a la izquierda. */}
        {[null, ...HOJAS].map((hoja, i) => {
          const pasada = i < vueltas, cerca = Math.abs(i - vueltas) < 3; // las demás están tapadas
          return (
            <div key={i} className={`tomo__hoja${i ? "" : " tomo__hoja--tapa"}${pasada ? " esta-pasada" : ""}`} style={{ "--z": pasada ? i : 100 - i } as CSSProperties} onClick={() => pasar(pasada ? -1 : 1)}>
              <div className="tomo__cara" aria-hidden={i !== vueltas}>{hoja ? cerca && <Cara pagina={hoja[0]} /> : <img src="/libros/escritos.webp" alt="" />}</div>
              <div className="tomo__cara tomo__cara--atras" aria-hidden={i !== vueltas - 1}>{hoja && cerca && <Cara pagina={hoja[1]} />}</div>
            </div>
          );
        })}
      </div>
      <button type="button" className="redondo" onClick={() => pasar(1)} disabled={vueltas >= ultima} aria-label="Hoja siguiente">›</button>
      <button type="button" className="cerrar" onClick={onCerrar} aria-label="Volver a la habitación" autoFocus>×</button>
    </div>
  );
}

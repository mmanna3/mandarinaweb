import { useEffect } from "react";

/** Pregunta antes de dejar el cuarto como al principio: se pierden los gajos. */
export function Reinicio({ onSi, onCerrar }: { onSi: () => void; onCerrar: () => void }) {
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => { if (e.key === "Escape") onCerrar(); };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [onCerrar]);
  return (
    <div className="reinicio" role="dialog" aria-modal="true" aria-labelledby="reinicio" onClick={(e) => e.target === e.currentTarget && onCerrar()}>
      <div className="reinicio__papel">
        <h2 id="reinicio">¿Empezar de nuevo?</h2>
        <button type="button" className="boton-papel" onClick={onSi}>Sí</button>
        <button type="button" className="boton-papel boton-papel--claro" onClick={onCerrar} autoFocus>Seguir acá</button>
      </div>
    </div>
  );
}

import { useCallback, useEffect, useLayoutEffect, useRef } from "react";
import { RAJADURAS } from "./contornos";
import { tamanio } from "./pantalla";
import { Landing } from "./Puerta";
import "./celular.css";

/** El celular del cuarto en primer plano: en la pantalla está la landing, con las redes. Por la puertita se vuelve al cuarto. */
export function Celular({ desde: [x0, y0], roto, onCerrar }: { /** Dónde está en la pantalla: de ahí viene, y ahí vuelve. */ desde: [number, number]; roto: boolean; onCerrar: () => void }) {
  const aparato = useRef<HTMLDivElement>(null), cerrando = useRef(false);
  const animar = useCallback((abrir: boolean) => {
    const [ancho, alto] = tamanio(), chico = 70 / aparato.current!.offsetHeight;
    return aparato.current!.animate([{ transform: `translate(${x0 - ancho / 2}px, ${y0 - alto / 2}px) rotate(4deg) scale(${chico})` }, { transform: "rotate(-1.2deg)" }], { duration: abrir ? 520 : 300, easing: abrir ? "cubic-bezier(0.2, 0.9, 0.3, 1)" : "ease-out", direction: abrir ? "normal" : "reverse", fill: "both" });
  }, [x0, y0]);
  useLayoutEffect(() => { animar(true); }, [animar]);
  const cerrar = useCallback(() => {
    if (cerrando.current) return;
    cerrando.current = true;
    animar(false).onfinish = onCerrar;
  }, [animar, onCerrar]);
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => e.key === "Escape" && cerrar();
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [cerrar]);
  return (
    <div className="celular" role="dialog" aria-modal="true" aria-label="El celular" onClick={(e) => e.target === e.currentTarget && cerrar()}>
      <div ref={aparato} className="celular__aparato">
        <div className="celular__pantalla">
          <Landing lista enCelu onEntrar={cerrar} />
          {roto && <svg className="celular__rajaduras" viewBox="0 0 100 208" preserveAspectRatio="none" aria-hidden="true"><path d={RAJADURAS} /><path d={RAJADURAS} /></svg>}
        </div>
      </div>
      <button type="button" className="cerrar" onClick={cerrar} aria-label="Volver a la habitación" autoFocus>×</button>
    </div>
  );
}

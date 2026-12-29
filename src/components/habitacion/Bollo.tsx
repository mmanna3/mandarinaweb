import { useCallback, useEffect, useLayoutEffect, useRef, type CSSProperties } from "react";
import { useLectura } from "./lectura";
import { tipear, type Papel } from "./papeles";
import { parada, tamanio } from "./pantalla";
import { Tinta } from "./Tinta";

interface Props {
  papel: Papel;
  /** Dónde está el bollo en la pantalla: de ahí sale la hoja, y ahí vuelve. */
  desde: [number, number];
  onArrugar: () => void;
  onCerrar: () => void;
}

/** El contorno de la hoja, como puntos en %: `r` es cuánto se arrima a un bollo de radio 1 (0: lisa; 1: hecha un bollo). */
const LADO = 9, PUNTOS = LADO * 4;
const azar = (i: number, k: number) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x) - 0.5; };
function contorno(r: number, k: number, w: number, h: number) {
  const radio = Math.min(w, h) * 0.42;
  return `polygon(${Array.from({ length: PUNTOS }, (_, i) => {
    const t = (i % LADO) / LADO, borde = 0.6 + azar(i, 1) * 0.9; // aun lisa, los bordes no quedan derechos
    const [x, y] = [[t * 100, borde], [100 - borde, t * 100], [100 - t * 100, 100 - borde], [borde, 100 - t * 100]][Math.floor(i / LADO)];
    const a = Math.atan2(y - 50, x - 50), q = radio * (1 + azar(i, k) * 0.45), bx = 50 + (Math.cos(a) * q * 100) / w, by = 50 + (Math.sin(a) * q * 100) / h;
    return `${(x + (bx - x) * r).toFixed(2)}% ${(y + (by - y) * r).toFixed(2)}%`;
  }).join()})`;
}

/** El bollo de papel, desarrugado. */
export function Bollo({ papel, desde: [x0, y0], onArrugar, onCerrar }: Props) {
  const mover = useRef<HTMLElement>(null), hoja = useRef<HTMLDivElement>(null), arrugas = useRef<HTMLDivElement>(null), texto = useRef<HTMLDivElement>(null);
  const cerrando = useRef(false);
  // Los versos cortos no necesitan más ancho; la prosa va en columnas angostas, que se leen mejor.
  const comodo = papel.estrofas.some((e) => e.some((v) => v.length > 90)) ? 50 : 60, alto = papel.titulo ? 2 : 0;
  // En una pantalla angosta no entran tantas letras: con el renglón más chico, cada una mide 0,4 de 17 píxeles.
  const { k, tipo } = useLectura(), [columnas, entran] = parada() ? [1, (innerWidth * 0.96 - 60) / 6.8] : tipear(papel, comodo).length + alto > 24 ? [2, (innerWidth * 0.88 - 154) / 13.6] : [1, comodo];
  const deSiempre = tipear(papel, Math.min(comodo, Math.floor(entran)));
  const lineas = deSiempre.length + alto, largo = Math.max(...deSiempre.map((v) => v.length));
  // Con la letra más grande la hoja es la misma: entran menos letras por renglón, y se desliza para seguir leyendo.
  const enUna = k > 1.2, renglones = k === 1 && tipo === "mano" ? deSiempre : tipear(papel, Math.floor(((enUna ? Math.min(64, columnas * largo) : largo) * (tipo === "mano" ? 1 : 0.86)) / k));

  const animar = useCallback((abrir: boolean) => {
    const { offsetWidth: w, offsetHeight: h } = mover.current!, [ancho, alto] = tamanio(), dx = x0 - ancho / 2, dy = y0 - alto / 2, chico = 62 / (Math.min(w, h) * 0.84);
    const o: KeyframeAnimationOptions = { duration: abrir ? 1050 : 420, easing: abrir ? "linear" : "ease-in", direction: abrir ? "normal" : "reverse", fill: "both" };
    mover.current!.animate([
      { transform: `translate(${dx}px, ${dy}px) rotate(-40deg) scale(${chico})`, easing: "cubic-bezier(.3,.6,.4,1)" },
      { transform: `translate(${dx * 0.12}px, ${dy * 0.12}px) rotate(-13deg) scale(.52)`, offset: 0.36, easing: "ease-in-out" },
      { transform: "rotate(5deg) scale(.8)", offset: 0.66, easing: "ease-in-out" },
      { transform: "rotate(-1.2deg) scale(1)" },
    ], o);
    hoja.current!.animate([
      { clipPath: contorno(1, 2, w, h) },
      { clipPath: contorno(0.8, 3, w, h), offset: 0.36 },
      { clipPath: contorno(0.36, 4, w, h), offset: 0.66 },
      { clipPath: contorno(0, 0, w, h) },
    ], o);
    arrugas.current!.animate([{ opacity: 1 }, { opacity: 0.95, offset: 0.5 }, { opacity: 0.42 }], o);
    return texto.current!.animate([{ opacity: 0 }, { opacity: 0, offset: 0.42 }, { opacity: 1, offset: 0.9 }, { opacity: 1 }], o);
  }, [x0, y0]);

  useLayoutEffect(() => {
    const { offsetWidth: w, offsetHeight: h } = mover.current!;
    hoja.current!.style.clipPath = contorno(0, 0, w, h);
    animar(true);
  }, [animar]);

  const cerrar = useCallback(() => {
    if (cerrando.current) return;
    cerrando.current = true;
    onArrugar();
    animar(false).onfinish = onCerrar;
  }, [animar, onArrugar, onCerrar]);

  useEffect(() => {
    const tecla = (e: KeyboardEvent) => e.key === "Escape" && cerrar();
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [cerrar]);

  return (
    <div className="bollo" role="dialog" aria-modal="true" aria-label={papel.titulo ?? "Un papel arrugado"} onClick={(e) => e.target === e.currentTarget && cerrar()}>
      <article ref={mover} className={`bollo__hoja${k > 1 ? " bollo__hoja--grande" : ""}`} data-tipo={tipo} style={{ "--k": k, "--renglones": Math.ceil(lineas / columnas) + (columnas > 1 ? 3 : 0), "--columnas": columnas, "--seven": enUna ? 1 : columnas, "--largo": largo } as CSSProperties}>
        <div ref={hoja} className="bollo__papel">
          <div ref={arrugas} className="bollo__arrugas" />
          <div ref={texto} className="bollo__texto" tabIndex={0}>
            {papel.titulo && <h2><Tinta texto={papel.titulo} n={0} /></h2>}
            <div className="bollo__versos">
              {renglones.join("\n").split("\n\n").map((estrofa, e) => (
                <p key={e} className={estrofa.split("\n").length < 9 ? "va-entera" : undefined}>
                  {estrofa.split("\n").map((v, i) => <span key={i} className="renglon"><Tinta texto={v} n={e * 9 + i + 1} />{"\n"}</span>)}
                </p>
              ))}
            </div>
          </div>
        </div>
      </article>
      <button type="button" className="cerrar" onClick={cerrar} aria-label="Volver a hacerlo un bollo" autoFocus>×</button>
    </div>
  );
}

import { useEffect, useRef, useState } from "react";
import { CEPAS } from "../../data/cepas";
import type { Fumada, Gesto } from "./vivo/fumar";
import { armado, contarArmado, cuantosArmados } from "./armado";

interface Props {
  cepa: string;
  onCerrar: () => void;
  /** Terminó de fumarse y el humo ya tapa todo. */
  onFumado: () => void;
}

/** Un frasco en primer plano. Se puede girar, y fumar lo que tiene adentro. */
export function Frasco({ cepa, onCerrar, onFumado }: Props) {
  const lienzo = useRef<HTMLCanvasElement>(null), fumada = useRef<Fumada>(null), fin = useRef(onFumado);
  const [listo, setListo] = useState(false);
  const [paso, setPaso] = useState<string | null>(null);
  const [humo, setHumo] = useState(false);
  /** Lo que le toca hacer a la persona, y en qué parte de la pantalla (en %). */
  const [guia, setGuia] = useState<{ que: Gesto; x: number; y: number } | null>(null);
  const { nombre, tipo, nota } = CEPAS[cepa];
  fin.current = onFumado;

  // Primero se llena todo de humo y recién ahí se vuelve al cuarto.
  useEffect(() => {
    if (!humo) return;
    const t = setTimeout(() => fin.current(), 700);
    return () => clearTimeout(t);
  }, [humo]);

  useEffect(() => {
    let cancelado = false;
    import("./vivo/fumar")
      .then(({ crearFumada }) => (cancelado ? null : crearFumada({ lienzo: lienzo.current!, cepa, armado: armado(cuantosArmados()), onPaso: setPaso, onGesto: (que) => { const d = que && fumada.current?.donde(); setGuia(que && d ? { que, x: d[0], y: d[1] } : null); }, onFin: () => setHumo(true) })))
      .then((f) => {
        if (!f) return;
        if (cancelado) return f.destruir();
        fumada.current = f;
        if (__PRUEBAS__) Object.assign(window, { fumada: f });
        setListo(true);
      })
      .catch((e) => { console.error("No se pudo abrir el frasco:", e); if (!cancelado) onCerrar(); });
    return () => { cancelado = true; fumada.current?.destruir(); fumada.current = null; };
  }, [cepa]);

  // Una vez que se empieza a fumar no se puede saltear ni cerrar: las teclas sirven para armar.
  useEffect(() => {
    if (paso !== null) {
      const armar = (e: KeyboardEvent) => fumada.current?.tecla(e);
      window.addEventListener("keydown", armar);
      return () => window.removeEventListener("keydown", armar);
    }
    const tecla = (e: KeyboardEvent) => e.key === "Escape" && onCerrar();
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [paso, onCerrar]);

  return (
    <div className={`frasco${listo ? " esta-listo" : ""}${paso !== null ? " fumando" : ""}`} data-toca={!!guia} role="dialog" aria-modal="true" aria-label={`Frasco de ${nombre}`}>
      <canvas ref={lienzo} />
      {paso === null ? (
        <section className="libro-mano frasco__ficha">
          <h2>{nombre}</h2>
          <p>{tipo}</p>
          <p className="libro-mano__ayuda">{nota}</p>
          <button type="button" disabled={!listo} onClick={() => { setPaso(""); fumada.current?.fumar(); contarArmado(); }} autoFocus>Fumar</button>{" "}
          <button type="button" className="frasco__guardar" onClick={onCerrar}>Volver a guardarlo</button>
        </section>
      ) : (
        <p className="solo-lectores" role="status" key={paso} hidden={!paso}>{paso}</p>
      )}
      {guia && (
        <svg key={guia.que} className={`frasco__guia frasco__guia--${guia.que}`} style={{ left: `${guia.x}%`, top: `${guia.y}%` }} viewBox="-50 -50 100 100" aria-hidden="true">
          {guia.que === "picar" && <path d="M-40 6A42 17 0 0 0 40 6M-40 6l-3 14M-40 6l13 5M40 6l3 14M40 6l-13 5" />}
          {guia.que === "enrolar" && <path d="M0-34V34M0-34l-9 11M0-34l9 11M0 34l-9-11M0 34l9-11" />}
          {guia.que === "prender" && <><circle r="13" /><circle r="25" /></>}
        </svg>
      )}
      <div className="frasco__humo" data-lleno={humo} aria-hidden="true" />
    </div>
  );
}

import { useEffect, useRef, useState } from "react";
import { CEPAS } from "../../data/cepas";
import type { Fumada, Gesto, Pedido } from "./vivo/fumar";
import { armado, contarArmado, cuantosArmados } from "./armado";

interface Props {
  cepa: string;
  onCerrar: () => void;
  /** Terminó de fumarse y el humo ya tapa todo. */
  onFumado: () => void;
}

/** El cartel, si las flechitas no alcanzaron. */
const CARTELES: Record<Gesto, string> = { picar: "girá la tapa", enrolar: "enrolá: arriba y abajo", cerrar: "ahora, hacia arriba", chispa: "deslizá la ruedita", acercar: "llevá la llama a la punta" };
const FLECHAS: Record<Gesto, string> = {
  picar: "M-46 -4A46 21 0 1 0 30 -16M30-16l9 11M30-16l14-3",
  enrolar: "M0-36V36M0-36l-10 12M0-36l10 12M0 36l-10-12M0 36l10-12",
  cerrar: "M0 36V-36M0-36l-10 12M0-36l10 12",
  chispa: "M0-34V34M0 34l-14-16M0 34l14-16",
  acercar: "M-40 0H40M40 0l-16-13M40 0l-16 13",
};

/** Un frasco en primer plano. Se puede girar, y fumar lo que tiene adentro. */
export function Frasco({ cepa, onCerrar, onFumado }: Props) {
  const lienzo = useRef<HTMLCanvasElement>(null), fumada = useRef<Fumada>(null), fin = useRef(onFumado);
  const [listo, setListo] = useState(false);
  const [paso, setPaso] = useState<string | null>(null);
  const [humo, setHumo] = useState(false);
  /** Lo que le toca hacer a la persona, y dónde van las flechitas. */
  const [guia, setGuia] = useState<(Pedido & ReturnType<Fumada["donde"]>) | null>(null);
  /** Una vez prendido no se corta; mientras se arma, se puede dejar. */
  const [prendido, setPrendido] = useState(false), yaPrendido = useRef(false);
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
      .then(({ crearFumada }) => (cancelado ? null : crearFumada({ lienzo: lienzo.current!, cepa, armado: armado(cuantosArmados()), onPaso: setPaso, onGesto: (p) => setGuia(p && fumada.current ? { ...p, ...fumada.current.donde() } : null), onPrendido: () => { yaPrendido.current = true; setPrendido(true); }, onFin: () => setHumo(true) })))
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

  // Mira `yaPrendido` y no `prendido`: en un equipo lento, Escape podía llegar antes que el cambio y cortar el porro ya prendido.
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => { if (e.key !== "Escape") { if (!(e.target instanceof HTMLButtonElement)) fumada.current?.tecla(e); } else if (!yaPrendido.current) onCerrar(); };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [onCerrar]);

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
        <>
          <p className="solo-lectores" role="status">{guia ? CARTELES[guia.que] : paso}</p>
          {!prendido && <button type="button" className="cerrar" onClick={onCerrar} aria-label="Dejar el porro">×</button>}
        </>
      )}
      {!!guia?.ayuda && (
        <svg key={guia.que} className={`frasco__guia frasco__guia--${guia.que}`} style={{ left: guia.x, top: guia.y, width: guia.largo, rotate: `${guia.giro}deg` }} viewBox="-50 -50 100 100" aria-hidden="true">
          <path d={FLECHAS[guia.que]} />
        </svg>
      )}
      {guia?.ayuda === 2 && <p className="frasco__cartel" aria-hidden="true">{CARTELES[guia.que]}</p>}
      <div className="frasco__humo" data-lleno={humo} aria-hidden="true" />
    </div>
  );
}

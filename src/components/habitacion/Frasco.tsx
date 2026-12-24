import { useEffect, useRef, useState } from "react";
import { CEPAS } from "./vivo/frasco";
import type { Fumada } from "./vivo/fumar";
import { apagarSitar, empezarSitar } from "./vivo/sitar";

interface Props {
  cepa: string;
  onCerrar: () => void;
  /** Terminó de fumarse y el humo ya tapa todo. */
  onFumado: () => void;
}

/** Un frasco en primer plano. Se puede girar, y fumar lo que tiene adentro. */
export function Frasco({ cepa, onCerrar, onFumado }: Props) {
  const lienzo = useRef<HTMLCanvasElement>(null), fumada = useRef<Fumada>(null), fin = useRef(onFumado), sigue = useRef(false);
  const [listo, setListo] = useState(false);
  const [paso, setPaso] = useState<string | null>(null);
  const [humo, setHumo] = useState(false);
  const { nombre, tipo, nota } = CEPAS[cepa];
  fin.current = onFumado;

  const terminar = () => {
    if (humo) return;
    setHumo(true);
  };
  // Primero se llena todo de humo y recién ahí se vuelve al cuarto.
  useEffect(() => {
    if (!humo) return;
    const t = setTimeout(() => { sigue.current = true; fin.current(); }, 700);
    return () => clearTimeout(t);
  }, [humo]);

  useEffect(() => {
    let cancelado = false;
    import("./vivo/fumar")
      .then(({ crearFumada }) => (cancelado ? null : crearFumada({ lienzo: lienzo.current!, cepa, onPaso: setPaso, onFin: () => setHumo(true) })))
      .then((f) => {
        if (!f) return;
        if (cancelado) return f.destruir();
        fumada.current = f;
        if (import.meta.env.DEV) Object.assign(window, { fumada: f });
        setListo(true);
      })
      .catch((e) => { console.error("No se pudo abrir el frasco:", e); if (!cancelado) onCerrar(); });
    return () => { cancelado = true; fumada.current?.destruir(); fumada.current = null; if (!sigue.current) apagarSitar(0.8); }; // si se terminó de fumar, el sitar sigue durante el viaje
  }, [cepa]);

  useEffect(() => {
    const tecla = (e: KeyboardEvent) => e.key === "Escape" && !humo && onCerrar();
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [humo, onCerrar]);

  return (
    <div className={`frasco${listo ? " esta-listo" : ""}${paso !== null ? " fumando" : ""}`} role="dialog" aria-modal="true" aria-label={`Frasco de ${nombre}`}>
      <canvas ref={lienzo} />
      {paso === null ? (
        <section className="libro-mano frasco__ficha">
          <h2>{nombre}</h2>
          <p>{tipo}</p>
          <p className="libro-mano__ayuda">{nota}</p>
          <button type="button" disabled={!listo} onClick={() => { setPaso(""); fumada.current?.fumar(); empezarSitar(); }} autoFocus>Fumar</button>{" "}
          <button type="button" className="frasco__guardar" onClick={onCerrar}>Volver a guardarlo</button>
        </section>
      ) : (
        <>
          <p className="libro-aviso" role="status" key={paso} hidden={!paso}>{paso}</p>
          <button type="button" className="papelito papelito--ordenar" onClick={terminar}>Saltear</button>
        </>
      )}
      <div className="frasco__humo" data-lleno={humo} aria-hidden="true" />
    </div>
  );
}

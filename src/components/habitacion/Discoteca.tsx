import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { DISCOS, anio, minutos, tapa, tapaChica, tieneLetra, type Disco } from "./datos";
import { caja } from "./pantalla";
import { sacarVinilo } from "./vivo/sonidos";
import type { Desde } from "./vivo/tocadiscos";

interface Props {
  /** Si viene, se abre directo en ese disco. */
  inicial?: string;
  /** El tema que está puesto. */
  puesto?: string;
  onCerrar: () => void;
  onLetra: (cancion: string) => void;
  /** Va al tocadiscos, desde ese tema. `desde` es dónde se lo ve en la pantalla. */
  onEscuchar: (disco: Disco, tema: number, desde: Desde) => void;
}

/** Del más nuevo al más viejo. */
const TAPAS = [...DISCOS].reverse();
/** Dónde flota cada tapa (en % de la pantalla) y cuánto se tuerce. */
const LUGARES = [
  [13, 23, -5], [31.5, 20, 3], [50, 24, -2], [68.5, 20, 5], [86, 25, -4],
  [14, 53, 4], [32, 50, -4], [50.5, 54, 3], [68, 50, -3], [87, 54, 5],
  [20, 80, 4], [40, 82, -4], [60, 79, 3], [80, 82, -3],
] as const;
/** Lo mismo con el celular parado: tres por fila. */
const PARADOS = [[20, 15, -5], [51, 13, 3], [81, 16, -3], [19, 32.5, 4], [50, 31, -3], [80, 33.5, 5], [20, 50, -4], [51, 49, 4], [81, 51, -3], [19, 67.5, 3], [50, 66.5, -4], [80, 68.5, 3], [34, 85, -3], [66, 85.5, 4]] as const;
/** Cuánto tarda en irse esta pantalla cuando el disco sale para el tocadiscos. */
const SE_VA = 420;


export function Discoteca({ inicial, puesto, onCerrar, onLetra, onEscuchar }: Props) {
  const [elegido, setElegido] = useState<Disco | null>(() => DISCOS.find((d) => d.id === inicial) ?? null), [seVa, setSeVa] = useState(false);
  const tapas = useRef(new Map<string, HTMLElement>());

  useEffect(() => {
    const tecla = (e: KeyboardEvent) => { if (e.key === "Escape") { if (elegido) setElegido(null); else onCerrar(); } };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [elegido, onCerrar]);
  const cerrar = useRef(onCerrar);
  cerrar.current = onCerrar;
  useEffect(() => { if (!seVa) return; const t = setTimeout(() => cerrar.current(), SE_VA); return () => clearTimeout(t); }, [seVa]);

  return (
    <div className={`discoteca${seVa ? " discoteca--se-va" : ""}`} inert={seVa} role="dialog" aria-modal="true" aria-label="Discos de Mandarina Extrema">
      <div className="letras__fondo" onClick={onCerrar} />
      {!elegido && <button type="button" className="cerrar" onClick={onCerrar} aria-label="Volver a la habitación" autoFocus>×</button>}

      <div className={`tapas${elegido ? " tapas--lejos" : ""}`} inert={!!elegido}>
        {TAPAS.map((d, i) => {
          const [x, y, giro] = LUGARES[i % LUGARES.length], [px, py] = PARADOS[i % PARADOS.length];
          return (
            <button key={d.id} type="button" className={`suelta${d.temas.length > 1 ? " suelta--larga" : ""}`} style={{ "--ax": x, "--ay": y, "--px": px, "--py": py, "--giro": `${giro}deg`, "--i": i } as CSSProperties} onClick={() => setElegido(d)} aria-label={`Ver ${d.titulo}, ${anio(d.fecha)}`}>
              <span className="suelta__flota">
                <img ref={(el) => { if (el) tapas.current.set(d.id, el); }} srcSet={`${tapaChica(d)} 360w, ${tapa(d)} 640w`} sizes="(orientation: portrait) 27vw, 17.5vw" src={tapa(d)} alt="" draggable={false} />
                <span className="suelta__titulo">{d.titulo}</span>
              </span>
            </button>
          );
        })}
      </div>

      {elegido && <Estuche key={elegido.id} disco={elegido} puesto={puesto} origen={() => (inicial === elegido.id ? undefined : tapas.current.get(elegido.id))} onCerrar={() => setElegido(null)} onLetra={onLetra} onEscuchar={(i, desde) => { setSeVa(true); onEscuchar(elegido, i, desde); }} />}
    </div>
  );
}

interface EstucheProps {
  disco: Disco;
  puesto?: string;
  /** La tapa que se tocó: el sobre sale de ahí. */
  origen: () => HTMLElement | undefined;
  onCerrar: () => void;
  onLetra: (cancion: string) => void;
  onEscuchar: (tema: number, desde: Desde) => void;
}

/** El disco en primer plano: el sobre, con el vinilo asomado, y lo que se puede hacer con él. */
function Estuche({ disco, puesto, origen, onCerrar, onLetra, onEscuchar }: EstucheProps) {
  const sobre = useRef<HTMLDivElement>(null), vinilo = useRef<HTMLDivElement>(null);
  const largo = disco.temas.length > 1, [unico] = disco.temas;

  useLayoutEffect(() => {
    const o = origen(), a = o && caja(o), b = caja(sobre.current!), E = "cubic-bezier(.3,.8,.3,1)";
    const desde = a ? `translate(${a.x + a.ancho / 2 - b.x - b.ancho / 2}px, ${a.y + a.alto / 2 - b.y - b.alto / 2}px) scale(${o.offsetWidth / sobre.current!.offsetWidth})` : "translateY(30%) scale(.6)";
    const animaciones = [
      sobre.current!.animate([{ transform: desde, opacity: a ? 1 : 0 }, { transform: "none", opacity: 1 }], { duration: 560, easing: E }),
      vinilo.current!.animate([{ transform: "translateX(-47%) rotate(-80deg)", opacity: 0 }, { transform: "translateX(-47%) rotate(-80deg)", opacity: 1, offset: 0.01 }, { transform: "none", opacity: 1 }], { delay: 520, duration: 850, easing: "cubic-bezier(.35,0,.2,1)", fill: "backwards" }),
    ];
    const t = setTimeout(sacarVinilo, 540);
    return () => { clearTimeout(t); animaciones.forEach((x) => x.cancel()); };
    // Solo al elegir el disco.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const escuchar = (i: number) => {
    // Lo que gira en la animación agranda su caja: se mide con el ancho propio.
    const c = caja(vinilo.current!);
    onEscuchar(i, [c.x + c.ancho / 2, c.y + c.alto / 2, vinilo.current!.offsetWidth]);
  };

  return (
    <div className={`estuche${largo ? " estuche--largo" : ""}`} role="dialog" aria-modal="true" aria-label={disco.titulo}>
      <button type="button" className="cerrar" onClick={onCerrar} aria-label="Ver los otros discos">×</button>
      <div className="estuche__disco">
        <div ref={vinilo} className="vinilo" aria-hidden="true"><img src={tapa(disco)} alt="" draggable={false} /></div>
        <div ref={sobre} className="sobre"><img style={{ background: `url(${tapaChica(disco)}) center / cover` }} src={tapa(disco)} alt={`Tapa de ${disco.titulo}`} draggable={false} /></div>
      </div>
      <div className="estuche__ficha">
        <h2>{disco.titulo} <small>{anio(disco.fecha)}</small></h2>
        {largo && (
          <ol className="lista-temas">
            {disco.temas.map((t, i) => (
              <li key={t.id} className={t.id === puesto ? "es-actual" : undefined}>
                <button type="button" onClick={() => escuchar(i)} aria-label={`Escuchar ${t.titulo}`}><i>{i + 1}.</i> <span>{t.titulo}</span></button>
                <span className="lista-temas__mas">
                  {t.video && <a href={t.video} target="_blank" rel="noopener noreferrer" aria-label={`Ver el video de ${t.titulo}`}>video</a>}
                  {tieneLetra(t.cancion) && <button type="button" onClick={() => onLetra(t.cancion)} aria-label={`Leer la letra de ${t.titulo}`}>letra</button>}
                  <small>{minutos(t.ms / 1000)}</small>
                </span>
              </li>
            ))}
          </ol>
        )}
        <p className="estuche__acciones">
          <button type="button" className="boton-papel" onClick={() => escuchar(0)} autoFocus>Escuchar</button>
          {!largo && unico.video && <a className="boton-papel boton-papel--claro" href={unico.video} target="_blank" rel="noopener noreferrer">Ver video</a>}
          {!largo && tieneLetra(unico.cancion) && <button type="button" className="boton-papel boton-papel--suelto" onClick={() => onLetra(unico.cancion)}>Leer la letra</button>}
        </p>
      </div>
    </div>
  );
}

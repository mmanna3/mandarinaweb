import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { DISCOS, anio, tapa, tieneLetra, type Disco } from "./datos";
import { caja } from "./pantalla";
import type { Spotify } from "./useSpotify";
import { apoyarPua, sacarVinilo } from "./vivo/sonidos";

interface Props {
  spotify: Spotify;
  /** Si viene, se pone directo ese disco. */
  inicial?: string;
  onCerrar: () => void;
  onLetra: (cancion: string) => void;
  /** Se está cambiando el disco: lo que sonaba hace silencio. */
  onCambio: (cambiando: boolean) => void;
}

/** Del más nuevo al más viejo. */
const TAPAS = [...DISCOS].reverse();
/** Dónde flota cada tapa (en % de la pantalla) y cuánto se tuerce. Abajo a la izquierda va el reproductor. */
const LUGARES = [
  [13, 23, -5], [31.5, 20, 3], [50, 24, -2], [68.5, 20, 5], [86, 25, -4],
  [14, 53, 4], [32, 50, -4], [50.5, 54, 3], [68, 50, -3], [87, 54, 5],
  [37, 80, 4], [54, 83, -4], [70.5, 80, 3], [87, 83, -3],
] as const;
/** Cuánto tarda en salir del sobre y quedar girando. */
const DURA = 2500;

/** Un círculo hecho a mano. */
const redondel = (x: number, y: number, r: number, semilla = 0) =>
  `M${Array.from({ length: 72 }, (_, i) => { const a = (i / 72) * Math.PI * 2, m = Math.min(0.3, r * 0.018), d = r + m * Math.sin(a * 3 + semilla) + m * 0.6 * Math.sin(a * 7 + semilla * 2.3); return `${(x + Math.cos(a) * d).toFixed(2)} ${(y + Math.sin(a) * d).toFixed(2)}`; }).join("L")}z`;

const quieto = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function Discoteca({ spotify, inicial, onCerrar, onLetra, onCambio }: Props) {
  const [elegido, setElegido] = useState<Disco | null>(() => DISCOS.find((d) => d.id === inicial) ?? null);
  const tapas = useRef(new Map<string, HTMLElement>());

  useEffect(() => {
    const tecla = (e: KeyboardEvent) => { if (e.key === "Escape") { if (elegido) setElegido(null); else onCerrar(); } };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [elegido, onCerrar]);

  return (
    <div className="discoteca" role="dialog" aria-modal="true" aria-label="Discos de Mandarina Extrema">
      <div className="letras__fondo" onClick={onCerrar} />
      {!elegido && <button type="button" className="cerrar" onClick={onCerrar} aria-label="Volver a la habitación" autoFocus>×</button>}

      <div className={`tapas${elegido ? " tapas--lejos" : ""}`} inert={!!elegido}>
        {TAPAS.map((d, i) => {
          const [x, y, giro] = LUGARES[i % LUGARES.length];
          return (
            <button key={d.id} type="button" className={`suelta${d.temas.length > 1 ? " suelta--larga" : ""}`} style={{ "--x": x, "--y": y, "--giro": `${giro}deg`, "--i": i } as CSSProperties} onClick={() => setElegido(d)} aria-label={`Poner ${d.titulo}, ${anio(d.fecha)}`}>
              <span className="suelta__flota">
                <img ref={(el) => { if (el) tapas.current.set(d.id, el); }} src={tapa(d)} alt="" draggable={false} />
                <span className="suelta__titulo">{d.titulo}</span>
              </span>
            </button>
          );
        })}
      </div>

      {elegido && <Tocadiscos key={elegido.id} disco={elegido} origen={() => (inicial === elegido.id ? undefined : tapas.current.get(elegido.id))} spotify={spotify} onCerrar={() => setElegido(null)} onLetra={onLetra} onCambio={onCambio} />}
    </div>
  );
}

interface TocadiscosProps {
  disco: Disco;
  /** La tapa que se tocó: el sobre sale de ahí. */
  origen: () => HTMLElement | undefined;
  spotify: Spotify;
  onCerrar: () => void;
  onLetra: (cancion: string) => void;
  onCambio: (cambiando: boolean) => void;
}

/** El sobre en primer plano: sale el vinilo, se apoya en el plato, baja la púa y empieza a sonar. */
function Tocadiscos({ disco, origen, spotify, onCerrar, onLetra, onCambio }: TocadiscosProps) {
  const { actual, sonando, reproducir, preparar } = spotify;
  const puesto = disco.temas.find((t) => t.id === actual?.id), suena = !!puesto && sonando;
  const [paso, setPaso] = useState<"sale" | "gira" | "suena">(() => (quieto() ? "suena" : "sale"));
  const sobre = useRef<HTMLDivElement>(null), vinilo = useRef<HTMLButtonElement>(null), base = useRef<HTMLDivElement>(null);
  const acciones = useRef({ reproducir, onCambio });
  acciones.current = { reproducir, onCambio };

  useLayoutEffect(() => {
    // Si ya estaba puesto un tema de este disco, sigue donde estaba.
    const tocar = () => { if (!suena) acciones.current.reproducir(disco.temas, puesto ? disco.temas.indexOf(puesto) : 0); };
    if (paso === "suena") return tocar();
    if (!puesto) preparar(disco.temas);
    acciones.current.onCambio(true);
    const l = sobre.current!.offsetWidth, o = origen(), a = o && caja(o), b = caja(sobre.current!);
    const desde = a ? `translate(${a.x + a.ancho / 2 - b.x - b.ancho / 2}px, ${a.y + a.alto / 2 - b.y - b.alto / 2}px) scale(${o.offsetWidth / l})` : `translate(${0.72 * l}px, ${0.3 * l}px) scale(.6)`;
    const E = "cubic-bezier(.4,0,.2,1)", opciones: KeyframeAnimationOptions = { duration: DURA, fill: "backwards" }, x = (n: number) => `${n * l}px`;
    const animaciones = [
      // El sobre viene al medio, espera a que salga el disco y se corre.
      sobre.current!.animate([{ transform: desde, opacity: a ? 1 : 0, easing: E }, { transform: `translateX(${x(0.72)}) scale(1.06)`, opacity: 1, offset: 0.2 }, { transform: `translateX(${x(0.72)}) scale(1.06)`, offset: 0.4, easing: E }, { transform: "none", offset: 0.68 }, { transform: "none" }], opciones),
      vinilo.current!.animate([
        { transform: `translateX(${x(-0.47)}) scale(.94)`, opacity: 0 }, { transform: `translateX(${x(-0.47)}) scale(.94)`, opacity: 0, offset: 0.2 },
        { transform: `translateX(${x(-0.47)}) scale(.94)`, opacity: 1, offset: 0.21, easing: E },
        { transform: `translateX(${x(0.11)}) scale(.94) rotate(40deg)`, offset: 0.42, easing: "ease-in-out" },
        { transform: `translate(${x(0.24)}, ${x(-0.17)}) scale(1.1) rotate(70deg)`, offset: 0.56, easing: "ease-in-out" },
        { transform: `translate(0, ${x(-0.05)}) scale(1.07) rotate(90deg)`, offset: 0.71, easing: "ease-in" },
        { transform: "none", offset: 0.79 }, { transform: "none" },
      ], opciones),
      base.current!.animate([{ transform: `translateX(${x(1.4)})`, opacity: 0 }, { transform: `translateX(${x(1.4)})`, opacity: 0, offset: 0.3, easing: "cubic-bezier(.2,.8,.2,1)" }, { transform: "none", opacity: 1, offset: 0.62 }, { transform: "none" }], opciones),
    ];
    let listo = false;
    const relojes = [
      setTimeout(sacarVinilo, DURA * 0.21),
      setTimeout(() => { setPaso("gira"); }, DURA * 0.79),
      setTimeout(apoyarPua, DURA * 0.94),
      setTimeout(() => { listo = true; setPaso("suena"); if (puesto) tocar(); acciones.current.onCambio(false); }, DURA),
    ];
    return () => { relojes.forEach(clearTimeout); animaciones.forEach((x) => x.cancel()); if (!listo) acciones.current.onCambio(false); };
    // Solo al elegir el disco.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Una vez que sonó, la púa sube si se pausa o si sigue otro tema que no es de este disco.
  const [sono, setSono] = useState(false);
  if (suena && !sono) setSono(true);
  // En el iPhone, Safari no deja arrancar un tema que tardó en cargar: la púa se levanta y queda el ▶ para tocar.
  const [tarda, setTarda] = useState(false);
  useEffect(() => { if (paso !== "suena" || sono) return; const t = setTimeout(() => setTarda(true), 3500); return () => clearTimeout(t); }, [paso, sono]);
  const gira = paso === "gira" || (paso === "suena" && (suena || !(sono || tarda)));
  const tema = puesto ?? disco.temas[0];

  return (
    <div className={`plato${gira ? " plato--gira" : ""}${paso === "suena" ? " plato--listo" : ""}`} role="dialog" aria-modal="true" aria-label={disco.titulo}>
      <button type="button" className="cerrar" onClick={onCerrar} aria-label="Ver los otros discos" autoFocus>×</button>
      <div className="plato__mesa">
        <div ref={base} className="plato__base" aria-hidden="true">
          <svg viewBox="0 0 135 110">
            <defs>
              <linearGradient id="madera" x2="0" y2="1"><stop stopColor="#a9683a" /><stop offset="1" stopColor="#7c4524" /></linearGradient>
            </defs>
            <g stroke="#2a1408" strokeWidth="1.1">
              <path d="M3.4 12v90q.2 5.2 5.4 5.2 60-.9 118 .1 5-.4 5.2-5.3V12z" fill="#56301a" />
              <path d="M8.2 3.3q62-.9 118.6.1 5 .3 5.2 5.2.8 46-.1 88-.2 5-5.2 5.3-58 .8-117.9-.2-5.1-.2-5.4-5.2-.8-46 .1-88 .1-4.9 4.7-5.2z" fill="url(#madera)" />
              <path d="M8 20q40-5 118 1M7 88q50 6 121-2M9 55q8-2 14 0M106 60q12 3 22 0M8 38q9 2 12 1M104 95q10-2 23 1" fill="none" stroke="#5f3319" strokeWidth=".6" opacity=".7" />
              <path d={redondel(52, 52.5, 48)} fill="#cdb07a" />
              <path d={redondel(52, 52.5, 45.4, 2)} fill="#2b211b" />
              <path d={redondel(117, 22, 10, 1)} fill="#cdb07a" /><path d={redondel(117, 22, 6.4, 3)} fill="#3a2a20" />
              <path d={redondel(116, 90, 5.4, 4)} fill="#e8d6ae" /><path d="M116 90l2.6-3.6" fill="none" />
            </g>
          </svg>
        </div>
        <button ref={vinilo} type="button" className="vinilo" disabled={paso !== "suena"} onClick={() => reproducir(disco.temas, disco.temas.indexOf(tema))} aria-label={suena ? "Pausar" : "Reproducir"}>
          <span className="vinilo__disco"><img src={tapa(disco)} alt="" draggable={false} /></span>
          <span className="vinilo__brillo" />
          {paso === "suena" && !gira && <svg className="vinilo__play" viewBox="0 0 24 24" aria-hidden="true"><path d="M8.30 5.20q-.2 6.80.1 13.70 5.80-3.10 11.10-6.90-5.30-3.90-11.20-6.80z" /></svg>}
        </button>
        <svg className="plato__brazo" viewBox="0 0 135 110" aria-hidden="true">
          <g className="plato__pua" stroke="#2a1408" strokeWidth="1" strokeLinejoin="round">
            <path d="M115.4 10h3.2v53l-1.2 9h-2.6l.6-9z" fill="#dcd2bb" />
            <rect x="113.4" y="4" width="7.2" height="9" rx="1.6" fill="#8c7a5c" />
            <path d="M113 71h5.6l-.8 11h-4.6z" fill="#b3562a" />
            <circle cx="117" cy="22" r="3" fill="#e8d6ae" />
          </g>
        </svg>
        <div ref={sobre} className="sobre"><img src={tapa(disco)} alt={`Tapa de ${disco.titulo}`} draggable={false} /></div>
      </div>

      <div className="plato__ficha">
        <h2>{disco.titulo} <small>{anio(disco.fecha)}</small></h2>
        {disco.temas.length > 1 && (
          <ol className="plato__temas">
            {disco.temas.map((t, i) => <li key={t.id}><button type="button" disabled={paso !== "suena"} className={t === puesto ? "es-actual" : undefined} onClick={() => reproducir(disco.temas, i)}>{i + 1}. {t.titulo}</button></li>)}
          </ol>
        )}
        <p>
          {(disco.temas.length === 1 || puesto) && tieneLetra(tema.cancion) && <button type="button" onClick={() => onLetra(tema.cancion)}>Leer la letra</button>}
          {disco.temas.length === 1 && tema.video && <a href={tema.video} target="_blank" rel="noopener noreferrer">Ver el video</a>}
        </p>
      </div>
    </div>
  );
}

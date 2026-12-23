import { useCallback, useEffect, useState, type CSSProperties, type PointerEvent, useRef } from "react";
import { DISCOS, anio, duracion, tapa, tieneLetra, type Disco } from "./datos";
import type { Spotify } from "./useSpotify";

interface Props {
  spotify: Spotify;
  onCerrar: () => void;
  onLetra: (cancion: string) => void;
}

/** Del disco más nuevo al más viejo, cada uno en su orden. */
const TODAS = [...DISCOS].reverse().flatMap((disco) => disco.temas.map((tema) => ({ tema, disco })));
const TEMAS = TODAS.map((x) => x.tema);

const Triangulo = ({ pausa = false }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d={pausa ? "M7 5h4v14H7zM13 5h4v14h-4z" : "M8 5.5v13l11-6.5z"} fill="currentColor" />
  </svg>
);

function Lomo({ disco }: { disco: Disco }) {
  const style = {
    "--lomo-bg": disco.borde,
    "--lomo-fg": disco.bordeTexto,
    "--largo": disco.titulo.length,
    "--lomo-arte": `url("${tapa(disco)}")`,
  } as CSSProperties;
  return (
    <span className="lomo" style={style} aria-hidden="true">
      <span className="lomo__texto">
        <span className="lomo__titulo">{disco.titulo}</span>
        <span className="lomo__anio">{anio(disco.fecha)}</span>
      </span>
    </span>
  );
}

export function Discoteca({ spotify, onCerrar, onLetra }: Props) {
  const [vista, setVista] = useState<"discos" | "canciones">("discos");
  const [abierto, setAbierto] = useState<number | null>(null);
  const { actual, sonando, reproducir } = spotify;

  useEffect(() => {
    if (abierto !== null) return;
    const tecla = (e: KeyboardEvent) => e.key === "Escape" && onCerrar();
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [abierto, onCerrar]);

  return (
    <div className="discoteca" role="dialog" aria-modal="true" aria-label="Discoteca de Mandarina Extrema">
      <div className="discoteca__pared" onClick={onCerrar} />
      <button type="button" className="cerrar" onClick={onCerrar} aria-label="Volver a la habitación" autoFocus>
        ×
      </button>

      <div className="discoteca__centro">
        <header className="barra">
          <div className="placa">
            <i className="placa__tornillo" />
            <h2>
              DISCOTECA<span>de Mandarina Extrema</span>
            </h2>
            <i className="placa__tornillo" />
          </div>
          <div className="solapas">
            {(["discos", "canciones"] as const).map((v) => (
              <button key={v} type="button" className="solapa" aria-pressed={vista === v} onClick={() => setVista(v)}>
                {v === "discos" ? "Discos" : "Todas las canciones"}
              </button>
            ))}
          </div>
        </header>

        <div className="mueble">
          <div className="mueble__corona" />
          <div className="mueble__fondo">
            {vista === "discos" ? (
              <div className="estante">
                {DISCOS.map((d, i) => (
                  <button
                    key={d.id}
                    type="button"
                    className={`ranura${abierto === i ? " ranura--afuera" : ""}${d.temas.some((t) => t.id === actual?.id) ? " ranura--puesto" : ""}`}
                    style={{ "--i": i } as CSSProperties}
                    title={`${d.titulo} (${anio(d.fecha)})`}
                    aria-label={`${d.titulo}, ${anio(d.fecha)}`}
                    onClick={() => setAbierto(i)}
                  >
                    <Lomo disco={d} />
                  </button>
                ))}
              </div>
            ) : (
              <ol className="lista">
                {TODAS.map(({ tema, disco }, i) => {
                  const puesto = actual?.id === tema.id;
                  return (
                    <li key={tema.id}>
                      <button type="button" className={puesto ? "es-actual" : ""} onClick={() => reproducir(TEMAS, i)}>
                        <span className="lista__tapa">
                          <img src={tapa(disco)} alt="" loading="lazy" />
                          <Triangulo pausa={puesto && sonando} />
                        </span>
                        <span className="lista__titulo">
                          {tema.titulo}
                          <small>
                            {disco.temas.length > 1 ? disco.titulo : "single"} · {anio(disco.fecha)}
                          </small>
                        </span>
                        <span className="lista__dur">{duracion(tema.ms)}</span>
                      </button>
                    </li>
                  );
                })}
              </ol>
            )}
          </div>
          <div className="mueble__tabla" />
          <div className="mueble__zocalo" />
        </div>
      </div>

      {abierto !== null && (
        <EnLaMano indice={abierto} spotify={spotify} onIr={setAbierto} onCerrar={() => setAbierto(null)} onLetra={onLetra} />
      )}
    </div>
  );
}

interface EnLaManoProps {
  indice: number;
  spotify: Spotify;
  onIr: (i: number) => void;
  onCerrar: () => void;
  onLetra: (cancion: string) => void;
}

/** El disco en la mano: entra de lomo, gira hasta la tapa y se puede dar vuelta. */
function EnLaMano({ indice, spotify, onIr, onCerrar, onLetra }: EnLaManoProps) {
  const disco = DISCOS[indice];
  const { actual, sonando, reproducir } = spotify;
  const [pose, setPose] = useState<"entra" | "tapa" | "dorso">("entra");
  const [arrastre, setArrastre] = useState(0);
  const inicio = useRef<{ x: number; y: number } | null>(null);

  const mover = useCallback((n: number) => onIr((indice + n + DISCOS.length) % DISCOS.length), [indice, onIr]);
  const girar = () => setPose((p) => (p === "dorso" ? "tapa" : "dorso"));

  useEffect(() => {
    setPose("entra");
    let b = 0;
    const a = requestAnimationFrame(() => (b = requestAnimationFrame(() => setPose("tapa"))));
    return () => {
      cancelAnimationFrame(a);
      cancelAnimationFrame(b);
    };
  }, [disco.id]);

  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCerrar();
      else if (e.key === "ArrowLeft") mover(-1);
      else if (e.key === "ArrowRight") mover(1);
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [mover, onCerrar]);

  const soltar = (e: PointerEvent) => {
    const s = inicio.current;
    inicio.current = null;
    setArrastre(0);
    if (!s) return;
    const dx = e.clientX - s.x;
    if (Math.abs(dx) > 60) mover(dx < 0 ? 1 : -1);
    else if (Math.abs(dx) < 8 && Math.abs(e.clientY - s.y) < 8) girar();
  };

  const puesto = disco.temas.find((t) => t.id === actual?.id);
  const suena = Boolean(puesto && sonando);
  const elegido = puesto ?? disco.temas[0];
  const style = { "--arrastre": `${arrastre}px`, "--sobre-bg": disco.fondo } as CSSProperties;

  return (
    <div className="mano" role="dialog" aria-modal="true" aria-label={disco.titulo} style={style}>
      <div className="mano__fondo" onClick={onCerrar} />
      <button type="button" className="cerrar" onClick={onCerrar} aria-label="Guardar el disco" autoFocus>
        ×
      </button>

      <div
        className="mano__escena"
        onPointerDown={(e) => {
          inicio.current = { x: e.clientX, y: e.clientY };
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => inicio.current && setArrastre(e.clientX - inicio.current.x)}
        onPointerUp={soltar}
        onPointerCancel={() => {
          inicio.current = null;
          setArrastre(0);
        }}
      >
        <div className={`sobre sobre--${pose}${arrastre ? " sobre--arrastra" : ""}`}>
          <div className={`vinilo${suena ? " vinilo--gira" : ""}`}>
            <div className="vinilo__disco">
              <img src={tapa(disco)} alt="" draggable={false} />
            </div>
            <div className="vinilo__brillo" />
          </div>
          <div className="sobre__cara sobre__tapa">
            <img src={tapa(disco)} alt={`Tapa de ${disco.titulo}`} draggable={false} />
          </div>
          <div className="sobre__cara sobre__dorso">
            <div className="sobre__encabezado">
              <b>Mandarina Extrema</b>
              <span>{disco.titulo}</span>
            </div>
            <ol onPointerDown={(e) => e.stopPropagation()}>
              {disco.temas.map((t, i) => (
                <li key={t.id}>
                  <button
                    type="button"
                    tabIndex={pose === "dorso" ? 0 : -1}
                    className={actual?.id === t.id ? "es-actual" : ""}
                    onClick={() => reproducir(disco.temas, i)}
                  >
                    <span>{i + 1}</span>
                    <span>{t.titulo}</span>
                    <span>{duracion(t.ms)}</span>
                  </button>
                </li>
              ))}
            </ol>
            <div className="sobre__pie">
              {disco.temas.length > 1 ? `${disco.temas.length} temas` : "Single"} · {anio(disco.fecha)}
            </div>
          </div>
          <div className="sobre__cara sobre__canto">
            <Lomo disco={disco} />
          </div>
        </div>
      </div>

      <div className="mano__info" key={disco.id}>
        <div className="mano__artista">{disco.temas.length === 1 ? disco.temas[0].artista : "Mandarina Extrema"}</div>
        <div className="mano__titulo">{disco.titulo}</div>
        <div className="mano__meta">
          {puesto && disco.temas.length > 1
            ? `Suena: ${puesto.titulo}`
            : `${disco.temas.length > 1 ? `${disco.temas.length} temas` : `Single · ${duracion(disco.temas[0].ms)}`} · ${anio(disco.fecha)}`}
        </div>
      </div>

      <div className="mano__controles">
        <button type="button" className="redondo" onClick={() => mover(-1)} aria-label="Disco anterior">
          ‹
        </button>
        <button type="button" className="play" onClick={() => reproducir(disco.temas, disco.temas.indexOf(elegido))}>
          <Triangulo pausa={suena} />
          {suena ? "Pausar" : "Reproducir"}
        </button>
        <button type="button" className="redondo" onClick={() => mover(1)} aria-label="Disco siguiente">
          ›
        </button>
      </div>

      <div className="mano__extra">
        <span>
          {indice + 1} / {DISCOS.length}
        </span>
        <button type="button" onClick={girar}>
          {pose === "dorso" ? "Ver tapa" : "Ver contratapa"}
        </button>
        {(disco.temas.length === 1 || puesto) && tieneLetra(elegido.cancion) && (
          <button type="button" onClick={() => onLetra(elegido.cancion)}>
            Leer la letra
          </button>
        )}
        {disco.temas.length === 1 && elegido.video && (
          <a href={elegido.video} target="_blank" rel="noreferrer">
            Ver el video
          </a>
        )}
        <a href={`https://open.spotify.com/album/${disco.id}`} target="_blank" rel="noreferrer">
          Abrir en Spotify
        </a>
      </div>
    </div>
  );
}

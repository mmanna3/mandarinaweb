import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { Discoteca } from "./Discoteca";
import { Letras } from "./Letras";
import { Pizarron } from "./Pizarron";
import { cargarSpotify, useSpotify } from "./useSpotify";
import "./habitacion.css";

type Lugar = "cuarto" | "discoteca" | "letras";

const REDES = [
  ["Instagram", "https://instagram.com/mandarina.extrema", "M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4zm5 5a4 4 0 1 0 0 8 4 4 0 0 0 0-8zm5-1.6v.1"],
  ["Spotify", "https://open.spotify.com/artist/7lo1iNrrVW77oauQUED0tF", "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM7.4 9.4c3.2-.9 6.5-.6 9.3 1M7.9 12.5c2.7-.7 5.3-.4 7.7.9M8.4 15.3c2.1-.5 4.1-.3 5.9.7"],
  ["YouTube", "https://www.youtube.com/@mandarina.extrema", "M6 5.5h12a3.5 3.5 0 0 1 3.5 3.5v6a3.5 3.5 0 0 1-3.5 3.5H6A3.5 3.5 0 0 1 2.5 15V9A3.5 3.5 0 0 1 6 5.5zM10.2 9.3v5.4l4.6-2.7z"],
] as const;

export default function Habitacion() {
  const [lugar, setLugar] = useState<Lugar>("cuarto");
  const [letra, setLetra] = useState<string | null>(null);
  const spotify = useSpotify();
  const botones = { discoteca: useRef<HTMLButtonElement>(null), letras: useRef<HTMLButtonElement>(null) };
  const vengoDe = useRef<Lugar>("cuarto");

  // Al volver a la habitación, el foco queda en el objeto que se había abierto.
  useEffect(() => {
    if (lugar === "cuarto" && vengoDe.current !== "cuarto") botones[vengoDe.current].current?.focus({ preventScroll: true });
    vengoDe.current = lugar;
  });

  const volver = useCallback(() => setLugar("cuarto"), []);
  const abrirDiscoteca = () => {
    cargarSpotify().catch(() => {}); // si falla, se reintenta y se avisa al darle play
    setLugar("discoteca");
  };
  const abrirLetras = (cancion: string | null) => {
    setLetra(cancion);
    setLugar("letras");
  };

  return (
    <main className={`habitacion en-${lugar}${spotify.sonando ? " suena" : ""}${spotify.actual ? " con-musica" : ""}`}>
      <h1 className="solo-lectores">Mandarina Extrema</h1>

      <div className="cuarto" inert={lugar !== "cuarto"}>
        <img className="cuarto__img" src="/habitacion/habitacion.webp" alt="Una habitación de noche, con luz cálida: una cama, un tocadiscos con vinilos, una biblioteca, plantas, una guitarra criolla, un pizarrón y un cuadro de Los Beatles en la pared, y hojas de cuaderno y mandarinas por el piso." width={2560} height={1440} />

        {/* La etiqueta del disco, que gira en perspectiva. Las medidas salen de arte/salida/puntos.json. */}
        <svg className="etiqueta" viewBox="-10 -10 20 20" preserveAspectRatio="none" aria-hidden="true">
          <g className="etiqueta__gira">
            <circle r="9.5" fill="#cf7224" />
            <path d="M-9.5 0A9.5 9.5 0 0 1 0-9.5V0z" fill="#e8c27a" />
            <path d="M9.5 0A9.5 9.5 0 0 1 0 9.5V0z" fill="#a8481d" />
            <circle r="1.3" fill="#2a160b" />
          </g>
        </svg>

        <Pizarron />
        <div className="brillo-lampara" />
        <div className="vapor"><i /><i /></div>
        <div className="motas" aria-hidden="true">
          {Array.from({ length: 16 }, (_, i) => (
            <i key={i} style={{ "--x": (i * 37 + 11) % 100, "--y": (i * 53 + 20) % 80, "--t": 14 + ((i * 7) % 12), "--d": -((i * 5) % 20) } as CSSProperties} />
          ))}
        </div>

        <button ref={botones.discoteca} type="button" className="objeto objeto--discoteca" onClick={abrirDiscoteca} onPointerEnter={() => void cargarSpotify().catch(() => {})}>
          <span className="cartelito">Escuchar los discos</span>
        </button>
        <div className="resalte resalte--discoteca" />
        <button ref={botones.letras} type="button" className="objeto objeto--letras" onClick={() => abrirLetras(null)}>
          <span className="cartelito">Leer las letras</span>
        </button>
        <div className="resalte resalte--letras" />
      </div>

      <nav className="redes" aria-label="Redes" inert={lugar !== "cuarto"}>
        {REDES.map(([nombre, href, d]) => (
          <a key={nombre} href={href} target="_blank" rel="noopener noreferrer" aria-label={nombre} title={nombre}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>
          </a>
        ))}
      </nav>

      {lugar === "discoteca" && <Discoteca spotify={spotify} onCerrar={volver} onLetra={abrirLetras} />}
      {lugar === "letras" && <Letras spotify={spotify} inicial={letra} onCerrar={volver} />}

      <aside className="reproductor" hidden={!spotify.actual} aria-label="Reproductor">
        {spotify.error && <p>No se pudo cargar Spotify. Probá de nuevo en un ratito.</p>}
        <div ref={spotify.contenedor} />
        <button type="button" onClick={spotify.cerrar} aria-label="Apagar la música">
          ×
        </button>
      </aside>
    </main>
  );
}

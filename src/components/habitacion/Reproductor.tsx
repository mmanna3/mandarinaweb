import { useEffect, useState, type CSSProperties } from "react";
import { anio, minutos, tapa, type Disco } from "./datos";
import type { ConMusica } from "./useMusica";

interface Props {
  musica: ConMusica;
  onCerrar: () => void;
  /** Abre las tapas para elegir otro disco. */
  onOtra: () => void;
  /** Pasa a otro tema del disco que está puesto. */
  onTema: (disco: Disco, tema: number) => void;
}

const DIBUJOS = {
  anterior: "M18.5 5.2q.3 6.8-.1 13.7-5.3-3.1-9.9-6.9 4.7-3.9 10-6.8zM5.6 5.4q.2 6.6 0 13.2",
  siguiente: "M5.5 5.2q-.3 6.8.1 13.7 5.3-3.1 9.9-6.9-4.7-3.9-10-6.8zM18.4 5.4q-.2 6.6 0 13.2",
  play: "M7.3 4.2q-.2 7.8.1 15.7 6.8-3.6 12.1-7.9-5.3-4.4-12.2-7.8z",
  pausa: "M7.2 4.8q.2 7.2 0 14.4 1.8.2 3.3 0 .2-7.2 0-14.4-1.7-.2-3.3 0zM13.7 4.8q.2 7.2 0 14.4 1.8.2 3.3 0 .2-7.2 0-14.4-1.7-.2-3.3 0z",
  volumen: "M4 9.6q-.2 2.4 0 4.9h3.2l4.5 3.9V5.7L7.2 9.6zM15 9.3q1.9 2.7 0 5.5M17.6 6.9q3.6 5.1 0 10.3",
  reinicio: "M18.9 15.3q-2.3 4.7-7.2 4.6-7.1-.6-7.5-7.7.4-7.2 7.4-7.9 4.3 0 6.8 3.7M19.2 3.6q.1 2.4-.5 4.6-2.3.2-4.6-.3",
  mudo: "M4 9.6q-.2 2.4 0 4.9h3.2l4.5 3.9V5.7L7.2 9.6zM15.4 9.6l5 5M20.4 9.6l-5 5",
};
export const Dibujo = ({ de }: { de: keyof typeof DIBUJOS }) => <svg viewBox="0 0 24 24" aria-hidden="true" fill={de === "volumen" || de === "mudo" || de === "reinicio" ? "none" : "currentColor"} stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={DIBUJOS[de]} /></svg>;

/** Lo que está puesto en el tocadiscos: se ve girar a la izquierda, y acá se lo maneja. */
export function Reproductor({ musica, onCerrar, onOtra, onTema }: Props) {
  const { actual, disco, motor, sonando, fase, volumen, error } = musica;
  const [{ va, dura }, setTiempo] = useState({ va: 0, dura: 0 });

  useEffect(() => {
    if (!motor) return;
    const f = () => setTiempo(motor.tiempo());
    f();
    const t = setInterval(f, 250);
    return () => clearInterval(t);
  }, [motor, actual]);
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => { if (e.key === "Escape") onCerrar(); };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [onCerrar]);
  if (!actual || !disco || !motor) return null;

  return (
    <div className="reproductor" role="dialog" aria-modal="true" aria-label="Reproductor">
      <div className="reproductor__fondo" onClick={onCerrar} />
      <button type="button" className="cerrar" onClick={onCerrar} aria-label="Volver a la habitación">×</button>
      <section className={`ficha-disco${disco.temas.length > 1 ? " ficha-disco--larga" : ""}`}>
        <header>
          <img src={tapa(disco)} alt={`Tapa de ${disco.titulo}`} draggable={false} />
          <div>
            <h2 aria-live="polite">{actual.titulo}</h2>
            <p>{actual.artista} <span>{anio(disco.fecha)}</span></p>
            {disco.temas.length > 1 && <p className="ficha-disco__album">{disco.titulo}</p>}
          </div>
        </header>

        {error && <p role="alert">No se pudo cargar la canción. Probá de nuevo en un ratito.</p>}
        <div className="ficha-disco__tiempo">
          <span>{minutos(va)}</span>
          <input type="range" min={0} max={Math.max(1, dura)} step={1} value={Math.min(va, dura)} onChange={(e) => { motor.ir(+e.target.value); setTiempo({ va: +e.target.value, dura }); }} style={{ "--k": dura ? va / dura : 0 } as CSSProperties} aria-label="Por dónde va" aria-valuetext={`${minutos(va)} de ${minutos(dura)}`} />
          <span>−{minutos(dura - va)}</span>
        </div>
        <div className="ficha-disco__controles">
          <button type="button" onClick={motor.anterior} aria-label="Canción anterior"><Dibujo de="anterior" /></button>
          <button type="button" className="ficha-disco__play" onClick={() => (fase === "pausa" || fase === "espera" ? motor.seguir() : motor.pausar())} aria-label={sonando || fase === "cambio" || fase === "entra" ? "Pausar" : "Reproducir"} autoFocus><Dibujo de={sonando || fase === "cambio" || fase === "entra" ? "pausa" : "play"} /></button>
          <button type="button" onClick={motor.siguiente} aria-label="Canción siguiente"><Dibujo de="siguiente" /></button>
          <label className="ficha-disco__volumen"><Dibujo de="volumen" /><input type="range" min={0} max={1} step={0.05} value={volumen} onChange={(e) => motor.guardarVolumen({ volumen: +e.target.value, mudo: false })} style={{ "--k": volumen } as CSSProperties} aria-label="Volumen" /></label>
        </div>

        {disco.temas.length > 1 && (
          <ol className="lista-temas">
            {disco.temas.map((t, i) => <li key={t.id} className={t === actual ? "es-actual" : undefined}><button type="button" onClick={() => t !== actual && onTema(disco, i)} aria-label={`Escuchar ${t.titulo}`} aria-current={t === actual || undefined}><i>{i + 1}.</i> <span>{t.titulo}</span></button></li>)}
          </ol>
        )}
        <footer>
          <button type="button" className="boton-papel" onClick={onOtra}>Escuchar otra</button>
          <a href={`https://open.spotify.com/track/${actual.id}`} target="_blank" rel="noopener noreferrer">Spotify</a>
          <a href={`https://music.youtube.com/watch?v=${actual.youtube}`} target="_blank" rel="noopener noreferrer">YouTube Music</a>
        </footer>
      </section>
    </div>
  );
}

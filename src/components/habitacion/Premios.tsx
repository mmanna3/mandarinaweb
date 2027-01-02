import { useEffect, useRef, useState, type CSSProperties } from "react";
import { abiertos } from "../../data/premios";

/** Lo que había adentro de la mandarina grande. Abre en el último que se ganó. `onSuena`: mientras suena la canción, el tocadiscos se calla. */
export function Premios({ gajos, mudo, volumen, onSuena, onCerrar }: { gajos: number; mudo: boolean; volumen: number; onSuena: (si: boolean) => void; onCerrar: () => void }) {
  const hay = abiertos(gajos), [i, setI] = useState(hay.length - 1), p = hay[i], pasar = (n: number) => setI((x) => (x + n + hay.length) % hay.length);
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => { if (e.key === "Escape") onCerrar(); else if (e.key === "ArrowRight") pasar(1); else if (e.key === "ArrowLeft") pasar(-1); };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [onCerrar]);
  return (
    <div className="foto foto--premio" role="dialog" aria-modal="true" aria-label={p.titulo} onClick={(e) => e.target === e.currentTarget && onCerrar()}>
      <figure key={p.archivo}>
        {p.tipo === "dibujo" ? <img src={`/premios/${p.archivo}`} alt={p.alt} /> : <Casete archivo={p.archivo} titulo={p.titulo} mudo={mudo} volumen={volumen} onSuena={onSuena} />}
        <figcaption>{p.titulo}</figcaption>
      </figure>
      {hay.length > 1 && <>
        <button type="button" className="foto__paso foto__paso--antes" onClick={() => pasar(-1)} aria-label="Premio anterior">‹</button>
        <button type="button" className="foto__paso foto__paso--despues" onClick={() => pasar(1)} aria-label="Premio siguiente">›</button>
      </>}
      <button type="button" className="cerrar" onClick={onCerrar} aria-label="Volver a la habitación" autoFocus>×</button>
    </div>
  );
}

function Casete({ archivo, titulo, mudo, volumen, onSuena }: { archivo: string; titulo: string; mudo: boolean; volumen: number; onSuena: (si: boolean) => void }) {
  const audio = useRef<HTMLAudioElement>(null), [src, setSrc] = useState<string>(), [suena, setSuena] = useState(false), [va, setVa] = useState(0);
  const avisar = useRef(onSuena);
  avisar.current = onSuena;
  // Se baja entera antes de sonar: el iPhone pide los archivos por partes, y Cloudflare no los da así.
  useEffect(() => {
    const corte = new AbortController();
    let url = "";
    fetch(`/premios/${archivo}`, { signal: corte.signal }).then((r) => { if (!r.ok) throw r; return r.blob(); }).then((b) => { if (!corte.signal.aborted) setSrc(url = URL.createObjectURL(b)); }).catch(() => { /* sin conexión: queda sin sonar */ });
    return () => { corte.abort(); if (url) URL.revokeObjectURL(url); avisar.current(false); };
  }, [archivo]);
  useEffect(() => { if (audio.current) { audio.current.muted = mudo; audio.current.volume = volumen; } }, [mudo, volumen, src]);
  const cambia = (si: boolean) => { setSuena(si); onSuena(si); };
  return (
    <div className="casete" style={{ "--va": va } as CSSProperties}>
      <div className="casete__ventana"><i /><i /></div>
      <button type="button" disabled={!src} onClick={() => { const a = audio.current!; if (a.paused) void a.play().catch(() => cambia(false)); else a.pause(); }} aria-label={`${suena ? "Pausar" : "Escuchar"} ${titulo}`}>
        <svg viewBox="0 0 24 24" aria-hidden="true">{suena ? <path d="M7 5v14M17 5v14" fill="none" stroke="currentColor" strokeWidth="5" /> : <path d="M6 3.5 20 12 6 20.5Z" fill="currentColor" />}</svg>
      </button>
      {src && <audio ref={audio} src={src} onPlay={() => cambia(true)} onPause={() => cambia(false)} onTimeUpdate={(e) => setVa(e.currentTarget.currentTime / (e.currentTarget.duration || 1))} />}
    </div>
  );
}

import { useEffect, useState } from "react";

/** Las tres fotitos de la pared. Son del canal de YouTube de la banda; `lugar` es la esquina en la imagen, en %. */
export const FOTOS = [
  { id: "sesion", titulo: "Sesión en The Salita", video: "215Ypt76O8A", lugar: [50.5, 39.2], alt: "La banda tocando en una habitación cálida con plantas, un teclado y una pila de mandarinas" },
  { id: "masalla", titulo: "Más allá, en vivo", video: "ZBXyDDnJxhk", lugar: [52.9, 39.9], alt: "Un cantante con boina y guitarra criolla, y un saxofonista de anteojos rojos" },
  { id: "desayuno", titulo: "Canción para desayunar", video: "wAl7HHFWCIg", lugar: [55.35, 38.9], alt: "Dos personas desayunan en una cocina; una muerde una mandarina" },
];

export function Foto({ inicial, onCerrar }: { inicial: number; onCerrar: () => void }) {
  const [i, setI] = useState(inicial), f = FOTOS[i], pasar = (n: number) => setI((x) => (x + n + FOTOS.length) % FOTOS.length);
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => { if (e.key === "Escape") onCerrar(); else if (e.key === "ArrowRight") pasar(1); else if (e.key === "ArrowLeft") pasar(-1); };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [onCerrar]);
  return (
    <div className="foto" role="dialog" aria-modal="true" aria-label={f.titulo} onClick={(e) => e.target === e.currentTarget && onCerrar()}>
      <figure key={f.id}>
        <img src={`/fotos/${f.id}.webp`} alt={f.alt} />
        <figcaption>{f.titulo}<a href={`https://www.youtube.com/watch?v=${f.video}`} target="_blank" rel="noopener noreferrer">ver el video</a></figcaption>
      </figure>
      <button type="button" className="foto__paso foto__paso--antes" onClick={() => pasar(-1)} aria-label="Foto anterior">‹</button>
      <button type="button" className="foto__paso foto__paso--despues" onClick={() => pasar(1)} aria-label="Foto siguiente">›</button>
      <button type="button" className="cerrar" onClick={onCerrar} aria-label="Volver a la habitación" autoFocus>×</button>
    </div>
  );
}

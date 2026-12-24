import { useEffect, useRef } from "react";

const ANCHO = 180, ALTO = 428, HEBRAS = [{ fase: 0, fuerza: 1 }, { fase: 2.3, fuerza: 0.7 }];

/** Humo del porro. Sale de donde esté la brasa (--brasa-x/y, que pone vivo/cuarto.ts): hebras finas que suben derechas, se ondulan y se deshacen. */
export function Humo({ quieto }: { quieto: boolean }) {
  const lienzo = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const g = lienzo.current?.getContext("2d");
    if (!g || quieto) return;
    const mota = document.createElement("canvas");
    mota.width = mota.height = 32;
    const m = mota.getContext("2d")!, d = m.createRadialGradient(16, 16, 0, 16, 16, 16);
    d.addColorStop(0, "rgba(255,240,214,1)"); d.addColorStop(0.45, "rgba(255,240,214,.42)"); d.addColorStop(1, "rgba(255,240,214,0)");
    m.fillStyle = d;
    m.fillRect(0, 0, 32, 32);

    const dibujar = (t: number) => {
      g.clearRect(0, 0, ANCHO, ALTO);
      for (const { fase, fuerza } of HEBRAS) for (let i = 0; i < 150; i++) {
        const a = i / 150, vuelo = Math.max(0, a - 0.12) ** 1.25; // cerca de la brasa sube derecho
        const x = ANCHO / 2 + vuelo * (34 * Math.sin(a * 9 - t * 1.15 + fase) + 20 * Math.sin(a * 17 - t * 1.9 + fase * 2) + 26 * Math.sin(t * 0.23 + fase));
        const r = 2.6 + 15 * a ** 1.3, soplo = 0.72 + 0.28 * Math.sin(a * 7 - t * 1.3 + fase * 3);
        g.globalAlpha = 0.34 * fuerza * soplo * Math.min(1, a * 25) * (1 - a) ** 1.4;
        g.drawImage(mota, x - r, ALTO - a * ALTO * 0.98 - r, r * 2, r * 2);
      }
    };
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return dibujar(2);
    let id = 0, antes = 0;
    const paso = (ms: number) => {
      id = requestAnimationFrame(paso);
      if (ms - antes < 30) return; // con 30 cuadros por segundo alcanza
      antes = ms;
      dibujar(ms / 1000);
    };
    id = requestAnimationFrame(paso);
    return () => cancelAnimationFrame(id);
  }, [quieto]);
  return (
    <>
      <div className="brasa" />
      <canvas ref={lienzo} className="humo" width={ANCHO} height={ALTO} aria-hidden="true" />
    </>
  );
}

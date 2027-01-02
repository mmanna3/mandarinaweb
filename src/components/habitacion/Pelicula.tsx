import { useEffect, useRef } from "react";

/** Puntos de la pantalla de la tele, cuadros por segundo y cuánto dura cada escena. */
const W = 120, H = 96, CUADROS = 10, ESCENA = 6.5;
const limitar = (x: number) => Math.min(1, Math.max(0, x)), suave = (a: number, b: number, x: number) => { const k = limitar((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const gris = (v: number) => `rgb(${Math.round(v * 205)} ${Math.round(v * 228)} ${Math.round(v * 224)})`;
type G = CanvasRenderingContext2D;
const figura = (g: G, v: number, puntos: number[][]) => { g.fillStyle = gris(v); g.beginPath(); for (const [x, y] of puntos) g.lineTo(x, y); g.fill(); };
const redondo = (g: G, v: number, x: number, y: number, rx: number, ry = rx, giro = 0) => { g.fillStyle = gris(v); g.beginPath(); g.ellipse(x, y, rx, ry, giro, 0, 7); g.fill(); };
const fondo = (g: G, v: number) => { g.fillStyle = gris(v); g.fillRect(0, 0, W, H); };

/** Las escenas de la película. Cada una dibuja el momento `t` y dice cuánto alumbra, de 0 a 1. */
const ESCENAS: ((g: G, t: number) => number)[] = [
  // La casa de la loma, con luna y relámpagos. Al final se prende una ventana.
  (g, t) => {
    const rayo = (t > 2 && t < 2.15) || (t > 2.35 && t < 2.6) ? 1 : 0;
    fondo(g, rayo ? 0.95 : 0.3); redondo(g, rayo ? 1 : 0.85, 88, 24, 13);
    for (let i = 0; i < 3; i++) { const x = 100 - t * (9 + i * 3) + i * 15, y = 26 + i * 8 + Math.sin(t * 5 + i) * 2, a = Math.sin(t * 16 + i * 2) * 3; figura(g, 0.04, [[x - 6, y - a], [x, y], [x + 6, y - a], [x, y + 2.5]]); }
    figura(g, 0.05, [[0, 96], [0, 84], [30, 66], [70, 62], [120, 82], [120, 96]]);
    figura(g, 0.05, [[32, 68], [32, 42], [28, 42], [40, 28], [44, 32], [44, 18], [50, 8], [56, 18], [56, 38], [66, 38], [66, 68]]);
    figura(g, 0.05, [[98, 84], [97, 54], [86, 42], [98, 50], [100, 36], [102, 50], [112, 40], [103, 56], [104, 84]]);
    if (t > 3.6) { g.fillStyle = gris(0.95); g.fillRect(47, 24, 6, 9); if (t > 4.6) { redondo(g, 0.05, 50, 29, 1.8); figura(g, 0.05, [[47.5, 33], [50, 30], [52.5, 33]]); } }
    return rayo ? 1 : 0.38;
  },
  // Por la pared de la escalera sube una sombra de uñas largas.
  (g, t) => {
    fondo(g, 0.62); figura(g, 0.34, [[0, 96], [0, 92], [120, 40], [120, 96]]);
    for (let i = 0; i < 9; i++) { const x = i * 14, y = 92 - i * 6.1; figura(g, 0.12, [[x, y], [x + 14, y], [x + 14, y - 6], [x + 15, y - 6], [x + 15, 96], [x, 96]]); figura(g, 0.1, [[x + 6, y - 20], [x + 7.5, y - 20], [x + 7.5, y], [x + 6, y]]); }
    const x = -18 + t * 15, y = 78 - t * 6, p = Math.abs(Math.sin(t * 2.4)) * 2, abre = suave(3, 5.5, t);
    redondo(g, 0.07, x, y - 30 + p, 8, 11); figura(g, 0.07, [[x - 7, y - 32 + p], [x - 12, y - 42 + p], [x - 2, y - 38 + p]]); figura(g, 0.07, [[x + 7, y - 32 + p], [x + 12, y - 42 + p], [x + 2, y - 38 + p]]);
    figura(g, 0.07, [[x - 7, y - 22 + p], [x + 7, y - 22 + p], [x + 11, y - 12], [x + 9, y + 26], [x - 9, y + 26], [x - 11, y - 10]]);
    const mx = x + 24 + abre * 12, my = y - 24 - abre * 10;
    g.strokeStyle = gris(0.07); g.lineCap = "round"; g.lineWidth = 5; g.beginPath(); g.moveTo(x + 7, y - 15); g.lineTo(x + 16, y - 10 - abre * 6); g.lineTo(mx, my); g.stroke();
    g.lineWidth = 1.7; for (let i = 0; i < 4; i++) { const a = -0.9 + i * 0.5 + Math.sin(t * 3 + i) * 0.12, l = 9 + abre * 7; g.beginPath(); g.moveTo(mx, my); g.lineTo(mx + Math.cos(a) * l * 0.6, my + Math.sin(a) * l * 0.6); g.lineTo(mx + Math.cos(a + 0.5) * l, my + Math.sin(a + 0.5) * l); g.stroke(); }
    return 0.62;
  },
  // Una puerta se abre sola. Adentro hay dos ojos.
  (g, t) => {
    const a = suave(0.8, 4.2, t); fondo(g, 0.2); figura(g, 0.1, [[0, 96], [0, 86], [120, 86], [120, 96]]);
    g.fillStyle = gris(0.55); g.fillRect(36, 10, 48, 78); g.fillStyle = gris(0.015); g.fillRect(40, 14, 40, 74);
    const x = 80 - 40 * (1 - a * 0.86); figura(g, 0.38, [[80, 14], [x, 14 - a * 5], [x, 88 + a * 6], [80, 88]]);
    figura(g, 0.28, [[76, 20], [x + 5 * (1 - a), 20 - a * 3], [x + 5 * (1 - a), 46], [76, 46]]); redondo(g, 0.8, x + 4 * (1 - a * 0.7), 54, 1.6);
    const parpadea = t > 5.1 && t < 5.3 ? 0.1 : 1, o = suave(3.2, 3.8, t) * parpadea;
    if (o > 0) for (const s of [-1, 1]) { redondo(g, 0.98, 55 + s * 6, 40, 3.2, 2.6 * o, s * 0.3); redondo(g, 0, 55 + s * 6, 40.4, 0.9, 2.2 * o); }
    return 0.2 + 0.1 * a;
  },
  // De la tierra del cementerio asoma la mandarina, con los ojos en cruz y la lengua afuera.
  (g, t) => {
    const s = suave(1, 3.4, t), golpe = t > 4.2, k = golpe ? 1 + suave(4.2, 4.7, t) * 1.5 : 1, flash = golpe && Math.floor(t * 9) % 2 ? 1 : 0;
    fondo(g, flash ? 0.9 : 0.34); redondo(g, 0.75, 22, 20, 9);
    for (const [x, y] of [[14, 70], [100, 66]]) { figura(g, 0.14, [[x - 8, y + 14], [x - 8, y - 4], [x - 4, y - 10], [x + 4, y - 10], [x + 8, y - 4], [x + 8, y + 14]]); g.fillStyle = gris(0.4); g.fillRect(x - 1, y - 6, 2, 9); g.fillRect(x - 3.5, y - 3, 7, 2); }
    g.save(); g.translate(60, 100 - s * 46 + (golpe ? 2 : 0)); g.scale(k, k); g.rotate(Math.sin(t * 3) * 0.06);
    for (const l of [-1, 1]) redondo(g, 0.12, l * 9, -26, 10, 4, l * -0.5);
    redondo(g, 0.06, 0, 0, 26, 23.5); redondo(g, 0.72, 0, 0, 24.5, 22); redondo(g, 0.86, -6, -7, 13, 9);
    g.strokeStyle = gris(0.03); g.lineWidth = 3; g.lineCap = "round";
    for (const x of [-10, 10]) { g.beginPath(); g.moveTo(x - 4, -8); g.lineTo(x + 4, 0); g.moveTo(x + 4, -8); g.lineTo(x - 4, 0); g.stroke(); }
    redondo(g, 0.03, 0, 9, 9, 4.5); redondo(g, 0.45, 2, 15 + Math.sin(t * 8) * 0.8, 4.5, 7.5);
    g.restore();
    if (!golpe) figura(g, 0.07, [[0, 96], [0, 84], [34, 80], [60, 84 - s * 5], [88, 80], [120, 84], [120, 96]]);
    return flash ? 1 : 0.4;
  },
];

/** La de terror que pasan en la tele con "Cine", y la luz que tira sobre lo que tiene cerca. Si no se ve, no se dibuja. */
export function Pelicula({ quieta }: { quieta: boolean }) {
  const lienzo = useRef<HTMLCanvasElement>(null), luz = useRef<HTMLDivElement>(null), va = useRef(0);
  useEffect(() => {
    const c = lienzo.current!, g = c.getContext("2d", { alpha: false })!, calmo = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let seVe = true, alumbra = 0.4;
    const dibujar = () => {
      const t = va.current, n = Math.floor(t / ESCENA) % ESCENAS.length, e = t % ESCENA, corte = suave(0, 0.3, e) * suave(ESCENA, ESCENA - 0.3, e);
      const meta = ESCENAS[n](g, e) * corte;
      // De película vieja: salta, tiene rayas y le tiembla la luz.
      g.fillStyle = `rgb(0 0 0 / ${1 - corte * (0.9 + Math.random() * 0.1)})`; g.fillRect(0, 0, W, H);
      g.fillStyle = "rgb(255 255 255 / .16)"; if (Math.random() < 0.5) g.fillRect(Math.random() * W, 0, 1, H);
      for (let i = 0; i < 50; i++) { g.fillStyle = `rgb(${i % 2 ? "255 255 255" : "0 0 0"} / .1)`; g.fillRect(Math.random() * W, Math.random() * H, 2, 1.5); }
      alumbra = calmo ? 0.4 : meta;
      luz.current!.style.opacity = (0.12 + alumbra * 0.75).toFixed(2);
    };
    dibujar();
    if (quieta || calmo) return;
    const mira = new IntersectionObserver(([x]) => { seVe = x.isIntersecting; });
    mira.observe(luz.current!);
    const reloj = setInterval(() => { va.current += 1 / CUADROS; if (seVe && !document.hidden) dibujar(); }, 1000 / CUADROS);
    return () => { clearInterval(reloj); mira.disconnect(); };
  }, [quieta]);
  return (
    <>
      <canvas ref={lienzo} className="tele__peli" width={W} height={H} aria-hidden="true" />
      <div ref={luz} className="tele__luz" aria-hidden="true" />
    </>
  );
}

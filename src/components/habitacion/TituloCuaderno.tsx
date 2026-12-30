import { CAM, CUADERNO } from "./vivo/medidas.js";

type P3 = [number, number, number];
const resta = (a: P3, b: P3): P3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], punto = (a: P3, b: P3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cruz = (a: P3, b: P3): P3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], uno = (a: P3): P3 => { const l = Math.hypot(...a); return [a[0] / l, a[1] / l, a[2] / l]; };

/** La imagen del cuarto, y lo que mide la página dibujada en arte/texturas.js (`papel`). */
const ANCHO = 1440, ALTO = 810, HOJA = [512, 724];
/** Qué parte de la página queda libre para el título, en sus propias medidas. */
const LIBRE = { x: 40, y: 96, ancho: 440, alto: 282 };

/** Dónde cae en la imagen un punto de la página izquierda del cuaderno (ver arte/escena.js). */
function enLaImagen(px: number, py: number) {
  const { x, z, giro, escala } = CUADERNO, q = 1 - px / HOJA[0], lx = -(0.008 + q * 0.33) * escala, lz = (py / HOJA[1] - 0.5) * 0.435 * escala;
  const p: P3 = [x + lx * Math.cos(giro) + lz * Math.sin(giro), 0.026 + 0.038 * escala, z - lx * Math.sin(giro) + lz * Math.cos(giro)];
  const ojo = CAM.pos as P3, f = uno(resta(CAM.mira as P3, ojo)), d = uno(cruz(f, [0, 1, 0])), a = cruz(d, f), v = resta(p, ojo), k = ALTO / 2 / Math.tan((CAM.fov * Math.PI) / 360) / punto(v, f);
  return [ANCHO / 2 + punto(v, d) * k, ALTO / 2 - punto(v, a) * k];
}
const [O, X, Y] = [enLaImagen(LIBRE.x, LIBRE.y), enLaImagen(LIBRE.x + LIBRE.ancho, LIBRE.y), enLaImagen(LIBRE.x, LIBRE.y + LIBRE.alto)];
const MATRIZ = [(X[0] - O[0]) / LIBRE.ancho, (X[1] - O[1]) / LIBRE.ancho, (Y[0] - O[0]) / LIBRE.alto, (Y[1] - O[1]) / LIBRE.alto, ...O].map((n) => n.toFixed(4)).join(" ");

/** El pedazo de imagen donde está escrito: del tamaño del cuarto, en el iPhone serían 31 MB para unas palabras. */
const ESQUINAS = [O, X, Y, [X[0] + Y[0] - O[0], X[1] + Y[1] - O[1]]], AIRE = 12;
const [IZQ, ARRIBA] = [0, 1].map((i) => Math.floor(Math.min(...ESQUINAS.map((p) => p[i])) - AIRE)), [ANCHA, ALTA] = [IZQ, ARRIBA].map((desde, i) => Math.ceil(Math.max(...ESQUINAS.map((p) => p[i])) + AIRE) - desde);
const LUGAR = { left: `${(IZQ / ANCHO) * 100}%`, top: `${(ARRIBA / ALTO) * 100}%`, width: `${(ANCHA / ANCHO) * 100}%`, height: `${(ALTA / ALTO) * 100}%` };

/** Lo que ocupa una letra a lo ancho y un renglón a lo alto, en partes del tamaño. */
const LETRA = 0.37, RENGLON = 0.8, TOPE = 230;

/** Parte el título en uno, dos o tres renglones: los que dejen escribirlo más grande. */
export function acomodar(titulo: string) {
  const palabras = titulo.split(/\s+/), n = palabras.length;
  let mejor = { renglones: [titulo], tamanio: 0 };
  const probar = (...cortes: number[]) => {
    const renglones = [0, ...cortes].map((c, i) => palabras.slice(c, cortes[i] ?? n).join(" "));
    const tamanio = Math.min(TOPE, LIBRE.ancho / (Math.max(...renglones.map((r) => r.length)) * LETRA), LIBRE.alto / (renglones.length * RENGLON));
    if (tamanio > mejor.tamanio + 1) mejor = { renglones, tamanio };
  };
  probar();
  for (let a = 1; a < n; a++) { probar(a); for (let b = a + 1; b < n; b++) probar(a, b); }
  return mejor;
}

/** El nombre de la canción que suena, escrito en el cuaderno del piso. */
export function TituloCuaderno({ titulo }: { titulo: string }) {
  const { renglones, tamanio } = acomodar(titulo);
  return (
    <svg className="titulo-cuaderno" style={LUGAR} viewBox={`${IZQ} ${ARRIBA} ${ANCHA} ${ALTA}`} preserveAspectRatio="none" aria-hidden="true">
      <g key={titulo} transform={`matrix(${MATRIZ})`} fontSize={tamanio}>
        {renglones.map((r, i) => <text key={i} y={tamanio * (0.74 + i * RENGLON)}>{r}</text>)}
      </g>
    </svg>
  );
}

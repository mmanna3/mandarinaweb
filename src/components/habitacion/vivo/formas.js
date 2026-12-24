/** Formas de lo que se puede mover. Son funciones f(u, v) → [x, y, z], para que arte/ y la web dibujen lo mismo. */
import { VENTANA } from './medidas.js';

const h = (x, y, z) => { const n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return n - Math.floor(n); };
const suave = (t) => t * t * (3 - 2 * t), m = (a, b, t) => a + (b - a) * t;
export function ruido(x, y = 0, z = 0) {
  const [i, j, k] = [Math.floor(x), Math.floor(y), Math.floor(z)], [u, v, w] = [suave(x - i), suave(y - j), suave(z - k)];
  return m(
    m(m(h(i, j, k), h(i + 1, j, k), u), m(h(i, j + 1, k), h(i + 1, j + 1, k), u), v),
    m(m(h(i, j, k + 1), h(i + 1, j, k + 1), u), m(h(i, j + 1, k + 1), h(i + 1, j + 1, k + 1), u), v), w) * 2 - 1;
}

const pot = (q, k) => Math.sign(q) * Math.abs(q) ** k;
/** Un punto de la superficie del almohadón; con `uv` devuelve la textura proyectada de frente, sin estrella en el centro. */
export const almohadon = (l, alto, uv = false) => (a, b) => {
  const th = a * 2 * Math.PI, ph = b * Math.PI - Math.PI / 2;
  const cx = pot(Math.cos(th), 0.45) * pot(Math.cos(ph), 0.7), cz = pot(Math.sin(th), 0.45) * pot(Math.cos(ph), 0.7);
  if (uv) return [cx / 2 + 0.5, cz / 2 + 0.5];
  return [(cx * l) / 2, Math.sin(ph) * (alto / 2) * (1 - 0.6 * Math.max(Math.abs(cx), Math.abs(cz)) ** 3), (cz * l) / 2];
};
export const mandarina = (r) => (a, b) => {
  const th = a * 2 * Math.PI, ph = b * Math.PI, k = r * (1 + 0.012 * ruido(a * 40, b * 30));
  const hoyo = Math.exp(-ph * ph * 14) * 0.14 + Math.exp(-((Math.PI - ph) ** 2) * 14) * 0.1;
  return [Math.sin(ph) * Math.cos(th) * k, Math.cos(ph) * k * (0.86 - hoyo), Math.sin(ph) * Math.sin(th) * k];
};
/** Hoja con nervadura: nace en el origen y crece hacia +z, cayendo por su peso. */
export const hoja = ({ largo = 0.3, ancho = 0.1, caida = 0.5, pliegue = 0.25, cortes = 0, forma = 1 }) => (u, v) => {
  const lado = u * 2 - 1;
  let w = ancho * Math.pow(Math.sin(Math.PI * Math.pow(v, forma)), 0.75);
  if (cortes && Math.abs(lado) > 0.32 && v > 0.16 && v < 0.93 && (v * cortes) % 1 > 0.72) w *= 0.36 / Math.abs(lado);
  const x = lado * w, ang = v * caida;
  return [x, -((1 - Math.cos(ang)) / (caida || 1e-3)) * largo + Math.abs(x) * pliegue - (x * x) / (ancho || 1) * 0.3, (Math.sin(ang) / (caida || 1e-3)) * largo + (cortes ? Math.abs(x) * 0.35 : 0)];
};
/** La hoja de la monstera, de ese largo. */
export const hojaMonstera = (l) => hoja({ largo: l, ancho: l * 0.5, caida: 0.95, cortes: 7, forma: 0.6, pliegue: 0.2 });
/** `cierre(b)` va de 0 (abierta) a 1 (cerrada) según la altura: así la tela acompaña con retraso. */
export const cortina = (lado, cierre = (/** @type {number} */ _b) => 0) => (a, b) => {
  const c = cierre(b), adentro = VENTANA.abierta * (1 - c) - 0.012 * c, onda = 0.032 - 0.004 * c;
  return [
    lado * (VENTANA.afuera - (1 - a) * (VENTANA.afuera - adentro)),
    VENTANA.barral + 0.01 - b * (VENTANA.barral + 0.01 - VENTANA.piso),
    VENTANA.z + onda * Math.sin(a * 40 + b * 1.4) + 0.012 * ruido(a * 6, b * 4),
  ];
};

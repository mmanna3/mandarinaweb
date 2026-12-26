import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export type Punto = [number, number, number];
/** Tipos de superficie que entiende el sombreado: 0 textura o color del material, 4 brasa, 5 color propio, 6 la lámpara, 7 una pantalla prendida. */
export const pintar = (g: THREE.BufferGeometry, color: string | ((p: THREE.Vector3) => string), tipo = 5) => {
  const p = g.attributes.position, n = p.count, t = new Float32Array(n * 3), k = new Float32Array(n).fill(tipo), v = new THREE.Vector3(), c = new THREE.Color();
  for (let i = 0; i < n; i++) c.set(typeof color === "string" ? color : color(v.fromBufferAttribute(p, i))).toArray(t, i * 3);
  g.setAttribute("tinte", new THREE.BufferAttribute(t, 3));
  g.setAttribute("tipo", new THREE.BufferAttribute(k, 1));
  return g;
};
export const juntar = (gs: THREE.BufferGeometry[]) => mergeGeometries(gs.map((g) => {
  const s = g.index ? g : g.clone();
  if (!s.index) s.setIndex([...Array(s.attributes.position.count).keys()]);
  if (!s.attributes.uv) s.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(s.attributes.position.count * 2), 2));
  return s;
}))!;
export const tubo = (ps: Punto[], r: number, n = 24, lados = 8) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ps.map((p) => new THREE.Vector3(...p))), n, r, lados);
export const torno = (ps: [number, number][], n = 40, desde = 0, arco = Math.PI * 2) => new THREE.LatheGeometry(ps.map(([x, y]) => new THREE.Vector2(x, y)), n, desde, arco);

/** Mate de calabaza negro con la mandarina pintada. El origen queda en el centro de la calabaza. */
export function geometriaMate() {
  const perfil: [number, number][] = [[0, 0], [0.024, 0], [0.036, 0.009], [0.047, 0.026], [0.052, 0.046], [0.05, 0.066], [0.043, 0.084], [0.037, 0.096]];
  const suave = new THREE.SplineCurve(perfil.slice(1).map(([x, y]) => new THREE.Vector2(x, y))).getPoints(28);
  const frente = suave.filter((p) => p.y > 0.008 && p.y < 0.093).map((p): [number, number] => [p.x + 0.0007, p.y]);
  const logo = torno(frente, 30, -1.12, 2.24), uv = logo.attributes.uv, y = logo.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i), (y.getY(i) - 0.008) / 0.085);
  const yerba = new THREE.SphereGeometry(0.0345, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2);
  yerba.scale(1, 0.3, 1); yerba.translate(0, 0.097, 0);
  const g = juntar([
    pintar(torno([[0, 0], ...suave.map((p): [number, number] => [p.x, p.y])]), "#1d1714"),
    pintar(logo, "#1d1714", 0),
    pintar(torno([[0.0385, 0.09], [0.0415, 0.093], [0.0415, 0.106], [0.0385, 0.108], [0.0345, 0.106], [0.0345, 0.096]]), "#cfc6b0"),
    pintar(yerba, (p) => (Math.sin(p.x * 900) * Math.sin(p.z * 1100 + p.x * 400) > 0.1 ? "#8d9a45" : "#6b7a30")),
    pintar(tubo([[-0.004, 0.085, 0.004], [0.012, 0.135, 0], [0.027, 0.178, -0.004], [0.046, 0.2, -0.007]], 0.0042), "#d8d0bd"),
    pintar(new THREE.SphereGeometry(0.0062, 12, 8).translate(0.0145, 0.142, 0), "#c79a48"),
  ]);
  return g.translate(0, -0.052, 0).scale(1.16, 1.16, 1.16);
}
export async function texturaMate() {
  const img = new Image(); img.src = "/habitacion/mandarina.webp"; await img.decode();
  const c = document.createElement("canvas"), g = c.getContext("2d")!; c.width = 768; c.height = 512;
  g.fillStyle = "#1d1714"; g.fillRect(0, 0, 768, 512);
  // Un borde clarito alrededor: el contorno negro del dibujo se perdería sobre el mate negro.
  const s = document.createElement("canvas"), h = s.getContext("2d")!; s.width = 768; s.height = 512;
  h.drawImage(img, 90, 20, 1020, 710, 74, 34, 620, 432);
  h.globalCompositeOperation = "source-in"; h.fillStyle = "#f1dfb4"; h.fillRect(0, 0, 768, 512);
  for (let i = 0; i < 28; i++) g.drawImage(s, Math.cos(i * 0.2244) * 11, Math.sin(i * 0.2244) * 11);
  g.drawImage(s, 0, 0);
  g.drawImage(img, 90, 20, 1020, 710, 74, 34, 620, 432);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

/** Porro armado a mano: todo papel, con la brasa en la punta -x. */
export const PORRO = { largo: 0.118, brasa: -0.064 };
export function geometriaPorro() {
  const papel = "#f2e5c4", eje = (r1: number, r2: number, l: number, x: number, n = 18) => new THREE.CylinderGeometry(r1, r2, l, n).rotateZ(Math.PI / 2).translate(x, 0, 0);
  return juntar([
    pintar(eje(0.0112, 0.0072, 0.106, 0.002), papel),
    pintar(eje(0.0072, 0.0058, 0.006, 0.058), papel),
    pintar(tubo([[-0.05, 0.0111, 0.002], [0, 0.0094, 0.003], [0.052, 0.0074, 0.001]], 0.0006, 10, 5), "#cdb98c"),
    pintar(eje(0.0108, 0.0114, 0.006, -0.054), "#3a2c22"),
    pintar(eje(0.0085, 0.0108, 0.009, -0.0605), "#000", 4),
    pintar(eje(0.004, 0.0085, 0.005, -0.067), "#a59c8a"),
  ]);
}

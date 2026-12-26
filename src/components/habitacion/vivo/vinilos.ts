import * as THREE from "three";
import discos from "../../../data/discos.json";
import { MUEBLE } from "./medidas.js";
import { juntar, pintar } from "./piezas";

export interface Vinilo { id: string; /** Solo los de la banda tienen nombre. */ titulo?: string; grosor: number; alto: number; ancho: number; lomo: string; p: THREE.Vector3; giro: number; /** La tapa de verdad, si es un disco de la banda. */ tapa?: string; album?: string; /** Si no, cuál de las dibujadas. */ dibujo: number }

const LOMOS = ["#a8431f", "#c98a2e", "#6d2119", "#59612f", "#d9bd84", "#33211a", "#7f4a26", "#ddc99a", "#8b9160", "#c4651f", "#3e4a3a", "#5d2b1d"];
const COLS = 4, FILAS = 3;

/** Los discos del mueble, siempre los mismos y en el mismo orden. Los de la banda están repartidos entre los demás. */
export const VINILOS: Vinilo[] = (() => {
  let s = 21;
  const azar = (a: number, b: number) => { s = (s * 1664525 + 1013904223) % 4294967296; return a + (s / 4294967296) * (b - a); };
  const v: Vinilo[] = [];
  for (let f = 0; f < 2; f++) for (let c = 0; c < 4; c++) {
    const x0 = MUEBLE.x - MUEBLE.ancho / 2 + (c * MUEBLE.ancho) / 4 + 0.018, fin = x0 + MUEBLE.ancho / 4 - 0.036 - (f === 0 && c === 2 ? 0.13 : azar(0, 0.03));
    for (let x = x0; ;) {
      const g = azar(0.013, 0.021), alto = azar(0.325, 0.343);
      if (x + g > fin) break;
      v.push({ id: `vinilo${v.length}`, grosor: g * 0.93, alto, ancho: 0.33, lomo: LOMOS[Math.floor(azar(0, LOMOS.length))], p: new THREE.Vector3(x + g / 2, (f ? 0.533 : 0.132) + alto / 2, MUEBLE.z + MUEBLE.fondo - 0.18 + azar(-0.012, 0.012)), giro: azar(-0.008, 0.008), dibujo: v.length % (COLS * FILAS) });
      x += g;
    }
  }
  const cada = Math.floor(v.length / discos.length);
  discos.forEach((d, i) => Object.assign(v[i * cada + 3], { titulo: d.titulo, tapa: `/tapas/${d.id}.jpg`, album: d.id, lomo: d.borde }));
  return v;
})();

/** Tapas dibujadas, todas en una textura: soles, olas, cuadros y arcos en los colores del cuarto. */
export function dibujarTapas() {
  const L = 256, c = document.createElement("canvas"), g = c.getContext("2d")!;
  c.width = L * COLS; c.height = L * FILAS;
  const P = ["#d9702a", "#e8c27a", "#6d2119", "#59612f", "#f0dfb4", "#2f4a4a", "#a8431f", "#33211a"], de = (i: number) => P[i % P.length];
  for (let i = 0; i < COLS * FILAS; i++) {
    g.save();
    g.translate((i % COLS) * L, Math.floor(i / COLS) * L);
    g.beginPath(); g.rect(0, 0, L, L); g.clip();
    g.fillStyle = de(i * 3 + 1); g.fillRect(0, 0, L, L);
    const circulo = (x: number, y: number, r: number, k: number) => { g.fillStyle = de(k); g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
    if (i % 4 === 0) { for (let k = 5; k > 0; k--) circulo(L / 2, L * 0.62, k * 24, i + k); g.fillStyle = de(i + 7); g.fillRect(0, L * 0.72, L, L); }
    else if (i % 4 === 1) for (let k = 0; k < 7; k++) { g.fillStyle = de(i + k); g.beginPath(); g.moveTo(0, L); for (let x = 0; x <= L; x += 8) g.lineTo(x, 60 + k * 30 + 16 * Math.sin(x / 34 + k + i)); g.lineTo(L, L); g.fill(); }
    else if (i % 4 === 2) for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = de(x * 3 + y * 5 + i); g.fillRect(24 + x * 53, 24 + y * 53, 48, 48); circulo(48 + x * 53, 48 + y * 53, 13, x + y + i); }
    else for (let k = 6; k > 0; k--) { g.fillStyle = de(k + i); g.beginPath(); g.arc(L / 2, L, k * 38, Math.PI, 0); g.fill(); }
    g.strokeStyle = "rgba(40,18,6,.35)"; g.lineWidth = 5; g.strokeRect(2, 2, L - 4, L - 4);
    g.globalAlpha = 0.12; g.lineWidth = 6; g.strokeStyle = "#fff"; g.beginPath(); g.arc(L / 2, L / 2, 108, 0, 7); g.stroke(); // la marca que deja el disco
    g.restore();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Sobre de cartón con el disco asomado por atrás, o vacío. El lomo mira a +z y la tapa a +x, igual que los libros. */
export function geometriaVinilo({ grosor, alto, ancho, lomo, tapa, dibujo }: Vinilo, vacio = false) {
  const cara = new THREE.PlaneGeometry(ancho * 0.995, alto * 0.995).rotateY(Math.PI / 2).translate(grosor / 2 + 0.0006, 0, 0), uv = cara.attributes.uv;
  if (!tapa) for (let i = 0; i < uv.count; i++) uv.setXY(i, ((dibujo % COLS) + uv.getX(i)) / COLS, 1 - (Math.floor(dibujo / COLS) + 1 - uv.getY(i)) / FILAS);
  const R = 0.152, disco = new THREE.CylinderGeometry(R, R, 0.003, 40).rotateZ(Math.PI / 2).translate(0, 0, -0.034);
  return juntar([
    pintar(new THREE.BoxGeometry(grosor, alto, ancho), (p) => (p.z > 0 ? lomo : "#cbb384")),
    pintar(cara, "#fff", 0),
    pintar(cara.clone().rotateY(Math.PI), "#fff", 0), // atrás, el mismo dibujo
    ...(vacio ? [] : [pintar(disco, "#17110e")]),
  ]);
}

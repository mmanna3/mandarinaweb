import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/** Los frascos de flores. El mismo modelo sirve para el estante (lo dibuja arte/) y para verlos en primer plano. */
export interface Cepa { nombre: string; tipo: string; nota: string; calices: string[]; hojita: string; pistilo: string; gordo: number; papel: string; tinta: string; tapa: "metal" | "corcho" }
export const CEPAS: Record<string, Cepa> = {
  limon: { nombre: "Lemon Haze", tipo: "sativa", nota: "Cáscara de limón y pasto recién cortado. Para tocar hasta tarde.", calices: ["#86ab38", "#9cc04a", "#719a32", "#b4cc5e"], hojita: "#56802c", pistilo: "#e0812a", gordo: 1, papel: "#ecdcae", tinta: "#2f3a0c", tapa: "metal" },
  violeta: { nombre: "Purple Kush", tipo: "índica", nota: "Uva, tierra mojada y sillón. Sobre todo, sillón.", calices: ["#7048c4", "#8560dc", "#5c3ba6", "#7f9450", "#9a78ea"], hojita: "#4c5a34", pistilo: "#f0a24a", gordo: 1.15, papel: "#e2cfa6", tinta: "#36134a", tapa: "corcho" },
};

/** Azar con semilla: el frasco sale siempre igual. */
let s = 7;
const azar = (a = 1, b?: number) => { s = (s * 1664525 + 1013904223) % 4294967296; const r = s / 4294967296; return b === undefined ? r * a : a + r * (b - a); };
const elegir = <T,>(xs: T[]) => xs[Math.floor(azar(xs.length))];
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const ARRIBA = V(0, 1, 0);

const mat = (color: string, roughness = 0.85, extra: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness: 0, side: THREE.DoubleSide, ...extra });
const malla = (g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; };
const torno = (ps: number[][], m: THREE.Material) => malla(new THREE.LatheGeometry(ps.map(([x, y]) => new THREE.Vector2(x, y)), 56), m);
const cilindro = (r1: number, r2: number, h: number, m: THREE.Material, y: number, n = 48) => malla(new THREE.CylinderGeometry(r1, r2, h, n), m, 0, y, 0);
function lienzo(w: number, h: number, dibujar: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement("canvas"); c.width = w; c.height = h; dibujar(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

/** Un cogollo de largo 1, parado: cálices en espiral, hojitas, pistilos enrulados y resina. */
export function cogollo({ calices, hojita, pistilo, gordo }: Cepa, semilla: number) {
  s = semilla;
  const partes: THREE.BufferGeometry[] = [], q = new THREE.Quaternion(), c = new THREE.Color(), luz = new THREE.Color("#fff6cf");
  const sumar = (g0: THREE.BufferGeometry, color: string, claro: (v: THREE.Vector3) => number, de: THREE.Vector3, hacia: THREE.Vector3) => {
    const g = g0.index ? g0.toNonIndexed() : g0, p = g.attributes.position, a = new Float32Array(p.count * 3), v = V();
    // Más oscuro hacia adentro, más claro en las puntas.
    for (let i = 0; i < p.count; i++) { const k = claro(v.fromBufferAttribute(p, i)); c.set(color).multiplyScalar(0.42 + 0.75 * Math.min(1, k)).lerp(luz, 0.16 * Math.max(0, k - 0.6)).toArray(a, i * 3); }
    g.setAttribute("color", new THREE.BufferAttribute(a, 3)); g.deleteAttribute("uv");
    partes.push(g.applyQuaternion(q.setFromUnitVectors(ARRIBA, hacia)).translate(de.x, de.y, de.z));
  };
  const N = 104;
  for (let i = 0; i < N; i++) {
    const t = (i + 0.5) / N, a = i * 2.4 + azar(-0.25, 0.25), r = 0.31 * gordo * Math.sin(Math.PI * (0.1 + t * 0.86)) ** 0.75;
    const p = V(Math.cos(a) * r, (t - 0.5) * 0.94, Math.sin(a) * r), d = p.clone().setY(p.y * 0.35 + 0.3).normalize(), l = azar(0.066, 0.1);
    // Cáliz: una gota con la punta para afuera.
    sumar(new THREE.LatheGeometry([[0, -0.6], [0.55, -0.4], [0.74, 0.05], [0.52, 0.7], [0.2, 1.35], [0, 2]].map(([x, y]) => new THREE.Vector2(x * l, y * l)), 9), elegir(calices), (v) => 0.4 + (v.y / l) * 0.42, p, d);
    if (i % 6 === 2) {
      const h = new THREE.ConeGeometry(l * 0.7, l * 3.6, 5, 4).scale(1, 1, 0.16).translate(0, l * 1.6, 0), hp = h.attributes.position;
      for (let k = 0; k < hp.count; k++) hp.setZ(k, hp.getZ(k) - (hp.getY(k) / l) ** 2 * l * 0.09);
      h.computeVertexNormals();
      sumar(h, hojita, (v) => 0.35 + (v.y / l) * 0.2, p.clone().multiplyScalar(0.94), d.clone().add(V(azar(-0.4, 0.4), azar(-0.5, 0.1), azar(-0.4, 0.4))).normalize());
    }
    if (i % 3 === 0) for (let k = 0; k < 2; k++) {
      const x = azar(-0.05, 0.05), y = azar(0.09, 0.15), z = azar(-0.05, 0.05), g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(), V(x * 0.3, y * 0.6, z), V(x * 1.5, y, z * 1.4), V(x * 2.4, y * 0.86, z * 0.4)]), 7, 0.0085, 4);
      sumar(g, pistilo, () => 0.85, p.clone().addScaledVector(d, l * 0.75), d);
    }
    for (let k = 0; k < 3; k++) { const e = d.clone().add(V(azar(-0.9, 0.9), azar(-0.9, 0.9), azar(-0.9, 0.9))).normalize(); sumar(new THREE.OctahedronGeometry(azar(0.004, 0.0085), 0), "#fffbe6", () => 1.5, p.clone().addScaledVector(e, l * 0.84), d); }
  }
  return mergeGeometries(partes)!;
}
export const materialFlor = () => { const m = mat("#fff", 0.72, { vertexColors: true }); m.color.setScalar(1.5); return m; };

/** La etiqueta: papel, un marco a mano, la hoja y el nombre. */
const rotulo = ({ nombre, tipo, papel, tinta }: Cepa) => lienzo(1024, 560, (g) => {
  g.fillStyle = papel; g.fillRect(0, 0, 1024, 560);
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(90,50,10,${azar(0.02, 0.1)})`; g.fillRect(azar(1024), azar(560), azar(2, 26), 1.5); }
  g.strokeStyle = g.fillStyle = tinta; g.lineJoin = g.lineCap = "round";
  g.lineWidth = 9; g.strokeRect(26, 26, 972, 508); g.lineWidth = 3; g.strokeRect(46, 46, 932, 468);
  g.save(); g.translate(182, 330);
  for (const [a, l] of [[0, 190], [0.62, 165], [-0.62, 165], [1.2, 118], [-1.2, 118], [1.85, 62], [-1.85, 62]]) {
    g.save(); g.rotate(a); g.beginPath(); g.moveTo(0, 0);
    for (let i = 1; i <= 8; i++) { const t = i / 8, w = Math.sin(Math.PI * t ** 0.8) * l * 0.085; g.lineTo(w * 1.22, -l * (t - 0.02)); g.lineTo(w * 0.86, -l * t); }
    for (let i = 7; i >= 1; i--) { const t = i / 8, w = Math.sin(Math.PI * t ** 0.8) * l * 0.085; g.lineTo(-w * 0.86, -l * t); g.lineTo(-w * 1.22, -l * (t - 0.02)); }
    g.closePath(); g.fill(); g.restore();
  }
  g.lineWidth = 8; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(4, 50, -10, 96); g.stroke(); g.restore();
  g.textAlign = "center"; g.textBaseline = "middle";
  nombre.split(" ").forEach((t, i) => { g.font = '700 190px "Bradley Hand","Segoe Print",cursive'; g.lineWidth = 10; g.strokeText(t, 640, 150 + i * 168, 600); g.fillText(t, 640, 150 + i * 168, 600); });
  g.font = '700 62px "Bradley Hand","Segoe Print",cursive'; g.fillText(`~ ${tipo} ~`, 640, 460);
});

/** Frasco de vidrio lleno. Devuelve también la tapa, para poder abrirlo. */
export function crearFrasco({ r, alto }: { r: number; alto: number }, cepa: Cepa) {
  const grupo = new THREE.Group(), tapa = new THREE.Group(), cuerpo = alto * 0.84, flor = materialFlor(), variantes = [11, 29, 53, 87].map((n) => cogollo(cepa, n));
  grupo.add(tapa);
  s = 71;
  const largo = r * 1.12;
  for (let y = largo * 0.44, f = 0; y < cuerpo * 0.8; y += largo * 0.56, f++) for (let i = 0; i < 6; i++) {
    const a = (i + (f % 2) / 2) * 1.047 + azar(-0.15, 0.15), l = largo * azar(0.88, 1.12), d = r * 0.95 - l * 0.6, m = malla(variantes[(i + f * 3) % 4], flor, Math.cos(a) * d, y + azar(-0.05, 0.05) * r, Math.sin(a) * d);
    m.rotation.set(azar(-0.8, 0.8), azar(6), azar(-0.8, 0.8)); m.scale.setScalar(l); m.userData.siluetaSola = true; grupo.add(m);
  }
  grupo.add(cilindro(r * 0.45, r * 0.45, cuerpo * 0.7, mat(cepa.hojita, 1), cuerpo * 0.37));
  const g = r * 0.05, perfil = (d: number) => [[0, d], [r * 0.86 - d, d], [r * 0.97 - d, r * 0.06 + d], [r - d, r * 0.16 + d], [r - d, cuerpo - r * 0.4], [r * 0.95 - d, cuerpo - r * 0.24], [r * 0.83 - d, cuerpo - r * 0.12], [r * 0.8 - d, cuerpo - r * 0.06], [r * 0.8 - d, cuerpo]];
  const vidrio = torno(perfil(0), mat("#dfe8c8", 0.15, { transparent: true, opacity: 0.12, depthWrite: false, side: THREE.FrontSide }));
  vidrio.castShadow = false; vidrio.userData.contorno = true; grupo.add(vidrio);
  const brillo = (m: THREE.Mesh) => { m.castShadow = m.receiveShadow = false; m.userData.sinTinta = true; grupo.add(m); };
  const luz = (opacity: number) => mat("#fff2cf", 0.6, { transparent: true, opacity: opacity * 0.75, depthWrite: false });
  // Los brillos del vidrio, como los pintaría alguien: tiras largas, el culo grueso y el hombro.
  for (const [a, ancho, y0, y1, op] of [[-1.02, 0.2, 0.16, 0.74, 0.42], [-0.74, 0.06, 0.52, 0.76, 0.34], [0.98, 0.1, 0.14, 0.7, 0.24], [1.14, 0.03, 0.2, 0.62, 0.3]]) brillo(malla(new THREE.CylinderGeometry(r * 1.004, r * 1.004, (y1 - y0) * cuerpo, 8, 1, true, a, ancho), luz(op), 0, ((y0 + y1) / 2) * cuerpo, 0));
  for (const [y, rr, op] of [[r * 0.1, 0.985, 0.3], [cuerpo - r * 0.27, 0.95, 0.34]]) brillo(malla(new THREE.TorusGeometry(r * rr, g * 0.3, 6, 40, 2).rotateX(Math.PI / 2).rotateY(-0.75 + Math.PI), luz(op), 0, y, 0));
  // La boca, con el vidrio grueso.
  const boca = malla(new THREE.TorusGeometry(r * 0.8, g * 0.55, 8, 48).rotateX(Math.PI / 2), mat("#dfe8c8", 0.2, { transparent: true, opacity: 0.45 }), 0, cuerpo, 0); boca.castShadow = false; grupo.add(boca);
  grupo.add(malla(new THREE.CylinderGeometry(r * 1.012, r * 1.012, r * 0.98, 32, 1, true, -0.9, 1.8), mat("#fff", 0.92, { map: rotulo(cepa) }), 0, cuerpo * 0.36, 0));

  if (cepa.tapa === "corcho") {
    const corcho = mat("#fff", 0.95, { map: lienzo(512, 256, (c) => { c.fillStyle = "#bd8a55"; c.fillRect(0, 0, 512, 256); for (let i = 0; i < 700; i++) { c.fillStyle = elegir(["#8c5a2e88", "#e0b27a88", "#6e431f99", "#a8743f88"]); c.beginPath(); c.ellipse(azar(512), azar(256), azar(1, 9), azar(1, 4), azar(3), 0, 7); c.fill(); } }) });
    tapa.add(cilindro(r * 0.86, r * 0.76, alto * 0.17, corcho, alto * 0.05));
    // Un piolín con moño alrededor del cuello.
    const hilo = mat("#c7a468", 1);
    for (const y of [0, 0.05, 0.1]) grupo.add(malla(new THREE.TorusGeometry(r * (0.9 + y * 0.5), r * 0.026, 6, 48).rotateX(Math.PI / 2 + 0.03), hilo, 0, cuerpo - r * (0.12 + y), 0));
    for (const k of [-1, 1]) for (const ps of [[[0, 0], [0.2, 0.14], [0.32, 0.02], [0.18, -0.07], [0, 0]], [[0, 0], [0.08, -0.16], [0.16, -0.34]]]) grupo.add(malla(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ps.map(([x, y], i) => V(k * x * r, y * r, (0.03 - 0.02 * (i % 2)) * r))), 18, r * 0.024, 6), hilo, r * 0.3, cuerpo - r * 0.18, r * 0.92));
  } else {
    const metal = mat("#c39a4a", 0.35, { metalness: 0.45 }), h = alto * 0.11, borde = new THREE.CylinderGeometry(r * 0.89, r * 0.89, h * 0.62, 88, 1, true), p = borde.attributes.position;
    for (let i = 0; i < p.count; i++) { const k = i % 2 ? 1.022 : 1; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
    borde.computeVertexNormals();
    const rosca = malla(borde, metal, 0, h * 0.42, 0); rosca.userData.siluetaSola = true;
    tapa.add(rosca, cilindro(r * 0.84, r * 0.9, h * 0.22, metal, h * 0.83), cilindro(r * 0.66, r * 0.68, h * 0.06, metal, h * 0.96), malla(new THREE.TorusGeometry(r * 0.9, r * 0.025, 8, 56).rotateX(Math.PI / 2), metal, 0, h * 0.06, 0));
  }
  tapa.position.y = cuerpo;
  return { grupo, tapa, cuerpo };
}

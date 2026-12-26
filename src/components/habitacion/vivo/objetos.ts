import * as THREE from "three";
import { PIZARRON, yaPaso } from "../../../data/pizarron";
import { HOJA, HOJAS, RAJADURAS } from "../contornos";
import { hojaMonstera } from "./formas.js";
import { CELULAR, HOJAS as HOJAS_PLANTA, LAMPARA, MONSTERA, VERDES } from "./medidas.js";
import { juntar, pintar, torno } from "./piezas";

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

/** La lámpara, con el origen a la altura de su centro de masa. Tipo 6: alumbra si está prendida. */
export const BAJO = 0.13;
export function geometriaLampara(rota = false) {
  const { r, alto } = LAMPARA, base = pintar(new THREE.CylinderGeometry(0.075, 0.085, 0.045, 40).translate(0, 0.0225, 0), "#6f3c1d");
  if (!rota) return juntar([base, pintar(new THREE.SphereGeometry(r, 40, 28).translate(0, alto, 0), "#efe0bd", 6)]).translate(0, -BAJO, 0);
  // Queda el culo del globo, con los bordes en punta, y el portalámparas a la vista.
  const N = 40, g = new THREE.SphereGeometry(r, N, 8, 0, Math.PI * 2, Math.PI * 0.6, Math.PI * 0.4), p = g.attributes.position;
  for (let i = 0; i <= N; i++) { const k = i % N, sube = 0.055 * Math.abs(Math.sin(k * 2.4) * Math.sin(k * 1.3 + 1)) - 0.012; p.setY(i, p.getY(i) + sube); const f = Math.sqrt(Math.max(0.01, r * r - p.getY(i) ** 2)) / Math.hypot(p.getX(i), p.getZ(i)); p.setX(i, p.getX(i) * f); p.setZ(i, p.getZ(i) * f); }
  g.computeVertexNormals();
  return juntar([base, pintar(g.translate(0, alto, 0), "#d9c8a0"), pintar(new THREE.CylinderGeometry(0.017, 0.02, 0.05, 16).translate(0, 0.07, 0), "#b98a3c"), pintar(torno([[0.012, 0.095], [0.02, 0.112], [0.012, 0.128], [0.018, 0.124]], 16), "#a89c80")]).translate(0, -BAJO, 0);
}

/** El celular, parado y mirando al frente, con el origen en el medio. Tipo 7: la pantalla, que alumbra. Roto, muestra la otra mitad de la textura. */
export function geometriaCelular(roto = false) {
  const { ancho, alto, grosor } = CELULAR, redondo = (w: number, h: number, r: number) => { const s = new THREE.Shape(), [x, y] = [w / 2, h / 2]; s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y); s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y); return s; };
  const cuerpo = pintar(new THREE.ExtrudeGeometry(redondo(ancho, alto, 0.014), { depth: grosor, bevelEnabled: false, curveSegments: 6 }).translate(0, 0, -grosor / 2), "#2b221d");
  const [w, h] = [ancho - 0.011, alto - 0.026], pantalla = new THREE.PlaneGeometry(w, h).translate(0, 0, grosor / 2 + 0.0009), uv = pantalla.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setX(i, (uv.getX(i) + (roto ? 1 : 0)) / 2);
  return juntar([cuerpo, pintar(pantalla, "#fff", 7)]);
}
/** Lo que muestra la pantalla: la landing, en chiquito. A la izquierda sana y a la derecha rajada. */
export async function texturaCelular() {
  const W = 256, H = 520, c = document.createElement("canvas"), g = c.getContext("2d")!, letra = getComputedStyle(document.documentElement).getPropertyValue("--font-birome") || "cursive";
  c.width = W * 2; c.height = H;
  await document.fonts.load(`34px ${letra}`).catch(() => {});
  const hoy = new Date();
  for (const roto of [false, true]) {
    g.save();
    g.translate(roto ? W : 0, 0);
    g.beginPath(); g.rect(0, 0, W, H); g.clip();
    g.fillStyle = "#9f947a"; g.fillRect(0, 0, W, H);
    g.font = `34px ${letra}`; g.lineWidth = 3; g.strokeStyle = "#8a8a8a";
    let y = 80;
    for (const { texto, fecha } of PIZARRON) {
      const paso = yaPaso(fecha, hoy);
      g.fillStyle = paso ? "#8a8a8a" : "#1a1512"; g.fillText(texto, 22, y);
      if (paso) { g.beginPath(); g.moveTo(18, y - 8); g.lineTo(30 + g.measureText(texto).width, y - 13); g.stroke(); }
      y += 44;
    }
    g.fillStyle = "#6a6058"; g.font = `29px ${letra}`; y += 14;
    for (const t of ["spotify", "youtube", "instagram"]) { g.fillText(t, 22, y); y += 36; }
    // La puertita.
    g.save(); g.translate(150, 396); g.rotate(0.19); g.scale(0.5, 0.5); g.lineWidth = 7; g.strokeStyle = "#1a1512";
    g.save(); g.translate(84, 18); g.scale(0.27, 0.27); g.translate(-440, -188); g.lineWidth = 24; g.fillStyle = "#5f7d33"; const hojas = new Path2D(HOJAS); g.fill(hojas); g.stroke(hojas); g.restore();
    const hoja = new Path2D(HOJA); g.fillStyle = "#e58a1f"; g.fill(hoja); g.stroke(hoja); g.restore();
    if (roto) { g.scale(W / 100, H / 208); const r = new Path2D(RAJADURAS); g.lineWidth = 1.7; g.strokeStyle = "#241a14"; g.stroke(r); }
    g.restore();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

/** Cada hoja de la monstera, con su origen en el medio para que gire bien al caer. */
export function hojasMonstera() {
  return HOJAS_PLANTA.map(([a, abre, alto, l, rx, rz, v]) => {
    const f = hojaMonstera(l), pos: number[] = [], idx: number[] = [], [nu, nv] = [12, 60];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) pos.push(...f(i / nu, j / nv));
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const q = j * (nu + 1) + i, c = q + nu + 1; idx.push(q, c + 1, q + 1, q, c, c + 1); }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    g.computeBoundingBox();
    const medio = g.boundingBox!.getCenter(V()), tam = g.boundingBox!.getSize(V());
    g.translate(-medio.x, -medio.y, -medio.z);
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, a, rz, "YXZ")), p = V(MONSTERA.x + Math.sin(a) * abre, 0.28 + alto, MONSTERA.z + Math.cos(a) * abre);
    return { geo: pintar(juntar([g]), VERDES[v]), tam, p: medio.applyQuaternion(q).add(p), q };
  });
}

/** Un dibujo recortado e inflado como un peluche: la silueta sale de la transparencia de la imagen. */
export async function peluche(src: string, ancho: number, gordo: number) {
  const img = new Image(); img.src = src; await img.decode();
  const W = 512, H = Math.round((W * img.height) / img.width), c = document.createElement("canvas"), g = c.getContext("2d", { willReadFrequently: true })!;
  c.width = W; c.height = H;
  g.drawImage(img, 0, 0, W, H);
  const d = g.getImageData(0, 0, W, H).data, lleno = (x: number, y: number) => x >= 0 && y >= 0 && x < W && y < H && d[(Math.floor(y) * W + Math.floor(x)) * 4 + 3] > 140;
  let sx = 0, sy = 0, n = 0;
  for (let y = 0; y < H; y += 3) for (let x = 0; x < W; x += 3) if (lleno(x, y)) { sx += x; sy += y; n++; }
  const cx = sx / n, cy = sy / n, N = 120, M = 9, k = ancho / W;
  const radio = Array.from({ length: N }, (_, i) => { const a = (i / N) * Math.PI * 2; let r = W; while (r > 4 && !lleno(cx + Math.cos(a) * r, cy + Math.sin(a) * r)) r--; return r - 1; });
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (const s of [1, -1]) {
    const b = pos.length / 3;
    for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) {
      const t = Math.sin(((j / M) * Math.PI) / 2), a = (i / N) * Math.PI * 2, x = cx + Math.cos(a) * radio[i % N] * t, y = cy + Math.sin(a) * radio[i % N] * t;
      pos.push((x - cx) * k, (cy - y) * k, s * gordo * Math.cos(((j / M) * Math.PI) / 2) ** 0.8);
      uv.push(x / W, 1 - y / H);
    }
    for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const p = b + j * (N + 1) + i, q = p + N + 1; if (s > 0) idx.push(p, q + 1, q, p, p + 1, q + 1); else idx.push(p, q, q + 1, p, q + 1, p + 1); }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  // Por si algún borde queda transparente: abajo va el mismo dibujo, agrandado.
  g.globalCompositeOperation = "destination-over";
  for (let i = 0; i < 16; i++) g.drawImage(img, Math.cos(i * 0.4) * 7, Math.sin(i * 0.4) * 7, W, H);
  const mapa = new THREE.CanvasTexture(c);
  mapa.colorSpace = THREE.SRGBColorSpace;
  mapa.anisotropy = 8;
  return { geo: pintar(geo, "#fff", 0), mapa, medio: [ancho / 2, (H * k) / 2, gordo] };
}

/** El portarretrato de la mandarina. `golpes`: 0 sano, 1 a 3 cada vez más roto. */
export const GOLPES = 4;
export function geometriaPorta(golpes: number) {
  const M = "#a8652f", dibujo = new THREE.PlaneGeometry(0.235, 0.172).translate(0, 0, 0.0085), partes = [
    pintar(new THREE.BoxGeometry(0.27, 0.205, 0.008).translate(0, 0, -0.003), "#c9a873"), pintar(dibujo, "#fff", 0),
  ];
  // Los listones del marco se van corriendo.
  ([[0, 0.0945, 0.27, 0.016], [0, -0.0945, 0.27, 0.016], [-0.127, 0, 0.016, 0.205], [0.127, 0, 0.016, 0.205]] as const).forEach(([x, y, w, h], i) => {
    if (golpes >= 3 && i === 0) return;
    partes.push(pintar(new THREE.BoxGeometry(w, h, 0.014).rotateZ(golpes >= 2 ? [0.09, -0.05, 0.06, -0.1][i] : 0).translate(x + (golpes >= 2 ? [0, 0.004, -0.008, 0.01][i] : 0), y - (golpes >= 2 && i === 0 ? 0.012 : 0), 0.004), M));
  });
  // Rajaduras: salen de cada golpe y zigzaguean hasta el borde.
  const raya = (x0: number, y0: number, a: number, largo: number, s: number) => {
    let x = x0, y = y0;
    for (let i = 0; i < 5; i++) {
      const b = a + Math.sin(s * 7.3 + i * 2.1) * 0.55, l = largo / 5, x2 = Math.min(0.116, Math.max(-0.116, x + Math.cos(b) * l)), y2 = Math.min(0.085, Math.max(-0.085, y + Math.sin(b) * l)), w = 0.0022 * (1 - i / 7), L = Math.hypot(x2 - x, y2 - y);
      if (L > 0.003) partes.push(pintar(new THREE.BoxGeometry(L, w, 0.0012).rotateZ(Math.atan2(y2 - y, x2 - x)).translate((x + x2) / 2, (y + y2) / 2, 0.0105), i % 2 ? "#3a2416" : "#fff3d6"));
      x = x2; y = y2;
    }
  };
  ([[0.045, 0.02], [-0.05, -0.025], [0.0, 0.03]] as const).slice(0, golpes).forEach(([x, y], g) => { for (let i = 0; i < 7; i++) raya(x, y, i * 0.9 + g, 0.09 + 0.05 * Math.abs(Math.sin(i * 3 + g)), i + g * 5); });
  return juntar(partes);
}

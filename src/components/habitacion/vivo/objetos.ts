import * as THREE from "three";
import { hojaMonstera } from "./formas.js";
import { HOJAS, LAMPARA, MONSTERA, VERDES } from "./medidas.js";
import { juntar, pintar, torno, tubo } from "./piezas";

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

/** Un mouse de los de bolita, con el origen en el medio. Roto, queda la base con la plaqueta y la tapa partida a un costado. */
export function geometriaMouse(roto = false) {
  const CREMA = "#dccda6", OSCURO = "#5a4a38", A = 0.038, L = 0.061;
  // La tapa: medio huevo, más alto atrás (donde va la palma); la ranura separa los dos botones.
  const tapa = new THREE.SphereGeometry(1, 120, 60, 0, Math.PI * 2, 0, Math.PI / 2), p = tapa.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), c = (v: number) => Math.sign(v) * Math.abs(v) ** 0.72; p.setXYZ(i, c(x) * A, y ** 0.8 * (0.034 + 0.007 * z) - 0.008, c(z) * L); }
  tapa.computeVertexNormals();
  const cuerpo = pintar(tapa, (q) => (q.z < -0.012 && Math.abs(q.x) < 0.0026) || Math.abs(q.z + 0.012) < 0.0024 ? OSCURO : q.z < -0.012 ? "#b3a077" : CREMA), base = pintar(new THREE.CylinderGeometry(1, 0.96, 0.009, 40).scale(A, 1, L).translate(0, -0.0125, 0), "#a8946c");
  const cable = (ps: [number, number, number][]) => pintar(tubo(ps, 0.0032, 40), "#4a3c2c");
  // Sano, el cable cuelga por el borde del mueble; roto, queda enroscado en el piso.
  if (!roto) return juntar([base, cuerpo, cable([[0, -0.004, -L + 0.004], [0.002, 0.004, -0.085], [0.006, -0.004, -0.112], [0.01, -0.05, -0.122], [0.004, -0.11, -0.12], [0.016, -0.15, -0.122]])]).scale(1.3, 1.3, 1.3);
  return juntar([
    base, cable([[0, -0.006, -L + 0.004], [0.004, -0.011, -0.085], [0.028, -0.012, -0.115], [0.055, -0.012, -0.1], [0.06, -0.012, -0.06]]),
    pintar(new THREE.BoxGeometry(0.046, 0.003, 0.085).translate(0, -0.0065, 0), "#4f7040"),
    pintar(new THREE.BoxGeometry(0.014, 0.007, 0.012).translate(-0.011, -0.002, -0.02), "#2a211a"),
    pintar(new THREE.BoxGeometry(0.01, 0.006, 0.02).translate(0.012, -0.002, 0.008), "#c98a2e"),
    cuerpo.clone().scale(0.98, 0.98, 0.98).rotateZ(-2.2).rotateY(0.5).translate(0.072, 0.012, 0.012),
    pintar(new THREE.SphereGeometry(0.0115, 20, 14).translate(-0.056, -0.004, 0.05), "#4a4038"), // la bolita
  ]).scale(1.3, 1.3, 1.3);
}

/** Cada hoja de la monstera, con su origen en el medio para que gire bien al caer. */
export function hojasMonstera() {
  return HOJAS.map(([a, abre, alto, l, rx, rz, v]) => {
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

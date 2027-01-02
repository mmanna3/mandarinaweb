import * as THREE from "three";
import libros from "../../../data/libros.json";
import { BIB, FRASCOS } from "./medidas.js";

export type Libro = (typeof libros)[number];
export const LIBROS: Libro[] = libros;

/** El libro de los escritos propios: en vez de título, el lomo lleva tres veces la mandarina. Se abre con Escritos.tsx. */
export const ESCRITOS = "escritos";

const claro = (hex: string) => { const n = parseInt(hex.slice(1), 16); return ((n >> 16) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11) / 255; };

/** Parte un título en `n` renglones parejos. */
function renglones(texto: string, n: number) {
  const p = texto.split(" ");
  if (n === 1 || p.length === 1) return [texto];
  let mejor = [texto], min = Infinity;
  for (let i = 1; i < p.length; i++) {
    const r = [p.slice(0, i).join(" "), p.slice(i).join(" ")], largo = Math.max(...r.map((x) => x.length));
    if (largo < min) [min, mejor] = [largo, r];
  }
  return mejor;
}

/** Todos los lomos en una sola textura. `chica`: la mitad de lado, un cuarto de memoria. Devuelve también dónde quedó cada uno. */
export async function dibujarLomos(chica = false) {
  const mandarina = new Image();
  mandarina.src = "/habitacion/mandarina.webp";
  const estilo = getComputedStyle(document.documentElement);
  const fuentes = { fina: estilo.getPropertyValue("--font-archivo") || "Arial Narrow", epica: estilo.getPropertyValue("--font-cinzel") || "Georgia", clasica: "Georgia, serif" };
  await Promise.all([document.fonts.load(`700 40px ${fuentes.fina}`), document.fonts.load(`600 40px ${fuentes.epica}`)]).catch(() => {});
  await mandarina.decode().catch(() => {});
  const L = 2048, ALTO = 500, k = chica ? 0.5 : 1, c = document.createElement("canvas");
  c.width = c.height = L * k;
  const g = c.getContext("2d")!, donde = new Map<string, [number, number, number, number]>();
  g.scale(k, k);
  let x = 0, y = 0;
  LIBROS.forEach((l, i) => {
    const w = Math.round((ALTO * l.grosor) / l.alto);
    if (x + w > L) [x, y] = [0, y + ALTO + 8];
    const tinta = claro(l.color) > 0.5 ? "#2b1408" : "#f6e3b4", filete = claro(l.color) > 0.5 ? "#7a2a14" : "#dba94e";
    g.save();
    g.beginPath();
    g.rect(x, y, w, ALTO);
    g.clip();
    g.fillStyle = l.color;
    g.fillRect(x, y, w, ALTO);
    const s = g.createLinearGradient(x, 0, x + w, 0);
    s.addColorStop(0, "rgba(20,8,0,.42)"); s.addColorStop(0.25, "rgba(255,230,170,.1)"); s.addColorStop(0.75, "rgba(0,0,0,0)"); s.addColorStop(1, "rgba(20,8,0,.42)");
    g.fillStyle = s;
    g.fillRect(x, y, w, ALTO);
    g.fillStyle = filete;
    for (const b of i % 3 === 0 ? [16, 24, ALTO - 28, ALTO - 20] : i % 3 === 1 ? [20, ALTO - 24] : [14, 90, ALTO - 18]) g.fillRect(x, y + b, w, 3.5);
    const lugarEnLomo: [number, number, number, number] = [x / L, 1 - (y + ALTO) / L, (x + w) / L, 1 - y / L];
    if (l.id === ESCRITOS) {
      const an = w * 1.12, al = (an * mandarina.naturalHeight) / (mandarina.naturalWidth || 1);
      if (al) for (const k of [0, 1, 2]) g.drawImage(mandarina, x + (w - an) / 2, y + ALTO * (0.23 + 0.27 * k) - al / 2, an, al);
      g.restore();
      donde.set(l.id, lugarEnLomo);
      x += w + 4;
      return;
    }
    // El título se lee de abajo hacia arriba, como en las ediciones en castellano.
    g.translate(x + w / 2, y + ALTO / 2);
    g.rotate(-Math.PI / 2);
    g.textAlign = "left";
    g.textBaseline = "middle";
    const familia = l.estante === 4 || l.autor === "Patrick Rothfuss" ? fuentes.epica : l.estante === 3 || /Nietzsche|Marx|Borges/.test(l.autor) ? fuentes.clasica : fuentes.fina, peso = familia === fuentes.epica ? 600 : 700;
    const apellido = l.autor.replace(/^(J\. ?R\. ?R\. |J\. K\. |George R\. R\. |Juan Domingo |Jorge Luis |A\. de |John Kennedy |Yuval Noah |Gabriel |Juan Carlos )/, "").replace(/^(Friedrich|Sigmund|Karl|Julio|Charles|Khaled|George|Ernesto|Rodolfo|José|Roberto|Rick|Adolfo|Horacio|Samanta|Mason|Leonard|Ernest|Patrick|Marcos|Cristina Fernández de|Arturo) /, "").replace(" y A. G. ", " y ").toUpperCase();
    let ta = Math.min(24, w * 0.4);
    g.font = `600 ${ta}px ${fuentes.fina}`;
    ta *= Math.min(1, 110 / g.measureText(apellido).width);
    g.font = `600 ${ta}px ${fuentes.fina}`;
    const anchoAutor = g.measureText(apellido).width, largo = ALTO - 78 - anchoAutor - 16;
    g.fillStyle = filete;
    g.fillText(apellido, -ALTO / 2 + 36, 1);
    let mejor = { t: 0, r: [l.titulo] };
    for (const n of [1, 2]) {
      const r = renglones(l.titulo, n);
      g.font = `${peso} 100px ${familia}`;
      const t = Math.min(((w - 8) / r.length) * 0.86, (largo / Math.max(...r.map((q) => g.measureText(q).width))) * 100, 58);
      if (t > mejor.t * 1.08) mejor = { t, r };
    }
    g.font = `${peso} ${mejor.t}px ${familia}`;
    g.fillStyle = tinta;
    g.textAlign = "center";
    mejor.r.forEach((q, k) => g.fillText(q, -ALTO / 2 + 36 + anchoAutor + 16 + largo / 2 + 3, (k - (mejor.r.length - 1) / 2) * mejor.t * 1.02 + 2));
    g.restore();
    donde.set(l.id, lugarEnLomo);
    x += w + 4;
  });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return { textura: t, donde };
}

/** Tapa dura con hojas adentro. El lomo mira a +z y la tapa a +x. Tipos: 0 tapa, 1 lomo, 2 color liso, 3 hojas. */
export function geometriaLibro({ grosor: gx, alto: gy, ancho: gz }: Libro, [u0, v0, u1, v1]: number[]) {
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], tipo: number[] = [], idx: number[] = [], T = 0.0028, M = 0.004;
  const caja = (a: number[], b: number[], tipos: number[]) => {
    for (let e = 0; e < 3; e++) for (const s of [1, -1]) {
      const n = [0, 0, 0], i = (e + 1) % 3, j = (e + 2) % 3, base = pos.length / 3, t = tipos[e * 2 + (s < 0 ? 1 : 0)];
      n[e] = s;
      for (const [p, q] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
        const v = [0, 0, 0];
        v[e] = s > 0 ? b[e] : a[e]; v[i] = p ? b[i] : a[i]; v[j] = q ? b[j] : a[j];
        pos.push(...v); nor.push(...n); tipo.push(t);
        const y = v[1] / gy + 0.5;
        if (t === 0) uv.push(0.5 - v[2] / gz, y);
        else if (t === 1) uv.push(u0 + (u1 - u0) * (v[0] / gx + 0.5), v0 + (v1 - v0) * y);
        else uv.push(v[0] / gx + 0.5, y);
      }
      if (s > 0) idx.push(base, base + 1, base + 2, base, base + 2, base + 3); else idx.push(base, base + 2, base + 1, base, base + 3, base + 2);
    }
  };
  const [x, y, z] = [gx / 2, gy / 2, gz / 2];
  caja([x - T, -y, -z], [x, y, z], [0, 2, 2, 2, 1, 2]);
  caja([-x, -y, -z], [-x + T, y, z], [2, 2, 2, 2, 1, 2]);
  caja([-x + T, -y, z - T], [x - T, y, z], [2, 2, 2, 2, 1, 2]);
  caja([-x + T, -y + M, -z + M], [x - T, y - M, z - T], [3, 3, 3, 3, 3, 3]);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute("tipo", new THREE.Float32BufferAttribute(tipo, 1));
  g.setIndex(idx);
  return g;
}

/** Dónde va cada libro cuando está guardado. */
export function lugares() {
  const m = new Map<string, THREE.Vector3>(), x = [0, 0, 0, 0, 0].map(() => BIB.x - BIB.ancho / 2 + 0.022);
  LIBROS.forEach((l, i) => {
    const f = FRASCOS.find((q) => q.antesDe === l.id);
    if (f) x[l.estante] = Math.max(x[l.estante], BIB.x + f.x + f.r + 0.002);
    m.set(l.id, new THREE.Vector3(x[l.estante] + l.grosor / 2, BIB.base + l.estante * BIB.paso + l.alto / 2, BIB.z + BIB.fondo - (l.id === ESCRITOS ? 0.008 : 0.025 + ((i * 7) % 5) * 0.004) - l.ancho / 2));
    x[l.estante] += l.grosor + 0.0008;
  });
  return m;
}

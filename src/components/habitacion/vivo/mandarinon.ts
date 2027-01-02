import * as THREE from "three";
import { MANDARINON } from "./medidas.js";
import { juntar, pintar } from "./piezas";
import { crearMaterial, soltarCopia, type Uniformes } from "./sombreado";

const { r: R, x: X, z: Z } = MANDARINON, ANCHA = 1.12, BAJA = 0.84;
/** Las tiras de cáscara, una por gajo, contadas desde la del medio de la cara. Se pelan en este orden: la cara queda entera hasta el séptimo. */
const ORDEN = [2, -2, 3, -3, 4, -4, 1, -1, 0], TIRAS = ORDEN.length, MEDIA = Math.PI / TIRAS, NU = 8, NV = 22;
const mezcla = (a: number, b: number, k: number) => a + (b - a) * k;

/** La cáscara estirada, con la cara de la mandarina extrema en el medio: ojos en cruz, la boca torcida y la lengua afuera. */
function dibujarCascara() {
  const W = 768, H = 384, c = document.createElement("canvas"), g = c.getContext("2d")!, azar = (n: number) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
  c.width = W; c.height = H;
  const luz = g.createLinearGradient(0, 0, 0, H); luz.addColorStop(0, "#ef9430"); luz.addColorStop(0.5, "#e57b17"); luz.addColorStop(1, "#c25c0b");
  g.fillStyle = luz; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 700; i++) { g.fillStyle = i % 3 ? "rgba(150,58,6,.28)" : "rgba(255,196,110,.3)"; g.beginPath(); g.arc(azar(i) * W, azar(i + 900) * H, 1 + azar(i + 50), 0, 7); g.fill(); }
  // De lápiz apretado: cada raya se pasa varias veces.
  const raya = (x0: number, y0: number, x1: number, y1: number, ancho: number) => { for (let i = 0; i < 4; i++) { const d = (k: number) => (azar(x0 + y1 + i * 7 + k) - 0.5) * 5; g.lineWidth = ancho * (0.55 + 0.25 * azar(i + x0)); g.beginPath(); g.moveTo(x0 + d(1), y0 + d(2)); g.quadraticCurveTo((x0 + x1) / 2 + d(3), (y0 + y1) / 2 + d(4), x1 + d(5), y1 + d(6)); g.stroke(); } };
  g.strokeStyle = "#2a150b"; g.lineCap = "round";
  const m = W / 2;
  for (const [x, y] of [[m - 66, 142], [m + 62, 134]]) { raya(x - 22, y - 17, x + 22, y + 17, 11); raya(x + 21, y - 19, x - 21, y + 18, 11); }
  g.fillStyle = "#c9412f"; g.beginPath(); g.moveTo(m - 20, 201); g.bezierCurveTo(m - 20, 272, m + 36, 272, m + 34, 187); g.fill(); g.lineWidth = 6; g.stroke();
  raya(m + 4, 202, m + 8, 230, 5);
  raya(m - 52, 212, m + 58, 180, 12);
  const t = soltarCopia(new THREE.CanvasTexture(c));
  t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter;
  return t;
}

/** Una tira, del lado de afuera o del de adentro. `abre`: 0 pegada a la fruta, 1 caída sobre la alfombra. Nace abajo de todo. */
function tira(cual: number, abre: number, adentro: boolean) {
  const g = new THREE.PlaneGeometry(1, 1, NU, NV), p = g.attributes.position, uv = g.attributes.uv, a = cual * 2 * MEDIA, [ux, uz] = [Math.sin(a), Math.cos(a)];
  const largo = Math.PI * R * mezcla(1, 0.58, abre), paso = largo / NV, hueco = adentro ? 0.005 : 0;
  let lejos = 0, alto = 0;
  for (let j = 0, i = 0; j <= NV; j++) {
    const k = j / NV, th = k * Math.PI, sube = mezcla(th, 0.12 + 1.15 * k * k * k, abre);
    if (j) { const s = mezcla((k - 0.5 / NV) * Math.PI, 0.12 + 1.15 * (k - 0.5 / NV) ** 3, abre); lejos += Math.cos(s) * paso; alto += Math.sin(s) * paso; }
    const ancho = R * Math.sin(th) * mezcla(1, 0.86, abre), x = lejos - Math.sin(sube) * hueco, y = alto + Math.cos(sube) * hueco;
    for (let q = 0; q <= NU; q++, i++) {
      const f = (1 - (q / NU) * 2) * MEDIA * (1 - 0.05 * abre), fuera = (x - ancho * (1 - Math.cos(f)) * (1 - 0.6 * abre)) * ANCHA, lado = ancho * Math.sin(f) * ANCHA;
      p.setXYZ(i, ux * fuera + uz * lado, y * mezcla(BAJA, 1, abre) + 0.003, uz * fuera - ux * lado);
      uv.setXY(i, 0.5 + (a + f) / (2 * Math.PI), k);
    }
  }
  g.computeVertexNormals();
  return adentro ? pintar(g, "#f0d9a8") : pintar(g, "#fff", 0);
}

/** Los gajos, con luz en las juntas, y la corona de hojas en punta. */
function adentro() {
  const g = new THREE.SphereGeometry(1, 90, 30), p = g.attributes.position, tipo: number[] = [];
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)], junta = Math.abs(Math.cos(Math.atan2(x, z) * TIRAS / 2)) ** 14 * Math.hypot(x, z), r = R * (0.95 - 0.1 * junta);
    p.setXYZ(i, x * r * ANCHA, (y * r + R) * BAJA, z * r * ANCHA);
    tipo.push(junta > 0.45 ? 6 : 5);
  }
  g.computeVertexNormals();
  pintar(g, (q) => (Math.sin(q.y * 190 + Math.sin(Math.atan2(q.x, q.z) * 27) * 1.4) > 0.55 ? "#ffbe57" : "#f5951f"));
  g.setAttribute("tipo", new THREE.BufferAttribute(new Float32Array(tipo), 1));
  const hojas = Array.from({ length: 7 }, (_, i) => { const a = (i / 7) * Math.PI * 2 + 0.25, l = i % 2 ? 0.085 : 0.115; return pintar(new THREE.ConeGeometry(0.03, l, 4, 1).scale(1, 1, 0.32).translate(0, l / 2, 0).rotateX(0.62 + 0.2 * (i % 3)).rotateY(a).translate(Math.sin(a) * 0.012, 2 * R * BAJA - 0.008, Math.cos(a) * 0.012), i % 2 ? "#6f9234" : "#88a83f"); });
  return [g, ...hojas.map((h) => h.toNonIndexed()).map((h) => { h.computeVertexNormals(); return h; })];
}

/** Lo que tarda en caer una tira, en segundos. */
const PELA = 1.5;

/** La mandarina grande de la alfombra. Cada gajo ganado le pela una tira, y por el hueco sale luz. */
export function crearMandarinon(u: Uniformes, id: number) {
  const mat = crearMaterial(u, id, { mapa: dibujarCascara() }), fruta = adentro(), malla = new THREE.Mesh(new THREE.BufferGeometry(), mat.solido);
  malla.position.set(X, 0.019, Z); malla.rotation.y = -0.1;
  let meta = 0, va = 0, tiembla = 0, puesta = false;
  const armar = () => {
    malla.geometry.dispose();
    // Cada tira se despega con un tirón y se acomoda.
    const abre = (n: number) => { const k = Math.min(1, Math.max(0, va - n)); return k * k * (3 - 2 * k) + 0.07 * Math.sin(k * Math.PI * 2) * k; };
    malla.geometry = juntar([...(va > 0 ? fruta : fruta.slice(1)), ...ORDEN.flatMap((c, n) => { const a = abre(n); return a > 0 ? [tira(c, a, false), tira(c, a, true)] : [tira(c, 0, false)]; })]);
    mat.propios.ascua.value = 0.16 + 0.03 * va;
  };
  armar();
  return {
    malla, mat,
    /** Cuántas tiras tiene peladas. La primera vez aparece ya como estaba; después, se ve caer la que falta. */
    pelar(n: number) { meta = Math.min(TIRAS, Math.max(0, n)); if (!puesta || meta < va) { puesta = true; va = meta; armar(); } },
    peladas: () => va,
    tocar() { tiembla = 0.9; },
    /** Devuelve si se movió. */
    paso(dt: number) {
      let mueve = false;
      if (va < meta) { va = Math.min(meta, va + dt / PELA); armar(); mueve = true; }
      if (tiembla > 0) {
        tiembla = Math.max(0, tiembla - dt); mueve = true;
        const k = Math.sin((0.9 - tiembla) * 22) * tiembla * tiembla;
        malla.scale.set(1 + k * 0.13, 1 - k * 0.17, 1 + k * 0.13); malla.rotation.z = k * 0.07;
      }
      return mueve;
    },
  };
}

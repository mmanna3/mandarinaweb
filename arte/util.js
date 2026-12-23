import * as THREE from 'three';

/** Azar con semilla: la habitación sale igual en cada render. */
let s = 7;
export const semilla = (n) => { s = n; };
export const azar = (a = 1, b) => {
  s = (s * 1664525 + 1013904223) % 4294967296;
  const r = s / 4294967296;
  return b === undefined ? r * a : a + r * (b - a);
};
export const elegir = (xs) => xs[Math.floor(azar(xs.length))];

const h = (x, y, z) => {
  const n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return n - Math.floor(n);
};
const suave = (t) => t * t * (3 - 2 * t);
export function ruido(x, y = 0, z = 0) {
  const [i, j, k] = [Math.floor(x), Math.floor(y), Math.floor(z)];
  const [u, v, w] = [suave(x - i), suave(y - j), suave(z - k)];
  const m = (a, b, t) => a + (b - a) * t;
  return m(
    m(m(h(i, j, k), h(i + 1, j, k), u), m(h(i, j + 1, k), h(i + 1, j + 1, k), u), v),
    m(m(h(i, j, k + 1), h(i + 1, j, k + 1), u), m(h(i, j + 1, k + 1), h(i + 1, j + 1, k + 1), u), v),
    w,
  ) * 2 - 1;
}
export const fbm = (x, y = 0, z = 0) => ruido(x, y, z) * 0.6 + ruido(x * 2.1, y * 2.1, z * 2.1) * 0.28 + ruido(x * 4.3, y * 4.3, z * 4.3) * 0.12;

export function lienzo(w, hh, dibujar) {
  const c = document.createElement('canvas');
  c.width = w; c.height = hh;
  const g = c.getContext('2d');
  dibujar(g, w, hh);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

export const mat = (color, rough = 0.85, extra = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0, side: THREE.DoubleSide, ...extra });

export function malla(geo, material, pos = [0, 0, 0], rot = [0, 0, 0]) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(...pos); m.rotation.set(...rot);
  m.castShadow = m.receiveShadow = true;
  return m;
}
export const caja = (w, hh, d, material, pos, rot) => malla(new THREE.BoxGeometry(w, hh, d), material, pos, rot);
export const cilindro = (r1, r2, hh, material, pos, rot, seg = 40) => malla(new THREE.CylinderGeometry(r1, r2, hh, seg), material, pos, rot);

/** Superficie paramétrica: f(u, v) → [x, y, z]. */
export function superficie(nu, nv, f, cerrada = false) {
  const pos = [], uv = [], idx = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    pos.push(...f(i / nu, j / nv)); uv.push(i / nu, j / nv);
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1;
    idx.push(a, b, d, a, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals(); g.userData = { parametrica: true, cerrada };
  return g;
}

export const tubo = (puntos, r, material, seg = 40) =>
  malla(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(puntos.map((p) => new THREE.Vector3(...p))), seg, r, 8), material);

/** Hoja con nervadura: nace en el origen y crece hacia +z, cayendo por su peso. */
export function hoja({ largo = 0.3, ancho = 0.1, caida = 0.5, pliegue = 0.25, cortes = 0, forma = 1 }) {
  return superficie(12, cortes ? 90 : 20, (u, v) => {
    const lado = u * 2 - 1;
    let w = ancho * Math.pow(Math.sin(Math.PI * Math.pow(v, forma)), 0.75);
    if (cortes && Math.abs(lado) > 0.32 && v > 0.16 && v < 0.93) {
      const fase = (v * cortes) % 1;
      if (fase > 0.72) w *= 0.36 / Math.abs(lado);
    }
    const x = lado * w;
    const ang = v * caida;
    const z = (Math.sin(ang) / (caida || 1e-3)) * largo + (cortes ? Math.abs(x) * 0.35 : 0);
    const y = -((1 - Math.cos(ang)) / (caida || 1e-3)) * largo + Math.abs(x) * pliegue - (x * x) / (ancho || 1) * 0.3;
    return [x, y, z];
  });
}

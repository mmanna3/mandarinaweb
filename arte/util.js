import * as THREE from 'three';
import { hoja as formaHoja, ruido } from '../src/components/habitacion/vivo/formas.js';

export { ruido };

/** Azar con semilla: la habitación sale igual en cada render. */
let s = 7;
export const semilla = (n) => { s = n; };
export const azar = (a = 1, b) => {
  s = (s * 1664525 + 1013904223) % 4294967296;
  const r = s / 4294967296;
  return b === undefined ? r * a : a + r * (b - a);
};
export const elegir = (xs) => xs[Math.floor(azar(xs.length))];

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

/** Hoja con nervadura (la forma está en vivo/formas.js). */
export const hoja = (o) => superficie(12, o.cortes ? 90 : 20, formaHoja(o));

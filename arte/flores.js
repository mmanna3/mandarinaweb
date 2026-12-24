import * as THREE from 'three';
import { azar, cilindro, elegir, malla, mat, ruido, semilla } from './util.js';

const torno = (puntos, m, pos) => malla(new THREE.LatheGeometry(puntos.map(([x, y]) => new THREE.Vector2(x, y)), 48), m, pos);

/** Cenicero con ceniza y una tuca. El porro prendido se mueve: lo dibuja la web. */
export function cenicero(R) {
  semilla(420);
  const g = new THREE.Group(), loza = mat('#3f6f68', 0.3);
  g.add(torno([[0, 0], [R * 0.86, 0], [R * 0.98, 0.008], [R, 0.03], [R * 0.95, 0.035], [R * 0.86, 0.032], [R * 0.78, 0.014], [0, 0.011]], loza));
  const ceniza = new THREE.SphereGeometry(1, 28, 10); const p = ceniza.attributes.position;
  for (let i = 0; i < p.count; i++) { const k = 1 + 0.3 * ruido(p.getX(i) * 4, p.getY(i) * 4, p.getZ(i) * 4); p.setXYZ(i, p.getX(i) * k * R * 0.42, p.getY(i) * k * 0.009, p.getZ(i) * k * R * 0.36); }
  ceniza.computeVertexNormals(); g.add(malla(ceniza, mat('#9a917f', 1), [-R * 0.18, 0.013, -R * 0.1]));
  for (let i = 0; i < 9; i++) g.add(malla(new THREE.IcosahedronGeometry(azar(0.002, 0.0045), 1), mat(elegir(['#c4b99e', '#6b6358', '#3a332c']), 1), [azar(-0.55, 0.45) * R, 0.0165, azar(-0.5, 0.5) * R]));
  const papel = mat('#f0e2bd', 0.9);
  // Una tuca vieja.
  g.add(cilindro(0.005, 0.0045, 0.026, papel, [-R * 0.3, 0.021, R * 0.36], [0, 0.5, Math.PI / 2]), cilindro(0.0052, 0.005, 0.005, mat('#2a211b', 1), [-R * 0.3 - 0.0125, 0.021, R * 0.36 + 0.007], [0, 0.5, Math.PI / 2]));
  return g;
}

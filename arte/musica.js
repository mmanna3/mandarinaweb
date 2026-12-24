import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { caja, cilindro, lienzo, malla, mat } from './util.js';
import { TECLADO } from '../src/components/habitacion/vivo/medidas.js';

/** Teclado Casio en su soporte de tijera. Las teclas se tocan en la web: las medidas tienen que ser las de TECLADO. */
export function teclado({ negro }) {
  const g = new THREE.Group(), { largo: L, alto: Y, blancas: N, zTeclas, largoBlanca, largoNegra } = TECLADO;
  const gris = mat('#3a332e', 0.45), blanco = mat('#f1e6c8', 0.35);
  g.add(malla(new RoundedBoxGeometry(L, 0.075, 0.31, 4, 0.015), gris, [0, Y - 0.0425, 0]));
  for (const s of [-1, 1]) g.add(caja(0.03, 0.035, 0.93, negro, [s * 0.27, 0.35, 0], [0.86, 0, 0]), caja(0.03, 0.035, 0.93, negro, [s * 0.24, 0.35, 0], [-0.86, 0, 0]), caja(0.03, 0.025, 0.3, negro, [s * 0.27, Y - 0.09, 0]));
  g.add(cilindro(0.012, 0.012, 0.5, negro, [0, 0.35, 0], [0, 0, Math.PI / 2]));
  g.add(caja(L - 0.03, 0.004, largoBlanca + 0.008, mat('#120d0a', 0.9), [0, Y - 0.004, zTeclas]));
  // Son finitas: sin tinta, que si no las líneas las tapan.
  const w = (L - 0.04) / N, tecla = (m) => { m.userData.sinTinta = true; g.add(m); };
  for (let i = 0; i < N; i++) {
    const x = -L / 2 + 0.02 + w * (i + 0.5); tecla(caja(w * 0.9, 0.014, largoBlanca, blanco, [x, Y - 0.002, zTeclas]));
    if (![2, 6].includes(i % 7) && i < N - 1) tecla(caja(w * 0.56, 0.018, largoNegra, negro, [x + w / 2, Y + 0.009, zTeclas - (largoBlanca - largoNegra) / 2]));
  }
  g.add(caja(0.17, 0.004, 0.05, new THREE.MeshStandardMaterial({ color: '#000', emissive: '#e8a24a', emissiveIntensity: 0.7 }), [0, Y - 0.004, -0.085]));
  for (const s of [-1, 1]) {
    for (let i = 0; i < 6; i++) g.add(caja(0.14, 0.003, 0.004, mat('#17110d', 0.9), [s * 0.39, Y - 0.0045, -0.125 + i * 0.013]));
    for (let i = 0; i < 5; i++) g.add(cilindro(0.008, 0.008, 0.01, mat(['#c9502a', '#d8b06a', '#7f8f5a', '#d8b06a', '#d8b06a'][i]), [s * (0.125 + i * 0.033), Y - 0.002, -0.07]));
  }
  const marca = lienzo(256, 64, (c, W, H) => { c.fillStyle = '#3a332e'; c.fillRect(0, 0, W, H); c.fillStyle = '#f1e6c8'; c.font = '700 54px Helvetica'; c.textAlign = 'center'; c.fillText('CASIO', W / 2, 51); });
  g.add(malla(new THREE.PlaneGeometry(0.1, 0.025), mat('#fff', 0.6, { map: marca }), [0.2, Y - 0.0042, -0.125], [-Math.PI / 2, 0, 0]));
  return g;
}

/** Bic Cristal negra: hexagonal y transparente, tanque de tinta a la vista, punta de latón, tapita atrás y el capuchón al lado. */
export function birome() {
  const g = new THREE.Group(), negro = mat('#15110f', 0.3), laton = mat('#c79a48', 0.3, { metalness: 0.6 });
  const eje = (r1, r2, l, m, x, seg = 16) => { const c = cilindro(r1, r2, l, m, [x, 0, 0], [0, 0, Math.PI / 2], seg); g.add(c); return c; };
  const R = 0.0052, L = 0.15;
  const vidrio = eje(R, R, L * 0.84, mat('#efe6cc', 0.15, { transparent: true, opacity: 0.45, depthWrite: false, flatShading: true }), 0.004, 6); vidrio.castShadow = false; vidrio.userData.contorno = true;
  eje(0.0022, 0.0022, L * 0.78, negro, 0.004);
  eje(0.0016, R * 0.96, 0.014, mat('#efe6cc', 0.3, { transparent: true, opacity: 0.6 }), 0.074);
  eje(0.0006, 0.0021, 0.012, laton, 0.086);
  eje(R * 0.9, R * 0.9, 0.007, negro, -0.0625);
  const brillo = new THREE.Mesh(new THREE.BoxGeometry(L * 0.8, 0.0008, 0.0016), new THREE.MeshBasicMaterial({ color: '#fff4d6' })); brillo.position.set(0.004, R * 0.9, 0); brillo.userData.sinTinta = true; g.add(brillo);
  const cap = new THREE.Group(); cap.position.set(0.02, 0.001, 0.034); cap.rotation.y = 0.5; g.add(cap);
  cap.add(cilindro(0.0062, 0.0056, 0.056, negro, [0, 0, 0], [0, 0, Math.PI / 2], 20), caja(0.042, 0.0022, 0.004, negro, [0.004, 0.0082, 0]), caja(0.004, 0.006, 0.004, negro, [-0.0175, 0.006, 0]));
  return g;
}

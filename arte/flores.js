import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { azar, cilindro, elegir, lienzo, malla, mat, ruido, semilla } from './util.js';

const torno = (puntos, m, pos) => malla(new THREE.LatheGeometry(puntos.map(([x, y]) => new THREE.Vector2(x, y)), 48), m, pos);

/** Un cogollo: cálices apretados en espiral alrededor de un huevito, con pistilos que asoman. */
function cogollo({ calices, pistilo, gordo = 1 }, largo) {
  const partes = [], q = new THREE.Quaternion(), arriba = new THREE.Vector3(0, 1, 0);
  const sumar = (g, color) => {
    if (g.index) g = g.toNonIndexed();
    const c = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) c.toArray(a, i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); partes.push(g);
  };
  const N = 30;
  for (let i = 0; i < N; i++) {
    const t = (i + 0.5) / N, a = i * 2.4 + azar(-0.2, 0.2), r = largo * 0.36 * gordo * Math.sin(Math.PI * (0.1 + t * 0.86)) ** 0.8;
    const p = new THREE.Vector3(Math.cos(a) * r, (t - 0.5) * largo, Math.sin(a) * r);
    const d = p.clone().setY(p.y * 0.4 + largo * 0.32).normalize(), l = largo * azar(0.15, 0.21);
    const g = new THREE.SphereGeometry(l, 9, 7); g.scale(0.72, 1.15, 0.72); g.applyQuaternion(q.setFromUnitVectors(arriba, d)); g.translate(p.x, p.y, p.z);
    sumar(g, elegir(calices));
    if (i % 2) for (let k = 0; k < 2; k++) {
      const e = d.clone().add(new THREE.Vector3(azar(-0.7, 0.7), azar(-0.3, 0.6), azar(-0.7, 0.7))).normalize(), b = p.clone().addScaledVector(d, l * 0.8);
      const h = new THREE.ConeGeometry(largo * 0.034, largo * 0.27, 4); h.applyQuaternion(q.setFromUnitVectors(arriba, e)); h.translate(b.x + e.x * largo * 0.08, b.y + e.y * largo * 0.08, b.z + e.z * largo * 0.08);
      sumar(h, pistilo);
    }
  }
  return mergeGeometries(partes);
}

const rotulo = (texto, papel, tinta) => lienzo(512, 256, (g, w, h) => {
  g.fillStyle = papel; g.fillRect(0, 0, w, h);
  g.strokeStyle = tinta; g.lineWidth = 7; g.strokeRect(16, 16, w - 32, h - 32);
  g.fillStyle = tinta; g.textAlign = 'center'; g.textBaseline = 'middle';
  texto.split(' ').forEach((t, i) => { g.font = '700 108px "Bradley Hand",cursive'; g.lineWidth = 9; g.strokeText(t, w / 2, 82 + i * 96, w - 70); g.fillText(t, w / 2, 82 + i * 96, w - 70); });
});

/** Frasco de vidrio con flores. `cepa`: { nombre, calices, pistilo, gordo, papel, tinta, tapa }. */
export function frasco({ r, alto }, cepa) {
  const g = new THREE.Group(), cuerpo = alto * 0.84;
  const perfil = (d) => [[0, d], [r * 0.9 - d, d], [r - d, r * 0.13 + d], [r - d, cuerpo - r * 0.32], [r * 0.8 - d, cuerpo - 0.004], [r * 0.8 - d, cuerpo]];
  const lleno = cuerpo * 0.8, largo = r * 1.05;
  const flor = mat('#fff', 0.8, { vertexColors: true }); flor.color.setScalar(1.45);
  // De afuera hacia adentro se ve solo la primera capa: alcanza con llenar la mitad de adelante y el centro.
  for (let y = largo * 0.42, f = 0; y < lleno; y += largo * 0.56, f++) for (let i = 0; i < 6; i++) {
    const a = (i + (f % 2) / 2) * 1.047 + azar(-0.15, 0.15), l = largo * azar(0.85, 1.12), d = r * 0.97 - l * 0.6;
    const m = malla(cogollo(cepa, l), flor, [Math.cos(a) * d, y + azar(-0.005, 0.005), Math.sin(a) * d], [azar(-0.8, 0.8), azar(6), azar(-0.8, 0.8)]); m.userData.siluetaSola = true; g.add(m);
  }
  g.add(cilindro(r * 0.5, r * 0.5, lleno * 0.9, mat(cepa.calices[0], 1), [0, lleno * 0.47, 0]));
  const vidrio = mat('#dfe8c8', 0.15, { transparent: true, opacity: 0.13, depthWrite: false, side: THREE.FrontSide });
  const v = torno(perfil(0), vidrio); v.castShadow = false; v.userData.contorno = true; g.add(v);
  // Los brillos del vidrio, como los pintaría alguien: una tira larga y una corta.
  const brillo = (a, ancho, y0, y1, op) => { const m = malla(new THREE.CylinderGeometry(r * 1.004, r * 1.004, y1 - y0, 8, 1, true, a, ancho), new THREE.MeshBasicMaterial({ color: '#fff2cf', transparent: true, opacity: op, depthWrite: false }), [0, (y0 + y1) / 2, 0]); m.castShadow = false; m.userData.sinTinta = true; g.add(m); };
  brillo(-0.95, 0.2, cuerpo * 0.16, cuerpo * 0.76, 0.42); brillo(-0.66, 0.07, cuerpo * 0.4, cuerpo * 0.76, 0.3); brillo(0.92, 0.1, cuerpo * 0.14, cuerpo * 0.7, 0.2);
  const et = malla(new THREE.CylinderGeometry(r * 1.012, r * 1.012, r * 0.86, 24, 1, true, -0.86, 1.72), mat('#fff', 0.9, { map: rotulo(cepa.nombre, cepa.papel, cepa.tinta) }), [0, cuerpo * 0.36, 0]); g.add(et);
  if (cepa.tapa === 'corcho') g.add(cilindro(r * 0.84, r * 0.74, alto * 0.17, mat('#b98550', 0.95), [0, cuerpo + alto * 0.05, 0]));
  else {
    const metal = mat('#c39a4a', 0.35, { metalness: 0.45 });
    g.add(cilindro(r * 0.88, r * 0.88, alto * 0.11, metal, [0, cuerpo + alto * 0.045, 0]), cilindro(r * 0.92, r * 0.92, 0.005, metal, [0, cuerpo - alto * 0.005, 0]));
  }
  return g;
}

export const CEPAS = {
  limon: { nombre: 'Lemon Haze', calices: ['#86ab38', '#9cc04a', '#719a32', '#b4cc5e'], pistilo: '#e0812a', papel: '#ecdcae', tinta: '#2f3a0c', tapa: 'metal' },
  violeta: { nombre: 'Purple Kush', calices: ['#7048c4', '#8560dc', '#5c3ba6', '#7f9450', '#9a78ea'], pistilo: '#f0a24a', gordo: 1.15, papel: '#e2cfa6', tinta: '#36134a', tapa: 'corcho' },
};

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

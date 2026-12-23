import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import * as T from './texturas.js';
import { azar, caja, cilindro, elegir, fbm, hoja, malla, mat, ruido, semilla, superficie, tubo } from './util.js';

const { P } = T;
const grupo = (padre, pos = [0, 0, 0], rot = [0, 0, 0], escala = 1) => {
  const g = new THREE.Group(); g.position.set(...pos); g.rotation.set(...rot); g.scale.setScalar(escala); padre.add(g); return g;
};
const redondeada = (w, h, d, r, m, pos, rot) => malla(new RoundedBoxGeometry(w, h, d, 4, r), m, pos, rot);
const repetir = (t, x, y) => { const c = t.clone(); c.wrapS = c.wrapT = THREE.RepeatWrapping; c.repeat.set(x, y); c.needsUpdate = true; return c; };

export const ANCHO = 2.75;

export function crearEscena({ logo, tapas, renglones }) {
  const e = new THREE.Scene();
  const roble = mat('#fff', 0.6, { map: T.madera('#a5672f', '#5b3014', { seed: 2 }) });
  const nogal = mat('#fff', 0.5, { map: T.madera('#7c4522', '#38190b', { seed: 5 }) });
  const verdes = ['#4d5e23', '#5f6d2b', '#3d4f20', '#6f7a34'].map((c) => mat(c, 0.55));
  const laton = mat('#b98a3c', 0.35, { metalness: 0.7 });
  const negro = mat('#17100c', 0.45);

  // ── Ambiente ──
  semilla(3);
  const cuarto = grupo(e);
  const revoque = mat('#fff', 0.95, { map: T.pared() });
  cuarto.add(malla(new THREE.PlaneGeometry(ANCHO * 2, 3), revoque, [0, 1.5, 0]));
  cuarto.add(malla(new THREE.PlaneGeometry(7, 3), revoque, [-ANCHO, 1.5, 3.5], [0, Math.PI / 2, 0]));
  cuarto.add(malla(new THREE.PlaneGeometry(7, 3), revoque, [ANCHO, 1.5, 3.5], [0, -Math.PI / 2, 0]));
  cuarto.add(malla(new THREE.PlaneGeometry(ANCHO * 2, 7), mat('#fff', 0.55, { map: repetir(T.madera('#9a5f2f', '#4a2611', { tablas: 8, seed: 8 }), 1.3, 2.4) }), [0, 0, 3.5], [-Math.PI / 2, 0, 0]));
  cuarto.add(caja(ANCHO * 2, 0.11, 0.025, nogal, [0, 0.055, 0.012]));
  cuarto.children.forEach((m) => (m.castShadow = false));
  for (const x of [-1, 1]) cuarto.add(caja(0.025, 0.11, 7, nogal, [x * (ANCHO - 0.012), 0.055, 3.5]));

  // Paneles acústicos de la sala, detrás de la guitarra.
  const espuma = mat('#3a2415', 1);
  for (const [i, x] of [-0.42, 0.2, 0.82, 1.44].entries()) for (let j = 0; j < 4; j++) {
    const w = 0.47, vert = (i + j) % 2;
    const g = superficie(vert ? 60 : 2, vert ? 2 : 60, (u, v) => {
      const k = vert ? u : v;
      return [(u - 0.5) * w, (v - 0.5) * 0.47, 0.022 + 0.02 * Math.abs(((k * 10) % 1) * 2 - 1)];
    });
    cuarto.add(malla(g, espuma, [x, 1.0 + j * 0.49, 0]));
  }

  // ── Ventana y cortinas ──
  const v = grupo(e, [-1.62, 1.72, 0]);
  const vidrio = T.ventana();
  v.add(malla(new THREE.PlaneGeometry(1.16, 1.16), new THREE.MeshStandardMaterial({ color: '#000', emissive: '#fff', emissiveMap: vidrio, emissiveIntensity: 0.62, roughness: 1 }), [0, 0, 0.004]));
  for (const x of [-0.6, 0, 0.6]) v.add(caja(x ? 0.07 : 0.035, 1.24, 0.05, roble, [x, 0, 0.025]));
  for (const y of [-0.6, 0.12, 0.6]) v.add(caja(1.26, Math.abs(y) > 0.5 ? 0.07 : 0.03, 0.05, roble, [0, y, 0.025]));
  v.add(caja(1.4, 0.035, 0.15, roble, [0, -0.64, 0.075]));
  v.add(cilindro(0.013, 0.013, 1.9, laton, [0, 0.74, 0.19], [0, 0, Math.PI / 2]));
  const arpillera = mat('#fff', 1, { map: T.tela('#a8692f') });
  for (const lado of [-1, 1]) v.add(malla(superficie(90, 30, (a, b) => {
    const angosto = 1 - 0.3 * Math.exp(-((b - 0.4) ** 2) / 0.05);
    const x = lado * (0.92 - (1 - a) * 0.42 * angosto);
    return [x, 0.75 - b * 1.48, 0.19 + 0.032 * Math.sin(a * 34 + b * 1.4) + 0.012 * ruido(a * 6, b * 4)];
  }), arpillera));
  // Macetita y taza en el alféizar.
  v.add(cilindro(0.05, 0.036, 0.075, mat(P.terracota), [-0.33, -0.585, 0.085]));
  for (let i = 0; i < 9; i++) v.add(malla(hoja({ largo: 0.13, ancho: 0.018, caida: 0.7 }), verdes[i % 4], [-0.33, -0.55, 0.085], [-0.9 + azar(-0.3, 0.3), i * 0.7, 0, 'YXZ']));

  // ── Cama ──
  const cama = grupo(e, [-ANCHO + 0.08, 0, 0.12]);
  const L = 2.05, A = 1.12;
  cama.add(redondeada(0.07, 0.98, A + 0.06, 0.03, nogal, [0, 0.49, A / 2]));
  for (let i = 0; i < 6; i++) cama.add(caja(0.09, 0.62, 0.035, roble, [0.006, 0.62, 0.12 + i * 0.176]));
  cama.add(redondeada(0.06, 0.52, A + 0.06, 0.03, nogal, [L, 0.26, A / 2]));
  cama.add(redondeada(L, 0.17, 0.045, 0.015, nogal, [L / 2, 0.24, A + 0.005]));
  cama.add(redondeada(L - 0.08, 0.24, A - 0.02, 0.07, mat('#e3cfa0', 0.95), [L / 2, 0.42, A / 2]));
  const manta = (x0, x1, alto, cuelga, m, sem, arruga = 1, afuera = 0) => malla(superficie(110, 90, (a, b) => {
    const x = x0 + (x1 - x0) * a, s1 = b * (A + cuelga + 0.02), r = 0.07;
    const n = (fbm(x * 3.2, s1 * 3.6, sem) * 0.028 + Math.max(0, fbm(x * 7 + s1 * 5, s1 * 2, sem + 4)) * 0.02) * arruga;
    const bordeX = Math.exp(-Math.min(a, 1 - a) * 40) * 0.02;
    if (s1 < A - r) return [x, alto + n - bordeX + 0.012, s1];
    const q = Math.min((s1 - (A - r)) / r, Math.PI / 2);
    const baja = Math.max(0, s1 - (A - r) - (r * Math.PI) / 2);
    const onda = baja * 0.07 * Math.sin(x * 21 + sem) + n * 0.7;
    return [x, alto - r + Math.cos(q) * r - baja, A - r + Math.sin(q) * (r + 0.015 + afuera) + onda + 0.012];
  }), m);
  cama.add(manta(0.62, L - 0.05, 0.56, 0.36, mat('#fff', 0.95, { map: T.tela('#b9853f', 0.2) }), 2, 1, 0.04));
  cama.add(manta(1.0, L - 0.16, 0.578, 0.27, mat('#fff', 1, { map: T.crochet() }), 2, 1, 0.062));
  cama.add(redondeada(0.24, 0.05, A + 0.01, 0.025, mat('#ead9b0', 0.95), [0.68, 0.575, A / 2]));
  const almohada = (w, h, d, m, pos, rot) => malla(superficie(48, 32, (a, b) => {
    const th = a * 2 * Math.PI, ph = b * Math.PI - Math.PI / 2, pw = (q, k) => Math.sign(q) * Math.abs(q) ** k;
    const cx = pw(Math.cos(th), 0.45) * pw(Math.cos(ph), 0.4), cz = pw(Math.sin(th), 0.45) * pw(Math.cos(ph), 0.4);
    const bomba = (1 - 0.72 * Math.max(Math.abs(cx), Math.abs(cz)) ** 3);
    return [cx * w / 2, Math.sin(ph) * (h / 2) * bomba + fbm(cx * 3, cz * 3, w * 9) * 0.014, cz * d / 2];
  }, true), m, pos, rot);
  cama.add(almohada(0.4, 0.2, 0.52, mat('#ecdcb4', 0.95), [0.27, 0.67, 0.31], [0.05, 0.05, 0.62]));
  cama.add(almohada(0.4, 0.2, 0.52, mat('#dcc18a', 0.95), [0.29, 0.67, 0.82], [0, -0.1, 0.55]));
  cama.add(almohada(0.36, 0.17, 0.37, mat('#fff', 1, { map: T.tela('#a14a20') }), [0.51, 0.71, 0.62], [0.1, 0.25, 0.75]));

  // ── Cuadro de Los Beatles ──
  const cuadro = grupo(e, [-0.27, 1.93, 0.05], [0, 0, -0.012]);
  cuadro.add(caja(0.7, 0.7, 0.03, nogal, [0, 0, 0.01]));
  cuadro.add(caja(0.62, 0.62, 0.006, mat('#e6d3a5'), [0, 0, 0.025]));
  cuadro.add(malla(new THREE.PlaneGeometry(0.54, 0.54), mat('#fff', 0.7, { map: T.beatles() }), [0, 0, 0.03]));

  // ── Guitarra criolla ──
  const gui = grupo(e, [1.43, 1.75, 0.075], [0, 0, 0.04], 1.1);
  const contorno = [[0, -0.245], [0.1, -0.24], [0.17, -0.19], [0.187, -0.11], [0.165, -0.03], [0.127, 0.04], [0.122, 0.09], [0.14, 0.15], [0.137, 0.2], [0.095, 0.236], [0.03, 0.242]];
  const curva = new THREE.CatmullRomCurve3([...contorno, ...contorno.slice(1).reverse().map(([x, y]) => [-x, y])].map(([x, y]) => new THREE.Vector3(x, y - 0.14, 0)), true);
  const forma = new THREE.Shape(curva.getPoints(140).map((p) => new THREE.Vector2(p.x, p.y)));
  const pino = mat('#d98a35', 0.32), palisandro = mat('#4b2110', 0.35);
  gui.add(malla(new THREE.ExtrudeGeometry(forma, { depth: 0.085, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 3 }), [pino, palisandro]));
  const aro = (r1, r2, c, z) => gui.add(malla(new THREE.RingGeometry(r1, r2, 60), mat(c, 0.5), [0, 0.0, z]));
  aro(0, 0.043, '#120804', 0.0905); aro(0.043, 0.049, '#e2c07a', 0.0908); aro(0.049, 0.057, '#6b2413', 0.0908); aro(0.057, 0.061, '#e2c07a', 0.0908);
  gui.add(caja(0.165, 0.024, 0.01, palisandro, [0, -0.2, 0.094]), caja(0.075, 0.006, 0.008, mat('#eadbb5'), [0, -0.197, 0.101]));
  gui.add(caja(0.053, 0.46, 0.022, mat('#2a130a', 0.4), [0, 0.265, 0.096]), caja(0.049, 0.36, 0.03, nogal, [0, 0.31, 0.078]));
  for (let i = 1; i < 17; i++) gui.add(caja(0.052, 0.0022, 0.003, laton, [0, 0.49 - 0.65 * (1 - 2 ** (-i / 12)), 0.108]));
  gui.add(caja(0.054, 0.006, 0.006, mat('#eadbb5'), [0, 0.493, 0.108]));
  gui.add(redondeada(0.072, 0.175, 0.02, 0.008, nogal, [0, 0.578, 0.088], [-0.14, 0, 0]));
  for (const x of [-0.016, 0.016]) gui.add(caja(0.011, 0.11, 0.024, negro, [x, 0.578, 0.089], [-0.14, 0, 0]));
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]) gui.add(redondeada(0.026, 0.017, 0.012, 0.005, mat('#ead9ae', 0.4), [s * 0.052, 0.535 + i * 0.042, 0.082]));
  for (let i = 0; i < 6; i++) { const c = cilindro(0.001, 0.001, 0.695, mat('#efe2bd', 0.3), [(i - 2.5) * 0.0082, 0.146, 0.1115], [0, 0, 0], 6); c.userData.sinTinta = true; gui.add(c); }
  gui.add(caja(0.05, 0.08, 0.025, nogal, [0, 0.66, 0.0]), tubo([[-0.03, 0.655, 0.02], [-0.032, 0.62, 0.09], [-0.03, 0.63, 0.13]], 0.006, negro), tubo([[0.03, 0.655, 0.02], [0.032, 0.62, 0.09], [0.03, 0.63, 0.13]], 0.006, negro));

  // ── Pizarrón de las fechas ──
  semilla(61);
  const piz = grupo(e, [0.66, 1.84, 0.05]);
  const [pw, ph] = [0.98, 0.82];
  const pizarra = malla(new THREE.PlaneGeometry(pw, ph), mat('#fff', 0.95, { map: T.pizarra(renglones) }), [0, 0, 0.012]);
  piz.add(caja(pw + 0.02, ph + 0.02, 0.012, nogal, [0, 0, 0.004]), pizarra);
  for (const s of [-1, 1]) piz.add(caja(0.045, ph + 0.09, 0.035, roble, [s * (pw / 2 + 0.02), 0, 0.015]), caja(pw + 0.04, 0.045, 0.034, roble, [0, s * (ph / 2 + 0.02), 0.015]));
  piz.add(caja(pw * 0.8, 0.014, 0.075, roble, [0, -ph / 2 - 0.02, 0.06]));
  for (const [x, c, g] of [[-0.24, '#efe6cc', 0.1], [-0.16, '#e59a4a', -0.15], [-0.1, '#efe6cc', 0.3]]) piz.add(cilindro(0.007, 0.007, 0.06, mat(c), [x, -ph / 2 - 0.006, 0.07], [0, g, Math.PI / 2], 12));
  piz.add(redondeada(0.12, 0.032, 0.045, 0.006, mat('#5a3a22'), [0.22, -ph / 2 + 0.006, 0.06]));

  // ── Mueble de los discos ──
  semilla(21);
  const dis = grupo(e, [0.56, 0, 0.06]); dis.name = 'discoteca';
  const W = 1.72, H = 0.93, D = 0.44;
  dis.add(redondeada(W + 0.05, 0.04, D + 0.03, 0.01, roble, [0, H, D / 2]), caja(W, 0.03, D, nogal, [0, 0.115, D / 2]), caja(W, 0.022, D, nogal, [0, 0.52, D / 2]), caja(W, H - 0.1, 0.012, mat('#1d0f07'), [0, H / 2 + 0.05, 0.01]));
  for (let i = 0; i <= 4; i++) dis.add(caja(i % 4 ? 0.02 : 0.03, H - 0.1, D, roble, [-W / 2 + (i * W) / 4, H / 2 + 0.05, D / 2]));
  for (const x of [-1, 1]) for (const z of [0.05, D - 0.05]) dis.add(cilindro(0.022, 0.014, 0.12, nogal, [x * (W / 2 - 0.08), 0.055, z]));
  const lomos = ['#a8431f', '#c98a2e', '#6d2119', '#59612f', '#d9bd84', '#33211a', '#7f4a26', '#ddc99a', '#8b9160', '#c4651f', '#3e4a3a', '#5d2b1d'];
  for (let f = 0; f < 2; f++) for (let c = 0; c < 4; c++) {
    const x0 = -W / 2 + (c * W) / 4 + 0.018, y0 = f ? 0.533 : 0.132;
    const tope = x0 + W / 4 - 0.036 - (f === 0 && c === 2 ? 0.13 : azar(0, 0.05));
    for (let x = x0; x < tope;) {
      const g = azar(0.007, 0.017), alto = azar(0.325, 0.345);
      dis.add(caja(g * 0.9, alto, 0.33, mat(elegir(lomos), 0.6), [x + g / 2, y0 + alto / 2, D - 0.18 + azar(-0.012, 0.012)], [0, 0, azar(-0.008, 0.008)]));
      x += g;
    }
  }
  // Tapas reales apoyadas al frente.
  const tapa = (t, x, y, z, rot, l = 0.33) => dis.add(malla(new RoundedBoxGeometry(l, l, 0.008, 1, 0.001), [0, 1, 2, 3, 4, 5].map((i) => (i === 4 ? mat('#fff', 0.5, { map: t }) : mat('#d3bb8a'))), [x, y, z], rot));
  tapa(tapas.departamento, -0.04, H + 0.17, 0.09, [-0.2, 0.06, 0], 0.3);

  const toc = grupo(dis, [-0.47, H + 0.02, 0.235], [0, 0, 0], 1.12);
  toc.add(redondeada(0.5, 0.075, 0.37, 0.012, nogal, [0, 0.05, 0]), caja(0.48, 0.006, 0.35, mat('#caa467', 0.35, { metalness: 0.35 }), [0, 0.089, 0]));
  for (const x of [-0.2, 0.2]) for (const z of [-0.14, 0.14]) toc.add(cilindro(0.02, 0.024, 0.02, negro, [x, 0.008, z]));
  toc.add(cilindro(0.157, 0.157, 0.016, mat('#8f8063', 0.3, { metalness: 0.8 }), [-0.06, 0.1, 0]), cilindro(0.151, 0.151, 0.005, mat('#120d0b', 0.22), [-0.06, 0.111, 0], [0, 0, 0], 80));
  for (let r = 0.066; r < 0.15; r += 0.0085) toc.add(malla(new THREE.RingGeometry(r, r + 0.0018, 70), mat('#3b2c23', 0.25), [-0.06, 0.1139, 0], [-Math.PI / 2, 0, 0]));
  const etiqueta = malla(new THREE.CircleGeometry(0.052, 50), mat(P.mandarina, 0.6), [-0.06, 0.1142, 0], [-Math.PI / 2, 0, 0]);
  etiqueta.name = 'etiqueta'; toc.add(etiqueta, cilindro(0.004, 0.004, 0.02, laton, [-0.06, 0.12, 0]));
  toc.add(cilindro(0.03, 0.034, 0.03, negro, [0.185, 0.105, -0.115]), cilindro(0.012, 0.012, 0.05, laton, [0.185, 0.13, -0.115]));
  toc.add(tubo([[0.19, 0.15, -0.15], [0.182, 0.15, -0.08], [0.165, 0.147, 0.03], [0.105, 0.132, 0.085], [0.07, 0.122, 0.092]], 0.005, laton), caja(0.03, 0.014, 0.018, negro, [0.063, 0.121, 0.094], [0, 0.3, 0]));
  toc.add(cilindro(0.015, 0.017, 0.014, laton, [0.2, 0.1, 0.13]), cilindro(0.009, 0.01, 0.012, laton, [0.155, 0.1, 0.14]));

  // Lámpara globo.
  const lampara = grupo(dis, [0.67, H + 0.02, 0.2]);
  lampara.add(cilindro(0.075, 0.085, 0.045, nogal, [0, 0.022, 0]));
  const globo = malla(new THREE.SphereGeometry(0.135, 48, 32), new THREE.MeshStandardMaterial({ color: '#000', emissive: '#ffc873', emissiveIntensity: 7, roughness: 1 }), [0, 0.17, 0]);
  globo.name = 'globo'; globo.castShadow = false; lampara.add(globo);

  // ── Mandarinas ──
  semilla(5);
  const texMand = mat('#d96c12', 0.42), blanco = mat('#e8c98c', 0.95), gajoM = mat('#e98a22', 0.35), piel = mat('#cf6410', 0.5);
  const mandarina = (padre, pos, r = 0.045) => {
    const g = grupo(padre, pos, [azar(-0.5, 0.5), azar(6), azar(-0.3, 0.3)]);
    g.add(malla(superficie(48, 32, (a, b) => {
      const th = a * 2 * Math.PI, ph = b * Math.PI, k = r * (1 + 0.012 * ruido(a * 40, b * 30)), hoyo = Math.exp(-ph * ph * 14) * 0.14 + Math.exp(-((Math.PI - ph) ** 2) * 14) * 0.1;
      return [Math.sin(ph) * Math.cos(th) * k, Math.cos(ph) * k * (0.8 - hoyo), Math.sin(ph) * Math.sin(th) * k];
    }, true), texMand), cilindro(0.004, 0.005, 0.008, verdes[2], [0, r * 0.7, 0], [0, 0, 0], 6));
    return g;
  };
  const gajo = (padre, pos, rot, k = 1) => padre.add(malla(superficie(20, 12, (a, b) => {
    const t = (a - 0.5) * 2.5, th = b * 2 * Math.PI, r = 0.013 * k * Math.cos(t / 1.27) ** 0.6;
    const R = 0.026 * k + Math.cos(th) * r;
    return [Math.cos(t) * R - 0.02 * k, Math.sin(th) * r * 0.75, Math.sin(t) * R];
  }, true), gajoM, pos, rot));
  /** Cáscara abierta en flor, con lo blanco para arriba. */
  const cascara = (padre, pos, rot, petalos, r = 0.05, abierta = 1) => {
    const g = grupo(padre, pos, rot);
    for (let i = 0; i < petalos.length; i++) for (const [m, d] of [[blanco, 0.0014], [piel, 0]]) g.add(malla(superficie(8, 14, (a, b) => {
      const q = b * petalos[i], w = ((a - 0.5) * 2 * 0.62 * Math.sin(Math.min(1, b * 1.2 + 0.18) * Math.PI * 0.82) * (1 + 0.16 * ruido(b * 7, i * 3)));
      const ang = i * (6.283 / petalos.length) + w * (1 - 0.3 * b);
      const rad = (r - d) * (Math.sin(q * 0.75) * 1.25), alto = (r - d) * (1 - Math.cos(q * 0.95)) * 0.5 / abierta + d;
      return [Math.cos(ang) * rad, alto + 0.001, Math.sin(ang) * rad];
    }), m));
    return g;
  };
  const trozo = (padre, pos, rot, w, l) => { for (const [m, d] of [[blanco, 0.0016], [piel, 0]]) padre.add(malla(superficie(10, 14, (a, b) => {
    const x = (a - 0.5) * w * (1 + 0.35 * ruido(b * 5, w * 90)) * Math.sin(Math.PI * (0.12 + b * 0.76)) ** 0.5, z = (b - 0.5) * l;
    return [x, d + 0.004 + (x * x + z * z) * 7, z + 0.006 * ruido(a * 4, l * 80)];
  }), m, pos, rot)); };

  const bol = grupo(dis, [0.4, H + 0.02, 0.29]);
  bol.add(malla(new THREE.LatheGeometry([[0.045, 0], [0.05, 0.008], [0.09, 0.035], [0.118, 0.075], [0.113, 0.076], [0.085, 0.042], [0.0, 0.02]].map(([x, y]) => new THREE.Vector2(x, y)), 48), mat('#d9c08a', 0.4)));
  for (const [x, y, z] of [[-0.05, 0.075, 0.01], [0.045, 0.078, 0.035], [0.02, 0.08, -0.05], [0.0, 0.125, 0.0]]) mandarina(bol, [x, y, z], 0.046);

  // ── Biblioteca ──
  semilla(44);
  const bib = grupo(e, [2.13, 0, 0.03]);
  const bw = 1.0, bh = 2.12, bd = 0.32, filas = 5, paso = (bh - 0.1) / filas;
  bib.add(caja(bw, bh, 0.015, mat('#2a160b'), [0, bh / 2, 0.008]));
  for (const x of [-1, 1]) bib.add(caja(0.035, bh, bd, nogal, [x * bw / 2, bh / 2, bd / 2]));
  for (let i = 0; i <= filas; i++) bib.add(caja(bw + (i === filas ? 0.06 : 0), 0.032, bd + (i === filas ? 0.02 : 0), nogal, [0, 0.07 + i * paso, bd / 2]));
  bib.add(caja(bw, 0.06, 0.02, nogal, [0, 0.03, bd - 0.02]));
  const colLibros = ['#8a3b1d', '#b97a2b', '#5a1f18', '#555b2d', '#d2b67c', '#6d4426', '#a45a28', '#34302a', '#c9a45c', '#7d8558', '#42251a', '#93301d'];
  const libro = (x, y, w, alto, prof, rz = 0) => {
    const g = grupo(bib, [x, y, bd - 0.03 - prof / 2], [0, 0, rz]); const c = elegir(colLibros);
    g.add(redondeada(w, alto, prof, Math.min(0.006, w / 3), mat(c, 0.7), [0, alto / 2, 0]));
    const deco = mat(elegir(['#e5cd92', '#c9983f', '#2c170d']), 0.6);
    for (const k of azar() < 0.5 ? [0.82, 0.16] : [0.74]) g.add(caja(w * 1.01, alto * (k > 0.73 && k < 0.8 ? 0.2 : 0.018), 0.002, deco, [0, alto * k, prof / 2]));
  };
  for (let f = 0; f < filas; f++) {
    const y = 0.087 + f * paso; let x = -bw / 2 + 0.025;
    const fin = bw / 2 - 0.03 - [0.0, 0.26, 0.05, 0.34, 0.24][f];
    while (x < fin - 0.03) { const w = azar(0.018, 0.046); libro(x + w / 2, y, w, azar(0.22, 0.335), azar(0.18, 0.23)); x += w + 0.001; }
    if (f === 1 || f === 4) libro(x + 0.055, y, 0.032, 0.28, 0.2, 0.2);
  }
  // Pila acostada con una cámara vieja.
  let yp = 0.087 + paso;
  for (const [w, c] of [[0.2, '#8a3b1d'], [0.18, '#c9a45c'], [0.16, '#555b2d']]) { bib.add(redondeada(w, 0.035, 0.2, 0.005, mat(c, 0.7), [0.36, yp + 0.018, 0.17], [0, azar(-0.15, 0.15), 0])); yp += 0.036; }
  bib.add(redondeada(0.13, 0.08, 0.05, 0.01, negro, [0.36, yp + 0.04, 0.2]), cilindro(0.028, 0.032, 0.05, mat('#40352b', 0.3, { metalness: 0.5 }), [0.36, yp + 0.036, 0.24], [Math.PI / 2, 0, 0]), caja(0.12, 0.018, 0.045, mat('#a58a5c', 0.4), [0.36, yp + 0.086, 0.2]));
  // El logo, chiquito, en un portarretratos.
  const porta = grupo(bib, [0.315, 0.087 + 3 * paso + 0.107, 0.22], [-0.1, -0.12, 0]);
  porta.add(caja(0.27, 0.205, 0.014, roble), malla(new THREE.PlaneGeometry(0.235, 0.172), mat('#fff', 0.8, { map: T.logo(logo) }), [0, 0, 0.0085]));

  // Potus que cae desde arriba de la biblioteca.
  semilla(9);
  const potus = grupo(e, [1.9, bh, 0.2]);
  potus.add(cilindro(0.1, 0.075, 0.16, mat('#8d9a63', 0.5), [0, 0.07, 0]));
  const rama = (padre, puntos, n, tam, mats, forma = {}) => {
    const c = new THREE.CatmullRomCurve3(puntos.map((p) => new THREE.Vector3(...p)));
    padre.add(malla(new THREE.TubeGeometry(c, 60, 0.0035, 5), mat('#5b5a2a')));
    for (let i = 1; i <= n; i++) {
      const p = c.getPoint(i / n), l = tam * azar(0.75, 1.15);
      const m = malla(hoja({ largo: l, ancho: l * 0.42, caida: 0.7, pliegue: 0.3, forma: 0.62, ...forma }), elegir(mats), [p.x, p.y, p.z]);
      m.rotation.set(azar(0.5, 1.15), (i % 2 ? 1 : -1) * azar(0.5, 1.3), 0, 'YXZ'); padre.add(m);
    }
  };
  rama(potus, [[0, 0.14, 0], [-0.12, 0.17, 0.1], [-0.2, 0, 0.17], [-0.24, -0.35, 0.16], [-0.2, -0.72, 0.17]], 17, 0.1, verdes);
  rama(potus, [[0, 0.14, 0], [0.05, 0.18, 0.12], [0.08, -0.02, 0.2], [0.05, -0.3, 0.19]], 9, 0.1, verdes);
  rama(potus, [[0, 0.14, 0], [0.2, 0.19, 0.08], [0.36, 0.02, 0.18], [0.4, -0.22, 0.17]], 10, 0.1, verdes);
  rama(potus, [[0, 0.12, 0], [-0.05, 0.24, 0.02], [-0.16, 0.22, 0.06]], 5, 0.1, verdes);

  // Guirnaldas: enredadera a la izquierda y hojas de otoño a la derecha.
  const guir = grupo(e);
  rama(guir, [[-2.72, 2.46, 0.1], [-2.2, 2.53, 0.1], [-1.6, 2.58, 0.1], [-1.0, 2.55, 0.08], [-0.72, 2.6, 0.06]], 30, 0.09, verdes);
  rama(guir, [[-2.7, 2.5, 0.12], [-2.66, 2.2, 0.2], [-2.69, 1.85, 0.16], [-2.67, 1.6, 0.18]], 13, 0.09, verdes);
  const otono = ['#cf6a22', '#b8521c', '#d98f35', '#a5481c'].map((c) => mat(c, 0.7));
  rama(guir, [[-0.6, 2.6, 0.07], [-0.1, 2.42, 0.08], [0.45, 2.56, 0.08], [1.0, 2.44, 0.08], [1.55, 2.58, 0.08]], 26, 0.085, otono, { ancho: 0.05 });

  // ── Monstera ──
  semilla(13);
  const mon = grupo(e, [-0.43, 0, 0.56]);
  mon.add(cilindro(0.155, 0.115, 0.27, mat('#b25a2c', 0.8), [0, 0.135, 0]), cilindro(0.168, 0.165, 0.045, mat('#b25a2c', 0.8), [0, 0.265, 0]), cilindro(0.15, 0.15, 0.01, mat('#24140b'), [0, 0.283, 0]));
  const hojaPlanta = (padre, base, ang, abre, alto, o, m) => {
    const p = [base[0] + Math.sin(ang) * abre, base[1] + alto, base[2] + Math.cos(ang) * abre];
    padre.add(tubo([base, [base[0] + Math.sin(ang) * abre * 0.3, base[1] + alto * 0.65, base[2] + Math.cos(ang) * abre * 0.3], p], 0.0055, verdes[1], 20));
    const h = malla(hoja(o), m, p); h.rotation.set(azar(0.15, 0.6), ang, azar(-0.2, 0.2), 'YXZ'); padre.add(h);
  };
  for (const [a, ab, al, l] of [[-0.9, 0.2, 0.5, 0.27], [0.3, 0.17, 0.36, 0.27], [0.75, 0.2, 0.52, 0.25], [-0.2, 0.08, 0.68, 0.27], [-2.6, 0.12, 0.66, 0.22], [-1.9, 0.16, 0.68, 0.22], [0.35, 0.17, 0.2, 0.22], [-0.55, 0.2, 0.22, 0.23]])
    hojaPlanta(mon, [0, 0.28, 0], a, ab, al, { largo: l, ancho: l * 0.5, caida: 0.95, cortes: 7, forma: 0.6, pliegue: 0.2 }, elegir(verdes));

  // Planta de hojas anchas, en primer plano a la derecha.
  const fic = grupo(e, [2.2, 0, 1.55]);
  fic.add(cilindro(0.19, 0.14, 0.3, mat('#cbb07a', 0.7), [0, 0.15, 0]), cilindro(0.18, 0.18, 0.01, mat('#24140b'), [0, 0.298, 0]));
  for (let i = 0; i < 17; i++) hojaPlanta(fic, [azar(-0.05, 0.05), 0.28, azar(-0.05, 0.05)], i * 2.4, azar(0.07, 0.25), azar(0.1, 0.62), { largo: azar(0.3, 0.42), ancho: azar(0.065, 0.09), caida: azar(0.7, 1.3), pliegue: 0.45, forma: 0.8 }, elegir(verdes));

  // ── Alfombra ──
  const alf = grupo(e, [0.1, 0, 1.45], [0, 0.05, 0]);
  alf.add(malla(superficie(120, 80, (a, b) => [(a - 0.5) * 2.7, 0.012 + 0.004 * fbm(a * 9, b * 7) + 0.022 * Math.exp(-((a - 0.985) ** 2) * 1800), (0.5 - b) * -1.62]), mat('#fff', 1, { map: T.alfombra() })));
  const fleco = mat('#d2b47c', 1);
  for (let i = 0; i < 90; i++) for (const s of [-1, 1]) alf.add(caja(0.055, 0.003, 0.006, fleco, [s * 1.375, 0.006, -0.8 + i * 0.018], [0, azar(-0.35, 0.35), 0]));

  // ── Cuaderno y hojas sueltas ──
  semilla(31);
  const hojas = grupo(e, [0, 0.014, -0.22]); hojas.name = 'hojas';
  const hojaPapel = (padre, x, z, rot, sem, tit, y = 0, w = 0.3, l = 0.42, riza = 1) => padre.add(malla(superficie(24, 30, (a, b) => {
    const px = (a - 0.5) * w, pz = (0.5 - b) * l;
    const esquina = Math.max(0, a * 0.6 + (1 - b) * 0.6 - 0.82);
    return [px, 0.005 + y + riza * (0.012 * (fbm(a * 2.2, b * 2.2, sem) + 0.6) + esquina * esquina * 0.55), pz];
  }), mat('#fff', 0.95, { map: T.papel(sem, tit) }), [x, 0, z], [0, rot, 0]));
  hojaPapel(hojas, -0.9, 1.63, 0.35, 1, 'Recoleta');
  hojaPapel(hojas, -0.47, 1.72, -0.28, 2, 'Camilita', 0.024);
  hojaPapel(hojas, 0.62, 1.42, -0.5, 4, 'Cine');
  hojaPapel(hojas, 0.86, 1.76, 0.24, 5, 'Himno', 0.004);
  hojaPapel(hojas, 0.28, 1.36, 0.18, 7, '');
  const cua = grupo(hojas, [0.13, 0.014, 1.8], [0, 0.13, 0]);
  cua.add(redondeada(0.7, 0.012, 0.46, 0.005, mat('#7a2a1a', 0.7), [0, 0.006, 0]));
  for (const s of [-1, 1]) cua.add(malla(superficie(24, 4, (a, b) => {
    const q = s > 0 ? a : 1 - a;
    return [s * (0.008 + q * 0.33), 0.02 + 0.026 * Math.sin(Math.PI * Math.min(1, q * 1.25 + 0.12)) * (1 - q * 0.65), (0.5 - b) * 0.435];
  }), mat('#fff', 0.95, { map: T.papel(s + 9, s < 0 ? 'Frutillas' : '') })));
  for (let i = 0; i < 17; i++) cua.add(malla(new THREE.TorusGeometry(0.013, 0.0018, 6, 18), laton, [0, 0.022, -0.2 + i * 0.025]));
  hojas.add(cilindro(0.006, 0.006, 0.19, mat('#c98a2e', 0.4), [0.27, 0.052, 1.84], [Math.PI / 2, 0, 0.7]), cilindro(0.006, 0.0008, 0.024, mat('#e8c98c'), [0.27 - 0.107 * Math.sin(0.7), 0.052, 1.84 + 0.107 * Math.cos(0.7)], [Math.PI / 2, 0, 0.7]));
  // Un bollo de papel: el verso que no fue.
  const bollo = new THREE.IcosahedronGeometry(0.055, 5); const pb = bollo.attributes.position;
  for (let i = 0; i < pb.count; i++) { const k = 1 + 0.3 * ruido(pb.getX(i) * 45, pb.getY(i) * 45, pb.getZ(i) * 45); pb.setXYZ(i, pb.getX(i) * k, pb.getY(i) * k, pb.getZ(i) * k); }
  bollo.computeVertexNormals(); hojas.add(malla(bollo, mat('#e6d3a3', 0.95), [0.53, 0.05, 1.7]));

  // Mandarinas en el piso: una entera, una a medio comer y cáscaras.
  semilla(17);
  const piso = grupo(e, [0, 0.016, -0.24]);
  mandarina(piso, [1.22, 0.043, 1.5], 0.056);
  cascara(piso, [1.18, 0.0, 1.86], [0, 0.5, 0], [2.2, 2.35, 2.0, 2.3, 2.15], 0.066);
  for (let i = 0; i < 5; i++) gajo(piso, [1.18 + 0.02 * Math.cos(i * 0.62), 0.03, 1.86 + 0.02 * Math.sin(i * 0.62)], [0.15, -i * 0.62, 0], 1.25);
  gajo(piso, [1.02, 0.016, 1.97], [0, 2.1, 0], 1.25); gajo(piso, [1.33, 0.016, 1.98], [0, 0.4, 0], 1.25);
  trozo(piso, [1.36, 0.026, 1.72], [Math.PI, 0.8, 0], 0.07, 0.1); trozo(piso, [-0.2, 0.001, 1.98], [0, 2, 0], 0.06, 0.09); trozo(piso, [-1.17, 0.012, 1.86], [Math.PI, 1.1, 0], 0.075, 0.1);
  mandarina(piso, [-1.5, 0.034, 1.72], 0.054);

  // Pantuflas/taza al lado de la cama.
  const taza = grupo(e, [-1.02, 0.0, 1.22]);
  taza.add(malla(new THREE.LatheGeometry([[0, 0], [0.042, 0], [0.047, 0.01], [0.05, 0.1], [0.045, 0.1], [0.043, 0.075], [0, 0.075]].map(([x, y]) => new THREE.Vector2(x, y)), 40), mat('#6f7a4c', 0.35), [0, 0.014, 0]), malla(new THREE.CircleGeometry(0.044, 30), mat('#2a1209', 0.15), [0, 0.095, 0], [-Math.PI / 2, 0, 0]), malla(new THREE.TorusGeometry(0.028, 0.007, 10, 24, Math.PI), mat('#6f7a4c', 0.35), [0.047, 0.064, 0], [0, 0, -Math.PI / 2]));

  // Fotitos pegadas en la pared.
  semilla(77);
  const foto = (x, y, rz, c1, c2) => { const g = grupo(e, [x, y, 0.045], [0, 0, rz]); g.add(caja(0.115, 0.14, 0.002, mat('#eadcb6')), caja(0.093, 0.09, 0.002, mat(c1), [0, 0.014, 0.0012]), malla(new THREE.CircleGeometry(0.026, 24), mat(c2), [0.012, 0.004, 0.0028])); };
  foto(-0.5, 1.43, -0.1, '#5a4a2a', '#d08a33'); foto(-0.28, 1.4, 0.07, '#7a2f1c', '#e2bd76'); foto(-0.07, 1.45, -0.04, '#6c6a3a', '#2c1a10');

  orientar(e);
  return { e, globo, etiqueta, pizarra };
}

/** Da vuelta las superficies que quedaron mirando para atrás: si no, se sombrean a sí mismas. */
function orientar(e) {
  e.updateMatrixWorld(true);
  const p = new THREE.Vector3(), n = new THREE.Vector3(), c = new THREE.Vector3(), hacia = new THREE.Vector3(0.1, 0.62, 0.78);
  e.traverse((o) => {
    const g = o.geometry; if (!g?.userData.parametrica) return;
    g.computeBoundingBox(); g.boundingBox.getCenter(c);
    const cerrada = g.userData.cerrada; let s = 0;
    for (let i = 0; i < g.attributes.position.count; i++) {
      n.fromBufferAttribute(g.attributes.normal, i);
      s += cerrada ? n.dot(p.fromBufferAttribute(g.attributes.position, i).sub(c)) : n.transformDirection(o.matrixWorld).dot(hacia);
    }
    if (s >= 0) return;
    const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]];
    const a = g.attributes.normal.array; for (let i = 0; i < a.length; i++) a[i] *= -1;
  });
}

/**
 * Luces de área por acumulación: en cada pasada las luces se mueven un poco (y una "luz de rebote"
 * viene de una dirección al azar). El promedio da sombras suaves y oclusión ambiental.
 */
export function iluminar(e) {
  const direccional = (color, i, res) => {
    const l = new THREE.DirectionalLight(color, i); l.castShadow = true; l.shadow.mapSize.set(res, res); l.shadow.normalBias = 0.012; l.shadow.bias = -0.0004;
    Object.assign(l.shadow.camera, { left: -4, right: 4, top: 3.6, bottom: -3.6, near: 0.1, far: 14 }); l.target.position.set(0, 0.8, 1); e.add(l, l.target); return l;
  };
  const clave = direccional('#ffbd6b', 1.42, 2048), rebote = direccional('#ffc583', 1.95, 1024);
  const lampara = new THREE.PointLight('#ffc472', 3.3, 0, 1.7); lampara.castShadow = true; lampara.shadow.mapSize.set(1024, 1024); lampara.shadow.normalBias = 0.01; lampara.shadow.bias = -0.002; lampara.shadow.camera.near = 0.05; e.add(lampara);
  const luna = new THREE.PointLight('#c98a63', 0.35, 0, 1.6); luna.position.set(-1.62, 1.7, 0.45); e.add(luna);
  e.add(new THREE.HemisphereLight('#ffc27a', '#6b3517', 0.34));
  const r = () => Math.random() - 0.5;
  return () => {
    clave.position.set(2.0 + r() * 1.3, 3.7 + r() * 0.9, 4.3 + r() * 1.3);
    const a = Math.random() * 2 * Math.PI, z = Math.sqrt(Math.random()), h = Math.sqrt(1 - z * z);
    rebote.position.set(Math.cos(a) * z * 6, 0.8 + h * 6, 1 + Math.abs(Math.sin(a)) * z * 6);
    lampara.position.set(1.23 + r() * 0.2, 1.12 + r() * 0.2, 0.27 + r() * 0.2);
  };
}

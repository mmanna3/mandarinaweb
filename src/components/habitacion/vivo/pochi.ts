import * as THREE from "three";
import { POCHI } from "./medidas.js";
import { juntar, pintar, type Punto } from "./piezas";
import { crearMaterial, type Uniformes } from "./sombreado";

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const NEGRO = "#15110f", BLANCO = "#f3e8d0", limitar = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
export type Forma = (p: THREE.Vector3) => number;

export const huevo = (c: Punto, r: Punto): Forma => (p) => {
  const x = (p.x - c[0]) / r[0], y = (p.y - c[1]) / r[1], z = (p.z - c[2]) / r[2], k = Math.hypot(x, y, z);
  return (k * (k - 1)) / (Math.hypot(x / r[0], y / r[1], z / r[2]) || 1e-6);
};
export const pata = (a: Punto, b: Punto, r1: number, r2: number): Forma => {
  const A = V(...a), d = V(...b).sub(A), l = d.lengthSq(), q = V();
  return (p) => { const t = limitar(q.copy(p).sub(A).dot(d) / l, 0, 1); return q.copy(A).addScaledVector(d, t).distanceTo(p) - (r1 + (r2 - r1) * t); };
};
/** Une formas como si fueran de masilla. */
export const fundir = (k: number, ...fs: Forma[]): Forma => (p) => {
  let d = fs[0](p);
  for (let i = 1; i < fs.length; i++) { const e = fs[i](p), h = Math.max(k - Math.abs(d - e), 0) / k; d = Math.min(d, e) - (h * h * k) / 4; }
  return d;
};
/** Malla de una forma, buscando su borde desde el centro hacia afuera. */
export function esculpir(f: Forma, centro: Punto, color: (p: THREE.Vector3) => boolean | string, nu = 64, nv = 44) {
  const g = new THREE.SphereGeometry(1, nu, nv), p = g.attributes.position, n = g.attributes.normal, d = V(), q = V(), c = V(...centro);
  const w = V();
  let previo = 0.4;
  for (let i = 0; i < p.count; i++) {
    d.fromBufferAttribute(p, i).normalize();
    // Se arranca apenas afuera de donde quedó el punto de al lado: así llega en pocos pasos.
    let t = Math.min(0.4, previo + 0.02);
    for (let k = 0; k < 60; k++) { const e = f(q.copy(c).addScaledVector(d, t)); if (Math.abs(e) < 1e-4) break; t = Math.max(0.002, t - e * 0.8); }
    previo = t;
    q.copy(c).addScaledVector(d, t);
    p.setXYZ(i, q.x, q.y, q.z);
    const h = 0.0015, o = f(q);
    d.set(f(w.set(q.x + h, q.y, q.z)) - o, f(w.set(q.x, q.y + h, q.z)) - o, f(w.set(q.x, q.y, q.z + h)) - o).normalize();
    n.setXYZ(i, d.x, d.y, d.z);
  }
  return pintar(g, (q) => { const c = color(q); return typeof c === "string" ? c : c ? NEGRO : BLANCO; });
}

/** Pochi: antifaz negro, franja blanca hasta el hocico, mancha en la nariz, una mano negra con guante blanco y collar violeta. */
export function crearPochi(u: Uniformes, nuevoId: () => number) {
  const grupo = new THREE.Group(), cabeza = new THREE.Group(), mats = [0, 1, 2, 3].map(() => crearMaterial(u, nuevoId(), {}));
  const [pelo, cara, ojo, collar] = mats, piezas: { malla: THREE.Mesh; mat: (typeof mats)[number] }[] = [];
  const poner = (g: THREE.BufferGeometry, mat: (typeof mats)[number], padre: THREE.Object3D = grupo) => {
    const malla = new THREE.Mesh(g, mat.solido); malla.frustumCulled = false; padre.add(malla); piezas.push({ malla, mat }); return malla;
  };

  // Echada a lo largo de x, con la cabeza en +x. Lo que da a quien mira (+z) es su lado derecho.
  const cuerpo = poner(esculpir(
    fundir(0.045, huevo([0, 0.08, 0], [0.155, 0.076, 0.082]), huevo([-0.095, 0.078, 0.022], [0.088, 0.08, 0.086]), huevo([0.105, 0.088, 0.008], [0.075, 0.08, 0.072]), huevo([0.145, 0.145, 0.016], [0.05, 0.062, 0.048])),
    [0.02, 0.085, 0], (p) => {
      const onda = 0.018 * Math.sin(p.x * 38) + 0.012 * Math.sin(p.z * 55 + p.x * 20);
      if (p.x < 0.045 + onda) return p.y > 0.05 + onda + (p.x < -0.1 ? -0.02 : 0) && !(p.x < -0.045 && p.x > -0.125 && p.y < 0.088 + onda && p.z > 0.03);
      return p.y > 0.13 && p.x < 0.135 && p.z < 0.012 + onda;
    }, 96, 60), pelo);
  poner(esculpir(huevo([-0.045, 0.021, 0.092], [0.05, 0.02, 0.026]), [-0.045, 0.021, 0.092], () => false, 28, 18), pelo);
  const manos = ([[0.062, true], [-0.03, false]] as const).map(([z, negra]) => {
    const g = new THREE.Group(); g.position.set(0.11, 0.05, z); grupo.add(g);
    poner(esculpir(fundir(0.015, pata([0, 0, 0], [0.12, -0.026, 0.006], 0.032, 0.021), huevo([0.128, -0.027, 0.006], [0.032, 0.021, 0.026])), [0.06, -0.013, 0.003], (p) => negra ? p.x < 0.072 + 0.01 * Math.sin(p.y * 160) && p.x > -0.02 : p.x > 0.05 && p.x < 0.07 && p.y > 0, 40, 26), pelo, g);
    return g;
  });

  cabeza.position.set(0.168, 0.212, 0.03);
  cabeza.scale.setScalar(1.17);
  grupo.add(cabeza);
  poner(esculpir(
    fundir(0.022, huevo([0, 0, 0], [0.063, 0.055, 0.055]), huevo([-0.03, -0.018, 0.018], [0.034, 0.03, 0.032]), huevo([0.03, -0.018, 0.018], [0.034, 0.03, 0.032]), huevo([0, -0.022, 0.046], [0.027, 0.0195, 0.022])),
    [0, -0.004, 0.006], (p) => {
      const x = Math.abs(p.x + 0.001), ancho = p.y > 0.043 ? 0 : p.y > -0.002 ? 0.003 + (0.043 - p.y) * 0.17 : p.y > -0.024 ? 0.0107 + (-0.002 - p.y) * 1.25 : 0.038 + (-0.024 - p.y) * 3;
      const mancha = Math.hypot((p.x + 0.0115) / 0.0145, (p.y + 0.0165) / 0.0085) < 1 && p.z > 0.04;
      return mancha || (p.z < -0.012 ? p.y > -0.04 : x > ancho);
    }, 110, 80), cara, cabeza);
  poner(pintar(new THREE.SphereGeometry(1, 16, 12).scale(0.0085, 0.006, 0.006).translate(0, -0.011, 0.0665), "#0d0a0a"), cara, cabeza);
  const orejas = [-1, 1].map((s) => {
    const g = new THREE.Group(); g.position.set(s * 0.037, 0.04, -0.004); g.rotation.set(-0.08, s * 0.25, -s * 0.24); cabeza.add(g);
    poner(juntar([
      pintar(new THREE.ConeGeometry(0.0275, 0.054, 20, 6).scale(1, 1, 0.5).translate(0, 0.025, 0), NEGRO),
      pintar(new THREE.ConeGeometry(0.019, 0.04, 16, 4).scale(1, 1, 0.42).translate(0, 0.0195, 0.007), (p) => (p.x * s < -0.002 ? "#d9c8b4" : "#a9786a")),
    ]), cara, g);
    return g;
  });
  const ojos = [-1, 1].map((s) => {
    const g = new THREE.Group(); g.position.set(s * 0.0268, 0.0065, 0.0425); g.rotation.set(0, s * 0.3, s * 0.12); cabeza.add(g);
    poner(pintar(new THREE.SphereGeometry(1, 24, 18).scale(0.0178, 0.0156, 0.0128), "#dcee7c"), ojo, g);
    const pupila = new THREE.Group(); g.add(pupila);
    poner(juntar([pintar(new THREE.SphereGeometry(1, 14, 12).scale(0.0048, 0.0112, 0.004).translate(0, 0, 0.0108), "#0b0908"), pintar(new THREE.SphereGeometry(0.0026, 10, 8).translate(0.0035, 0.0052, 0.0135), "#fffbe8")]), ojo, pupila);
    return { g, pupila };
  });
  const bigotes = [-1, 1].flatMap((s) => [-0.25, 0, 0.25].map((a) => new THREE.CylinderGeometry(0.0003, 0.0009, 0.062, 4).translate(0, 0.031, 0).rotateZ(-s * (1.55 + a)).rotateY(s * 0.45).translate(s * 0.02, -0.02, 0.055)));
  poner(pintar(juntar(bigotes), "#fff6e0"), cara, cabeza);
  poner(juntar([
    pintar(new THREE.TorusGeometry(0.047, 0.0062, 10, 36).rotateX(Math.PI / 2).rotateZ(-0.38).translate(0.157, 0.165, 0.02), "#6f4fc4"),
    pintar(new THREE.SphereGeometry(1, 16, 10).scale(0.0125, 0.0125, 0.0035).rotateY(0.55).translate(0.181, 0.137, 0.066), "#d8e2dc"),
  ]), collar);

  // La boca abierta, con los colmillos: aparece solo para el tarascón.
  const boca = new THREE.Group(); boca.position.set(0, -0.03, 0.057); boca.scale.setScalar(0.001); cabeza.add(boca);
  poner(juntar([
    pintar(new THREE.SphereGeometry(1, 20, 14).scale(0.021, 0.02, 0.011), "#5a1418"),
    pintar(new THREE.SphereGeometry(1, 14, 10).scale(0.012, 0.007, 0.006).translate(0, -0.011, 0.007), "#d9727a"),
    ...[-1, 1].flatMap((s) => [pintar(new THREE.ConeGeometry(0.0038, 0.015, 8).rotateX(Math.PI).translate(s * 0.012, 0.0085, 0.0105), "#fffaf0"), pintar(new THREE.ConeGeometry(0.0028, 0.009, 8).translate(s * 0.0105, -0.0115, 0.0105), "#fffaf0")]),
  ]), cara, boca);

  // La cola se rehace en cada cuadro: es una curva que se mece.
  const NC = 18, NL = 8, geoCola = new THREE.BufferGeometry(), posCola = new THREE.BufferAttribute(new Float32Array((NC + 1) * NL * 3), 3), norCola = posCola.clone(), idx: number[] = [];
  for (let i = 0; i < NC; i++) for (let k = 0; k < NL; k++) { const a = i * NL + k, b = i * NL + ((k + 1) % NL); idx.push(a, b, b + NL, a, b + NL, a + NL); }
  geoCola.setAttribute("position", posCola); geoCola.setAttribute("normal", norCola); geoCola.setIndex(idx);
  pintar(geoCola, NEGRO);
  const curva = new THREE.CatmullRomCurve3([V(-0.15, 0.06, -0.01), V(-0.225, 0.035, 0.025), V(-0.245, 0.024, 0.1), V(-0.19, 0.022, 0.155), V(-0.11, 0.022, 0.165)]);
  const cola = (t: number, k: number) => {
    const m = Math.sin(t * 1.1) * 0.6 + Math.sin(t * 2.7) * 0.4;
    curva.points[2].set(-0.245 - 0.01 * m, 0.024, 0.1 + 0.012 * m);
    curva.points[3].set(-0.19 - 0.02 * m, 0.022 + 0.01 * k, 0.155 + 0.012 * m);
    curva.points[4].set(-0.11 - 0.035 * m, 0.022 + (0.012 + 0.03 * k) * Math.max(0, Math.sin(t * 1.9)), 0.165 + 0.02 * m);
    const T = V(), N = V(), B = V(), P = V(), O = V();
    for (let i = 0; i <= NC; i++) {
      curva.getPoint(i / NC, P); curva.getTangent(i / NC, T); N.set(0, 1, 0).addScaledVector(T, -T.y).normalize(); B.crossVectors(T, N);
      const r = 0.0165 * (1 - 0.25 * (i / NC)) * (i === NC ? 0.45 : 1);
      for (let j = 0; j < NL; j++) { const a = (j / NL) * Math.PI * 2; O.copy(N).multiplyScalar(Math.cos(a)).addScaledVector(B, Math.sin(a)); norCola.setXYZ(i * NL + j, O.x, O.y, O.z); posCola.setXYZ(i * NL + j, P.x + O.x * r, P.y + O.y * r, P.z + O.z * r); }
    }
    posCola.needsUpdate = norCola.needsUpdate = true;
  };
  poner(geoCola, pelo);

  const casa = V(POCHI.x, POCHI.y, POCHI.z), ESC = 1.13;
  grupo.position.copy(casa); grupo.rotation.y = POCHI.giro; grupo.scale.setScalar(ESC);
  // Si hay fuego se va a los saltos, por delante de la alfombra.
  const camino = [casa, V(-0.72, 0.02, 1.5), V(-0.95, 0.02, 2.15), V(-1.15, 0, 3.4)];
  let colaT = 0, t = 0, lejos = 0, meta = 0, parpadeo = 2, cerrado = 0, mimo = 0, gx = 0.25, gy = 0, orejaT = 3, alerta = 0;
  // Cuando se cansa de los mimos: `enojo` le baja las orejas, y `salida` es una escapada a romper algo.
  let enojo = 0, metaEnojo = 0, salida: { puntos: THREE.Vector3[]; duras: number[]; mira: THREE.Vector3; t: number; pegar: (() => void) | null } | null = null, zarpa: { t: number; pegar: (() => void) | null; hacia: number } | null = null, mordida: { t: number; pegar: (() => void) | null } | null = null;
  /** `hacer` suena en cada mordida. */
  let tarascon: { t: number; hacer: (() => void)[] } | null = null;
  const FRENTE = -1.18, suaviza = (x: number, a: number, b: number) => { const k = limitar((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
  const PEGA = 0.8, giroA = (a: THREE.Vector3, b: THREE.Vector3) => Math.atan2(-(b.z - a.z), b.x - a.x);
  // Las garras: salen de la mano solo para el zarpazo.
  const garras = manos.slice(0, 1).map((m) => {
    const g = new THREE.Group(); m.add(g); g.position.set(0.124, -0.026, 0.006); g.scale.setScalar(0.001);
    poner(pintar(juntar([-0.016, -0.0055, 0.0055, 0.016].map((z) => new THREE.ConeGeometry(0.0052, 0.042, 8).rotateZ(-1.75).translate(0.017, -0.003, z * 1.15))), "#fff3d6"), pelo, g);
    return g;
  });
  /** Un manotazo de 0 a 1: junta fuerza, pega a la mitad y baja. */
  const manotazo = (k: number) => { manos[0].rotation.z = k < 0.4 ? (k / 0.4) * 1.25 : k < 0.6 ? 1.25 - ((k - 0.4) / 0.2) * 2 : -0.75 * (1 - (k - 0.6) / 0.4); manos[0].rotation.y = k < 0.4 ? 0.5 * (k / 0.4) : k < 0.6 ? 0.5 - ((k - 0.4) / 0.2) * 1.1 : -0.6 * (1 - (k - 0.6) / 0.4); };
  /** Salto a salto hasta el último punto, manotazo, y vuelta a casa. */
  const escapar = (dt: number) => {
    const s = salida!, n = s.puntos.length - 1;
    let q = (s.t += dt), i = 0;
    while (i < n && q > s.duras[i]) q -= s.duras[i++];
    let vuelta = false;
    if (i === n) {
      const fin = s.puntos[n];
      if (q < PEGA) {
        const k = q / PEGA;
        grupo.position.copy(fin); grupo.position.y += Math.sin(Math.min(1, k * 1.6) * Math.PI) * 0.05;
        grupo.rotation.set(0, giroA(fin, s.mira), 0.16 * Math.sin(k * Math.PI));
        manotazo(k);
        if (k > 0.5 && s.pegar) { s.pegar(); s.pegar = null; }
        return;
      }
      q -= PEGA; vuelta = true;
      while (i > 0 && q > s.duras[i - 1]) q -= s.duras[--i];
      if (i === 0) { salida = null; grupo.position.copy(casa); grupo.rotation.set(0, POCHI.giro, 0); manos.forEach((m) => m.rotation.set(0, 0, 0)); return; }
      i--;
    }
    const a = s.puntos[vuelta ? i + 1 : i], b = s.puntos[vuelta ? i : i + 1], f = q / s.duras[i], alto = 0.16 + 0.12 * a.distanceTo(b);
    grupo.position.lerpVectors(a, b, f); grupo.position.y += Math.sin(f * Math.PI) * alto;
    grupo.rotation.set(0, giroA(a, b), Math.cos(f * Math.PI) * 0.5);
    manos.forEach((m, k) => m.rotation.set(0, 0, -0.4 + Math.sin(f * Math.PI * 2 + k) * 0.7));
  };
  const actualizar = (dt: number, { mirada, mimos, susto }: { mirada: THREE.Vector3 | null; mimos: boolean; susto: boolean }) => {
    t += dt;
    meta = susto ? 3 : 0;
    alerta += ((susto ? 1 : 0) - alerta) * Math.min(1, dt * 6);
    const antes = lejos;
    if (lejos !== meta && (!susto || alerta > 0.6 || lejos > 0)) lejos = limitar(lejos + Math.sign(meta - lejos) * dt * 2.1, 0, 3);
    const i = Math.min(2, Math.floor(lejos)), f = lejos - i, a = camino[i], b = camino[i + 1];
    grupo.visible = lejos < 3;
    if (salida) escapar(dt);
    else if (lejos > 0) {
      const giro = Math.atan2(-(b.z - a.z), b.x - a.x) + (meta < lejos ? Math.PI : 0);
      grupo.position.lerpVectors(a, b, f); grupo.position.y += Math.sin(f * Math.PI) * 0.26;
      grupo.rotation.set(0, POCHI.giro + (giro - POCHI.giro) * Math.min(1, lejos * 5), Math.cos(f * Math.PI) * 0.45 * (meta < lejos ? -1 : 1));
    } else if (antes > 0) { grupo.position.copy(casa); grupo.rotation.set(0, POCHI.giro, 0); }
    if (!salida) manos.forEach((m, k) => (m.rotation.z = lejos > 0 ? -0.5 + Math.sin(f * Math.PI * 2 + k) * 0.7 : k === 0 && mimo > 0.5 ? Math.max(0, Math.sin(t * 5)) * 0.12 : 0));
    if (zarpa) {
      // Se para mirando para adelante (o hacia quien la molesta), saca las garras y pega.
      const k = (zarpa.t += dt / 1.8), e = suaviza(k, 0, 0.2) * (1 - suaviza(k, 0.8, 1)), sube = suaviza(k, 0.14, 0.38), baja = suaviza(k, 0.46, 0.56), cierra = 1 - suaviza(k, 0.78, 0.96);
      if (k > 0.46 && zarpa.pegar) { zarpa.pegar(); zarpa.pegar = null; }
      grupo.position.copy(casa); grupo.position.y += 0.035 * e;
      grupo.rotation.set(0, POCHI.giro + (zarpa.hacia - POCHI.giro) * e, 0.2 * e - 0.1 * baja * cierra);
      const temblor = Math.sin(t * 34) * 0.05 * sube * (1 - baja);
      manos[0].rotation.set(0, (-0.75 * sube + 1.75 * baja) * cierra + temblor, (1.25 * sube - 0.85 * baja) * cierra);
      garras[0].scale.setScalar(Math.max(0.001, 1.25 * suaviza(k, 0.28, 0.4) * cierra));
      if (k >= 1) { zarpa = null; garras[0].scale.setScalar(0.001); grupo.position.copy(casa); grupo.rotation.set(0, POCHI.giro, 0); manos.forEach((m) => m.rotation.set(0, 0, 0)); }
    }
    let muerde = 0, atras = 0, lanza = 0, frente = 0;
    if (tarascon) { // gira hacia quien la toca, junta impulso y se tira con la boca abierta: dos mordidas
      const { hacer } = tarascon, k = (tarascon.t += dt / 1.7), e = suaviza(k, 0, 0.16) * (1 - suaviza(k, 0.84, 1));
      frente = e;
      atras = suaviza(k, 0.12, 0.34) * (1 - suaviza(k, 0.36, 0.44)); lanza = suaviza(k, 0.36, 0.45) * (1 - suaviza(k, 0.7, 0.9));
      muerde = Math.max(suaviza(k, 0.2, 0.38) * (1 - suaviza(k, 0.45, 0.49)), suaviza(k, 0.51, 0.56) * (1 - suaviza(k, 0.6, 0.64)));
      if (k > (hacer.length > 1 ? 0.45 : 0.6)) hacer.shift()?.();
      grupo.position.set(casa.x, casa.y + 0.02 * lanza, casa.z - 0.03 * atras + 0.1 * lanza);
      grupo.rotation.set(0, POCHI.giro + (FRENTE - POCHI.giro) * e, 0.12 * atras - 0.1 * lanza);
      if (k >= 1) { tarascon = null; muerde = atras = lanza = frente = 0; grupo.position.copy(casa); grupo.rotation.set(0, POCHI.giro, 0); }
    }
    boca.scale.set(0.6 + 0.4 * muerde, Math.max(0.001, muerde), muerde > 0.02 ? 1 : 0.001); boca.visible = muerde > 0.02;
    const enojoAntes = enojo;
    enojo += (metaEnojo - enojo) * Math.min(1, dt * 7);
    if (Math.abs(metaEnojo - enojo) < 0.005) enojo = metaEnojo;
    const r = Math.sin(t * 1.7) * 0.014 + (mimo > 0.5 ? Math.sin(t * 40) * 0.0025 : 0);
    cuerpo.scale.set(1, 1 + r, 1 + r * 0.7);
    mimo += ((mimos ? 1 : 0) - mimo) * Math.min(1, dt * 5);

    let mx = 0.25 + Math.sin(t * 0.21) * 0.35, my = Math.sin(t * 0.17) * 0.08;
    if (mirada) { const q = grupo.worldToLocal(mirada.clone()).sub(cabeza.position); mx = limitar(Math.atan2(q.x, q.z), -0.75, 1.25); my = limitar(-Math.atan2(q.y, Math.hypot(q.x, q.z)), -0.5, 0.4); }
    if (lejos > 0 || salida) { mx = 1.4; my = 0; }
    gx += (mx - gx) * Math.min(1, dt * 3.2); gy += (my - gy) * Math.min(1, dt * 3.2);
    cabeza.rotation.set(gy + mimo * 0.12, gx, mimo * 0.16 * Math.sin(t * 1.4) + Math.sin(t * 0.5) * 0.03, "YXZ");
    cabeza.position.y = 0.212 + r * 0.25 + alerta * 0.012;
    if (frente) { cabeza.rotation.y += (1.4 - cabeza.rotation.y) * frente; cabeza.rotation.x += (-0.12 - 0.3 * muerde - cabeza.rotation.x) * frente; }
    cabeza.position.x = 0.168 - 0.045 * atras + 0.075 * lanza;
    cabeza.position.y -= 0.02 * atras;
    if (mordida) { // la mano la tiene en el lomo: gira la cabeza para atrás y tira el tarascón
      const k = (mordida.t += dt / 0.9), e = suaviza(k, 0, 0.35) * (1 - suaviza(k, 0.55, 1));
      if (k > 0.35 && mordida.pegar) { mordida.pegar(); mordida.pegar = null; }
      cabeza.position.set(0.168 - 0.075 * e, cabeza.position.y + 0.06 * e, 0.03 + 0.02 * e);
      cabeza.rotation.x -= 0.45 * e; cabeza.rotation.y += (-1.15 - cabeza.rotation.y) * e;
      if (k >= 1) mordida = null;
    }
    for (const o of ojos) { o.pupila.position.set(limitar((mx - gx) * 0.02, -0.004, 0.004), limitar(-(my - gy) * 0.02, -0.003, 0.003), 0); o.pupila.scale.x = 1 - enojo * 0.45 + alerta * 1.1 + 0.25 * Math.max(0, Math.sin(t * 0.4)); }
    if ((parpadeo -= dt) < 0) { cerrado = 1; parpadeo = 2 + Math.random() * 5; }
    cerrado = Math.max(0, cerrado - dt * 6);
    const abre = Math.max(0.07, 1 - Math.max(Math.sin(cerrado * Math.PI), mimo * 0.93));
    ojos.forEach((o, k) => { o.g.scale.y = abre * (1 - enojo * 0.3); o.g.rotation.z = (k ? 1 : -1) * (0.12 + enojo * 0.3); });
    if ((orejaT -= dt) < 0) orejaT = 2.5 + Math.random() * 6;
    orejas[orejaT % 2 > 1 ? 0 : 1].rotation.x = -0.08 + (orejaT < 0.35 ? Math.sin(orejaT * 50) * 0.18 : 0) - alerta * 0.3;
    orejas.forEach((o, k) => { const s = k ? 1 : -1; o.rotation.z = -s * (0.24 + enojo * 0.75); o.rotation.y = s * (0.25 + enojo * 0.5); });
    colaT += dt * (1 + mimo * 0.6 + alerta + enojo * 3.5);
    cola(colaT, 0.4 + mimo + enojo * 1.6);
    return !!tarascon || !!salida || !!zarpa || !!mordida || enojo !== enojoAntes || lejos !== antes || mimo > 0.02 || (susto && alerta < 0.99);
  };
  actualizar(0.001, { mirada: null, mimos: false, susto: false });
  return {
    grupo, piezas, actualizar,
    /** 0 mansa, 1 furiosa. */
    enojar: (x: number) => { metaEnojo = x; },
    ocupada: () => !!tarascon || !!salida || !!zarpa || !!mordida,
    rasgunar: (pegar: () => void, hacia = FRENTE) => { zarpa = { t: 0, pegar, hacia }; },
    morder: (pegar: () => void) => { mordida = { t: 0, pegar }; },
    /** Se tira a morder a quien la toca, dos veces: `hacer` pasa en cada una. */
    tirarTarascon: (hacer: () => void) => { tarascon = { t: 0, hacer: [hacer, hacer] }; },
    /** Va saltando por esos puntos y en el último le pega a lo que está en `mira`. */
    romper: (puntos: THREE.Vector3[], mira: THREE.Vector3, pegar: () => void) => { const ps = [casa, ...puntos]; salida = { puntos: ps, duras: puntos.map((p, i) => 0.3 + 0.2 * p.distanceTo(ps[i])), mira, t: 0, pegar }; },
    calmar: () => { metaEnojo = 0; salida = zarpa = mordida = tarascon = null; boca.visible = false; cabeza.position.set(0.168, 0.212, 0.03); garras[0].scale.setScalar(0.001); if (lejos === 0) { grupo.position.copy(casa); grupo.rotation.set(0, POCHI.giro, 0); } manos.forEach((m) => m.rotation.set(0, 0, 0)); },
    enCasa: () => lejos === 0 && !salida, seFue: () => lejos >= 3,
  };
}

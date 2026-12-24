import * as THREE from "three";
import { esculpir, fundir, huevo, pata, type Forma } from "./pochi";
import { juntar, pintar, torno, tubo, type Punto } from "./piezas";
import { crearMaterial, type Uniformes } from "./sombreado";

// Las dos chicas del video de "Canción para desayunar". Vienen de la mano, se sientan en el sillón a tomar mate y,
// cuando termina la canción, se van. La ropa y los gestos salen del video (la escena de las reposeras).
// Cada una mira hacia +z y se mueve en metros; `s` es el lado: +1 su izquierda, -1 su derecha.

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const limitar = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x)), suave = (t: number) => t * t * (3 - 2 * t), mezcla = (a: number, b: number, k: number) => a + (b - a) * k;
type Material = ReturnType<typeof crearMaterial>;
type Pieza = { malla: THREE.Mesh; mat: Material };
type Tinte = (t: number, a: number) => string;

/** Varios tubos blandos en una sola malla: brazos, piernas y mechones, que se rehacen en cada cuadro. */
function manojo(lista: { r: (t: number) => number; color: Tinte; chato?: number }[], N = 14, L = 10) {
  const n = (N + 1) * L, pos = new THREE.BufferAttribute(new Float32Array(n * lista.length * 3), 3), nor = pos.clone(), geo = new THREE.BufferGeometry(), idx: number[] = [], tinte = new Float32Array(n * lista.length * 3), c = new THREE.Color();
  lista.forEach((x, m) => {
    for (let i = 0; i <= N; i++) for (let k = 0; k < L; k++) {
      const v = m * n + i * L + k;
      c.set(x.color(i / N, k / L)).toArray(tinte, v * 3);
      if (i < N) { const b = m * n + i * L + ((k + 1) % L); idx.push(v, b, b + L, v, b + L, v + L); }
    }
  });
  geo.setAttribute("position", pos); geo.setAttribute("normal", nor); geo.setIndex(idx);
  geo.setAttribute("tinte", new THREE.BufferAttribute(tinte, 3));
  geo.setAttribute("tipo", new THREE.BufferAttribute(new Float32Array(n * lista.length).fill(5), 1));
  geo.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(n * lista.length * 2), 2));
  const T = V(), N1 = V(), B = V(), P = V(), O = V();
  return {
    geo,
    poner: (m: number, puntos: THREE.Vector3[], arriba = V(0, 0, 1)) => {
      const curva = new THREE.CatmullRomCurve3(puntos, false, "centripetal"), { r, chato = 1 } = lista[m];
      N1.copy(arriba);
      for (let i = 0; i <= N; i++) {
        curva.getPoint(i / N, P); curva.getTangent(i / N, T);
        N1.addScaledVector(T, -N1.dot(T)).normalize(); B.crossVectors(T, N1);
        const ra = r(i / N);
        for (let k = 0; k < L; k++) {
          const a = (k / L) * Math.PI * 2, v = m * n + i * L + k;
          O.copy(N1).multiplyScalar(Math.cos(a) * chato).addScaledVector(B, Math.sin(a)); pos.setXYZ(v, P.x + O.x * ra, P.y + O.y * ra, P.z + O.z * ra);
          O.copy(N1).multiplyScalar(Math.cos(a)).addScaledVector(B, Math.sin(a) * chato).normalize(); nor.setXYZ(v, O.x, O.y, O.z);
        }
      }
      pos.needsUpdate = nor.needsUpdate = true;
    },
  };
}
/** Dónde va el codo o la rodilla. Si la punta queda lejos, la acerca hasta donde llega. */
function doblar(a: THREE.Vector3, c: THREE.Vector3, l1: number, l2: number, polo: THREE.Vector3) {
  const d = c.clone().sub(a), largo = limitar(d.length(), 0.08, (l1 + l2) * 0.995); d.normalize(); c.copy(a).addScaledVector(d, largo);
  const x = (l1 * l1 - l2 * l2 + largo * largo) / (2 * largo), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  return a.clone().addScaledVector(d, x).addScaledVector(polo.clone().addScaledVector(d, -polo.dot(d)).normalize(), h);
}

const MUSLO = 0.415, PIERNA = 0.4, BRAZO = 0.25, ANTEBRAZO = 0.235, PARADA = 0.885, SENTADA = 0.57;
interface Pinta {
  piel: string; pelo: [string, string]; flequillo: [string, string]; ropa: Forma; centroRopa: Punto; colorRopa: (p: THREE.Vector3) => string;
  pantalon: Tinte; zapatillas: string; mechon: (i: number) => [string, string]; onda: number; manga: string | null; rodetes: boolean; aros: boolean;
}
const COLORADA: Pinta = {
  piel: "#eeb890", pelo: ["#8c3a1a", "#a54d25"], flequillo: ["#8c3a1a", "#a04a24"], mechon: () => ["#8c3a1a", "#a54d25"], onda: 1, manga: null, rodetes: true, aros: true,
  // Musculosa turquesa de cuello alto y pantalón negro de tiro alto.
  ropa: fundir(0.05, huevo([0, 0.33, 0], [0.128, 0.12, 0.082]), huevo([0, 0.17, 0], [0.1, 0.13, 0.074]), huevo([0, 0.27, 0.03], [0.105, 0.065, 0.075]), huevo([0, 0.01, -0.005], [0.138, 0.1, 0.1]), pata([-0.115, 0.4, 0], [0.115, 0.4, 0], 0.04, 0.04), pata([0, 0.4, 0], [0, 0.468, 0.004], 0.042, 0.04)),
  centroRopa: [0, 0.2, 0], colorRopa: (p) => (p.y > 0.115 ? (Math.abs(p.x) > 0.128 && p.y > 0.3 ? "#eeb890" : p.y > 0.435 ? "#36a5cc" : "#44bfe6") : p.y > 0.092 ? "#0e0c0d" : "#262123"),
  pantalon: () => "#262123", zapatillas: "#efe4cf",
};
const MOROCHA: Pinta = {
  piel: "#e6ab80", pelo: ["#1a1413", "#2c2220"], flequillo: ["#7c4fae", "#9468c4"], mechon: (i) => (i === 0 ? ["#2f8f74", "#1a1413"] : i === 1 ? ["#7c4fae", "#1a1413"] : ["#1a1413", "#211917"]), onda: 0.15, manga: "#e09c22", rodetes: false, aros: false,
  // Remerón mostaza con letras y jean roto.
  ropa: fundir(0.05, huevo([0, 0.31, 0], [0.152, 0.14, 0.1]), huevo([0, 0.1, -0.012], [0.146, 0.18, 0.094]), pata([-0.12, 0.395, 0], [0.12, 0.395, 0], 0.046, 0.046), pata([0, 0.4, 0], [0, 0.468, 0.004], 0.036, 0.036)),
  centroRopa: [0, 0.2, 0], colorRopa: (p) => (p.y > 0.437 ? "#e6ab80" : p.y > 0.425 ? "#b97a14" : p.y < -0.035 ? "#557fb4" : p.z > 0.05 && Math.abs(p.x) < 0.075 && Math.abs(p.y - 0.3) < 0.017 && Math.sin(p.x * 190) > -0.35 ? "#8c4a16" : "#e09c22"),
  pantalon: (t, a) => (Math.abs(t - 0.5) < 0.09 && Math.abs(a - 0.02) < 0.16 ? (Math.sin(t * 160) > 0 ? "#dfe3dc" : "#e6ab80") : Math.abs(t - 0.27) < 0.035 && a < 0.12 ? "#cfd8d8" : t > 0.95 ? "#a9bfcc" : "#557fb4"), zapatillas: "#2a2626",
};

function crearChica(u: Uniformes, nuevoId: () => number, pinta: Pinta) {
  const grupo = new THREE.Group(), torso = new THREE.Group(), cabeza = new THREE.Group(), piezas: Pieza[] = [];
  const [piel, ropa, pierna, pelo, flequillo, rasgos, zapato, manga] = Array.from({ length: 8 }, () => crearMaterial(u, nuevoId(), {}));
  const poner = (g: THREE.BufferGeometry, mat: Material, padre: THREE.Object3D = grupo) => { const malla = new THREE.Mesh(g, mat.solido); malla.frustumCulled = false; padre.add(malla); piezas.push({ malla, mat }); return malla; };
  grupo.add(torso); torso.add(cabeza); torso.rotation.order = cabeza.rotation.order = "YXZ";
  cabeza.position.set(0, 0.485, 0.004); cabeza.scale.setScalar(1.16);
  poner(esculpir(pinta.ropa, pinta.centroRopa, pinta.colorRopa, 72, 130), ropa, torso);

  // ── Cabeza: el origen es la nuca ──
  const craneo = fundir(0.03, huevo([0, 0.112, -0.004], [0.084, 0.1, 0.09]), huevo([0, 0.058, 0.026], [0.058, 0.056, 0.06]), pata([0, -0.045, -0.004], [0, 0.04, -0.004], 0.032, 0.034));
  const cara = fundir(0.012, craneo, huevo([0, 0.081, 0.09], [0.0105, 0.013, 0.016]));
  poner(esculpir(cara, [0, 0.085, 0], (p) => (p.z > 0.04 && Math.hypot((Math.abs(p.x) - 0.045) / 0.0145, (p.y - 0.07) / 0.0095) < 1 ? "#e58f72" : pinta.piel), 90, 76), piel, cabeza);
  /** El punto de la cara en ese lugar, visto de frente. */
  const enCara = (x: number, y: number, sale = 0): Punto => { let z = 0.16; const p = V(x, y, z); while (craneo(p) > 0.0004 && z > 0) p.z = z -= 0.0008; return [x, y, z + sale]; };
  const veta = ([a, b]: [string, string]) => (p: THREE.Vector3) => (Math.sin(Math.atan2(p.x, p.z + 0.01) * 26 + Math.sin(p.y * 30)) > 0.35 ? b : a);
  const casco = huevo([0, 0.122, -0.016], [0.1, 0.108, 0.104]), hueco = huevo([0, 0.062, 0.115], [0.073, 0.098, 0.105]);
  poner(esculpir((p) => Math.max(casco(p), -hueco(p)), [0, 0.13, -0.035], veta(pinta.pelo), 80, 60), pelo, cabeza);
  const curvo = fundir(0.01, ...[-0.056, -0.029, 0, 0.029, 0.056].map((x) => pata([x * 0.75, 0.2, 0.05 - x * x * 5], [x * 1.08, 0.143 - x * x * 1.5, 0.089 - x * x * 7.5], 0.017, 0.0145)));
  poner(esculpir(curvo, [0, 0.17, 0.066], veta(pinta.flequillo), 70, 40), flequillo, cabeza);
  if (pinta.rodetes) for (const s of [-1, 1]) poner(pintar(juntar([new THREE.SphereGeometry(0.026, 18, 14).scale(1, 0.95, 1), new THREE.TorusGeometry(0.021, 0.0115, 8, 20).rotateX(Math.PI / 2).translate(0, -0.008, 0)]).translate(s * 0.05, 0.236, -0.004), veta(pinta.pelo)), flequillo, cabeza);
  const ojos = [-1, 1].map((s) => {
    const g = new THREE.Group(); g.position.set(...enCara(s * 0.0325, 0.1)); g.rotation.y = s * 0.3; cabeza.add(g);
    const abierto = poner(juntar([
      pintar(new THREE.SphereGeometry(1, 18, 12).scale(0.0145, 0.0112, 0.0045), "#fbf1df"),
      pintar(new THREE.SphereGeometry(1, 14, 10).scale(0.0082, 0.0103, 0.0035).translate(-s * 0.001, 0, 0.0028), "#2b1710"),
      pintar(new THREE.SphereGeometry(0.0024, 8, 6).translate(0.0022, 0.0038, 0.0064), "#fffaf0"),
    ]), rasgos, g);
    // La línea de las pestañas queda siempre; con el ojo cerrado es lo único que se ve.
    const linea = poner(pintar(tubo([[-s * 0.0145, 0.0055, 0.003], [-s * 0.004, 0.0118, 0.0052], [s * 0.009, 0.0098, 0.0042], [s * 0.0195, 0.0085, -0.002]], 0.0023, 12, 6), "#1c0f0c"), rasgos, g);
    return { g, abierto, linea };
  });
  poner(juntar([-1, 1].flatMap((s) => [
    pintar(tubo([enCara(s * 0.016, 0.1235, 0.001), enCara(s * 0.032, 0.129, 0.001), enCara(s * 0.048, 0.1235, 0.001)], 0.0021, 10, 5), pinta.rodetes ? "#7a3213" : "#1c1210"),
    ...(pinta.aros ? [pintar(new THREE.CylinderGeometry(0.0135, 0.0135, 0.003, 18).rotateX(Math.PI / 2).translate(s * 0.086, 0.028, 0.02), "#d9dcd6")] : []),
  ])), rasgos, cabeza);
  const boca = new THREE.Group(), yBoca = 0.05; boca.position.set(...enCara(0, yBoca, 0.0005)); cabeza.add(boca);
  const sonrisa = poner(pintar(tubo([[-0.0175, 0.0045, -0.0055], [-0.009, -0.002, -0.0005], [0, -0.004, 0.001], [0.009, -0.002, -0.0005], [0.0175, 0.0045, -0.0055]], 0.0026, 14, 6), "#a13a34"), rasgos, boca);
  const abierta = poner(juntar([pintar(new THREE.SphereGeometry(1, 16, 12).scale(0.0145, 0.013, 0.004), "#a13a34"), pintar(new THREE.SphereGeometry(1, 14, 10).scale(0.011, 0.0098, 0.0035).translate(0, 0, 0.0016), "#4a1514"), pintar(new THREE.SphereGeometry(1, 10, 6).scale(0.008, 0.0025, 0.002).translate(0, 0.0068, 0.0042), "#fbf1df")]), rasgos, boca);

  // ── Pelo largo ── [ángulo desde la cara, cuánto cae sobre el torso, adelante del hombro]
  const caidas = [[1.2, 0.2, 1], [-1.2, 0.2, 1], [1.5, 0.15, 0], [-1.5, 0.15, 0], [2.05, 0.1, 0], [-2.05, 0.1, 0], [2.6, 0.08, 0], [-2.6, 0.08, 0], [Math.PI, 0.07, 0]] as const;
  const mechones = manojo(caidas.map((c, i) => ({ r: (t) => (c[2] ? 0.019 : 0.046) * Math.min(1, 0.55 + t * 2) * (t > 0.6 ? Math.sqrt(Math.max(0.02, 1 - ((t - 0.6) / 0.4) ** 2)) : 1), color: (_t, a) => pinta.mechon(i)[Math.sin(a * 12.6 + i) > 0.4 ? 1 : 0], chato: c[2] ? 0.8 : 0.55 })), 16, 12);
  poner(mechones.geo, pelo);
  const puntas = caidas.map(() => V());

  // ── Brazos y piernas ──
  const brazos = manojo([-1, 1].map(() => ({ r: (t: number) => (t < 0.04 ? 0.03 : mezcla(0.034, 0.0215, t)), color: () => pinta.piel })), 16, 10); poner(brazos.geo, piel);
  const mangas = pinta.manga ? manojo([-1, 1].map(() => ({ r: (t: number) => mezcla(0.05, 0.068, t), color: (t: number) => (t > 0.93 ? "#b97a14" : pinta.manga!) })), 6, 12) : null; if (mangas) poner(mangas.geo, manga);
  const piernas = manojo([-1, 1].map(() => ({ r: (t: number) => (t < 0.5 ? mezcla(0.079, 0.056, t * 2) : mezcla(0.056, pinta.manga ? 0.05 : 0.044, t * 2 - 1)), color: pinta.pantalon })), 20, 12); poner(piernas.geo, pierna);
  const manos = [-1, 1].map((s) => {
    const g = new THREE.Group(); grupo.add(g);
    // La mano nace en la muñeca y va hacia -y; el pulgar, hacia adelante.
    poner(esculpir(fundir(0.012, huevo([0, -0.03, 0], [0.0125, 0.034, 0.022]), ...[-0.0145, -0.005, 0.0045, 0.014].map((z, i) => pata([0, -0.045, z], [-s * 0.008, -0.078 - (i % 3 ? 0.008 : 0), z * 1.2], 0.0065, 0.005)), pata([0, -0.018, 0.016], [-s * 0.004, -0.045, 0.034], 0.0075, 0.0055)), [0, -0.035, 0], () => pinta.piel, 40, 34), piel, g);
    return g;
  });
  const pies = [-1, 1].map(() => {
    const g = new THREE.Group(); grupo.add(g);
    poner(esculpir(fundir(0.02, pata([0, 0.038, -0.035], [0, 0.03, 0.105], 0.038, 0.03), pata([0, 0.05, -0.02], [0, 0.085, -0.025], 0.036, 0.036)), [0, 0.045, 0.02], (p) => (p.y < 0.02 ? "#f4ead6" : p.z > 0.1 ? "#f4ead6" : pinta.zapatillas), 44, 30), zapato, g);
    return g;
  });

  // Lo que se quiere y lo que hay: cada cosa va hacia su meta sin saltos.
  const meta = { manos: [V(-0.2, 0.75, 0.03), V(0.2, 0.75, 0.03)], cae: [0, 0], torso: [0, 0, 0], cuello: [0, 0, 0], boca: 0, ojos: 1, sonrie: 1 };
  const hay = { manos: meta.manos.map((m) => m.clone()), cae: [0, 0], torso: [0, 0, 0], cuello: [0, 0, 0], boca: 0, ojos: 1 };
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), bocaMundo = V();
  let parpadeo = Math.random() * 3, t = Math.random() * 9;
  return {
    grupo, piezas, meta, hay, bocaMundo, manos,
    /** Arma el cuerpo. `sentada` va de 0 a 1; `paso` es la fase del andar y `anda` cuánto camina. */
    armar: (dt: number, sentada: number, paso: number, anda: number, rapidez = 6.5) => {
      t += dt;
      const k = 1 - Math.exp(-dt * rapidez), pend = Math.sin(sentada * Math.PI);
      for (const i of [0, 1]) { hay.manos[i].lerp(meta.manos[i], k); hay.cae[i] += (meta.cae[i] - hay.cae[i]) * k; }
      for (const i of [0, 1, 2]) { hay.torso[i] += (meta.torso[i] - hay.torso[i]) * k; hay.cuello[i] += (meta.cuello[i] - hay.cuello[i]) * k; }
      hay.boca += (meta.boca - hay.boca) * (1 - Math.exp(-dt * 16)); hay.ojos += (meta.ojos - hay.ojos) * (1 - Math.exp(-dt * 12));
      if ((parpadeo -= dt) < 0) parpadeo = 1.8 + Math.random() * 4;

      const cadera = V(0, mezcla(PARADA, SENTADA, suave(sentada)) - anda * 0.018 * (0.5 - 0.5 * Math.cos(paso * 2)), mezcla(0, -0.42, suave(sentada)));
      torso.position.copy(cadera);
      torso.rotation.set(hay.torso[0] + pend * 0.55 - sentada * 0.07 + anda * 0.03, hay.torso[1] + anda * 0.1 * Math.cos(paso), hay.torso[2] + anda * 0.025 * Math.sin(paso));
      const r = 1 + Math.sin(t * 1.6) * 0.008; torso.scale.set(1, 1, r);
      cabeza.rotation.set(hay.cuello[0] - pend * 0.35, hay.cuello[1], hay.cuello[2]);
      torso.updateMatrix(); cabeza.updateMatrix(); m4.multiplyMatrices(torso.matrix, cabeza.matrix);
      const abre = parpadeo < 0.13 ? 0.05 : hay.ojos;
      for (const o of ojos) { o.abierto.visible = abre > 0.25; o.abierto.scale.y = Math.max(0.05, abre); o.linea.scale.y = abre > 0.25 ? 1 : -0.7; o.linea.position.y = abre > 0.25 ? -(1 - abre) * 0.01 : 0.003; }
      sonrisa.visible = hay.boca < 0.2; abierta.visible = !sonrisa.visible; abierta.scale.set(1, limitar(hay.boca, 0.2, 1), 1); sonrisa.scale.set(meta.sonrie, meta.sonrie, 1);

      [-1, 1].forEach((s, i) => {
        const hombro = V(s * 0.138, 0.395, 0).applyMatrix4(torso.matrix), muneca = hay.manos[i].clone(), codo = doblar(hombro, muneca, BRAZO, ANTEBRAZO, V(s * 0.55, -1, -0.35));
        brazos.poner(i, [hombro, hombro.clone().lerp(codo, 0.5), codo, codo.clone().lerp(muneca, 0.5), muneca]);
        mangas?.poner(i, [V(s * 0.1, 0.398, 0).applyMatrix4(torso.matrix), hombro.clone().lerp(codo, 0.25), hombro.clone().lerp(codo, 0.62)]);
        const mano = manos[i], d = muneca.clone().sub(codo).normalize();
        mano.position.copy(muneca);
        mano.quaternion.setFromUnitVectors(V(0, -1, 0), d).multiply(q.setFromAxisAngle(V(0, 1, 0), s * 0.5)).multiply(q.setFromAxisAngle(V(0, 0, 1), hay.cae[i]));

        // Medio ciclo el pie apoya y el cuerpo le pasa por encima; el otro medio, va por el aire.
        const f = (((paso / (Math.PI * 2) + (i ? 0.5 : 0)) % 1) + 1) % 1, aire = f < 0.5 ? 0 : (f - 0.5) * 2, zp = f < 0.5 ? 0.21 * (1 - f * 4) : -0.21 + 0.42 * suave(aire);
        const pie = V(s * mezcla(0.066, 0.085, sentada), 0.012 + anda * 0.075 * Math.sin(aire * Math.PI), zp * anda + sentada * (0.02 + (i ? 0.05 : 0)));
        const tobillo = pie.clone().add(V(0, 0.068, -0.02)), ingle = V(s * 0.072, -0.015, 0).applyMatrix4(torso.matrix), rodilla = doblar(ingle, tobillo, MUSLO, PIERNA, V(s * 0.12, 0.25, 1));
        piernas.poner(i, [ingle, ingle.clone().lerp(rodilla, 0.5), rodilla, rodilla.clone().lerp(tobillo, 0.5), tobillo]);
        pies[i].position.copy(pie); pies[i].rotation.set(anda * (aire ? Math.sin(aire * Math.PI) * 0.5 - 0.15 : f > 0.38 ? 0.3 * ((f - 0.38) / 0.12) : 0), s * 0.14, 0);
      });

      caidas.forEach(([a, cae, adelante], i) => {
        const s = Math.sign(Math.sin(a)) || 0, x = Math.sin(a), z = Math.cos(a), vaiven = Math.sin(t * 1.7 + i * 1.3) * 0.006 + anda * 0.014 * Math.sin(paso + i);
        const p0 = V(x * 0.078, 0.135, z * 0.078 - 0.012).applyMatrix4(m4), p1 = V(x * 0.097, 0.05, z * 0.09 - 0.012).applyMatrix4(m4);
        const p2 = (adelante ? V(s * 0.1, 0.43, 0.075) : V(x * 0.108, 0.42, z * 0.07 - 0.048)).applyMatrix4(torso.matrix).lerp(V(x * 0.1, -0.06, z * 0.085 - 0.01).applyMatrix4(m4), 0.35);
        const fin = (adelante ? V(s * 0.092, cae + 0.03, 0.128) : V(x * 0.112, cae, z * 0.05 - 0.09)).add(V(vaiven * 1.6, 0, vaiven)).applyMatrix4(torso.matrix);
        if (puntas[i].lengthSq() === 0) puntas[i].copy(fin); else puntas[i].lerp(fin, 1 - Math.exp(-dt * 9));
        const p3 = p2.clone().lerp(puntas[i], 0.5); p3.x += Math.sin(i * 2.1) * 0.016 * pinta.onda; p3.z += 0.012 * pinta.onda * Math.cos(i * 1.7);
        if (adelante) p3.add(V(0, 0, 0.02));
        mechones.poner(i, [p0, p1, p2, p3, puntas[i]], V(x, 0, z));
      });
      grupo.updateMatrixWorld(true);
      bocaMundo.set(0, yBoca, 0.092).applyMatrix4(cabeza.matrixWorld);
    },
  };
}
type Chica = ReturnType<typeof crearChica>;

/** La mateada: cuánto dura cada parte. Al final de cada ronda hacen algo distinto (EXTRAS). */
const RONDA = [["cebar", 3.4], ["pasar", 1.5], ["tomaB", 5.2], ["devolver", 1.5], ["cebar", 3], ["tomaA", 4.8], ["extra", 7.5]] as const;
const EXTRAS = ["microfono", "manos", "hombro", "mandarina"] as const;
/** Cómo contesta Pochi cuando se cansó, y a los cuántos segundos llega. */
export type Ataque = "rasguñón" | "mordisco";
const LLEGA: Record<Ataque, number> = { "rasguñón": 0.83, mordisco: 0.32 }, HARTA = 0.42;
type Parte = (typeof RONDA)[number][0] | (typeof EXTRAS)[number] | "llegar" | "irse";
const CAMINO_A: [number, number][] = [[-2.72, 3.6], [-1.93, 2.62], [-1.55, 2.05], [-1.58, 1.62], [-1.97, 1.42]], CAMINO_B: [number, number][] = [[-2.28, 3.72], [-1.5, 2.66], [-1.13, 2.0], [-1.17, 1.6], [-1.55, 1.42]];
const ANDAR = 3.5, GIRAR = 0.75, SENTARSE = 1, TOTAL = ANDAR + GIRAR + SENTARSE, CICLO = 0.84;
const APOYO = V(-1.76, 0.505, 1.15);

export function crearChicas(u: Uniformes, nuevoId: () => number, vapor: (p: THREE.Vector3) => void) {
  const grupo = new THREE.Group(), a = crearChica(u, nuevoId, COLORADA), b = crearChica(u, nuevoId, MOROCHA), cosas: Pieza[] = [];
  grupo.add(a.grupo, b.grupo); grupo.visible = false;
  const cosa = (g: THREE.BufferGeometry) => { const mat = crearMaterial(u, nuevoId(), {}), malla = new THREE.Mesh(g, mat.solido); malla.frustumCulled = false; grupo.add(malla); cosas.push({ malla, mat }); return malla; };
  const termo = cosa(juntar([
    pintar(torno([[0, -0.13], [0.036, -0.13], [0.038, -0.124], [0.038, 0.075], [0.034, 0.088], [0.029, 0.092]], 28), (p) => (Math.abs(p.y + 0.02) < 0.004 || p.y < -0.118 ? "#8f9694" : "#c9cfcb")),
    pintar(torno([[0.031, 0.09], [0.031, 0.128], [0.026, 0.138], [0, 0.138]], 24), "#1d1a1a"),
  ]));
  const PICO: Punto = [0, 0.138, -0.042];
  const mate = cosa(juntar([
    pintar(torno([[0, -0.042], [0.018, -0.042], [0.033, -0.032], [0.042, -0.008], [0.041, 0.014], [0.034, 0.036]], 28), (p) => (Math.abs(p.y + 0.004) < 0.003 ? "#c99a5a" : "#6b3519")),
    pintar(torno([[0.0355, 0.03], [0.038, 0.034], [0.038, 0.047], [0.033, 0.048], [0.031, 0.04]], 28), "#d3d3c8"),
    pintar(new THREE.SphereGeometry(0.032, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.3, 1).translate(0, 0.036, 0), (p) => (Math.sin(p.x * 900) * Math.sin(p.z * 1100) > 0.1 ? "#8d9a45" : "#6b7a30")),
    pintar(tubo([[0, 0.03, 0.006], [0, 0.085, -0.008], [0, 0.118, -0.022], PICO], 0.0036, 16, 7), "#dcdcd0"),
  ]));
  const mandarina = cosa(juntar([pintar(new THREE.SphereGeometry(0.037, 22, 16).scale(1, 0.88, 1), "#e07818"), pintar(new THREE.SphereGeometry(1, 10, 6).scale(0.016, 0.003, 0.008).translate(0.012, 0.034, 0), "#5c7a2c")]));
  const chorro = cosa(pintar(new THREE.CylinderGeometry(0.0035, 0.0028, 1, 8).translate(0, -0.5, 0), "#e3f0ee"));

  const curvas = [CAMINO_A, CAMINO_B].map((c) => new THREE.CatmullRomCurve3(c.map(([x, z]) => V(x, 0, z)), false, "centripetal"));
  // `q` es el avance, en segundos: 0 afuera, TOTAL sentadas. Irse es lo mismo, para atrás.
  let quieren = false, q = 0, t = 0, i = 0, desde = 0, ronda = 0, giros = [Math.PI, Math.PI], pasos = [0, 1.2], vapores = 0, mimando = false;
  // La primera caricia a Pochi termina en ronroneo y la segunda, mal. Después, como caiga.
  let caricias = 0, caricia: { ronda: number; ataque: Ataque | null; lugar: THREE.Vector3; aviso: boolean } | null = null, ataque: Ataque | null = null;
  const inclina = { termo: 0, mate: 0 }, posTermo = V(), posMate = V(), AF = V(), giro = new THREE.Quaternion(), eje = V();
  const local = (c: Chica, p: THREE.Vector3) => c.grupo.worldToLocal(p.clone());
  const mano = (c: Chica, s: 0 | 1, d = 0.045) => V(0, -d, 0).applyMatrix4(c.manos[s].matrixWorld);
  /** Hacia dónde mira la cabeza, contando lo que ya giró el torso. */
  const mirar = (c: Chica, p: THREE.Vector3, rolido = 0) => { const d = local(c, p).sub(V(0, c.grupo.worldToLocal(c.bocaMundo.clone()).y + 0.05, -0.42)); c.meta.cuello = [limitar(-Math.atan2(d.y, Math.hypot(d.x, d.z)), -0.45, 0.5), limitar(Math.atan2(d.x, d.z) - c.hay.torso[1], -0.62, 0.62), rolido]; };
  const FALDA = [V(-0.095, 0.655, -0.1), V(0.095, 0.655, -0.1)];

  /** Qué hace cada una en este momento. Devuelve quién tiene el mate y el termo. */
  const actuar = (parte: Parte, f: number, pochi: THREE.Vector3 | null) => {
    const ma = a.meta, mb = b.meta, ritmo = t * 4.1, vaiven = Math.sin(ritmo / 2), cabA = a.bocaMundo, cabB = b.bocaMundo;
    ma.manos[0].set(-0.15, 0.7, -0.16); ma.manos[1].copy(FALDA[1]); mb.manos[0].copy(FALDA[0]); mb.manos[1].copy(FALDA[1]);
    ma.cae = [0, 0]; mb.cae = [0, 0]; ma.boca = mb.boca = 0; ma.ojos = mb.ojos = 1; ma.sonrie = mb.sonrie = 1;
    ma.torso = [0.02 * Math.sin(ritmo), 0.34, vaiven * 0.035]; mb.torso = [0.02 * Math.sin(ritmo + 1), -0.34, vaiven * 0.035];
    mirar(a, cabB, vaiven * 0.06); mirar(b, cabA, -vaiven * 0.06);
    let elMate: "a" | "b" | "apoyo" = "a", elTermo: "mano" | "falda" = "mano", tm = 0.08; inclina.mate = 0; mimando = false; mandarina.visible = false; chorro.visible = false;
    const hablar = (m: typeof ma) => { m.boca = limitar(0.15 + 0.6 * Math.sin(t * 9) * Math.sin(t * 2.3 + 1), 0, 0.8); };
    const tomar = (c: Chica, s: 0 | 1) => {
      const llega = f > 0.12 && f < 0.88;
      if (llega) { c.meta.manos[s].copy(local(c, c.bocaMundo.clone().add(V(0, -PICO[1] - 0.028, 0.088).applyAxisAngle(V(0, 1, 0), c.hay.torso[1] + c.hay.cuello[1])))); c.meta.cuello[0] = 0.1 + (f > 0.7 ? -0.12 : 0); c.meta.ojos = f > 0.25 && f < 0.75 ? 0.1 : 0.7; c.meta.sonrie = 0.45; c.meta.torso[2] *= 0.3; }
      else c.meta.manos[s].set(s ? 0.08 : -0.08, 0.84, 0);
    };
    /** La mano libre acompaña lo que cuenta: el dedo para arriba, la palma abierta. */
    const contar = (c: Chica, s: 0 | 1) => { const l = s ? 1 : -1; c.meta.manos[s].set(l * (0.17 + 0.05 * Math.sin(t * 2.6)), 0.9 + 0.06 * Math.sin(t * 5.2), 0.02 + 0.04 * Math.cos(t * 2.6)); c.meta.cae[s] = -l * (0.5 + 0.5 * Math.sin(t * 5.2)); hablar(c.meta); };
    if (parte === "cebar") {
      const echa = f > 0.28 && f < 0.8;
      ma.manos[1].set(0.1, 0.77, -0.03); mirar(a, posMate, 0.05);
      if (f > 0.18 && f < 0.88) { ma.manos[0].set(-0.115, 0.985, -0.045); tm = 2; }
      if (echa) { chorro.visible = inclina.termo > 1.75; }
      if (f < 0.5) contar(b, 1); else mirar(b, posMate);
    } else if (parte === "pasar" || parte === "devolver") {
      const va = parte === "pasar", medio = V(-1.765, 0.86, 1.36);
      ma.manos[1].copy(local(a, medio.clone().add(V(-0.035, 0, 0)))); mb.manos[0].copy(local(b, medio.clone().add(V(0.035, -0.01, 0))));
      elMate = va === f > 0.5 ? "b" : "a"; (va ? ma : mb).boca = f < 0.4 ? 0.4 : 0;
    } else if (parte === "tomaB") { elMate = "b"; tomar(b, 0); if (f < 0.6) contar(a, 1); }
    else if (parte === "tomaA") {
      tomar(a, 1);
      if (pochi && f < 0.35 && caricia?.ronda !== ronda) { caricias++; caricia = { ronda, lugar: pochi.clone(), aviso: false, ataque: caricias === 2 || (caricias > 2 && Math.random() < 0.5) ? (Math.random() < 0.5 ? "rasguñón" : "mordisco") : null }; }
      const c = caricia?.ronda === ronda ? caricia : null, mal = c?.ataque && (c.aviso || (pochi && f > HARTA)) ? c.ataque : null;
      if (c && mal && !c.aviso) { c.aviso = true; ataque = mal; }
      const desdeAviso = (f - HARTA) * 4.8, zafa = mal && desdeAviso > LLEGA[mal], pata = mal ? c!.lugar : pochi;
      if (zafa) { // saca la mano de un tirón y la sacude; después se ríen
        const s = desdeAviso - LLEGA[mal], duele = Math.max(0, 1 - s / 1.1);
        mb.manos[1].set(0.1 + 0.03 * Math.sin(t * 30) * duele, 0.98, -0.1 + 0.02 * Math.cos(t * 26) * duele); mb.cae[1] = -0.5;
        mb.torso = [-0.1 * duele, -0.05, 0.12 * duele]; mirar(b, s < 1.2 ? pata! : cabA, 0.08); mb.boca = duele > 0 ? 0.9 : 0.4 + 0.3 * Math.sin(t * 15); mb.sonrie = duele > 0 ? 0 : 1;
      } else if (pata) { mimando = f > 0.2 && !mal; mb.manos[1].copy(local(b, pata.clone().add(V(-0.02 + 0.07 * Math.sin(t * 3.2), 0.225, 0.03)))); mb.cae[1] = 0.25; mirar(b, pata, 0.1); mb.torso = [0.1, 0.16, -0.07]; } else contar(b, 1);
    } else if (parte === "microfono") { // canta con el termo, como en la foto de la cocina
      elMate = "apoyo"; tm = 0.55;
      ma.manos[0].copy(local(a, cabA.clone().add(V(-0.115, -0.165, 0.1)))); ma.boca = 0.35 + 0.65 * Math.abs(Math.sin(ritmo)); ma.ojos = Math.sin(t * 0.9) > 0 ? 0.1 : 1; ma.cuello = [-0.12, Math.sin(ritmo / 2) * 0.2 - 0.25, vaiven * 0.14]; ma.torso[2] = vaiven * 0.09;
      ma.manos[1].set(0.26, 1.0 + 0.1 * Math.sin(ritmo / 2), 0.02); ma.cae[1] = -0.6;
      const palmas = 0.035 + 0.075 * Math.abs(Math.sin(ritmo)); mb.manos[0].set(-palmas, 0.86, 0.02); mb.manos[1].set(palmas, 0.88, 0.02); mb.cuello[2] = vaiven * 0.16; mb.boca = 0.5;
    } else if (parte === "manos") { // las manos que flotan
      elMate = "apoyo"; elTermo = "falda";
      for (const [m, d, fase] of [[ma, 1, 0], [mb, -1, 1.4]] as const) for (const s of [0, 1] as const) { const w = t * 2.7 + fase + s * 1.5; m.manos[s].set((s ? 0.15 : -0.15) + d * 0.09 + 0.05 * Math.sin(w * 0.5), 0.86 + 0.085 * Math.sin(w), 0.02 + 0.03 * Math.cos(w)); m.cae[s] = (s ? -1 : 1) * (0.55 + 0.6 * Math.cos(w)); }
      ma.boca = mb.boca = 0.55 + 0.25 * Math.sin(ritmo); ma.cuello[2] = vaiven * 0.18; mb.cuello[2] = -vaiven * 0.18; ma.torso[2] = mb.torso[2] = vaiven * 0.08;
    } else if (parte === "hombro") { // la cabeza en el hombro
      elMate = "apoyo";
      const juntas = V(-1.765, 0.665, 1.24); ma.manos[1].copy(local(a, juntas.clone().add(V(-0.02, 0.012, 0)))); mb.manos[0].copy(local(b, juntas.clone().add(V(0.025, 0, 0.01))));
      mb.torso = [0, -0.1, 0.2 + vaiven * 0.025]; mb.cuello = [0.12, -0.12, 0.42]; mb.ojos = 0.05; ma.torso = [0, 0.1, -0.03 + vaiven * 0.025]; ma.cuello = [0.06, 0.12, -0.2]; ma.ojos = f > 0.3 && f < 0.85 ? 0.05 : 1;
    } else if (parte === "mandarina") {
      elMate = "apoyo"; mandarina.visible = true;
      const muerde = (f > 0.18 && f < 0.36) || (f > 0.58 && f < 0.74), risa = f > 0.36 && f < 0.58;
      if (muerde) { mb.manos[1].copy(local(b, cabB.clone().add(V(0.02, -0.035, 0.085)))); mb.boca = 0.7 + 0.3 * Math.sin(t * 11); mb.ojos = 0.1; mb.cuello = [-0.1, -0.1, -0.08]; }
      else { mb.manos[1].set(0.12, 0.88, 0.02); mb.boca = f > 0.36 ? 0.25 + 0.2 * Math.sin(t * 13) : 0; }
      if (risa) { ma.boca = 0.7; ma.torso[0] = 0.08 + 0.04 * Math.sin(t * 17); ma.manos[1].set(0.07, 0.93, -0.1); } else contar(a, 1);
    }
    return { elMate, elTermo, tm };
  };

  const actualizar = (dt: number, { quieto, susto, pochi }: { quieto: boolean; susto: boolean; pochi: THREE.Vector3 | null }) => {
    const entran = quieren && !susto;
    mimando = false;
    if (!entran && q <= 0) { grupo.visible = false; return false; }
    if (!grupo.visible) { grupo.visible = true; i = 0; ronda = 0; desde = 0; caricias = 0; caricia = ataque = null; giros = [Math.PI * 0.8, Math.PI * 0.8]; inclina.termo = 0; }
    const antes = q;
    if (quieto) q = entran ? TOTAL : 0; else q = limitar(q + (entran ? dt : -dt * (susto ? 1.7 : 1)), 0, TOTAL);
    if (quieto && q === 0) { grupo.visible = false; return true; }
    const paso = quieto ? 0.3 : dt; t += quieto ? 0 : dt;
    const camina = q < ANDAR, k = Math.min(1, q / ANDAR), sentada = limitar((q - ANDAR - GIRAR) / SENTARSE, 0, 1), arranque = Math.min(1, (ANDAR - q) / 0.35);
    const anda = camina && !quieto ? Math.max(0, arranque) : 0, listas = sentada === 1;
    [a, b].forEach((c, n) => {
      // Llegan frenando.
      const e = k < 0.8 ? k * 1.1 : 0.88 + 0.12 * (1 - (1 - (k - 0.8) / 0.2) ** 2), p = curvas[n].getPointAt(Math.min(1, e)), d = curvas[n].getTangentAt(Math.min(1, e));
      if (camina) pasos[n] += (Math.abs(p.distanceTo(c.grupo.position)) < 0.3 ? p.distanceTo(c.grupo.position) : 0) * ((Math.PI * 2) / CICLO);
      c.grupo.position.copy(p);
      const s = entran ? 1 : -1, haciaDonde = camina || (!entran && q < ANDAR + GIRAR) ? Math.atan2(d.x * s, d.z * s) : 0;
      let falta = haciaDonde - giros[n]; falta = Math.atan2(Math.sin(falta), Math.cos(falta));
      giros[n] += quieto ? falta : falta * (1 - Math.exp(-dt * (listas ? 12 : 6)));
      c.grupo.rotation.y = giros[n]; c.grupo.updateMatrixWorld(true);
    });

    let tiene: { elMate: "a" | "b" | "apoyo"; elTermo: "mano" | "falda"; tm: number }, manoTermo: 0 | 1 = 0, manoMateB: 0 | 1 = 0;
    if (listas) {
      desde += paso;
      let [parte, dura]: readonly [Parte, number] = RONDA[i];
      if (desde > dura) { desde = 0; if (++i === RONDA.length) { i = 0; ronda++; } [parte, dura] = RONDA[i]; }
      if (parte === "extra") parte = EXTRAS[ronda % EXTRAS.length];
      tiene = actuar(parte, desde / dura, pochi);
    } else {
      // De la mano. Al entrar vamos detrás de ellas; al salir vienen de frente, así que la mano de adentro es la otra.
      mandarina.visible = chorro.visible = false;
      const adentroA = entran ? 0 : 1, adentroB = entran ? 1 : 0; manoTermo = (1 - adentroA) as 0 | 1; manoMateB = (1 - adentroB) as 0 | 1;
      tiene = { elMate: "b", elTermo: "mano", tm: 0.1 }; inclina.mate = 0;
      const juntas = a.grupo.position.clone().lerp(b.grupo.position, 0.5).setY(0.735 + 0.012 * Math.sin(pasos[0] * 2)), sube = 1 - sentada;
      [a, b].forEach((c, n) => {
        const den = n ? adentroB : adentroA, afu = 1 - den, m = c.meta, l = afu ? 1 : -1, cadera = V(0, mezcla(PARADA, SENTADA, suave(sentada)), mezcla(0, -0.42, suave(sentada)));
        if (sentada > 0.02) m.manos[den].copy(FALDA[den]).lerp(V((den ? 1 : -1) * 0.18, 0.75, 0.05), sube); else m.manos[den].copy(local(c, juntas));
        m.manos[afu].set(l * 0.17, cadera.y + 0.1, cadera.z + 0.17 + 0.05 * Math.sin(pasos[n]) * anda);
        m.cae = [0, 0]; m.torso = [0, 0, 0]; m.boca = 0; m.ojos = 1; m.sonrie = 1;
        // En el camino se miran entre ellas y, al irse, saludan.
        const mira = Math.sin(t * 1.3 + n * 2.6) > 0.1; m.cuello = [0.03, mira ? (den ? 1 : -1) * 0.75 : !entran && !camina ? 0 : 0.05, 0.05 * Math.sin(t * 2)];
        if (mira) m.boca = Math.max(0, 0.5 * Math.sin(t * 9 + n));
      });
      if (!entran && !susto && q < ANDAR && q > ANDAR * 0.45) { a.meta.manos[0].set(-0.27, 1.38, 0.1); a.meta.cae[0] = Math.sin(t * 9) * 0.5; a.meta.cuello = [-0.02, 0, 0.08]; a.meta.boca = 0.4; tiene.elTermo = "mano"; }
    }
    // Hasta que las manos no están armadas no se sabe dónde quedan las cosas.
    const salta = quieto || antes === 0;
    a.armar(salta ? 3 : dt, sentada, pasos[0], anda); b.armar(salta ? 3 : dt, sentada, pasos[1], anda);

    const kc = salta ? 1 : 1 - Math.exp(-dt * 13);
    inclina.termo += (tiene.tm - inclina.termo) * (salta ? 1 : 1 - Math.exp(-dt * 7));
    AF.copy(tiene.elTermo === "falda" ? V(0, 0.735, -0.2).applyMatrix4(a.grupo.matrixWorld) : mano(a, manoTermo).add(V(manoTermo ? -0.012 : 0.012, 0.0, 0.03)));
    if (salta || posTermo.distanceTo(AF) < 0.02) posTermo.copy(AF); else posTermo.lerp(AF, kc);
    termo.position.copy(posTermo); termo.quaternion.setFromAxisAngle(eje.set(0, 0, 1), -inclina.termo).premultiply(giro.setFromAxisAngle(eje.set(0, 1, 0), a.grupo.rotation.y));

    const duenia = tiene.elMate === "b" ? b : a, sm: 0 | 1 = tiene.elMate === "b" ? (listas ? 0 : manoMateB) : 1;
    AF.copy(tiene.elMate === "apoyo" ? APOYO : mano(duenia, sm, 0.04).add(V(0, 0.032, 0.03).applyAxisAngle(eje.set(0, 1, 0), duenia.grupo.rotation.y)));
    if (salta || posMate.distanceTo(AF) < 0.02) posMate.copy(AF); else posMate.lerp(AF, kc);
    mate.position.copy(posMate); mate.quaternion.slerp(giro.setFromAxisAngle(eje.set(0, 1, 0), duenia.grupo.rotation.y + (listas ? duenia.hay.torso[1] + duenia.hay.cuello[1] : 0)), kc);
    if (mandarina.visible) mandarina.position.copy(mano(b, 1, 0.055).add(V(-0.012, 0.01, 0.03)));
    if (chorro.visible) {
      const pico = V(0, 0.138, 0).applyQuaternion(termo.quaternion).add(termo.position), alto = Math.max(0.01, pico.y - posMate.y - 0.035);
      chorro.position.copy(pico); chorro.scale.set(1, alto, 1);
      if ((vapores -= dt) < 0) { vapores = 0.09; vapor(posMate.clone().add(V(0, 0.06, 0))); }
    }
    return !quieto || q !== antes;
  };
  return {
    grupo, piezas: [...a.piezas, ...b.piezas, ...cosas], actualizar,
    venir: (si: boolean) => { quieren = si; },
    /** Una le está haciendo mimos a Pochi. */
    mimando: () => mimando,
    /** Pochi se acaba de hartar de una caricia: dice cómo contesta, una sola vez. */
    ataque: () => { const x = ataque; ataque = null; return x; },
    /** Para las pruebas automáticas. */
    mirar: () => ({ caricias, contesta: caricia?.ataque ?? null, estan: grupo.visible, quieren, q: +q.toFixed(2), sentadas: q === TOTAL, parte: RONDA[i][0] === "extra" ? EXTRAS[ronda % EXTRAS.length] : RONDA[i][0] }),
    saltarA: (n: number, r: number, s = 0) => { q = TOTAL; i = n; ronda = r; desde = s; },
  };
}

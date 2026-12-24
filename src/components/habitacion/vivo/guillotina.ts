import * as THREE from "three";
import { crearMunecos, ESTANTE, HOJA, TURNO } from "./munecos";
import * as sonido from "./sonidos";
import { crearTinta } from "./tinta";

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const limitar = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const entre = (t: number, a: number, b: number) => { const k = limitar((t - a) / (b - a)); return k * k * (3 - 2 * k); };
const ESC = 6, PELUSAS = 70;

interface Opciones { lienzo: HTMLCanvasElement; /** Cuántas cabezas ya se cortaron. */ cortados: number; quieto: boolean; onCorte: (n: number) => void; onListo: () => void }

/** La guillotina en primer plano, con los muñecos. `cortar` hace pasar al que sigue. */
export function crearGuillotina({ lienzo, cortados, quieto, onCorte, onListo }: Opciones) {
  const r = new THREE.WebGLRenderer({ canvas: lienzo, alpha: true, premultipliedAlpha: true, antialias: false });
  r.setClearColor(0, 0); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
  const escena = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, 16 / 9, 0.1, 40), mesa = new THREE.Group();
  escena.add(new THREE.HemisphereLight("#ffdca8", "#4a2412", 1.6), mesa);
  const luz = new THREE.DirectionalLight("#ffd39a", 3), contra = new THREE.DirectionalLight("#8fb0c8", 0.7);
  luz.position.set(2.6, 5.5, 4.6); luz.castShadow = true; luz.shadow.mapSize.set(2048, 2048); luz.shadow.radius = 5; luz.shadow.bias = -0.0008; luz.shadow.normalBias = 0.02;
  Object.assign(luz.shadow.camera, { left: -4, right: 4, top: 3.4, bottom: -2.6, near: 1, far: 14 }); contra.position.set(-4, 2.5, -3);
  escena.add(luz, contra);

  const tela = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide });
  const m = crearMunecos((g, padre) => { g.setAttribute("color", g.getAttribute("tinte")); const o = new THREE.Mesh(g, tela); o.castShadow = o.receiveShadow = true; padre.add(o); return o; }, {
    guillotina: [0.05, 0.17, 0], bolsa: [0.37, 0.15, -0.25],
    sitio: { leon: [0.235, 0.09, -0.2], gato: [-0.165, 0.15, 0.15], pato: [-0.35, 0.17, 0.3] },
    caida: { leon: [0.215, 0.275, -0.35], gato: [-0.095, 0.285, 0.5], pato: [0.06, 0.31, 0.2] },
  });
  m.grupo.position.z = -ESTANTE.fondo / 2; mesa.scale.setScalar(ESC); mesa.add(m.grupo);
  let n = cortados;
  m.dejar(n);

  // El relleno que vuela.
  const pelusas = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.011, 1), new THREE.MeshStandardMaterial({ color: "#f0e2bf", roughness: 1 }), PELUSAS);
  pelusas.frustumCulled = false; pelusas.castShadow = true; mesa.add(pelusas);
  const copos = Array.from({ length: PELUSAS }, () => ({ p: V(0, -9, 0), v: V(), giro: Math.random() * 6, tam: 0 }));
  const tinta = crearTinta(r, escena);

  let t = -1, hora = 0, vivo = true, pedido = 0, antes = performance.now(), corto = true, sono = 0;
  /** El segundo en que cae la hoja: al primero ya lo están esperando; los otros tienen que llegar. */
  const cae = () => (n === 0 ? 0.75 : 2.55);
  const volar = (o: THREE.Object3D, a: { p: THREE.Vector3; q: THREE.Quaternion }, b: { p: THREE.Vector3; q: THREE.Quaternion }, k: number, alto: number) => { o.position.lerpVectors(a.p, b.p, k); o.position.y += Math.sin(k * Math.PI) * alto; o.quaternion.slerpQuaternions(a.q, b.q, k); };
  const una = (i: number, cuando: number, f: () => void) => { if (sono === i && t >= cuando) { sono++; f(); } };
  const X = new THREE.Quaternion(), EJE = V(0.5, 0.3, 1).normalize();

  const poses = () => {
    const pato = m.quienes.pato;
    // Mientras espera, el pato toma.
    const trago = n < 3 && !(n === 2 && t >= 0) ? Math.max(0, entre(hora % 7, 2, 2.8) - entre(hora % 7, 4.3, 5)) : 0, k = quieto ? 0 : trago;
    if (n < 2 || (n === 2 && t < 0)) {
      m.tomar(k);
      const base = m.cabezaEn.puesta(m.cuerpoEn.sitio("pato")); m.llevar(pato.cabeza, base); pato.cabeza.rotateX(-0.3 * k + 0.02 * Math.sin(hora * 1.3));
    }
    // Los que miran, miran: se mueven apenas.
    if (n < 1 || (n === 1 && t < 0)) { m.llevar(m.quienes.gato.cabeza, m.cabezaEn.puesta(m.cuerpoEn.sitio("gato"))); m.quienes.gato.cabeza.rotateY(quieto ? 0 : 0.25 * Math.sin(hora * 0.6)); }
    if (n === 0) { m.llevar(m.quienes.leon.cabeza, m.cabezaEn.cepo()); if (!quieto) m.quienes.leon.cabeza.rotateZ(Math.sin(hora * (t >= 0 ? 38 : 1.1)) * (t >= 0 ? 0.025 : 0.05)); }
    if (t < 0 || n > 2) return;

    const T = cae(), q = TURNO[n], yo = m.quienes[q], cepo = m.cuerpoEn.cepo(), cabCepo = m.cabezaEn.cepo();
    if (n > 0) {
      const ya = TURNO[n - 1];
      m.filo.position.y = HOJA.abajo + (HOJA.arriba - HOJA.abajo) * entre(t, 0.05, 0.75);
      volar(m.quienes[ya].grupo, cepo, m.cuerpoEn.sitio(ya), entre(t, 0.15, 0.8), 0.17);
      const s = m.cuerpoEn.sitio(q), va = entre(t, 0.95, 1.75);
      volar(yo.grupo, s, cepo, va, 0.22);
      volar(yo.cabeza, m.cabezaEn.puesta(s), cabCepo, va, 0.22);
      if (t > 1.75 && !quieto) yo.cabeza.rotateZ(Math.sin(hora * 38) * 0.025);
      if (yo.brazo) m.tomar(0);
    }
    if (t >= T - 0.12) m.filo.position.y = HOJA.arriba + (HOJA.abajo - HOJA.arriba) * limitar((t - T + 0.12) / 0.12) ** 2;
    if (t >= T) {
      if (!corto) {
        corto = true; yo.cortar(true); sonido.guillotina(); if (q === "pato") sonido.cuac(0.7);
        if (!quieto) for (const c of copos) { c.p.copy(cabCepo.p).add(V((Math.random() - 0.5) * 0.05, 0, -0.02)); c.v.set((Math.random() - 0.5) * 0.9, 0.5 + Math.random() * 1.1, (Math.random() - 0.2) * 0.6); c.tam = 0.5 + Math.random(); }
        onCorte(n + 1);
      }
      // La cabeza salta, cae y pega un rebote.
      const fin = m.cabezaEn.caida(q), a = limitar((t - T) / 0.75), b = limitar((t - T - 0.75) / 0.3);
      yo.cabeza.position.lerpVectors(cabCepo.p, fin.p, a); yo.cabeza.position.y += Math.sin(a * Math.PI) * 0.16 + Math.sin(b * Math.PI) * 0.025;
      yo.cabeza.quaternion.slerpQuaternions(cabCepo.q, fin.q, a).premultiply(X.setFromAxisAngle(EJE, (1 - a) * a * 9));
      if (a >= 1 && sono < 9) { sono = 9; sonido.madera(); }
      if (t > T + 1.35) { n++; t = -1; m.dejar(n); onListo(); return; }
    }
    if (n > 0) { una(0, 0.1, sonido.madera); una(1, 0.95, () => (q === "pato" ? sonido.cuac(1.1) : sonido.arrancar())); una(2, 1.75, sonido.madera); }
  };

  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = V(), E = new THREE.Euler();
  const cuadroA = (ahora: number) => {
    pedido = requestAnimationFrame(cuadroA);
    const dt = limitar((ahora - antes) / 1000, 0.001, 0.05); antes = ahora; hora += dt; if (t >= 0) t += dt;
    if (quieto && t >= 0) t = Math.max(t, cae() + 1);
    poses();
    copos.forEach((c, i) => { if (c.tam) { c.v.y -= 2.6 * dt; c.v.multiplyScalar(1 - dt * 1.6); c.p.addScaledVector(c.v, dt); if (c.p.y < 0.008 && Math.abs(c.p.x) < ESTANTE.largo / 2 && c.p.z > 0 && c.p.z < ESTANTE.fondo) { c.p.y = 0.008; c.v.set(0, 0, 0); } else c.giro += dt * 3; } pelusas.setMatrixAt(i, M.compose(S.copy(c.p).setZ(c.p.z - ESTANTE.fondo / 2), Q.setFromEuler(E.set(c.giro, c.giro * 0.7, 0)), V(c.tam, c.tam * 0.8, c.tam))); });
    pelusas.instanceMatrix.needsUpdate = true;
    const lejos = Math.max(1, 1.6 / cam.aspect), va = quieto ? 1 : entre(hora, 0, 1.1);
    cam.position.set(0.75 + Math.sin(hora * 0.4) * 0.04, 2.15 + 0.35 * (1 - va), (7.7 + 1.8 * (1 - va)) * lejos); cam.lookAt(0.5, 0.86, 0); cam.updateMatrixWorld();
    tinta.dibujar(cam);
  };
  const medir = () => { const { clientWidth: w, clientHeight: h } = lienzo; if (w < 1 || h < 1) return; r.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); r.setSize(w, h, false); tinta.medir(); cam.aspect = w / h; cam.updateProjectionMatrix(); };
  const ro = new ResizeObserver(medir); ro.observe(lienzo);
  medir();
  pedido = requestAnimationFrame((a) => { antes = a; cuadroA(a); });
  return {
    cortar: () => { if (t >= 0 || n >= 3) return; t = 0; corto = false; sono = 0; for (const c of copos) c.tam = 0; },
    destruir: () => {
      if (!vivo) return; vivo = false;
      cancelAnimationFrame(pedido); ro.disconnect();
      escena.traverse((o) => { const x = o as THREE.Mesh; if (x.isMesh) x.geometry.dispose(); });
      tinta.destruir(); r.dispose(); r.forceContextLoss();
    },
  };
}
export type EscenaGuillotina = ReturnType<typeof crearGuillotina>;

import * as THREE from "three";
import { TOCADISCOS } from "./medidas.js";
import { juntar, pintar, tubo } from "./piezas";
import { crearMaterial, soltarCopia, type Uniformes } from "./sombreado";

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const { x, y, z, escala: E, disco: C, radio: R, eje: EJE, brazo: BRAZO } = TOCADISCOS;
/** El centro del plato y el eje del brazo, en el cuarto. */
const PLATO = V(x + C[0] * E, y + C[1] * E, z + C[2] * E), PIVOTE = V(x + EJE[0] * E, y + EJE[1] * E, z + EJE[2] * E);
/** Una vuelta cada 1,8 segundos: 33 revoluciones por minuto. */
const VEL = (Math.PI * 2) / 1.8;
/** A qué distancia del centro queda la púa: al borde del disco, junto a la etiqueta y en descanso. */
const BORDE = 0.143, FIN = 0.068, AFUERA = 0.19;
/** El cambio de disco, en segundos: se corre el brazo, se va el que estaba, viene el nuevo y se apoya. */
const T = { sale: [0.4, 1.0], viene: [0.85, 1.75], apoya: [1.75, 2.1] } as const, SOLO_BRAZO = 0.45;

const suave = (k: number) => { const t = Math.min(1, Math.max(0, k)); return t * t * (3 - 2 * t); };
const tramo = (t: number, [a, b]: readonly [number, number]) => suave((t - a) / (b - a));
/** Hacia dónde apunta el brazo para que la púa quede a esa distancia del centro. */
const haciaDonde = (() => {
  const dx = C[0] - EJE[0], dz = C[2] - EJE[2], D = Math.hypot(dx, dz), alCentro = Math.atan2(dx, dz);
  return (r: number) => alCentro + Math.acos((BRAZO ** 2 + D ** 2 - r ** 2) / (2 * BRAZO * D));
})();

/** La cara del disco: los surcos, el brillo y la tapa en la etiqueta. */
function cara() {
  const L = 1024, c = document.createElement("canvas"), g = c.getContext("2d")!, t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 16;
  const dibujar = (img?: HTMLImageElement) => {
    c.width = c.height = L; // se achica cada vez que llega a la placa
    soltarCopia(t);
    const m = L / 2, circulo = (r: number) => { g.beginPath(); g.arc(m, m, r * m, 0, 7); };
    g.fillStyle = "#15100d"; g.fillRect(0, 0, L, L);
    for (let r = 0.44, n = 0; r < 0.97; r += 0.0125, n++) { circulo(r); g.strokeStyle = n % 9 === 4 ? "#0b0705" : n % 2 ? "#2c211a" : "#3d2e24"; g.lineWidth = n % 9 === 4 ? 9 : 2.4; g.stroke(); }
    // El reflejo gira con el disco: así se nota que da vueltas.
    for (const [a, ancho, luz] of [[0.35, 0.34, 0.17], [0.35 + Math.PI, 0.3, 0.14], [2.1, 0.13, 0.08], [2.1 + Math.PI, 0.13, 0.08]]) { g.fillStyle = `rgba(255,222,170,${luz})`; g.beginPath(); g.moveTo(m, m); g.arc(m, m, 0.97 * m, a - ancho / 2, a + ancho / 2); g.fill(); }
    g.save(); circulo(0.37); g.fillStyle = "#cf7224"; g.fill(); g.clip();
    if (img) g.drawImage(img, m * 0.63, m * 0.63, m * 0.74, m * 0.74);
    g.restore();
    circulo(0.37); g.strokeStyle = "#1c120b"; g.lineWidth = 7; g.stroke();
    circulo(0.026); g.fillStyle = "#1c120b"; g.fill();
    t.needsUpdate = true;
  };
  return { t, dibujar };
}

const redondo = () => {
  const alto = 0.005 * E, r = R * E, arriba = new THREE.CircleGeometry(r, 72).rotateX(-Math.PI / 2).translate(0, alto / 2 + 0.0003, 0), abajo = arriba.clone().rotateX(Math.PI);
  return juntar([pintar(new THREE.CylinderGeometry(r, r, alto, 72, 1, true), "#120d0b"), pintar(arriba, "#fff", 0), pintar(abajo, "#fff", 0)]);
};
/** El brazo apunta a +z desde su eje; atrás lleva el contrapeso. */
const formaBrazo = () => {
  const L = BRAZO, baja = -0.0265;
  return juntar([
    pintar(tubo([[0, 0, -0.055], [0, 0.001, 0], [0, 0, 0.07], [0.007, -0.004, 0.15], [0.002, baja + 0.012, L - 0.026]], 0.0048, 40, 10), "#c49a52"),
    pintar(new THREE.CylinderGeometry(0.0145, 0.0145, 0.03, 20).rotateX(Math.PI / 2).translate(0, 0, -0.052), "#241a14"),
    pintar(new THREE.CylinderGeometry(0.0125, 0.014, 0.014, 20).translate(0, 0.0005, 0), "#a47b3a"),
    pintar(new THREE.BoxGeometry(0.018, 0.0105, 0.034).translate(0.001, baja + 0.0085, L - 0.013), "#241a14"),
    pintar(new THREE.BoxGeometry(0.022, 0.002, 0.004).translate(0.012, baja + 0.0095, L - 0.002), "#c49a52"),
    pintar(new THREE.CylinderGeometry(0.0016, 0.0006, 0.007, 8).translate(0, baja, L - 0.004), "#e8d6ae"),
  ]).scale(E, E, E);
};

export interface Puesto { tapa: string; /** Está girando. */ gira: boolean; /** Con la púa apoyada. */ pua: boolean; /** Con el brazo en descanso: no hay nada puesto o se está cambiando el disco. */ descansa: boolean }
/** Dónde se ve en la pantalla el disco que se eligió: centro y diámetro. */
export type Desde = [number, number, number];
/** O dónde está en el cuarto, si se va moviendo. */
export type Lugar = () => { p: THREE.Vector3; q: THREE.Quaternion; escala: number };

/** El tocadiscos de la habitación: el disco que gira, el brazo y el cambio de un disco por otro. Lo demás está pintado en el fondo. */
export function crearTocadiscos(u: Uniformes, id: () => number, escena: THREE.Scene, enPantalla: (d: Desde) => { p: THREE.Vector3; q: THREE.Quaternion }) {
  const discos = [0, 1].map(() => { const c = cara(), mat = crearMaterial(u, id(), { mapa: c.t }), malla = new THREE.Mesh(redondo(), mat.solido); malla.position.copy(PLATO); malla.visible = false; escena.add(malla); return { malla, mat, dibujar: c.dibujar }; });
  const mat = crearMaterial(u, id(), {}), brazo = { malla: new THREE.Mesh(formaBrazo(), mat.solido), mat };
  brazo.malla.position.copy(PIVOTE);
  brazo.malla.rotation.order = "YXZ";
  escena.add(brazo.malla);

  let [puesto, otro] = discos, meta: Puesto = { tapa: "", gira: false, pua: false, descansa: true }, surco = () => 0;
  let angulo = haciaDonde(AFUERA), alzado = 0, vel = 0, vuelta = 0, vuelo: { t: number; desde: Desde | Lugar | null; mismo: boolean; listo: () => void } | null = null, hay = false, estreno = false; // `hay`: el plato no está vacío; `estreno`: el primer disco espera quieto a que baje el brazo
  const EJE_Y = V(0, 1, 0), giro = new THREE.Quaternion();

  /** Pinta la tapa en la etiqueta. Si la imagen no llega, queda lisa. */
  const etiquetar = async (d: (typeof discos)[number], src: string) => {
    d.dibujar();
    const img = new Image(); img.src = src;
    try { await img.decode(); d.dibujar(img); } catch { /* queda la etiqueta naranja */ }
    despertar();
  };
  let despertar = () => {};

  const cambiar = (tapa: string, desde: Desde | Lugar | null, listo: () => void) => {
    vuelo?.listo();
    const mismo = tapa === meta.tapa;
    if (!mismo) {
      if (vuelo && !vuelo.mismo) { puesto.malla.visible = false; [puesto, otro] = [otro, puesto]; asentar(); } // todavía venía el anterior: queda puesto y sale
      void etiquetar(otro, tapa);
    }
    meta = { ...meta, tapa, descansa: true, pua: false };
    vuelo = { t: 0, desde, mismo, listo };
  };
  const asentar = () => { hay = puesto.malla.visible = true; puesto.malla.scale.setScalar(1); puesto.malla.position.copy(PLATO); puesto.mat.propios.cerca.value = 0; };

  const volar = (dt: number) => {
    const v = vuelo!;
    v.t += dt;
    if (v.mismo) { if (v.t > SOLO_BRAZO) { vuelo = null; v.listo(); } return; }
    const s = tramo(v.t, T.sale);
    puesto.malla.position.copy(PLATO).add(V(-0.45 * s * s, 0.62 * s, 0.1 * s));
    puesto.malla.quaternion.setFromAxisAngle(V(0.3, 0, 1).normalize(), 0.7 * s).multiply(giro);
    puesto.malla.visible = hay && s < 1;
    const k = tramo(v.t, T.viene), b = tramo(v.t, T.apoya), arriba = PLATO.clone().add(V(0, 0.13 * (1 - b), 0));
    const de: { p: THREE.Vector3; q: THREE.Quaternion; escala?: number } = typeof v.desde === "function" ? v.desde() : v.desde ? enPantalla(v.desde) : { p: PLATO.clone().add(V(0.5, 0.75, 0.15)), q: new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), -0.8) };
    otro.malla.visible = !!v.desde || k > 0;
    // Visto de cerca, el camino es derecho en la pantalla aunque en el cuarto recorra varios metros.
    otro.malla.position.lerpVectors(de.p, arriba, k);
    otro.malla.quaternion.slerpQuaternions(de.q, new THREE.Quaternion(), k);
    otro.malla.scale.setScalar((de.escala ?? 1) + (1 - (de.escala ?? 1)) * k);
    otro.mat.propios.cerca.value = v.desde ? 1 - tramo(v.t, [T.viene[1] - 0.35, T.viene[1]]) : 0;
    if (v.t < T.apoya[1]) return;
    [puesto, otro] = [otro, puesto];
    otro.malla.visible = false;
    vuelta = vel = 0;
    estreno = !hay;
    asentar();
    vuelo = null;
    v.listo();
  };

  return {
    piezas: [...discos, brazo],
    alDespertar: (f: () => void) => { despertar = f; },
    surcos: (f: () => number) => { surco = f; },
    /** Trae un disco desde ese lugar de la pantalla hasta el plato, y avisa cuando quedó apoyado. */
    traer: cambiar,
    poner(p: Puesto) {
      if (p.tapa !== meta.tapa) cambiar(p.tapa, null, () => {});
      meta = p;
      despertar();
    },
    resaltar(si: boolean) { for (const m of [...discos, brazo]) m.mat.propios.resalta.value = si ? 0.35 : 0; despertar(); },
    /** Devuelve si hace falta seguir dibujando sin pausas. */
    paso(dt: number) {
      let mueve = false;
      if (vuelo) { volar(dt); mueve = true; }
      if (alzado === 0 && meta.pua && Math.abs(angulo - haciaDonde(AFUERA)) > 0.05) estreno = false;
      const vMeta = meta.gira && !vuelo && !estreno ? VEL : 0;
      vel += (vMeta - vel) * Math.min(1, dt * (vMeta ? 3.5 : 5));
      if (!vMeta && vel < 0.05) vel = 0;
      vuelta = (vuelta - vel * dt) % (Math.PI * 2);
      giro.setFromAxisAngle(EJE_Y, vuelta);
      if (!vuelo || vuelo.mismo) puesto.malla.quaternion.copy(giro);

      const apoyada = meta.pua && !vuelo, destino = haciaDonde(meta.descansa || vuelo ? AFUERA : BORDE + (FIN - BORDE) * surco());
      const falta = destino - angulo, lejos = Math.abs(falta) > 0.02, alza = lejos || !apoyada ? 1 : 0;
      if (alzado !== alza) { alzado = Math.min(1, Math.max(0, alzado + (Math.sign(alza - alzado) * dt) / 0.14)); mueve = true; }
      if (!lejos) angulo = destino; else if (alzado > 0.7) { angulo += Math.sign(falta) * Math.min(Math.abs(falta), dt * 1.5); mueve = true; }
      brazo.malla.rotation.set(-0.1 * suave(alzado), angulo, 0);
      return mueve;
    },
    mirar: () => ({ tapa: meta.tapa, vacio: !hay, gira: vel > 0.1, apoyada: alzado < 0.05, angulo: +angulo.toFixed(3), volando: !!vuelo }),
  };
}

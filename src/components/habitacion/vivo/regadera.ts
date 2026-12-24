import * as THREE from "three";
import { MONSTERA } from "./medidas.js";
import type { Particulas } from "./particulas";
import { juntar, pintar, torno, tubo, type Punto } from "./piezas";
import { crearMaterial, type Uniformes } from "./sombreado";
import { gotitas, regar as sonar } from "./sonidos";

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const limitar = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x)), suave = (t: number) => t * t * (3 - 2 * t), azar = (x = 1) => (Math.random() - 0.5) * x;

/** Con esta cantidad de regadas, la maceta rebalsa. */
export const REBALSA = 3;
/** Milisegundos sin regar hasta que la tierra chupa una regada. */
const SECA = 110_000;
const BORDE = 0.288;

/** Un charquito de contorno irregular, con reflejos claros. */
const charquito = (r: number, semilla: number, fondo: string) => {
  const N = 72, A = 26, pos: number[] = [0, 0, 0], idx: number[] = [], borde = (a: number) => r * (1 + 0.1 * Math.sin(a * 3 + semilla) + 0.06 * Math.sin(a * 5 + semilla * 2));
  for (let j = 1; j <= A; j++) for (let i = 0; i < N; i++) { const a = (i / N) * Math.PI * 2, d = (borde(a) * j) / A; pos.push(Math.cos(a) * d, 0, Math.sin(a) * d); }
  for (let i = 0; i < N; i++) idx.push(0, 1 + ((i + 1) % N), 1 + i);
  for (let j = 1; j < A; j++) for (let i = 0; i < N; i++) { const p = 1 + (j - 1) * N + i, q = 1 + (j - 1) * N + ((i + 1) % N); idx.push(p, q, p + N, q, q + N, p + N); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return pintar(juntar([g]), (p) => { const d = Math.hypot(p.x, p.z) / r; const onda = Math.sin((p.x * 0.35 + p.z * 2 + 0.25 * r * Math.sin(p.x * (6 / r))) * (3.4 / r) + semilla) > 0.965 && Math.sin(p.x * (4 / r) + semilla * 3) > 0.1; return onda ? "#b4d8ee" : d > 0.93 ? "#7fa9c4" : fondo; });
};

/** La regadera que aparece al tocar la planta, y el agua que va quedando: arriba de la tierra, por la maceta y en el piso. */
export function crearRegadera(u: Uniformes, nuevoId: () => number, part: Particulas, quieto: boolean, alRegar: (nivel: number) => void) {
  const grupo = new THREE.Group(), piezas: { malla: THREE.Mesh; mat: ReturnType<typeof crearMaterial> }[] = [];
  const pieza = (g: THREE.BufferGeometry, padre: THREE.Object3D = grupo, mat = crearMaterial(u, nuevoId(), {})) => { const malla = new THREE.Mesh(g, mat.solido); padre.add(malla); piezas.push({ malla, mat }); return malla; };
  const base = V(MONSTERA.x, 0, MONSTERA.z);

  // De chapa esmaltada, con el origen en el medio del tanque y el pico hacia +x.
  const CHAPA = "#4f7f78", BRONCE = "#d39a45", FLOR: Punto = [0.232, 0.088, 0];
  const lata = new THREE.Group();
  grupo.add(lata);
  pieza(juntar([
    pintar(torno([[0, -0.07], [0.074, -0.07], [0.078, -0.064], [0.07, 0.05], [0.05, 0.068], [0.046, 0.068]], 32), (p) => (Math.abs(p.y + 0.042) < 0.006 || Math.abs(p.y - 0.044) < 0.005 ? BRONCE : CHAPA)),
    pintar(new THREE.CylinderGeometry(0.046, 0.046, 0.004, 24).translate(0, 0.058, 0), "#1f3835"),
    pintar(tubo([[0.06, -0.045, 0], [0.12, -0.02, 0], [0.17, 0.04, 0], [0.215, 0.077, 0]], 0.0125, 24, 10), CHAPA),
    pintar(new THREE.CylinderGeometry(0.034, 0.012, 0.03, 20).rotateZ(-0.95).translate(...FLOR), BRONCE),
    pintar(tubo([[-0.066, -0.03, 0], [-0.135, 0, 0], [-0.13, 0.085, 0], [-0.05, 0.135, 0], [0.03, 0.105, 0], [0.05, 0.064, 0]], 0.0085, 32, 8), BRONCE),
  ]), lata);

  // El agua. Cada cosa crece hasta su tamaño según cuántas veces se regó.
  const enTierra = pieza(charquito(0.137, 1, "#5f8ba8")), enPiso = pieza(charquito(0.3, 4, "#3a4f63")), matHilo = crearMaterial(u, nuevoId(), {});
  enTierra.position.copy(base).y = BORDE + 0.005;
  enPiso.position.copy(base).add(V(0.02, 0.026, 0.09));
  const ANGULOS = [0.35, 0.95, 1.45, 2.1, 2.75], hilos = ANGULOS.map((a, i) => {
    const en = (r: number, y: number, d = 0): Punto => [Math.cos(a + d) * r, y, Math.sin(a + d) * r], h = pieza(pintar(tubo([en(0.15, BORDE + 0.004), en(0.17, BORDE - 0.002), en(0.171, 0.245), en(0.156, 0.225, 0.02), en(0.14, 0.13, -0.03), en(0.119, 0.02, 0.02)], 0.0042 + 0.0012 * (i % 2), 40, 6), "#9cc6e0"), grupo, matHilo);
    h.position.copy(base);
    return h;
  });
  const largoHilo = hilos[0].geometry.index!.count;

  let nivel = 0, regada = 0, k = 0, tv = 0, inclina = 0, faltan = 0, cayo = false, sono = false, chorrea = 0;
  const va = { tierra: 0, hilos: 0, piso: 0 }, meta = () => ({ tierra: nivel >= 3 ? 1.08 : nivel === 2 ? 0.8 : 0, hilos: +(nivel >= 3), piso: +(nivel >= 3) });
  const poner = () => {
    lata.visible = k > 0;
    enTierra.visible = va.tierra > 0.01; enTierra.scale.setScalar(Math.max(0.01, va.tierra));
    enPiso.visible = va.piso > 0.01; enPiso.scale.setScalar(Math.max(0.01, va.piso));
    hilos.forEach((h, i) => { const x = limitar(va.hilos * 1.6 - i * 0.12, 0, 1); h.visible = x > 0; h.geometry.setDrawRange(0, Math.floor((largoHilo * x) / 36) * 36); });
  };
  const sumar = () => { nivel = Math.min(REBALSA, nivel + 1); regada = performance.now(); if (nivel === REBALSA) chorrea = 5; alRegar(nivel); };
  const pico = V(), dir = V();
  poner();
  return {
    grupo, piezas,
    /** Cuántas regadas tiene encima la tierra, de 0 a REBALSA. */
    nivel: () => nivel,
    regando: () => k > 0 || faltan > 0,
    regar() { if (quieto) sumar(); else if (faltan < REBALSA) faltan++; },
    paso(dt: number) {
      const m = meta(), antes = k;
      let mueve = faltan > 0;
      k = limitar(k + ((faltan ? 1 : -1) * dt) / 0.5, 0, 1);
      if (k !== antes || k > 0) mueve = true;
      const vierte = k === 1 && faltan > 0;
      inclina += ((vierte ? 0.86 : 0.05) - inclina) * Math.min(1, dt * 9);
      if (k > 0) {
        const e = suave(k), t = performance.now() / 1000;
        lata.position.copy(base).add(V(-0.36 - 0.35 * (1 - e), 0.68 + 0.45 * (1 - e) + 0.008 * Math.sin(t * 5), 0.24));
        lata.rotation.set(0, 0.35, -inclina, "YXZ");
        lata.scale.setScalar(Math.max(0.01, 1.2 * e));
        lata.updateMatrixWorld(true);
      }
      if (vierte) {
        tv += dt;
        if (!sono) { sono = true; sonar(); }
        if (tv > 0.2 && tv < 1.4) {
          pico.set(...FLOR).add(V(0.012, 0.008, 0)).applyMatrix4(lata.matrixWorld);
          for (let n = dt * 110; n > Math.random(); n--) {
            const p = pico.clone().add(V(azar(0.04), azar(0.03), azar(0.05)));
            dir.set(base.x + azar(0.18) - p.x, 0, base.z + azar(0.18) - p.z);
            const cae = Math.sqrt(Math.max(0.02, (2 * (p.y - BORDE)) / 7)); // lo que tarda en llegar a la tierra
            part.emitir("gota", p, 0.011 + Math.random() * 0.007, cae, dir.divideScalar(cae));
          }
        }
        if (!cayo && tv > 0.95) { cayo = true; sumar(); }
        if (tv > 1.55) { tv = 0; cayo = sono = false; faltan--; }
      }
      // Ya no entra más: cae por el borde.
      if (chorrea > 0) {
        chorrea = quieto ? 0 : chorrea - dt; mueve = true;
        for (let n = dt * 60 * Math.min(1, chorrea / 2.5); n > Math.random(); n--) { const a = 0.15 + Math.random() * 2.85; part.emitir("gota", base.clone().add(V(Math.cos(a) * 0.176, BORDE - 0.01, Math.sin(a) * 0.176)), 0.01 + Math.random() * 0.007, 0.28, V(Math.cos(a) * 0.05, -0.1, Math.sin(a) * 0.05)); }
        if (Math.random() < dt * 7) gotitas();
      }
      for (const x of ["tierra", "hilos", "piso"] as const) if (va[x] !== m[x]) {
        const v = m[x] < va[x] ? 0.3 : x === "piso" ? 0.4 : 1.3;
        va[x] = quieto ? m[x] : va[x] + limitar(m[x] - va[x], -dt * v, dt * v); mueve = true;
      }
      if (mueve) poner();
      return mueve;
    },
    /** La tierra va chupando el agua. Devuelve si cambió. */
    secar() { if (!nivel || performance.now() - regada < SECA) return false; nivel--; regada = performance.now(); return true; },
    recuperar(n: unknown) { nivel = Number.isInteger(n) ? limitar(n as number, 0, REBALSA) : 0; regada = performance.now(); Object.assign(va, meta()); poner(); },
    limpiar() { nivel = faltan = tv = chorrea = 0; cayo = sono = false; },
  };
}

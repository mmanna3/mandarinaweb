import type { Collider } from "@dimforge/rapier3d-compat";
import * as THREE from "three";
import type { Fisica } from "./fisica";
import { SILLON } from "./medidas.js";
import { pintar } from "./piezas";
import { crearMaterial, type Uniformes } from "./sombreado";

const TOPE = 900, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

/** La yerba que se cae del mate: palitos y polvo que vuelan, pegan en lo primero que encuentran y ahí quedan. Con otra forma sirve también para vidrios, plumas y astillas. */
export function crearYerba(u: Uniformes, id: number, fis: Fisica, alCaer: (p: THREE.Vector3) => void = () => {}, geo = pintar(new THREE.OctahedronGeometry(0.0062, 0).scale(1.7, 0.55, 0.8), "#79873a"), pesa = 9.8) {
  const mat = crearMaterial(u, id, {});
  const malla = new THREE.InstancedMesh(geo, mat.solido, TOPE);
  malla.frustumCulled = false;
  malla.count = 0;
  const motas: { p: THREE.Vector3; v: THREE.Vector3 | null; q: THREE.Quaternion; s: number }[] = [], m = new THREE.Matrix4(), e = V();
  let turno = 0;
  const ubicar = (i: number) => { const x = motas[i]; malla.setMatrixAt(i, m.compose(x.p, x.q, e.setScalar(x.s))); malla.instanceMatrix.needsUpdate = true; malla.count = motas.length; };
  const giro = () => new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.random() * 0.5, Math.random() * 6.3, Math.random() * 0.5));
  return {
    malla,
    soltar(p: THREE.Vector3, v: THREE.Vector3) {
      const x = { p: p.clone(), v: v.clone().add(V((Math.random() - 0.5) * 0.35, Math.random() * 0.15, (Math.random() - 0.5) * 0.35)), q: giro(), s: 0.6 + Math.random() * 0.9 };
      const i = motas.length < TOPE ? motas.push(x) - 1 : (turno = (turno + 1) % TOPE);
      motas[i] = x;
      ubicar(i);
    },
    paso(dt: number) {
      let vuelan = false;
      motas.forEach((x, i) => {
        if (!x.v) return;
        vuelan = true;
        x.v.y -= pesa * dt; if (pesa < 5) x.v.multiplyScalar(Math.max(0, 1 - 2.2 * dt));
        const l = x.v.length() * dt, d = x.v.clone().normalize();
        const h = fis.mundo.castRayAndGetNormal(new fis.RAPIER.Ray(x.p, d), l + 0.004, true, undefined, undefined, undefined, undefined, (c: Collider) => fis.solidos.has(c.handle));
        if (h && h.normal.y > 0.35) {
          x.p.addScaledVector(d, h.timeOfImpact);
          // Lo que se ve está apenas por encima de los cuerpos con los que choca, sobre todo la manta.
          const enSillon = x.p.y > 0.4 && x.p.z < SILLON.z + SILLON.fondo && Math.abs(x.p.x - SILLON.x) < SILLON.ancho / 2, enManta = enSillon && x.p.x - SILLON.x > 0.1 && x.p.x - SILLON.x < 0.74;
          x.p.y += enManta ? 0.034 : 0.006 + Math.random() * 0.004;
          x.v = null;
          alCaer(x.p);
        } else if (h && !h.normal.x && !h.normal.y && !h.normal.z) x.p.z += 0.02; // nació adentro de un mueble: sale para adelante
        else if (h) { x.v.addScaledVector(V(h.normal.x, h.normal.y, h.normal.z), -1.2 * x.v.dot(V(h.normal.x, h.normal.y, h.normal.z))); }
        else x.p.addScaledVector(d, l);
        if (x.p.y < -0.2) x.v = null;
        ubicar(i);
      });
      return vuelan;
    },
    hay: () => motas.length > 0,
    limpiar() { motas.length = 0; malla.count = 0; },
    guardar: () => motas.slice(-420).flatMap((x) => x.p.toArray().map((n) => Math.round(n * 1000))),
    recuperar(d: unknown) { if (!Array.isArray(d) || !d.every(Number.isFinite)) return; for (let i = 0; i + 2 < d.length && motas.length < TOPE; i += 3) { motas.push({ p: V(d[i], d[i + 1], d[i + 2]).multiplyScalar(0.001), v: null, q: giro(), s: 0.6 + Math.random() * 0.9 }); ubicar(motas.length - 1); } },
  };
}

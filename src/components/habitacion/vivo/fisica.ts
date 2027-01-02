import RAPIER from "@dimforge/rapier3d-compat";
import * as THREE from "three";
import { BIB, CENICERO, CUARTO, FICUS, GUITARRA, MANDARINON, MONSTERA, MUEBLE, POCHI, SILLON, TECLADO, TELE } from "./medidas.js";

/** Los muebles como cuerpos fijos, más paredes invisibles para que nada se escape de la vista. */
export async function crearFisica(limites: { ojo: THREE.Vector3; izq: THREE.Vector3; der: THREE.Vector3 }) {
  await RAPIER.init();
  const mundo = new RAPIER.World({ x: 0, y: -9.81, z: 0 });
  mundo.timestep = 1 / 120;
  mundo.lengthUnit = 0.2;
  const fijo = mundo.createRigidBody(RAPIER.RigidBodyDesc.fixed()), solidos = new Set<number>();
  const poner = (d: RAPIER.ColliderDesc, p: number[], giro = new THREE.Euler(), visible = true) => {
    const c = mundo.createCollider(d.setTranslation(p[0], p[1], p[2]).setRotation(new THREE.Quaternion().setFromEuler(giro)).setFriction(0.8).setRestitution(0.12), fijo);
    if (visible) solidos.add(c.handle);
    return c;
  };
  const caja = (w: number, h: number, d: number, p: number[], giro?: THREE.Euler, visible?: boolean) => poner(RAPIER.ColliderDesc.cuboid(w / 2, h / 2, d / 2), p, giro, visible);
  const cilindro = (r: number, h: number, p: number[]) => poner(RAPIER.ColliderDesc.cylinder(h / 2, r), [p[0], p[1] + h / 2, p[2]]);

  const { izq, der } = CUARTO;
  caja(8, 1, 12, [0, -0.5, 3]);
  caja(8, 5, 1, [0, 2.5, -0.5]);
  caja(1, 5, 12, [izq - 0.5, 2.5, 3]);
  caja(1, 5, 12, [der + 0.5, 2.5, 3]);
  caja(8, 1, 12, [0, CUARTO.alto + 0.5, 3], undefined, false);
  caja(8, 5, 1, [0, 2.5, 2.5], undefined, false);
  for (const [v, s] of [[limites.izq, -1], [limites.der, 1]] as const) {
    const a = Math.atan2(v.x, -v.z), c = new THREE.Vector3(Math.cos(a), 0, Math.sin(a)).multiplyScalar(s * 0.25);
    const m = limites.ojo.clone().add(new THREE.Vector3(Math.sin(a), 0, -Math.cos(a)).multiplyScalar(4)).add(c);
    caja(0.5, 6, 5, [m.x, 2.5, m.z], new THREE.Euler(0, -a, 0), false);
  }

  caja(2.72, 0.03, 1.64, [0.1, 0.003, 1.45], new THREE.Euler(0, 0.05, 0));
  caja(0.7, 0.045, 0.46, [0.13, 0.03, 1.58], new THREE.Euler(0, 0.13, 0));

  const cenicero = cilindro(CENICERO.r, 0.033, [CENICERO.x, 0.015, CENICERO.z]);

  // Sillón, blando: casi no rebota.
  const blando = (w: number, h: number, d: number, p: number[], giro?: THREE.Euler) => poner(RAPIER.ColliderDesc.roundCuboid(w / 2 - 0.05, h / 2 - 0.05, d / 2 - 0.05, 0.05), p, giro).setRestitution(0);
  const { x, z, ancho, fondo, asiento, respaldo, brazo } = SILLON;
  blando(ancho - 0.1, asiento, fondo - 0.02, [x, asiento / 2 + 0.005, z + fondo / 2]);
  blando(ancho - 0.1, respaldo, 0.32, [x, respaldo / 2, z + 0.17], new THREE.Euler(-0.1, 0, 0));
  for (const s of [-1, 1]) blando(0.21, brazo, fondo, [x + s * (ancho / 2 - 0.105), brazo / 2, z + fondo / 2]);

  const g = new THREE.Euler(0, TELE.giro, 0);
  caja(0.61, 0.235, 0.38, [TELE.x, 0.1175, TELE.z], g);
  caja(0.54, 0.41, 0.36, [TELE.x, 0.435, TELE.z], g);

  const arriba = MUEBLE.alto + 0.02;
  const mueble = caja(MUEBLE.ancho + 0.05, arriba, MUEBLE.fondo + 0.03, [MUEBLE.x, arriba / 2, MUEBLE.z + MUEBLE.fondo / 2]);
  caja(0.56, 0.14, 0.42, [MUEBLE.x - 0.47, arriba + 0.07, MUEBLE.z + 0.235]);
  caja(0.3, 0.3, 0.03, [MUEBLE.x - 0.04, arriba + 0.15, MUEBLE.z + 0.09], new THREE.Euler(-0.2, 0.06, 0));
  // El bol: fondo y un anillo de tablitas inclinadas.
  const bol = [MUEBLE.x + 0.4, arriba, MUEBLE.z + 0.29];
  cilindro(0.06, 0.022, bol);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * 2 * Math.PI, q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -a).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), 0.72));
    poner(RAPIER.ColliderDesc.cuboid(0.045, 0.003, 0.026), [bol[0] + Math.cos(a) * 0.086, bol[1] + 0.044, bol[2] + Math.sin(a) * 0.086], new THREE.Euler().setFromQuaternion(q));
  }

  const biblioteca = caja(BIB.ancho + 0.05, BIB.alto + 0.02, BIB.fondo + 0.03, [BIB.x, BIB.alto / 2, BIB.z + BIB.fondo / 2]);
  cilindro(0.1, 0.16, [BIB.x - 0.23, BIB.alto, 0.2]);
  const maceta = cilindro(0.165, 0.29, [MONSTERA.x, 0, MONSTERA.z]);
  const mandarinon = poner(RAPIER.ColliderDesc.ball(MANDARINON.r), [MANDARINON.x, MANDARINON.r, MANDARINON.z]);
  cilindro(0.09, 0.14, [FICUS.x, FICUS.y, FICUS.z]);
  caja(1.1, 0.95, 0.075, [0.965, 1.82, 0.035]);
  caja(0.66, 0.66, 0.05, [0.08, 1.87, 0.03]);
  caja(0.13, 0.46, 0.4, [GUITARRA.x - 0.05, 1.56, GUITARRA.z]);
  caja(0.1, 0.55, 0.07, [GUITARRA.x - 0.08, 2.05, GUITARRA.z]);
  const gt = new THREE.Euler(0, TECLADO.giro, 0);
  const teclado = caja(TECLADO.largo, 0.08, 0.31, [TECLADO.x, TECLADO.alto - 0.04, TECLADO.z], gt);
  caja(0.6, TECLADO.alto - 0.08, 0.05, [TECLADO.x, (TECLADO.alto - 0.08) / 2, TECLADO.z], gt);
  const gata = poner(RAPIER.ColliderDesc.roundCuboid(0.15, 0.04, 0.06, 0.035), [POCHI.x, POCHI.y + 0.087, POCHI.z], new THREE.Euler(0, POCHI.giro, 0));
  return { RAPIER, mundo, solidos, biblioteca: biblioteca.handle, mueble: mueble.handle, teclado: teclado.handle, cenicero: cenicero.handle, maceta: maceta.handle, mandarinon: mandarinon.handle, gata };
}
export type Fisica = Awaited<ReturnType<typeof crearFisica>>;

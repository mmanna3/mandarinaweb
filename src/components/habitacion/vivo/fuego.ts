import * as THREE from "three";
import type { crearMaterial, Uniformes } from "./sombreado";
import { BIB, CENICERO, MUEBLE, QUEMA, SILLON, VENTANA } from "./medidas.js";
import type { Particulas } from "./particulas";
import { chispazo, chistido, rugido } from "./sonidos";

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const limitar = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const [NX, NY, NZ] = QUEMA.n, C = QUEMA.celda, TOTAL = NX * NY * NZ;
const PASO = 1 / 15;

export interface Quemable { id: string; malla: THREE.Mesh; mat: ReturnType<typeof crearMaterial>; estado: string; radio: number; dura: number }
export interface Tela { malla: THREE.Mesh; mat: ReturnType<typeof crearMaterial> }
interface Llama { calor: number; arde: boolean; resta: number; edad: number }

/** Mapa de las cortinas: columnas y filas. Las filas coinciden con las de su malla. */
export const TELA = { a: 16, b: 31 };
export const crearMapaTela = () => {
  const t = new THREE.DataTexture(new Uint8Array(TELA.a * TELA.b * 4), TELA.a, TELA.b);
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
};

/**
 * El fuego. El cuarto es una grilla de celdas de 5 cm: alfombra y sillón tienen combustible. Cada celda prendida
 * calienta a sus vecinas (más a las de arriba) y las que llegan a 1 se prenden. Cortinas y objetos hacen lo mismo por su cuenta.
 */
export function crearFuego({ u, part, objetos, telas, alConsumirse }: { u: Uniformes; part: Particulas; objetos: Quemable[]; telas: Tela[]; /** Un objeto terminó de quemarse. */ alConsumirse: (id: string) => void }) {
  const calor = new Float32Array(TOTAL), carga = new Float32Array(TOTAL), carbon = new Float32Array(TOTAL), tizne = new Float32Array(TOTAL), edad = new Float32Array(TOTAL), dura = new Float32Array(TOTAL);
  const datos = new Uint8Array(TOTAL * 4), tex = new THREE.Data3DTexture(datos, NX, NY, NZ);
  tex.minFilter = tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  u.tQuema.value = tex;
  const ind = (i: number, j: number, k: number) => i + NX * (j + NY * k);
  const en = (p: THREE.Vector3) => { const i = Math.floor((p.x - QUEMA.min[0]) / C), j = Math.floor(p.y / C), k = Math.floor(p.z / C); return i < 0 || j < 0 || k < 0 || i >= NX || j >= NY || k >= NZ ? -1 : ind(i, j, k); };
  const donde = (n: number, p = V()) => p.set(QUEMA.min[0] + ((n % NX) + 0.5) * C, (Math.floor(n / NX) % NY + 0.5) * C, (Math.floor(n / (NX * NY)) + 0.5) * C);

  // Qué se quema: la alfombra (con sus papeles), la cáscara del sillón y las tablas de la biblioteca y del mueble de los discos.
  const caja = (p: THREE.Vector3, c: number[], m: number[]) => Math.max(Math.abs(p.x - c[0]) - m[0] / 2, Math.abs(p.y - c[1]) - m[1] / 2, Math.abs(p.z - c[2]) - m[2] / 2);
  const { x: sx, z: sz, ancho, fondo, asiento, respaldo, brazo } = SILLON, inflamables: number[] = [], p0 = V();
  for (let n = 0; n < TOTAL; n++) {
    donde(n, p0);
    const dx = p0.x - 0.1, dz = p0.z - 1.45, co = Math.cos(0.05), si = Math.sin(0.05);
    if (p0.y < C * 2 && Math.abs(dx * co - dz * si) < 1.38 && Math.abs(dx * si + dz * co) < 0.83) dura[n] = p0.y < C ? 13 : 7;
    const d = Math.min(
      caja(p0, [sx, (asiento + 0.13) / 2, sz + fondo / 2], [ancho - 0.06, asiento - 0.13, fondo]),
      caja(p0, [sx, (respaldo + 0.13) / 2, sz + 0.2], [ancho - 0.1, respaldo - 0.13, 0.36]),
      ...[-1, 1].map((s) => caja(p0, [sx + s * (ancho / 2 - 0.105), (brazo + 0.13) / 2, sz + fondo / 2], [0.21, brazo - 0.13, fondo])));
    if (d < 0.07 && d > -0.085) dura[n] = 34;
    // La parte de la manta que cuelga por delante.
    if (caja(p0, [sx + 0.42, 0.33, sz + fondo + 0.05], [0.74, 0.4, 0.2]) < 0) dura[n] = 16;
    const bx = p0.x - BIB.x, bz = p0.z - BIB.z, mx = p0.x - MUEBLE.x, mz = p0.z - MUEBLE.z, G = C * 0.62;
    if (Math.abs(bx) < BIB.ancho / 2 + G && bz > -0.03 && bz < BIB.fondo + G && p0.y < BIB.alto + G) {
      const tabla = Math.min(...Array.from({ length: BIB.filas + 1 }, (_, i) => Math.abs(p0.y - 0.07 - i * BIB.paso)));
      if (tabla < G || Math.abs(Math.abs(bx) - BIB.ancho / 2) < G || bz < C * 0.8) dura[n] = 46;
    }
    if (Math.abs(mx) < MUEBLE.ancho / 2 + G && mz > -0.03 && mz < MUEBLE.fondo + G && p0.y > 0.08 && p0.y < MUEBLE.alto + 0.03) {
      const pared = Math.min(...[-2, -1, 0, 1, 2].map((i) => Math.abs(mx - (i * MUEBLE.ancho) / 4)));
      if (Math.min(Math.abs(p0.y - 0.115), Math.abs(p0.y - 0.52), Math.abs(p0.y - MUEBLE.alto)) < G || pared < G || mz < C * 0.8) dura[n] = 46;
    }
    if (dura[n]) inflamables.push(n);
  }
  carga.set(dura.map((d) => (d ? 1 : 0)));

  const paños = telas.map((t) => { const N = TELA.a * TELA.b; return { ...t, tex: t.mat.propios.tela.value as THREE.DataTexture, calor: new Float32Array(N), carga: new Float32Array(N).fill(1), carbon: new Float32Array(N), edad: new Float32Array(N), arden: [] as number[] }; });
  type Paño = (typeof paños)[number];
  const enPaño = (t: Paño, n: number, p = V()) => { const a = n % TELA.a, b = Math.floor(n / TELA.a); return p.fromBufferAttribute(t.malla.geometry.attributes.position as THREE.BufferAttribute, b * 111 + Math.round((a / (TELA.a - 1)) * 110)).add(t.malla.position); };
  const llamas = new Map<string, Llama>();
  const llama = (o: Quemable) => { let l = llamas.get(o.id); if (!l) llamas.set(o.id, (l = { calor: 0, arde: false, resta: 1, edad: 0 })); return l; };

  let arden: number[] = [], resto = 0, sucio = true, total = 0, frente: { p: THREE.Vector3; r: number } | null = null, emision = 0;
  const centro = V(0, 0.3, 1.4);

  const tiznar = (n: number) => {
    const i = n % NX, j = Math.floor(n / NX) % NY, k = Math.floor(n / (NX * NY));
    for (let c = -2; c <= 2; c++) for (let b = -1; b <= 6; b++) for (let a = -2; a <= 2; a++) {
      const [x, y, z] = [i + a, j + b, k + c];
      if (x < 0 || y < 0 || z < 0 || x >= NX || y >= NY || z >= NZ) continue;
      const m = ind(x, y, z), d = Math.hypot(a, c, b > 0 ? b * 0.38 : b);
      if (!dura[m]) tizne[m] = Math.max(tizne[m], 0.85 * Math.max(0, 1 - d / 3));
    }
  };
  const prender = (n: number) => { if (carga[n] <= 0 || edad[n] > 0) return; edad[n] = 0.001; arden.push(n); };
  const calentar = (n: number, x: number) => { if (n < 0 || !dura[n] || edad[n] > 0 || carga[n] <= 0) return; if ((calor[n] += x) >= 1) prender(n); };
  const calentarPaño = (t: Paño, n: number, x: number) => { if (t.edad[n] > 0 || t.carga[n] <= 0) return; if ((t.calor[n] += x) >= 1) { t.edad[n] = 0.001; t.arden.push(n); } };
  const calentarObjeto = (o: Quemable, x: number) => { const l = llama(o); if (l.arde || l.resta <= 0) return; l.calor += x; if (l.calor >= 1) l.arde = true; sucio = true; };
  const cerca = (p: THREE.Vector3, r: number, f: (n: number, d: number) => void) => {
    const q = V();
    for (let x = p.x - r; x <= p.x + r + 1e-6; x += C) for (let y = p.y - r; y <= p.y + r + 1e-6; y += C) for (let z = p.z - r; z <= p.z + r + 1e-6; z += C) { const n = en(q.set(x, y, z)); if (n >= 0) { const d = donde(n).distanceTo(p); if (d <= r + C * 0.5) f(n, d); } }
  };
  const quemaObjeto = (o: Quemable) => o.dura > 0 && o.estado !== "mano" && o.malla.visible;

  const avanzar = () => {
    sucio = true;
    const empuje = 0.3 + 0.75 * Math.min(1, total / 420), azar = () => 0.3 + Math.random() * 1.4;
    const quedan: number[] = [];
    for (const n of arden) {
      edad[n] += PASO;
      carga[n] -= PASO / dura[n];
      const I = Math.min(1, edad[n] / 1.6) * Math.min(1, carga[n] * 5 + 0.1);
      carbon[n] = Math.max(carbon[n], Math.min(1, (1 - carga[n]) * 1.5 + 0.35));
      const i = n % NX, j = Math.floor(n / NX) % NY, k = Math.floor(n / (NX * NY)), e = PASO * empuje * I;
      for (let c = -1; c <= 1; c++) for (let a = -1; a <= 1; a++) {
        const x = i + a, z = k + c;
        if (x < 0 || z < 0 || x >= NX || z >= NZ) continue;
        for (let b = -1; b <= 1; b++) if ((a || b || c) && j + b >= 0 && j + b < NY) calentar(ind(x, j + b, z), e * azar() * (a && c ? 0.35 : 0.6) * (b > 0 ? 1.5 : b < 0 ? 0.5 : 1));
      }
      // Las llamas suben: calientan lo que tengan hasta 25 cm más arriba.
      for (let b = 2; b <= 5 && j + b < NY; b++) calentar(ind(i, j + b, k), (e * azar() * 0.8) / b);
      if (carga[n] > 0) quedan.push(n); else { carbon[n] = 1; tiznar(n); }
      if (Math.random() < 0.02) tiznar(n);
    }
    arden = quedan;
    const p = V(), q = V();
    for (const t of paños) {
      const sigue: number[] = [];
      for (const n of t.arden) {
        t.edad[n] += PASO; t.carga[n] -= PASO / 5.5;
        t.carbon[n] = Math.max(t.carbon[n], Math.min(1, (1 - t.carga[n]) * 1.15 + 0.2));
        const a = n % TELA.a, b = Math.floor(n / TELA.a), e = PASO * Math.min(1, t.edad[n] / 0.8);
        for (const [da, db, w] of [[-1, 0, 0.55], [1, 0, 0.55], [0, -1, 1.7], [0, -2, 0.8], [0, 1, 0.45], [-1, -1, 0.7], [1, -1, 0.7]]) { const x = a + da, y = b + db; if (x >= 0 && y >= 0 && x < TELA.a && y < TELA.b) calentarPaño(t, x + y * TELA.a, e * w * azar()); }
        if (Math.random() < 0.3) cerca(enPaño(t, n, p), 0.12, (m) => calentar(m, PASO * 0.5));
        if (t.carga[n] > 0) sigue.push(n); else t.carbon[n] = 1;
      }
      t.arden = sigue;
      // Del sillón o la alfombra a la cortina, y entre los dos paños.
      for (let v = 0; v < 24; v++) {
        const n = Math.floor(Math.random() * TELA.a * TELA.b);
        enPaño(t, n, p);
        let c = 0;
        cerca(p, 0.13, (m) => { if (edad[m] > 0 && carga[m] > 0) c++; });
        for (const o of paños) if (o !== t) for (const m of o.arden) if (Math.random() < 0.2 && enPaño(o, m, q).distanceTo(p) < 0.12) c++;
        if (c) calentarPaño(t, n, Math.min(0.5, c * 0.12));
      }
    }
    for (const o of objetos) {
      if (!quemaObjeto(o)) continue;
      const l = llama(o), c = o.malla.position;
      if (!l.arde) { // ¿le llega fuego de algún lado?
        if (l.resta <= 0 || !(total > 0)) continue;
        let x = 0;
        if (arden.length) cerca(c, o.radio, (m) => { if (edad[m] > 0 && carga[m] > 0) x += 0.035; });
        for (const t of paños) if (Math.abs(c.z - VENTANA.z) < 0.25) for (const m of t.arden) if (enPaño(t, m, q).distanceTo(c) < o.radio + 0.06) x += 0.05;
        if (x) calentarObjeto(o, Math.min(0.12, x));
        continue;
      }
      l.edad += PASO; l.resta -= PASO / o.dura;
      const I = Math.min(1, l.edad / 1.5);
      cerca(c, o.radio * 0.8, (m) => { calentar(m, PASO * 0.45 * I * azar()); if (!dura[m] && Math.random() < 0.05) tizne[m] = Math.max(tizne[m], 0.55); });
      for (const v of objetos) if (v !== o && quemaObjeto(v) && v.malla.position.distanceTo(c) < (o.radio + v.radio) * (o.estado === "guardado" ? 0.36 : 0.75)) calentarObjeto(v, PASO * 0.4 * I * azar());
      for (const t of paños) if (Math.abs(c.z - VENTANA.z) < 0.3) for (let v = 0; v < 30; v++) { const m = Math.floor(Math.random() * TELA.a * TELA.b); if (enPaño(t, m, q).distanceTo(c) < o.radio + 0.05) calentarPaño(t, m, 0.12); }
      if (l.resta <= 0) { l.arde = false; l.resta = 0; alConsumirse(o.id); }
    }
  };

  const apagarCerca = () => {
    if (!frente) return;
    const { p, r } = frente, q = V();
    const vapor = (x: THREE.Vector3, prob: number) => { if (Math.random() < prob) part.emitir("vapor", x, 0.07 + Math.random() * 0.08, 1.2 + Math.random(), V((Math.random() - 0.5) * 0.2, 0.45, 0), 0.16); };
    const fuera = (x: THREE.Vector3) => x.distanceTo(p) > r;
    arden = arden.filter((n) => { if (fuera(donde(n, q))) return true; edad[n] = 0; calor[n] = 0; vapor(q, 0.12); tiznar(n); return false; });
    for (const t of paños) t.arden = t.arden.filter((n) => { if (fuera(enPaño(t, n, q))) return true; t.edad[n] = 0; t.calor[n] = 0; vapor(q, 0.3); return false; });
    for (const o of objetos) { const l = llamas.get(o.id); if (l?.arde && !fuera(o.malla.position)) { l.arde = false; l.calor = 0; l.edad = 0; for (let i = 0; i < 4; i++) vapor(o.malla.position, 1); } }
    if (r > 7) { frente = null; for (let n = 0; n < TOTAL; n++) if (calor[n] && !edad[n]) calor[n] = carbon[n] > 0.3 ? 0 : Math.min(calor[n], 0.4); }
  };

  const llamear = (dt: number) => {
    const q = V(), grande = Math.min(1, total / 260), a = () => Math.random() - 0.5;
    const una = (p: THREE.Vector3, I: number, k = 1) => {
      const t = (0.045 + 0.055 * Math.random() + 0.2 * grande * Math.random() ** 0.7) * (0.35 + 0.65 * I) * k;
      part.emitir("llama", p, t, 0.35 + Math.random() * 0.4 + grande * 0.25, V(a() * 0.12, 0.22 + 0.5 * grande, a() * 0.05));
      if (Math.random() < 0.05 + 0.1 * grande) part.emitir("humo", p.clone().add(V(0, t * 2, 0)), 0.05 + 0.13 * grande + 0.05 * Math.random(), 2.2 + Math.random() * 2, V(a() * 0.2, 0.5 + 0.35 * grande, a() * 0.1), 0.07 + 0.14 * grande);
      if (Math.random() < 0.035 * (1 + 2 * grande)) part.emitir("chispa", p, 0.007 + Math.random() * 0.006, 0.7 + Math.random(), V(a() * 0.6, 0.9 + Math.random() * 0.8, a() * 0.3));
    };
    emision += dt * Math.min(420, 14 + arden.length * 2.2) * (arden.length ? 1 : 0);
    for (; emision > 1; emision--) {
      const n = arden[Math.floor(Math.random() * arden.length)], I = Math.min(1, edad[n] / 1.6) * Math.min(1, carga[n] * 5);
      if (Math.random() < I + 0.25) una(donde(n, q).add(V(a() * C, 0.005, a() * C)), I);
    }
    for (const t of paños) for (const n of t.arden) if (Math.random() < dt * 7) una(enPaño(t, n, q).add(V(a() * 0.05, 0, 0.03)), Math.min(1, t.edad[n]), 1.25);
    // Con muchos objetos prendidos, menos llamas por cada uno.
    const prendidos = objetos.reduce((s, o) => s + (llamas.get(o.id)?.arde ? 1 : 0), 0), rinde = 26 * Math.min(1, 14 / Math.max(1, prendidos)) ** 0.8;
    for (const o of objetos) { const l = llamas.get(o.id); if (l?.arde) for (let v = dt * rinde; v > Math.random(); v--) una(q.copy(o.malla.position).add(V(a() * o.radio * 1.1, a() * o.radio * 0.7, a() * o.radio * 0.8 + 0.02)), Math.min(1, l.edad / 1.5) * Math.min(1, l.resta * 6), 1 + o.radio); }
    if (Math.random() < dt * (1.5 + 14 * grande)) chispazo(0.3 + 0.7 * grande);
  };

  const subir = () => {
    sucio = false;
    for (const n of inflamables) { const o = n * 4; datos[o] = 255 * Math.max(carbon[n], calor[n] > 0.12 ? Math.min(0.62, calor[n] * 0.62) : 0); datos[o + 1] = 255 * (edad[n] > 0 && carga[n] > 0 ? 1 : calor[n] > 0.25 && calor[n] < 1 && brasaEn === n ? 0.6 : 0); }
    for (let n = 0; n < TOTAL; n++) if (tizne[n] && !dura[n]) datos[n * 4 + 2] = 255 * tizne[n]; else if (!dura[n]) datos[n * 4 + 2] = 0;
    tex.needsUpdate = true;
    for (const t of paños) {
      const d = t.tex.image.data as Uint8Array;
      for (let n = 0; n < t.carbon.length; n++) { d[n * 4] = 255 * Math.max(t.carbon[n], Math.min(0.5, t.calor[n] * 0.5)); d[n * 4 + 1] = t.edad[n] > 0 && t.carga[n] > 0 ? 255 : 0; }
      t.tex.needsUpdate = true;
    }
    for (const o of objetos) { const l = llamas.get(o.id), m = o.mat.propios; if (o.dura) { m.carbon.value = l ? Math.min(1, Math.max(l.calor < 1 && !l.arde && l.resta === 1 ? l.calor * 0.35 : 0, (1 - l.resta) * 1.25 + (l.resta < 1 || l.arde ? 0.25 : 0))) : 0; m.ascua.value = l?.arde ? 1 : 0; } }
  };
  let brasaEn = -1;

  const contar = () => {
    let t = 0, w = 0; const s = V(), q = V();
    for (let i = 0; i < arden.length; i += 1 + Math.floor(arden.length / 200)) { s.add(donde(arden[i], q)); w++; }
    t = arden.length;
    for (const p of paños) for (const n of p.arden) { t += 1.4; s.add(enPaño(p, n, q)); w++; }
    for (const o of objetos) if (llamas.get(o.id)?.arde) { t += 7; s.addScaledVector(o.malla.position, 3); w += 3; }
    total = t;
    if (w) centro.lerp(s.divideScalar(w).add(V(0, 0.22, 0.12)), total < 12 ? 1 : 0.12);
  };

  return {
    /** Avanza el fuego. Devuelve si hay algo prendido, humo en el aire o por apagarse. */
    paso(dt: number) {
      if (total > 0 || frente) {
        resto = Math.min(resto + dt, 0.2);
        while (resto >= PASO) { resto -= PASO; avanzar(); }
        if (frente) { frente.r += dt * 3.2; apagarCerca(); sucio = true; }
        contar();
        if (total > 0) llamear(dt);
      }
      const f = u.fogata.value, luz = Math.min(1.5, (total / 110) ** 0.7) * (0.85 + 0.15 * Math.sin(u.hora.value * 13) * Math.sin(u.hora.value * 7.3));
      f.set(centro.x, centro.y, centro.z, f.w + (luz - f.w) * Math.min(1, dt * 7));
      const b = u.bruma, meta = Math.min(1, total / 700);
      b.value += (meta - b.value) * Math.min(1, dt * (meta > b.value ? 0.35 : 0.22));
      if (total <= 0 && b.value < 0.004) b.value = 0;
      if (total <= 0 && f.w < 0.004) f.w = 0;
      rugido(total > 0 ? 0.03 + 0.3 * Math.min(1, total / 500) : 0);
      if (sucio) subir();
      return total > 0 || !!frente || b.value > 0 || f.w > 0;
    },
    /** La brasa del porro apoyada en `p`. Devuelve si está quemando algo. */
    apoyar(p: THREE.Vector3, dt: number, debajo: Quemable | null, mueble = false) {
      brasaEn = -1;
      let toca = false;
      const humito = () => { if (Math.random() < dt * 5) part.emitir("humo", p, 0.018, 1.6 + Math.random(), V((Math.random() - 0.5) * 0.06, 0.28, 0), 0.05); };
      if (debajo) { const l = llama(debajo); if (!l.arde && l.resta > 0) { calentarObjeto(debajo, dt * 0.24); humito(); toca = true; } }
      else if (Math.hypot(p.x - CENICERO.x, p.z - CENICERO.z) > CENICERO.r + 0.012 || p.y > 0.12) {
        // Contra un mueble, lo que se quema es la tabla que tiene atrás.
        const q = mueble ? V(p.x, p.y, p.z - 0.05) : V(p.x, p.y - 0.018, p.z);
        let n = en(q);
        if (mueble) { n = -1; let d = 0.075; cerca(q, 0.075, (m, e) => { if (dura[m] && e < d) { d = e; n = m; } }); }
        if (n >= 0 && dura[n] && carga[n] > 0 && !edad[n] && (mueble || p.y > 0.12 || p.y < 0.075)) { calentar(n, dt * 0.21); if (edad[n] > 0) cerca(p, 0.05, (m) => { if (m !== n) calentar(m, 0.45); }); brasaEn = n; sucio = true; humito(); toca = true; }
      }
      if (Math.abs(p.z - VENTANA.z) < 0.11 && p.y > 0.1) for (const t of paños) { let mejor = -1, d = 0.075; for (let n = 0; n < TELA.a * TELA.b; n++) { const e = enPaño(t, n).distanceTo(p); if (e < d) { d = e; mejor = n; } } if (mejor >= 0 && t.carga[mejor] > 0 && !t.edad[mejor]) { calentarPaño(t, mejor, dt * 0.4); sucio = true; humito(); toca = true; } }
      if (toca && total <= 0) contar();
      return toca;
    },
    /** Devuelve si había algo para apagar. */
    apagar(p: THREE.Vector3) { if (total <= 0 || frente) return false; frente = { p: p.clone(), r: 0.05 }; chistido(); return true; },
    limpiar() {
      arden = []; frente = null; total = 0; calor.fill(0); carbon.fill(0); tizne.fill(0); edad.fill(0); carga.set(dura.map((d) => (d ? 1 : 0)));
      for (const t of paños) { t.arden = []; t.calor.fill(0); t.carbon.fill(0); t.edad.fill(0); t.carga.fill(1); }
      llamas.clear(); sucio = true;
    },
    hay: () => total > 0,
    /** Por dónde anda, más o menos. */
    centro: () => centro,
    /** Qué parte de la tela de las cortinas se quemó, de 0 a 1. */
    cortinas: () => paños.reduce((s, t) => s + t.carbon.reduce((x, c) => x + (c > 0.9 ? 1 : 0), 0) / t.carbon.length, 0) / paños.length,
    total: () => total,
    danio: () => inflamables.some((n) => carbon[n] > 0.1) || paños.some((t) => t.carbon.some((c) => c > 0.1)) || [...llamas.values()].some((l) => l.resta < 1),
    agujero: (c: number, a: number, b: number) => paños[c].carbon[Math.round(limitar(a, 0, 1) * (TELA.a - 1)) + Math.round(limitar(b, 0, 1) * (TELA.b - 1)) * TELA.a] > 0.93,
    guardar() {
      const cifras = (xs: Iterable<number>) => Array.from(xs, (x) => Math.round(limitar(x, 0, 1) * 9)).join("").replace(/(\d)\1{3,}/g, (s, c) => `${c}x${s.length}.`);
      return { s: cifras(inflamables.map((n) => carbon[n])), t: paños.map((t) => cifras(t.carbon)), o: Object.fromEntries([...llamas].filter(([, l]) => l.resta < 1).map(([k, l]) => [k, +l.resta.toFixed(2)])) };
    },
    recuperar(d: { s?: string; t?: string[]; o?: Record<string, number> } | undefined) {
      if (!d) return;
      const leer = (s = "") => [...s.replace(/(\d)x(\d+)\./g, (_, c, n) => c.repeat(Math.min(+n, 20000)))].map((c) => +c / 9);
      const s = leer(d.s);
      if (s.length === inflamables.length) inflamables.forEach((n, i) => { if (s[i] > 0.05) { carbon[n] = s[i]; carga[n] = Math.max(0, 1 - s[i]); if (s[i] > 0.6) tiznar(n); } });
      d.t?.forEach((x, k) => { const c = leer(x); if (paños[k] && c.length === paños[k].carbon.length) c.forEach((v, n) => { paños[k].carbon[n] = v; paños[k].carga[n] = 1 - v; }); });
      for (const [k, v] of Object.entries(d.o ?? {})) if (Number.isFinite(v)) llamas.set(k, { calor: 0, arde: false, resta: limitar(v, 0, 1), edad: 0 });
      sucio = true;
    },
  };
}
export type Fuego = ReturnType<typeof crearFuego>;

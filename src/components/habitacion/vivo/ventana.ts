import * as THREE from "three";
import { VENTANA, VIDRIOS } from "./medidas.js";
import { juntar, pintar } from "./piezas";
import { crearMaterial, type Uniformes } from "./sombreado";

const h = (n: number) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };

/** Los seis vidrios. Sanos no se ven; rajados muestran las líneas, y rotos quedan las puntas agarradas al marco. */
export function crearVidrios(u: Uniformes, nuevoId: () => number) {
  const { ancho, abajo, medio, arriba } = VIDRIOS, escena = new THREE.Group(), Z = 0.012;
  const vidrios = [0, 1, 2, 3, 4, 5].map((i) => {
    const col = i % 3, x0 = VENTANA.x - ancho / 2 + (col * ancho) / 3 + 0.03, [y0, y1] = i < 3 ? [abajo + 0.04, medio - 0.013] : [medio + 0.013, arriba - 0.04];
    const mat = crearMaterial(u, nuevoId(), {}), malla = new THREE.Mesh(new THREE.BufferGeometry(), mat.solido);
    malla.visible = false;
    escena.add(malla);
    return { x0, x1: x0 + ancho / 3 - 0.06, y0, y1, estado: 0, golpe: [0, 0], malla, mat };
  });
  type Vidrio = (typeof vidrios)[number];
  const armar = (v: Vidrio) => {
    v.malla.visible = v.estado > 0;
    if (!v.estado) return;
    const partes: THREE.BufferGeometry[] = [], [gx, gy] = v.golpe, s = gx * 13 + gy * 7;
    const linea = (a: number[], b: number[], w: number, c: string) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L > 0.002) partes.push(pintar(new THREE.PlaneGeometry(L, w).rotateZ(Math.atan2(b[1] - a[1], b[0] - a[0])).translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Z), c)); };
    const dentro = (x: number, y: number) => [Math.min(v.x1, Math.max(v.x0, x)), Math.min(v.y1, Math.max(v.y0, y))];
    if (v.estado === 1) {
      for (let i = 0; i < 9; i++) { let p = [gx, gy]; for (let k = 0; k < 5; k++) { const a = i * 0.7 + (h(s + i * 9 + k) - 0.5) * 0.9, q = dentro(p[0] + Math.cos(a) * 0.075, p[1] + Math.sin(a) * 0.075); linea(p, q, 0.006 - k * 0.0008, "#dfe6d8"); p = q; } }
      for (const r of [0.045, 0.1]) for (let i = 0; i < 9; i++) linea(dentro(gx + Math.cos(i * 0.7) * r, gy + Math.sin(i * 0.7) * r), dentro(gx + Math.cos(i * 0.7 + 0.7) * r, gy + Math.sin(i * 0.7 + 0.7) * r), 0.003, "#cfd8cc");
    } else {
      // Puntas a lo largo de todo el borde, mirando hacia el golpe.
      const punta = (a: number[], b: number[], n: number) => {
        const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], d = Math.hypot(gx - m[0], gy - m[1]), l = Math.min(d * 0.8, 0.035 + 0.2 * h(s + n) ** 1.6), t = [m[0] + ((gx - m[0]) / d) * l, m[1] + ((gy - m[1]) / d) * l];
        const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute([a[0], a[1], Z, b[0], b[1], Z, t[0], t[1], Z], 3)); g.computeVertexNormals();
        partes.push(pintar(g, n % 3 ? "#9fb3ab" : "#c3d0c4"));
        linea([a[0] * 0.75 + t[0] * 0.25, a[1] * 0.75 + t[1] * 0.25], [t[0] * 0.8 + b[0] * 0.2, t[1] * 0.8 + b[1] * 0.2], 0.005, "#eef3e4");
      };
      const e = [[v.x0, v.y0], [v.x1, v.y0], [v.x1, v.y1], [v.x0, v.y1]]; let n = 0;
      for (let l = 0; l < 4; l++) { const a = e[l], b = e[(l + 1) % 4], L = Math.hypot(b[0] - a[0], b[1] - a[1]); let t = 0; while (t < 1) { const t2 = Math.min(1, t + (0.06 + 0.1 * h(s + n * 3)) / L); punta([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], [a[0] + (b[0] - a[0]) * t2, a[1] + (b[1] - a[1]) * t2], n++); t = t2; } }
    }
    v.malla.geometry.dispose();
    v.malla.geometry = juntar(partes);
  };
  const en = (x: number, y: number) => vidrios.find((v) => x > v.x0 && x < v.x1 && y > v.y0 && y < v.y1);
  return {
    grupo: escena, piezas: vidrios, en,
    /** Un golpe a esa velocidad. Devuelve cómo quedó el vidrio, o null si no le hizo nada. */
    golpear(x: number, y: number, fuerza: number) {
      const v = en(x, y);
      if (!v || v.estado === 2 || fuerza < 1.6) return null;
      v.estado = fuerza > 3.2 || v.estado === 1 ? 2 : 1;
      v.golpe = [x, y];
      armar(v);
      return v;
    },
    hay: () => vidrios.some((v) => v.estado > 0),
    limpiar() { for (const v of vidrios) { v.estado = 0; armar(v); } },
    guardar: () => vidrios.map((v) => (v.estado ? [v.estado, +v.golpe[0].toFixed(3), +v.golpe[1].toFixed(3)] : 0)),
    recuperar(d: unknown) { if (Array.isArray(d)) d.slice(0, 6).forEach((x, i) => { if (Array.isArray(x) && x.length === 3 && x.every(Number.isFinite) && (x[0] === 1 || x[0] === 2)) { vidrios[i].estado = x[0]; vidrios[i].golpe = [x[1], x[2]]; armar(vidrios[i]); } }); },
  };
}

/** Un rectángulo del cuarto, en puntos de la página. */
export interface Recorte { x: number; y: number; w: number; h: number }

const limitar = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
/** Lo más cerca que se llega pellizcando, y a dónde va el doble toque. */
const CERCA = 3.2, DOBLE = 1.9;

/**
 * Qué parte del cuarto se ve cuando no entra entero, como en el celular parado: se desliza hacia los costados y se pellizca para acercar o alejar.
 * No sabe nada de la página ni de three.js.
 */
export function crearPaseo(x0: number) {
  let Wc = 1, Hc = 1, vw = 1, vh = 1, conDedos = false;
  /** El centro, de 0 a 1 en el cuarto, y el aumento. */
  let cx = x0, cy = 1, z = 1, vx = 0, vy = 0;
  let meta: { x: number; y: number; z: number; lento: number } | null = null;
  const minimo = () => (conDedos ? Math.min(1, vw / Wc) : 1);
  const ajustar = () => {
    z = limitar(z, minimo(), conDedos ? CERCA : 1);
    const w = vw / z / Wc / 2, h = vh / z / Hc / 2;
    cx = w >= 0.5 ? 0.5 : limitar(cx, w, 1 - w);
    cy = h >= 0.5 ? 0.5 : limitar(cy, h, 1 - h);
  };
  return {
    medir(a: number, b: number, c: number, d: number, dedos: boolean) { const antes = vh / z / Hc / 2, abajo = cy >= 1 - antes - 0.001; [Wc, Hc, vw, vh, conDedos] = [a, b, c, d, dedos]; if (abajo) cy = 1; ajustar(); },
    recorte(): Recorte { const w = vw / z, h = vh / z; return { x: Wc * cx - w / 2, y: Hc * cy - h / 2, w, h }; },
    /** Hay algo del cuarto afuera de la pantalla. */
    puede: () => conDedos && (vw / z < Wc - 1 || vh / z < Hc - 1),
    aumento: () => z,
    centro: () => [cx, cy] as const,
    /** El dedo se movió esos puntos de la pantalla: el cuarto va con él. */
    correr(dx: number, dy: number) { meta = null; vx = vy = 0; cx -= dx / z / Wc; cy -= dy / z / Hc; ajustar(); },
    /** Sigue un poco solo, en puntos por segundo. */
    lanzar(a: number, b: number) { vx = limitar(a, -2600, 2600); vy = limitar(b, -2600, 2600); },
    frenar() { vx = vy = 0; meta = null; },
    /** Agranda `veces` sin que se mueva lo que está en ese punto de la pantalla. */
    pellizcar(x: number, y: number, veces: number) {
      meta = null;
      const rx = cx + (x - vw / 2) / z / Wc, ry = cy + (y - vh / 2) / z / Hc;
      z = limitar(z * veces, minimo(), CERCA);
      cx = rx - (x - vw / 2) / z / Wc; cy = ry - (y - vh / 2) / z / Hc;
      ajustar();
    },
    /** Doble toque: se acerca a ese punto, o vuelve al tamaño normal. */
    doble(x: number, y: number) {
      vx = vy = 0;
      meta = Math.abs(z - 1) > 0.05 ? { x: cx, y: 1, z: 1, lento: 0.12 } : { x: cx + (x - vw / 2) / z / Wc, y: cy + (y - vh / 2) / z / Hc, z: DOBLE, lento: 0.12 };
    },
    /** Va despacio hasta ahí. Si alguien toca, se queda donde está. */
    ir(x: number, lento = 0.55) { meta = { x, y: cy, z, lento }; },
    poner(x: number) { cx = x; ajustar(); },
    /** Devuelve si se sigue moviendo. */
    paso(dt: number) {
      if (meta) {
        const k = 1 - Math.exp(-dt / meta.lento), antes = [cx, cy, z];
        z += (meta.z - z) * k; cx += (meta.x - cx) * k; cy += (meta.y - cy) * k;
        ajustar();
        if (Math.abs(cx - antes[0]) + Math.abs(cy - antes[1]) + Math.abs(z - antes[2]) < dt * 0.004) meta = null;
        return true;
      }
      if (!vx && !vy) return false;
      const antes = [cx, cy];
      cx -= (vx * dt) / z / Wc; cy -= (vy * dt) / z / Hc;
      ajustar();
      const freno = Math.exp(-dt * 4.2);
      vx *= freno; vy *= freno;
      if (Math.hypot(vx, vy) < 12 || (cx === antes[0] && cy === antes[1])) vx = vy = 0;
      return true;
    },
  };
}

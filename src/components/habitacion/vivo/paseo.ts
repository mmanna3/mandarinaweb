/** Un rectángulo del cuarto, en puntos de la página. */
export interface Recorte { x: number; y: number; w: number; h: number }

const limitar = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
/** Lo más cerca que se llega pellizcando, y a dónde va el doble toque. */
const CERCA = 3.2, DOBLE = 1.9;
/** Lo más lejos: más chico, el cuarto es una tira perdida en lo negro. Y desde dónde, al soltar, vuelve a llenar la pantalla: casi lleno parece un error. */
const LEJOS = 0.6, CASI = [0.82, 1.12];

/** Los cuadros donde la vista se detiene cuando se ve una parte del cuarto: el rincón de la tele, la ventana con Pochi, la música y la biblioteca. Es el centro, de 0 a 1. */
export const PARADAS = { rincon: 0, ventana: 0.31, musica: 0.607, biblioteca: 1 };
/** La fuerza del imán, hasta dónde llega el envión (segundos) y desde qué velocidad pasa a la que sigue (pantallas por segundo). */
const IMAN = 9, ENVION = 0.16, PASA = 0.6;
/** Cuánto se corre el cuarto cuando se asoma solo (en pantallas) y cuánto tarda en ir y volver (segundos). */
const ASOMA = 0.17, DURA = 1.9;

/**
 * Qué parte del cuarto se ve cuando no entra entero, como en el celular parado: se desliza hacia los costados y se pellizca para acercar o alejar.
 * `inicio`: hacia dónde miraba, de 0 a 1. Al soltar, queda siempre en una de las paradas; de cerca o de lejos se mira libre. No sabe nada de la página ni de three.js.
 */
export function crearPaseo(inicio = 0.5) {
  let Wc = 1, Hc = 1, vw = 1, vh = 1, conDedos = false;
  /** El centro, de 0 a 1 en el cuarto, y el aumento. Las velocidades, en puntos de la pantalla por segundo. */
  let cx = inicio, cy = 1, z = 1, vx = 0, vy = 0;
  let meta: { x: number; y: number; z: number; v: number; fuerza: number } | null = null, asoma: { de: number; lado: number; t: number } | null = null;
  const minimo = () => (conDedos ? Math.min(1, Math.max(LEJOS, vw / Wc)) : 1);
  const ajustar = () => {
    z = limitar(z, minimo(), conDedos ? CERCA : 1);
    const w = vw / z / Wc / 2, h = vh / z / Hc / 2;
    cx = w >= 0.5 ? 0.5 : limitar(cx, w, 1 - w);
    cy = h >= 0.5 ? 0.5 : limitar(cy, h, 1 - h);
  };
  const casi = () => z >= CASI[0] && z <= CASI[1];
  /** Las paradas, si con el tamaño normal se ve menos de medio cuarto. */
  const paradas = () => { const w = vw / Wc / 2; return conDedos && w < 0.25 ? Object.values(PARADAS).map((x) => limitar(x, w, 1 - w)) : []; };
  const cercana = (x: number) => { const p = paradas(); return p.length ? p.reduce((a, b) => (Math.abs(b - x) < Math.abs(a - x) ? b : a)) : x; };
  /** Las paradas que hay a la izquierda y a la derecha. */
  const lados = () => { const p = casi() ? paradas() : []; return [p.some((x) => x < cx - 0.01), p.some((x) => x > cx + 0.01)] as const; };
  return {
    lados,
    /** Se corre apenas hacia donde hay más cuarto, y vuelve: así se ve que sigue. */
    asomar() { const [a, b] = lados(); if (!meta && (a || b)) asoma = { de: cx, lado: b ? 1 : -1, t: 0 }; },
    /** Vuelve de una a donde se empieza a mirar, con el tamaño normal. */
    volver() { meta = asoma = null; vx = vy = 0; z = cy = 1; cx = cercana(0.5); ajustar(); },
    /** Se está moviendo sola: va a una parada o sigue con el envión. */
    anda: () => !!(meta || asoma || vx || vy),
    /** Va a la parada que sigue hacia ese lado. */
    ir(lado: number) { const p = paradas(), x = lado > 0 ? p.find((q) => q > cx + 0.01) : p.findLast((q) => q < cx - 0.01); asoma = null; vx = vy = 0; if (x !== undefined) meta = { x, y: cy, z: 1, v: 0, fuerza: IMAN / 2 }; },
    medir(a: number, b: number, c: number, d: number, dedos: boolean) {
      if (a !== Wc || c !== vw) asoma = null;
      const cambio = a !== Wc || b !== Hc || c !== vw || d !== vh, abajo = cy >= 1 - vh / z / Hc / 2 - 0.001;
      [Wc, Hc, vw, vh, conDedos] = [a, b, c, d, dedos];
      if (abajo) cy = 1;
      if (cambio && !meta && casi()) cx = cercana(cx); // recién entrado, o giraron el teléfono
      ajustar();
    },
    recorte(): Recorte { const w = vw / z, h = vh / z; return { x: Wc * cx - w / 2, y: Hc * cy - h / 2, w, h }; },
    /** Hay algo del cuarto afuera de la pantalla. */
    puede: () => conDedos && (vw / z < Wc - 1 || vh / z < Hc - 1),
    aumento: () => z,
    centro: () => [cx, cy] as const,
    /** El dedo se movió esos puntos de la pantalla: el cuarto va con él. */
    correr(dx: number, dy: number) { meta = asoma = null; vx = vy = 0; cx -= dx / z / Wc; cy -= dy / z / Hc; ajustar(); },
    /** Se apoyó un dedo. Si el cuarto se estaba asomando, vuelve a su lugar. */
    frenar() { vx = vy = 0; meta = asoma && { x: asoma.de, y: cy, z: 1, v: 0, fuerza: IMAN }; asoma = null; },
    /** Agranda `veces` sin que se mueva lo que está en ese punto de la pantalla. */
    pellizcar(x: number, y: number, veces: number) {
      meta = null;
      const rx = cx + (x - vw / 2) / z / Wc, ry = cy + (y - vh / 2) / z / Hc;
      z = limitar(z * veces, minimo(), CERCA);
      cx = rx - (x - vw / 2) / z / Wc; cy = ry - (y - vh / 2) / z / Hc;
      ajustar();
    },
    /** Se levantaron los dedos, que venían a esa velocidad. Va a la parada más cercana, o a la que sigue si traía envión; y si casi llena la pantalla, la llena. De cerca o de lejos, sigue un poco y se frena. */
    soltar(a = 0, b = 0) {
      if (!conDedos) return;
      [a, b] = [limitar(a, -2600, 2600), limitar(b, -2600, 2600)];
      if (!casi()) { [vx, vy] = [a, b]; return; }
      const p = paradas(), v = -a / z / Wc;
      let x = cercana(cx + v * ENVION);
      if (Math.abs(a) > PASA * vw && (x - cx) * v <= 0) x = (v > 0 ? p.find((q) => q > cx + 0.001) : p.findLast((q) => q < cx - 0.001)) ?? x;
      if (!p.length && Math.abs(z - 1) < 0.001) { [vx, vy] = [a, b]; return; }
      if (Math.abs(x - cx) < 0.0005 && Math.abs(z - 1) < 0.001) return;
      vx = vy = 0;
      meta = { x, y: cy, z: 1, v, fuerza: IMAN };
    },
    /** Doble toque: se acerca a ese punto, o vuelve al tamaño normal. */
    doble(x: number, y: number) {
      vx = vy = 0;
      meta = Math.abs(z - 1) > 0.05 ? { x: cercana(cx), y: 1, z: 1, v: 0, fuerza: IMAN } : { x: cx + (x - vw / 2) / z / Wc, y: cy + (y - vh / 2) / z / Hc, z: DOBLE, v: 0, fuerza: IMAN };
    },
    /** Devuelve si se sigue moviendo. */
    paso(dt: number) {
      if (asoma) {
        const k = Math.min(1, (asoma.t += dt / DURA)), { de, lado } = asoma;
        cx = de + (lado * ASOMA * vw * Math.sin(Math.PI * k) ** 2) / Wc;
        if (k === 1) { cx = de; asoma = null; }
        ajustar();
        return true;
      }
      if (meta) {
        // Un resorte que no rebota: toma la velocidad que traía el dedo y llega frenando.
        const { fuerza: w } = meta, e = Math.exp(-w * dt), k = 1 - Math.exp(-w * dt), d = cx - meta.x, c = meta.v + w * d;
        cx = meta.x + (d + c * dt) * e;
        meta.v = (meta.v - w * c * dt) * e;
        z += (meta.z - z) * k; cy += (meta.y - cy) * k;
        ajustar();
        const x = limitar(meta.x, vw / z / Wc / 2, Math.max(vw / z / Wc / 2, 1 - vw / z / Wc / 2));
        if (Math.abs(cx - x) * Wc < 0.3 && Math.abs(meta.v) * Wc < 6 && Math.abs(z - meta.z) < 0.001) { cx = x; z = meta.z; ajustar(); meta = null; }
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

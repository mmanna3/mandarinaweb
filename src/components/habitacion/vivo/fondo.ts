import { DETALLE, FRASCOS, TOCADISCOS } from "./medidas.js";

/** Las tres luces con las que está pintado el cuarto: la lámpara prendida, la noche, y la lámpara apagada de día. */
const LUCES = ["dia", "noche", "claro"] as const;
type Luz = (typeof LUCES)[number];

/** Lo que además está pintado más grande, para mirarlo de cerca: qué parte del cuarto es (x, y, ancho, alto), y cuánto se funde cada borde con lo de atrás. */
const CERCA = [
  { nombre: "detalle", lugar: DETALLE, funde: null },
  { nombre: "tocadiscos", lugar: TOCADISCOS.vista, funde: [0.05, 0.05] },
  ...FRASCOS.map((f) => ({ nombre: `frasco-${f.cepa}`, lugar: f.vista, funde: [0.09, 0.06] })),
];
/** Lo que mide la imagen del cuarto entero. */
const ANCHO = 2560;

/** Qué luces hacen falta: con una tapando del todo a las otras, alcanza con esa. `noche` y `claro` son lo que se ve de cada una, de 0 a 1. */
export const lucesQueSeVen = (noche: number, claro: number): Luz[] => LUCES.filter((l) => (l === "dia" ? noche < 1 : l === "noche" ? noche > 0 && claro < 1 : noche > 0 && claro > 0));

export interface Mirada { /** Lo que se ve, en fracciones del cuarto. */ x: number; y: number; w: number; h: number; noche: number; claro: number; brillo: number; tapada: number; cerca: boolean; /** La luz de la canción (ver ambientes.ts). */ tono: number[]; aire: number[] }

/**
 * El fondo pintado del cuarto, en un lienzo que mide lo que la pantalla. Con las imágenes puestas en la página, en el celular (donde el cuarto mide
 * casi cuatro pantallas) Safari guardaba el cuarto entero ya dibujado, más una copia de cada imagen. Acá hay una sola, la de la luz que hay.
 */
export function crearFondo(lienzo: HTMLCanvasElement, alLlegar: () => unknown) {
  const g = lienzo.getContext("2d", { alpha: false })!;
  type Dibujo = ImageBitmap | HTMLCanvasElement;
  /** Las que están listas para dibujar. Bajadas están todas, pero abierta cada una pesa 14 MB. */
  const abiertas = new Map<string, Dibujo | null>(), bajadas = new Map<string, Promise<Blob>>();
  let vivo = true, estira = 1, firma = "", pinturas = 0, parte: [number, number, number, number] = [0, 0, 1, 1];
  const bajar = (n: string) => {
    if (!bajadas.has(n)) bajadas.set(n, fetch(`/habitacion/${n}.webp`).then((r) => { if (!r.ok) throw new Error(`No se pudo cargar ${n}`); return r.blob(); }));
    return bajadas.get(n)!;
  };
  /** Le borronea los bordes, para que no se note dónde empieza. */
  const fundir = (b: ImageBitmap, [fx, fy]: number[]) => {
    const c = document.createElement("canvas"), k = c.getContext("2d")!;
    c.width = b.width; c.height = b.height;
    k.drawImage(b, 0, 0);
    b.close();
    k.globalCompositeOperation = "destination-in";
    for (const [f, x, y] of [[fx, c.width, 0], [fy, 0, c.height]]) {
      const d = k.createLinearGradient(0, 0, x, y);
      for (const [p, a] of [[0, 0], [f, 1], [1 - f, 1], [1, 0]]) d.addColorStop(p, `rgba(0,0,0,${a})`);
      k.fillStyle = d;
      k.fillRect(0, 0, c.width, c.height);
    }
    return c;
  };
  const pedidas = new Map<string, Promise<void>>();
  const abrir = (n: string, funde: number[] | null = null) => {
    if (!pedidas.has(n)) pedidas.set(n, bajar(n).then(createImageBitmap).then((b) => (funde ? fundir(b, funde) : b), () => { bajadas.delete(n); return null; }).then((d) => { if (vivo && pedidas.has(n)) { const antes = abiertas.get(n); if (antes) cerrar(antes); abiertas.set(n, d); firma = ""; alLlegar(); } else if (d) cerrar(d); }));
    return pedidas.get(n)!;
  };
  const cerrar = (d: Dibujo) => { if ("close" in d) d.close(); else d.width = d.height = 0; };
  const soltar = (n: string) => { const d = abiertas.get(n); if (d) cerrar(d); abiertas.delete(n); pedidas.delete(n); };

  return {
    lienzo,
    /** La primera, con la lámpara prendida. Sin ella no hay cuarto. */
    async empezar() { await abrir("dia"); if (!abiertas.get("dia")) throw new Error("No se pudo cargar el fondo"); },
    /** Si ya se puede prender o apagar la lámpara sin que falte nada. */
    listas(claro: number) { const l = ["dia", ...lucesQueSeVen(1, claro)]; for (const n of l) void abrir(n); return l.every((n) => abiertas.has(n)); },
    /** Si está abierto lo que hace falta para esa luz. Lo que falta se abre, y avisa al llegar. */
    abierto(noche: number, claro: number) { const l = lucesQueSeVen(noche, claro); for (const n of l) void abrir(n); return l.every((n) => abiertas.has(n)); },
    /** Lo tapa otra cosa: en el lienzo queda lo último, y las imágenes se cierran. */
    descansar() { for (const n of [...pedidas.keys()]) soltar(n); },
    /** Cuántas veces cambió, y qué parte del lienzo es la pantalla (x, y, ancho, alto, en fracciones). */
    pinturas: () => pinturas,
    parte: () => parte,
    /** Las baja sin abrirlas, para que al apagar la lámpara ya estén. */
    adelantar: () => { for (const l of LUCES) bajar(l).catch(() => bajadas.delete(l)); },
    /** `puntos`: los de la pantalla por cada punto de la página. `entero`: lo que mide el cuarto a lo ancho. Un punto del lienzo por cada uno de la imagen: ni se pierde nada ni se guarda de más. */
    medir(entero: number, vw: number, vh: number, puntos: number) {
      const d = Math.min(puntos, Math.max(ANCHO / entero, 2)), w = Math.ceil(vw * d) + 1, h = Math.ceil(vh * d) + 1;
      if (lienzo.width !== w || lienzo.height !== h) {
        lienzo.width = w; lienzo.height = h; firma = "";
        // En la página mide un punto de la pantalla por cada uno suyo, y se lo estira al dibujarlo: así Safari guarda eso y no el tamaño estirado, que es el doble.
        Object.assign(lienzo.style, { width: `${w / puntos}px`, height: `${h / puntos}px` });
        estira = puntos;
      }
      return d;
    },
    /** Pinta lo que se ve, si cambió algo. `movido`: se está moviendo la luz, así que todavía no se suelta ninguna imagen. */
    pintar({ x, y, w, h, noche, claro, brillo, tapada, cerca, tono, aire }: Mirada, [Wc, Hc]: number[], d: number, vw: number, movido: boolean) {
      const queda = lucesQueSeVen(noche, claro);
      for (const l of queda) if (!abiertas.has(l)) void abrir(l);
      const lupas = cerca ? CERCA.filter(({ lugar: [a, b, c, e] }) => a < x + w && a + c > x && b < y + h && b + e > y) : [];
      for (const { nombre, funde } of lupas) for (const l of queda) if (!abiertas.has(`${nombre}-${l}`)) void abrir(`${nombre}-${l}`, funde);
      if (!movido) for (const n of [...abiertas.keys()]) if (!queda.some((l) => n === l || lupas.some((c) => n === `${c.nombre}-${l}`))) soltar(n);

      // Al pasar la vista de un punto entero a otro no se borronea nada: lo que sobra se corre con la página.
      const k = (d * vw) / (w * Wc), ox = Math.floor(x * Wc * k), oy = Math.floor(y * Hc * k);
      const ahora = [ox, oy, k, noche, claro, noche * claro > 0 ? brillo : 0, noche ? tapada : 0, lupas.length, tono, aire].join();
      if (ahora === firma) return;
      if (queda.some((l) => !abiertas.has(l))) return; // está abriendo: mientras tanto queda lo que había
      firma = ahora; pinturas++;
      parte = [(x * Wc * k - ox) / lienzo.width, (y * Hc * k - oy) / lienzo.height, (d * vw) / lienzo.width, (h * Hc * k) / lienzo.height];
      lienzo.style.transform = `translate(${ox / k}px, ${oy / k}px) scale(${estira / k})`;
      g.imageSmoothingQuality = "high";
      const poner = (l: Luz, k2 = g) => {
        const de = (n: string, [a, b, c, e]: readonly number[]) => { const i = abiertas.get(n); if (i) k2.drawImage(i, a * Wc * k - ox, b * Hc * k - oy, c * Wc * k, e * Hc * k); };
        de(l, [0, 0, 1, 1]);
        for (const c of lupas) de(`${c.nombre}-${l}`, c.lugar);
      };
      if (noche < 1) poner("dia");
      // Encima, la otra luz, con lo que se la ve y cuánto alumbra. Si alumbra más o menos que lo pintado, se arma aparte.
      const encima = (l: Luz, seVe: number, alumbra: number) => {
        if (seVe <= 0 || !abiertas.get(l)) return;
        if (Math.abs(alumbra - 1) < 0.002) { g.globalAlpha = seVe; poner(l); g.globalAlpha = 1; return; }
        const c = document.createElement("canvas"), a = c.getContext("2d", { alpha: false })!, copia = () => a.drawImage(c, 0, 0);
        c.width = lienzo.width; c.height = lienzo.height;
        a.imageSmoothingQuality = "high";
        poner(l, a);
        if (alumbra < 1) { a.globalAlpha = 1 - alumbra; a.fillRect(0, 0, c.width, c.height); }
        else { a.globalCompositeOperation = "lighter"; a.globalAlpha = Math.min(1, alumbra - 1); copia(); }
        g.globalAlpha = seVe; g.drawImage(c, 0, 0); g.globalAlpha = 1;
        c.width = c.height = 0;
      };
      if (claro < 1 || !abiertas.get("claro")) encima("noche", noche, 1 - 0.32 * tapada);
      encima("claro", noche * claro, brillo * (1 - 0.4 * tapada));
      // El color de la canción: la misma cuenta que la de los objetos, en `crearComposicion`.
      const pintarTodo = (modo: GlobalCompositeOperation, c: number[], nada: number) => {
        if (c.every((x) => x === nada)) return;
        g.globalCompositeOperation = modo; g.fillStyle = `rgb(${c.map((x) => (x * 255).toFixed(1)).join(" ")})`; g.fillRect(0, 0, lienzo.width, lienzo.height);
        g.globalCompositeOperation = "source-over";
      };
      pintarTodo("multiply", tono, 1);
      pintarTodo("lighter", aire, 0);
    },
    destruir() { vivo = false; for (const n of [...pedidas.keys()]) soltar(n); lienzo.width = lienzo.height = 0; },
  };
}
export type Fondo = ReturnType<typeof crearFondo>;

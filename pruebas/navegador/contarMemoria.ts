import type { Page } from "@playwright/test";

/** Memoria de la placa de video que pidió la página, en MB. `pico`: lo más que llegó a tener desde la última vez que se miró. */
export interface Placa { ahora: number; pico: number; /** Lo más pesado, para saber dónde buscar. */ pesan: string[] }
declare global { interface Window { placa: { mirar(): Placa } } }

/**
 * Cuenta cada textura, cada superficie de dibujo y cada malla que se le pide a WebGL, y las resta cuando se sueltan.
 * Es una cuenta, no una medición: da lo mismo en cualquier máquina y sin importar lo cargada que esté. No incluye las capas de la página.
 */
export const contarPlaca = (page: Page) => page.addInitScript(() => {
  const G = WebGL2RenderingContext.prototype as unknown as Record<string, (...a: any[]) => any>;
  /** Bytes por punto de los formatos que se usan. Uno que falte se cuenta como 4. */
  const PUNTO: Record<number, number> = { 0x8229: 1, 0x822b: 2, 0x8d62: 2, 0x81a5: 2, 0x8051: 3, 0x881a: 8, 0x8814: 16 };
  type Cosa = { partes: Map<string, number>; que: string };
  const porPlaca = new Map<WebGL2RenderingContext, Map<object, Cosa>>();
  let ahora = 0, pico = 0;
  const cosasDe = (g: WebGL2RenderingContext) => {
    let m = porPlaca.get(g);
    if (!m) {
      porPlaca.set(g, m = new Map());
      // Al perder la placa se suelta todo junto.
      const soltar = () => { for (const o of [...(porPlaca.get(g)?.keys() ?? [])]) sacar(g, o); };
      g.canvas.addEventListener("webglcontextlost", soltar);
    }
    return m;
  };
  const sacar = (g: WebGL2RenderingContext, o: object) => { const c = porPlaca.get(g)?.get(o); if (!c) return; for (const b of c.partes.values()) ahora -= b; porPlaca.get(g)!.delete(o); };
  const poner = (g: WebGL2RenderingContext, o: object | null, parte: string, bytes: number, que: string) => {
    if (!o) return;
    const m = cosasDe(g), c = m.get(o) ?? { partes: new Map(), que };
    ahora += bytes - (c.partes.get(parte) ?? 0);
    c.partes.set(parte, bytes); c.que = que; m.set(o, c);
    pico = Math.max(pico, ahora);
  };
  const despues = (n: string, f: (g: WebGL2RenderingContext, a: any[]) => void) => { const o = G[n]; G[n] = function (this: WebGL2RenderingContext, ...a: any[]) { const x = o.apply(this, a); f(this, a); return x; }; };
  const cubo = (t: number) => t >= 0x8515 && t <= 0x851a, textura = (g: WebGL2RenderingContext, t: number) => g.getParameter(t === 0x0de1 ? 0x8069 : t === 0x806f ? 0x806a : t === 0x8c1a ? 0x8c1d : 0x8514);
  const punto = (f: number) => PUNTO[f] ?? 4;
  despues("texStorage2D", (g, [t, n, f, w, h]) => { let s = 0; for (let i = 0; i < n; i++) s += Math.max(1, w >> i) * Math.max(1, h >> i); poner(g, textura(g, t), "todo", s * punto(f) * (t === 0x8513 ? 6 : 1), `textura ${w}×${h}`); });
  despues("texImage2D", (g, a) => { const [w, h] = a.length > 6 ? [a[3], a[4]] : [a[5].width, a[5].height]; poner(g, textura(g, a[0]), `${cubo(a[0]) ? a[0] : ""}/${a[1]}`, w * h * punto(a[2]), `textura ${w}×${h}`); });
  despues("texStorage3D", (g, [t, , f, w, h, d]) => poner(g, textura(g, t), "todo", w * h * d * punto(f), `textura ${w}×${h}×${d}`));
  despues("renderbufferStorage", (g, [, f, w, h]) => poner(g, g.getParameter(0x8ca7), "todo", w * h * punto(f), `superficie ${w}×${h}`));
  despues("renderbufferStorageMultisample", (g, [, m, f, w, h]) => poner(g, g.getParameter(0x8ca7), "todo", w * h * punto(f) * Math.max(1, m), `superficie ${w}×${h}, ${m} muestras`));
  despues("bufferData", (g, [t, d]) => poner(g, g.getParameter(t === 0x8893 ? 0x8895 : 0x8894), "todo", typeof d === "number" ? d : d?.byteLength ?? 0, "malla"));
  for (const n of ["deleteTexture", "deleteRenderbuffer", "deleteBuffer"]) despues(n, (g, [o]) => { if (o) sacar(g, o); });
  const mb = (n: number) => +(n / 1e6).toFixed(1);
  window.placa = { mirar: () => {
    const pesan = [...porPlaca.values()].flatMap((m) => [...m.values()]).map((c) => ({ que: c.que, b: [...c.partes.values()].reduce((s, x) => s + x, 0) })).sort((a, b) => b.b - a.b).slice(0, 8).map((x) => `${mb(x.b)} MB: ${x.que}`);
    const p = { ahora: mb(ahora), pico: mb(pico), pesan };
    pico = ahora;
    return p;
  } };
});

import { describe, expect, test } from "vitest";
import { crearPaseo, PARADAS } from "../../src/components/habitacion/vivo/paseo";

/** Un iPhone parado: del cuarto, que mide 1244 × 700, entran 390 de ancho. */
const parado = () => { const p = crearPaseo(); p.medir(1244, 700, 390, 700, true); return p; };
const seguir = (p: ReturnType<typeof crearPaseo>) => { let n = 0; while (p.paso(1 / 60)) if (++n > 600) break; return n; };

describe("la ventana al cuarto con el celular parado", () => {
  test("ocupa todo el alto y no se pasa de los costados", () => {
    const p = parado();
    expect(p.recorte()).toMatchObject({ y: 0, w: 390, h: 700 });
    p.correr(9999, 0);
    expect(p.recorte().x).toBeCloseTo(0);
    p.correr(-9999, 0);
    expect(p.recorte().x).toBeCloseTo(1244 - 390);
  });

  test("vuelve de una a donde se empieza, aunque esté lejos, acercado y andando", () => {
    const p = parado(), antes = p.recorte();
    p.correr(-9999, 0); p.pellizcar(100, 100, 2); p.ir(-1);
    expect(p.anda()).toBe(true);
    p.volver();
    expect(p.anda()).toBe(false);
    expect(p.recorte()).toEqual(antes);
  });

  test("se asoma hacia donde hay más y vuelve; un dedo lo corta sin dejarlo corrido", () => {
    const p = parado(), antes = p.recorte().x;
    p.asomar();
    for (let i = 0; i < 57; i++) p.paso(1 / 60);
    expect(p.recorte().x).toBeGreaterThan(antes + 50);
    p.frenar();
    seguir(p);
    expect(p.recorte().x).toBeCloseTo(antes, 0);
    p.asomar();
    seguir(p);
    expect(p.recorte().x).toBeCloseTo(antes);
  });

  test("las flechitas llevan a la parada de al lado, y en la punta no hay más", () => {
    const p = parado();
    expect(p.lados()).toEqual([true, true]);
    p.ir(1);
    seguir(p);
    expect(p.recorte().x).toBeCloseTo(1244 - 390, 0);
    expect(p.lados()).toEqual([true, false]);
  });

  test("el cuarto va con el dedo, también de cerca", () => {
    const p = parado(), antes = p.recorte().x;
    p.correr(-50, 0);
    expect(p.recorte().x).toBeCloseTo(antes + 50);
    p.pellizcar(195, 350, 2);
    const cerca = p.recorte().x;
    p.correr(-50, 0);
    expect(p.recorte().x).toBeCloseTo(cerca + 25);
  });

  test("al pellizcar, lo que está entre los dedos queda en su lugar", () => {
    const p = parado(), en = () => { const r = p.recorte(); return [r.x + (r.w * 120) / 390, r.y + (r.h * 300) / 700]; }, antes = en();
    p.pellizcar(120, 300, 1.8);
    expect(p.aumento()).toBeCloseTo(1.8);
    en().forEach((n, i) => expect(n).toBeCloseTo(antes[i]));
  });

  test("alejando se ve más cuarto, centrado, sin que quede chiquito", () => {
    const p = parado();
    p.correr(9999, 0);
    p.pellizcar(100, 100, 0.01);
    const r = p.recorte();
    expect(p.aumento()).toBeCloseTo(0.6);
    expect(r.w).toBeCloseTo(650);
    expect(r.x).toBeCloseTo(0);
    expect(r.y + r.h / 2).toBeCloseTo(350);
  });

  test("al soltar casi lleno se acomoda y no quedan franjas; más lejos o más cerca se queda", () => {
    const soltar = (veces: number) => { const p = parado(); p.pellizcar(195, 350, veces); p.soltar(); seguir(p); return p; };
    for (const casi of [0.85, 0.97, 1.08]) { const p = soltar(casi); expect(p.aumento()).toBe(1); expect(p.recorte()).toMatchObject({ y: 0, h: 700 }); }
    expect(soltar(0.7).aumento()).toBeCloseTo(0.7);
    expect(soltar(1.5).aumento()).toBeCloseTo(1.5);
  });

  const RINCON = 390 / 1244 / 2, BIBLIOTECA = 1 - RINCON;
  test("se entra por la música, y al soltar queda siempre en una de las cuatro paradas", () => {
    const p = parado(), va = (dx: number, vx = 0) => { p.correr(dx, 0); p.soltar(vx); expect(seguir(p)).toBeLessThan(120); return p.centro()[0]; };
    expect(p.centro()[0]).toBeCloseTo(PARADAS.musica);
    expect(va(-60)).toBeCloseTo(PARADAS.musica); // corto y despacio: vuelve
    expect(va(-200)).toBeCloseTo(BIBLIOTECA);
    expect(va(30, 700)).toBeCloseTo(PARADAS.musica); // corto con envión: pasa a la que sigue
    expect(va(30, 700)).toBeCloseTo(PARADAS.ventana);
    expect(va(30, 700)).toBeCloseTo(RINCON);
    expect(va(30, 700)).toBeCloseTo(RINCON); // no hay más
    expect(va(-30, -700)).toBeCloseTo(PARADAS.ventana);
  });

  test("llega a la parada frenando, sin pasarse ni pegar saltos", () => {
    const p = parado();
    p.correr(-100, 0);
    p.soltar(-900);
    let antes = p.centro()[0], paso = Infinity;
    for (let i = 0; i < 300 && p.paso(1 / 60); i++) { const c = p.centro()[0]; expect(c).toBeGreaterThanOrEqual(antes - 1e-9); expect(c).toBeLessThanOrEqual(BIBLIOTECA + 1e-9); if (i > 20) expect(c - antes).toBeLessThanOrEqual(paso + 0.4 / 1244); paso = c - antes; antes = c; }
    expect(antes).toBeCloseTo(BIBLIOTECA);
  });

  test("de cerca no hay imán: sigue un poco y se frena donde sea", () => {
    const p = parado();
    p.pellizcar(195, 350, 2);
    const antes = p.recorte().x;
    p.soltar(-800);
    expect(seguir(p)).toBeLessThan(180);
    expect(p.recorte().x).toBeGreaterThan(antes + 30);
    expect(p.aumento()).toBe(2);
  });

  test("al girar el teléfono y volver queda en una parada; acostado no hay", () => {
    const p = parado();
    p.medir(800, 450, 800, 340, true);
    expect(p.centro()[0]).toBeCloseTo(0.5);
    p.soltar(0, 300);
    p.medir(1244, 700, 390, 700, true);
    expect(p.centro()[0]).toBeCloseTo(PARADAS.musica);
  });

  test("dos toques acercan y otros dos vuelven", () => {
    const p = parado();
    p.doble(200, 300); seguir(p);
    expect(p.aumento()).toBeCloseTo(1.9, 1);
    p.doble(200, 300); seguir(p);
    expect(p.aumento()).toBeCloseTo(1, 1);
  });

  test("con el mouse el cuarto no se desliza", () => {
    const p = crearPaseo();
    p.medir(1600, 900, 1280, 900, false);
    expect(p.puede()).toBe(false);
    expect(p.recorte()).toEqual({ x: 160, y: 0, w: 1280, h: 900 });
  });
});

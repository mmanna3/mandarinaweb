import { describe, expect, test } from "vitest";
import { crearPaseo } from "../../src/components/habitacion/vivo/paseo";

/** Un iPhone parado: del cuarto, que mide 1244 × 700, entran 390 de ancho. */
const parado = (x = 0.5) => { const p = crearPaseo(x); p.medir(1244, 700, 390, 700, true); return p; };

describe("la ventana al cuarto con el celular parado", () => {
  test("ocupa todo el alto y no se pasa de los costados", () => {
    const p = parado();
    expect(p.recorte()).toMatchObject({ y: 0, w: 390, h: 700 });
    p.correr(9999, 0);
    expect(p.recorte().x).toBeCloseTo(0);
    p.correr(-9999, 0);
    expect(p.recorte().x).toBeCloseTo(1244 - 390);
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

  test("alejando se ve el cuarto entero, centrado, y no más lejos", () => {
    const p = parado(0.2);
    p.pellizcar(100, 100, 0.01);
    const r = p.recorte();
    expect(r.w).toBeCloseTo(1244);
    expect(r.x).toBeCloseTo(0);
    expect(r.y + r.h / 2).toBeCloseTo(350);
  });

  test("al soltar sigue un poco y se frena solo", () => {
    const p = parado(), antes = p.recorte().x;
    p.lanzar(-800, 0);
    let n = 0;
    while (p.paso(1 / 60)) if (++n > 600) break;
    expect(n).toBeLessThan(180);
    expect(p.recorte().x).toBeGreaterThan(antes + 60);
  });

  test("dos toques acercan y otros dos vuelven", () => {
    const p = parado(), seguir = () => { for (let i = 0; i < 300 && p.paso(1 / 60); i++); };
    p.doble(200, 300); seguir();
    expect(p.aumento()).toBeCloseTo(1.9, 1);
    p.doble(200, 300); seguir();
    expect(p.aumento()).toBeCloseTo(1, 1);
  });

  test("con el mouse el cuarto no se desliza", () => {
    const p = crearPaseo(0.5);
    p.medir(1600, 900, 1280, 900, false);
    expect(p.puede()).toBe(false);
    expect(p.recorte()).toEqual({ x: 160, y: 0, w: 1280, h: 900 });
  });
});

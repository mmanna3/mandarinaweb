import { expect, test } from "vitest";
import { crearEscucha } from "../../src/components/habitacion/escucha";

const DURA = 30_000;
/** Escucha de `de` a `a` con un aviso cada medio segundo, a la velocidad real. Devuelve qué hora quedó. */
function tramo(e: ReturnType<typeof crearEscucha>, de: number, a: number, reloj: number) {
  for (let p = de; p <= a; p += 500) e.avanza(p, (reloj += 500));
  return reloj;
}

test("escuchada de punta a punta cuenta como entera", () => {
  const e = crearEscucha(); e.empezar(0);
  tramo(e, 0, DURA, 0);
  expect(e.entera(DURA)).toBe(true);
});
test("adelantarla no vale", () => {
  const e = crearEscucha(); e.empezar(0);
  tramo(e, 25_000, DURA, tramo(e, 0, 5000, 0));
  expect(e.entera(DURA)).toBe(false);
});
test("con una pausa en el medio, vale", () => {
  const e = crearEscucha(); e.empezar(0);
  tramo(e, 12_500, DURA, tramo(e, 0, 12_000, 0) + 60_000);
  expect(e.entera(DURA)).toBe(true);
});
test("el tema siguiente empieza de cero", () => {
  const e = crearEscucha(); e.empezar(0);
  e.empezar(tramo(e, 0, DURA, 0));
  expect(e.entera(DURA)).toBe(false);
});

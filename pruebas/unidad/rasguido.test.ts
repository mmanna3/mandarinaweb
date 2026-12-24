import { expect, test } from "vitest";
import { ACORDES, crearRasguido } from "../../src/components/habitacion/vivo/rasguido";

const TODAS = [0, 1, 2, 3, 4, 5];
test("cuatro rasguidos seguidos: La menor, Fa, Do, Sol", () => {
  const r = crearRasguido(), toques = [0, 1, 2, 3].map((i) => r(TODAS, 1000 + i * 800));
  expect(toques.map((t) => t.notas)).toEqual(ACORDES);
  expect(toques.map((t) => t.completo)).toEqual([false, false, false, true]);
});
test("de a una cuerda también, si entran tres por acorde", () => {
  const r = crearRasguido(); let completos = 0;
  for (let a = 0; a < 4; a++) for (let c = 0; c < 4; c++) if (r([c], 1000 + a * 900 + c * 60).completo) completos++;
  expect(completos).toBe(1);
});
test("rozar dos cuerdas no alcanza, y la vuelta siguiente vuelve a contar", () => {
  const r = crearRasguido(), t = (i: number, cs = TODAS) => r(cs, 1000 + i * 800).completo;
  expect([t(0), t(1, [2, 3]), t(2), t(3)]).toEqual([false, false, false, false]);
  expect([t(4), t(5), t(6), t(7)]).toEqual([false, false, false, true]);
});
test("si se frena, arranca otra vez por La menor", () => {
  const r = crearRasguido();
  r(TODAS, 1000); r(TODAS, 1800);
  expect(r(TODAS, 9000).notas).toBe(ACORDES[0]);
});

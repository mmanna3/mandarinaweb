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
test("un acorde a medias no corta la seguidilla: se queda ahí hasta que sale entero", () => {
  const r = crearRasguido(), t = (i: number, cs = TODAS) => { const { van, completo } = r(cs, 1000 + i * 800); return [van, completo]; };
  expect([t(0), t(1, [2, 3]), t(2, [4]), t(3), t(4)]).toEqual([[1, false], [1, false], [2, false], [3, false], [4, true]]);
});
test("yendo y viniendo sin parar también cambia de acorde, pero no a toda velocidad", () => {
  const r = crearRasguido(), van = Array.from({ length: 10 }, (_, i) => r(TODAS, 1000 + i * 150).van);
  expect(van).toEqual([1, 1, 1, 2, 2, 2, 3, 3, 3, 4]);
});
test("se puede pensar entre acorde y acorde; si se deja, arranca otra vez por La menor", () => {
  const r = crearRasguido();
  r(TODAS, 1000);
  expect(r(TODAS, 7000)).toMatchObject({ notas: ACORDES[1], van: 2 });
  expect(r(TODAS, 16000)).toMatchObject({ notas: ACORDES[0], van: 1 });
});
test("después de los cuatro, el siguiente empieza de nuevo", () => {
  const r = crearRasguido(), van = [0, 1, 2, 3, 4].map((i) => r(TODAS, 1000 + i * 800).van);
  expect(van).toEqual([1, 2, 3, 4, 1]);
});

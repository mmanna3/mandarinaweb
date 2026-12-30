import { expect, test } from "vitest";
import { lucesQueSeVen } from "../../src/components/habitacion/vivo/fondo";

test("del fondo se abren solo las luces que se ven: cada una son 14 MB", () => {
  expect(lucesQueSeVen(0, 0)).toEqual(["dia"]);
  expect(lucesQueSeVen(0, 1), "la lámpara prendida tapa la luz del día").toEqual(["dia"]);
  expect(lucesQueSeVen(1, 0)).toEqual(["noche"]);
  expect(lucesQueSeVen(1, 1)).toEqual(["claro"]);
  expect(lucesQueSeVen(0.5, 0), "mientras se apaga hacen falta las dos").toEqual(["dia", "noche"]);
  expect(lucesQueSeVen(1, 0.5)).toEqual(["noche", "claro"]);
});

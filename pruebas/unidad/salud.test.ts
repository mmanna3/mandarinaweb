import { expect, test } from "vitest";
import { conCierre, conFalla, interpretar } from "../../src/components/habitacion/salud";

const HOY = Date.UTC(2026, 11, 29), DIA = 864e5, sana = interpretar(null, HOY);

test("sin nada guardado, o con algo roto, el cuarto va completo", () => {
  for (const x of [null, "", "{", "7", '{"nivel":9,"hasta":9e15}', '{"nivel":1}']) expect(interpretar(x, HOY).nivel).toBe(0);
});
test("cada cierre de golpe baja un escalón, y el último es la foto", () => {
  const una = conCierre(sana, HOY), dos = conCierre(una, HOY), tres = conCierre(dos, HOY);
  expect([una.nivel, dos.nivel, tres.nivel]).toEqual([1, 2, 2]);
});
test("al día siguiente se prueba de nuevo completo, y las fallas quedan anotadas", () => {
  const g = JSON.stringify(conCierre(sana, HOY));
  expect(interpretar(g, HOY + DIA / 2).nivel).toBe(1);
  expect(interpretar(g, HOY + DIA + 1)).toMatchObject({ nivel: 0, fallas: [expect.stringContaining("se cerró de golpe")] });
});
test("las fallas no se acumulan sin fin", () => {
  let s = sana;
  for (let i = 0; i < 20; i++) s = conFalla(s, `falla ${i}`, HOY);
  expect(s.fallas).toHaveLength(6);
  expect(s.fallas[5]).toContain("falla 19");
});

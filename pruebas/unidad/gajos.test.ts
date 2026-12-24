import { expect, test } from "vitest";
import { conGajo, conPorro, conVisto, interpretar, VACIO } from "../../src/components/habitacion/gajos";
import { PORROS } from "../../src/data/logros";

test("un gajo se gana una sola vez", () => {
  const d = conGajo(conGajo(VACIO, "mate"), "mate");
  expect(d.ganados).toEqual(["mate"]);
});
test("el de los porros sale al llegar a la cantidad, y seguir fumando no lo repite", () => {
  let d = VACIO;
  for (let i = 1; i < PORROS; i++) { d = conPorro(d); expect(d.ganados).toEqual([]); }
  d = conPorro(conPorro(d));
  expect(d).toMatchObject({ ganados: ["porros"], porros: PORROS + 1 });
});
test("no se muestran más de los que se ganaron", () => {
  const d = conVisto(conVisto(conGajo(VACIO, "dia")));
  expect(d.vistos).toBe(1);
});
test("lo guardado vuelve igual y en el mismo orden", () => {
  const d = { ganados: ["sensei", "pochi", "fuego"] as const, vistos: 2, porros: 1 };
  expect(interpretar(JSON.stringify(d))).toEqual(d);
});
test("lo roto, repetido o desconocido se descarta", () => {
  for (const malo of [null, "", "{", "null", "[]", "3", '{"ganados":"pochi"}']) expect(interpretar(malo)).toEqual(VACIO);
  expect(interpretar('{"ganados":["pochi","pochi","inventado",7],"vistos":99,"porros":-4}')).toEqual({ ganados: ["pochi"], vistos: 1, porros: 0 });
});

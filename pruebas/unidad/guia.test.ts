import { expect, test } from "vitest";
import { crearGuia, ORDEN, type Senal } from "../../src/components/habitacion/vivo/guia";

/** Deja pasar ese tiempo sin tocar nada y anota qué se señaló, y cuándo. */
const mirar = (g: ReturnType<typeof crearGuia>, segundos: number, seVe: (q: Senal) => boolean = () => true) => {
  const vio: string[] = [];
  for (let t = 0; t < segundos; t += 0.25) if (g.paso(0.25, seVe)) { const a = g.actual(); if (a) vio.push(a.que); }
  return vio;
};

test("espera seis segundos y señala algo cada cinco", () => {
  const g = crearGuia(new Set()), vuelta = [...ORDEN, "costado"];
  expect(mirar(g, 5.75)).toEqual([]);
  expect(mirar(g, 53)).toEqual(vuelta);
  // Y no se cansa.
  expect(mirar(g, 53)).toEqual(vuelta);
  expect(mirar(g, 53)).toEqual(vuelta);
});

test("lo que ya usó no se señala, ni otro día; y si tocó algo, sigue que hay más cuarto", () => {
  const sabe = new Set<string>(["tocadiscos"]), g = crearGuia(sabe);
  expect(mirar(g, 7)).toEqual(["letras"]);
  g.interrumpir(true);
  g.aprendio("letras");
  expect(mirar(g, 5)).toEqual([]);
  expect(mirar(g, 16)).toEqual(["costado", "bollos", "porro"]);
  expect(mirar(crearGuia(new Set([...ORDEN, "costado"])), 200)).toEqual([]);
});

test("lo que recién aparece a la vista entra en la rueda, no se repite para ponerse al día", () => {
  const g = crearGuia(new Set());
  mirar(g, 60, (q) => q === "bollos" || q === "porro");
  const vio = mirar(g, 20, (q) => q === "bollos" || q === "porro" || q === "planta");
  expect(vio.filter((q) => q.startsWith("planta")).length).toBeLessThanOrEqual(2);
});

test("lo que no está a la vista no se señala", () => {
  expect(mirar(crearGuia(new Set()), 17, (q) => q === "bollos" || q === "porro")).toEqual(["bollos", "porro", "bollos"]);
});

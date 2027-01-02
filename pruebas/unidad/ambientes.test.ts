import * as THREE from "three";
import { expect, test } from "vitest";
import discos from "../../src/data/discos.json";
import { AMBIENTES, crearAmbiente, VIRA } from "../../src/components/habitacion/vivo/ambientes";

const nuevo = () => { const u = { tono: { value: new THREE.Vector3(1, 1, 1) }, aire: { value: new THREE.Vector3() }, baila: { value: new THREE.Vector4() } }; return { u, a: crearAmbiente(u) }; };

test("cada canción tiene su luz, y no sobra ninguna", () => {
  expect(Object.keys(AMBIENTES).sort()).toEqual([...new Set(discos.flatMap((d) => d.temas.map((t) => t.cancion)))].sort());
});
test("la luz cambia de a poco, y sin música vuelve exactamente a la de siempre", () => {
  const { u, a } = nuevo();
  expect(a.paso(1)).toBe(false);
  a.poner("ella-bailaba");
  let antes = u.tono.value.clone();
  for (let t = 0; t < VIRA; t += 0.1) { a.paso(0.1); expect(u.tono.value.distanceTo(antes)).toBeLessThan(0.03); antes = u.tono.value.clone(); }
  a.paso(1);
  expect(u.tono.value.toArray()).toEqual(AMBIENTES["ella-bailaba"].luz);
  expect([u.baila.value.w, a.pinta.k]).toEqual([1, 1]);
  a.poner(null); a.paso(VIRA); a.paso(1);
  expect(u.tono.value.toArray()).toEqual([1, 1, 1]);
  expect(u.aire.value.toArray()).toEqual([0, 0, 0]);
  expect([u.baila.value.w, a.pinta.k, a.paso(1)]).toEqual([0, 0, false]);
});
test("si cambia la canción a mitad de camino, sigue desde donde estaba", () => {
  const { u, a } = nuevo();
  a.poner("cine"); a.paso(VIRA / 2);
  const medio = u.tono.value.clone();
  a.poner("alien"); a.paso(0.01);
  expect(u.tono.value.distanceTo(medio)).toBeLessThan(0.01);
});

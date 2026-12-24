import { expect, test } from "vitest";
import { alAzar, CANCIONES, programa } from "../../src/components/habitacion/radio";
import { DISCOS } from "../../src/components/habitacion/datos";

const nombres = (l: { cancion: string }[]) => l.map((t) => t.cancion);
const TODAS = [...new Set(DISCOS.flatMap((d) => nombres(d.temas)))].sort();

test("la primera vez arranca con Ella bailaba y pasan todas las canciones, sin repetir", () => {
  const p = nombres(programa(null));
  expect(p[0]).toBe("ella-bailaba");
  expect([...p].sort()).toEqual(TODAS);
});
test("al volver, arranca con la que se estaba escuchando, aunque sea la versión single", () => {
  for (const t of DISCOS.flatMap((d) => d.temas)) {
    const p = programa(t.id);
    expect(p[0].id).toBe(t.id);
    expect(nombres(p).sort()).toEqual(TODAS);
  }
});
test("si lo guardado ya no existe, arranca con Ella bailaba", () => { expect(programa("nada")[0].cancion).toBe("ella-bailaba"); });
test("el orden depende del azar", () => {
  const con = (n: number) => nombres(alAzar("cine", () => n));
  expect(con(0)).not.toEqual(con(0.99));
  expect(con(0)).toHaveLength(CANCIONES.length - 1);
});

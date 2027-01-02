import { expect, test } from "vitest";
import { PRIMERAS } from "../../src/data/libro";
import { cualToca, frases, HOJAS, leer, LIBRO, paginar, PAPELES, tipear } from "../../src/components/habitacion/papeles";

test("cada vez toca el papel siguiente, y después del último vuelve al primero", () => {
  expect([null, "1", "2", "3", "4"].map((g) => cualToca(g, 3))).toEqual([0, 1, 2, 0, 1]);
});
test("si lo guardado está roto, empieza por el primero", () => {
  for (const malo of ["", "hola", "-2", "1.5", "NaN"]) expect(cualToca(malo, 6)).toBe(0);
});
test("los papeles tienen versos, sin anotaciones de trabajo", () => {
  expect(PAPELES.length).toBeGreaterThan(0);
  for (const p of PAPELES) {
    expect(p.titulo).not.toBe("");
    expect(p.estrofas.flat().length, p.titulo).toBeGreaterThan(0);
    for (const v of p.estrofas.flat()) { expect(v, p.titulo).not.toBe(""); expect(v, p.titulo).not.toMatch(/^\[|^(RIFF|SOLO|INTERLUDIO|BAJO MARCADO)$/); }
  }
});
test("lo que queda brillando de un bollo quemado es un pedacito corto, tal como está escrito", () => {
  const todas = PAPELES.flatMap((p) => frases(p).map((f) => { expect(p.estrofas.flat().some((v) => v.includes(f)), f).toBe(true); return f; }));
  expect(todas.length).toBeGreaterThan(40);
  for (const f of todas) { expect(f.length, f).toBeLessThanOrEqual(80); expect(f, f).not.toMatch(/,$/); }
});
test("la primera línea es el título solo si empieza con #", () => {
  expect(leer("# Uno\n\na\nb\n\nc\n")).toEqual({ titulo: "Uno", estrofas: [["a", "b"], ["c"]] });
  expect(leer("a\nb")).toEqual({ titulo: undefined, estrofas: [["a", "b"]] });
});
test("el libro empieza con sus primeras hojas y no tiene ninguna vacía", () => {
  expect(HOJAS.slice(0, PRIMERAS.length).map(([p]) => p.renglones.join(" "))).toEqual(PRIMERAS);
  for (const h of HOJAS) for (const p of h) if (p) expect(p.renglones.join("").trim()).not.toBe("");
});
test("en el libro entra cada texto completo, sin pasarse del ancho ni del alto de la página", () => {
  const palabras = (r: string[]) => r.join(" ").split(/\s+/).filter(Boolean);
  for (const p of PAPELES) {
    const paginas = paginar([p]);
    expect(paginas[0].titulo).toBe(p.titulo);
    expect(palabras(paginas.flatMap((x) => x.renglones))).toEqual(palabras(p.estrofas.flat()));
    for (const x of paginas) {
      expect(x.renglones.length + (x.titulo ? 2 : 0), p.titulo).toBeLessThanOrEqual(LIBRO.alto);
      for (const l of x.renglones) expect(l.length, l).toBeLessThanOrEqual(LIBRO.ancho);
    }
  }
});
test("el verso que no entra sigue más adentro; el párrafo, no", () => {
  expect(tipear({ estrofas: [["uno dos tres", "x"]] }, 8)).toEqual(["uno dos", "  tres", "x"]);
  expect(tipear({ estrofas: [["uno dos tres"]] }, 8)).toEqual(["uno dos", "tres"]);
});

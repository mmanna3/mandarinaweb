import { expect, test } from "vitest";
import { armado } from "../../src/components/habitacion/armado";
import { entender, TAMANIOS } from "../../src/components/habitacion/lectura";
import { entra, hojasDelLibro, paginar, PAPELES } from "../../src/components/habitacion/papeles";

test("la letra elegida se entiende aunque lo guardado esté roto", () => {
  const siempre = { tamanio: 0, tipo: "mano" };
  for (const malo of [null, "", "{", "7", "null", '{"tamanio":9,"tipo":"x"}', '{"tamanio":1.5}']) expect(entender(malo), String(malo)).toEqual(siempre);
  expect(entender('{"tamanio":4,"tipo":"imprenta"}')).toEqual({ tamanio: 4, tipo: "imprenta" });
});

test("con cualquier letra, el libro tiene los textos enteros y nada se sale de la página", () => {
  const palabras = (t: string) => t.split(/\s+/).filter(Boolean).join(" ");
  for (const tipo of ["mano", "imprenta"] as const) for (const k of TAMANIOS) {
    const { ancho, alto } = entra(k, tipo), paginas = paginar(PAPELES, { ancho, alto });
    PAPELES.forEach((p, de) => expect(palabras(paginas.filter((x) => x.de === de).flatMap((x) => x.renglones).join(" "))).toBe(palabras(p.estrofas.flat().join(" "))));
    for (const p of paginas) {
      expect(p.renglones.length + (p.titulo ? 2 : 0)).toBeLessThanOrEqual(alto);
      for (const r of p.renglones) expect(r.length, r).toBeLessThanOrEqual(ancho);
    }
    expect(hojasDelLibro(k, tipo).length).toBeGreaterThan(5);
  }
});

test("el primer porro es el clásico, y nunca salen dos seguidos iguales", () => {
  expect(armado(0)).toMatchObject({ forma: "derecho", encendedor: "#c8401f", sorpresa: null });
  for (let n = 0; n < 60; n++) {
    const a = armado(n), b = armado(n + 1);
    expect([a.papel, a.encendedor, a.metal, a.forma].every((x) => x)).toBe(true);
    expect(a.papel).not.toBe(b.papel);
    expect(a.sorpresa).not.toBe(b.sorpresa);
  }
});

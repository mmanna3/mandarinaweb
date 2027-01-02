import { PREMIOS } from "../../src/data/premios";
import { existsSync, readdirSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { DISCOS, LETRAS, anio, tapa, tapaChica } from "../../src/components/habitacion/datos";
import { FOTOS } from "../../src/components/habitacion/Foto";
import { VINILOS } from "../../src/components/habitacion/vivo/vinilos";
import { FRASCOS } from "../../src/components/habitacion/vivo/medidas.js";
import { CEPAS } from "../../src/data/cepas";
import libros from "../../src/data/libros.json";
import { LOGROS } from "../../src/data/logros";
import { PIZARRON, yaPaso } from "../../src/data/pizarron";

const publico = (ruta: string) => existsSync(new URL(`../../public${ruta}`, import.meta.url));
const repetidos = (xs: string[]) => xs.filter((x, i) => xs.indexOf(x) !== i);

describe("discos", () => {
  const temas = DISCOS.flatMap((d) => d.temas);
  test("están completos y ordenados del más viejo al más nuevo", () => {
    for (const d of DISCOS) {
      expect(d.id, d.titulo).toMatch(/^[A-Za-z0-9]{22}$/);
      expect(d.fecha, d.titulo).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(d.temas.length, d.titulo).toBeGreaterThan(0);
    }
    const fechas = DISCOS.map((d) => d.fecha);
    expect(fechas).toEqual([...fechas].sort());
  });
  test("cada tema tiene un id de Spotify propio y duración", () => {
    for (const t of temas) { expect(t.id, t.titulo).toMatch(/^[A-Za-z0-9]{22}$/); expect(t.ms, t.titulo).toBeGreaterThan(10_000); }
    expect(repetidos(temas.map((t) => t.id))).toEqual([]);
  });
  test("cada tema tiene su audio y su link a YouTube Music, y no sobra ningún archivo", () => {
    for (const p of PREMIOS) expect(publico(`/premios/${p.archivo}`), p.titulo).toBe(true);
    for (const t of temas) { expect(publico(`/musica/${t.audio}.m4a`), t.titulo).toBe(true); expect(t.youtube, t.titulo).toMatch(/^[\w-]{11}$/); }
    expect(readdirSync(new URL("../../public/musica", import.meta.url)).filter((f) => !f.startsWith(".")).sort()).toEqual([...new Set(temas.map((t) => `${t.audio}.m4a`))].sort());
  });
  test("cada disco tiene su tapa, y la chica (node arte/tapas.mjs)", () => expect(DISCOS.filter((d) => !publico(tapa(d)) || !publico(tapaChica(d))).map((d) => d.titulo)).toEqual([]));
  test("los temas que usa la habitación siguen existiendo", () => {
    for (const cancion of ["cancion-para-desayunar", "frases-y-fresas"]) expect(temas.some((t) => t.cancion === cancion), cancion).toBe(true);
  });
  test("todos están en el mueble, cada uno una vez", () => {
    expect(VINILOS.flatMap((v) => v.album ?? []).sort()).toEqual(DISCOS.map((d) => d.id).sort());
    expect(repetidos(VINILOS.map((v) => v.id))).toEqual([]);
    for (const v of VINILOS) expect(!!v.titulo, "solo tienen nombre los de la banda").toBe(!!v.album);
  });
});

describe("letras", () => {
  test("cada archivo corresponde a una canción publicada", () => {
    const archivos = readdirSync(new URL("../../src/data/letras", import.meta.url)).filter((f) => f.endsWith(".txt")).map((f) => f.replace(".txt", ""));
    expect(LETRAS.map((l) => l.cancion).sort()).toEqual(archivos.sort());
  });
  test("tienen título y ningún verso vacío", () => {
    for (const l of LETRAS) { expect(l.titulo.trim(), l.cancion).not.toBe(""); expect(l.estrofas.flat().length, l.cancion).toBeGreaterThan(3); for (const v of l.estrofas.flat()) expect(v, l.cancion).not.toBe(""); }
  });
});

test("libros, fotos, frascos y gajos: sin repetidos y con sus imágenes", () => {
  expect(repetidos(libros.map((l) => l.id))).toEqual([]);
  expect(libros.filter((l) => !publico(`/libros/${l.id}.webp`)).map((l) => l.titulo)).toEqual([]);
  expect(FOTOS.filter((f) => !publico(`/fotos/${f.id}.webp`)).map((f) => f.titulo)).toEqual([]);
  for (const f of FRASCOS) expect(CEPAS[f.cepa], f.cepa).toBeDefined();
  expect(repetidos(LOGROS.map((l) => l.id))).toEqual([]);
});

describe("pizarrón", () => {
  test("una fecha se tacha recién al día siguiente", () => {
    expect(yaPaso("2026-12-26", new Date(2026, 11, 26, 23, 59))).toBe(false);
    expect(yaPaso("2026-12-26", new Date(2026, 11, 27, 0, 0))).toBe(true);
    expect(yaPaso("2026-12-31", new Date(2026, 11, 31, 22))).toBe(false);
    expect(yaPaso(undefined, new Date())).toBe(false);
  });
  test("entran hasta tres renglones, con fechas y links válidos", () => {
    expect(PIZARRON.filter((r) => !r.soloLanding).length).toBeLessThanOrEqual(3);
    for (const r of PIZARRON) { if (r.fecha) expect(r.fecha).toMatch(/^\d{4}-\d{2}-\d{2}$/); if (r.link) expect(() => new URL(r.link!)).not.toThrow(); }
  });
});

test("de la fecha se escribe el año", () => {
  expect(anio("2021-01-27")).toBe("2021");
});

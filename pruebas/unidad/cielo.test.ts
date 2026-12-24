import * as THREE from "three";
import { beforeEach, expect, test, vi } from "vitest";
import { crearCielo, DURA_CICLO } from "../../src/components/habitacion/vivo/cielo";

const MINUTO = 60_000;
let guardado: Record<string, string>, reloj = 0;
const cielo = () => crearCielo(new THREE.Texture(), new THREE.Texture(), false);
beforeEach(() => {
  guardado = {}; reloj = 1000;
  vi.stubGlobal("localStorage", { getItem: (k: string) => guardado[k] ?? null, setItem: (k: string, v: string) => { guardado[k] = v; } });
  vi.spyOn(performance, "now").mockImplementation(() => reloj);
});

test("la primera visita empieza de noche, y el día entero dura 40 minutos", () => {
  const c = cielo(); c.paso(reloj);
  expect(c.estado()).toMatchObject({ t: 0, estrellas: 1, claro: 0 });
  reloj += 39.9 * MINUTO; expect(c.dias()).toBe(0);
  reloj += 0.2 * MINUTO; expect(c.dias()).toBe(1);
});
test("la visita siguiente sigue donde quedó, pero el día despierto se cuenta de nuevo", () => {
  const c = cielo(); reloj += 15 * MINUTO; c.guardar();
  const otra = cielo(); otra.paso(reloj);
  expect(otra.estado().t).toBeCloseTo(180, 0);
  reloj += 30 * MINUTO; expect(otra.dias()).toBe(0);
  reloj += 11 * MINUTO; expect(otra.dias()).toBe(1);
});
test("empezar de nuevo cuenta otro día sin mover el cielo", () => {
  const c = cielo(); reloj += 20 * MINUTO; c.descansar(); c.paso(reloj);
  expect(c.estado().t).toBeCloseTo(240, 0);
  reloj += 25 * MINUTO; expect(c.dias()).toBe(0);
});
test("aguanta algo roto guardado", () => {
  guardado["mandarina:cielo:v1"] = "hola";
  const c = cielo(); c.paso(reloj);
  expect(c.estado().t).toBe(0);
});
test("en todo el ciclo no hay saltos y de día entra poca luz", () => {
  const c = cielo(); let antes: ReturnType<typeof c.estado> | null = null;
  for (let s = 0; s <= DURA_CICLO; s++) {
    c.saltar(s); c.paso(reloj);
    const e = c.estado(), { claro } = c.adentro();
    expect(claro).toBeLessThanOrEqual(0.5);
    for (const n of ["cubre", "lluvia", "gotas", "estrellas", "luces", "claro", "brillo"] as const) {
      expect(Number.isFinite(e[n]), `${n} en ${s}`).toBe(true);
      if (antes) expect(Math.abs(e[n] - antes[n]), `${n} en ${s}`).toBeLessThan(0.2);
    }
    antes = e;
  }
});

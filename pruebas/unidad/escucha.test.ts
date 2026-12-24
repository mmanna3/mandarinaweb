import { expect, test } from "vitest";
import { crearEscucha } from "../../src/components/habitacion/escucha";

const DURA = 30_000;
/** Escucha de `de` a `a` con un aviso cada medio segundo, a la velocidad real. */
function tramo(e: ReturnType<typeof crearEscucha>, de: number, a: number, reloj: number) {
  const r = [];
  for (let p = de; p <= a; p += 500) r.push(e.avanza({ isPaused: false, position: p, duration: DURA }, (reloj += 500)));
  return { r, reloj };
}

test("escuchada de punta a punta: termina una vez y cuenta como entera", () => {
  const e = crearEscucha(); e.empezar(0);
  const { r, reloj } = tramo(e, 0, DURA, 0);
  expect(r.filter((x) => x.fin)).toEqual([{ fin: true, entera: true, repetido: false }]);
  expect(e.avanza({ isPaused: false, position: DURA, duration: DURA }, reloj + 500)).toEqual({ fin: false, entera: false, repetido: true });
});
test("adelantarla no vale", () => {
  const e = crearEscucha(); e.empezar(0);
  const { reloj } = tramo(e, 0, 5000, 0);
  expect(tramo(e, 25_000, DURA, reloj).r.at(-1)).toMatchObject({ fin: true, entera: false });
});
test("con una pausa en el medio, vale", () => {
  const e = crearEscucha(); e.empezar(0);
  const { reloj } = tramo(e, 0, 12_000, 0);
  e.avanza({ isPaused: true, position: 12_000, duration: DURA }, reloj + 60_000);
  expect(tramo(e, 12_500, DURA, reloj + 60_000).r.at(-1)).toMatchObject({ fin: true, entera: true });
});
test("también termina si Spotify vuelve a cero en pausa", () => {
  const e = crearEscucha(); e.empezar(0);
  const { reloj } = tramo(e, 0, DURA - 500, 0);
  expect(e.avanza({ isPaused: true, position: 0, duration: DURA }, reloj + 500)).toMatchObject({ fin: true, entera: true });
});
test("el tema siguiente empieza de cero, aunque llegue un aviso viejo", () => {
  const e = crearEscucha(); e.empezar(0);
  const { reloj } = tramo(e, 0, DURA, 0);
  e.empezar(reloj);
  expect(e.avanza({ isPaused: false, position: DURA, duration: DURA }, reloj + 100).repetido).toBe(true);
  expect(tramo(e, 500, DURA, reloj + 100).r.at(-1)).toMatchObject({ fin: true, entera: true });
});

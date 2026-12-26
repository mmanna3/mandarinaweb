import { describe, expect, it } from "vitest";
import { crearNitidez } from "../../src/components/habitacion/vivo/nitidez";

type Nitidez = ReturnType<typeof crearNitidez>;
const pasar = (n: Nitidez, segundos: number, ms: number, movia: boolean, puntos = 2) => { for (let t = 0; t < segundos * 1000; t += ms) n.cuadro(ms, movia, puntos); };

describe("la nitidez del cuarto", () => {
  it("no baja a 60 ni a 30 cuadros por segundo, que es como va un teléfono que ahorra batería", () => {
    for (const ms of [16.7, 33.4]) { const n = crearNitidez(); pasar(n, 60, ms, true); expect(n.nivel()).toBe(1); }
  });
  it("si el equipo no da abasto baja, pero tiene un piso", () => {
    const n = crearNitidez();
    pasar(n, 3, 66, true);
    expect(n.nivel()).toBeLessThan(1);
    pasar(n, 60, 66, true);
    expect(n.nivel()).toBe(0.7);
  });
  it("vuelve sola apenas el cuarto queda quieto", () => {
    const n = crearNitidez();
    pasar(n, 60, 66, true);
    pasar(n, 0.2, 66, false);
    expect(n.nivel()).toBe(0.7);
    pasar(n, 0.5, 66, false);
    expect(n.nivel()).toBe(1);
  });
  it("en una pantalla común no baja nunca: ahí se vería pixelado", () => {
    const n = crearNitidez();
    pasar(n, 60, 66, true, 1);
    expect(n.nivel()).toBe(1);
  });
  it("una pausa larga, como cambiar de pestaña, no cuenta como lentitud", () => {
    const n = crearNitidez();
    for (let i = 0; i < 100; i++) n.cuadro(1000, true, 2);
    expect(n.nivel()).toBe(1);
  });
});

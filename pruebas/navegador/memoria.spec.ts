import type { Page } from "@playwright/test";
import { canciones, entrar as abrir, expect, mirar, musica, seguir, test } from "./ayuda";
import { contarPlaca } from "./contarMemoria";

// Un paseo por lo que hace cualquiera, contando cuánta memoria pide cada cosa (ver "Memoria" en el README).
// En GitHub va aparte, en su propio trabajo (@memoria), y si se pasa del tope no se publica. `npm run memoria` muestra la tabla.
test.use({ viewport: { width: 390, height: 700 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });

/**
 * Los topes, en MB: lo que se midió el 30 de diciembre de 2026 y un poco más. Si algo se pasa, primero ver qué pesa (la tabla lo dice);
 * subir el tope es lo último, y se explica en el commit.
 */
const TOPES = {
  /** Con la landing adelante: 35. */
  landing: 42,
  /** Lo más que se llega a pedir en todo el paseo: 104. */
  pico: 115,
  /** Lo que ocupa el programa: 15. */
  programa: 22,
  /** Lo que se baja sin contar la música, sin comprimir: 7,7. */
  bajado: 9,
};

const LENTO = { timeout: process.env.CI ? 90_000 : 20_000 };
const tranquila = (page: Page) => expect.poll(async () => { const m = await mirar(page); return m.entrando === null && !m.ocupada && !m.tocadiscos.volando && m.zoom === 0 && !m.moviles.some((x) => x.viaja); }, LENTO).toBe(true);

test("@memoria un paseo por el cuarto no se pasa del tope, y lo que se abre se suelta al cerrar", async ({ page }) => {
  await contarPlaca(page);
  // Que no cambie el tema en el medio: en GitHub el paseo dura unos tres minutos, y cada disco suma lo suyo.
  await canciones(page, "*", 900);
  const cdp = await page.context().newCDPSession(page), pasos: { paso: string; placa: number; pico: number; programa: number; bajado: number; pesan: string[] }[] = [];
  /** Anota cómo está todo, cuando la placa dejó de pedir y soltar. */
  const anotar = async (paso: string) => {
    let antes = -1, pico = 0, pesan: string[] = [];
    await expect.poll(async () => { const p = await page.evaluate(() => window.placa.mirar()), igual = p.ahora === antes; [antes, pico, pesan] = [p.ahora, Math.max(pico, p.pico), p.pesan]; return igual; }, { ...LENTO, intervals: [700] }).toBe(true);
    await cdp.send("HeapProfiler.collectGarbage");
    // Sin la música, y sin comprimir: así no depende de quién sirva la página.
    const bajado = await page.evaluate(() => (performance.getEntriesByType("resource") as PerformanceResourceTiming[]).filter((r) => !r.name.includes("/musica/")).reduce((s, r) => s + r.decodedBodySize, 0));
    const { usedSize } = await cdp.send("Runtime.getHeapUsage");
    pasos.push({ paso, placa: antes, pico, programa: +(usedSize / 1e6).toFixed(1), bajado: +(bajado / 1e6).toFixed(1), pesan });
    return antes;
  };
  const acariciar = async (veces: number) => {
    const { caricias, xyPochi: [x, y] } = await mirar(page);
    await page.touchscreen.tap(x, y);
    await expect.poll(async () => (await mirar(page)).caricias, LENTO).toBe(veces === 3 ? 0 : caricias + 1);
    await tranquila(page);
  };
  try {
    await abrir(page);
    await anotar("landing");

    await page.getByRole("button", { name: "Entrar a la habitación" }).tap();
    await expect.poll(() => musica(page), LENTO).toMatch(/ suena$/);
    await tranquila(page);
    await anotar("el vinilo sonando");

    await page.evaluate(() => window.cuarto.ir(-1));
    await expect.poll(async () => (await mirar(page)).centro, LENTO).toBeCloseTo(0.31, 2);
    await acariciar(1);
    await acariciar(2);
    await anotar("dos caricias a Pochi");

    await page.locator(".objeto--letras").evaluate((b: HTMLElement) => b.click());
    await expect(page.locator(".letras")).toBeVisible();
    await anotar("las letras");
    await page.getByRole("button", { name: "Volver a la habitación" }).tap();
    await expect(page.locator(".letras")).toHaveCount(0);

    await page.locator(".objeto--discoteca").evaluate((b: HTMLElement) => b.click());
    await expect(page.locator(".reproductor")).toBeVisible();
    await anotar("los discos, de cerca");
    await page.keyboard.press("Escape");
    await tranquila(page);
    await anotar("de vuelta en el cuarto");
    // Lo que usa el cuarto abierto. No alcanza con la última medida: una máquina lenta puede no haberlo vuelto a dibujar todavía.
    const antes = Math.max(...pasos.map((p) => p.placa));

    await page.evaluate(() => window.gajos.ganar("mate"));
    await expect(page.getByRole("button", { name: "Tocá para seguir" })).toBeVisible(LENTO);
    await anotar("un gajo");
    // Atrás se mueve algo: el cuarto no se dibuja, que ahí serían las dos escenas juntas.
    await page.evaluate(async () => { window.cuarto.cortinas(); await new Promise((r) => setTimeout(r, 1500)); window.cuarto.cortinas(); });
    await anotar("el gajo, y las cortinas");
    await seguir(page, "Volcar el mate");
    await page.waitForTimeout(1000);
    const despues = await anotar("después del gajo");
    const mayor = (que: "pico" | "programa" | "bajado") => Math.max(...pasos.map((p) => p[que]));
    expect.soft(pasos[0].placa, "la landing").toBeLessThan(TOPES.landing);
    for (const que of ["pico", "programa", "bajado"] as const) expect.soft(mayor(que), que).toBeLessThan(TOPES[que]);
    // El cuarto puede sumar en el medio alguna imagen chica; el gajo entero son unos 60 MB.
    expect(despues - antes, "lo que pidió el gajo se suelta").toBeLessThan(4);
  } finally {
    const n = (x: number) => x.toFixed(1).padStart(8);
    console.log(["", `${"".padEnd(26)}   placa    pico  programa  bajado   (MB)`, ...pasos.map((p) => `${p.paso.padEnd(26)}${n(p.placa)}${n(p.pico)}  ${n(p.programa)}${n(p.bajado)}`), "", "Lo que más pesa:", ...(pasos.at(-1)?.pesan ?? []), ""].join("\n"));
  }
});

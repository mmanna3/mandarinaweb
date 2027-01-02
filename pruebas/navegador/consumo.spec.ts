import type { Page } from "@playwright/test";
import { entrar as abrir, expect, mirar, musica, test } from "./ayuda";

// Lo que gasta batería tiene un tope (ver "Batería" en el README). Cuánto trabaja la placa de video de verdad lo mide `npm run consumo`.
// En GitHub van aparte, en su propio trabajo (@consumo).
test.use({ viewport: { width: 390, height: 700 }, isMobile: true, hasTouch: true });

const entrar = async (page: Page) => {
  await abrir(page);
  await page.getByRole("button", { name: "Entrar a la habitación" }).tap();
  await expect.poll(() => musica(page), { timeout: 40_000 }).toMatch(/ suena$/);
  // La música no espera a un equipo lento: el disco puede estar llegando todavía, y la vista, volviendo.
  await expect.poll(async () => { const m = await mirar(page); return m.entrando === null && !m.tocadiscos.volando && m.tocadiscos.gira && m.zoom === 0 && !m.moviles.some((x) => x.viaja); }, { timeout: 90_000 }).toBe(true);
  await page.waitForTimeout(2500);
};
/** Lo que se dibujó por segundo: cuántas veces, cuántas pantallas enteras suma, y cuántas veces se rehicieron las sombras en todo el rato. */
const gasto = async (page: Page, segundos = 4) => {
  const foto = () => page.evaluate(() => { const { dibujos, pintado, sombreadas } = window.cuarto.mirar(); return { dibujos, pintado, sombreadas, t: performance.now() }; }), a = await foto();
  await page.waitForTimeout(segundos * 1000);
  const b = await foto(), s = (b.t - a.t) / 1000;
  return { dibujos: (b.dibujos - a.dibujos) / s, pantallas: (b.pintado - a.pintado) / s, sombras: b.sombreadas - a.sombreadas };
};
/** Las animaciones sin fin que andan por su cuenta: con una sola, el teléfono rearma la pantalla 60 veces por segundo. */
const sueltas = (page: Page) => page.evaluate(() => document.getAnimations().filter((a) => a.playState === "running" && a.effect?.getComputedTiming().iterations === Infinity).map((a) => (a as CSSAnimation).animationName));
const deslizar = async (page: Page, de: number, a: number) => {
  const cdp = await page.context().newCDPSession(page), manda = (type: "touchStart" | "touchMove" | "touchEnd", x?: number) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: x === undefined ? [] : [{ x, y: 150 }] });
  await manda("touchStart", de);
  for (let i = 1; i <= 10; i++) await manda("touchMove", de + ((a - de) * i) / 10);
  await manda("touchEnd");
  await page.waitForTimeout(2500);
};

test("@consumo con el cuarto quieto se rehace solo un pedacito, pocas veces por segundo", async ({ page }) => {
  await entrar(page);
  // Frente a la música gira el disco, y nada más.
  const quieto = await gasto(page);
  expect(quieto.dibujos).toBeGreaterThan(process.env.CI ? 0 : 6); // pero gira
  expect(quieto.dibujos).toBeLessThan(14);
  expect(quieto.pantallas).toBeLessThan(1.5);
  expect(quieto.sombras).toBeLessThanOrEqual(1);
  expect(await sueltas(page)).toEqual([]);

  // Deslizar mueve la vista, no los objetos: las sombras quedan como estaban.
  const { sombreadas } = await mirar(page);
  await deslizar(page, 330, 100);
  expect((await mirar(page)).sombreadas - sombreadas).toBeLessThanOrEqual(8); // de unos 60 cuadros
  // En la biblioteca no se mueve nada solo; a lo sumo brilla alguna cosa, cada seis segundos.
  expect((await gasto(page)).pantallas).toBeLessThan(1);

  await deslizar(page, 60, 330);
  await deslizar(page, 60, 330);
  // En la ventana están Pochi, que respira, y el cielo.
  const ventana = await gasto(page);
  expect(ventana.dibujos).toBeLessThan(14);
  expect(ventana.pantallas).toBeLessThan(5);
  expect(ventana.sombras).toBeLessThanOrEqual(1);
});

test("@consumo la sombra de Ella bailaba gasta poco en todo su ir y venir, también cuando pasa al lado del tocadiscos", async ({ page }) => {
  await entrar(page);
  await page.evaluate(() => window.cuarto.ambientar("ella-bailaba"));
  await page.waitForTimeout(8000);
  // La vuelta dura unos 37 segundos, y cerca del tocadiscos está más de la mitad.
  let peor = 0;
  for (let i = 0; i < 7; i++) peor = Math.max(peor, (await gasto(page, 3)).pantallas);
  expect(peor).toBeLessThan(1.5);
});

test("@consumo con las letras abiertas no se dibuja nada; con el reproductor, solo el disco", async ({ page }) => {
  await entrar(page);
  await page.locator(".objeto--letras").tap();
  await expect(page.locator(".letras")).toBeVisible();
  await page.waitForTimeout(2500);
  expect((await gasto(page)).dibujos).toBeLessThan(1);
  expect(await sueltas(page)).toEqual([]);
  // Un desenfoque de lo que está atrás se rehace en cada cuadro: es lo más caro que hay.
  expect(await page.evaluate(() => [...document.querySelectorAll("*")].filter((e) => getComputedStyle(e).backdropFilter !== "none").length)).toBe(0);
  await page.getByRole("button", { name: "Volver a la habitación" }).tap();
  await expect(page.locator(".letras")).toHaveCount(0);

  await page.locator(".objeto--discoteca").tap();
  await expect(page.locator(".reproductor")).toBeVisible();
  await page.waitForTimeout(2500);
  const cerca = await gasto(page);
  expect(cerca.dibujos).toBeLessThan(23);
  expect(cerca.pantallas).toBeLessThan(6);
  expect(await sueltas(page)).toEqual([]);
});

test("@consumo en la landing, mientras la puertita espera, no se mueve nada", async ({ page }) => {
  await abrir(page);
  // El reflejo dura un segundo y medio, y la puerta se abre recién a los seis: en el medio no hay nada andando.
  await expect.poll(() => sueltas(page), { timeout: 15_000, intervals: [100] }).toEqual([]);
  // Y después se abre.
  await expect.poll(() => sueltas(page), { timeout: 15_000, intervals: [100] }).toEqual(expect.arrayContaining(["entornar", "salir"]));
});

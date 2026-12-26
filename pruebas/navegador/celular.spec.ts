import type { Page } from "@playwright/test";
import { entrar as abrir, expect, mirar, musica, test } from "./ayuda";

// El celular en la mano, parado: se ve una parte del cuarto y se desliza (vivo/paseo.ts).
test.use({ viewport: { width: 390, height: 700 }, isMobile: true, hasTouch: true });

type P = [number, number];
const puertita = (page: Page) => page.getByRole("button", { name: "Entrar a la habitación" });
const entrar = async (page: Page) => { await abrir(page); await puertita(page).tap(); await expect(page.locator(".landing")).toHaveCount(0); };
/** Espera a que el primer disco esté en su lugar y la vista haya llegado al tocadiscos. */
const llegar = async (page: Page) => { await entrar(page); await expect.poll(async () => { const m = await mirar(page); return m.entrando === null && m.centro > 0.55; }, { timeout: 30_000 }).toBe(true); };

const dedos = async (page: Page) => {
  const cdp = await page.context().newCDPSession(page);
  const manda = (type: "touchStart" | "touchMove" | "touchEnd", ps: P[]) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: ps.map(([x, y], id) => ({ x, y, id })) });
  return {
    async arrastrar(a: P, b: P, apoyado = 0) {
      await manda("touchStart", [a]);
      if (apoyado) await page.waitForTimeout(apoyado);
      for (let i = 1; i <= 10; i++) await manda("touchMove", [[a[0] + ((b[0] - a[0]) * i) / 10, a[1] + ((b[1] - a[1]) * i) / 10]]);
      await page.waitForTimeout(150); // sin envión
      await manda("touchEnd", []);
    },
    async pellizcar([x, y]: P, de: number, hasta: number) {
      const par = (d: number): P[] => [[x - d / 2, y], [x + d / 2, y]];
      await manda("touchStart", [par(de)[0]]);
      await manda("touchStart", par(de));
      for (let i = 1; i <= 10; i++) await manda("touchMove", par(de + ((hasta - de) * i) / 10));
      await manda("touchEnd", []);
    },
  };
};
const cosa = async (page: Page, id: string) => (await mirar(page)).moviles.find((m) => m.id === id)!;

test("el cuarto ocupa la pantalla parada, se desliza y se pellizca", async ({ page }) => {
  await llegar(page);
  expect(await page.locator(".habitacion").evaluate((e) => { const r = e.getBoundingClientRect(); return [r.x, r.y, r.width, r.height, document.documentElement.scrollWidth].map(Math.round); })).toEqual([0, 0, 390, 700, 390]);
  const d = await dedos(page), antes = (await mirar(page)).centro;
  await d.arrastrar([330, 150], [130, 150]);
  await expect.poll(async () => (await mirar(page)).centro).toBeGreaterThan(antes + 0.1);
  await d.pellizcar([195, 350], 100, 200);
  await expect.poll(async () => (await mirar(page)).aumento).toBeGreaterThan(1.7);
  await d.pellizcar([195, 350], 340, 40);
  await expect.poll(async () => (await mirar(page)).aumento).toBeLessThan(0.4);
});

test("arrastrar mueve la vista; con el dedo apoyado, se lleva la cosa", async ({ page }) => {
  await llegar(page);
  const d = await dedos(page), antes = await cosa(page, "bollo"), centro = (await mirar(page)).centro;
  await d.arrastrar(antes.xy, [antes.xy[0] - 90, antes.xy[1] - 50]);
  await expect.poll(async () => (await mirar(page)).centro).toBeGreaterThan(centro + 0.04);
  const quieto = await cosa(page, "bollo");
  expect(quieto.p).toEqual(antes.p);
  await d.arrastrar(quieto.xy, [quieto.xy[0] - 70, quieto.xy[1] - 50], 600);
  await expect.poll(async () => (await cosa(page, "bollo")).p[0]).toBeLessThan(antes.p[0] - 0.1);
});

test("tocar anda igual que siempre: Pochi, la biblioteca, y tocar cerca de algo chico", async ({ page }) => {
  await llegar(page);
  const d = await dedos(page), bollo = await cosa(page, "bollo");
  // Al costado del bollo, sobre la alfombra.
  await page.touchscreen.tap(bollo.xy[0], bollo.xy[1] + 17);
  await expect(page.locator(".bollo")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator(".bollo")).toHaveCount(0);

  await d.arrastrar([350, 130], [20, 130]);
  await expect.poll(async () => (await mirar(page)).zoom).toBe(0);
  await page.touchscreen.tap(170, 400);
  await expect.poll(async () => (await mirar(page)).acercado).toBe(true);
  await page.getByRole("button", { name: "← Volver a la habitación" }).tap();
  await expect.poll(async () => (await mirar(page)).zoom).toBe(0);

  for (let i = 0; i < 2; i++) await d.arrastrar([30, 130], [360, 130]);
  const { caricias, xyPochi } = await mirar(page);
  await page.touchscreen.tap(xyPochi[0], xyPochi[1]);
  await expect.poll(async () => (await mirar(page)).caricias).toBe(caricias + 1);
});

test("en un teléfono lento, un toque corto no se confunde con un dedo apoyado", async ({ page }) => {
  await llegar(page);
  const disco = await cosa(page, "vinilo27");
  // El dedo se levanta a los 60 ms, pero la página se entera 600 ms después.
  await page.evaluate(async ([x, y]) => {
    const en = document.elementFromPoint(x, y)!, ya = performance.now();
    const manda = (tipo: string, cuando: number) => { const e = new PointerEvent(tipo, { bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: 1, isPrimary: true, pointerType: "touch" }); Object.defineProperty(e, "timeStamp", { value: cuando }); en.dispatchEvent(e); };
    HTMLElement.prototype.setPointerCapture = () => {};
    manda("pointerdown", ya);
    await new Promise((r) => setTimeout(r, 600));
    manda("pointerup", ya + 60);
  }, disco.lomo!);
  await expect.poll(async () => (await cosa(page, "vinilo27")).estado).toBe("mano");
});

test("con el celular parado se elige un disco y se vuelve", async ({ page }) => {
  await entrar(page);
  await page.locator(".objeto--discoteca").tap();
  await page.getByRole("button", { name: "Escuchar otra" }).tap();
  await page.getByRole("button", { name: "Ver Cine, 2026" }).tap();
  await expect(page.locator(".estuche")).toBeVisible();
  await page.getByRole("button", { name: "Ver los otros discos" }).tap();
  await page.getByRole("button", { name: "Volver a la habitación", exact: true }).tap();
  await expect(page.locator(".discoteca")).toHaveCount(0);
});

test("primero está la landing, y adentro el celular se puede girar", async ({ page }) => {
  await abrir(page);
  const landing = page.locator(".landing");
  await expect(landing.getByText("La Barra 4/12 (Haedo)")).toBeVisible();
  for (const red of ["Sesión en vivo", "spotify", "youtube music", "youtube", "instagram"]) await expect(landing.getByRole("link", { name: red, exact: true })).toBeVisible();
  await expect(page.locator("main")).toHaveAttribute("inert");
  await puertita(page).tap();
  await expect(landing).toHaveCount(0);
  await expect.poll(() => musica(page)).toMatch(/ (pua|suena)$/);
  await page.setViewportSize({ width: 800, height: 340 });
  await expect.poll(() => page.locator(".habitacion").evaluate((e) => { const r = e.getBoundingClientRect(); return [r.width, r.height]; })).toEqual([800, 340]);
  await expect(landing).toHaveCount(0);
  await expect(page.locator("main")).not.toHaveAttribute("inert");
});

test.describe("en la compu", () => {
  test.use({ viewport: { width: 1280, height: 720 }, isMobile: false, hasTouch: false });
  test("se entra directo, y la landing está en #pizarron", async ({ page }) => {
    await abrir(page);
    await expect(page.locator(".landing")).toHaveCount(0);
    await page.goto("/#pizarron");
    await page.getByRole("button", { name: "Entrar a la habitación" }).click();
    await expect(page.locator(".landing")).toHaveCount(0);
    await expect(page.locator("main")).not.toHaveAttribute("inert");
  });
});

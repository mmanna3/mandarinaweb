import { entrar, expect, mirar, test } from "./ayuda";

// El celular en la mano, parado: la página se dibuja girada para mirarla con el teléfono acostado (pantalla.ts).
test.use({ viewport: { width: 390, height: 700 }, isMobile: true, hasTouch: true });

test("con el celular parado, el cuarto entra acostado y se toca donde se ve", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await entrar(page);
  const h = await page.locator(".habitacion").evaluate((e: HTMLElement) => [e.offsetWidth, e.offsetHeight, document.documentElement.scrollWidth, document.documentElement.scrollHeight]);
  expect(h).toEqual([700, 390, 390, 700]);
  // Lo que en la página está en (x, y), en la pantalla parada está en (390 - y, x).
  const tocar = ([x, y]: [number, number]) => page.touchscreen.tap(390 - y, x);
  const { caricias, xyPochi } = await mirar(page);
  await tocar(xyPochi);
  await expect.poll(async () => (await mirar(page)).caricias).toBe(caricias + 1);
  await tocar([560, 175]); // la biblioteca
  await expect.poll(async () => (await mirar(page)).acercado).toBe(true);
  await page.getByRole("button", { name: "← Volver a la habitación" }).tap();
  await expect.poll(async () => (await mirar(page)).acercado).toBe(false);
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

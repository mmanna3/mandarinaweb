import type { Page } from "@playwright/test";
import { entrar as abrir, expect, mirar, musica, test } from "./ayuda";

// El celular en la mano, parado: la página se dibuja girada para mirarla con el teléfono acostado (pantalla.ts).
test.use({ viewport: { width: 390, height: 700 }, isMobile: true, hasTouch: true });

/** Un iPhone no deja poner la página en pantalla completa. */
const comoIphone = (page: Page) => page.addInitScript(() => Object.defineProperty(document, "fullscreenEnabled", { get: () => false }));
const puertita = (page: Page) => page.getByRole("button", { name: "Entrar a la habitación" });
const entrar = async (page: Page) => { await comoIphone(page); await abrir(page); await puertita(page).tap(); await expect(page.locator(".landing")).toHaveCount(0); };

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

test("primero está la landing; si la pantalla gira se vuelve a ella, y al trabarla vuelve el cuarto", async ({ page }) => {
  await comoIphone(page);
  await abrir(page);
  await expect(page.getByText("bloqueá la rotación")).toHaveCount(0);
  await expect(page.locator("main")).toHaveAttribute("inert");
  await puertita(page).tap();
  await expect(page.locator(".landing")).toHaveCount(0);
  // Después de girar queda justo en su lugar.
  expect(await page.locator(".habitacion").evaluate((e) => { const r = e.getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map(Math.round); })).toEqual([0, 0, 390, 700]);
  await expect.poll(() => musica(page)).toMatch(/ (pua|suena)$/);

  await page.setViewportSize({ width: 800, height: 340 });
  const landing = page.locator(".landing");
  await expect(landing.getByText("Mr Jones 20/11")).toBeVisible();
  await expect(landing.getByText("La Barra 4/12 (Haedo)")).toBeVisible();
  for (const red of ["Sesión en vivo", "spotify", "youtube music", "youtube", "instagram"]) await expect(landing.getByRole("link", { name: red, exact: true })).toBeVisible();
  // Sin trabar la rotación la puerta no abre: muestra el botón que la traba.
  await landing.getByRole("button", { name: "Entrar a la habitación" }).tap();
  await expect(landing.getByText("El botoncito es parecido a este:")).toBeVisible();
  await expect(landing.getByRole("img", { name: /celular con flechas/ })).toBeVisible();
  expect(await musica(page)).toMatch(/ (pua|suena)$/);

  await page.setViewportSize({ width: 390, height: 700 });
  await expect(landing).toHaveCount(0);
  await expect(page.locator("main")).not.toHaveAttribute("inert");
});

test("en Android, entrar pone la pantalla completa", async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(document, "fullscreenEnabled", { get: () => true }));
  await abrir(page);
  await puertita(page).tap();
  await expect.poll(() => page.evaluate(() => !!document.fullscreenElement)).toBe(true);
  // Al salir de la pantalla completa con el celu acostado, la puerta la vuelve a poner.
  await page.evaluate(() => document.exitFullscreen());
  await page.setViewportSize({ width: 800, height: 340 });
  await page.getByRole("button", { name: "Entrar a la habitación" }).tap();
  await expect(page.locator(".landing")).toHaveCount(0);
});

test("si la pantalla gira mientras se cruza la puerta, la landing queda entera y se puede volver", async ({ page }) => {
  await comoIphone(page);
  await abrir(page);
  await puertita(page).tap();
  await page.setViewportSize({ width: 800, height: 340 });
  await puertita(page).tap();
  await expect(page.getByText("El botoncito es parecido a este:")).toBeVisible();
  await page.setViewportSize({ width: 390, height: 700 });
  await expect(page.locator(".landing")).toHaveCount(0);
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

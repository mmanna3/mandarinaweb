import type { Page } from "@playwright/test";
import { contador, enChiquito, entrar, expect, mirar, rasguear, seguir, test, vivo } from "./ayuda";

test("Pochi: a la tercera caricia, gajo; se guarda y se borra al empezar de nuevo", async ({ page }) => {
  await entrar(page);
  for (let i = 1; i <= 3; i++) {
    // Mientras hace lo suyo no atiende: se la toca hasta que cuenta.
    await expect(async () => {
      if ((await mirar(page)).caricias < i) await page.mouse.click(...(await mirar(page)).xyPochi);
      expect((await mirar(page)).caricias).toBe(i);
    }).toPass({ intervals: [300] });
  }
  await seguir(page, "Hacer enojar a La Pochi");
  await expect(contador(page)).toHaveText("gajos 1/9");
  await page.waitForTimeout(700); // el estado del cuarto se guarda un ratito después
  await page.reload();
  await vivo(page);
  await expect(contador(page)).toHaveText("gajos 1/9");
  expect((await mirar(page)).caricias).toBe(3);

  await contador(page).click();
  await expect(page.locator(".lista-gajos li")).toHaveText(["Hacer enojar a La Pochi"]);
  await page.keyboard.press("Escape");
  await expect(page.locator(".lista-gajos")).toHaveCount(0);

  await page.getByRole("button", { name: "Empezar de nuevo" }).click();
  // Pregunta antes, y se puede seguir como estaba.
  await expect(page.getByRole("dialog", { name: "¿Empezar de nuevo?" })).toBeVisible();
  await page.getByRole("button", { name: "Seguir acá" }).click();
  await expect(contador(page)).toHaveText("gajos 1/9");
  await page.getByRole("button", { name: "Empezar de nuevo" }).click();
  await page.getByRole("button", { name: "Sí", exact: true }).click();
  await expect(contador(page)).toHaveText("gajos 0/9");
  await expect(contador(page)).toBeDisabled();
});

test("guillotina: se corta de a uno, se puede seguir otro día y al tercero hay gajo", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await entrar(page);
  await page.mouse.click(...(await mirar(page)).xyEstante);
  await page.getByRole("button", { name: "Usar" }).click();
  await page.getByRole("button", { name: "Listo, ya está" }).click();
  await expect.poll(async () => (await mirar(page)).cortados).toBe(1);
  await page.waitForTimeout(700);
  await page.reload();
  await vivo(page);
  await page.mouse.click(...(await mirar(page)).xyEstante);
  await page.getByRole("button", { name: "Seguir" }).click();
  await expect.poll(async () => (await mirar(page)).cortados).toBe(2);
  await page.getByRole("button", { name: "Seguir" }).click();
  await expect.poll(async () => (await mirar(page)).cortados).toBe(3);
  await page.getByRole("button", { name: "Listo, ya está" }).click();
  await seguir(page, "Cortar las cabezas de la serpiente");
});

/** Se para frente a la guitarra. */
const acercarse = async (page: Page) => {
  const { width: w, height: h } = page.viewportSize()!;
  await page.mouse.click(w * 0.925, h * 0.36);
  await expect.poll(async () => (await mirar(page)).acercado).toBe(true);
  await expect.poll(async () => (await mirar(page)).zoom).toBe(1);
};
/** Cuatro rasguidos, a un ritmo tranquilo. */
const cuatroAcordes = async (page: Page) => {
  const movidas: Promise<void>[] = [];
  for (let i = 0; i < 4; i++) {
    movidas.push(...await rasguear(page));
    await page.waitForTimeout(700);
  }
  await Promise.all(movidas);
};

test("guitarra: hay que acercarse, y los cuatro acordes dan gajo", async ({ page }) => {
  await entrar(page);
  await acercarse(page);
  await cuatroAcordes(page);
  await seguir(page, "Tocar El Sensei");
});

test("guitarra: si el cuarto se traba, cuenta el ritmo de la mano", async ({ page }) => {
  await entrar(page);
  await acercarse(page);
  // Se traba 1,5 segundos en medio de los rasguidos: los avisos llegan tarde y todos juntos.
  const traba = page.evaluate(() => { setTimeout(() => { const t = performance.now(); while (performance.now() - t < 1500); }, 400); });
  await Promise.all([traba, cuatroAcordes(page)]);
  await seguir(page, "Tocar El Sensei");
});

test("un día completo despierto da gajo", async ({ page }) => {
  await entrar(page);
  await page.evaluate(() => window.cuarto.cielo.saltar(479));
  await seguir(page, "Estar despierto un día completo");
});

test("fumar dos porros da gajo, y no se puede saltear", async ({ page }) => {
  await entrar(page);
  await page.evaluate(() => window.gajos.fumar()); // el primero, de otra visita
  await page.getByRole("button", { name: "Ver el frasco de Purple Kush" }).press("Enter");
  await page.getByRole("button", { name: "Fumar" }).click();
  await page.keyboard.press("Escape");
  await expect(page.locator(".frasco.fumando")).toBeVisible();
  await enChiquito(page, async () => {
    await page.evaluate(() => window.fumada.ir(20.5));
    await expect(page.locator(".frasco")).toHaveCount(0);
    expect((await mirar(page)).viaje).toBe(true);
    await expect.poll(async () => (await mirar(page)).viaje).toBe(false);
  });
  await seguir(page, "Fumar 2 porros");
});

test("el porro se arma con la mano: se pica, se enrola y se prende", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("mandarina:armados:v1", "3")); // al cuarto, el encendedor falla la primera
  await entrar(page);
  await page.getByRole("button", { name: "Ver el frasco de Purple Kush" }).press("Enter");
  await page.getByRole("button", { name: "Fumar" }).click();
  const segundo = () => page.evaluate(() => window.fumada.segundo()), guia = (q: string) => page.locator(`.frasco__guia--${q}`);
  const { width: w, height: h } = page.viewportSize()!;
  await page.evaluate(() => window.fumada.ir(3));
  await expect(guia("picar")).toBeVisible();
  await page.mouse.move(w / 2, h / 2);
  await page.mouse.down();
  for (let i = 0; i < 40 && (await segundo()) < 4.8; i++) { await page.mouse.move(w / 2 + (i % 2 ? 90 : 0), h / 2, { steps: 4 }); await page.waitForTimeout(30); }
  expect(await segundo()).toBeGreaterThanOrEqual(4.8);
  await page.mouse.up();
  await expect(guia("picar")).toHaveCount(0);
  await page.evaluate(() => window.fumada.ir(8.5));
  await expect(guia("enrolar")).toBeVisible();
  for (let i = 0; i < 20 && (await segundo()) < 10.2; i++) await page.keyboard.press("ArrowDown");
  await expect(guia("enrolar")).toHaveCount(0);
  await page.evaluate(() => window.fumada.ir(12.6));
  await expect(guia("prender")).toBeVisible();
  // La primera vez solo salta la chispa.
  await page.evaluate(() => { for (const n of [1, 2]) { window.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter" })); if (n === 1) Object.assign(window, { trasLaPrimera: window.fumada.segundo() }); } });
  expect(await page.evaluate(() => (window as unknown as { trasLaPrimera: number }).trasLaPrimera)).toBeLessThan(12.74);
  await expect(guia("prender")).toHaveCount(0);
});

test("con los nueve, la mandarina está completa", async ({ page }) => {
  await entrar(page);
  const ids = ["pochi", "porros", "dia", "mate", "fuego", "cortinas", "desayuno", "sensei", "serpiente"];
  await page.evaluate((ids) => { localStorage.setItem("mandarina:gajos:v1", JSON.stringify({ ganados: ids, vistos: 8, porros: 2 })); }, ids);
  await page.reload();
  await seguir(page, "Cortar las cabezas de la serpiente");
  await contador(page).click();
  await expect(page.getByRole("heading", { name: "¡Mandarina completa!" })).toBeVisible();
  await expect(page.locator(".lista-gajos li")).toHaveCount(9);
});

import type { Page } from "@playwright/test";
import { entrar, expect, mirar, seguir, test, contador, vivo } from "./ayuda";

const BAILABA = "spotify:track:2tRzVTAlT1XN3XhGFzsS0c", FRESAS = "spotify:track:4DZjukxjfBhhJpQI7Yy6wi";
const suena = (page: Page) => page.evaluate(() => window.sp?.uris.at(-1));

test("carga, y la física viene en su propio archivo", async ({ page }) => {
  const wasm = page.waitForResponse((r) => r.url().endsWith(".wasm"));
  await entrar(page);
  expect((await wasm).headers()["content-type"]).toContain("application/wasm");
  await expect(contador(page)).toHaveText("gajos 0/9");
  await expect(contador(page)).toBeDisabled();
  await expect(page.locator(".cartelito")).toHaveText(["Escuchar", "Letras", "Ver en YouTube"]);
});

test("se puede compartir: título, descripción e imagen", async ({ page, request }) => {
  await page.goto("/");
  await expect(page).toHaveTitle("Mandarina Extrema");
  const imagen = await page.locator('meta[property="og:image"]').getAttribute("content");
  expect(imagen).toBe("https://mandarinaextrema.com.ar/compartir.jpg");
  expect((await request.get("/compartir.jpg")).ok()).toBe(true);
  await vivo(page);
});

test("letras: abrir una, leerla, escucharla y volver", async ({ page }) => {
  await entrar(page);
  await page.getByRole("button", { name: "Letras", exact: true }).press("Enter");
  await page.getByRole("button", { name: "Leer Frases y fresas" }).click();
  await expect(page.locator(".cuaderno p").first()).toBeVisible();
  await page.locator(".cuaderno__play").click();
  await expect.poll(() => suena(page)).toBe(FRESAS);
  await page.keyboard.press("Escape");
  await expect(page.locator(".cuaderno")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(page.locator(".letras")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Letras", exact: true })).toBeFocused();
});

test("un disco de la banda sacado del mueble va al tocadiscos", async ({ page }) => {
  await entrar(page);
  const v = (await mirar(page)).moviles.find((m) => m.id === "vinilo3")!;
  await page.mouse.click(...v.xy);
  const ficha = page.locator(".libro-mano");
  await expect(ficha.getByRole("heading")).toHaveText("Alien");
  await ficha.getByRole("button", { name: "Escuchar" }).click();
  await expect(page.locator(".plato h2")).toContainText("Alien");
  await expect(page.locator(".plato--listo.plato--gira")).toBeVisible();
});

test("todos los discos de la banda se pueden sacar, también los que están detrás de la planta", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await entrar(page);
  const discos = (await mirar(page)).moviles.filter((m) => m.album);
  expect(discos.length).toBeGreaterThan(5);
  const enMano = async () => (await mirar(page)).moviles.find((m) => m.estado === "mano")?.id;
  for (const d of discos) {
    // A alguno lo tapa una hoja por el medio: se prueba a lo largo del lomo, y tocar la hoja solo riega.
    for (const dy of [0, 12, -12, 24, -24]) {
      await page.mouse.click(d.lomo![0], d.lomo![1] + dy);
      await page.waitForTimeout(150);
      const cual = await enMano();
      if (cual === d.id) break;
      // Tocó el de al lado: se guarda y se sigue probando.
      if (cual) { await page.getByRole("button", { name: "Volver a guardarlo" }).click(); await expect.poll(enMano).toBeUndefined(); }
    }
    expect(await enMano()).toBe(d.id);
    await page.getByRole("button", { name: "Volver a guardarlo" }).click();
    await expect.poll(enMano).toBeUndefined();
  }
});

test("el tocadiscos: están todas las tapas, sale el vinilo y recién ahí suena; del disco largo se elige el tema", async ({ page }) => {
  await entrar(page);
  await expect.poll(() => suena(page)).toBe(BAILABA);
  await page.evaluate(() => window.sp.avisa(500));
  await page.getByRole("button", { name: "Escuchar", exact: true }).press("Enter");
  await expect(page.locator(".suelta")).toHaveCount(14);
  await page.getByRole("button", { name: "Poner Alien, 2021" }).click();
  await expect(page.locator(".suelta").first()).toBeHidden();
  const pedidos = () => page.evaluate(() => window.sp.pedidos.length), antes = await pedidos();
  await expect.poll(() => suena(page)).not.toBe(BAILABA);
  expect(await pedidos()).toBe(antes); // cargado, pero en silencio
  await expect(page.locator(".plato--listo.plato--gira")).toBeVisible();
  await expect.poll(() => page.evaluate((n) => window.sp.pedidos.slice(n), antes)).toEqual(["play"]);
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Poner un departamento con paredes verdes" }).click();
  await page.locator(".plato__temas button", { hasText: "frases y fresas" }).click();
  await expect.poll(() => suena(page)).toBe(FRESAS);
  await page.getByRole("button", { name: "Leer la letra" }).click();
  await expect(page.locator(".cuaderno h2, .cuaderno__titulo").first()).toContainText(/frases y fresas/i);
});

test("escuchar entera Canción para desayunar da su gajo", async ({ page }) => {
  await entrar(page);
  await page.getByRole("button", { name: "Escuchar", exact: true }).press("Enter");
  await page.getByRole("button", { name: "Poner Canción para desayunar" }).click();
  await expect.poll(() => suena(page)).toMatch(/5AhoC5P737wtVwDU2dBkbr|0Fs2ZoQI33FNBLb0amhrB8/);
  for (let p = 500; p <= 4000; p += 500) { await page.evaluate((x) => window.sp.avisa(x), p); await page.waitForTimeout(400); }
  await seguir(page, "Escuchar Canción para desayunar");
});

test("al entrar suena Ella bailaba, sigue con otra, y la próxima visita retoma la que sonaba", async ({ page }) => {
  await entrar(page);
  await expect.poll(() => suena(page)).toBe(BAILABA);
  // El navegador no la deja sonar hasta que se toca algo: ese toque la vuelve a pedir.
  const pedidos = () => page.evaluate(() => window.sp.pedidos.filter((p) => p === "play").length);
  await expect.poll(pedidos).toBe(1);
  await page.keyboard.press("Shift");
  await expect.poll(pedidos).toBe(2);
  await page.evaluate(() => { window.sp.avisa(500); window.sp.avisa(4000); });
  await expect.poll(() => suena(page)).not.toBe(BAILABA);
  const segunda = await suena(page);
  await page.reload();
  await vivo(page);
  await expect.poll(() => suena(page)).toBe(segunda);
  await page.getByRole("button", { name: "Apagar la música" }).click();
  await expect(page.locator(".reproductor")).toBeHidden();
});

test("el bollo dice otra cosa cada vez, también en la visita siguiente", async ({ page }) => {
  await entrar(page);
  const abrir = async () => {
    await page.mouse.click(...(await mirar(page)).moviles.find((m) => m.id === "bollo")!.xy);
    const texto = await page.locator(".bollo__texto").textContent();
    await page.keyboard.press("Escape");
    await expect(page.locator(".bollo")).toHaveCount(0);
    return texto;
  };
  const leidos = [await abrir(), await abrir()];
  await page.reload();
  await vivo(page);
  leidos.push(await abrir());
  expect(new Set(leidos).size).toBe(3);
});

test("el libro de las mandarinas se saca del estante, se abre y se hojea", async ({ page }) => {
  await entrar(page);
  await page.mouse.click(...(await mirar(page)).xyEscritos);
  await expect.poll(async () => (await mirar(page)).acercado).toBe(true);
  // Al acercarse, la vista sigue al mouse: se le apunta hasta que queda quieta.
  let antes = [0, 0];
  await expect.poll(async () => {
    const xy = (await mirar(page)).xyEscritos, quieto = Math.hypot(xy[0] - antes[0], xy[1] - antes[1]) < 1;
    antes = xy;
    await page.mouse.move(...xy);
    return quieto;
  }, { intervals: [600] }).toBe(true);
  await page.mouse.click(...(await mirar(page)).xyEscritos);
  await page.getByRole("button", { name: "Abrir", exact: true }).click();
  const cara = page.locator(".tomo__cara[aria-hidden=false]");
  await expect(cara.filter({ hasText: "acá yacen" })).toHaveText("acá yacen algunos escritos");
  await page.getByRole("button", { name: "Hoja siguiente" }).click();
  await expect(cara.filter({ hasText: "había una vez" })).toHaveText("había una vez...");
  await page.getByRole("button", { name: "Hoja siguiente" }).click();
  await expect(cara.filter({ hasText: "Las cosas que se terminan" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator(".escritos")).toHaveCount(0);
});

test("sin WebGL queda la foto, y los discos y las letras funcionan igual", async ({ browser }) => {
  const page = await browser.newPage();
  await page.addInitScript(() => {
    const antes = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, t: string, ...a: unknown[]) { return t.startsWith("webgl") ? null : (antes as (...x: unknown[]) => unknown).call(this, t, ...a); } as typeof antes;
  });
  await page.goto("/");
  await expect(page.locator(".cuarto__img")).toBeVisible();
  await page.getByRole("button", { name: "Letras", exact: true }).press("Enter");
  await expect(page.locator(".hoja")).not.toHaveCount(0);
  await page.close();
});

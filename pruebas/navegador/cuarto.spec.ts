import { contador, enChiquito, entrar, expect, mirar, seguir, test, vivo } from "./ayuda";

const RAPIDO = { reducedMotion: "reduce" } as const;
const PRENDIDO = { timeout: process.env.CI ? 150_000 : 30_000 };

test("tocar la planta la riega, y las hojas no se arrancan", async ({ page }) => {
  await page.emulateMedia(RAPIDO);
  await entrar(page);
  const { xyPlanta, moviles } = await mirar(page), hoja = moviles.find((m) => m.id === "hoja0")!;
  await page.mouse.click(...xyPlanta);
  await expect.poll(async () => (await mirar(page)).agua).toBe(1);
  // Arrastrar una hoja no hace nada; tocarla riega.
  await page.mouse.move(...hoja.xy);
  await page.mouse.down();
  await page.mouse.move(hoja.xy[0] + 120, hoja.xy[1] - 60, { steps: 6 });
  await page.mouse.up();
  await page.mouse.click(...hoja.xy);
  await expect.poll(async () => (await mirar(page)).agua).toBe(2);
  expect((await mirar(page)).moviles.filter((m) => m.id.startsWith("hoja") && m.estado !== "guardado")).toEqual([]);
  await page.waitForTimeout(700);
  await page.reload();
  await vivo(page);
  expect((await mirar(page)).agua).toBe(2);
});

test("la tercera regada rebalsa, apaga el fuego y da gajo", async ({ page }) => {
  await entrar(page);
  const [x, y] = (await mirar(page)).moviles.find((m) => m.id === "porro")!.xy;
  await page.mouse.move(x, y);
  await page.mouse.down();
  const { width: w, height: h } = page.viewportSize()!;
  const hasta = [x - w * 0.058, y + h * 0.02]; // en la alfombra, entre el cenicero y los bollos
  await page.mouse.move(hasta[0], hasta[1], { steps: 10 });
  // El porro sigue al mouse de atrás: se lo suelta recién cuando llegó.
  await expect.poll(async () => { const { xy } = (await mirar(page)).moviles.find((m) => m.id === "porro")!; return Math.hypot(xy[0] - hasta[0], xy[1] - hasta[1]); }).toBeLessThan(w * 0.03);
  await page.mouse.up();
  await enChiquito(page, () => expect.poll(async () => (await mirar(page)).fuego, PRENDIDO).toBeGreaterThan(0));
  const regar = page.getByRole("button", { name: "Regar la planta" });
  for (let i = 0; i < 3; i++) await regar.press("Enter");
  await expect.poll(async () => (await mirar(page)).agua, PRENDIDO).toBe(3);
  await expect.poll(async () => (await mirar(page)).fuego, PRENDIDO).toBe(0);
  await seguir(page, "Apagar el fuego");
  await expect(contador(page)).toHaveText("gajos 1/9");
});

for (const id of ["mate", "porro", "bollo", "lampara"]) test(`no se pierde atrás del sillón: ${id}`, async ({ page }) => {
  await entrar(page);
  const { width: w, height: h } = page.viewportSize()!, de = (await mirar(page)).moviles.find((m) => m.id === id)!.xy;
  await page.mouse.move(...de);
  await page.mouse.down();
  await page.mouse.move(w * 0.2, h * 0.38, { steps: 8 }); // contra la ventana, justo arriba del respaldo
  await page.waitForTimeout(400);
  await page.mouse.up();
  await page.waitForTimeout(process.env.CI ? 8000 : 3500);
  const { p } = (await mirar(page)).moviles.find((m) => m.id === id)!;
  expect(p[2] < 0.36 && p[0] > -2.4 && p[0] < -0.45 && p[1] < 0.85, `quedó en ${p}`).toBe(false);
});

test("lo que ya había quedado atrás del sillón vuelve a su lugar", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("mandarina:habitacion:v1", JSON.stringify({ o: { porro: [-1.4, 0.02, 0.15, 0, 0, 0, 1] } })));
  await entrar(page);
  await expect.poll(async () => (await mirar(page)).moviles.find((m) => m.id === "porro")!.p[2]).toBeGreaterThan(0.7);
});

test("las chicas y Pochi: la primera caricia le gusta, la segunda no, y no da gajo", async ({ page }) => {
  await page.emulateMedia(RAPIDO);
  await entrar(page);
  await page.evaluate(() => window.cuarto.chicas.venir(true));
  await expect.poll(async () => (await mirar(page)).chicas.sentadas).toBe(true);
  for (const [n, contesta] of [[1, /^nada$/], [2, /rasguñón|mordisco/]] as const) {
    await page.evaluate((r) => window.cuarto.chicas.saltarA(5, r), n);
    await expect.poll(async () => (await mirar(page)).chicas.caricias).toBe(n);
    expect((await mirar(page)).chicas.contesta ?? "nada").toMatch(contesta);
  }
  expect((await mirar(page)).caricias).toBe(0);
  await expect(contador(page)).toHaveText("gajos 0/9");
});

test("con Reducir movimiento, el cuarto se mueve igual: el vinilo, el humo y la tele", async ({ page }) => {
  await page.emulateMedia(RAPIDO);
  await entrar(page);
  const humo = () => page.locator("canvas.humo").evaluate((c: HTMLCanvasElement) => c.toDataURL());
  const antes = await humo();
  await expect.poll(async () => (await humo()) !== antes).toBe(true);
  const tele = () => page.locator(".tele__brillo").evaluate((e) => Number(e.getAnimations()[0].currentTime)), va = await tele(); // avanza junto con el dibujo del cuarto
  await expect.poll(tele).toBeGreaterThan(va);
  await page.mouse.click(...(await mirar(page)).xyPochi); // la música arranca con el primer toque
  await expect.poll(async () => (await mirar(page)).tocadiscos.gira).toBe(true);
});

test("acariciar a Pochi no pixela el cuarto, aunque el teléfono vaya a 30 cuadros por segundo", async ({ page }) => {
  await page.addInitScript(() => { // un cuadro sí y uno no, como un iPhone ahorrando batería
    const pedir = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (f) => pedir(() => pedir(f));
  });
  await entrar(page);
  const { width: w, height: h } = page.viewportSize()!, { xyPochi } = await mirar(page);
  const puntos = () => page.locator("canvas").evaluateAll((todos) => Math.max(...todos.map((c) => (c as HTMLCanvasElement).width)));
  const nitido = await puntos();
  expect(nitido).toBeGreaterThanOrEqual(w);
  for (let i = 0; i < 2; i++) { await page.mouse.click(...xyPochi); await page.waitForTimeout(1500); }
  // Y moviendo algo un buen rato.
  const [x, y] = (await mirar(page)).moviles.find((m) => m.id === "bollo")!.xy;
  await page.mouse.move(x, y);
  await page.mouse.down();
  for (let i = 0; i < 40; i++) { await page.mouse.move(x + Math.sin(i / 3) * w * 0.05, y - h * 0.1); await page.waitForTimeout(50); }
  await page.mouse.up();
  expect(await puntos()).toBe(nitido);
});

test("llegar con el teclado a algo que asoma por abajo no corre el cuarto", async ({ page }) => {
  await entrar(page);
  await page.locator(".objeto--letras").evaluate((b: HTMLElement) => b.focus());
  const falta = await page.locator(".cuarto__fondo").evaluate((c) => { const { left, top, right, bottom } = c.getBoundingClientRect(); return Math.max(left, top, innerWidth - right, innerHeight - bottom); });
  expect(falta, "el fondo llega a los cuatro bordes").toBeLessThan(1);
});

import type { Page } from "@playwright/test";
import { contador, enChiquito, entrar, expect, mirar, musica, rasguear, seguir, test, vivo } from "./ayuda";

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

test("guitarra: un toque suena entero, y las marcas dicen cuántos acordes van", async ({ page }) => {
  await entrar(page);
  await acercarse(page);
  const { width: w, height: h } = page.viewportSize()!, cuerdas = page.locator(".cuerdas--guitarra"), suenan = () => cuerdas.evaluate((s) => [...s.querySelectorAll("line")].filter((l) => l.getAnimations().length).length);
  const [x, y] = await cuerdas.evaluate((s) => { const a = s.children[2].getBoundingClientRect(); return [a.x + a.width / 2, a.y + a.height / 2]; });
  expect(x > 0 && x < w && y > 0 && y < h).toBe(true);
  await page.mouse.move(x, y);
  // Al llegar, el mouse ya puede haber rasgueado uno.
  const habia = Number(await cuerdas.getAttribute("data-van"));
  for (const van of [habia + 1, habia + 2]) {
    await page.waitForTimeout(700);
    await page.mouse.down();
    expect(await suenan()).toBe(6);
    await page.mouse.up();
    await expect(cuerdas).toHaveAttribute("data-van", String(van));
  }
  await expect(cuerdas.locator("ellipse").nth(habia + 1)).toHaveCSS("opacity", "1");
  await expect(cuerdas.locator("ellipse").nth(habia + 2)).toHaveCSS("opacity", "0.28");
  // Si se deja de tocar, se apagan y no queda nada dibujado.
  await expect(cuerdas).toHaveAttribute("data-van", "0", { timeout: 12_000 });
  await expect(cuerdas).toHaveCSS("visibility", "hidden");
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

test("fumar dos porros da gajo, y una vez prendido no se puede dejar", async ({ page }) => {
  await entrar(page);
  await page.evaluate(() => window.gajos.fumar()); // el primero, de otra visita
  await page.getByRole("button", { name: "Ver el frasco de Purple Kush" }).press("Enter");
  await page.getByRole("button", { name: "Fumar" }).click();
  await page.evaluate(() => window.fumada.ir(14.5));
  await expect(page.getByRole("button", { name: "Dejar el porro" })).toHaveCount(0);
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

/** Qué tan claro es lo que se ve del cuarto, de 0 a 255: el papel es mucho más claro que el cuarto. */
const claridad = async (page: Page) => {
  const foto = (await page.locator(".cuarto__vivo").screenshot({ scale: "css" })).toString("base64");
  return page.evaluate(async (foto) => {
    const i = await createImageBitmap(await (await fetch(`data:image/png;base64,${foto}`)).blob()), c = new OffscreenCanvas(64, 64), g = c.getContext("2d")!;
    g.drawImage(i, 0, 0, 64, 64);
    const d = g.getImageData(0, 0, 64, 64).data; let suma = 0;
    for (let k = 0; k < d.length; k += 4) suma += 0.3 * d[k] + 0.59 * d[k + 1] + 0.11 * d[k + 2];
    return suma / (d.length / 4);
  }, foto);
};

test("con la índica el cuarto queda en líneas, sin volver a dibujarse ni poder tocarse, y después vuelve", async ({ page }) => {
  await entrar(page);
  expect(await claridad(page)).toBeLessThan(140);
  await page.evaluate(() => window.cuarto.viajar(true));
  await expect(page.locator(".cuarto__camara")).toHaveAttribute("inert", "");
  await page.waitForTimeout(5000);
  const { dibujos } = await mirar(page);
  expect(await claridad(page)).toBeGreaterThan(180);
  await page.waitForTimeout(1000);
  expect((await mirar(page)).dibujos).toBe(dibujos); // el cuarto está quieto: solo tiembla el trazo
  await expect.poll(async () => (await mirar(page)).viaje, { timeout: process.env.CI ? 150_000 : 30_000 }).toBe(false);
  await expect(page.locator(".cuarto__camara")).not.toHaveAttribute("inert", "");
  await expect.poll(() => claridad(page)).toBeLessThan(140);
});

test("si la pantalla cambia de tamaño mientras está en líneas, se vuelve a dibujar", async ({ page }) => {
  await entrar(page);
  await page.evaluate(() => window.cuarto.viajar(true));
  await page.waitForTimeout(2000);
  const { dibujos } = await mirar(page);
  await page.setViewportSize({ width: 390, height: 760 });
  await expect.poll(async () => (await mirar(page)).dibujos).toBeGreaterThan(dibujos);
  expect((await mirar(page)).viaje).toBe(true);
  await expect.poll(async () => (await mirar(page)).viaje, { timeout: process.env.CI ? 150_000 : 30_000 }).toBe(false);
});

/** Abre el frasco y empieza a armar. */
const armar = async (page: Page) => {
  await entrar(page);
  await page.getByRole("button", { name: "Ver el frasco de Purple Kush" }).press("Enter");
  await page.getByRole("button", { name: "Fumar" }).click();
};
const segundo = (page: Page) => page.evaluate(() => window.fumada.segundo());

test("el porro se arma con la mano: se pica, se enrola, se saca la chispa y se acerca la llama", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("mandarina:armados:v1", "3")); // al cuarto, el encendedor falla la primera
  await armar(page);
  const guia = (q: string) => page.locator(`.frasco__guia--${q}`), donde = () => page.evaluate(() => window.fumada.donde());
  /** Arrastra de a poco hasta que el tiempo llegue a `hasta`. */
  const mover = async (camino: (i: number) => [number, number], hasta: number) => {
    await page.mouse.move(...camino(0)); await page.mouse.down();
    for (let i = 1; i < 400 && (await segundo(page)) < hasta; i++) { await page.mouse.move(...camino(i)); await page.waitForTimeout(20); }
    await page.mouse.up();
    expect(await segundo(page)).toBeGreaterThanOrEqual(hasta);
  };
  await page.evaluate(() => window.fumada.ir(3.1));
  await expect(guia("picar")).toBeVisible();
  // Si no hace nada, espera: primero las flechitas y después el cartel.
  await expect(page.locator(".frasco__cartel")).toHaveText("girá la tapa");
  expect(await segundo(page)).toBeCloseTo(3.2, 5);
  const tapa = await donde();
  await mover((i) => [tapa.x + Math.sin(i / 3) * 70, tapa.y + Math.cos(i / 3) * 45], 4.8);
  await expect(page.locator(".frasco__cartel")).toHaveCount(0);

  await page.evaluate(() => window.fumada.ir(8.5));
  await expect(guia("enrolar")).toBeVisible();
  const papel = await donde();
  await mover((i) => [papel.x, papel.y + Math.sin(i / 2) * 60], 10.2);

  await page.evaluate(() => window.fumada.ir(12.6));
  await expect(guia("chispa")).toBeVisible();
  const deslizar = async () => { await page.mouse.move(200, 200); await page.mouse.down(); await page.mouse.move(200, 240, { steps: 4 }); await page.mouse.up(); };
  await deslizar();
  expect(await segundo(page)).toBeLessThan(12.74); // la primera vez solo salta la chispa
  await deslizar();
  await expect(guia("acercar")).toBeVisible();
  // Lejos de la punta no prende. El encendedor se lleva desde cualquier lado.
  await page.waitForTimeout(400);
  expect(await segundo(page)).toBeCloseTo(13.1, 5);
  const { largo, giro } = await donde(), a = (giro * Math.PI) / 180, paso = largo / 0.8 / 12;
  await mover((i) => [200 + Math.cos(a) * paso * Math.min(i, 12), 300 + Math.sin(a) * paso * Math.min(i, 12)], 14.3);
  await expect(page.getByRole("button", { name: "Dejar el porro" })).toHaveCount(0);
});

test("el porro también se arma con el teclado", async ({ page }) => {
  await armar(page);
  const apretar = async (teclas: string[], desde: number, hasta: number) => {
    await page.evaluate((s) => window.fumada.ir(s), desde);
    await expect(page.locator(".frasco__guia")).toBeVisible();
    // Por tiempo y no por cantidad: en GitHub se dibujan pocos cuadros por segundo, y cada uno avanza solo un poco.
    const tope = Date.now() + 60_000;
    for (let i = 0; Date.now() < tope && (await segundo(page)) < hasta; i++) { await page.keyboard.press(teclas[i % teclas.length]); await page.waitForTimeout(30); }
    expect(await segundo(page)).toBeGreaterThanOrEqual(hasta);
  };
  await apretar(["ArrowRight"], 3.1, 4.8);
  await apretar(["ArrowDown", "ArrowUp"], 8.5, 10.2);
  await apretar(["Enter"], 12.6, 12.74);
  await expect(page.locator(".frasco__guia--acercar")).toBeVisible();
  for (const t of ["ArrowLeft", "ArrowUp"]) for (let i = 0; i < 4; i++) await page.keyboard.press(t);
  await expect.poll(() => segundo(page)).toBeGreaterThanOrEqual(14.3);
});

test("la tapa del picador aplasta al cogollo: nunca lo atraviesa", async ({ page }) => {
  await armar(page);
  for (const s of [2.55, 2.65, 2.75, 2.85, 2.95]) {
    const asoma = await page.evaluate((s) => new Promise<number>((listo) => { window.fumada.ir(s); const n = window.fumada.dibujos(), ver = () => (window.fumada.dibujos() > n ? listo(window.fumada.asoma()) : requestAnimationFrame(ver)); ver(); }), s);
    expect(asoma, `en el segundo ${s}`).toBeLessThan(0);
  }
});

test("mientras espera, el porro casi no se dibuja", async ({ page }) => {
  await armar(page);
  await page.evaluate(() => window.fumada.ir(3.1));
  await expect(page.locator(".frasco__cartel")).toBeVisible();
  await page.waitForTimeout(16_000); // ya se cansó de insinuar el gesto
  const antes = await page.evaluate(() => window.fumada.dibujos());
  await page.waitForTimeout(2000);
  expect(await page.evaluate(() => window.fumada.dibujos()) - antes).toBeLessThan(3);
  // Y apenas la tocan, sigue.
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => page.evaluate(() => window.fumada.dibujos())).toBeGreaterThan(antes + 3);
});

test("un porro sin prender se puede dejar, y no cuenta", async ({ page }) => {
  await armar(page);
  await page.getByRole("button", { name: "Dejar el porro" }).click();
  await expect(page.locator(".frasco")).toHaveCount(0);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("mandarina:gajos:v1") ?? "{}").porros ?? 0)).toBe(0);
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

test("a la mandarina grande le falta una tira por cada gajo, y al ganar otro se pela", async ({ page }) => {
  await entrar(page);
  expect((await mirar(page)).peladas).toBe(0);
  await page.evaluate(() => localStorage.setItem("mandarina:gajos:v1", JSON.stringify({ ganados: ["pochi", "dia"], vistos: 2, porros: 0 })));
  await page.reload();
  await vivo(page);
  await expect.poll(async () => (await mirar(page)).peladas).toBe(2);
  await page.evaluate(() => window.gajos.ganar("mate"));
  await seguir(page, "Volcar el mate");
  await expect.poll(async () => (await mirar(page)).peladas).toBe(3);
});

test("la mandarina grande da un premio cada tres gajos: dos dibujos y una canción que calla al tocadiscos", async ({ page }) => {
  const ids = ["pochi", "porros", "dia", "mate", "fuego", "cortinas", "desayuno", "sensei", "serpiente"];
  const con = async (n: number) => {
    await page.evaluate((g) => localStorage.setItem("mandarina:gajos:v1", JSON.stringify({ ganados: g, vistos: g.length, porros: 2 })), ids.slice(0, n));
    await page.reload();
    await vivo(page);
    await expect.poll(async () => (await mirar(page)).peladas).toBe(n);
    await page.mouse.click(...(await mirar(page)).xyMandarinon);
  };
  await entrar(page);
  await con(2);
  await page.waitForTimeout(500);
  await expect(page.locator(".foto--premio")).toHaveCount(0);
  await con(3);
  await expect(page.locator(".foto--premio img")).toHaveAttribute("src", "/premios/dibujo-1.webp");
  await expect(page.getByRole("button", { name: "Premio siguiente" })).toHaveCount(0);
  await con(9);
  await expect.poll(() => musica(page), { timeout: 40_000 }).toMatch(/ suena$/);
  await page.getByRole("button", { name: /^Escuchar Inédita/ }).click();
  await expect.poll(() => page.locator(".casete audio").evaluate((a: HTMLAudioElement) => a.currentTime)).toBeGreaterThan(0.3);
  await expect.poll(() => musica(page)).toMatch(/ pausa$/);
  await page.getByRole("button", { name: "Premio anterior" }).click();
  await expect(page.locator(".foto--premio img")).toHaveAttribute("src", "/premios/dibujo-2.webp");
  await expect.poll(() => musica(page)).toMatch(/ suena$/);
  await page.getByRole("button", { name: "Volver a la habitación" }).click();
  await expect(page.locator(".foto--premio")).toHaveCount(0);
});

test("después de fumar los cuadros se mueven un rato, y quedan como estaban", async ({ page }) => {
  await entrar(page);
  await page.evaluate(() => window.cuarto.viajar());
  const espera = { timeout: process.env.CI ? 150_000 : 30_000 };
  await expect.poll(async () => (await mirar(page)).cuadros, espera).toBe(true);
  expect((await mirar(page)).viaje).toBe(false);
  await expect.poll(async () => (await mirar(page)).cuadros, espera).toBe(false);
});

test("un bollo que se quema deja una frase brillando, y después se apaga", async ({ page }) => {
  await entrar(page);
  const [x, y] = (await mirar(page)).moviles.find((m) => m.id === "porro")!.xy, { width: w, height: h } = page.viewportSize()!, hasta = [x - w * 0.058, y + h * 0.02];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(hasta[0], hasta[1], { steps: 10 });
  await expect.poll(async () => { const { xy } = (await mirar(page)).moviles.find((m) => m.id === "porro")!; return Math.hypot(xy[0] - hasta[0], xy[1] - hasta[1]); }).toBeLessThan(w * 0.03);
  await page.mouse.up();
  const espera = { timeout: process.env.CI ? 200_000 : 50_000 };
  await enChiquito(page, () => expect(page.locator(".brasas")).toHaveText(/\S{2}/, espera));
  await page.evaluate(() => window.cuarto.ordenar());
  await expect(page.locator(".brasas")).toHaveCount(0);
});

test("en una ventana angosta, el porro se queda en el cenicero y nada se prende solo", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 760 });
  await entrar(page);
  const antes = (await mirar(page)).moviles.find((m) => m.id === "porro")!.xy;
  await page.waitForTimeout(8000);
  const { fuego, moviles } = await mirar(page), { xy } = moviles.find((m) => m.id === "porro")!;
  expect(fuego).toBe(0);
  expect(Math.hypot(xy[0] - antes[0], xy[1] - antes[1])).toBeLessThan(4);
});

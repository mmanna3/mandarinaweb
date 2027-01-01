import type { Page } from "@playwright/test";
import { entrar as abrir, expect, mirar, musica, test } from "./ayuda";

// El celular en la mano, parado: se ve una parte del cuarto y se desliza (vivo/paseo.ts).
test.use({ viewport: { width: 390, height: 700 }, isMobile: true, hasTouch: true });

type P = [number, number];
const puertita = (page: Page) => page.getByRole("button", { name: "Entrar a la habitación" });
const entrar = async (page: Page) => { await abrir(page); await puertita(page).tap(); await expect(page.locator(".landing")).toHaveCount(0); };
/** Espera a que el primer disco esté en su lugar. */
const llegar = async (page: Page) => { await entrar(page); await expect.poll(async () => (await mirar(page)).entrando, { timeout: 30_000 }).toBeNull(); };
/** Los centros de las cuatro paradas en esta pantalla, de izquierda a derecha. */
const MEDIA = 390 / ((700 * 16) / 9) / 2, [RINCON, VENTANA, MUSICA, BIBLIOTECA] = [MEDIA, 0.31, 0.607, 1 - MEDIA];
const parada = (page: Page) => expect.poll(async () => (await mirar(page)).centro, { timeout: process.env.CI ? 90_000 : 15_000 });

const dedos = async (page: Page) => {
  const cdp = await page.context().newCDPSession(page);
  const manda = (type: "touchStart" | "touchMove" | "touchEnd", ps: P[]) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: ps.map(([x, y], id) => ({ x, y, id })) });
  return {
    /** `lleva`: se lleva una cosa, en vez de mover la vista. */
    async arrastrar(a: P, b: P, apoyado = 0, lleva = apoyado > 0) {
      // A ritmo de mano, sin esperar a que la página atienda cada movimiento: en un equipo lento, esperando, sería otro gesto.
      const apoya = manda("touchStart", [a]), rato = (ms: number) => new Promise((f) => setTimeout(f, ms));
      if (apoyado) { await apoya; await rato(apoyado); }
      const movidas = [apoya];
      for (let i = 1; i <= 10; i++) { movidas.push(manda("touchMove", [[a[0] + ((b[0] - a[0]) * i) / 10, a[1] + ((b[1] - a[1]) * i) / 10]])); await rato(16); }
      await rato(lleva && process.env.CI ? 2500 : 150); // sin envión; lo que se lleva sigue al dedo de atrás
      await Promise.all([...movidas, manda("touchEnd", [])]);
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
  const d = await dedos(page);
  expect((await mirar(page)).centro).toBeCloseTo(MUSICA);
  // Al soltar, la vista queda siempre en una parada.
  await d.arrastrar([330, 150], [130, 150]);
  await parada(page).toBeCloseTo(BIBLIOTECA, 3);
  await d.arrastrar([100, 150], [150, 150]);
  await parada(page).toBeCloseTo(BIBLIOTECA, 3);
  await d.arrastrar([100, 150], [330, 150]);
  await parada(page).toBeCloseTo(MUSICA, 3);
  await d.arrastrar([60, 150], [330, 150]);
  await parada(page).toBeCloseTo(VENTANA, 3);
  await d.arrastrar([100, 150], [330, 150]);
  await parada(page).toBeCloseTo(RINCON, 3);
  // Quieto, el cuarto está derecho.
  await expect.poll(() => page.locator(".cuarto__camara").evaluate((e) => e.style.transform)).not.toContain("rotateY");
  await d.pellizcar([195, 350], 100, 200);
  await expect.poll(async () => (await mirar(page)).aumento).toBeGreaterThan(1.7);
  await d.pellizcar([195, 350], 340, 40);
  await expect.poll(async () => (await mirar(page)).aumento).toBeCloseTo(0.6);
  await d.pellizcar([195, 350], 100, 152); // queda casi lleno: se acomoda solo
  await expect.poll(async () => (await mirar(page)).aumento).toBe(1);
});

test("arrastrar mueve la vista; con el dedo apoyado, se lleva la cosa", async ({ page }) => {
  await llegar(page);
  const d = await dedos(page), antes = await cosa(page, "celu");
  await d.arrastrar(antes.xy, [antes.xy[0] - 190, antes.xy[1] - 50]);
  await parada(page).toBeCloseTo(BIBLIOTECA, 3);
  await d.arrastrar([100, 150], [330, 150]);
  await parada(page).toBeCloseTo(MUSICA, 3);
  const quieto = await cosa(page, "celu");
  expect(quieto.p).toEqual(antes.p);
  await d.arrastrar(quieto.xy, [quieto.xy[0] - 70, quieto.xy[1] - 50], 600);
  await expect.poll(async () => (await cosa(page, "celu")).p[0]).toBeLessThan(antes.p[0] - 0.1);
});

test("después de tocar el tocadiscos no queda el cartel de Escuchar", async ({ page }) => {
  await llegar(page);
  const cartel = page.locator(".objeto--discoteca .cartelito");
  await page.locator(".objeto--discoteca").tap();
  await expect(page.locator(".habitacion")).toHaveClass(/en-reproductor/);
  await page.waitForTimeout(500);
  await expect(cartel).toBeHidden();
  await page.keyboard.press("Escape");
  await expect(page.locator(".habitacion")).toHaveClass(/en-cuarto/);
});

for (const [cepa, indica] of [["sativa", false], ["índica", true]] as const) test(`después de fumar ${cepa} se vuelve a la vista principal, y se puede pasear`, async ({ page }) => {
  await llegar(page);
  const d = await dedos(page);
  await d.arrastrar([330, 150], [130, 150]);
  await parada(page).toBeCloseTo(BIBLIOTECA, 3);
  await page.evaluate((i) => window.cuarto.viajar(i), indica);
  await parada(page).toBeCloseTo(MUSICA, 3);
  await page.waitForTimeout(500);
  await d.arrastrar([100, 150], [330, 150]);
  await parada(page).toBeCloseTo(VENTANA, 3);
  const ya = await mirar(page);
  expect(ya.viaje).toBe(true);
  if (indica) { // en líneas no se toca nada
    await page.touchscreen.tap(...ya.xyPochi);
    expect((await mirar(page)).ocupada).toBe(false);
  }
  await expect.poll(async () => (await mirar(page)).viaje, { timeout: process.env.CI ? 150_000 : 30_000 }).toBe(false);
  await parada(page).toBeCloseTo(VENTANA, 3);
});

test("hacia arriba, una cosa se agarra sin esperar", async ({ page }) => {
  await llegar(page);
  const d = await dedos(page), antes = await cosa(page, "bollo4");
  await d.arrastrar(antes.xy, [antes.xy[0] + 10, antes.xy[1] - 150], 0, true);
  await expect.poll(async () => { const { p } = await cosa(page, "bollo4"); return Math.hypot(...p.map((x, i) => x - antes.p[i])); }).toBeGreaterThan(0.1);
  expect((await mirar(page)).centro).toBeCloseTo(MUSICA);
});

test.describe("a quien no sabe", () => {
  test.use({ sabe: false });
  /** Espera esa señal mirando en cada cuadro, desde la página: algunas duran un segundo y medio, y desde afuera se escapan. */
  const senal = (page: Page, cual: string) => page.waitForFunction((q) => window.cuarto.mirar().senal === q, cual, { timeout: process.env.CI ? 150_000 : 40_000 });

  test("si no toca nada, se le señala una cosa por vez; lo que usa no se señala más", async ({ page }) => {
    await llegar(page);
    await senal(page, "letras");
    await senal(page, "tocadiscos");
    await page.locator(".objeto--letras").tap();
    await expect(page.locator(".letras")).toBeVisible();
    expect((await mirar(page)).senal).toBeNull();
    await page.getByRole("button", { name: "Volver a la habitación" }).tap();
    // Ya tocó algo: ahora se le muestra que hay más cuarto.
    await senal(page, "costado");
    await page.getByRole("button", { name: "Ver lo que hay a la derecha" }).tap();
    await parada(page).toBeCloseTo(BIBLIOTECA, 3);
    expect((await mirar(page)).sabe).toEqual(["letras", "costado"]);
  });

  test("si quiere llevarse algo y se le mueve el cuarto, a la segunda se le explica", async ({ page }) => {
    await llegar(page);
    const d = await dedos(page), consejo = page.getByText("Dejá el dedo apoyado y llevátelo");
    for (const veces of [0, 1]) {
      const { xy: [x, y] } = await cosa(page, "bollo4");
      await d.arrastrar([x, y], [x + 40, y]);
      await expect(consejo).toHaveCount(veces);
      await parada(page).toBeCloseTo(MUSICA, 3);
    }
  });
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

  for (const donde of [MUSICA, VENTANA]) { await d.arrastrar([60, 130], [330, 130]); await parada(page).toBeCloseTo(donde, 3); }
  const { caricias, xyPochi } = await mirar(page);
  await page.touchscreen.tap(xyPochi[0], xyPochi[1]);
  await expect.poll(async () => (await mirar(page)).caricias).toBe(caricias + 1);
});

test("lo de la alfombra y el celular se ven enteros y separados, para tocarlos con el dedo", async ({ page }) => {
  await llegar(page);
  const [bollo, suelto, porro, celu] = await Promise.all(["bollo", "bollo4", "porro", "celu"].map((c) => cosa(page, c))), { width: w } = page.viewportSize()!;
  for (const { xy } of [bollo, suelto, porro, celu]) { expect(xy[0]).toBeGreaterThan(40); expect(xy[0]).toBeLessThan(w - 40); }
  expect(porro.xy[0] - suelto.xy[0]).toBeGreaterThan(70);
});

test("el celular del cuarto: se toca, muestra la landing y por la puertita se vuelve", async ({ page }) => {
  await llegar(page);
  await page.touchscreen.tap(...(await cosa(page, "celu")).xy);
  const celu = page.getByRole("dialog", { name: "El celular" });
  await expect(celu).toBeVisible();
  for (const [red, href] of [["spotify", /open\.spotify\.com/], ["youtube music", /music\.youtube/], ["youtube", /www\.youtube/], ["instagram", /instagram\.com/]] as const) await expect(celu.getByRole("link", { name: red, exact: true })).toHaveAttribute("href", href);
  await expect(celu.locator(".celular__rajaduras")).toHaveCount(0);
  // Entra entero, aunque el teléfono sea angosto.
  for (const que of [".celular__aparato", ".puertita", "nav"]) { const c = (await celu.locator(que).boundingBox())!; expect(c.x).toBeGreaterThanOrEqual(0); expect(c.x + c.width).toBeLessThanOrEqual(page.viewportSize()!.width); }
  await celu.getByRole("button", { name: "Entrar a la habitación" }).tap();
  await expect(celu).toHaveCount(0);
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

test("con la landing adelante no se baja la canción ni se dibuja el cuarto", async ({ page }) => {
  let pedidas = 0;
  page.on("request", (r) => { if (r.url().endsWith(".m4a")) pedidas++; });
  await abrir(page);
  await page.waitForTimeout(1500);
  expect(pedidas).toBe(0);
  const dibujos = () => page.evaluate(() => window.cuarto.mirar().dibujos), antes = await dibujos();
  await page.waitForTimeout(1000);
  expect(await dibujos()).toBe(antes);
  await puertita(page).tap();
  await expect(page.locator(".landing")).toHaveCount(0);
  await expect.poll(() => musica(page), { timeout: 30_000 }).toMatch(/ suena$/);
  expect(pedidas).toBe(1);
  expect(await dibujos()).toBeGreaterThan(antes);
});

/** Toca apenas se ve la puertita, con la página todavía sin cargar, y recién después la deja cargar. */
const tocarAntes = async (page: Page, donde: string) => {
  let cargar = () => {};
  const permiso = new Promise<void>((f) => { cargar = f; });
  await page.route("**/_astro/*.js", async (r) => { await permiso; await r.continue(); });
  await page.goto("/", { waitUntil: "commit" });
  await expect(puertita(page)).toBeVisible();
  await page.locator(donde).click();
  await expect(page.locator("astro-island[ssr]")).toHaveCount(1); // de verdad todavía no respondía
  cargar();
  await expect(page.locator("astro-island[ssr]")).toHaveCount(0);
};

test("si tocan la puertita antes de que cargue la página, ese toque vale", async ({ page }) => {
  await tocarAntes(page, ".puertita");
  await expect(page.locator(".landing")).toHaveCount(0);
  await expect.poll(() => musica(page), { timeout: 30_000 }).toMatch(/ suena$/);
  // Vale una sola vez: si se vuelve a abrir la landing, espera otro toque.
  await page.evaluate(() => { location.hash = "#pizarron"; });
  await expect(page.locator(".landing")).toBeVisible();
  await page.waitForTimeout(1500);
  await expect(page.locator(".landing")).toBeVisible();
  await puertita(page).click();
  await expect(page.locator(".landing")).toHaveCount(0);
});

test("si antes de que cargue tocan en otro lado, la landing no se va sola", async ({ page }) => {
  await tocarAntes(page, ".landing__texto li >> nth=0");
  await page.waitForTimeout(1500);
  await expect(page.locator(".landing")).toBeVisible();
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
  test.use({ puerta: true });
  test("si la tocan antes de que cargue la página, ese clic vale", async ({ page }) => {
    await tocarAntes(page, ".puertita");
    await expect(page.locator(".landing")).toHaveCount(0);
    await expect.poll(() => musica(page), { timeout: 30_000 }).toMatch(/ suena$/);
  });
  test("también se entra por la puertita, y con ese clic arranca la música", async ({ page }) => {
    await abrir(page);
    await expect(page.locator("main")).toHaveAttribute("inert");
    await puertita(page).click();
    await expect(page.locator(".landing")).toHaveCount(0);
    await expect(page.locator("main")).not.toHaveAttribute("inert");
    await expect.poll(() => musica(page)).toMatch(/ suena$/);
    // Desde adentro se la puede volver a abrir.
    await page.evaluate(() => { location.hash = "#pizarron"; });
    await puertita(page).click();
    await expect(page.locator(".landing")).toHaveCount(0);
  });
});

/** Dónde está la vista cuando solo hay foto: cuánto se corrió la imagen. */
const corrida = (page: Page) => page.locator(".cuarto__camara").evaluate((e) => new DOMMatrix(getComputedStyle(e).transform).e);

test("si el 3D no arranca queda la foto, y se desliza igual", async ({ context }) => {
  test.setTimeout(60_000);
  const page = await context.newPage(); // los errores acá son lo esperado
  await page.addInitScript(() => { const de = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, t: string, ...a: unknown[]) { return /webgl/.test(t) ? null : de.call(this, t, ...a as []); } as typeof de; });
  await page.goto("/?diagnostico");
  await expect(page.locator(".diagnostico")).toContainText("cuarto: quedó la foto", { timeout: 40_000 });
  await expect(page.locator(".diagnostico")).toContainText("3D NO");
  await puertita(page).tap();
  await expect(page.locator(".landing")).toHaveCount(0);
  const d = await dedos(page), antes = await corrida(page);
  await d.arrastrar([330, 150], [130, 150]);
  await expect.poll(() => corrida(page)).toBeLessThan(antes - 250); // la biblioteca
  await expect(page.locator(".habitacion")).toHaveClass(/en-cuarto/); // y no abrió nada
  await page.close();
});

test("si el teléfono le saca la placa de video, el cuarto se arma de nuevo mirando al mismo lado", async ({ page }) => {
  test.setTimeout(process.env.CI ? 240_000 : 60_000);
  await llegar(page);
  const d = await dedos(page);
  await d.arrastrar([330, 150], [130, 150]);
  await parada(page).toBeCloseTo(BIBLIOTECA, 3);
  await page.locator(".cuarto__vivo").evaluate((c: HTMLCanvasElement) => c.getContext("webgl2")!.getExtension("WEBGL_lose_context")!.loseContext());
  await expect(page.locator(".cuarto.esta-vivo")).toHaveCount(0);
  await expect(page.locator(".cuarto.esta-vivo")).toHaveCount(1, { timeout: process.env.CI ? 90_000 : 20_000 });
  expect(await page.locator(".cuarto__vivo").evaluate((c: HTMLCanvasElement) => c.getContext("webgl2")!.isContextLost())).toBe(false);
  await parada(page).toBeCloseTo(BIBLIOTECA, 3);
});

test("si la visita anterior se cerró de golpe, esta va más liviana; irse bien no cuenta", async ({ page }) => {
  await abrir(page);
  const salud = () => page.evaluate(() => JSON.parse(localStorage.getItem("mandarina:salud:v1") ?? "{}").nivel ?? 0);
  await puertita(page).tap();
  await expect.poll(() => page.evaluate(() => localStorage.getItem("mandarina:andando:v1"))).toBe("1");
  await abrir(page);
  expect(await salud()).toBe(0);
  await page.evaluate(() => localStorage.setItem("mandarina:andando:v1", "1")); // como si el teléfono la hubiera cerrado
  await abrir(page);
  await expect.poll(salud).toBe(1);
});

test("en el cuarto no hay nada del tamaño del cuarto: en el iPhone cada capa entera son 31 MB", async ({ page }) => {
  await llegar(page);
  await expect(page.locator(".cuarto__img")).toHaveCount(0);
  const enteras = await page.locator(".cuarto__camara").evaluate((c) => [...c.querySelectorAll("*")].filter((e) => { const b = e.getBoundingClientRect(), t = c.getBoundingClientRect(); return b.width > t.width * 0.6 && b.height > t.height * 0.6 && getComputedStyle(e).visibility !== "hidden"; }).map((e) => e.getAttribute("class")));
  expect(enteras).toEqual([]);
  // El fondo es un lienzo de una pantalla, no de las casi cuatro que mide el cuarto.
  const [ancho, pantalla] = await page.locator(".cuarto__fondo").evaluate((c) => [c.getBoundingClientRect().width, innerWidth]);
  expect(ancho).toBeLessThan(pantalla * 1.05);
});

test("el diagnóstico se ve apenas se abre la página, encima de la landing, y también adentro", async ({ page }) => {
  await page.goto("/?diagnostico");
  /** Que esté en la página no alcanza: tiene que ser lo de más adelante. */
  const seVe = () => page.locator(".diagnostico").evaluate((d: HTMLElement) => { d.style.pointerEvents = "auto"; const { x, y, width: w, height: h } = d.getBoundingClientRect(), arriba = document.elementFromPoint(x + w / 2, y + h / 2); d.style.pointerEvents = ""; return arriba === d && y >= 0 && y + h <= innerHeight; });
  await expect(page.locator(".diagnostico")).toContainText("versión");
  await expect(page.locator(".landing")).toBeVisible();
  expect(await seVe()).toBe(true);
  await page.getByRole("button", { name: "Entrar a la habitación" }).tap();
  await expect(page.locator(".landing")).toHaveCount(0);
  await expect(page.locator(".diagnostico")).toContainText("cuarto: anda", { timeout: 40_000 });
  expect(await seVe()).toBe(true);
});

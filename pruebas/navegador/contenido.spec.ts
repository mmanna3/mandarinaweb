import type { Page } from "@playwright/test";
import { canciones, entrar, expect, mirar, musica, seguir, test, contador, directo, vivo } from "./ayuda";

/** Abre las tapas desde el reproductor. */
const elegirOtro = async (page: Page) => { await expect(page.locator(".discoteca")).toHaveCount(0); await page.getByRole("button", { name: "Escuchar", exact: true }).press("Enter"); await page.getByRole("button", { name: "Escuchar otra" }).click(); };
/** El primer clic, en un lugar donde no hay nada. */
const tocarPared = (page: Page) => page.mouse.click(page.viewportSize()!.width * 0.4, 12);
const tocadiscos = async (page: Page) => (await mirar(page)).tocadiscos;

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
  await expect.poll(() => musica(page)).toBe("frases-y-fresas suena");
  await page.keyboard.press("Escape");
  await expect(page.locator(".cuaderno")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(page.locator(".letras")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Letras", exact: true })).toBeFocused();
  // El cuaderno del piso dice qué suena, y su letra pasa a ser la primera.
  await expect(page.locator(".titulo-cuaderno text")).toHaveText(["Frases", "y fresas"]);
  await page.getByRole("button", { name: "Letras", exact: true }).press("Enter");
  await expect(page.locator(".hoja").first()).toHaveAccessibleName("Leer Frases y fresas");
});

test("un disco de la banda sacado del mueble se abre en primer plano", async ({ page }) => {
  await entrar(page);
  const v = (await mirar(page)).moviles.find((m) => m.id === "vinilo3")!;
  await page.mouse.click(...v.xy);
  const ficha = page.locator(".libro-mano");
  await expect(ficha.getByRole("heading")).toHaveText("Alien");
  await ficha.getByRole("button", { name: "Escuchar" }).click();
  await expect(page.locator(".estuche h2")).toHaveText("Alien 2021");
});

test("todos los discos de la banda se pueden sacar, también los que están detrás de la planta", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await entrar(page);
  // El que suena no está en el mueble: queda a la vista, y también se lo puede agarrar.
  await tocarPared(page);
  await expect.poll(async () => { const { entrando, exhibido, moviles } = await mirar(page); return !!exhibido && entrando === null && !moviles.some((m) => m.viaja); }).toBe(true);
  const { exhibido, moviles } = await mirar(page), discos = moviles.filter((m) => m.album).map((m) => (m.album === exhibido ? { ...m, lomo: m.xy } : m));
  expect(discos.length).toBeGreaterThan(5);
  const enMano = async () => (await mirar(page)).moviles.find((m) => m.estado === "mano")?.id;
  /** Lo guarda y espera a que llegue: mientras vuelve, tapa a los demás. */
  const guardar = async () => {
    await page.getByRole("button", { name: "Volver a guardarlo" }).click();
    await expect.poll(async () => (await mirar(page)).moviles.filter((m) => m.estado === "mano" || m.viaja)).toEqual([]);
  };
  for (const d of discos) {
    // A alguno lo tapa una hoja por el medio: se prueba a lo largo del lomo, y tocar la hoja solo riega.
    for (const dy of [0, 12, -12, 24, -24]) {
      await page.mouse.click(d.lomo![0], d.lomo![1] + dy);
      await page.waitForTimeout(150);
      const cual = await enMano();
      if (cual === d.id) break;
      // Tocó el de al lado: se guarda y se sigue probando.
      if (cual) await guardar();
    }
    expect(await enMano()).toBe(d.id);
    await guardar();
  }
});

test("al entrar el plato está vacío, y con el primer clic se pone el disco, baja la púa y suena Ella bailaba", async ({ page }) => {
  await entrar(page);
  await expect.poll(() => musica(page)).toBe("ella-bailaba espera");
  await page.waitForTimeout(1000);
  expect(await tocadiscos(page)).toMatchObject({ vacio: true, gira: false, apoyada: false });
  await tocarPared(page);
  await expect.poll(() => musica(page)).toBe("ella-bailaba suena");
  await expect.poll(() => tocadiscos(page)).toMatchObject({ gira: true, apoyada: true });
  await expect.poll(() => page.evaluate(() => window.musica.tiempo().va)).toBeGreaterThan(0.5);
  await page.evaluate(() => window.musica.ir(119));
  // Termina, sigue otra, y la próxima visita retoma esa.
  await expect.poll(() => musica(page)).not.toContain("ella-bailaba");
  const segunda = (await musica(page)).split(" ")[0];
  await page.reload();
  await vivo(page);
  await expect.poll(() => musica(page)).toBe(`${segunda} espera`);
});

test("el disco elegido va al tocadiscos de la habitación, suena, y la vista vuelve sola", async ({ page }) => {
  await entrar(page);
  await elegirOtro(page);
  await expect(page.locator(".suelta")).toHaveCount(14);
  await page.getByRole("button", { name: "Ver Alien, 2021" }).click();
  await expect(page.locator(".suelta").first()).toBeHidden();
  await expect(page.locator(".estuche h2")).toHaveText("Alien 2021");
  await expect(page.locator(".estuche").getByRole("link")).toHaveCount(0); // no tiene video
  await page.locator(".estuche").getByRole("button", { name: "Escuchar" }).click();
  expect(await musica(page)).toBe("alien cambio");
  await expect(page.locator(".discoteca")).toHaveCount(0);
  expect((await mirar(page)).acercado).toBe(true);
  await expect.poll(() => musica(page)).toBe("alien suena");
  await expect.poll(() => tocadiscos(page)).toMatchObject({ tapa: "/tapas/3Ud9BTlByD3lOriETybCgg.jpg", volando: false, apoyada: true });
  await expect.poll(async () => (await mirar(page)).acercado).toBe(false);
});

test("del disco largo se elige un tema: la púa va más adentro, y desde ahí se lee la letra", async ({ page }) => {
  await entrar(page);
  await elegirOtro(page);
  await page.getByRole("button", { name: "Ver un departamento con paredes verdes" }).click();
  await expect(page.locator(".lista-temas li")).toHaveCount(8);
  await page.getByRole("button", { name: "Escuchar frases y fresas" }).click();
  await expect.poll(() => musica(page)).toBe("frases-y-fresas suena");
  await expect.poll(async () => (await tocadiscos(page)).angulo).toBeLessThan(-0.8); // al borde es -0.58
  await elegirOtro(page);
  await page.getByRole("button", { name: "Ver un departamento con paredes verdes" }).click();
  await page.getByRole("button", { name: "Leer la letra de frases y fresas" }).click();
  await expect(page.locator(".cuaderno h2, .cuaderno__titulo").first()).toContainText(/frases y fresas/i);
});

test("los videos y las plataformas llevan a donde dicen, y al irse a ver un video la música para", async ({ page, context }) => {
  await context.route(/youtu|spotify/, (r) => r.fulfill({ contentType: "text/html", body: "otra página" }));
  await entrar(page);
  await tocarPared(page);
  await expect.poll(() => musica(page)).toBe("ella-bailaba suena");
  await page.locator(".objeto--discoteca").click();
  const id = await page.evaluate(() => window.musica.estado().actual!.id);
  await expect(page.getByRole("link", { name: "Spotify", exact: true }).last()).toHaveAttribute("href", `https://open.spotify.com/track/${id}`);
  await expect(page.getByRole("link", { name: "YouTube Music" })).toHaveAttribute("href", /^https:\/\/music\.youtube\.com\/watch\?v=[\w-]{11}$/);
  await page.getByRole("button", { name: "Escuchar otra" }).click();
  await page.getByRole("button", { name: "Ver Canción para desayunar" }).click();
  const otra = context.waitForEvent("page");
  await page.getByRole("link", { name: "Ver video" }).click();
  expect((await otra).url()).toContain("youtu");
  expect(await musica(page)).toMatch(/pausa$/);
});

test("reproductor: pausa, sigue, adelanta, vuelve atrás, cambia el volumen y silencia; el silencio se recuerda", async ({ page }) => {
  await entrar(page);
  await tocarPared(page);
  await expect.poll(() => musica(page)).toBe("ella-bailaba suena");
  await page.locator(".objeto--discoteca").click();
  const r = page.locator(".reproductor");
  await r.getByRole("button", { name: "Pausar" }).click();
  await expect.poll(() => musica(page)).toBe("ella-bailaba pausa");
  await expect.poll(() => tocadiscos(page)).toMatchObject({ gira: false, apoyada: false });
  await r.getByRole("slider", { name: "Por dónde va" }).fill("60");
  expect(Math.round((await page.evaluate(() => window.musica.tiempo())).va)).toBe(60); // se puede adelantar
  // Ida y vuelta enseguida, con la otra todavía bajando: vuelve a la que estaba.
  await r.evaluate((x) => { for (const n of ["siguiente", "anterior"]) x.querySelector<HTMLElement>(`[aria-label="Canción ${n}"]`)!.click(); });
  await expect.poll(() => musica(page)).toBe("ella-bailaba suena");
  await r.getByRole("button", { name: "Canción siguiente" }).click();
  await expect.poll(() => musica(page)).not.toContain("ella-bailaba");
  // Pasados 3 segundos volvería a empezar el mismo tema: se toca justo al principio, por más lento que vaya todo.
  await r.getByRole("button", { name: "Canción anterior" }).evaluate((b: HTMLElement) => { window.musica.ir(0); b.click(); });
  await expect.poll(() => musica(page)).toBe("ella-bailaba suena");
  await expect(r.locator("h2")).toHaveText("ella bailaba");
  await r.getByRole("slider", { name: "Volumen" }).fill("0.5");
  await page.getByRole("button", { name: "Silenciar todo" }).click();
  await page.reload();
  await vivo(page);
  await expect(page.getByRole("button", { name: "Volver a escuchar" })).toBeVisible();
  expect(await page.evaluate(() => window.musica.estado())).toMatchObject({ mudo: true, volumen: 0.5 });
});

/** Los estuches de la banda que no están guardados adentro del mueble. */
const afuera = async (page: Page) => (await mirar(page)).moviles.filter((m) => m.album && (m.estado !== "guardado" || m.p[1] > 0.95)).map((m) => m.album);

test("el primer disco sale de su estuche: va al plato, baja el brazo, gira sin música unos segundos y recién ahí suena", async ({ page }) => {
  await entrar(page);
  await expect.poll(() => musica(page)).toBe("ella-bailaba espera");
  expect(await afuera(page)).toEqual([]);
  // Anota cuándo pasa cada cosa por primera vez.
  await page.evaluate(() => {
    const vio: Record<string, number> = {};
    Object.assign(window, { vio });
    const mirar = () => {
      const { entrando, tocadiscos: t } = window.cuarto.mirar(), { fase } = window.musica.estado();
      for (const [n, si] of Object.entries({ sale: entrando === 1, viene: entrando === 2, larga: entrando === 3, puesto: !t.vacio, brazo: t.apoyada, gira: t.gira, suena: fase === "suena" })) if (si) vio[n] ??= performance.now();
      if (!vio.suena) setTimeout(mirar, 15);
    };
    mirar();
  });
  await tocarPared(page);
  await expect.poll(() => musica(page)).toBe("ella-bailaba suena");
  const vio = await page.evaluate(() => (window as unknown as { vio: Record<string, number> }).vio);
  // Sin placa de video la escena va muy lenta y la música no la espera: ahí el orden no dice nada.
  if (!process.env.CI) {
    expect(Object.keys(vio).sort((a, b) => vio[a] - vio[b])).toEqual(["sale", "viene", "larga", "puesto", "brazo", "gira", "suena"]);
    expect(vio.suena - vio.gira).toBeGreaterThan(2500);
  }
  // El estuche queda a la vista, y al cambiar de disco lo reemplaza el otro.
  const disco = () => page.evaluate(() => window.musica.estado().disco!.id), primero = await disco();
  await expect.poll(() => afuera(page)).toEqual([primero]);
  await expect.poll(async () => { await page.evaluate(() => window.musica.siguiente()); return disco(); }).not.toBe(primero); // la que sigue puede ser del mismo
  const segundo = await disco();
  await expect.poll(() => afuera(page)).toEqual([segundo]);
  await expect.poll(async () => (await mirar(page)).zoom).toBe(0); // la vista se había acercado apenas
});

test("mientras el primer disco sale de su estuche se lee qué canción va a sonar", async ({ page }) => {
  await entrar(page);
  await expect.poll(() => musica(page)).toBe("ella-bailaba espera");
  const cartel = page.locator(".va-a-sonar");
  await expect(cartel).toBeHidden();
  await tocarPared(page);
  await expect(cartel).toBeVisible();
  await expect(cartel).toHaveText("Ella bailaba");
  await expect.poll(() => musica(page)).toBe("ella-bailaba suena");
  await expect(cartel).toBeHidden();
});

test("mientras se festeja un gajo no se ve el nombre de la canción", async ({ page }) => {
  await entrar(page);
  const cartel = page.locator(".va-a-sonar");
  await tocarPared(page);
  await expect(cartel).toHaveClass(/se-ve/);
  await page.evaluate(() => window.gajos.ganar("mate"));
  await expect(page.locator(".gajo")).toBeVisible();
  await page.locator(".va-a-sonar").evaluate((e) => e.classList.add("se-ve")); // aunque justo se esté mostrando
  await expect(cartel).toBeHidden();
  await expect(page.locator(".titulo-cuaderno")).toBeHidden();
});

test("el celular se raja si se cae, pero anda", async ({ page }) => {
  await entrar(page);
  const { width: w, height: h } = page.viewportSize()!, donde = async () => (await mirar(page)).moviles.find((m) => m.id === "celu")!.xy, [x, y] = await donde();
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + w * 0.02, y - h * 0.3, { steps: 8 });
  await page.waitForTimeout(process.env.CI ? 2500 : 500);
  await page.mouse.up();
  await expect.poll(async () => (await mirar(page)).celuRoto).toBe(true);
  await page.getByRole("button", { name: "Mirar el celular" }).press("Enter");
  const celu = page.getByRole("dialog", { name: "El celular" });
  await expect(celu.locator(".celular__rajaduras")).toBeVisible();
  // Las rajaduras no tapan los links.
  await celu.getByRole("link", { name: "instagram" }).click({ trial: true });
  await page.keyboard.press("Escape");
  await expect(celu).toHaveCount(0);
  await page.getByRole("button", { name: "Empezar de nuevo" }).click();
  await page.getByRole("button", { name: "Sí", exact: true }).click();
  await expect.poll(async () => (await mirar(page)).celuRoto).toBe(false);
});

test("si se elige otro disco mientras sale el primero, queda solo el elegido", async ({ page }) => {
  await entrar(page);
  await expect.poll(() => musica(page)).toBe("ella-bailaba espera");
  await tocarPared(page);
  await expect.poll(async () => (await mirar(page)).entrando).toBe(2);
  await page.evaluate(() => window.musica.siguiente());
  const elegido = await page.evaluate(() => window.musica.estado().disco!.id);
  await expect.poll(() => musica(page)).toMatch(/ suena$/);
  await expect.poll(() => afuera(page)).toEqual([elegido]);
  await expect.poll(() => tocadiscos(page)).toMatchObject({ gira: true, apoyada: true, volando: false, tapa: `/tapas/${elegido}.jpg` });
});

test("si se toca antes de que el cuarto termine de cargar, la música arranca igual", async ({ page }) => {
  // El cuarto no termina de cargar hasta después del toque: todavía no hay ningún disco puesto.
  let cargar = () => {};
  const tocado = new Promise<void>((f) => { cargar = f; });
  await page.route("**/*.wasm", async (r) => { await tocado; await r.continue(); });
  await page.goto("/");
  await expect.poll(() => page.evaluate(() => window.musica?.estado().fase), { intervals: [20] }).toBe("nada");
  await tocarPared(page);
  cargar();
  await vivo(page);
  await expect.poll(() => musica(page)).toBe("ella-bailaba suena");
});

test("si la canción tarda en bajar, el disco gira y suena cuando llega", async ({ page }) => {
  await page.route("**/musica/ella-bailaba.m4a", async (r) => { await new Promise((f) => setTimeout(f, 6000)); await r.fallback(); });
  await entrar(page);
  await tocarPared(page);
  await expect.poll(() => musica(page)).toBe("ella-bailaba pua");
  await expect.poll(async () => (await tocadiscos(page)).gira).toBe(true);
  await expect.poll(() => musica(page)).toBe("ella-bailaba suena");
  await expect.poll(() => page.evaluate(() => window.musica.tiempo().va)).toBeGreaterThan(0.3);
});

test("si una canción no carga, avisa, y con play se reintenta", async ({ page }) => {
  await entrar(page);
  await page.route("**/musica/alien.m4a", (r) => r.fulfill({ contentType: "audio/mp4", body: "esto no es audio" }));
  await elegirOtro(page);
  await page.getByRole("button", { name: "Ver Alien, 2021" }).click();
  await page.locator(".estuche").getByRole("button", { name: "Escuchar" }).click();
  await expect.poll(() => musica(page)).toBe("alien pausa");
  await expect(page.locator(".discoteca")).toHaveCount(0);
  await page.getByRole("button", { name: "Escuchar", exact: true }).press("Enter");
  await expect(page.getByRole("alert")).toContainText("No se pudo cargar");
  await page.unroute("**/musica/alien.m4a");
  await page.locator(".reproductor").getByRole("button", { name: "Reproducir" }).click();
  await expect.poll(() => musica(page)).toBe("alien suena");
  await expect(page.getByRole("alert")).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => window.musica.tiempo().va)).toBeGreaterThan(0.3);
});

test("con la guitarra la música baja pero no para, y el tema que termina le deja lugar a otro del álbum", async ({ page }) => {
  await entrar(page);
  await elegirOtro(page);
  await page.getByRole("button", { name: "Ver un departamento con paredes verdes" }).click();
  await page.getByRole("button", { name: "Escuchar camilita" }).click();
  await expect.poll(() => musica(page)).toBe("camilita suena");
  await page.evaluate(() => window.musica.ir(119));
  await expect.poll(() => musica(page)).toBe("recoleta suena");
  await expect.poll(async () => (await mirar(page)).zoom).toBe(0);
  const { width: w, height: h } = page.viewportSize()!;
  await page.mouse.click(w * 0.925, h * 0.36);
  await expect.poll(async () => (await mirar(page)).acercado).toBe(true);
  expect(await musica(page)).toBe("recoleta suena");
});

test("escuchar entera Canción para desayunar da su gajo", async ({ page }) => {
  await canciones(page, "cancion-para-desayunar-single", 4);
  await entrar(page);
  await elegirOtro(page);
  await page.getByRole("button", { name: "Ver Canción para desayunar" }).click();
  await page.locator(".estuche").getByRole("button", { name: "Escuchar" }).click();
  await expect.poll(() => musica(page)).toBe("cancion-para-desayunar suena");
  await seguir(page, "Escuchar Canción para desayunar");
});

test("con Temporada de frutillas llueven frutillas en la ventana, y con otro tema dejan de caer", async ({ page }) => {
  await entrar(page);
  await elegirOtro(page);
  await page.getByRole("button", { name: "Ver Temporada de frutillas" }).click();
  await page.locator(".estuche").getByRole("button", { name: "Escuchar" }).click();
  await expect.poll(() => musica(page)).toBe("temporada-de-frutillas suena");
  await expect.poll(async () => (await mirar(page)).frutillas).toBe(true);
  await page.evaluate(() => window.musica.siguiente());
  await expect.poll(() => musica(page)).not.toContain("temporada");
  await expect.poll(async () => (await mirar(page)).frutillas, { timeout: 25000 }).toBe(false);
});

test("cada canción le da su luz al cuarto, y al pausar vuelve la de siempre; con Cine hay una película en la tele", async ({ page }) => {
  await entrar(page);
  expect((await mirar(page)).tono).toEqual([1, 1, 1]);
  await elegirOtro(page);
  await page.getByRole("button", { name: "Ver Cine" }).click();
  await page.locator(".estuche").getByRole("button", { name: "Escuchar" }).click();
  await expect.poll(() => musica(page)).toBe("cine suena");
  await expect(page.locator(".tele__peli")).toBeVisible();
  await expect.poll(async () => (await mirar(page)).tono[0]).toBeLessThan(0.55);
  await page.getByRole("button", { name: "Escuchar", exact: true }).press("Enter");
  await page.locator(".ficha-disco__play").click();
  await expect(page.locator(".tele__peli")).toHaveCount(0);
  await expect.poll(async () => (await mirar(page)).tono).toEqual([1, 1, 1]);
});

test("con Alien pasa un plato volador, con el himno una estrella fugaz, y con Ella bailaba hay una sombra en la cortina", async ({ page }) => {
  await entrar(page);
  for (const cancion of ["alien", "himno-de-nosotros"]) {
    await page.evaluate((c) => window.cuarto.ambientar(c), cancion);
    await expect.poll(async () => (await mirar(page)).cruza, { intervals: [200] }).toBe(true);
    await page.evaluate(() => window.cuarto.ambientar(null));
    await expect.poll(async () => (await mirar(page)).cruza, { timeout: process.env.CI ? 150_000 : 45_000 }).toBe(false);
  }
  await page.evaluate(() => window.cuarto.ambientar("ella-bailaba"));
  await expect.poll(async () => (await mirar(page)).baila).toBe(1);
});

test("hay una montaña de bollos: queda armada y se puede abrir cualquiera", async ({ page }) => {
  await entrar(page);
  const bollos = async () => (await mirar(page)).moviles.filter((m) => m.id.startsWith("bollo")), antes = await bollos();
  expect(antes).toHaveLength(5);
  await page.waitForTimeout(1000);
  expect((await bollos()).map((b) => b.p)).toEqual(antes.map((b) => b.p));
  await page.mouse.click(...antes[4].xy);
  await expect(page.locator(".bollo")).toBeVisible();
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
  await directo(page);
  await page.addInitScript(() => {
    const antes = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, t: string, ...a: unknown[]) { return t.startsWith("webgl") ? null : (antes as (...x: unknown[]) => unknown).call(this, t, ...a); } as typeof antes;
  });
  await page.goto("/");
  await expect(page.locator(".cuarto__img")).toBeVisible();
  await page.getByRole("button", { name: "Letras", exact: true }).press("Enter");
  await expect(page.locator(".hoja")).not.toHaveCount(0);
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Escuchar", exact: true }).press("Enter");
  if (await page.locator(".reproductor").count()) await page.getByRole("button", { name: "Escuchar otra" }).click();
  await page.getByRole("button", { name: "Ver Alien, 2021" }).click();
  await page.locator(".estuche").getByRole("button", { name: "Escuchar" }).click();
  await expect.poll(() => musica(page)).toMatch(/^alien (pua|suena|pausa)/);
  await page.close();
});

for (const { donde, parado } of [{ donde: "en la compu", parado: false }, { donde: "con el celular parado", parado: true }]) test.describe(`el libro de escritos, ${donde}`, () => {
  test.use(parado ? { viewport: { width: 390, height: 760 }, isMobile: true, hasTouch: true } : {});
  /** Lo que hay escrito a la vista: en qué cara está, y si esa cara mira para acá. */
  const aLaVista = (page: Page) => page.evaluate(() => [...document.querySelectorAll(".tomo__texto")].filter((t) => getComputedStyle(t).visibility === "visible").map((t) => {
    const cara = t.closest(".tomo__cara")!, atras = cara.classList.contains("tomo__cara--atras"), hoja = cara.parentElement!;
    return { texto: t.textContent!.trim(), seLee: cara.getAttribute("aria-hidden") === "false", deFrente: new DOMMatrix(getComputedStyle(hoja).transform).m11 < 0 === atras };
  }));
  const abrir = async (page: Page) => {
    await entrar(page);
    if (parado) { await page.getByRole("button", { name: "Entrar a la habitación" }).tap(); await expect(page.locator(".landing")).toHaveCount(0); }
    await page.getByRole("button", { name: "Abrir el libro de escritos" }).press("Enter");
    await expect(page.locator(".tomo--abierto")).toBeVisible();
  };
  const boton = (page: Page, cual: "siguiente" | "anterior") => page.getByRole("button", { name: `Hoja ${cual}` });
  /** Con la hoja quieta, solo está lo que se lee: un texto por página, y ninguno al revés. */
  const limpio = async (page: Page) => {
    await expect.poll(async () => (await aLaVista(page)).filter((t) => !t.seLee || !t.deFrente), { intervals: [100] }).toEqual([]); // son decenas de hojas: mirando cada un segundo no alcanza el tiempo
    const textos = await aLaVista(page);
    expect(textos.length).toBeGreaterThan(0);
    expect(textos.length).toBeLessThanOrEqual(2);
    return textos.map((t) => t.texto).join(" | ");
  };

  test("nunca quedan dos textos encimados, ni para adelante ni para atrás", async ({ page }) => {
    await abrir(page);
    const ida = [await limpio(page)];
    while (await boton(page, "siguiente").isEnabled()) { await boton(page, "siguiente").click(); ida.push(await limpio(page)); }
    expect(new Set(ida).size).toBeGreaterThan(8);
    while (await boton(page, "anterior").isEnabled()) { await boton(page, "anterior").click(); await limpio(page); }
    expect(await limpio(page)).toBe(ida[0]);
    // Apurado, tampoco.
    for (let i = 0; i < 6; i++) await boton(page, "siguiente").click();
    await limpio(page);
  });

  test("cada cara gira con su texto, y la contratapa queda atrás de las hojas", async ({ page }) => {
    await abrir(page);
    // En el iPhone, sin esto, el texto del frente se ve espejado encima del dorso. Chrome no lo hace, así que se mira el estilo y no el dibujo.
    const caras = await page.evaluate(() => [...document.querySelectorAll(".tomo__cara")].map((c) => { const e = getComputedStyle(c); return `${e.isolation} ${e.backfaceVisibility}`; }));
    expect(new Set(caras)).toEqual(new Set(["isolate hidden"]));
    expect(await page.evaluate(() => new DOMMatrix(getComputedStyle(document.querySelector(".tomo__contratapa")!).transform).m43)).toBeLessThan(0);
    // De canto para allá, lo del frente ya no está, aunque la hoja siga girando.
    await boton(page, "siguiente").click();
    await page.waitForTimeout(parado ? 0 : 600);
    await expect.poll(async () => (await aLaVista(page)).filter((t) => !t.deFrente)).toEqual([]);
  });
});

test.describe("las letras con el celular parado", () => {
  test.use({ viewport: { width: 390, height: 760 }, isMobile: true, hasTouch: true });
  test("se leen como el libro: de a una página, y al terminar una canción sigue la otra", async ({ page }) => {
    await entrar(page);
    await page.getByRole("button", { name: "Entrar a la habitación" }).tap();
    await expect(page.locator(".landing")).toHaveCount(0);
    await page.getByRole("button", { name: "Letras", exact: true }).press("Enter");
    const hojas = page.locator(".hoja");
    await expect(hojas).not.toHaveCount(0);
    const segunda = (await hojas.nth(1).getAttribute("aria-label"))!.replace("Leer ", "");
    await hojas.first().press("Enter");
    const titulo = page.locator(".tomo__cara[aria-hidden=false] h2"), siguiente = page.getByRole("button", { name: "Hoja siguiente" });
    await expect(titulo.first()).toBeVisible();
    for (let i = 0; i < 8 && !(await titulo.allTextContents()).includes(segunda); i++) await siguiente.click();
    expect(await titulo.allTextContents()).toContain(segunda);
    await page.getByRole("button", { name: "Dejar la hoja en el piso" }).tap();
    await expect(page.locator(".tomo")).toHaveCount(0);
    await expect(hojas).not.toHaveCount(0);
  });
});

test("el botón Aa agranda y cambia la letra, no pierde por dónde se iba, y se acuerda", async ({ page }) => {
  await entrar(page);
  const abrir = () => page.getByRole("button", { name: "Abrir el libro de escritos" }).press("Enter"), aa = page.getByRole("button", { name: "Tamaño y tipo de letra" });
  await expect(aa).toHaveCount(0); // solo mientras se lee
  await abrir();
  await expect(page.locator(".tomo--abierto")).toBeVisible();
  const texto = page.locator(".tomo__cara[aria-hidden=false] .tomo__texto"), titulo = texto.locator("h2", { hasText: "Trabajador agotado" });
  for (let i = 0; i < 25 && !(await titulo.count()); i++) await page.getByRole("button", { name: "Hoja siguiente" }).click();
  await expect(titulo).toBeVisible();
  const letra = () => texto.first().evaluate((e) => parseFloat(getComputedStyle(e).fontSize)), antes = await letra();
  await aa.click();
  const mas = page.getByRole("button", { name: "Agrandar la letra" });
  for (let i = 0; i < 4; i++) await mas.click();
  await expect(mas).toBeDisabled();
  expect((await letra()) / antes).toBeCloseTo(1.75, 1);
  await expect(titulo).toBeVisible();
  await page.getByRole("button", { name: "de imprenta" }).click();
  await expect(titulo).toBeVisible();
  expect(await texto.first().evaluate((e) => getComputedStyle(e).fontFamily)).toMatch(/Literata/);
  // Escape cierra primero el panel, y después el libro.
  await page.keyboard.press("Escape");
  await expect(mas).toHaveCount(0);
  await expect(page.locator(".escritos")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator(".escritos")).toHaveCount(0);
  await page.reload();
  await vivo(page);
  await abrir();
  await expect(page.locator(".tomo[data-tipo=imprenta]")).toBeVisible();
  await aa.click();
  await expect(mas).toBeDisabled();
});

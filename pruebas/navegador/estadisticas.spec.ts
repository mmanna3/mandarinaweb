import { expect, test } from "./ayuda";
import type { Download, Page } from "@playwright/test";
import { readFile } from "node:fs/promises";

type Envio = { id: string; orden: number; entro: boolean; cuarto: string; dura: number; fallas: string[] };
const oir = async (page: Page) => {
  const envios: Envio[] = [];
  await page.route("**/api/visita", (r) => { envios.push(JSON.parse(r.request().postData()!)); return r.fulfill({ status: 204 }); });
  return envios;
};
const esconder = (page: Page, si: boolean) => page.evaluate((si) => { Object.defineProperty(document, "hidden", { configurable: true, get: () => si }); document.dispatchEvent(new Event("visibilitychange")); }, si);

test("la visita se cuenta al entrar y cada vez que se oculta la página, sin repetirla", async ({ page }) => {
  const envios = await oir(page);
  await page.goto("/?contar");
  await expect.poll(() => envios.length).toBe(1);
  expect(envios[0]).toMatchObject({ orden: 1, entro: true, fallas: [] });
  await expect(page.locator(".cuarto.esta-vivo")).toBeVisible();
  await esconder(page, true);
  await expect.poll(() => envios.length).toBe(2);
  expect(envios[1]).toMatchObject({ id: envios[0].id, orden: 2, cuarto: "anda" });
  await page.evaluate(() => dispatchEvent(new Event("pagehide")));
  await esconder(page, false);
  await esconder(page, true);
  await expect.poll(() => envios.length).toBe(3);
  expect(envios[2]).toMatchObject({ id: envios[0].id, orden: 3 });
  expect(JSON.stringify(envios[2]).length).toBeLessThan(1024);
});
test("las pruebas y los robots no mandan nada", async ({ page }) => {
  const envios = await oir(page);
  await page.goto("/");
  await expect(page.locator(".cuarto.esta-vivo")).toBeVisible();
  await esconder(page, true);
  await page.waitForTimeout(500);
  expect(envios).toEqual([]);
});

const visita = { visitante: 27, vez: 2, empezo: Date.UTC(2027, 0, 1, 20), version: "", entro: 1, cuarto: "anda", nivel: 0, carga: 2400, dura: 400, pantalla: "390×760 ×3", tipo: "celular", sistema: "iOS 26", navegador: "Safari", pais: "AR", provincia: "Buenos Aires", ciudad: "La Plata" };
const DATOS = {
  desde: "2026-12-26", hasta: "2027-01-01", noContar: false, resumen: { visitas: 4, visitantes: 2, vuelven: 1, entraron: 3, fallas: 1, siempre: 9 },
  dias: Array.from({ length: 7 }, (_, i) => ({ dia: new Date(Date.UTC(2026, 11, 26 + i, 12)).toISOString().slice(0, 10), visitas: i === 6 ? 4 : 0, visitantes: i === 6 ? 2 : 0 })),
  cuentas: [{ dato: "lugar", valor: "AR|Buenos Aires|La Plata", cuenta: 4 }, { dato: "tipo", valor: "celular", cuenta: 4 }],
  fallas: [{ visitante: 27, cuando: visita.empezo, que: "<img src=x onerror=alert(1)>", aparato: "iOS 26 · Safari", version: "" }],
  visitantes: [{ n: 27, primera: visita.empezo, ultima: visita.empezo, veces: 2, visitas: [visita] }],
};
const leer = async (d: Download) => ({ nombre: d.suggestedFilename(), texto: await readFile(await d.path(), "utf8") });
for (const [donde, viewport] of [["la compu", { width: 1280, height: 720 }], ["el celular", { width: 390, height: 760 }]] as const) test(`las estadísticas se ven con la palabra clave, en ${donde}`, async ({ page }) => {
  await page.setViewportSize(viewport);
  let entro = false;
  // Los rechazos van como respuesta armada: uno de verdad ensucia la consola, y eso hace fallar la prueba.
  await page.addInitScript(() => { const f = window.fetch; window.fetch = async (...a) => { const r = await f(...a), e = Number(r.headers.get("x-estado")); return e ? new Response(null, { status: e }) : r; }; });
  await page.route("**/api/entrar", (r) => { entro = r.request().postDataJSON().clave === "buena"; return r.fulfill(entro ? { status: 204 } : { headers: { "x-estado": "401" } }); });
  await page.route("**/api/estadisticas?*", (r) => r.fulfill(entro ? { json: DATOS } : { headers: { "x-estado": "401" } }));
  await page.goto("/estadisticas");
  await page.getByLabel("Palabra clave").fill("mala");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("alert")).toHaveText("Esa no es.");
  await page.getByLabel("Palabra clave").fill("buena");
  await page.keyboard.press("Enter");
  await expect(page.getByText("4 visitas en 7 días")).toBeVisible();
  // Lo que manda quien visita se muestra como texto.
  await expect(page.getByText("<img src=x onerror=alert(1)>")).toBeVisible();
  await page.getByText("Visitante 27", { exact: true }).click();
  await expect(page.getByText(/entró al cuarto · cargó en 2,4 s/)).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);

  // Lo que se descarga.
  await page.route("**/api/todo?*", (r) => r.fulfill({ json: { visitas: [{ r: 1, ...visita }], fallas: [], sigue: null } }));
  const bajar = async (boton: string) => { const [d] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: boton }).click()]); return leer(d); };
  const planilla = await bajar("Descargar la planilla completa");
  expect(planilla.nombre).toBe("mandarina-estadisticas-2027-01-01.csv");
  expect(planilla.texto).toContain("visita;27;2;2027-01-01;17:00:00;400;");
  const suelta = await bajar("Descargar esta página");
  expect(suelta.nombre).toBe("mandarina-estadisticas-2027-01-01.html");
  // Anda sola: no pide nada afuera, no trae programas ni botones, y se ve con las mismas letras.
  expect(suelta.texto).not.toMatch(/<script|<button|url\("?\/|<img/);
  const pedidos: string[] = [];
  page.on("request", (r) => { if (r.url().startsWith("http") && !r.url().endsWith("/suelta")) pedidos.push(r.url()); });
  await page.route("**/suelta", (r) => r.fulfill({ contentType: "text/html", body: suelta.texto }));
  await page.goto("/suelta");
  await expect(page.getByText("4 visitas en 7 días")).toBeVisible();
  await expect(page.getByText(/entró al cuarto · cargó en 2,4 s/)).toBeVisible();
  expect(await page.evaluate(async () => { await document.fonts.ready; return [...document.fonts].some((f) => f.status === "loaded"); })).toBe(true);
  expect(pedidos).toEqual([]);
});

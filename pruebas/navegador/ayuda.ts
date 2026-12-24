import { expect, test as base, type Page } from "@playwright/test";

/** Lo que devuelve `cuarto.mirar()` y se usa acá. */
interface Mirada { acercado: boolean; ocupada: boolean; pochi: boolean; caricias: number; cortados: number; viaje: boolean; xyPochi: [number, number]; xyEstante: [number, number]; xyEscritos: [number, number]; frascos: [number, number][]; moviles: { id: string; album?: string; lomo?: [number, number]; estado: string; xy: [number, number]; p: [number, number, number] }[]; agua: number; fuego: number; xyPlanta: [number, number]; chicas: { sentadas: boolean; caricias: number; contesta: string | null } }
declare global { interface Window { cuarto: { mirar(): Mirada; cielo: { saltar(s: number): void }; ordenar(): void; chicas: { venir(si: boolean): void; saltarA(parte: number, ronda: number): void } }; gajos: { ganar(id: string): void; fumar(): void }; fumada: { ir(s: number): void }; sp: { avisa(posicion: number): void; uris: string[]; pedidos: string[] } } }

/** Un Spotify de mentira: anota qué le piden y avisa lo que se le diga. */
const SPOTIFY = `window.sp = { uris: [], pedidos: [], f: {}, avisa(position) { sp.f.playback_update({ data: { isPaused: false, position, duration: 4000 } }); } };
const c = { loadUri(u) { sp.uris.push(u); }, play() { sp.pedidos.push('play'); }, pause() { sp.pedidos.push('pause'); }, resume() { sp.pedidos.push('resume'); }, togglePlay() {}, destroy() {}, addListener(e, f) { sp.f[e] = f; if (e === 'ready') setTimeout(f, 20); } };
window.onSpotifyIframeApiReady({ createController(el, o, listo) { sp.uris.push(o.uri); listo(c); } });`;

/** Cada prueba arranca con el cuarto ordenado, y falla si la página tira un error. */
export const test = base.extend<{ page: Page }>({
  page: async ({ page }, usar) => {
    const errores: string[] = [];
    page.on("pageerror", (e) => errores.push(e.message));
    page.on("console", (m) => { if (m.type() === "error") errores.push(m.text()); });
    await page.route("https://open.spotify.com/**", (r) => r.fulfill({ contentType: "text/javascript", body: SPOTIFY }));
    await usar(page);
    expect(errores).toEqual([]);
  },
});
export { expect };

export const vivo = (page: Page) => expect(page.locator(".cuarto.esta-vivo")).toBeVisible();
export const entrar = async (page: Page) => { await page.goto("/"); await vivo(page); };
export const mirar = (page: Page) => page.evaluate(() => window.cuarto.mirar());
export const contador = (page: Page) => page.getByRole("button", { name: /^Gajos: / });
/** Hace algo que es pura animación. Sin placa de video, con la ventana chiquita tarda mucho menos. */
export const enChiquito = async (page: Page, hacer: () => Promise<void>) => {
  const antes = page.viewportSize()!;
  if (process.env.CI) await page.setViewportSize({ width: 320, height: 180 });
  await hacer();
  if (process.env.CI) await page.setViewportSize(antes);
};
/** Espera la pantalla del gajo, mira cuál es y sigue. */
export const seguir = (page: Page, nombre: string) => enChiquito(page, async () => {
  await expect(page.locator(".gajo__logro")).toHaveText(nombre);
  await expect(page.getByRole("button", { name: "Tocá para seguir" })).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(page.locator(".gajo")).toHaveCount(0);
});

import { expect, test as base, type Page } from "@playwright/test";

/** Lo que devuelve `cuarto.mirar()` y se usa acá. */
interface Mirada { /** Llueven frutillas en la ventana. */ frutillas: boolean; /** Cruza la ventana algo de la canción. */ cruza: boolean; /** Cuánto se ve la sombra que baila. */ baila: number; /** La luz de la canción; [1, 1, 1] es la de siempre. */ tono: number[]; /** Tiras que le faltan a la mandarina grande. */ peladas: number; xyMandarinon: [number, number]; /** Los cuadros se están moviendo. */ cuadros: boolean; acercado: boolean; celuRoto: boolean; /** Cuántos cuadros se dibujaron. */ dibujos: number; /** Cuántas pantallas enteras suman. */ pintado: number; /** Cuántas veces se rehicieron las sombras. */ sombreadas: number; centro: number; aumento: number; zoom: number; entrando: number | null; /** Lo que se está señalando. */ senal: string | null; consejo: boolean; sabe: string[]; exhibido: string | null; ocupada: boolean; pochi: boolean; caricias: number; cortados: number; viaje: boolean; xyPochi: [number, number]; xyEstante: [number, number]; xyEscritos: [number, number]; frascos: [number, number][]; moviles: { id: string; album?: string; lomo?: [number, number]; estado: string; viaja: boolean; xy: [number, number]; p: [number, number, number] }[]; agua: number; fuego: number; xyPlanta: [number, number]; chicas: { sentadas: boolean; caricias: number; contesta: string | null }; tocadiscos: { tapa: string; vacio: boolean; gira: boolean; apoyada: boolean; angulo: number; volando: boolean } }
declare global { interface Window { cuarto: { mirar(): Mirada; viajar(dibujado?: boolean): void; ambientar(cancion: string | null): void; ir(lado: number): void; cielo: { saltar(s: number): void }; ordenar(): void; cortinas(): void; chicas: { venir(si: boolean): void; saltarA(parte: number, ronda: number): void } }; gajos: { ganar(id: string): void; fumar(): void }; fumada: { ir(s: number): void; segundo(): number; dibujos(): number; asoma(): number; donde(): { x: number; y: number; largo: number; giro: number } }; musica: { estado(): { fase: string; mudo: boolean; actual: { cancion: string; titulo: string; id: string } | null; disco: { id: string } | null }; siguiente(): void; tiempo(): { va: number; dura: number }; ir(s: number): void } } }

/** Un silencio de esos segundos, en WAV. */
function silencio(segundos: number) {
  const HZ = 8000, n = segundos * HZ, b = Buffer.alloc(44 + n, 128);
  b.write("RIFF", 0); b.writeUInt32LE(36 + n, 4); b.write("WAVEfmt ", 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(HZ, 24); b.writeUInt32LE(HZ, 28); b.writeUInt16LE(1, 32); b.writeUInt16LE(8, 34); b.write("data", 36); b.writeUInt32LE(n, 40);
  return b;
}
/** Las canciones que coincidan pasan a ser un silencio: el Chrome de integración continua no lee .m4a. Se entregan enteras aunque se pidan por partes, como hace Cloudflare. */
export const canciones = (page: Page, cuales: string, segundos: number) => {
  const body = silencio(segundos);
  return page.route(`**/musica/${cuales}.m4a`, (r) => r.fulfill({ contentType: "audio/wav", body }));
};

/** Para las que abren su propia página: en la compu se entra sin pasar por la puertita, y no se enseña nada. */
export const directo = (page: Page, { puerta = false, sabe = true } = {}) => page.addInitScript(([puerta, sabe]) => {
  if (!puerta) Object.assign(window, { sinPuerta: true });
  if (sabe) localStorage.setItem("mandarina:sabe:v1", JSON.stringify(["letras", "tocadiscos", "bollos", "porro", "discos", "planta", "luz", "mandarinas", "mate", "fotos", "munecos", "cuadro", "costado", "mover"]));
}, [puerta, sabe]);

/** Cada prueba arranca con el cuarto ordenado, y falla si la página tira un error. */
export const test = base.extend<{ page: Page; /** Se entra por la puertita, como cualquiera. En el celular, siempre. */ puerta: boolean; /** Ya sabe qué se puede tocar: el cuarto no le señala nada. */ sabe: boolean }>({
  puerta: [false, { option: true }],
  sabe: [true, { option: true }],
  page: async ({ page, puerta, sabe, hasTouch }, usar) => {
    await directo(page, { puerta: puerta || !!hasTouch, sabe });
    const errores: string[] = [];
    page.on("pageerror", (e) => errores.push(e.message));
    page.on("console", (m) => { if (m.type() === "error") errores.push(m.text()); });
    await canciones(page, "*", 120);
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
/**
 * Un rasguido como el de una mano: ida y vuelta por las cuerdas en un cuarto de segundo. No espera a que la página atienda cada
 * movimiento, porque una persona tampoco: esperando, sin placa de video un rasguido tardaría varios segundos.
 */
export const rasguear = async (page: Page) => {
  const { width: w, height: h } = page.viewportSize()!, PASOS = 12, movidas = [page.mouse.move(w * 0.4, h * 0.55)];
  for (let i = 1; i <= PASOS; i++) {
    await new Promise((f) => setTimeout(f, 20));
    movidas.push(page.mouse.move(w * (0.4 + (0.5 * i) / PASOS), h * 0.55));
  }
  return movidas;
};
/** Espera la pantalla del gajo, mira cuál es y sigue. */
export const seguir = (page: Page, nombre: string) => enChiquito(page, async () => {
  await expect(page.locator(".gajo__logro")).toHaveText(nombre);
  await expect(page.getByRole("button", { name: "Tocá para seguir" })).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(page.locator(".gajo")).toHaveCount(0);
});
/** Qué está puesto y en qué anda: "ella-bailaba suena". */
export const musica = (page: Page) => page.evaluate(() => { const { actual, fase } = window.musica.estado(); return `${actual?.cancion} ${fase}`; });

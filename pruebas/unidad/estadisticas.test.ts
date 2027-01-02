import { DatabaseSync } from "node:sqlite";
import { beforeEach, expect, test, vi } from "vitest";
import { lugar } from "../../src/components/estadisticas/textos";
import { esOtra, falta } from "../../src/components/habitacion/visita";
import { anotar, estadisticas, ordenar } from "../../servidor/base";
import servidor from "../../servidor/index";
import type { Base, Consulta, Entorno } from "../../servidor/tipos";
import { aparato, dia, DIA, leerVisita, type Visita } from "../../servidor/visita";

/** Una base de verdad en memoria, con la forma de D1: las consultas se prueban, no se imitan. */
function base(): Base {
  const db = new DatabaseSync(":memory:");
  const consulta = (sql: string, v: unknown[] = []): Consulta => {
    const filas = () => db.prepare(sql).all(...(v as string[]));
    return { bind: (...x) => consulta(sql, x), first: async <T,>() => (filas()[0] as T) ?? null, all: async <T,>() => ({ results: filas() as T[] }), run: async () => filas() };
  };
  return { prepare: (sql) => consulta(sql), batch: async <T,>(c: Consulta[]) => { const r = []; for (const x of c) r.push(await x.all<T>()); return r; } };
}
const HOY = Date.UTC(2027, 0, 1, 20), IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Mobile/15E148 Safari/604.1";
const id = (n: number) => n.toString(16).padStart(32, "0");
const visita = (n: number, mas: Partial<Visita> = {}): Visita => ({ id: id(n), orden: 1, version: "2027-01-01T12:00", entro: true, cuarto: "anda", nivel: 0, carga: 2000, dura: 40, pantalla: "390×760 ×3", tactil: true, fallas: [], ...mas });
const LA_PLATA = { pais: "AR", provincia: "Buenos Aires", ciudad: "La Plata" }, quien = (codigo?: string) => ({ codigo, ua: IPHONE, lugar: LA_PLATA });

let b: Base;
beforeEach(() => { b = base(); });

test("varios envíos son una sola visita, y vale el último aunque lleguen cruzados", async () => {
  const c = await anotar(b, visita(1), quien(), HOY);
  // El segundo salió antes de que llegara la cookie: sigue siendo la misma persona.
  expect(await anotar(b, visita(1, { orden: 3, dura: 300 }), quien(), HOY)).toBe(c);
  await anotar(b, visita(1, { orden: 2, dura: 90 }), quien(c), HOY);
  const e = await estadisticas(b, 7, HOY);
  expect(e.resumen).toMatchObject({ visitas: 1, visitantes: 1, vuelven: 0, siempre: 1 });
  expect(e.visitantes[0].visitas[0].dura).toBe(300);
});
test("quien vuelve otro día se reconoce por su código; recargar la página no es volver", async () => {
  const c = await anotar(b, visita(1), quien(), HOY - DIA);
  const otro = await anotar(b, visita(2), quien(), HOY);
  await anotar(b, visita(3), quien(otro), HOY);
  expect((await estadisticas(b, 30, HOY)).resumen).toMatchObject({ visitas: 3, visitantes: 2, vuelven: 0 });
  await anotar(b, visita(4), quien(c), HOY);
  const e = await estadisticas(b, 30, HOY);
  expect(e.resumen.vuelven).toBe(1);
  expect(e.visitantes.find((v) => v.n === 1)).toMatchObject({ veces: 2, visitas: [{ vez: 2 }, { vez: 1 }] });
  expect(e.dias).toHaveLength(30);
  expect(e.dias.slice(-2)).toEqual([{ dia: "2026-12-31", visitas: 1, visitantes: 1 }, { dia: "2027-01-01", visitas: 3, visitantes: 2 }]);
  expect(JSON.stringify(e)).not.toContain(c);
});
test("una falla que el teléfono manda en cada visita se anota una vez", async () => {
  const f = `${new Date(HOY - 36e5).toISOString().slice(0, 16)} se cerró de golpe (nivel 0)`, vieja = "2026-01-01T10:00 otra";
  const c = await anotar(b, visita(1, { fallas: [f, vieja, "sin fecha"] }), quien(), HOY);
  await anotar(b, visita(2, { fallas: [f] }), quien(c), HOY);
  const e = await estadisticas(b, 7, HOY);
  expect(e.fallas).toEqual([{ visitante: 1, cuando: HOY - 36e5, que: "se cerró de golpe (nivel 0)", aparato: "iOS 26 · Safari", version: "2027-01-01T12:00" }]);
  expect(e.resumen.fallas).toBe(1);
});
test("a los 90 días el detalle se borra y los totales quedan", async () => {
  const c = await anotar(b, visita(1), quien(), HOY - 100 * DIA);
  await anotar(b, visita(2), quien(c), HOY);
  await ordenar(b, HOY);
  await ordenar(b, HOY);
  const e = await estadisticas(b, 90, HOY);
  expect(e.resumen).toMatchObject({ visitas: 1, siempre: 2, vuelven: 1 });
  expect((await b.prepare("SELECT valor FROM totales WHERE dato = 'lugar'").all()).results).toEqual([{ valor: "AR|Buenos Aires|La Plata" }]);
  expect((await b.prepare("SELECT COUNT(*) AS n FROM visitas").first<{ n: number }>())!.n).toBe(1);
});
test("lo que no tiene la forma esperada no entra", () => {
  for (const x of ["", "{", "null", "[]", '{"id":"x","orden":1}', JSON.stringify({ ...visita(1), orden: 0 })]) expect(leerVisita(x)).toBeNull();
  expect(leerVisita(JSON.stringify({ ...visita(1), pantalla: "<b>", cuarto: "otro", dura: -5, nivel: 9, fallas: [1, "a".repeat(999)] }))).toMatchObject({ pantalla: "", cuarto: "cargando", dura: 0, nivel: 2, fallas: ["a".repeat(320)] });
});
test("qué aparato es", () => {
  const de = (ua: string, tactil = true) => Object.values(aparato(ua, tactil)).join(" ");
  expect(de(IPHONE)).toBe("celular iOS 26 Safari");
  expect(de("Mozilla/5.0 (iPhone; CPU iPhone OS 17_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 312.0")).toBe("celular iOS 17 Instagram");
  expect(de("Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36")).toBe("celular Android Chrome");
  const mac = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.3 Safari/605.1.15";
  expect(de(mac)).toBe("tableta iPadOS 18 Safari");
  expect(de(mac, false)).toBe("compu Mac Safari");
});
test("los días son los de Argentina, y los lugares se leen", () => {
  expect(dia(Date.UTC(2027, 0, 1, 2))).toBe("2026-12-31");
  expect([lugar("AR", "Buenos Aires", "La Plata"), lugar("UY", "Montevideo", "Montevideo"), lugar("AR", "", ""), lugar("", "", "")]).toEqual(["La Plata, Buenos Aires", "Montevideo, Uruguay", "Argentina", "No se sabe"]);
});
test("cuándo es otra visita y cuándo se manda", () => {
  expect([esOtra(31 * 6e4, false), esOtra(31 * 6e4, true), esOtra(6e4, false)]).toEqual([true, false, false]);
  expect([falta(Infinity), falta(10_000), falta(60_000)]).toEqual([3000, 20_000, 3000]);
});

const SITIO = "https://ejemplo.test";
const entorno = (mas: Partial<Entorno> = {}): Entorno => ({ BASE: b, CLAVE: "una palabra", ASSETS: { fetch: async () => new Response("archivo") }, ...mas });
const pedir = (ruta: string, { cuerpo, galletas = "", origen = SITIO, ua = IPHONE }: { cuerpo?: unknown; galletas?: string; origen?: string; ua?: string } = {}, e = entorno()) =>
  servidor.fetch(new Request(SITIO + ruta, { method: cuerpo === undefined ? "GET" : "POST", body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo), headers: { origin: origen, cookie: galletas, "user-agent": ua } }), e);
const galletas = (r: Response) => r.headers.get("set-cookie")?.split(";")[0] ?? "";

test("la palabra clave abre las estadísticas, y sin ella no sale nada", async () => {
  expect((await pedir("/api/estadisticas")).status).toBe(401);
  expect((await pedir("/api/estadisticas", { galletas: "entro=1" })).status).toBe(401);
  for (const clave of ["", "otra", 7, null]) expect((await pedir("/api/entrar", { cuerpo: { clave } })).status).toBe(401);
  const r = await pedir("/api/entrar", { cuerpo: { clave: " una palabra " } }), entro = galletas(r);
  expect(r.status).toBe(204);
  expect(r.headers.get("set-cookie")).toMatch(/HttpOnly; Secure; SameSite=Strict/);
  expect((await pedir("/api/estadisticas?dias=7", { galletas: entro })).status).toBe(200);
  // Cambiar la palabra echa a todos.
  expect((await pedir("/api/estadisticas", { galletas: entro }, entorno({ CLAVE: "nueva" }))).status).toBe(401);
  expect((await pedir("/api/entrar", { cuerpo: { clave: "una palabra" } }, entorno({ FRENO_CLAVE: { limit: async () => ({ success: false }) } }))).status).toBe(429);
});
test("qué visitas cuentan", async () => {
  const cuantas = async () => (await estadisticas(b, 7, Date.now())).resumen.visitas, v = (n: number) => ({ cuerpo: visita(n) });
  const r = await pedir("/api/visita", v(1));
  expect([r.status, galletas(r)]).toEqual([204, expect.stringMatching(/^visitante=[0-9a-f]{32}$/)]);
  expect(await cuantas()).toBe(1);
  await pedir("/api/visita", { ...v(2), ua: "Googlebot/2.1" });
  await pedir("/api/visita", { ...v(3), galletas: "no_contar=1" });
  expect((await pedir("/api/visita", { ...v(4), origen: "https://otro.test" })).status).toBe(403);
  expect((await pedir("/api/visita", { cuerpo: "x".repeat(5000) })).status).toBe(400);
  expect(await cuantas()).toBe(1);
});
test("sin base, sin palabra o con la base rota, la web anda igual", async () => {
  expect((await pedir("/api/visita", { cuerpo: visita(1) }, entorno({ BASE: undefined }))).status).toBe(204);
  expect((await pedir("/api/entrar", { cuerpo: { clave: "" } }, entorno({ CLAVE: " " }))).status).toBe(503);
  expect(await (await pedir("/", {}, entorno({ BASE: undefined, CLAVE: undefined }))).text()).toBe("archivo");
  const error = vi.spyOn(console, "error").mockImplementation(() => {}), rota: Base = { prepare: () => { throw new Error("rota"); }, batch: async () => [] };
  expect((await pedir("/api/visita", { cuerpo: visita(1) }, entorno({ BASE: rota }))).status).toBe(500);
  expect(error).toHaveBeenCalled();
  error.mockRestore();
});

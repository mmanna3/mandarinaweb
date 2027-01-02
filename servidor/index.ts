import { anotar, estadisticas, tanda } from "./base";
import type { Entorno } from "./tipos";
import { esRobot, leerVisita, TOPE } from "./visita";

/**
 * Lo único de la web que no es un archivo: recibe las visitas y las fallas, y se las muestra a quien sabe la palabra clave.
 * Cloudflare entrega los archivos sin pasar por acá, así que si esto falla la web anda igual.
 */
const AÑO = 400 * 86400; // lo máximo que un navegador guarda una cookie
const galleta = (r: Request, cual: string) => r.headers.get("cookie")?.split(/; */).find((c) => c.startsWith(`${cual}=`))?.slice(cual.length + 1);
/** `HttpOnly`, y solo para /api: no viaja con cada imagen. */
const poner = (cual: string, valor: string, dura: number, sitio = "Lax") => ({ "set-cookie": `${cual}=${valor}; Max-Age=${dura}; Path=/api; HttpOnly; Secure; SameSite=${sitio}` });
const responder = (estado: number, datos?: unknown, mas: Record<string, string> = {}) => new Response(datos === undefined ? null : JSON.stringify(datos), { status: estado, headers: { "cache-control": "no-store", ...(datos === undefined ? {} : { "content-type": "application/json" }), ...mas } });

/** Lo que prueba que ya puso la palabra, sin guardarla. Si se cambia la palabra, hay que volver a entrar. */
export async function sello(clave: string) {
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(clave), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return [...new Uint8Array(await crypto.subtle.sign("HMAC", k, new TextEncoder().encode("mandarina:estadisticas:v1")))].map((x) => x.toString(16).padStart(2, "0")).join("");
}
/** Compara sin cortar en la primera diferencia, para que lo que tarda no dé pistas. */
const iguales = (a: string, b: string) => { let d = a.length ^ b.length; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i % (b.length || 1)); return d === 0; };

async function recibir(r: Request, e: Entorno, ip: string) {
  const ua = r.headers.get("user-agent") ?? "";
  if (!e.BASE || galleta(r, "no_contar") || esRobot(ua)) return responder(204);
  if (e.FRENO_VISITAS && !(await e.FRENO_VISITAS.limit({ key: ip })).success) return responder(429);
  if (Number(r.headers.get("content-length")) > TOPE) return responder(413);
  const texto = await r.text(), v = texto.length <= TOPE ? leerVisita(texto) : null;
  if (!v) return responder(400);
  const cf = (r as Request & { cf?: Record<string, unknown> }).cf ?? {}, dato = (x: unknown) => (typeof x === "string" ? x.slice(0, 80) : "");
  const codigo = await anotar(e.BASE, v, { codigo: galleta(r, "visitante"), ua, lugar: { pais: dato(cf.country), provincia: dato(cf.region), ciudad: dato(cf.city) } }, Date.now());
  return responder(204, undefined, poner("visitante", codigo, AÑO));
}

async function entrar(r: Request, clave: string, freno: Entorno["FRENO_CLAVE"], ip: string) {
  if (freno && !(await freno.limit({ key: ip })).success) return responder(429);
  const dicha = ((await r.json().catch(() => null)) as { clave?: unknown } | null)?.clave, bien = await sello(clave);
  if (typeof dicha !== "string" || dicha.length > 200 || !dicha.trim() || !iguales(await sello(dicha.trim()), bien)) return responder(401);
  return responder(204, undefined, poner("entro", bien, 90 * 86400, "Strict"));
}

async function atender(r: Request, e: Entorno): Promise<Response> {
  const url = new URL(r.url), que = `${r.method} ${url.pathname}`, ip = r.headers.get("cf-connecting-ip") ?? "";
  if (!url.pathname.startsWith("/api/")) return e.ASSETS.fetch(r);
  // Solo se escribe desde la propia web.
  if (r.method === "POST" && r.headers.get("origin") !== url.origin) return responder(403);
  if (que === "POST /api/visita") return recibir(r, e, ip);
  const clave = e.CLAVE?.trim();
  if (!clave || !e.BASE) return responder(503);
  if (que === "POST /api/entrar") return entrar(r, clave, e.FRENO_CLAVE, ip);
  if (!iguales(galleta(r, "entro") ?? "", await sello(clave))) return responder(401);
  if (que === "GET /api/estadisticas") {
    const d = url.searchParams.get("dias");
    return responder(200, { ...(await estadisticas(e.BASE, d === "siempre" ? d : d === "7" || d === "90" ? Number(d) : 30, Date.now())), noContar: !!galleta(r, "no_contar") });
  }
  if (que === "GET /api/todo") {
    const desde = (cual: string) => Math.max(0, Math.floor(Number(url.searchParams.get(cual)) || 0));
    return responder(200, await tanda(e.BASE, desde("v"), desde("f")));
  }
  // Para que las visitas de la banda no ensucien los números.
  if (que === "POST /api/no-contar") return responder(204, undefined, poner("no_contar", "1", AÑO));
  if (que === "POST /api/contar") return responder(204, undefined, poner("no_contar", "", 0));
  return responder(404);
}

export default {
  async fetch(r: Request, e: Entorno) {
    try { return await atender(r, e); } catch (x) { console.error(x); return responder(500); }
  },
};

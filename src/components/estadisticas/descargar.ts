import type { Tanda } from "../../../servidor/base";
import { NOMBRES, pais, partes } from "./textos";

const TITULOS = ["Qué", "Visitante", "Vez", "Día", "Hora", "Segundos", "Entró al cuarto", "Cuarto", "Segundos en cargar", "Versión liviana", "Aparato", "Sistema", "Navegador", "Pantalla", "País", "Provincia", "Ciudad", "Versión de la web", "Falla"];

/** Una celda. Lo que empieza como fórmula va con apóstrofo adelante: las fallas las manda quien visita, y Excel las ejecutaría. */
const celda = (x: string | number) => {
  const t = typeof x === "string" && /^[=+\-@\t\r]/.test(x) ? `'${x}` : String(x);
  return /[";\r\n]/.test(t) ? `"${t.replaceAll('"', '""')}"` : t;
};
/** Una fila por visita y una por falla, en orden. Con punto y coma, coma decimal y la marca del principio, que es como la abre bien un Excel en español; Google Sheets la entiende igual. */
export function planilla(visitas: Tanda["visitas"], fallas: Tanda["fallas"]) {
  const filas: [number, (string | number)[]][] = [
    ...visitas.map((v): [number, (string | number)[]] => [v.empezo, ["visita", v.visitante, v.vez, ...partes(v.empezo), v.dura, v.entro ? "sí" : "no", NOMBRES.cuarto[v.cuarto] ?? v.cuarto, v.carga === null ? "" : (v.carga / 1000).toFixed(1).replace(".", ","), v.nivel ? "sí" : "no", NOMBRES.tipo[v.tipo] ?? v.tipo, v.sistema, v.navegador, v.pantalla, pais(v.pais), v.provincia, v.ciudad, v.version, ""]]),
    ...fallas.map((f): [number, (string | number)[]] => { const [sistema, navegador = ""] = f.aparato.split(" · "); return [f.cuando, ["falla", f.visitante, "", ...partes(f.cuando), "", "", "", "", "", "", sistema, navegador, "", "", "", "", f.version, f.que]]; }),
  ];
  return "\ufeff" + [TITULOS, ...filas.sort((a, b) => a[0] - b[0]).map((f) => f[1])].map((f) => f.map(celda).join(";")).join("\r\n") + "\r\n";
}
/** Trae todo, de a tandas. */
export async function traerTodo() {
  const visitas: Tanda["visitas"] = [], fallas: Tanda["fallas"] = [];
  for (let s: Tanda["sigue"] = { v: 0, f: 0 }; s;) {
    const r = await fetch(`/api/todo?v=${s.v}&f=${s.f}`);
    if (!r.ok) throw new Error(String(r.status));
    const t = (await r.json()) as Tanda;
    visitas.push(...t.visitas); fallas.push(...t.fallas); s = t.sigue;
  }
  return planilla(visitas, fallas);
}

const enTexto = (b: Blob) => new Promise<string>((si, no) => { const l = new FileReader(); l.onload = () => si(l.result as string); l.onerror = no; l.readAsDataURL(b); });
/** Lo que se ve, en un solo archivo que anda sin conexión: con los estilos y las letras adentro, y sin los botones. */
export async function paginaSuelta(raiz: HTMLElement) {
  const copia = raiz.cloneNode(true) as HTMLElement;
  copia.querySelectorAll("button, [role=group], [role=status]").forEach((x) => x.remove());
  let css = [...document.styleSheets].flatMap((s) => [...s.cssRules]).map((r) => r.cssText).join("\n");
  for (const [entero, donde] of new Map([...css.matchAll(/url\("?([^")]+\.woff2)"?\)/g)].map((m) => [m[0], m[1]]))) {
    const r = await fetch(donde).catch(() => null);
    if (r?.ok) css = css.replaceAll(entero, `url("${await enTexto(await r.blob())}")`);
  }
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${document.title}</title><style>${css.replaceAll("</", "<\\/")}</style></head><body>${copia.outerHTML}</body></html>`;
}

export function bajar(nombre: string, texto: string, tipo: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([texto], { type: `${tipo};charset=utf-8` }));
  a.download = nombre;
  a.click();
  // Safari la empieza a leer un rato después del toque.
  setTimeout(() => URL.revokeObjectURL(a.href), 60_000);
}

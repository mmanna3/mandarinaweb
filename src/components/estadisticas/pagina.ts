import type { Estadisticas, UnaVisita } from "../../../servidor/base";
import { bajar, paginaSuelta, traerTodo } from "./descargar";
import { cuantas, duracion, entera, fecha, lugar, momento, NOMBRES } from "./textos";

type Datos = Estadisticas & { noContar: boolean };
type Hijo = Node | string | null;
/** Arma un elemento. Los textos entran siempre como texto: varios los manda quien visita, y podrían traer HTML. */
function h(que: string, clase = "", ...hijos: Hijo[]) {
  const [etiqueta, ...resto] = que.split(" "), e = document.createElement(etiqueta);
  if (clase) e.className = clase;
  for (const r of resto) { const [k, v = ""] = r.split("="); e.setAttribute(k, v); }
  e.append(...hijos.filter((x) => x !== null));
  return e;
}
const pedir = (cual: string, datos?: unknown) => fetch(`/api/${cual}`, datos === undefined ? {} : { method: "POST", body: JSON.stringify(datos) });

export async function empezar(raiz: HTMLElement) {
  let dias: number | "siempre" = 30, turno = 0;
  const pantalla = (...x: Hijo[]) => raiz.replaceChildren(...x.filter((y) => y !== null));

  const puerta = (aviso = "") => {
    const campo = h("input type=password name=clave autocomplete=current-password required", "campo") as HTMLInputElement, boton = h("button type=submit", "boton", "Entrar") as HTMLButtonElement;
    const etiqueta = h("label", "", "Palabra clave", campo), form = h("form", "puerta", h("h1", "", "Estadísticas"), etiqueta, boton, h("p role=alert", "aviso", aviso));
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      boton.disabled = true;
      const r = await pedir("entrar", { clave: campo.value }).catch(() => null);
      if (r?.ok) return cargar();
      puerta(r?.status === 401 ? "Esa no es." : r?.status === 429 ? "Demasiados intentos. Probá en un minuto." : r?.status === 503 ? "Falta terminar de configurar la base o la palabra clave." : "No se pudo entrar. Probá de nuevo.");
    });
    pantalla(form);
    campo.focus();
  };

  const cargar = async () => {
    const mio = ++turno, r = await pedir(`estadisticas?dias=${dias}`).catch(() => null);
    if (mio !== turno) return;
    if (r?.status === 401) return puerta();
    if (r?.status === 503) return puerta("Falta terminar de configurar la base o la palabra clave.");
    if (!r?.ok) return pantalla(h("p role=alert", "aviso", "No se pudieron traer los datos. Recargá la página."));
    const d = (await r.json()) as Datos;
    if (mio === turno) dibujar(d);
  };

  const dibujar = (d: Datos) => {
    const { resumen: s } = d, de = (dato: string) => d.cuentas.filter((c) => c.dato === dato), parte = (n: number, t: number) => (t ? `${Math.round((n / t) * 100)}%` : "–");
    const periodo = h("div role=group aria-label=Período", "periodo", ...([7, 30, 90, "siempre"] as const).map((n) => {
      const b = h(`button type=button aria-pressed=${n === dias}`, "", n === "siempre" ? "Siempre" : `${n} días`);
      b.addEventListener("click", () => { dias = n; void cargar(); });
      return b;
    }));
    const contar = h("button type=button", "boton boton--suave", d.noContar ? "Volver a contar mis visitas" : "No contar mis visitas desde acá");
    contar.addEventListener("click", async () => { await pedir(d.noContar ? "contar" : "no-contar", {}).catch(() => null); void cargar(); });
    const estado = h("p role=status", "nada"), nombre = (que: string) => `mandarina-estadisticas-${d.hasta}.${que}`;
    const descarga = (texto: string, hacer: () => Promise<void>) => {
      const b = h("button type=button", "boton boton--suave", texto) as HTMLButtonElement;
      b.addEventListener("click", async () => { b.disabled = true; estado.textContent = "Preparando…"; estado.textContent = await hacer().then(() => "", () => "No se pudo descargar. Probá de nuevo."); b.disabled = false; });
      return b;
    };
    const ficha = (n: string, que: string) => h("div", "ficha", h("dt", "", que), h("dd", "", n));
    pantalla(
      h("header", "", h("h1", "", "Estadísticas"), periodo),
      h("dl", "fichas", ficha(s.visitas.toLocaleString("es-AR"), "visitas"), ficha(s.visitantes.toLocaleString("es-AR"), "navegadores distintos"), ficha(parte(s.vuelven, s.visitantes), "volvieron otro día"), ficha(parte(s.entraron, s.visitas), "entraron al cuarto"), ficha(s.fallas.toLocaleString("es-AR"), "fallas")),
      h("section", "", h("h2", "", d.dias[0].dia.length === 7 ? "Visitas por mes" : "Visitas por día"), porDia(d)),
      h("div", "columnas",
        lista("Desde dónde", de("lugar").map((c) => [lugar(...(c.valor.split("|") as [string, string, string])), c.cuenta]), s.visitas),
        lista("Con qué", de("tipo").map((c) => [NOMBRES.tipo[c.valor] ?? c.valor, c.cuenta]), s.visitas),
        lista("Sistema", de("sistema").map((c) => [c.valor, c.cuenta]), s.visitas),
        lista("Navegador", de("navegador").map((c) => [c.valor, c.cuenta]), s.visitas),
        lista("Cuánto se quedan", ["0", "1", "2", "3"].map((v) => [NOMBRES.dura[v], de("dura").find((c) => c.valor === v)?.cuenta ?? 0]), s.visitas, false),
        lista("Cómo anduvo el cuarto", ["anda", "foto", "cargando"].map((v) => [NOMBRES.cuarto[v], de("cuarto").find((c) => c.valor === v)?.cuenta ?? 0]), s.visitas, false)),
      h("section", "", h("h2", "", "Fallas"), d.fallas.length ? h("ul", "fallas", ...d.fallas.map((f) => h("li", "", h("b", "", f.que), h("span", "", `${momento(f.cuando)} · ${f.aparato} · Visitante ${f.visitante}`)))) : h("p", "nada", "Ninguna. Buenísimo.")),
      h("section", "", h("h2", "", "Quién vino"), d.visitantes.length ? h("div", "visitantes", ...d.visitantes.map(persona)) : h("p", "nada", "Todavía nadie.")),
      h("footer", "", h("p", "", `Desde el principio: ${cuantas(s.siempre, "visita", "visitas")}. Acá se ve del ${entera(d.desde)} al ${entera(d.hasta)}. Cada visitante es un navegador: el celular y la compu de alguien cuentan como dos. El lugar es aproximado.`),
        h("div", "botones", descarga("Descargar esta página", async () => bajar(nombre("html"), await paginaSuelta(raiz), "text/html")), descarga("Descargar la planilla completa", async () => bajar(nombre("csv"), await traerTodo(), "text/csv")), contar), estado),
    );
  };

  pantalla(h("p", "nada", "Cargando…"));
  await cargar();
}

/** Una columna por día, o por mes. Con el dedo o el mouse se lee cada una; los mismos números están en la tabla. */
function porDia(d: Datos) {
  const tope = Math.max(1, ...d.dias.map((x) => x.visitas)), dicho = h("p", "dicho"), total = `${cuantas(d.resumen.visitas, "visita", "visitas")} en ${d.dias[0].dia.length === 7 ? cuantas(d.dias.length, "mes", "meses") : cuantas(d.dias.length, "día", "días")}`;
  const decir = (x?: Datos["dias"][number]) => (dicho.textContent = x ? `${fecha(x.dia)}: ${cuantas(x.visitas, "visita", "visitas")}, ${cuantas(x.visitantes, "navegador", "navegadores")}` : total);
  const barras = h("div aria-hidden=true", "barras", ...d.dias.map((x) => { const i = h("i"); i.style.height = `${(x.visitas / tope) * 100}%`; return h("div", "", i); }));
  const señalar = (e: PointerEvent) => {
    const c = barras.getBoundingClientRect(), i = Math.min(d.dias.length - 1, Math.max(0, Math.floor(((e.clientX - c.x) / c.width) * d.dias.length)));
    [...barras.children].forEach((b, j) => b.classList.toggle("senalada", i === j));
    decir(d.dias[i]);
  };
  barras.addEventListener("pointermove", señalar);
  barras.addEventListener("pointerdown", señalar);
  barras.addEventListener("pointerleave", () => { barras.querySelector(".senalada")?.classList.remove("senalada"); decir(); });
  decir();
  const fila = (t: string, ...x: string[]) => h("tr", "", ...x.map((y) => h(t, "", y)));
  return h("div", "por-dia", dicho, h("div", "marco", h("span aria-hidden=true", "tope", String(tope)), barras), h("div aria-hidden=true", "puntas", h("span", "", fecha(d.desde)), h("span", "", fecha(d.hasta))),
    h("details", "", h("summary", "", "Ver en una tabla"), h("table", "", h("thead", "", fila("th", d.dias[0].dia.length === 7 ? "Mes" : "Día", "Visitas", "Navegadores")), h("tbody", "", ...[...d.dias].reverse().map((x) => fila("td", fecha(x.dia), String(x.visitas), String(x.visitantes)))))));
}

const CABEN = 8;
function lista(titulo: string, cosas: [string, number][], total: number, ordenar = true) {
  const todas = ordenar ? [...cosas].sort((a, b) => b[1] - a[1]) : cosas, se = todas.length > CABEN + 1 ? todas.slice(0, CABEN) : todas, resto = todas.slice(se.length).reduce((n, [, c]) => n + c, 0);
  const filas: [string, number][] = resto ? [...se, ["Otros", resto]] : se;
  return h("section", "", h("h2", "", titulo), total ? h("ul", "lista", ...filas.map(([que, n]) => {
    const barra = h("i aria-hidden=true");
    barra.style.width = `${(n / total) * 100}%`;
    return h("li", "", h("span", "", que), h("b", "", n.toLocaleString("es-AR")), h("div", "riel", barra));
  })) : h("p", "nada", "Sin datos todavía."));
}

function persona(p: Datos["visitantes"][number]) {
  const u = p.visitas[0], detalle = (v: UnaVisita) => h("li", "", h("b", "", momento(v.empezo)),
    h("span", "", [duracion(v.dura), v.entro ? "entró al cuarto" : "se quedó en la puerta", v.cuarto === "anda" ? (v.carga === null ? null : `cargó en ${(v.carga / 1000).toLocaleString("es-AR", { maximumFractionDigits: 1 })} s`) : NOMBRES.cuarto[v.cuarto]?.toLowerCase(), v.nivel ? "versión liviana" : null, lugar(v.pais, v.provincia, v.ciudad), `${v.sistema}, ${v.navegador}`].filter(Boolean).join(" · ")));
  return h("details", "", h("summary", "", h("b", "", `Visitante ${p.n}`), h("span", "", [cuantas(p.veces, "visita", "visitas"), u && lugar(u.pais, u.provincia, u.ciudad), u && `${u.sistema}, ${u.navegador}`, `última: ${momento(p.ultima)}`].filter(Boolean).join(" · "))),
    h("p", "", `Vino por primera vez el ${momento(p.primera)}.`), h("ul", "", ...p.visitas.map(detalle)));
}

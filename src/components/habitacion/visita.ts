import { nivelDeHoy, salud } from "./salud";

/**
 * Cuenta esta visita, para /estadisticas (docs/backend.md). Junta todo acá y manda un resumen chico: siempre al ocultarse la página, que es el
 * último aviso que da un celular, y en algunos momentos clave, por si se corta antes. Cada envío lleva todo lo anterior. Si falla, no pasa nada.
 */
const DIRECCION = "/api/visita";
/** Milésimas. El cuarto va primero: después de un momento clave se espera un rato, y entre uno y otro, bastante. */
const ESPERA = 3000, ENTRE = 30_000;
/** Si vuelve a la pestaña después de esto, sin música, es otra visita. */
const OTRA = 30 * 60_000;

export const nueva = () => ({ id: [...crypto.getRandomValues(new Uint8Array(16))].map((x) => x.toString(16).padStart(2, "0")).join(""), orden: 0, dura: 0 });
export const esOtra = (oculta: number, suena: boolean) => oculta >= OTRA && !suena;
/** Cuánto falta para mandar lo de un momento clave, si el último envío fue hace `hace`. */
export const falta = (hace: number) => Math.max(ESPERA, ENTRE - hace);

/** Arranca la cuenta. `suena`: si hay música, que también es estar de visita. */
export function contarVisita(suena: () => boolean) {
  const param = new URLSearchParams(location.search).has("contar");
  // Ni las pruebas ni los robots cuentan. Con ?contar se puede probar en desarrollo.
  if ((__PRUEBAS__ || navigator.webdriver) && !(__PRUEBAS__ && param)) return { entro() {}, cuarto() {}, parar() {} };
  let v = nueva(), entro = false, cuarto: "anda" | "foto" | "cargando" = "cargando", carga: number | null = null;
  let desde = document.hidden ? 0 : Date.now(), escondida = document.hidden ? Date.now() : 0, ultimo = -Infinity, avisada = false, reloj = 0;
  const redondo = (x: number) => Math.round(x / 10) * 10;
  const mandar = () => {
    clearTimeout(reloj); reloj = 0;
    ultimo = Date.now();
    v.orden++;
    const dura = Math.round((v.dura + (desde ? Date.now() - desde : 0)) / 1000);
    try {
      navigator.sendBeacon(DIRECCION, JSON.stringify({
        id: v.id, orden: v.orden, version: __COMPILADO__.slice(0, 16), entro, cuarto, nivel: nivelDeHoy(), carga, dura,
        pantalla: `${redondo(innerWidth)}×${redondo(innerHeight)} ×${Math.round(devicePixelRatio * 2) / 2}`, tactil: matchMedia("(pointer: coarse)").matches, fallas: salud().fallas,
      }));
    } catch { /* sin estadísticas, la web anda igual */ }
  };
  const momento = () => { if (!reloj && !document.hidden) reloj = window.setTimeout(mandar, falta(Date.now() - ultimo)); };
  const irse = () => {
    if (avisada) return;
    avisada = true;
    if (desde) { v.dura += Date.now() - desde; desde = 0; }
    escondida = Date.now();
    mandar();
  };
  const volver = () => {
    if (desde) return;
    avisada = false;
    if (escondida && esOtra(Date.now() - escondida, suena())) { v = nueva(); ultimo = -Infinity; momento(); }
    desde = Date.now();
  };
  const ver = () => (document.hidden ? irse() : volver());
  const otraVez = () => { if (!document.hidden) volver(); };
  document.addEventListener("visibilitychange", ver);
  window.addEventListener("pagehide", irse);
  window.addEventListener("pageshow", otraVez);
  return {
    entro() { if (!entro) { entro = true; momento(); } },
    cuarto(como: "anda" | "foto") { if (cuarto === como) return; if (como === "anda") carga ??= Math.round(performance.now()); cuarto = como; momento(); },
    parar() { clearTimeout(reloj); document.removeEventListener("visibilitychange", ver); window.removeEventListener("pagehide", irse); window.removeEventListener("pageshow", otraVez); },
  };
}

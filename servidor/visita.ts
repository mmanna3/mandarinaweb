/** Lo que manda la web (src/components/habitacion/visita.ts) y cómo se lo lee. De acá no sale nada sin revisar: cualquiera puede mandar cualquier cosa. */
export interface Visita {
  id: string;
  /** Cada envío lleva todo hasta ahí: vale el de número más alto. */
  orden: number;
  version: string;
  entro: boolean;
  /** Si el cuarto en 3D anduvo, quedó la foto, o no llegó a cargar. */
  cuarto: "anda" | "foto" | "cargando";
  nivel: number;
  /** Milésimas hasta ver el cuarto en 3D. */
  carga: number | null;
  /** Segundos con la página a la vista. */
  dura: number;
  pantalla: string;
  tactil: boolean;
  fallas: string[];
}
export const TOPE = 4096;

const entero = (x: unknown, hasta: number) => (typeof x === "number" && Number.isFinite(x) ? Math.min(hasta, Math.max(0, Math.round(x))) : 0);

export function leerVisita(texto: string): Visita | null {
  try {
    const d = JSON.parse(texto);
    if (!/^[0-9a-f]{32}$/.test(d?.id) || !(d.orden >= 1)) return null;
    return {
      id: d.id, orden: entero(d.orden, 1e6), version: /^[\dT:.Z-]{10,24}$/.test(d.version) ? d.version.slice(0, 16) : "", entro: d.entro === true,
      cuarto: d.cuarto === "anda" || d.cuarto === "foto" ? d.cuarto : "cargando", nivel: entero(d.nivel, 2), carga: typeof d.carga === "number" ? entero(d.carga, 6e5) : null,
      dura: entero(d.dura, 86400), pantalla: /^\d{1,5}×\d{1,5} ×\d(\.\d)?$/.test(d.pantalla) ? d.pantalla : "", tactil: d.tactil === true,
      fallas: Array.isArray(d.fallas) ? d.fallas.filter((f: unknown): f is string => typeof f === "string").slice(-6).map((f: string) => f.slice(0, 320)) : [],
    };
  } catch { return null; }
}

/** Una falla es "2026-12-29T21:04 qué pasó" (salud.ts). Sin fecha creíble, no va. */
export function leerFalla(texto: string, ahora: number) {
  const cuando = Date.parse(`${texto.slice(0, 16)}Z`);
  return cuando > ahora - VIEJA && cuando < ahora + DIA ? { cuando, que: texto.slice(17) } : null;
}

export const DIA = 864e5;
/** Una falla anterior a esto no cuenta: seguramente el reloj está mal. */
const VIEJA = 90 * DIA;
/** El día en Argentina. */
export const dia = (ms: number) => new Date(ms - 3 * 36e5).toISOString().slice(0, 10);

export const esRobot = (ua: string) => !ua || /bot|crawl|spider|slurp|headless|lighthouse|facebookexternalhit|whatsapp|preview|curl|python/i.test(ua);

/** Qué aparato es. Del navegador se guarda solo esto, no el texto entero. */
export function aparato(ua: string, tactil: boolean) {
  const n = (r: RegExp) => ua.match(r)?.[1];
  const ipad = /iPad/.test(ua) || (/Macintosh/.test(ua) && tactil), ios = ipad || /iPhone|iPod/.test(ua), android = /Android/.test(ua);
  const navegador = ([["Instagram", /Instagram/], ["Facebook", /FBA[NV]/], ["TikTok", /musical_ly|TikTok|BytedanceWebview/], ["Samsung", /SamsungBrowser/], ["Edge", /Edg/], ["Opera", /OPR\//], ["Firefox", /Firefox|FxiOS/], ["Chrome", /Chrome|CriOS/], ["Safari", /Safari/]] as const).find(([, r]) => r.test(ua))?.[0] ?? "otro";
  // Desde iOS 26 el sistema dice siempre 18: la versión verdadera es la de Safari. Chrome en Android dice siempre "10; K".
  const version = ios ? (Number(n(/Version\/(\d+)/)) >= 26 ? n(/Version\/(\d+)/) : n(/ OS (\d+)_/) ?? n(/Version\/(\d+)/)) : android && !/Android 10; K/.test(ua) ? n(/Android (\d+)/) : undefined;
  const sistema = ipad ? "iPadOS" : ios ? "iOS" : android ? "Android" : /Windows/.test(ua) ? "Windows" : /Macintosh/.test(ua) ? "Mac" : /CrOS/.test(ua) ? "ChromeOS" : /Linux/.test(ua) ? "Linux" : "otro";
  const tipo = ipad || (android && !/Mobile/.test(ua)) ? "tableta" : ios || android ? "celular" : "compu";
  return { tipo, sistema: version ? `${sistema} ${version}` : sistema, navegador };
}

/**
 * Cómo le va a este equipo con el cuarto. El iPhone no avisa cuando se queda sin memoria: cierra la página, la recarga y, a la segunda, muestra
 * "Ocurrió un problema varias veces". Por eso, mientras se ve el cuarto queda una marca guardada; si al volver a abrir sigue ahí, es que la página
 * no se cerró sola, y esta vez el cuarto va más liviano. Se borra al irse o al esconder la página.
 */
const CLAVE = "mandarina:salud:v1", MARCA = "mandarina:andando:v1";
/** Cuánto dura ir más liviano, en milésimas: un día. */
const DURA = 864e5;

/** 0: el cuarto como es. 1: liviano. 2: solo la foto, que se puede deslizar. */
export type Nivel = 0 | 1 | 2;
export interface Salud { nivel: Nivel; hasta: number; fallas: string[] }
const SANA: Salud = { nivel: 0, hasta: 0, fallas: [] };

/** Lee lo guardado. Si está roto o ya venció, se empieza de nuevo; las fallas quedan anotadas. */
export function interpretar(texto: string | null, ahora: number): Salud {
  try {
    const d = JSON.parse(texto ?? "null"), fallas = Array.isArray(d?.fallas) ? d.fallas.filter((f: unknown) => typeof f === "string").slice(-6) : [];
    return (d?.nivel === 1 || d?.nivel === 2) && ahora < d.hasta && d.hasta <= ahora + DURA ? { nivel: d.nivel, hasta: d.hasta, fallas } : { ...SANA, fallas };
  } catch { return SANA; }
}
export const conFalla = (s: Salud, que: string, ahora: number): Salud => ({ ...s, fallas: [...s.fallas, `${new Date(ahora).toISOString().slice(0, 16)} ${que.slice(0, 300)}`].slice(-6) });
/** Se cerró de golpe: la próxima, un escalón más liviano. */
export const conCierre = (s: Salud, ahora: number): Salud => ({ ...conFalla(s, `se cerró de golpe (nivel ${s.nivel})`, ahora), nivel: Math.min(2, s.nivel + 1) as Nivel, hasta: ahora + DURA });

const leer = () => { try { return interpretar(localStorage.getItem(CLAVE), Date.now()); } catch { return SANA; } };
const guardar = (s: Salud) => { try { localStorage.setItem(CLAVE, JSON.stringify(s)); } catch { /* sin memoria, siempre va completo */ } };
export const anotar = (que: string) => guardar(conFalla(leer(), que, Date.now()));
export const salud = leer;

let nivel: Nivel | null = null;
/** El nivel de esta visita. La primera vez que se pregunta, mira si la anterior terminó mal. */
export function nivelDeHoy(): Nivel {
  if (nivel !== null) return nivel;
  let s = leer();
  try { if (localStorage.getItem(MARCA)) { localStorage.removeItem(MARCA); s = conCierre(s, Date.now()); guardar(s); } } catch { /* lo mismo */ }
  return (nivel = s.nivel);
}
/** Se está viendo el cuarto, hasta que se llame a lo que devuelve. En la compu no hace falta: la memoria alcanza. */
export function vigilar() {
  if (!matchMedia("(pointer: coarse)").matches) return () => {};
  const marcar = (si: boolean) => { try { if (si) localStorage.setItem(MARCA, "1"); else localStorage.removeItem(MARCA); } catch { /* lo mismo */ } };
  const ver = () => marcar(!document.hidden), irse = () => marcar(false);
  ver();
  document.addEventListener("visibilitychange", ver);
  window.addEventListener("pagehide", irse);
  window.addEventListener("pageshow", ver);
  return () => { irse(); document.removeEventListener("visibilitychange", ver); window.removeEventListener("pagehide", irse); window.removeEventListener("pageshow", ver); };
}

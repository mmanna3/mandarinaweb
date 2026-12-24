import { DISCOS, type Tema } from "./datos";

/** Con cuál arranca la música la primera vez que alguien entra. */
const PRIMERA = "ella-bailaba";
const TODOS = DISCOS.flatMap((d) => d.temas);
/** Cada canción una sola vez: si salió como single y después en un disco, queda la del disco. */
export const CANCIONES: Tema[] = [...new Map(TODOS.map((t) => [t.cancion, t])).values()];

/** Todas las canciones menos `salvo`, en un orden cualquiera. */
export function alAzar(salvo: string, azar: () => number = Math.random): Tema[] {
  const r = CANCIONES.filter((t) => t.cancion !== salvo);
  for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(azar() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; }
  return r;
}

/** Lo que suena al entrar: el tema que se estaba escuchando la última vez (o el primero) y después los demás, mezclados. */
export function programa(guardado: string | null, azar?: () => number): Tema[] {
  const t = TODOS.find((x) => x.id === guardado) ?? CANCIONES.find((x) => x.cancion === PRIMERA)!;
  return [t, ...alAzar(t.cancion, azar)];
}

const CLAVE = "mandarina:musica:v1";
export const recordar = (t: Tema) => { try { localStorage.setItem(CLAVE, t.id); } catch { /* sin memoria, la próxima empieza por el primero */ } };
export const recordado = () => { try { return localStorage.getItem(CLAVE); } catch { return null; } };

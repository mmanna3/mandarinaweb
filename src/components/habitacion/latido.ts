/**
 * El latido del cuarto: con todo quieto, lo que se mueve apenas (el humo, el vapor, las motas, la lámpara) avanza junto con el dibujo, pocas veces por segundo.
 * Una sola animación de CSS andando por su cuenta obliga al teléfono a rearmar toda la pantalla 60 veces por segundo: es lo que más batería gasta.
 */
const oyentes = new Set<(dt: number) => void>();
export const alLatir = (f: (dt: number) => void) => { oyentes.add(f); return () => { oyentes.delete(f); }; };
/** Pasaron `dt` segundos. */
export const latir = (dt: number) => { for (const f of oyentes) f(dt); };

/** Las animaciones sin fin que hay adentro de `raiz` dejan de andar solas y pasan a seguir el latido. */
export function alCompas(raiz: Element) {
  const todas = raiz.getAnimations({ subtree: true }).filter((a) => a.effect?.getComputedTiming().iterations === Infinity);
  for (const a of todas) a.pause();
  const dejar = alLatir((dt) => { for (const a of todas) a.currentTime = +(a.currentTime ?? 0) + dt * 1000; });
  return () => { dejar(); for (const a of todas) a.play(); };
}

/** Una animación sin fin que pasa la mayor parte del tiempo esperando: fuera de `tramo` (en milésimas de su vuelta) queda en pausa, y no gasta. */
export function aRatos(a: Animation, [desde, hasta]: readonly [number, number]) {
  const vuelta = Number(a.effect!.getComputedTiming().duration);
  let reloj = 0;
  const andar = () => { a.currentTime = desde; a.play(); reloj = window.setTimeout(parar, hasta - desde); };
  const parar = () => { a.pause(); reloj = window.setTimeout(andar, vuelta - hasta + desde); };
  a.pause();
  a.currentTime = desde;
  reloj = window.setTimeout(andar, desde);
  return () => clearTimeout(reloj);
}
